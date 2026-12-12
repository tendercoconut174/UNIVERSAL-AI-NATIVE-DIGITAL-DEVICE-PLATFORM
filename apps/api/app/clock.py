"""Single source of wall-clock time, so tests can control simulated time."""

from datetime import datetime, timezone


def now() -> datetime:
    return datetime.now(timezone.utc)
