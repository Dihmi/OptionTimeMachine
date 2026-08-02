export type Strategy = "long_call" | "long_put" | "covered_call" | "cash_secured_put";

export interface Candle {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface StrikeQuote {
  strike: number;
  call_mid: number;
  call_bid: number;
  call_ask: number;
  call_iv: number;
  put_mid: number;
  put_bid: number;
  put_ask: number;
  put_iv: number;
}

export interface ExpiryChain {
  expiry_date: string;
  days_to_expiry: number;
  strikes: StrikeQuote[];
}

export interface Scenario {
  ticker: string;
  name: string;
  sector: string;
  decision_date: string;
  spot: number;
  base_volatility: number;
  risk_free_rate: number;
  dividend_yield: number;
  history: Candle[];
  chains: ExpiryChain[];
}

export interface DecisionRequest {
  ticker: string;
  decision_date: string;
  strategy: Strategy;
  strike: number;
  expiry_date: string;
  contracts: number;
}

export interface RevealPoint {
  date: string;
  close: number;
}

export interface RevealResponse {
  path: RevealPoint[];
  strategy: Strategy;
  contracts: number;
  entry_price: number;
  expiry_price: number;
  premium_per_share: number;
  strategy_pnl: number;
  strategy_pnl_pct: number;
  buy_hold_pnl: number;
  capital_at_risk: number;
  in_the_money: boolean;
  premium_component: number;
  position_component: number;
  explanation: string;
}

export interface TickerInfo {
  symbol: string;
  display_symbol: string;
  name: string;
  sector: string;
}
