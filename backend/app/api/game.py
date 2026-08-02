from __future__ import annotations

from fastapi import APIRouter, HTTPException

from app.data.sp500 import load_sp500
from app.game.scenario import build_scenario
from app.game.settle import settle_decision
from app.schemas.game import DecisionRequest, RevealResponse, Scenario

router = APIRouter()


@router.get("/tickers")
def get_tickers() -> list[dict]:
    return load_sp500()


@router.get("/scenario/new", response_model=Scenario)
def new_scenario() -> Scenario:
    try:
        return build_scenario()
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@router.post("/decision/reveal", response_model=RevealResponse)
def reveal(req: DecisionRequest) -> RevealResponse:
    try:
        return settle_decision(req)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
