from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

Strategy = Literal["long_call", "long_put", "covered_call", "cash_secured_put"]


class Candle(BaseModel):
    date: str
    open: float
    high: float
    low: float
    close: float


class StrikeQuote(BaseModel):
    strike: float
    call_mid: float
    call_bid: float
    call_ask: float
    call_iv: float
    put_mid: float
    put_bid: float
    put_ask: float
    put_iv: float


class ExpiryChain(BaseModel):
    expiry_date: str
    days_to_expiry: int
    strikes: list[StrikeQuote]


class Scenario(BaseModel):
    ticker: str
    name: str
    sector: str
    decision_date: str
    spot: float
    base_volatility: float
    risk_free_rate: float
    dividend_yield: float
    history: list[Candle]
    chains: list[ExpiryChain]


class DecisionRequest(BaseModel):
    ticker: str
    decision_date: str
    strategy: Strategy
    strike: float
    expiry_date: str
    contracts: int = Field(default=1, ge=1, le=500)


class RevealPoint(BaseModel):
    date: str
    close: float


class RevealResponse(BaseModel):
    path: list[RevealPoint]
    strategy: Strategy
    contracts: int
    entry_price: float
    expiry_price: float
    premium_per_share: float
    strategy_pnl: float
    strategy_pnl_pct: float
    buy_hold_pnl: float
    capital_at_risk: float
    in_the_money: bool
    premium_component: float
    position_component: float
    explanation: str
