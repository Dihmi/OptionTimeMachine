# Option Time Machine

Learn options trading by making a call on real historical S&P 500 price action, then
watching what actually happened.

```
day-change/ # Day Change Radar: standalone stdlib app, see day-change/README.md
pact-city/  # PACT City: standalone habit tracker, no build step, see pact-city/README.md
backend/   # FastAPI + Black-Scholes pricing engine + Tiingo historical price client
frontend/  # Vite + React + TypeScript + Tailwind + lightweight-charts
```

Contract prices are **computed**, not quoted: real historical stock prices and
volatility feed a Black-Scholes model with a skew curve, a synthetic bid/ask spread,
and historical risk-free rates layered on top (see `backend/app/pricing/`). Genuine
historical options chain data is paid/unavailable for free, so this is the closest
free approximation — the UI labels prices as modeled, not quoted.

## First-time setup

Get a free API key at [tiingo.com](https://www.tiingo.com) (no card required), then:

```bash
cp .env.example .env
# edit .env and set TIINGO_API_KEY
```

```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install fastapi "uvicorn[standard]" pydantic pydantic-settings \
  python-dotenv pandas numpy scipy python-multipart pyarrow

cd ../frontend
npm install
```

## Run it

**Backend** (port 8010):

```bash
cd backend
.venv/bin/uvicorn app.main:app --port 8010 --reload
```

**Frontend** (proxies `/api` to the backend):

```bash
cd frontend
npm run dev
```

## Gameplay

1. A random S&P 500 ticker and historical date are picked; you see trailing price
   action up to that date only.
2. Choose a strategy (long call, long put, covered call, cash-secured put), an
   expiry, and a strike.
3. Lock in the trade — the real subsequent price path animates in, and you see
   whether it was a winning trade and why.
