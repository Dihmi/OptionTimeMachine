import { useMemo } from "react";
import type { Strategy } from "@/lib/types";
import { payoffAtExpiry } from "@/lib/payoff";

export function PayoffDiagram({
  strategy,
  strike,
  premium,
  entryPrice,
  contractSize = 100,
}: {
  strategy: Strategy;
  strike: number;
  premium: number;
  entryPrice: number;
  contractSize?: number;
}) {
  const width = 280;
  const height = 120;
  const pad = 10;

  const { path, zeroX } = useMemo(() => {
    const lo = entryPrice * 0.7;
    const hi = entryPrice * 1.3;
    const N = 60;
    const pts: { x: number; y: number }[] = [];
    let minPnl = Infinity;
    let maxPnl = -Infinity;
    const raw: number[] = [];
    for (let i = 0; i <= N; i++) {
      const S = lo + ((hi - lo) * i) / N;
      const pnl = payoffAtExpiry(strategy, S, strike, premium, entryPrice) * contractSize;
      raw.push(pnl);
      minPnl = Math.min(minPnl, pnl);
      maxPnl = Math.max(maxPnl, pnl);
    }
    const range = Math.max(maxPnl - minPnl, 1);
    for (let i = 0; i <= N; i++) {
      const x = pad + ((width - 2 * pad) * i) / N;
      const y = height - pad - ((raw[i] - minPnl) / range) * (height - 2 * pad);
      pts.push({ x, y });
    }
    const zeroY = height - pad - ((0 - minPnl) / range) * (height - 2 * pad);
    return {
      path: pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" "),
      zeroX: zeroY,
    };
  }, [strategy, strike, premium, entryPrice, contractSize]);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
      <line x1={pad} y1={zeroX} x2={width - pad} y2={zeroX} stroke="var(--faint)" strokeDasharray="3 3" />
      <path d={path} fill="none" stroke="var(--violet)" strokeWidth={2.5} strokeLinecap="round" />
    </svg>
  );
}
