from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

_ENV_FILE = Path(__file__).resolve().parents[2] / ".env"
_DATA_DIR = Path(__file__).resolve().parents[1] / "data"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(_ENV_FILE),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    data_dir: Path = _DATA_DIR
    price_cache_dir: Path = _DATA_DIR / "price_cache"
    sp500_json: Path = _DATA_DIR / "sp500.json"
    frontend_origin: str = "http://localhost:5173"
    tiingo_api_key: str = ""


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    settings.price_cache_dir.mkdir(parents=True, exist_ok=True)
    return settings
