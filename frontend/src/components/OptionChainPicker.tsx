import { useEffect, useMemo, useState } from "react";
import { Minus, Plus } from "lucide-react";
import type { Scenario, Strategy } from "@/lib/types";
import {
  STRATEGY_BLURB,
  STRATEGY_DETAIL,
  STRATEGY_EXAMPLE,
  STRATEGY_ICON,
  STRATEGY_LABEL,
  strategyOptionType,
} from "@/lib/payoff";
import { computeTradeEconomics, explainTrade } from "@/lib/tradeMath";
import { probabilityWorthless } from "@/lib/blackScholes";
import { fmtPct, fmtUsd } from "@/lib/format";
import { cn } from "@/lib/cn";
import { PayoffDiagram } from "./PayoffDiagram";
import { InfoTooltip } from "./InfoTooltip";
import { PricingExplainer } from "./PricingExplainer";

export function OptionChainPicker({
  scenario,
  onConfirm,
  onSkip,
  onPreviewChange,
  disabled,
}: {
  scenario: Scenario;
  onConfirm: (d: { strategy: Strategy; strike: number; expiryDate: string; premium: number; contracts: number }) => void;
  onSkip?: () => void;
  onPreviewChange?: (preview: { strike: number | null; expiryDate: string | null }) => void;
  disabled?: boolean;
}) {
  const [strategy, setStrategy] = useState<Strategy>("long_call");
  const [expiryIdx, setExpiryIdx] = useState(0);
  const [strike, setStrike] = useState<number | null>(null);
  const [contracts, setContracts] = useState(1);

  function adjustContracts(delta: number) {
    setContracts((c) => Math.min(500, Math.max(1, c + delta)));
  }

  const chain = scenario.chains[expiryIdx];

  useEffect(() => {
    onPreviewChange?.({ strike, expiryDate: chain?.expiry_date ?? null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strike, chain?.expiry_date]);
  const optionType = strategyOptionType(strategy);
  const isBuy = strategy === "long_call" || strategy === "long_put";

  const rows = useMemo(() => {
    if (!chain) return [];
    return [...chain.strikes].sort((a, b) => a.strike - b.strike);
  }, [chain]);

  const selectedQuote = rows.find((r) => r.strike === strike) ?? null;
  const premium = selectedQuote
    ? optionType === "call"
      ? isBuy
        ? selectedQuote.call_ask
        : selectedQuote.call_bid
      : isBuy
        ? selectedQuote.put_ask
        : selectedQuote.put_bid
    : null;
  const sigma = selectedQuote ? (optionType === "call" ? selectedQuote.call_iv : selectedQuote.put_iv) : null;
  const econ =
    strike !== null && premium !== null
      ? computeTradeEconomics(strategy, strike, premium, scenario.spot, contracts)
      : null;
  // For long options, "capital required" and "premium paid" are the same
  // number — only show it once, and the premium-as-%-of-trade-value figure
  // is only meaningful for the credit strategies (for long options it'd
  // always read a trivial 100%).
  const showCapitalRequired = strategy === "covered_call" || strategy === "cash_secured_put";

  function selectStrategy(s: Strategy) {
    setStrategy(s);
    setStrike(null);
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted mb-2">Choose your strategy</p>
        <div className="grid grid-cols-2 gap-2.5">
          {(Object.keys(STRATEGY_LABEL) as Strategy[]).map((s) => {
            const Icon = STRATEGY_ICON[s];
            const active = s === strategy;
            return (
              <div
                key={s}
                role="button"
                tabIndex={0}
                onClick={() => selectStrategy(s)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    selectStrategy(s);
                  }
                }}
                className={cn(
                  "text-left rounded-xl border px-3.5 py-3 transition-all duration-200 cursor-pointer",
                  active
                    ? "border-transparent bg-gradient-to-br from-violet/20 via-cyan/10 to-transparent glow-violet ring-1 ring-violet/60"
                    : "border-line bg-elevated/60 hover:bg-hover"
                )}
              >
                <div className="flex items-center gap-2">
                  <Icon size={16} className={active ? "text-violet" : "text-muted"} />
                  <span className={cn("text-sm font-semibold", active ? "text-text" : "text-subtle")}>
                    {STRATEGY_LABEL[s]}
                  </span>
                  <InfoTooltip text={STRATEGY_DETAIL[s]} className="ml-auto">
                    <p className="text-[10px] uppercase tracking-wide text-muted mb-1.5">Payoff at expiry</p>
                    <PayoffDiagram
                      strategy={s}
                      strike={STRATEGY_EXAMPLE[s].strike}
                      premium={STRATEGY_EXAMPLE[s].premium}
                      entryPrice={STRATEGY_EXAMPLE[s].entryPrice}
                    />
                  </InfoTooltip>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-muted">{STRATEGY_BLURB[s]}</p>
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted mb-2">Expiry</p>
        <div className="flex gap-2">
          {scenario.chains.map((c, i) => (
            <button
              key={c.expiry_date}
              type="button"
              onClick={() => { setExpiryIdx(i); setStrike(null); }}
              className={cn(
                "rounded-lg px-3 py-1.5 text-sm font-medium border transition-colors",
                i === expiryIdx
                  ? "border-cyan/60 bg-cyan/10 text-cyan"
                  : "border-line bg-elevated/60 text-subtle hover:bg-hover"
              )}
            >
              {c.expiry_date} · {c.days_to_expiry}d
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-baseline justify-between mb-2">
          <span className="flex items-center gap-1.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Strike ({optionType === "call" ? "Call" : "Put"} {isBuy ? "ask" : "bid"})
            </p>
            <InfoTooltip
              text={
                "ATM (at the money): strike ≈ current price. ITM (in the money): the option already has intrinsic value — a call with a strike below the stock price, or a put with a strike above it. OTM (out of the money): no intrinsic value yet; the stock still needs to move past the strike before expiry."
              }
            />
          </span>
          <p className="text-[11px] text-faint">1 contract = 100 shares</p>
        </div>
        <div className="flex items-center justify-between px-3.5 py-1 text-[10px] uppercase tracking-wide text-faint">
          <span className="w-14">Strike</span>
          <span className="w-9 text-center">Moneyness</span>
          <span className="w-14 text-right">Premium</span>
          <span className="flex items-center gap-1 w-16 justify-end text-right">
            Worthless
            <InfoTooltip text="Model-estimated (Black-Scholes) probability this contract expires worthless, based on this strike's effective volatility and time to expiry. Same figure shown in the pricing panel below once you pick a strike." />
          </span>
        </div>
        <div className="rounded-xl border border-line overflow-hidden">
          {rows.map((row) => {
            const rowPremium =
              optionType === "call" ? (isBuy ? row.call_ask : row.call_bid) : isBuy ? row.put_ask : row.put_bid;
            const rowSigma = optionType === "call" ? row.call_iv : row.put_iv;
            const rowYears = chain.days_to_expiry / 365;
            const rowPWorthless = probabilityWorthless(
              optionType,
              scenario.spot,
              row.strike,
              rowSigma,
              rowYears,
              scenario.risk_free_rate,
              scenario.dividend_yield
            );
            const atm = Math.abs(row.strike - scenario.spot) < scenario.spot * 0.02;
            const inTheMoney = optionType === "call" ? row.strike < scenario.spot : row.strike > scenario.spot;
            const active = row.strike === strike;
            return (
              <button
                key={row.strike}
                type="button"
                onClick={() => setStrike(row.strike)}
                className={cn(
                  "w-full flex items-center justify-between px-3.5 py-2 text-sm transition-colors border-b border-line last:border-b-0",
                  active ? "bg-violet/15" : "hover:bg-hover",
                  !active && atm && "bg-cyan/5",
                  !active && !atm && inTheMoney && "bg-up/5"
                )}
              >
                <span className="font-mono text-text w-14">${row.strike.toFixed(2)}</span>
                <span
                  className={cn(
                    "text-[10px] uppercase tracking-wide w-9 text-center",
                    atm ? "text-cyan" : inTheMoney ? "text-up" : "text-faint"
                  )}
                >
                  {atm ? "ATM" : inTheMoney ? "ITM" : "OTM"}
                </span>
                <span className="font-mono text-subtle w-14 text-right">{fmtUsd(rowPremium)}</span>
                <span className="font-mono text-faint w-16 text-right">{fmtPct(rowPWorthless)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {strike !== null && econ && (
        <div className="rounded-xl glass p-4 animate-rise">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Trade summary</p>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-faint">Contracts</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => adjustContracts(-1)}
                  disabled={contracts <= 1}
                  aria-label="Decrease contracts"
                  className="flex items-center justify-center h-6 w-6 rounded-md border border-line bg-elevated/60 text-subtle hover:bg-hover disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Minus size={12} />
                </button>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={500}
                  value={contracts}
                  onChange={(e) => {
                    const n = parseInt(e.target.value, 10);
                    setContracts(Number.isFinite(n) ? Math.min(500, Math.max(1, n)) : 1);
                  }}
                  className="w-12 text-center font-mono text-sm bg-elevated/60 border border-line rounded-md py-0.5 text-text [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                <button
                  type="button"
                  onClick={() => adjustContracts(1)}
                  disabled={contracts >= 500}
                  aria-label="Increase contracts"
                  className="flex items-center justify-center h-6 w-6 rounded-md border border-line bg-elevated/60 text-subtle hover:bg-hover disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Plus size={12} />
                </button>
              </div>
            </div>
          </div>
          <p className="text-[13px] leading-relaxed text-subtle mb-3">
            {explainTrade(strategy, scenario.ticker, strike, econ, contracts)}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <EconStat
              label={`Premium ${econ.premiumLabel === "Credit" ? "collected" : "paid"}`}
              value={fmtUsd(econ.premiumTotal)}
              sub={
                showCapitalRequired && econ.capitalRequired > 0
                  ? fmtPct(econ.premiumTotal / econ.capitalRequired)
                  : undefined
              }
              tone={econ.premiumLabel === "Credit" ? "up" : "down"}
            />
            {showCapitalRequired && (
              <EconStat label={econ.capitalRequiredLabel} value={fmtUsd(econ.capitalRequired)} />
            )}
            <EconStat label="Breakeven price" value={fmtUsd(econ.breakeven)} />
            <EconStat
              label="Max gain"
              value={econ.maxGain === null ? "Unlimited" : fmtUsd(econ.maxGain)}
              tone="up"
            />
            <EconStat label="Max loss" value={fmtUsd(econ.maxLoss)} tone="down" />
          </div>
        </div>
      )}

      {strike !== null && sigma !== null && econ && (
        <PricingExplainer
          strategy={strategy}
          optionType={optionType}
          ticker={scenario.ticker}
          spot={scenario.spot}
          strike={strike}
          sigma={sigma}
          baseVolatility={scenario.base_volatility}
          daysToExpiry={chain.days_to_expiry}
          riskFreeRate={scenario.risk_free_rate}
          dividendYield={scenario.dividend_yield}
          premiumTotal={econ.premiumTotal}
        />
      )}

      <div className="mt-1 flex gap-2">
        <button
          type="button"
          disabled={disabled}
          onClick={onSkip}
          className={cn(
            "rounded-xl py-3 px-4 text-sm font-semibold tracking-wide transition-all",
            !disabled ? "bg-elevated text-subtle hover:bg-hover cursor-pointer" : "bg-elevated/50 text-faint cursor-not-allowed"
          )}
        >
          Skip
        </button>
        <button
          type="button"
          disabled={disabled || strike === null || premium === null}
          onClick={() =>
            strike !== null &&
            premium !== null &&
            onConfirm({ strategy, strike, expiryDate: chain.expiry_date, premium, contracts })
          }
          className={cn(
            "flex-1 rounded-xl py-3 text-sm font-bold tracking-wide transition-all",
            strike !== null && !disabled
              ? "bg-gradient-to-r from-violet to-pink text-white hover:brightness-110 glow-violet cursor-pointer"
              : "bg-elevated text-faint cursor-not-allowed"
          )}
        >
          Lock in trade
        </button>
      </div>
    </div>
  );
}

function EconStat({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "up" | "down";
}) {
  return (
    <div className="rounded-lg bg-elevated/60 px-3 py-2">
      <p className="text-[10px] uppercase tracking-wide text-muted">{label}</p>
      <p className="flex items-baseline gap-1.5 mt-0.5">
        <span
          className={cn(
            "text-sm font-mono font-semibold",
            tone === "up" ? "text-up" : tone === "down" ? "text-down" : "text-text"
          )}
        >
          {value}
        </span>
        {sub && <span className="text-[11px] font-mono text-muted">{sub}</span>}
      </p>
    </div>
  );
}
