import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { Strategy } from "@/lib/types";
import { probabilityWorthless } from "@/lib/blackScholes";
import { fmtPct, fmtUsd } from "@/lib/format";

export function PricingExplainer({
  strategy,
  optionType,
  ticker,
  spot,
  strike,
  sigma,
  baseVolatility,
  daysToExpiry,
  riskFreeRate,
  dividendYield,
  premiumTotal,
}: {
  strategy: Strategy;
  optionType: "call" | "put";
  ticker: string;
  spot: number;
  strike: number;
  sigma: number;
  baseVolatility: number;
  daysToExpiry: number;
  riskFreeRate: number;
  dividendYield: number;
  premiumTotal: number;
}) {
  const [open, setOpen] = useState(false);
  const years = daysToExpiry / 365;
  const pWorthless = probabilityWorthless(optionType, spot, strike, sigma, years, riskFreeRate, dividendYield);

  const worthlessIsGood = strategy === "covered_call" || strategy === "cash_secured_put";
  const worthlessCondition =
    optionType === "call"
      ? `${ticker} finishes at or below the ${fmtUsd(strike)} strike`
      : `${ticker} finishes at or above the ${fmtUsd(strike)} strike`;
  const worthlessOutcome = worthlessIsGood
    ? strategy === "covered_call"
      ? `you'd keep both the ${fmtUsd(premiumTotal)} premium and your shares`
      : `you'd keep the ${fmtUsd(premiumTotal)} premium without being assigned shares`
    : `you'd lose the full ${fmtUsd(premiumTotal)} you paid`;

  return (
    <div className="rounded-xl glass overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-4 py-3 text-left cursor-pointer"
      >
        <span className="text-xs font-semibold uppercase tracking-wide text-muted">
          How is this priced, and what are the odds?
        </span>
        {open ? <ChevronUp size={15} className="text-faint" /> : <ChevronDown size={15} className="text-faint" />}
      </button>
      {open && (
        <div className="px-4 pb-4 flex flex-col gap-4 text-[13px] leading-relaxed text-subtle animate-rise">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted mb-1.5">Price mechanics</p>
            <p>
              This price comes from the Black-Scholes model, not a real order book. It weighs {ticker}&rsquo;s current
              price ({fmtUsd(spot)}) against the {fmtUsd(strike)} strike, the {daysToExpiry} days left until expiry,
              this stock&rsquo;s recent annualized volatility (~{fmtPct(baseVolatility)}), and a small constant
              risk-free rate (~{fmtPct(riskFreeRate)}). Strikes further from the current price get a volatility
              &ldquo;skew&rdquo; adjustment — this one is priced off ~{fmtPct(sigma)} effective volatility — and a
              synthetic bid/ask spread is layered on top to mimic real market friction.
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted mb-1.5">
              Odds of expiring worthless
            </p>
            <p>
              Based on that same volatility assumption, the model estimates a{" "}
              <span className="font-mono font-semibold text-text">{fmtPct(pWorthless)}</span> chance this contract
              expires worthless — that {worthlessCondition}. If that happens, {worthlessOutcome}. More volatility or
              more time to expiry pushes this number around; treat it as a rough model estimate, not a guarantee.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
