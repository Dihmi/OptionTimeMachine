import type { Strategy } from "./types";
import { fmtUsd } from "./format";

const CONTRACT_SIZE = 100;

export interface TradeEconomics {
  contractSize: number;
  premiumLabel: "Cost" | "Credit";
  premiumTotal: number;
  capitalRequired: number;
  capitalRequiredLabel: string;
  maxGain: number | null; // null = unlimited
  maxLoss: number;
  breakeven: number;
}

export function computeTradeEconomics(
  strategy: Strategy,
  strike: number,
  premium: number,
  entryPrice: number
): TradeEconomics {
  const premiumTotal = premium * CONTRACT_SIZE;

  switch (strategy) {
    case "long_call":
      return {
        contractSize: CONTRACT_SIZE,
        premiumLabel: "Cost",
        premiumTotal,
        capitalRequired: premiumTotal,
        capitalRequiredLabel: "Premium paid",
        maxGain: null,
        maxLoss: premiumTotal,
        breakeven: strike + premium,
      };
    case "long_put":
      return {
        contractSize: CONTRACT_SIZE,
        premiumLabel: "Cost",
        premiumTotal,
        capitalRequired: premiumTotal,
        capitalRequiredLabel: "Premium paid",
        maxGain: (strike - premium) * CONTRACT_SIZE,
        maxLoss: premiumTotal,
        breakeven: strike - premium,
      };
    case "covered_call":
      return {
        contractSize: CONTRACT_SIZE,
        premiumLabel: "Credit",
        premiumTotal,
        capitalRequired: entryPrice * CONTRACT_SIZE,
        capitalRequiredLabel: "Cost of 100 shares",
        maxGain: (strike - entryPrice + premium) * CONTRACT_SIZE,
        maxLoss: (entryPrice - premium) * CONTRACT_SIZE,
        breakeven: entryPrice - premium,
      };
    case "cash_secured_put":
      return {
        contractSize: CONTRACT_SIZE,
        premiumLabel: "Credit",
        premiumTotal,
        capitalRequired: strike * CONTRACT_SIZE,
        capitalRequiredLabel: "Cash set aside",
        maxGain: premiumTotal,
        maxLoss: (strike - premium) * CONTRACT_SIZE,
        breakeven: strike - premium,
      };
  }
}

export function explainTrade(strategy: Strategy, ticker: string, strike: number, econ: TradeEconomics): string {
  const be = fmtUsd(econ.breakeven);
  const strikeStr = fmtUsd(strike);
  const premium = fmtUsd(econ.premiumTotal);
  const maxLoss = fmtUsd(econ.maxLoss);

  switch (strategy) {
    case "long_call":
      return `You win if ${ticker} closes above ${be} at expiry — profit grows the higher it goes, with no cap. If it finishes at or below the ${strikeStr} strike, the option expires worthless and you lose the full ${premium} you paid. That ${premium} is the most you can lose.`;
    case "long_put":
      return `You win if ${ticker} closes below ${be} at expiry — profit grows the lower it goes, down to zero. If it finishes at or above the ${strikeStr} strike, the option expires worthless and you lose the full ${premium} you paid. That ${premium} is the most you can lose.`;
    case "covered_call":
      return `You keep the ${premium} premium no matter what. If ${ticker} stays below the ${strikeStr} strike, you also keep your shares. If it rises above ${strikeStr}, your shares get called away at that price, capping your gain there — you give up any upside beyond it. Your risk is the same as owning the stock outright: a max loss of ${maxLoss} if it fell to zero, cushioned slightly by the premium.`;
    case "cash_secured_put":
      return `You keep the ${premium} premium if ${ticker} stays above the ${strikeStr} strike. If it falls below that, you're obligated to buy 100 shares at ${strikeStr} — more than they're then worth. Your max loss of ${maxLoss} happens only in the worst case, if the stock fell to zero.`;
  }
}
