"""Ensure the demo account exists: ``python -m app.seed``.

Uses DEMO_USER_EMAIL / DEMO_USER_PASSWORD. Safe to run repeatedly.
"""

from __future__ import annotations

import sys

from sqlalchemy import func, select

from .config import get_settings
from .db import SessionLocal
from .models import User
from .services.provisioning import provision_user


def ensure_demo_user() -> str:
    s = get_settings()
    if not (s.demo_user_email and s.demo_user_password):
        return "DEMO_USER_EMAIL / DEMO_USER_PASSWORD not set; skipping demo user"
    with SessionLocal() as db:
        if db.scalar(select(User).where(func.lower(User.email) == s.demo_user_email.lower())):
            return f"Demo user {s.demo_user_email} already exists"
        provision_user(db, s.demo_user_email, s.demo_user_password, "Demo")
        db.commit()
        return f"Created demo user {s.demo_user_email}"


if __name__ == "__main__":
    print(ensure_demo_user())
    sys.exit(0)
