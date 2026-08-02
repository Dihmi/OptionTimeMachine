import { useCallback, useMemo, useState } from "react";
import type { Strategy } from "./types";

export interface SessionTrade {
  id: string;
  ticker: string;
  companyName: string;
  decisionDate: string;
  expiryDate: string;
  strategy: Strategy;
  strategyPnl: number;
  premiumComponent: number;
  positionComponent: number;
  capitalAtRisk: number;
  inTheMoney: boolean;
}

export interface SessionSummaryData {
  tradesCount: number;
  skippedCount: number;
  totalPnl: number;
  premiumCollected: number;
  premiumPaid: number;
  positionPnl: number;
}

export function useSession() {
  const [trades, setTrades] = useState<SessionTrade[]>([]);
  const [skippedCount, setSkippedCount] = useState(0);

  const recordTrade = useCallback((trade: SessionTrade) => {
    setTrades((prev) => [...prev, trade]);
  }, []);

  const recordSkip = useCallback(() => {
    setSkippedCount((n) => n + 1);
  }, []);

  const resetSession = useCallback(() => {
    setTrades([]);
    setSkippedCount(0);
  }, []);

  const summary = useMemo<SessionSummaryData>(() => {
    let totalPnl = 0;
    let premiumCollected = 0;
    let premiumPaid = 0;
    let positionPnl = 0;
    for (const t of trades) {
      totalPnl += t.strategyPnl;
      positionPnl += t.positionComponent;
      if (t.premiumComponent >= 0) premiumCollected += t.premiumComponent;
      else premiumPaid += -t.premiumComponent;
    }
    return { tradesCount: trades.length, skippedCount, totalPnl, premiumCollected, premiumPaid, positionPnl };
  }, [trades, skippedCount]);

  return { trades, summary, recordTrade, recordSkip, resetSession };
}
