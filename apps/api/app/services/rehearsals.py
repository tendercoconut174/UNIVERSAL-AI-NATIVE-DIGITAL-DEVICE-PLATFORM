"""Rehearsals: a change is written on the website, tried on a throwaway copy of the
device by ``rehearse.py``, and the report comes back here.

The website never pushes anything to a device. A person starts each rehearsal on
the device itself, with a code that works for one rehearsal and one day.
"""

from __future__ import annotations

import hashlib
import secrets
from datetime import timedelta

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import clock
from ..models import Rehearsal, Workspace
from ..schemas import RehearsalIn, RehearsalReportIn

CODE_LIFETIME = timedelta(days=1)
FINISHED = {"passed", "caution", "failed"}


def _hash(code: str) -> str:
    return hashlib.sha256(code.encode()).hexdigest()


def _give_code(r: Rehearsal) -> str:
    # token_hex, not token_urlsafe: a code starting with "-" would be read as an option
    code = secrets.token_hex(16)
    r.code_hash = _hash(code)
    r.code_expires_at = clock.now() + CODE_LIFETIME
    return code


def create(db: Session, ws: Workspace, body: RehearsalIn) -> tuple[Rehearsal, str]:
    change = body.change.replace("\r\n", "\n").strip()
    title = body.title.strip() or change.splitlines()[0][:120]
    checks = [c.strip() for c in body.checks if c.strip()]
    r = Rehearsal(workspace_id=ws.id, title=title, change=change, checks=checks, status="waiting", device={}, message="", created_at=clock.now())
    code = _give_code(r)
    db.add(r)
    db.flush()
    return r, code


def listing(db: Session, ws: Workspace) -> list[Rehearsal]:
    q = select(Rehearsal).where(Rehearsal.workspace_id == ws.id).order_by(Rehearsal.created_at.desc()).limit(200)
    return list(db.scalars(q))


def get(db: Session, ws: Workspace, rehearsal_id: str, lock: bool = False) -> Rehearsal:
    q = select(Rehearsal).where(Rehearsal.id == rehearsal_id, Rehearsal.workspace_id == ws.id)
    r = db.scalar(q.with_for_update() if lock else q)
    if r is None:
        raise HTTPException(404, "Rehearsal not found")
    return r


def new_code(db: Session, ws: Workspace, rehearsal_id: str) -> tuple[Rehearsal, str]:
    """Replace the code, for example after the page showing it was closed. The old one stops working."""
    r = get(db, ws, rehearsal_id, lock=True)
    if r.status in FINISHED:
        raise HTTPException(409, "This rehearsal is finished. Run it again to get a new one.")
    code = _give_code(r)
    r.status, r.message, r.started_at = "waiting", "", None
    db.flush()
    return r, code


# ------------------------------------------------------------ the device's side
def resolve(db: Session, authorization: str | None) -> Rehearsal:
    if not authorization or not authorization.startswith("Rehearsal "):
        raise HTTPException(401, "Missing rehearsal code")
    code = authorization[len("Rehearsal ") :].strip()
    r = db.scalar(select(Rehearsal).where(Rehearsal.code_hash == _hash(code)).with_for_update())
    if r is None:
        raise HTTPException(401, "This code is not valid. Get a new one from the rehearsal's page.")
    if r.status in FINISHED:
        raise HTTPException(409, "This rehearsal is already finished. Run it again from its page.")
    # A rehearsal that began in time may still report after its code expires.
    if clock.now() > r.code_expires_at and r.status != "running":
        raise HTTPException(401, "This code has expired. Get a new one from the rehearsal's page.")
    return r


def start(r: Rehearsal, device: dict) -> None:
    r.status, r.device, r.message, r.started_at = "running", device, "", clock.now()


def stop(r: Rehearsal, message: str) -> None:
    r.status, r.message = "stopped", message


def finish(r: Rehearsal, report: RehearsalReportIn) -> None:
    r.device = report.device.model_dump()
    r.report = report.model_dump(exclude={"device"})
    r.status, r.message, r.finished_at = report.result, "", clock.now()
