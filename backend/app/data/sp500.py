from __future__ import annotations

import json
from functools import lru_cache

from app.config import get_settings


@lru_cache
def load_sp500() -> list[dict]:
    return json.loads(get_settings().sp500_json.read_text())


def all_symbols() -> list[str]:
    return [row["symbol"] for row in load_sp500()]
