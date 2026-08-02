import type { Candle } from "./types";

// Trailing daily log-return stdev, annualized via sqrt(252) — same method as
// backend/app/pricing/volatility.py's realized_vol, so this stays
// apples-to-apples with scenario.base_volatility.
export function realizedVolatility(closes: number[], lookbackDays: number): number | null {
  const window = closes.slice(-(lookbackDays + 1));
  if (window.length < 6) return null;
  const logReturns: number[] = [];
  for (let i = 1; i < window.length; i++) {
    logReturns.push(Math.log(window[i] / window[i - 1]));
  }
  const mean = logReturns.reduce((a, b) => a + b, 0) / logReturns.length;
  const variance = logReturns.reduce((a, b) => a + (b - mean) ** 2, 0) / (logReturns.length - 1);
  return Math.sqrt(variance) * Math.sqrt(252);
}

// Simple (non-Wilder-smoothed) RSI — fine for a display-only stat.
export function rsi(closes: number[], period = 14): number | null {
  if (closes.length < period + 1) return null;
  const window = closes.slice(-(period + 1));
  let gains = 0;
  let losses = 0;
  for (let i = 1; i < window.length; i++) {
    const change = window[i] - window[i - 1];
    if (change >= 0) gains += change;
    else losses += -change;
  }
  const avgGain = gains / period;
  const avgLoss = losses / period;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

export function rangePosition(candles: Candle[]): { high: number; low: number; pct: number } | null {
  if (candles.length === 0) return null;
  let high = -Infinity;
  let low = Infinity;
  for (const c of candles) {
    if (c.high > high) high = c.high;
    if (c.low < low) low = c.low;
  }
  const last = candles[candles.length - 1].close;
  const pct = high === low ? 0.5 : (last - low) / (high - low);
  return { high, low, pct };
}

export function sma(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    if (i >= period - 1) out[i] = sum / period;
  }
  return out;
}
