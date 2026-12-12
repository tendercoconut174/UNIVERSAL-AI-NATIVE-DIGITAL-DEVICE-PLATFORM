"""One-step cloning of real devices into digital twins."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import select

from udp_runtime.catalog import load_builtin_raw

from ..deps import Context, get_context
from ..models import Blueprint, BlueprintRevision, DeviceInstance
from ..schemas import ClonePhoneIn, ClonePhoneOut
from ..services import blueprints as bp_svc
from ..services import device_link
from ..services import instances as inst_svc
from .instances import _detail

router = APIRouter(prefix="/clone", tags=["clone"])


def _phone_blueprint(ctx: Context) -> Blueprint:
    """The workspace's Smartphone blueprint, added from the catalog if missing."""
    for bp in ctx.db.scalars(
        select(Blueprint)
        .join(BlueprintRevision, BlueprintRevision.blueprint_id == Blueprint.id)
        .where(Blueprint.workspace_id == ctx.workspace.id, BlueprintRevision.version == Blueprint.latest_version)
        .order_by(Blueprint.created_at)
    ):
        latest = bp_svc.get_revision(ctx.db, bp)
        # the plain Smartphone blueprint, not a saved phone with its own look
        if latest.manifest.get("behaviour_model", {}).get("engine") == "bridge:phone" and "appearance" not in latest.manifest:
            return bp
    return bp_svc.create_blueprint(
        ctx.db, ctx.workspace, ctx.user, load_builtin_raw("smartphone"), origin="builtin", changelog="Added when cloning a phone"
    )


@router.post("/phone", response_model=ClonePhoneOut, status_code=201)
def clone_phone(body: ClonePhoneIn, ctx: Context = Depends(get_context)):
    """Create a phone twin and a pairing link to open on the real phone."""
    bp = _phone_blueprint(ctx)
    rev = bp_svc.get_revision(ctx.db, bp)
    existing = set(ctx.db.scalars(select(DeviceInstance.name).where(DeviceInstance.workspace_id == ctx.workspace.id)))
    name = body.name or "My Phone"
    n = 2
    while name in existing:
        name = f"{body.name or 'My Phone'} {n}"
        n += 1
    inst = inst_svc.create_instance(ctx.db, ctx.workspace, ctx.user, bp, rev, name, reason="Cloned from a real phone")
    token = device_link.create_pairing(ctx.db, inst)
    ctx.db.commit()
    return ClonePhoneOut(token=token, connect_path=f"/connect/{token}", instance_id=inst.id, instance=_detail(inst))
