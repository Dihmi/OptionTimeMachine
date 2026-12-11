# Day Change Radar

Type a ticker → see a histogram of its daily % changes over the past 12 months,
with **today's move highlighted**, so you can tell at a glance whether today's
price action is typical or an outlier.

```bash
cd day-change
python3 server.py        # → http://localhost:8020   (PORT=9000 to change)
```

No dependencies (Python 3 stdlib only) and no API key. The server serves the page
and proxies daily closes from Yahoo Finance's public chart endpoint, since
browsers can't call it directly (CORS). You can link straight to a ticker:
`http://localhost:8020/?t=NVDA`.

## Put it online (Vercel, free)

1. On vercel.com: **Add New → Project**, import this repo.
2. Set **Root Directory** to `day-change` (Framework preset: Other). Pick the branch the code is on.
3. Optional: add env var `TIINGO_API_KEY`. It's used automatically if Yahoo refuses requests from Vercel's servers.
4. Deploy. The page is at `/` and the data endpoint at `/api/history?ticker=AAPL`.

## What it shows

- **Histogram** of the past ~251 trading days' close-to-close % changes, with
  shaded ±1σ / ±2σ zones. Today's bin is orange and a marker shows the exact value.
- **Verdict**, based on where today's move *size* ranks against the past year:
  under the 80th percentile = Typical, 80–95th = Unusual, 95–99th = Outlier,
  99th+ = Extreme outlier.
- **Percentile, z-score, typical daily move (1σ), and how many days moved more.**
- How often a move this big in the same direction happens, plus the year's
  biggest up and down days, and a table view of the histogram.

"Today" is the latest session: during market hours the live price vs. the prior
close; after the close, that day's close. Today is excluded from the 12-month
distribution it's compared against.
