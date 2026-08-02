import type { Candle } from "./types";

export const LOOKBACK_OPTIONS = [
  { label: "3mo", months: 3 },
  { label: "6mo", months: 6 },
  { label: "1yr", months: 12 },
] as const;

export type LookbackMonths = (typeof LOOKBACK_OPTIONS)[number]["months"];

export function filterHistoryByMonths(history: Candle[], months: number): Candle[] {
  if (history.length === 0) return history;
  const lastDate = new Date(`${history[history.length - 1].date}T00:00:00Z`);
  const cutoff = new Date(lastDate);
  cutoff.setUTCMonth(cutoff.getUTCMonth() - months);
  return history.filter((c) => new Date(`${c.date}T00:00:00Z`) >= cutoff);
}
