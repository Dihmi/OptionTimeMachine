import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import type { RevealResponse, Scenario, Strategy } from "@/lib/types";
import { fmtDate, fmtUsd } from "@/lib/format";
import { LOOKBACK_OPTIONS, filterHistoryByMonths, type LookbackMonths } from "@/lib/history";
import { makeId } from "@/lib/id";
import { cn } from "@/lib/cn";
import { PriceChart } from "@/components/PriceChart";
import { OptionChainPicker } from "@/components/OptionChainPicker";
import { ResultsCard } from "@/components/ResultsCard";
import { ThemeToggle } from "@/components/ThemeToggle";
import { SessionSummary } from "@/components/SessionSummary";
import { KeyIndicators } from "@/components/KeyIndicators";
import { useSession } from "@/lib/useSession";

type Phase = "loading" | "deciding" | "revealing" | "done" | "error";

export function Play() {
  const [phase, setPhase] = useState<Phase>("loading");
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [result, setResult] = useState<RevealResponse | null>(null);
  const [playToken, setPlayToken] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [previewStrike, setPreviewStrike] = useState<number | null>(null);
  const [previewExpiryDate, setPreviewExpiryDate] = useState<string | null>(null);
  const [lookbackMonths, setLookbackMonths] = useState<LookbackMonths>(6);
  const [showIndicators, setShowIndicators] = useState(true);
  const [showSma, setShowSma] = useState(true);
  const { summary, recordTrade, recordSkip, resetSession } = useSession();

  const chartHistory = useMemo(
    () => (scenario ? filterHistoryByMonths(scenario.history, lookbackMonths) : []),
    [scenario, lookbackMonths]
  );

  const loadScenario = useCallback(() => {
    setPhase("loading");
    setResult(null);
    setError(null);
    setPreviewStrike(null);
    setPreviewExpiryDate(null);
    api
      .newScenario()
      .then((s) => {
        setScenario(s);
        setPhase("deciding");
      })
      .catch((e) => {
        setError(e.message ?? "Failed to load scenario");
        setPhase("error");
      });
  }, []);

  useEffect(() => {
    loadScenario();
  }, [loadScenario]);

  function handleSkip() {
    recordSkip();
    loadScenario();
  }

  async function handleConfirm(d: {
    strategy: Strategy;
    strike: number;
    expiryDate: string;
    premium: number;
    contracts: number;
  }) {
    if (!scenario) return;
    try {
      const res = await api.reveal({
        ticker: scenario.ticker,
        decision_date: scenario.decision_date,
        strategy: d.strategy,
        strike: d.strike,
        expiry_date: d.expiryDate,
        contracts: d.contracts,
      });
      setResult(res);
      setPhase("revealing");
      setPlayToken((t) => t + 1);
      recordTrade({
        id: makeId(),
        ticker: scenario.ticker,
        companyName: scenario.name,
        decisionDate: scenario.decision_date,
        expiryDate: d.expiryDate,
        strategy: d.strategy,
        strategyPnl: res.strategy_pnl,
        premiumComponent: res.premium_component,
        positionComponent: res.position_component,
        capitalAtRisk: res.capital_at_risk,
        inTheMoney: res.in_the_money,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to settle trade");
      setPhase("error");
    }
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* absolute (not fixed) so it scrolls with the page instead of being
          recomposited on every scroll frame — fixed + heavy blur caused a
          visible seam/tearing artifact on mobile browsers during scroll. */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-40 -left-40 h-96 w-96 rounded-full bg-violet/25 blur-3xl animate-float" />
        <div
          className="absolute top-1/3 -right-32 h-96 w-96 rounded-full bg-cyan/20 blur-3xl animate-float"
          style={{ animationDelay: "-2.5s" }}
        />
        <div
          className="absolute bottom-0 left-1/4 h-80 w-80 rounded-full bg-pink/15 blur-3xl animate-float"
          style={{ animationDelay: "-4.5s" }}
        />
      </div>

      <header className="flex items-center justify-between px-6 py-4 max-w-6xl mx-auto">
        <h1 className="text-lg font-extrabold gradient-text">Option Time Machine</h1>
        <ThemeToggle />
      </header>

      <main className="max-w-6xl mx-auto px-6 pb-16">
        {phase === "loading" && (
          <div className="flex flex-col items-center justify-center gap-3 py-32 text-muted">
            <Loader2 className="animate-spin" size={28} />
            <p className="text-sm">Pulling a scenario from history…</p>
          </div>
        )}

        {phase === "error" && (
          <div className="flex flex-col items-center justify-center gap-3 py-32">
            <p className="text-sm text-down">{error}</p>
            <button
              type="button"
              onClick={loadScenario}
              className="rounded-lg bg-elevated px-4 py-2 text-sm font-medium hover:bg-hover"
            >
              Try again
            </button>
          </div>
        )}

        {scenario && (phase === "deciding" || phase === "revealing" || phase === "done") && (
          <>
            <SessionSummary summary={summary} onReset={resetSession} />
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 pt-2">
            <div className="flex flex-col gap-4">
              <div className="glass rounded-2xl p-5">
                <div className="flex items-baseline justify-between flex-wrap gap-2">
                  <div>
                    <p className="text-2xl font-extrabold text-text">
                      {scenario.name} <span className="text-muted font-mono text-lg">${scenario.ticker}</span>
                    </p>
                    <p className="text-xs text-muted mt-0.5">
                      {scenario.sector} · Decision date {fmtDate(scenario.decision_date)}
                    </p>
                  </div>
                  <p className="text-3xl font-mono font-bold text-cyan">{fmtUsd(scenario.spot)}</p>
                </div>

                <KeyIndicators
                  history={scenario.history}
                  baseVolatility={scenario.base_volatility}
                  spot={scenario.spot}
                  showIndicators={showIndicators}
                  onToggleIndicators={() => setShowIndicators((v) => !v)}
                  showSma={showSma}
                  onToggleSma={() => setShowSma((v) => !v)}
                />

                <div className="flex justify-end mt-3">
                  <div className="inline-flex rounded-lg border border-line bg-elevated/60 p-0.5">
                    {LOOKBACK_OPTIONS.map((opt) => (
                      <button
                        key={opt.months}
                        type="button"
                        onClick={() => setLookbackMonths(opt.months)}
                        className={cn(
                          "px-2.5 py-1 text-xs font-medium rounded-md transition-colors",
                          lookbackMonths === opt.months ? "bg-cyan/15 text-cyan" : "text-faint hover:text-subtle"
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="h-[340px] mt-2">
                  <PriceChart
                    history={chartHistory}
                    decisionDate={scenario.decision_date}
                    revealPath={result?.path}
                    playToken={playToken}
                    previewStrike={previewStrike}
                    previewExpiryDate={previewExpiryDate}
                    showMovingAverages={showSma}
                    onRevealDone={() => setPhase("done")}
                  />
                </div>
                <div className="flex items-center flex-wrap gap-x-4 gap-y-1.5 mt-3">
                  <Legend color="bg-cyan" label="Decision date" />
                  {previewExpiryDate && <Legend color="bg-pink" label="Expiry date" />}
                  {previewStrike != null && <Legend color="bg-amber" label="Strike price" />}
                  {showSma && (
                    <>
                      <Legend color="bg-sma20" label="20-day avg" />
                      <Legend color="bg-sma50" label="50-day avg" />
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-4">
              {phase === "done" && result ? (
                <ResultsCard result={result} onPlayAgain={loadScenario} />
              ) : (
                <div className="glass rounded-2xl p-5">
                  <OptionChainPicker
                    scenario={scenario}
                    onConfirm={handleConfirm}
                    onSkip={handleSkip}
                    onPreviewChange={(p) => {
                      setPreviewStrike(p.strike);
                      setPreviewExpiryDate(p.expiryDate);
                    }}
                    disabled={phase === "revealing"}
                  />
                </div>
              )}
            </div>
          </div>
          </>
        )}
      </main>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-[11px] text-faint">
      <span className={`h-2 w-2 rounded-full ${color}`} />
      {label}
    </span>
  );
}
