"""Endpoints called by real devices (not by signed-in users).

Devices authenticate with ``Authorization: Device <pairing token>``.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, Header
from sqlalchemy.orm import Session

from ..db import get_db
from ..schemas import DeviceHelloIn, DeviceSyncIn
from ..services import device_link as svc

router = APIRouter(prefix="/device-link", tags=["device link"])


@router.post("/hello")
def hello(body: DeviceHelloIn, authorization: str | None = Header(None), db: Session = Depends(get_db)):
    binding, inst = svc.resolve(db, authorization)
    svc.hello(db, binding, inst, body.info)
    db.commit()
    manifest = inst.revision.manifest
    return {
        "instance_id": inst.id,
        "name": inst.name,
        "commands": [c["name"] for c in manifest.get("commands", [])],
        "screen_color": inst.state.get("screen_color"),
        "message": inst.state.get("message"),
        "sync_interval_ms": 1000,
    }


@router.post("/sync")
def sync(body: DeviceSyncIn, authorization: str | None = Header(None), db: Session = Depends(get_db)):
    binding, inst = svc.resolve(db, authorization)
    out = svc.sync(db, binding, inst, body.state, body.events, body.acks)
    db.commit()
    return out
