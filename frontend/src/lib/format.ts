export function fmtUsd(value: number, opts: { showSign?: boolean } = {}): string {
  const sign = opts.showSign && value > 0 ? "+" : "";
  return `${sign}${value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  })}`;
}

export function fmtPct(value: number, opts: { showSign?: boolean } = {}): string {
  const sign = opts.showSign && value > 0 ? "+" : "";
  return `${sign}${(value * 100).toFixed(1)}%`;
}

export function fmtDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
