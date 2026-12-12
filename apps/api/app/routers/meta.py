from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from udp_runtime import MANIFEST_SCHEMA_VERSION, RUNTIME_CONTRACT_VERSION, __version__, available_engines, manifest_json_schema

from ..db import get_db
from ..deps import Context, get_context
from ..models import Blueprint, DeviceInstance, InstanceEvent
from ..schemas import SummaryOut, WorkspaceOut

router = APIRouter(tags=["meta"])


@router.get("/health")
def health(db: Session = Depends(get_db)):
    db.execute(text("select 1"))
    return {
        "status": "ok",
        "runtime_version": __version__,
        "runtime_contract": RUNTIME_CONTRACT_VERSION,
        "manifest_schema": MANIFEST_SCHEMA_VERSION,
        "engines": available_engines(),
    }


@router.get("/schema/manifest")
def manifest_schema():
    return manifest_json_schema()


@router.get("/workspace/summary", response_model=SummaryOut)
def summary(ctx: Context = Depends(get_context)):
    ws = ctx.workspace.id
    count = lambda q: ctx.db.scalar(q) or 0  # noqa: E731
    bps = count(select(func.count()).select_from(Blueprint).where(Blueprint.workspace_id == ws))
    total = count(select(func.count()).select_from(DeviceInstance).where(DeviceInstance.workspace_id == ws))
    archived = count(
        select(func.count()).select_from(DeviceInstance).where(DeviceInstance.workspace_id == ws, DeviceInstance.status == "archived")
    )
    rows = ctx.db.execute(
        select(InstanceEvent, DeviceInstance.name)
        .join(DeviceInstance, DeviceInstance.id == InstanceEvent.instance_id)
        .where(DeviceInstance.workspace_id == ws, InstanceEvent.type != "instance_created")
        .order_by(InstanceEvent.id.desc())
        .limit(10)
    ).all()
    recent = [
        {"instance_id": e.instance_id, "instance_name": name, "type": e.type, "payload": e.payload, "created_at": e.created_at}
        for e, name in rows
    ]
    return SummaryOut(
        workspace=WorkspaceOut.model_validate(ctx.workspace),
        blueprints=bps,
        instances=total,
        active_instances=total - archived,
        archived_instances=archived,
        recent_events=recent,
    )
