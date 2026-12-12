from __future__ import annotations

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from udp_runtime.catalog import load_builtin_raw

from ..config import get_settings
from ..models import User, Workspace, WorkspaceMember
from ..security import hash_password
from . import blueprints as bp_service
from . import instances as inst_service


def provision_user(db: Session, email: str, password: str, name: str) -> User:
    """Create a user with one workspace, seeded with the demo thermostat blueprint
    and ``DEMO_INSTANCE_COUNT`` independent instances of it."""
    email = email.strip().lower()
    if db.scalar(select(User).where(func.lower(User.email) == email)):
        raise HTTPException(409, "An account with this email already exists")
    user = User(email=email, name=name.strip() or email.split("@")[0], password_hash=hash_password(password))
    db.add(user)
    db.flush()
    ws = Workspace(name=f"{user.name}'s workspace", owner_id=user.id)
    db.add(ws)
    db.flush()
    db.add(WorkspaceMember(workspace_id=ws.id, user_id=user.id, role="owner"))
    seed_demo_devices(db, ws, user)
    return user


def seed_demo_devices(db: Session, ws: Workspace, user: User) -> None:
    bp = bp_service.create_blueprint(
        db, ws, user, load_builtin_raw("smart_thermostat"), origin="builtin", changelog="Built-in emulated device"
    )
    rev = bp_service.get_revision(db, bp)
    for i in range(1, get_settings().demo_instance_count + 1):
        inst_service.create_instance(db, ws, user, bp, rev, f"Thermostat {i:02d}")
