import { ArrowRight, Sparkles, Skull } from "lucide-react";
import type { RevealResponse } from "@/lib/types";
import { fmtPct, fmtUsd } from "@/lib/format";
import { PNL_BREAKDOWN_LABELS, STRATEGY_ICON, STRATEGY_LABEL } from "@/lib/payoff";
import { cn } from "@/lib/cn";

export function ResultsCard({ result, onPlayAgain }: { result: RevealResponse; onPlayAgain: () => void }) {
  const win = result.strategy_pnl > 0;
  const labels = PNL_BREAKDOWN_LABELS[result.strategy];
  const StrategyIcon = STRATEGY_ICON[result.strategy];

  return (
    <div className="glass rounded-2xl p-6 animate-rise">
      <div className="flex items-center gap-1.5 mb-2.5">
        <StrategyIcon size={13} className="text-violet" />
        <p className="text-xs font-semibold uppercase tracking-wide text-violet">{STRATEGY_LABEL[result.strategy]}</p>
        {result.contracts > 1 && (
          <span className="text-[11px] font-mono text-muted">· {result.contracts} contracts</span>
        )}
      </div>

      <div className="flex items-center gap-2 mb-1">
        {win ? <Sparkles size={18} className="text-up" /> : <Skull size={18} className="text-down" />}
        <p className={cn("text-sm font-bold uppercase tracking-wide", win ? "text-up" : "text-down")}>
          {win ? "Winning trade" : "Losing trade"}
        </p>
      </div>

      <p className={cn("text-4xl font-extrabold tabular-nums", win ? "text-up" : "text-down")}>
        {fmtUsd(result.strategy_pnl, { showSign: true })}
      </p>
      <p className="text-sm text-muted mt-0.5">
        {fmtPct(result.strategy_pnl_pct, { showSign: true })} on {fmtUsd(result.capital_at_risk)} at risk
      </p>

      <div className="mt-5 rounded-lg border border-line overflow-hidden">
        <BreakdownRow label={labels.premium} value={result.premium_component} />
        <BreakdownRow label={labels.position} value={result.position_component} />
        <div className="flex items-center justify-between px-3 py-2 bg-elevated/80">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">Net P&L</span>
          <span className={cn("text-sm font-mono font-bold tabular-nums", win ? "text-up" : "text-down")}>
            {fmtUsd(result.strategy_pnl, { showSign: true })}
          </span>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <Stat label="Entry price" value={fmtUsd(result.entry_price)} />
        <Stat label="Price at expiry" value={fmtUsd(result.expiry_price)} />
        <Stat label="Premium / share" value={fmtUsd(result.premium_per_share)} />
        <Stat label="Buy & hold P&L" value={fmtUsd(result.buy_hold_pnl, { showSign: true })} />
      </div>

      <p className="mt-5 text-sm leading-relaxed text-subtle border-t border-line pt-4">{result.explanation}</p>

      <button
        type="button"
        onClick={onPlayAgain}
        className="mt-5 w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet to-cyan text-white font-bold py-3 text-sm hover:brightness-110 transition-all glow-cyan"
      >
        Next round <ArrowRight size={16} />
      </button>
    </div>
  );
}

function BreakdownRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between px-3 py-2 border-b border-line last:border-b-0">
      <span className="text-xs text-subtle">{label}</span>
      <span className={cn("text-sm font-mono font-semibold tabular-nums", value >= 0 ? "text-up" : "text-down")}>
        {fmtUsd(value, { showSign: true })}
      </span>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-elevated/60 px-3 py-2">
      <p className="text-[10px] uppercase tracking-wide text-muted">{label}</p>
      <p className="text-sm font-mono font-semibold text-text mt-0.5">{value}</p>
    </div>
  );
}
