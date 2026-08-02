"""Black-Scholes-Merton pricing with a continuous dividend yield.

Contract prices are *computed*, not quoted — see app/pricing/volatility.py
for the skew/spread heuristics layered on top to keep this from being a
flat-vol toy model. European exercise is assumed; equity options are
technically American, but early exercise is rarely optimal except deep ITM
puts and calls right before a large dividend, which we accept as a known
simplification for a learning tool.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

OptionType = Literal["call", "put"]

_SQRT_2PI = math.sqrt(2 * math.pi)


def _norm_pdf(x: float) -> float:
    return math.exp(-0.5 * x * x) / _SQRT_2PI


def _norm_cdf(x: float) -> float:
    return 0.5 * (1.0 + math.erf(x / math.sqrt(2)))


@dataclass
class Greeks:
    delta: float
    gamma: float
    theta: float  # per calendar day
    vega: float  # per 1 vol point (1%)
    rho: float  # per 1% rate change


def _d1_d2(S: float, K: float, T: float, r: float, q: float, sigma: float) -> tuple[float, float]:
    sigma = max(sigma, 1e-6)
    T = max(T, 1e-6)
    d1 = (math.log(S / K) + (r - q + 0.5 * sigma * sigma) * T) / (sigma * math.sqrt(T))
    d2 = d1 - sigma * math.sqrt(T)
    return d1, d2


def price(
    S: float, K: float, T: float, r: float, q: float, sigma: float, option_type: OptionType
) -> float:
    """T in years, r/q/sigma as decimals (0.05 = 5%)."""
    if T <= 0:
        return max(0.0, (S - K) if option_type == "call" else (K - S))

    d1, d2 = _d1_d2(S, K, T, r, q, sigma)
    if option_type == "call":
        return S * math.exp(-q * T) * _norm_cdf(d1) - K * math.exp(-r * T) * _norm_cdf(d2)
    return K * math.exp(-r * T) * _norm_cdf(-d2) - S * math.exp(-q * T) * _norm_cdf(-d1)


def greeks(
    S: float, K: float, T: float, r: float, q: float, sigma: float, option_type: OptionType
) -> Greeks:
    if T <= 0:
        if option_type == "call":
            intrinsic_delta = 1.0 if S > K else 0.0
        else:
            intrinsic_delta = -1.0 if S < K else 0.0
        return Greeks(delta=intrinsic_delta, gamma=0.0, theta=0.0, vega=0.0, rho=0.0)

    d1, d2 = _d1_d2(S, K, T, r, q, sigma)
    disc_q = math.exp(-q * T)
    disc_r = math.exp(-r * T)
    pdf_d1 = _norm_pdf(d1)

    if option_type == "call":
        delta = disc_q * _norm_cdf(d1)
        theta_annual = (
            -S * disc_q * pdf_d1 * sigma / (2 * math.sqrt(T))
            - r * K * disc_r * _norm_cdf(d2)
            + q * S * disc_q * _norm_cdf(d1)
        )
        rho = K * T * disc_r * _norm_cdf(d2) / 100
    else:
        delta = disc_q * (_norm_cdf(d1) - 1)
        theta_annual = (
            -S * disc_q * pdf_d1 * sigma / (2 * math.sqrt(T))
            + r * K * disc_r * _norm_cdf(-d2)
            - q * S * disc_q * _norm_cdf(-d1)
        )
        rho = -K * T * disc_r * _norm_cdf(-d2) / 100

    gamma = disc_q * pdf_d1 / (S * sigma * math.sqrt(T))
    vega = S * disc_q * pdf_d1 * math.sqrt(T) / 100

    return Greeks(delta=delta, gamma=gamma, theta=theta_annual / 365, vega=vega, rho=rho)
