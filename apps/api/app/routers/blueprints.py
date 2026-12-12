from __future__ import annotations

import copy
import re

from fastapi import APIRouter, Body, Depends, HTTPException, Response
from fastapi.responses import JSONResponse
from sqlalchemy import func, select

from ..deps import Context, get_context
from udp_runtime.catalog import BUILTIN_DEVICES, load_builtin_raw

from ..models import Blueprint, BlueprintRevision, DeviceInstance
from ..schemas import (
    BulkBlueprintDeleteIn,
    BulkResultOut,
    CatalogItem,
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


def _out(bp: Blueprint, count: int, manifest: dict | None = None) -> BlueprintOut:
    out = BlueprintOut.model_validate(bp)
    out.instance_count = count
    if manifest:
        out.device_id = manifest.get("device_id", "")
        out.engine = manifest.get("behaviour_model", {}).get("engine", "")
        out.fingerprint = svc.fingerprint(manifest)
    return out


def _detail(ctx: Context, bp: Blueprint) -> BlueprintDetail:
    latest = svc.get_revision(ctx.db, bp)
    return BlueprintDetail(
        **_out(bp, _counts(ctx).get(bp.id, 0), latest.manifest).model_dump(),
        revisions=[RevisionSummary.model_validate(r) for r in bp.revisions],
        latest=RevisionOut.model_validate(latest),
    )


@router.get("", response_model=list[BlueprintOut])
def list_blueprints(ctx: Context = Depends(get_context)):
    counts = _counts(ctx)
    bps = ctx.db.scalars(
        select(Blueprint).where(Blueprint.workspace_id == ctx.workspace.id).order_by(Blueprint.created_at)
    ).all()
    latest = {
        r.blueprint_id: r.manifest
        for r in ctx.db.scalars(
            select(BlueprintRevision)
            .join(Blueprint, Blueprint.id == BlueprintRevision.blueprint_id)
            .where(Blueprint.workspace_id == ctx.workspace.id, BlueprintRevision.version == Blueprint.latest_version)
        )
    }
    return [_out(b, counts.get(b.id, 0), latest.get(b.id)) for b in bps]


@router.get("/catalog", response_model=list[CatalogItem])
def catalog(ctx: Context = Depends(get_context)):
    """Built-in device types that can be added to the workspace."""
    items = []
    for key in BUILTIN_DEVICES:
        m = load_builtin_raw(key)
        items.append(CatalogItem(key=key, name=m["name"], category=m["category"], description=m.get("description", "")))
    return items


@router.post("/catalog/{key}", response_model=BlueprintDetail, status_code=201)
def add_from_catalog(key: str, ctx: Context = Depends(get_context)):
    if key not in BUILTIN_DEVICES:
        raise HTTPException(404, "Unknown catalog device")
    bp = svc.create_blueprint(ctx.db, ctx.workspace, ctx.user, load_builtin_raw(key), origin="builtin", changelog="Added from catalog")
    ctx.db.commit()
    return _detail(ctx, bp)


@router.post("/bulk-delete", response_model=BulkResultOut)
def bulk_delete(body: BulkBlueprintDeleteIn, ctx: Context = Depends(get_context)):
    """Delete blueprints and all their revisions. Blueprints that still have instances
    are skipped unless delete_instances is true."""
    deleted, skipped, n = svc.delete_blueprints(ctx.db, ctx.workspace, body.ids, body.delete_instances)
    ctx.db.commit()
    return BulkResultOut(deleted=deleted, skipped=skipped, instances_deleted=n)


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


@router.delete("/{blueprint_id}", status_code=204)
def delete_blueprint(blueprint_id: str, delete_instances: bool = False, ctx: Context = Depends(get_context)):
    svc.get_blueprint(ctx.db, ctx.workspace, blueprint_id)
    deleted, skipped, _ = svc.delete_blueprints(ctx.db, ctx.workspace, [blueprint_id], delete_instances)
    if not deleted:
        raise HTTPException(409, {"message": f"Blueprint {skipped[0]['reason']}; pass delete_instances=true to delete them too", **skipped[0]})
    ctx.db.commit()
    return Response(status_code=204)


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
