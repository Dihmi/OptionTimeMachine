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
  entryPrice: number,
  contracts = 1
): TradeEconomics {
  const shares = CONTRACT_SIZE * contracts;
  const premiumTotal = premium * shares;

  switch (strategy) {
    case "long_call":
      return {
        contractSize: shares,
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
        contractSize: shares,
        premiumLabel: "Cost",
        premiumTotal,
        capitalRequired: premiumTotal,
        capitalRequiredLabel: "Premium paid",
        maxGain: (strike - premium) * shares,
        maxLoss: premiumTotal,
        breakeven: strike - premium,
      };
    case "covered_call":
      return {
        contractSize: shares,
        premiumLabel: "Credit",
        premiumTotal,
        capitalRequired: entryPrice * shares,
        capitalRequiredLabel: `Cost of ${shares} shares`,
        maxGain: (strike - entryPrice + premium) * shares,
        maxLoss: (entryPrice - premium) * shares,
        breakeven: entryPrice - premium,
      };
    case "cash_secured_put":
      return {
        contractSize: shares,
        premiumLabel: "Credit",
        premiumTotal,
        capitalRequired: strike * shares,
        capitalRequiredLabel: "Cash set aside",
        maxGain: premiumTotal,
        maxLoss: (strike - premium) * shares,
        breakeven: strike - premium,
      };
  }
}

export function explainTrade(
  strategy: Strategy,
  ticker: string,
  strike: number,
  econ: TradeEconomics,
  contracts = 1
): string {
  const be = fmtUsd(econ.breakeven);
  const strikeStr = fmtUsd(strike);
  const premium = fmtUsd(econ.premiumTotal);
  const maxLoss = fmtUsd(econ.maxLoss);
  const shares = econ.contractSize;
  const lot = contracts > 1 ? ` across ${contracts} contracts (${shares} shares)` : "";

  switch (strategy) {
    case "long_call":
      return `You win if ${ticker} closes above ${be} at expiry — profit grows the higher it goes, with no cap. If it finishes at or below the ${strikeStr} strike, the option expires worthless and you lose the full ${premium} you paid${lot}. That ${premium} is the most you can lose.`;
    case "long_put":
      return `You win if ${ticker} closes below ${be} at expiry — profit grows the lower it goes, down to zero. If it finishes at or above the ${strikeStr} strike, the option expires worthless and you lose the full ${premium} you paid${lot}. That ${premium} is the most you can lose.`;
    case "covered_call":
      return `You keep the ${premium} premium${lot} no matter what. If ${ticker} stays below the ${strikeStr} strike, you also keep your shares. If it rises above ${strikeStr}, your shares get called away at that price, capping your gain there — you give up any upside beyond it. Your risk is the same as owning the stock outright: a max loss of ${maxLoss} if it fell to zero, cushioned slightly by the premium.`;
    case "cash_secured_put":
      return `You keep the ${premium} premium${lot} if ${ticker} stays above the ${strikeStr} strike. If it falls below that, you're obligated to buy ${shares} shares at ${strikeStr} — more than they're then worth. Your max loss of ${maxLoss} happens only in the worst case, if the stock fell to zero.`;
  }
}
