"""A device's look (home screens, apps, wallpaper), its images, and saving a twin as a reusable device."""

from __future__ import annotations

import re
import uuid

from fastapi import APIRouter, Depends, Response

from ..deps import Context, get_context
from ..schemas import AppearanceIn, AssetIn, AssetOut, BlueprintDetail, InstanceDetail, SaveAsDeviceIn
from ..services import appearance as svc
from ..services import blueprints as bp_svc
from ..services import instances as inst_svc
from .blueprints import _detail as blueprint_detail
from .instances import _detail as instance_detail

router = APIRouter(tags=["looks"])


@router.post("/assets", response_model=AssetOut, status_code=201)
def upload_asset(body: AssetIn, ctx: Context = Depends(get_context)):
    """Upload an image (JPEG, PNG or WebP, up to 2 MB) as a base64 data URL."""
    a = svc.store_asset(ctx.db, ctx.workspace, body.data_url)
    ctx.db.commit()
    return AssetOut(id=a.id, content_type=a.content_type, size=a.size)


@router.get("/assets/{asset_id}")
def get_asset(asset_id: str, ctx: Context = Depends(get_context)):
    a = svc.get_asset(ctx.db, ctx.workspace, asset_id)
    return Response(a.data, media_type=a.content_type, headers={"Cache-Control": "private, max-age=31536000, immutable"})


@router.put("/instances/{instance_id}/appearance", response_model=InstanceDetail)
def set_appearance(instance_id: str, body: AppearanceIn, ctx: Context = Depends(get_context)):
    """Give this twin its own look. Other twins, and the saved device, are not changed."""
    inst = inst_svc.get_instance(ctx.db, ctx.workspace, instance_id, lock=True)
    inst.appearance = svc.check(ctx.db, ctx.workspace, body.appearance)
    inst_svc._bump(ctx.db, inst, "Look updated", ctx.user)
    inst_svc._record_events(ctx.db, inst, [{"type": "appearance_updated", "payload": {"pages": len(inst.appearance["pages"])}}])
    ctx.db.commit()
    return instance_detail(inst)


@router.delete("/instances/{instance_id}/appearance", response_model=InstanceDetail)
def clear_appearance(instance_id: str, ctx: Context = Depends(get_context)):
    """Drop this twin's own look and fall back to its saved device's look (if any)."""
    inst = inst_svc.get_instance(ctx.db, ctx.workspace, instance_id, lock=True)
    if inst.appearance is not None:
        inst.appearance = None
        inst_svc._bump(ctx.db, inst, "Look reset", ctx.user)
        ctx.db.commit()
    return instance_detail(inst)


@router.post("/instances/{instance_id}/save-as-device", response_model=BlueprintDetail, status_code=201)
def save_as_device(instance_id: str, body: SaveAsDeviceIn, ctx: Context = Depends(get_context)):
    """Save this twin (look plus what was discovered about the real device) as a new blueprint,
    so you can create any number of independent instances of it later."""
    inst = inst_svc.get_instance(ctx.db, ctx.workspace, instance_id)
    look, _ = svc.effective(inst)
    manifest = svc.with_look(inst.revision.manifest, look)
    manifest["name"] = body.name
    manifest["description"] = body.description or f"Saved from the twin '{inst.name}'."
    slug = re.sub(r"[^a-z0-9]+", "_", body.name.lower()).strip("_")[:40] or "device"
    manifest["device_id"] = f"{slug}_{uuid.uuid4().hex[:6]}"
    info = (inst.binding.info if inst.binding else None) or {}
    discovered = {"source": "discovered", "confidence": 1.0, "note": f"Read from the phone linked to '{inst.name}'"}
    if info.get("model"):
        manifest["model"] = {"value": info["model"], "provenance": discovered}
    if info.get("os"):
        manifest.setdefault("firmware", {})["operating_system"] = {"value": info["os"], "provenance": discovered}
    if info.get("screen"):
        manifest.setdefault("hardware", {})["screen"] = {"value": info["screen"], "provenance": discovered}
    bp = bp_svc.create_blueprint(
        ctx.db, ctx.workspace, ctx.user, manifest, origin="saved_twin",
        changelog=f"Saved from twin '{inst.name}' v{inst.version}", source_blueprint_id=inst.blueprint_id,
    )
    ctx.db.commit()
    return blueprint_detail(ctx, bp)
