from __future__ import annotations

import copy
import re

from fastapi import APIRouter, Body, Depends
from fastapi.responses import JSONResponse
from sqlalchemy import func, select

from ..deps import Context, get_context
from ..models import Blueprint, DeviceInstance
from ..schemas import (
    BlueprintCreateIn,
    BlueprintDetail,
    BlueprintOut,
    CreateInstancesIn,
    DuplicateBlueprintIn,
    InstanceOut,
    MetadataIn,
    RevisionCreateIn,
    RevisionOut,
    RevisionSummary,
)
from ..services import blueprints as svc
from ..services import instances as inst_svc
from .instances import instance_out

router = APIRouter(prefix="/blueprints", tags=["blueprints"])


def _counts(ctx: Context) -> dict[str, int]:
    rows = ctx.db.execute(
        select(DeviceInstance.blueprint_id, func.count())
        .where(DeviceInstance.workspace_id == ctx.workspace.id)
        .group_by(DeviceInstance.blueprint_id)
    ).all()
    return {r[0]: r[1] for r in rows}


def _out(bp: Blueprint, count: int) -> BlueprintOut:
    out = BlueprintOut.model_validate(bp)
    out.instance_count = count
    return out


def _detail(ctx: Context, bp: Blueprint) -> BlueprintDetail:
    latest = svc.get_revision(ctx.db, bp)
    return BlueprintDetail(
        **_out(bp, _counts(ctx).get(bp.id, 0)).model_dump(),
        revisions=[RevisionSummary.model_validate(r) for r in bp.revisions],
        latest=RevisionOut.model_validate(latest),
    )


@router.get("", response_model=list[BlueprintOut])
def list_blueprints(ctx: Context = Depends(get_context)):
    counts = _counts(ctx)
    bps = ctx.db.scalars(
        select(Blueprint).where(Blueprint.workspace_id == ctx.workspace.id).order_by(Blueprint.created_at)
    ).all()
    return [_out(b, counts.get(b.id, 0)) for b in bps]


@router.post("", response_model=BlueprintDetail, status_code=201)
def create_blueprint(body: BlueprintCreateIn, ctx: Context = Depends(get_context)):
    bp = svc.create_blueprint(ctx.db, ctx.workspace, ctx.user, body.manifest, origin="manual", changelog=body.changelog)
    ctx.db.commit()
    return _detail(ctx, bp)


@router.post("/import", response_model=BlueprintDetail, status_code=201)
def import_blueprint(doc: dict = Body(...), ctx: Context = Depends(get_context)):
    """Import an exported blueprint document or a bare Device Manifest."""
    manifest = svc.manifest_from_import(doc)
    bp = svc.create_blueprint(ctx.db, ctx.workspace, ctx.user, manifest, origin="imported", changelog="Imported")
    ctx.db.commit()
    return _detail(ctx, bp)


@router.get("/{blueprint_id}", response_model=BlueprintDetail)
def get_blueprint(blueprint_id: str, ctx: Context = Depends(get_context)):
    return _detail(ctx, svc.get_blueprint(ctx.db, ctx.workspace, blueprint_id))


@router.get("/{blueprint_id}/revisions/{version}", response_model=RevisionOut)
def get_revision(blueprint_id: str, version: int, ctx: Context = Depends(get_context)):
    bp = svc.get_blueprint(ctx.db, ctx.workspace, blueprint_id)
    return RevisionOut.model_validate(svc.get_revision(ctx.db, bp, version))


@router.post("/{blueprint_id}/revisions", response_model=BlueprintDetail, status_code=201)
def create_revision(blueprint_id: str, body: RevisionCreateIn, ctx: Context = Depends(get_context)):
    bp = svc.get_blueprint(ctx.db, ctx.workspace, blueprint_id)
    svc.add_revision(ctx.db, bp, ctx.user, body.manifest, body.changelog)
    ctx.db.commit()
    ctx.db.refresh(bp)
    return _detail(ctx, bp)


@router.post("/{blueprint_id}/metadata", response_model=BlueprintDetail, status_code=201)
def edit_metadata(blueprint_id: str, body: MetadataIn, ctx: Context = Depends(get_context)):
    """Edit name/description/tags. Creates a new revision; old ones are untouched."""
    bp = svc.get_blueprint(ctx.db, ctx.workspace, blueprint_id)
    manifest = copy.deepcopy(svc.get_revision(ctx.db, bp).manifest)
    changed = []
    for field in ("name", "description", "tags"):
        value = getattr(body, field)
        if value is not None and value != manifest.get(field):
            manifest[field] = value
            changed.append(field)
    if changed:
        svc.add_revision(ctx.db, bp, ctx.user, manifest, body.changelog or f"Edited {', '.join(changed)}")
        ctx.db.commit()
        ctx.db.refresh(bp)
    return _detail(ctx, bp)


@router.post("/{blueprint_id}/duplicate", response_model=BlueprintDetail, status_code=201)
def duplicate_blueprint(blueprint_id: str, body: DuplicateBlueprintIn, ctx: Context = Depends(get_context)):
    src = svc.get_blueprint(ctx.db, ctx.workspace, blueprint_id)
    manifest = copy.deepcopy(svc.get_revision(ctx.db, src).manifest)
    manifest["name"] = body.name or f"{src.name} (copy)"
    manifest["device_id"] = re.sub(r"[^a-z0-9_]", "_", f"{manifest['device_id']}_copy".lower())
    bp = svc.create_blueprint(
        ctx.db, ctx.workspace, ctx.user, manifest, origin="duplicated",
        changelog=f"Duplicated from '{src.name}' v{src.latest_version}", source_blueprint_id=src.id,
    )
    ctx.db.commit()
    return _detail(ctx, bp)


@router.get("/{blueprint_id}/export")
def export_blueprint(blueprint_id: str, version: int | None = None, ctx: Context = Depends(get_context)):
    bp = svc.get_blueprint(ctx.db, ctx.workspace, blueprint_id)
    rev = svc.get_revision(ctx.db, bp, version)
    filename = re.sub(r"[^A-Za-z0-9_-]+", "-", bp.name).strip("-").lower() or "blueprint"
    return JSONResponse(
        svc.export_document(bp, rev),
        headers={"Content-Disposition": f'attachment; filename="{filename}-v{rev.version}.udp.json"'},
    )


@router.post("/{blueprint_id}/instances", response_model=list[InstanceOut], status_code=201)
def create_instances(blueprint_id: str, body: CreateInstancesIn, ctx: Context = Depends(get_context)):
    bp = svc.get_blueprint(ctx.db, ctx.workspace, blueprint_id)
    rev = svc.get_revision(ctx.db, bp, body.revision)
    start = inst_svc.next_instance_number(ctx.db, ctx.workspace, bp)
    base = body.name or bp.name
    created = []
    for i in range(body.count):
        name = base if body.count == 1 and body.name else f"{base} {start + i:02d}"
        created.append(inst_svc.create_instance(ctx.db, ctx.workspace, ctx.user, bp, rev, name, config=body.config))
    ctx.db.commit()
    return [instance_out(i) for i in created]
