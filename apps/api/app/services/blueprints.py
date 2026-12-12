from __future__ import annotations

import hashlib
import json
from typing import Any

from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.orm import Session

from udp_runtime import validate_manifest
from udp_runtime.behaviours import available_engines

from ..models import Blueprint, BlueprintRevision, DeviceInstance, User, Workspace

EXPORT_FORMAT = "udp-blueprint"
EXPORT_FORMAT_VERSION = 1


def manifest_errors(exc: ValidationError) -> list[dict[str, Any]]:
    return [
        {"loc": ".".join(str(p) for p in e["loc"]), "msg": e["msg"], "type": e["type"]} for e in exc.errors()
    ]


def check_manifest(data: Any) -> dict[str, Any]:
    """Validate a manifest and return its normalised JSON form, or raise 422."""
    if not isinstance(data, dict):
        raise HTTPException(422, {"message": "manifest must be a JSON object"})
    try:
        m = validate_manifest(data)
    except ValidationError as exc:
        raise HTTPException(422, {"message": "Invalid device manifest", "errors": manifest_errors(exc)}) from exc
    if m.behaviour_model.engine not in available_engines():
        raise HTTPException(
            422,
            {
                "message": f"Unknown behaviour engine '{m.behaviour_model.engine}'",
                "errors": [{"loc": "behaviour_model.engine", "msg": f"available: {available_engines()}", "type": "value_error"}],
            },
        )
    out = m.model_dump(mode="json")
    if out.get("appearance") is None:
        out.pop("appearance", None)  # keep manifests without a look unchanged
    return out


def create_blueprint(
    db: Session,
    workspace: Workspace,
    user: User | None,
    manifest: dict[str, Any],
    origin: str,
    changelog: str = "Initial revision",
    source_blueprint_id: str | None = None,
) -> Blueprint:
    manifest = check_manifest(manifest)
    bp = Blueprint(
        workspace_id=workspace.id,
        name=manifest["name"],
        description=manifest.get("description", ""),
        category=manifest["category"],
        origin=origin,
        source_blueprint_id=source_blueprint_id,
        latest_version=1,
        created_by=user.id if user else None,
    )
    db.add(bp)
    db.flush()
    db.add(
        BlueprintRevision(
            blueprint_id=bp.id,
            version=1,
            manifest_version=manifest["manifest_version"],
            manifest=manifest,
            changelog=changelog,
            created_by=user.id if user else None,
        )
    )
    db.flush()
    return bp


def add_revision(db: Session, bp: Blueprint, user: User, manifest: dict[str, Any], changelog: str) -> BlueprintRevision:
    """Append a new immutable revision. Earlier revisions are never touched."""
    manifest = check_manifest(manifest)
    # lock the blueprint row so concurrent edits get distinct version numbers
    db.execute(select(Blueprint).where(Blueprint.id == bp.id).with_for_update())
    version = bp.latest_version + 1
    rev = BlueprintRevision(
        blueprint_id=bp.id,
        version=version,
        manifest_version=manifest["manifest_version"],
        manifest=manifest,
        changelog=changelog or f"Revision {version}",
        created_by=user.id,
    )
    db.add(rev)
    bp.latest_version = version
    bp.name = manifest["name"]
    bp.description = manifest.get("description", "")
    bp.category = manifest["category"]
    db.flush()
    return rev


def get_blueprint(db: Session, workspace: Workspace, blueprint_id: str) -> Blueprint:
    bp = db.get(Blueprint, blueprint_id)
    if bp is None or bp.workspace_id != workspace.id:
        raise HTTPException(404, "Blueprint not found")
    return bp


def get_revision(db: Session, bp: Blueprint, version: int | None = None) -> BlueprintRevision:
    v = version or bp.latest_version
    rev = db.scalar(
        select(BlueprintRevision).where(BlueprintRevision.blueprint_id == bp.id, BlueprintRevision.version == v)
    )
    if rev is None:
        raise HTTPException(404, f"Revision {v} not found")
    return rev


def export_document(bp: Blueprint, rev: BlueprintRevision) -> dict[str, Any]:
    return {
        "format": EXPORT_FORMAT,
        "format_version": EXPORT_FORMAT_VERSION,
        "blueprint": {"name": bp.name, "category": bp.category, "origin": bp.origin, "version": rev.version, "changelog": rev.changelog},
        "manifest": rev.manifest,
    }


def manifest_from_import(doc: Any) -> dict[str, Any]:
    """Accept either an exported blueprint document or a bare manifest."""
    if isinstance(doc, dict) and doc.get("format") == EXPORT_FORMAT:
        if doc.get("format_version") != EXPORT_FORMAT_VERSION:
            raise HTTPException(422, {"message": f"Unsupported export format_version {doc.get('format_version')}"})
        return doc.get("manifest")
    return doc


_IDENTITY_KEYS = {"name", "description", "tags", "device_id"}


def fingerprint(manifest: dict[str, Any]) -> str:
    """Hash of what the device *is*, ignoring naming. Equal fingerprints = duplicates."""
    core = {k: v for k, v in manifest.items() if k not in _IDENTITY_KEYS}
    return hashlib.sha256(json.dumps(core, sort_keys=True, default=str).encode()).hexdigest()[:16]


def delete_blueprints(
    db: Session, workspace: Workspace, ids: list[str], delete_instances: bool
) -> tuple[list[str], list[dict[str, Any]], int]:
    """Delete blueprints (all revisions). Blueprints with instances are skipped unless
    ``delete_instances`` is true, in which case their instances are deleted first."""
    bps = db.scalars(
        select(Blueprint).where(Blueprint.workspace_id == workspace.id, Blueprint.id.in_(ids)).with_for_update()
    ).all()
    found = {b.id for b in bps}
    skipped: list[dict[str, Any]] = [{"id": i, "reason": "not found"} for i in dict.fromkeys(ids) if i not in found]
    deleted: list[str] = []
    instances_deleted = 0
    for bp in bps:
        insts = db.scalars(select(DeviceInstance).where(DeviceInstance.blueprint_id == bp.id)).all()
        if insts and not delete_instances:
            skipped.append({"id": bp.id, "reason": f"has {len(insts)} instance(s)", "instance_count": len(insts)})
            continue
        for inst in insts:
            db.delete(inst)
        instances_deleted += len(insts)
        db.flush()
        db.delete(bp)
        deleted.append(bp.id)
    db.flush()
    return deleted, skipped, instances_deleted
