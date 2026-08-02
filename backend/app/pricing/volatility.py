"""Volatility inputs for the pricer, and the two heuristics that keep a
flat-vol Black-Scholes model from misleading a student (see design
discussion): a skew curve across strikes, and a synthetic bid/ask spread.

None of this is fetched — it's a deliberate approximation of real market
shape, applied on top of a real, historical-data-derived base volatility.
"""

from __future__ import annotations

import math

import numpy as np
import pandas as pd

# Equity single-name skew is a "smirk": OTM puts trade at richer IV than
# ATM (crash-risk premium), OTM calls a bit cheaper. SKEW_SLOPE controls the
# tilt, SMILE_CURVATURE adds mild convexity at the wings. Calibrated to be
# in the right ballpark for large-cap single stocks (steeper than this for
# index options, flatter for low-beta names) — not fit to any specific
# observed surface.
SKEW_SLOPE = 0.10
SMILE_CURVATURE = 0.15
MIN_VOL = 0.05

# A pure lognormal model can price a far-OTM option at essentially zero when
# the recent realized vol was unusually calm (e.g. JNJ at ~11% annualized) —
# real market makers still quote a token premium for tail/event risk that
# the model itself doesn't capture. This floor keeps deep-OTM prices from
# collapsing to an unrealistic exact $0.00 while real time remains, tapering
# to nothing as expiry actually approaches.
TAIL_PREMIUM_FLOOR = 0.02


def realized_vol(prices: pd.DataFrame, as_of: pd.Timestamp, lookback_days: int = 30) -> float:
    """Annualized stdev of daily log returns over the trailing window ending at as_of."""
    hist = prices[prices.index <= as_of]["close"]
    window = hist.tail(lookback_days + 1)
    if len(window) < 5:
        return 0.30  # fallback for tickers with very short history
    log_returns = np.log(window / window.shift(1)).dropna()
    if log_returns.empty or log_returns.std() == 0:
        return 0.30
    return float(log_returns.std() * math.sqrt(252))


def skewed_vol(base_vol: float, spot: float, strike: float) -> float:
    """Apply a smirk/smile adjustment to the base (ATM) volatility for a given strike."""
    log_moneyness = math.log(strike / spot)
    adjusted = base_vol - SKEW_SLOPE * log_moneyness + SMILE_CURVATURE * (log_moneyness**2)
    return max(MIN_VOL, adjusted)


def apply_tail_floor(price: float, spot: float, strike: float, days_to_expiry: int) -> float:
    """Floor a theoretical price so it doesn't collapse to exactly zero while
    meaningful time remains, without flattening every far-OTM strike to the
    same number. A flat floor fixes the "shows exactly $0.00" problem but
    creates a worse tell — three strikes at three different distances from
    spot all quoting the identical price. Real chains always decrease
    strike-over-strike, even by fractions of a cent, so the floor itself
    decays with distance from spot instead of being a constant.

    Tapers linearly to no floor over the final 5 trading days, so options
    genuinely worthless right before expiry still behave that way.
    """
    if days_to_expiry <= 0:
        return max(0.0, price)
    taper = min(1.0, days_to_expiry / 5)
    log_moneyness = abs(math.log(strike / spot))
    decay = math.exp(-2.5 * log_moneyness)
    floor = TAIL_PREMIUM_FLOOR * taper * decay
    return max(price, floor)


def synthetic_spread(mid_price: float, spot: float, strike: float, years_to_expiry: float) -> tuple[float, float]:
    """Bid/ask around a theoretical mid, widening for OTM strikes and thin premiums.

    A flat 5-cent minimum spread used to swallow tiny mids whole (a $0.02
    fair value would floor straight to a $0.00 bid), which doesn't happen on
    real exchanges — there's a $0.01 minimum tick, so anything with genuine
    value still trades at a token bid. Only true zero-value contracts show a
    literal $0.00 bid here now.
    """
    if mid_price < 0.005:
        return 0.0, 0.01
    log_moneyness = abs(math.log(strike / spot))
    rel_spread = 0.04 + 0.35 * log_moneyness + 0.03 * math.sqrt(max(years_to_expiry, 0) * 365 / 30)
    rel_spread = min(rel_spread, 0.6)
    dollar_spread = max(mid_price * rel_spread, 0.02)
    bid = max(0.01, mid_price - dollar_spread / 2)
    ask = mid_price + dollar_spread / 2
    return round(bid, 2), round(ask, 2)
