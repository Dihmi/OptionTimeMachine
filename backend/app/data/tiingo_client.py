"""Real historical daily equity prices via the Tiingo free-tier API.

Requires a free API key (TIINGO_API_KEY in backend/.env, see tiingo.com).
Full history is fetched once per ticker and cached to disk as parquet so a
game session never re-hits the network for a ticker it has already seen.
"""

from __future__ import annotations

import json
import time
import urllib.request
from datetime import date
from pathlib import Path

import pandas as pd

from app.config import get_settings

_CACHE_MAX_AGE_SECONDS = 12 * 3600
_MEMORY_CACHE: dict[str, pd.DataFrame] = {}


def _cache_path(ticker: str) -> Path:
    return get_settings().price_cache_dir / f"{ticker}.parquet"


def _fetch_from_tiingo(ticker: str) -> pd.DataFrame:
    settings = get_settings()
    if not settings.tiingo_api_key:
        raise RuntimeError("TIINGO_API_KEY is not set in backend/.env")

    url = (
        f"https://api.tiingo.com/tiingo/daily/{ticker}/prices"
        f"?startDate=1990-01-01&format=json&token={settings.tiingo_api_key}"
    )
    req = urllib.request.Request(url, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=20) as r:
        rows = json.loads(r.read())

    if not rows:
        return pd.DataFrame()

    df = pd.DataFrame(rows)
    df["date"] = pd.to_datetime(df["date"]).dt.date
    df = df.set_index("date").sort_index()
    # Use split/dividend-adjusted series throughout; drop raw OHLCV to avoid
    # ambiguity — adjClose is also exposed as "close" for convenience.
    df = df[["adjOpen", "adjHigh", "adjLow", "adjClose", "adjVolume", "divCash"]].rename(
        columns={
            "adjOpen": "open",
            "adjHigh": "high",
            "adjLow": "low",
            "adjClose": "adj_close",
            "adjVolume": "volume",
            "divCash": "div_cash",
        }
    )
    df["close"] = df["adj_close"]
    df.index = pd.DatetimeIndex(df.index)
    df.index.name = "date"
    return df


def get_price_history(ticker: str) -> pd.DataFrame:
    """Full daily OHLC + adj_close + div_cash history for a ticker, disk-cached."""
    if ticker in _MEMORY_CACHE:
        return _MEMORY_CACHE[ticker]

    cache_file = _cache_path(ticker)
    if cache_file.exists() and (time.time() - cache_file.stat().st_mtime) < _CACHE_MAX_AGE_SECONDS:
        df = pd.read_parquet(cache_file)
        _MEMORY_CACHE[ticker] = df
        return df

    try:
        df = _fetch_from_tiingo(ticker)
    except Exception:
        if cache_file.exists():
            df = pd.read_parquet(cache_file)
            _MEMORY_CACHE[ticker] = df
            return df
        raise

    if df.empty:
        if cache_file.exists():
            df = pd.read_parquet(cache_file)
            _MEMORY_CACHE[ticker] = df
            return df
        raise ValueError(f"No price data returned for {ticker}")

    df.to_parquet(cache_file)
    _MEMORY_CACHE[ticker] = df
    return df


def trailing_dividend_yield(ticker: str, as_of: date, lookback_days: int = 365) -> float:
    """Trailing dividend yield estimate as of a given date."""
    hist = get_price_history(ticker)
    px_row = hist[hist.index <= pd.Timestamp(as_of)]
    if px_row.empty or "div_cash" not in hist.columns:
        return 0.0
    price = float(px_row.iloc[-1]["adj_close"])
    if price <= 0:
        return 0.0

    cutoff = pd.Timestamp(as_of) - pd.Timedelta(days=lookback_days)
    window = hist[(hist.index > cutoff) & (hist.index <= pd.Timestamp(as_of))]
    total = float(window["div_cash"].sum())
    return round(total / price, 5)
