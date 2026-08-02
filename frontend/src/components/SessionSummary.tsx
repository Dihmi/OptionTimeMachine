import { Wallet, RotateCcw } from "lucide-react";
import type { SessionSummaryData } from "@/lib/useSession";
import { fmtUsd } from "@/lib/format";
import { cn } from "@/lib/cn";

export function SessionSummary({ summary, onReset }: { summary: SessionSummaryData; onReset: () => void }) {
  const pnlTone = summary.totalPnl > 0 ? "up" : summary.totalPnl < 0 ? "down" : "neutral";

  return (
    <div className="glass rounded-2xl p-5 mb-4">
      <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
        <div className="flex items-center gap-2">
          <Wallet size={15} className="text-violet" />
          <p className="text-xs font-bold uppercase tracking-wider text-muted">Session</p>
          <span className="text-xs text-faint">
            {summary.tradesCount} {summary.tradesCount === 1 ? "trade" : "trades"}
            {summary.skippedCount > 0 && (
              <>
                {" "}
                · {summary.skippedCount} skipped
              </>
            )}
          </span>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="flex items-center gap-1.5 text-xs text-faint hover:text-subtle transition-colors"
        >
          <RotateCcw size={12} />
          Reset
        </button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-end gap-5 sm:gap-8">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted mb-1">Total P&amp;L</p>
          <p className={cn("text-4xl font-extrabold tabular-nums leading-none", toneClass(pnlTone))}>
            {fmtUsd(summary.totalPnl, { showSign: summary.totalPnl !== 0 })}
          </p>
        </div>

        <div className="flex-1 grid grid-cols-3 gap-3 sm:gap-6 sm:border-l sm:border-line sm:pl-8">
          <Stat
            label="Premium collected"
            value={fmtUsd(summary.premiumCollected)}
            tone={summary.premiumCollected > 0 ? "up" : "neutral"}
          />
          <Stat
            label="Premium paid"
            value={fmtUsd(summary.premiumPaid)}
            tone={summary.premiumPaid > 0 ? "down" : "neutral"}
          />
          <Stat
            label="Unrealized"
            value={fmtUsd(summary.positionPnl, { showSign: summary.positionPnl !== 0 })}
            tone={summary.positionPnl > 0 ? "up" : summary.positionPnl < 0 ? "down" : "neutral"}
          />
        </div>
      </div>
    </div>
  );
}

type Tone = "up" | "down" | "neutral";

function toneClass(tone: Tone) {
  return tone === "up" ? "text-up" : tone === "down" ? "text-down" : "text-text";
}

function Stat({ label, value, tone }: { label: string; value: string; tone: Tone }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wide text-muted mb-1">{label}</p>
      <p className={cn("text-lg font-mono font-semibold tabular-nums", toneClass(tone))}>{value}</p>
    </div>
  );
}
