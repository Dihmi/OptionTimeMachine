import { TrendingUp, TrendingDown, ShieldCheck, Coins } from "lucide-react";
import type { Strategy } from "./types";

export function payoffAtExpiry(
  strategy: Strategy,
  S: number,
  K: number,
  premium: number,
  entryPrice: number
): number {
  switch (strategy) {
    case "long_call":
      return Math.max(0, S - K) - premium;
    case "long_put":
      return Math.max(0, K - S) - premium;
    case "covered_call":
      return Math.min(S, K) - entryPrice + premium;
    case "cash_secured_put":
      return premium - Math.max(0, K - S);
  }
}

export function strategyOptionType(strategy: Strategy): "call" | "put" {
  return strategy === "long_call" || strategy === "covered_call" ? "call" : "put";
}

export const STRATEGY_LABEL: Record<Strategy, string> = {
  long_call: "Long Call",
  long_put: "Long Put",
  covered_call: "Covered Call",
  cash_secured_put: "Cash-Secured Put",
};

export const STRATEGY_ICON: Record<Strategy, typeof TrendingUp> = {
  long_call: TrendingUp,
  long_put: TrendingDown,
  covered_call: ShieldCheck,
  cash_secured_put: Coins,
};

export const STRATEGY_BLURB: Record<Strategy, string> = {
  long_call: "Bet the stock rises above the strike before expiry. Limited risk, unlimited upside.",
  long_put: "Bet the stock falls below the strike before expiry. Limited risk, large upside if it drops.",
  covered_call: "Own the shares, sell a call against them for income. Caps your upside at the strike.",
  cash_secured_put: "Set aside cash, sell a put for income. You may end up buying shares at the strike.",
};

// Fixed illustrative numbers for the strategy-explainer tooltips — these are
// not live pricing, just a clean, representative shape for each payoff curve.
export const STRATEGY_EXAMPLE: Record<Strategy, { entryPrice: number; strike: number; premium: number }> = {
  long_call: { entryPrice: 100, strike: 105, premium: 4 },
  long_put: { entryPrice: 100, strike: 95, premium: 4 },
  covered_call: { entryPrice: 100, strike: 108, premium: 3 },
  cash_secured_put: { entryPrice: 100, strike: 92, premium: 3 },
};

export const PNL_BREAKDOWN_LABELS: Record<Strategy, { premium: string; position: string }> = {
  long_call: { premium: "Premium paid", position: "Value at expiry" },
  long_put: { premium: "Premium paid", position: "Value at expiry" },
  covered_call: { premium: "Premium collected", position: "Stock P&L" },
  cash_secured_put: { premium: "Premium collected", position: "Assignment cost" },
};

export const STRATEGY_DETAIL: Record<Strategy, string> = {
  long_call:
    "You pay a premium upfront for the right (not obligation) to buy 100 shares at the strike price any time before expiry. If the stock rallies well above the strike, your profit grows with it — in theory, without limit. If it doesn't, the most you can lose is the premium you paid. It's the simplest way to bet on a stock rising while risking a small, fixed amount.",
  long_put:
    "You pay a premium upfront for the right to sell 100 shares at the strike price before expiry — effectively a bet the stock falls. If it drops well below the strike, you profit, and the lower it goes the more you make (up to the strike itself, since a stock can't fall below $0). If it doesn't fall, you lose only the premium you paid.",
  covered_call:
    "You own 100 shares and sell someone else the right to buy them from you at the strike price, collecting a premium immediately. If the stock stays below the strike, the option expires worthless and you keep your shares and the premium. If it rallies past the strike, your shares get \"called away\" — you're forced to sell at the strike, capping your upside there. It's a way to generate income from shares you hold, at the cost of a ceiling on how much you can make.",
  cash_secured_put:
    "You set aside enough cash to buy 100 shares at the strike price, then sell a put and collect the premium immediately. If the stock stays above the strike, the put expires worthless and you simply keep the premium. If it falls below, you're obligated to buy 100 shares at the strike — paying more than the current market price, cushioned only by the premium you collected. It's a way to get paid while waiting to buy a stock at a price you'd be happy owning it at.",
};
