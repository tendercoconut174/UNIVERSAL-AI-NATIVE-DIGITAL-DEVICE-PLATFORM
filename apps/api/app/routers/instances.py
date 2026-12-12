from __future__ import annotations

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy import select

from ..deps import Context, get_context
from ..models import DeviceCommand, DeviceInstance, InstanceEvent, InstanceVersion
from ..schemas import (
    BulkArchiveIn,
    BulkIdsIn,
    BulkResultOut,
    CommandIn,
    CommandOut,
    CompareOut,
    CopyIn,
    DeviceCommandOut,
    PairingOut,
    DiffRow,
    EventOut,
    InstanceDetail,
    InstanceOut,
    InstanceUpdateIn,
    RestoreIn,
    StateOut,
    VersionOut,
)
from ..services import appearance as appearance_svc
from ..services import device_link
from ..services import instances as svc

router = APIRouter(prefix="/instances", tags=["instances"])


def instance_out(inst: DeviceInstance) -> InstanceOut:
    return InstanceOut(
        id=inst.id,
        name=inst.name,
        status=inst.status,
        execution_mode=inst.execution_mode,
        blueprint_id=inst.blueprint_id,
        blueprint_name=inst.blueprint.name,
        blueprint_version=inst.revision.version,
        category=inst.blueprint.category,
        engine=inst.revision.manifest.get("behaviour_model", {}).get("engine", ""),
        config=inst.config,
        state=inst.state,
        extensions=inst.extensions,
        version=inst.version,
        forked_from_id=inst.forked_from_id,
        forked_from_version=inst.forked_from_version,
        copied_from_id=inst.copied_from_id,
        online=device_link.is_online(inst.binding) if device_link.supports_binding(inst.revision.manifest) else None,
        created_at=inst.created_at,
        updated_at=inst.updated_at,
        last_simulated_at=inst.last_simulated_at,
    )


def _detail(inst: DeviceInstance) -> InstanceDetail:
    manifest = inst.revision.manifest
    health = svc._device(inst).health()
    health["mode"] = inst.execution_mode
    health["status"] = "archived" if inst.status != "active" else health["status"]
    look, look_source = appearance_svc.effective(inst)
    return InstanceDetail(
        **instance_out(inst).model_dump(),
        manifest=manifest,
        allowed_config_keys=sorted(svc.allowed_config_keys(manifest)),
        health=health,
        supports_binding=device_link.supports_binding(manifest),
        binding=device_link.binding_view(inst.binding),
        appearance=look,
        appearance_source=look_source,
    )


def _locked(ctx: Context, instance_id: str) -> DeviceInstance:
    return svc.get_instance(ctx.db, ctx.workspace, instance_id, lock=True)


@router.get("", response_model=list[InstanceOut])
def list_instances(
    status: str | None = Query(None, pattern="^(active|archived)$"),
    blueprint_id: str | None = None,
    ctx: Context = Depends(get_context),
):
    q = select(DeviceInstance).where(DeviceInstance.workspace_id == ctx.workspace.id)
    if status:
        q = q.where(DeviceInstance.status == status)
    if blueprint_id:
        q = q.where(DeviceInstance.blueprint_id == blueprint_id)
    insts = ctx.db.scalars(q.order_by(DeviceInstance.created_at, DeviceInstance.name).with_for_update()).all()
    for i in insts:
        svc.tick(ctx.db, i)
    ctx.db.commit()
    return [instance_out(i) for i in insts]


@router.post("/bulk-delete", response_model=BulkResultOut)
def bulk_delete(body: BulkIdsIn, ctx: Context = Depends(get_context)):
    deleted, skipped = svc.delete_instances(ctx.db, ctx.workspace, body.ids)
    ctx.db.commit()
    return BulkResultOut(deleted=deleted, skipped=skipped)


@router.post("/bulk-archive", response_model=BulkResultOut)
def bulk_archive(body: BulkArchiveIn, ctx: Context = Depends(get_context)):
    updated, skipped = [], []
    for instance_id in dict.fromkeys(body.ids):
        inst = ctx.db.scalar(
            select(DeviceInstance)
            .where(DeviceInstance.id == instance_id, DeviceInstance.workspace_id == ctx.workspace.id)
            .with_for_update()
        )
        if inst is None:
            skipped.append({"id": instance_id, "reason": "not found"})
            continue
        svc.set_status(ctx.db, inst, ctx.user, "archived" if body.archived else "active")
        updated.append(inst.id)
    ctx.db.commit()
    return BulkResultOut(updated=updated, skipped=skipped)


@router.get("/compare", response_model=CompareOut)
def compare(a: str, b: str, ctx: Context = Depends(get_context)):
    ia, ib = _locked(ctx, a), _locked(ctx, b)
    svc.tick(ctx.db, ia)
    svc.tick(ctx.db, ib)
    ctx.db.commit()
    return CompareOut(
        a=instance_out(ia),
        b=instance_out(ib),
        state=[DiffRow(**r) for r in svc.diff(ia.state, ib.state)],
        config=[DiffRow(**r) for r in svc.diff(ia.config, ib.config)],
        same_blueprint_revision=ia.blueprint_revision_id == ib.blueprint_revision_id,
    )


@router.get("/{instance_id}", response_model=InstanceDetail)
def get_instance(instance_id: str, ctx: Context = Depends(get_context)):
    inst = _locked(ctx, instance_id)
    svc.tick(ctx.db, inst)
    ctx.db.commit()
    return _detail(inst)


@router.get("/{instance_id}/state", response_model=StateOut)
def get_state(instance_id: str, ctx: Context = Depends(get_context)):
    """Lightweight endpoint for live polling."""
    inst = _locked(ctx, instance_id)
    svc.tick(ctx.db, inst)
    ctx.db.commit()
    return StateOut(id=inst.id, version=inst.version, status=inst.status, state=inst.state, last_simulated_at=inst.last_simulated_at)


@router.patch("/{instance_id}", response_model=InstanceDetail)
def update_instance(instance_id: str, body: InstanceUpdateIn, ctx: Context = Depends(get_context)):
    inst = _locked(ctx, instance_id)
    svc.update_instance(ctx.db, inst, ctx.user, body.name, body.config)
    ctx.db.commit()
    return _detail(inst)


@router.post("/{instance_id}/commands", response_model=CommandOut)
def run_command(instance_id: str, body: CommandIn, response: Response, ctx: Context = Depends(get_context)):
    inst = _locked(ctx, instance_id)
    result = svc.execute_command(ctx.db, inst, ctx.user, body.command, body.params)
    ctx.db.commit()
    if not result["ok"]:
        response.status_code = 422
    return CommandOut(**result, instance_version=inst.version)


@router.get("/{instance_id}/events", response_model=list[EventOut])
def list_events(instance_id: str, limit: int = Query(50, ge=1, le=500), ctx: Context = Depends(get_context)):
    inst = svc.get_instance(ctx.db, ctx.workspace, instance_id)
    return ctx.db.scalars(
        select(InstanceEvent).where(InstanceEvent.instance_id == inst.id).order_by(InstanceEvent.id.desc()).limit(limit)
    ).all()


@router.get("/{instance_id}/versions", response_model=list[VersionOut])
def list_versions(instance_id: str, ctx: Context = Depends(get_context)):
    inst = svc.get_instance(ctx.db, ctx.workspace, instance_id)
    return ctx.db.scalars(
        select(InstanceVersion).where(InstanceVersion.instance_id == inst.id).order_by(InstanceVersion.version.desc())
    ).all()


@router.post("/{instance_id}/restore", response_model=InstanceDetail)
def restore(instance_id: str, body: RestoreIn, ctx: Context = Depends(get_context)):
    inst = _locked(ctx, instance_id)
    svc.restore_instance(ctx.db, inst, ctx.user, body.version)
    ctx.db.commit()
    return _detail(inst)


@router.post("/{instance_id}/reset", response_model=InstanceDetail)
def reset(instance_id: str, ctx: Context = Depends(get_context)):
    inst = _locked(ctx, instance_id)
    svc.reset_instance(ctx.db, inst, ctx.user)
    ctx.db.commit()
    return _detail(inst)


@router.post("/{instance_id}/duplicate", response_model=InstanceDetail, status_code=201)
def duplicate(instance_id: str, body: CopyIn, ctx: Context = Depends(get_context)):
    inst = _locked(ctx, instance_id)
    new = svc.copy_instance(ctx.db, inst, ctx.user, body.name, fork=False)
    ctx.db.commit()
    return _detail(new)


@router.post("/{instance_id}/fork", response_model=InstanceDetail, status_code=201)
def fork(instance_id: str, body: CopyIn, ctx: Context = Depends(get_context)):
    inst = _locked(ctx, instance_id)
    new = svc.copy_instance(ctx.db, inst, ctx.user, body.name, fork=True)
    ctx.db.commit()
    return _detail(new)


@router.post("/{instance_id}/archive", response_model=InstanceDetail)
def archive(instance_id: str, ctx: Context = Depends(get_context)):
    inst = _locked(ctx, instance_id)
    svc.set_status(ctx.db, inst, ctx.user, "archived")
    ctx.db.commit()
    return _detail(inst)


@router.post("/{instance_id}/unarchive", response_model=InstanceDetail)
def unarchive(instance_id: str, ctx: Context = Depends(get_context)):
    inst = _locked(ctx, instance_id)
    svc.set_status(ctx.db, inst, ctx.user, "active")
    ctx.db.commit()
    return _detail(inst)


@router.delete("/{instance_id}", status_code=204)
def delete(instance_id: str, ctx: Context = Depends(get_context)):
    inst = _locked(ctx, instance_id)
    ctx.db.delete(inst)
    ctx.db.commit()
    return Response(status_code=204)


@router.post("/{instance_id}/pairing", response_model=PairingOut)
def create_pairing(instance_id: str, ctx: Context = Depends(get_context)):
    """Create a fresh pairing link for a real device. Any previous link stops working."""
    inst = _locked(ctx, instance_id)
    token = device_link.create_pairing(ctx.db, inst)
    ctx.db.commit()
    return PairingOut(token=token, connect_path=f"/connect/{token}", instance_id=inst.id)


@router.delete("/{instance_id}/pairing", status_code=204)
def delete_pairing(instance_id: str, ctx: Context = Depends(get_context)):
    inst = _locked(ctx, instance_id)
    device_link.unpair(ctx.db, inst)
    ctx.db.commit()
    return Response(status_code=204)


@router.get("/{instance_id}/device-commands", response_model=list[DeviceCommandOut])
def device_commands(instance_id: str, limit: int = Query(20, ge=1, le=100), ctx: Context = Depends(get_context)):
    inst = svc.get_instance(ctx.db, ctx.workspace, instance_id)
    return ctx.db.scalars(
        select(DeviceCommand).where(DeviceCommand.instance_id == inst.id).order_by(DeviceCommand.id.desc()).limit(limit)
    ).all()
