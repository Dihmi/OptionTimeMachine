from __future__ import annotations

import pandas as pd

from app.data.tiingo_client import get_price_history, trailing_dividend_yield
from app.pricing import black_scholes as bs
from app.pricing import rates
from app.pricing import volatility as vol
from app.schemas.game import DecisionRequest, RevealPoint, RevealResponse

CONTRACT_SIZE = 100


def settle_decision(req: DecisionRequest) -> RevealResponse:
    prices = get_price_history(req.ticker)
    decision_ts = pd.Timestamp(req.decision_date)
    expiry_ts = pd.Timestamp(req.expiry_date)

    entry_price = float(prices[prices.index <= decision_ts].iloc[-1]["close"])
    path_df = prices[(prices.index >= decision_ts) & (prices.index <= expiry_ts)]
    if path_df.empty:
        raise ValueError("No price path available between decision and expiry dates")
    expiry_price = float(path_df.iloc[-1]["close"])

    base_vol = vol.realized_vol(prices, decision_ts, lookback_days=30)
    r = rates.risk_free_rate(decision_ts.date())
    q = trailing_dividend_yield(req.ticker, decision_ts.date())
    days_to_expiry = max((expiry_ts.date() - decision_ts.date()).days, 1)
    T = days_to_expiry / 365
    option_type = "call" if req.strategy in ("long_call", "covered_call") else "put"
    sigma = vol.skewed_vol(base_vol, entry_price, req.strike)
    mid = vol.apply_tail_floor(
        bs.price(entry_price, req.strike, T, r, q, sigma, option_type), entry_price, req.strike, days_to_expiry
    )
    bid, ask = vol.synthetic_spread(mid, entry_price, req.strike, T)

    K = req.strike
    intrinsic = max(0.0, expiry_price - K) if option_type == "call" else max(0.0, K - expiry_price)
    in_the_money = intrinsic > 0

    # Total shares controlled across all contracts — every dollar figure
    # below (premium, capital at risk, P&L) scales linearly with this.
    shares = CONTRACT_SIZE * req.contracts

    # Every strategy's P&L splits cleanly into two pieces: what the premium
    # itself contributed (paid for long options, collected for short ones),
    # and what the underlying position contributed (intrinsic value for a
    # long option, the stock's own gain/loss for a covered call, the
    # assignment cost for a cash-secured put). The two always sum to
    # strategy_pnl — that's the breakdown the results screen shows.
    if req.strategy == "long_call":
        premium = ask  # buyer pays the ask
        capital_at_risk = premium * shares
        premium_component = -premium * shares
        position_component = intrinsic * shares
        explanation = _long_explanation(entry_price, expiry_price, K, premium, intrinsic)
    elif req.strategy == "long_put":
        premium = ask
        capital_at_risk = premium * shares
        premium_component = -premium * shares
        position_component = intrinsic * shares
        explanation = _long_explanation(entry_price, expiry_price, K, premium, intrinsic)
    elif req.strategy == "covered_call":
        premium = bid  # seller receives the bid
        capital_at_risk = entry_price * shares
        capped_value = min(expiry_price, K)
        premium_component = premium * shares
        position_component = (capped_value - entry_price) * shares
        explanation = _covered_call_explanation(entry_price, expiry_price, K, premium)
    else:  # cash_secured_put
        premium = bid
        capital_at_risk = K * shares
        premium_component = premium * shares
        position_component = -max(0.0, K - expiry_price) * shares
        explanation = _csp_explanation(entry_price, expiry_price, K, premium)

    pnl = premium_component + position_component
    buy_hold_pnl = (expiry_price - entry_price) * shares
    pnl_pct = (pnl / capital_at_risk) if capital_at_risk > 0 else 0.0

    path = [RevealPoint(date=d.date().isoformat(), close=round(float(rw.close), 2)) for d, rw in path_df.iterrows()]

    return RevealResponse(
        path=path,
        strategy=req.strategy,
        contracts=req.contracts,
        entry_price=round(entry_price, 2),
        expiry_price=round(expiry_price, 2),
        premium_per_share=round(premium, 2),
        strategy_pnl=round(pnl, 2),
        strategy_pnl_pct=round(pnl_pct, 4),
        buy_hold_pnl=round(buy_hold_pnl, 2),
        capital_at_risk=round(capital_at_risk, 2),
        in_the_money=in_the_money,
        premium_component=round(premium_component, 2),
        position_component=round(position_component, 2),
        explanation=explanation,
    )


def _direction(entry: float, expiry: float) -> str:
    change = (expiry - entry) / entry
    if change > 0.005:
        return "rose"
    if change < -0.005:
        return "fell"
    return "stayed roughly flat"


def _long_explanation(entry: float, expiry: float, K: float, premium: float, intrinsic: float) -> str:
    move = _direction(entry, expiry)
    if intrinsic > premium:
        outcome = f"The option finished worth ${intrinsic:.2f}, more than the ${premium:.2f} you paid — a winning trade."
    elif intrinsic > 0:
        outcome = (
            f"The option finished in the money at ${intrinsic:.2f}, but that's less than the ${premium:.2f} "
            "premium you paid, so it was still a net loss. Being right on direction isn't enough if the move "
            "wasn't big enough to clear the premium."
        )
    else:
        outcome = f"The stock never got past the ${K:.2f} strike, so the option expired worthless and you lost the full ${premium:.2f} premium."
    return f"The stock {move} from ${entry:.2f} to ${expiry:.2f}. {outcome}"


def _covered_call_explanation(entry: float, expiry: float, K: float, premium: float) -> str:
    move = _direction(entry, expiry)
    if expiry >= K:
        outcome = (
            f"Your shares were called away at ${K:.2f} — you captured the gain up to the strike plus the "
            f"${premium:.2f}/share premium, but missed any upside above ${K:.2f}."
        )
    else:
        outcome = f"The call expired worthless, so you kept your shares and pocketed the ${premium:.2f}/share premium on top of the stock's own move."
    return f"The stock {move} from ${entry:.2f} to ${expiry:.2f}. {outcome}"


def _csp_explanation(entry: float, expiry: float, K: float, premium: float) -> str:
    move = _direction(entry, expiry)
    if expiry < K:
        outcome = (
            f"You were assigned and bought shares at ${K:.2f}, which was above the ${expiry:.2f} the stock "
            f"was actually worth at expiry — the ${premium:.2f}/share premium you collected softened, but didn't erase, the loss."
        )
    else:
        outcome = f"The stock stayed above the ${K:.2f} strike, so the put expired worthless and you simply kept the ${premium:.2f}/share premium."
    return f"The stock {move} from ${entry:.2f} to ${expiry:.2f}. {outcome}"
