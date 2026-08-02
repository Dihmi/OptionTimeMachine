"""Approximate historical risk-free rate, embedded rather than fetched.

Annual average 3-month T-bill rate by year — real historical figures,
rounded, sourced from public FRED (DTB3) history. Not day-precise, but far
closer to reality than assuming a flat rate across three decades of Fed
cycles. Linear-interpolated within a year isn't worth the complexity here;
a step function per year is more than adequate for option pricing at a
30-90 day horizon.
"""

from __future__ import annotations

from datetime import date

_ANNUAL_AVG_RATE: dict[int, float] = {
    1990: 0.075, 1991: 0.054, 1992: 0.034, 1993: 0.030, 1994: 0.042,
    1995: 0.055, 1996: 0.050, 1997: 0.051, 1998: 0.048, 1999: 0.046,
    2000: 0.058, 2001: 0.034, 2002: 0.016, 2003: 0.010, 2004: 0.014,
    2005: 0.031, 2006: 0.047, 2007: 0.044, 2008: 0.014, 2009: 0.002,
    2010: 0.001, 2011: 0.001, 2012: 0.001, 2013: 0.001, 2014: 0.000,
    2015: 0.000, 2016: 0.003, 2017: 0.009, 2018: 0.019, 2019: 0.021,
    2020: 0.004, 2021: 0.000, 2022: 0.020, 2023: 0.051, 2024: 0.052,
    2025: 0.043, 2026: 0.038,
}
_DEFAULT_RATE = 0.03


def risk_free_rate(as_of: date) -> float:
    return _ANNUAL_AVG_RATE.get(as_of.year, _DEFAULT_RATE)
