import { useMemo, type ReactNode } from "react";
import { ArrowUp, ArrowDown, Minus } from "lucide-react";
import type { Candle } from "@/lib/types";
import { realizedVolatility, rsi, rangePosition, sma } from "@/lib/indicators";
import { fmtPct, fmtUsd } from "@/lib/format";
import { cn } from "@/lib/cn";
import { InfoTooltip } from "./InfoTooltip";

export function KeyIndicators({
  history,
  baseVolatility,
  spot,
  showIndicators,
  onToggleIndicators,
  showSma,
  onToggleSma,
}: {
  history: Candle[];
  baseVolatility: number;
  spot: number;
  showIndicators: boolean;
  onToggleIndicators: () => void;
  showSma: boolean;
  onToggleSma: () => void;
}) {
  const closes = useMemo(() => history.map((c) => c.close), [history]);

  const vol90 = useMemo(() => realizedVolatility(closes, 90), [closes]);
  const rsi14 = useMemo(() => rsi(closes, 14), [closes]);
  const range = useMemo(() => rangePosition(history), [history]);
  const sma50Last = useMemo(() => {
    const values = sma(closes, 50);
    for (let i = values.length - 1; i >= 0; i--) {
      if (values[i] !== null) return values[i];
    }
    return null;
  }, [closes]);

  return (
    <div className="mt-3">
      <div className="flex flex-wrap gap-1.5">
        <ToggleChip active={showIndicators} onClick={onToggleIndicators} label="Indicators" />
        <ToggleChip active={showSma} onClick={onToggleSma} label="Moving averages" />
      </div>

      {showIndicators && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
          <IndicatorStat
            label="Volatility"
            tooltip="Annualized realized volatility over the last 30 trading days, derived from daily price swings. The arrow compares it to the 90-day reading — higher or lower volatility isn't inherently good or bad, just a sign options are pricier or cheaper than usual."
            value={fmtPct(baseVolatility)}
            sub={<VolTrend vol30={baseVolatility} vol90={vol90} />}
          />
          <IndicatorStat
            label="Momentum (RSI-14)"
            tooltip="Relative Strength Index: a 0-100 momentum reading. Above 70 is typically considered overbought (stretched to the upside), below 30 oversold (stretched to the downside). Not a guarantee of reversal, just a stretch signal."
            value={rsi14 === null ? "—" : rsi14.toFixed(0)}
            sub={rsi14 === null ? undefined : rsi14 > 70 ? "Overbought" : rsi14 < 30 ? "Oversold" : "Neutral"}
          />
          <IndicatorStat
            label="52-week range"
            tooltip="Where today's price sits between its high and low over the available history. Near the top can mean less room to keep running; near the bottom can mean it's been beaten down."
            value={range === null ? "—" : fmtPct(range.pct)}
            sub={range === null ? undefined : `${fmtUsd(range.high - spot)} below high`}
          />
          <IndicatorStat
            label="Trend (50-day avg)"
            tooltip="Today's price compared to its own 50-day simple moving average — the same line shown on the chart when moving averages are on. Above suggests an uptrend, below a downtrend."
            value={sma50Last === null ? "—" : fmtPct((spot - sma50Last) / sma50Last, { showSign: true })}
            sub={sma50Last === null ? undefined : spot >= sma50Last ? "Above 50-day avg" : "Below 50-day avg"}
          />
        </div>
      )}
    </div>
  );
}

function ToggleChip({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-lg px-2.5 py-1 text-xs font-medium border transition-colors",
        active ? "border-cyan/60 bg-cyan/10 text-cyan" : "border-line bg-elevated/60 text-faint hover:bg-hover"
      )}
    >
      {label}
    </button>
  );
}

function VolTrend({ vol30, vol90 }: { vol30: number; vol90: number | null }) {
  if (vol90 === null) return null;
  const diff = (vol30 - vol90) / vol90;
  if (diff > 0.05) {
    return (
      <span className="inline-flex items-center gap-0.5 text-faint">
        <ArrowUp size={11} /> rising vs 90d
      </span>
    );
  }
  if (diff < -0.05) {
    return (
      <span className="inline-flex items-center gap-0.5 text-faint">
        <ArrowDown size={11} /> falling vs 90d
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-0.5 text-faint">
      <Minus size={11} /> steady vs 90d
    </span>
  );
}

function IndicatorStat({
  label,
  tooltip,
  value,
  sub,
}: {
  label: string;
  tooltip: string;
  value: string;
  sub?: ReactNode;
}) {
  return (
    <div className="rounded-lg bg-elevated/60 px-3 py-2">
      <span className="flex items-center gap-1">
        <p className="text-[10px] uppercase tracking-wide text-muted">{label}</p>
        <InfoTooltip text={tooltip} />
      </span>
      <p className="text-sm font-mono font-semibold text-text mt-0.5">{value}</p>
      {sub && <p className="text-[11px] text-muted mt-0.5">{sub}</p>}
    </div>
  );
}
