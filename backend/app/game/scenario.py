from __future__ import annotations

import random
from datetime import date, timedelta

import pandas as pd

from app.data.sp500 import load_sp500
from app.data.tiingo_client import get_price_history, trailing_dividend_yield
from app.pricing import black_scholes as bs
from app.pricing import rates
from app.pricing import volatility as vol
from app.schemas.game import Candle, ExpiryChain, Scenario, StrikeQuote

CHART_LOOKBACK_DAYS = 270  # trading days ≈ 13 months, covers the longest (1yr) frontend lookback option
DTE_TARGETS = (30, 45)  # calendar days
STRIKE_LEVELS_EACH_SIDE = 5  # + the ATM strike itself = 11 total, like a real chain
MAX_LOOKUP_ATTEMPTS = 20


def _pick_ticker() -> dict:
    return random.choice(load_sp500())


def _pick_decision_date(prices: pd.DataFrame) -> pd.Timestamp | None:
    max_dte = max(DTE_TARGETS)
    buffer_trading_days = int(max_dte * 1.6) + 10  # covers weekends/holidays
    lo = CHART_LOOKBACK_DAYS
    hi = len(prices) - 1 - buffer_trading_days
    if hi <= lo:
        return None
    idx = random.randint(lo, hi)
    return prices.index[idx]


def _strike_increment(price: float) -> float:
    """Real listed strikes step by a fixed dollar tick, not a percentage of
    spot — finer for cheap stocks, wider for expensive ones."""
    if price < 5:
        return 0.1
    elif price < 25:
        return 0.5
    elif price < 100:
        return 1.0
    elif price < 250:
        return 2.5
    else:
        return 5.0


def _round_strike(price: float) -> float:
    step = _strike_increment(price)
    return round(round(price / step) * step, 2)


def build_scenario(ticker_row: dict | None = None) -> Scenario:
    for _ in range(MAX_LOOKUP_ATTEMPTS):
        row = ticker_row or _pick_ticker()
        try:
            prices = get_price_history(row["symbol"])
        except Exception:
            ticker_row = None
            continue
        decision_ts = _pick_decision_date(prices)
        if decision_ts is None:
            ticker_row = None
            continue
        return _build_from(row, prices, decision_ts)
    raise RuntimeError("Could not find a valid scenario after several attempts")


def build_scenario_for(ticker: str, decision_date: str) -> Scenario:
    matches = [r for r in load_sp500() if r["symbol"] == ticker]
    if not matches:
        raise ValueError(f"Unknown ticker {ticker}")
    prices = get_price_history(ticker)
    decision_ts = pd.Timestamp(decision_date)
    return _build_from(matches[0], prices, decision_ts)


def _build_from(row: dict, prices: pd.DataFrame, decision_ts: pd.Timestamp) -> Scenario:
    decision_date = decision_ts.date()
    spot = float(prices[prices.index <= decision_ts].iloc[-1]["close"])
    base_vol = vol.realized_vol(prices, decision_ts, lookback_days=30)
    r = rates.risk_free_rate(decision_date)
    q = trailing_dividend_yield(row["symbol"], decision_date)

    history = prices[prices.index <= decision_ts].tail(CHART_LOOKBACK_DAYS)
    candles = [
        Candle(date=d.date().isoformat(), open=round(float(rw.open), 2), high=round(float(rw.high), 2),
               low=round(float(rw.low), 2), close=round(float(rw.close), 2))
        for d, rw in history.iterrows()
    ]

    chains: list[ExpiryChain] = []
    for dte in DTE_TARGETS:
        target_calendar = decision_ts + timedelta(days=dte)
        future = prices[prices.index >= target_calendar]
        if future.empty:
            continue
        expiry_ts = future.index[0]
        actual_dte = (expiry_ts.date() - decision_date).days
        T = actual_dte / 365

        increment = _strike_increment(spot)
        atm_strike = _round_strike(spot)
        strikes: list[StrikeQuote] = []
        for i in range(-STRIKE_LEVELS_EACH_SIDE, STRIKE_LEVELS_EACH_SIDE + 1):
            K = round(atm_strike + i * increment, 2)
            if K <= 0:
                continue
            call_sigma = vol.skewed_vol(base_vol, spot, K)
            put_sigma = vol.skewed_vol(base_vol, spot, K)
            call_mid = vol.apply_tail_floor(bs.price(spot, K, T, r, q, call_sigma, "call"), spot, K, actual_dte)
            put_mid = vol.apply_tail_floor(bs.price(spot, K, T, r, q, put_sigma, "put"), spot, K, actual_dte)
            call_bid, call_ask = vol.synthetic_spread(call_mid, spot, K, T)
            put_bid, put_ask = vol.synthetic_spread(put_mid, spot, K, T)
            strikes.append(
                StrikeQuote(
                    strike=K,
                    call_mid=round(call_mid, 2), call_bid=call_bid, call_ask=call_ask, call_iv=round(call_sigma, 4),
                    put_mid=round(put_mid, 2), put_bid=put_bid, put_ask=put_ask, put_iv=round(put_sigma, 4),
                )
            )
        chains.append(ExpiryChain(expiry_date=expiry_ts.date().isoformat(), days_to_expiry=actual_dte, strikes=strikes))

    return Scenario(
        ticker=row["symbol"],
        name=row["name"],
        sector=row["sector"],
        decision_date=decision_date.isoformat(),
        spot=round(spot, 2),
        base_volatility=round(base_vol, 4),
        risk_free_rate=r,
        dividend_yield=q,
        history=candles,
        chains=chains,
    )
