from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import game
from app.config import get_settings

settings = get_settings()

app = FastAPI(
    title="Option Trading Game",
    version="0.1.0",
    description="Learn options by trading real historical price action.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


app.include_router(game.router, prefix="/api", tags=["game"])
