"""Day Change Radar — tiny stdlib-only server.

Serves the single-page UI and proxies daily price history from Yahoo Finance's
public chart endpoint (browsers can't call it directly because of CORS).

    python3 server.py            # http://localhost:8020
    PORT=9000 python3 server.py
"""

from __future__ import annotations

import calendar
import json
import os
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

STATIC_DIR = Path(__file__).resolve().parent / "static"
TICKER_RE = re.compile(r"^[A-Za-z0-9.\-^=]{1,15}$")
CACHE_TTL = 120  # seconds; short so "today" stays fresh intraday
_cache: dict[str, tuple[float, dict]] = {}


def fetch_history(ticker: str) -> dict:
    """Return ~2 years of daily closes plus the latest live price (cached briefly).

    Yahoo Finance first; if it fails for a reason other than an unknown ticker
    (e.g. it blocks a cloud server) and TIINGO_API_KEY is set, fall back to Tiingo.
    """
    hit = _cache.get(ticker)
    if hit and time.time() - hit[0] < CACHE_TTL:
        return hit[1]
    try:
        data = _fetch_yahoo(ticker)
    except LookupError:
        raise
    except Exception:
        if not os.environ.get("TIINGO_API_KEY"):
            raise
        data = _fetch_tiingo(ticker)
    _cache[ticker] = (time.time(), data)
    return data


def _get_json(url: str):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (DayChangeRadar)"})
    with urllib.request.urlopen(req, timeout=15) as r:
        return json.loads(r.read())


def _fetch_tiingo(ticker: str) -> dict:
    key = os.environ["TIINGO_API_KEY"]
    t = urllib.parse.quote(ticker.lower())
    start = time.strftime("%Y-%m-%d", time.gmtime(time.time() - 800 * 86400))
    try:
        meta = _get_json(f"https://api.tiingo.com/tiingo/daily/{t}?token={key}")
        rows = _get_json(f"https://api.tiingo.com/tiingo/daily/{t}/prices?startDate={start}&token={key}")
    except urllib.error.HTTPError as e:
        if e.code == 404:
            raise LookupError("Ticker not found") from e
        raise
    bars = [
        {"t": calendar.timegm(time.strptime(r["date"][:10], "%Y-%m-%d")), "c": r["adjClose"]}
        for r in rows if r.get("adjClose")
    ]
    if len(bars) < 30:
        raise LookupError("Not enough price history for that ticker")
    state = ""
    try:  # IEX real-time last price, if available for this symbol
        iex = _get_json(f"https://api.tiingo.com/iex/{t}?token={key}")
        if iex and iex[0].get("tngoLast"):
            last, ts = iex[0]["tngoLast"], iex[0].get("timestamp", "")[:10]
            if ts == time.strftime("%Y-%m-%d", time.gmtime(bars[-1]["t"])):
                bars[-1]["c"] = last
            elif ts > time.strftime("%Y-%m-%d", time.gmtime(bars[-1]["t"])):
                bars.append({"t": int(time.time()), "c": last})
            state = "REGULAR"
    except Exception:
        pass
    return {
        "ticker": ticker.upper(), "name": meta.get("name", ""), "currency": "USD",
        "exchangeTz": "America/New_York", "marketState": state, "bars": bars,
    }


def _fetch_yahoo(ticker: str) -> dict:

    url = (
        "https://query1.finance.yahoo.com/v8/finance/chart/"
        f"{urllib.parse.quote(ticker)}?range=2y&interval=1d&includePrePost=false"
    )
    try:
        payload = _get_json(url)
    except urllib.error.HTTPError as e:
        if e.code == 404:
            raise LookupError("Ticker not found") from e
        raise

    chart = payload.get("chart") or {}
    if chart.get("error"):
        raise LookupError(chart["error"].get("description") or "Unknown ticker")
    results = chart.get("result") or []
    if not results:
        raise LookupError("No data for that ticker")

    res = results[0]
    meta = res.get("meta", {})
    stamps = res.get("timestamp") or []
    closes = ((res.get("indicators") or {}).get("quote") or [{}])[0].get("close") or []

    bars = [
        {"t": t, "c": c}
        for t, c in zip(stamps, closes)
        if c is not None
    ]
    if len(bars) < 30:
        raise LookupError("Not enough price history for that ticker")

    # The last bar's close can lag the live quote intraday; prefer the live price.
    live = meta.get("regularMarketPrice")
    live_time = meta.get("regularMarketTime")
    if live is not None and live_time:
        if time.gmtime(live_time)[:3] == time.gmtime(bars[-1]["t"])[:3]:
            bars[-1]["c"] = live
        elif live_time > bars[-1]["t"]:
            bars.append({"t": live_time, "c": live})

    data = {
        "ticker": meta.get("symbol", ticker.upper()),
        "name": meta.get("longName") or meta.get("shortName") or "",
        "currency": meta.get("currency", "USD"),
        "exchangeTz": meta.get("exchangeTimezoneName", "America/New_York"),
        "marketState": meta.get("marketState") or "",
        "bars": bars,
    }
    return data


def api_response(query: str) -> tuple[int, dict]:
    """Shared by the local server and the Vercel function."""
    ticker = (urllib.parse.parse_qs(query).get("ticker") or [""])[0].strip().upper()
    if not TICKER_RE.match(ticker):
        return 400, {"error": "Enter a valid ticker symbol"}
    try:
        return 200, fetch_history(ticker)
    except LookupError as e:
        return 404, {"error": str(e)}
    except urllib.error.HTTPError as e:
        return 502, {"error": f"Data provider error ({e.code})"}
    except Exception as e:  # network, parse, …
        return 502, {"error": f"Could not reach data provider: {e}"}


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(STATIC_DIR), **kwargs)

    def do_GET(self):  # noqa: N802
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path != "/api/history":
            return super().do_GET()

        self._json(*api_response(parsed.query))

    def _json(self, status: int, body: dict) -> None:
        raw = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def log_message(self, fmt, *args):
        if "/api/" in (args[0] if args else ""):
            super().log_message(fmt, *args)


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8020"))
    print(f"Day Change Radar → http://localhost:{port}")
    ThreadingHTTPServer(("0.0.0.0", port), Handler).serve_forever()
