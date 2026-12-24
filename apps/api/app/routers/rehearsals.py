from __future__ import annotations

from fastapi import APIRouter, Depends, Header, Response
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import Context, get_context
from ..models import Rehearsal
from ..schemas import (
    RehearsalIn,
    RehearsalOut,
    RehearsalReportIn,
    RehearsalStartIn,
    RehearsalStoppedIn,
    RehearsalSummary,
    RehearsalWithCode,
)
from ..services import rehearsals as svc

router = APIRouter(prefix="/rehearsals", tags=["rehearsals"])
device_router = APIRouter(prefix="/rehearse", tags=["rehearsals (device)"])


def _with_code(r: Rehearsal, code: str) -> RehearsalWithCode:
    return RehearsalWithCode(**RehearsalOut.model_validate(r).model_dump(), code=code)


@router.get("", response_model=list[RehearsalSummary])
def list_rehearsals(ctx: Context = Depends(get_context)):
    return svc.listing(ctx.db, ctx.workspace)


@router.post("", response_model=RehearsalWithCode, status_code=201)
def create_rehearsal(body: RehearsalIn, ctx: Context = Depends(get_context)):
    r, code = svc.create(ctx.db, ctx.workspace, body)
    ctx.db.commit()
    return _with_code(r, code)


@router.get("/{rehearsal_id}", response_model=RehearsalOut)
def get_rehearsal(rehearsal_id: str, ctx: Context = Depends(get_context)):
    return svc.get(ctx.db, ctx.workspace, rehearsal_id)


@router.post("/{rehearsal_id}/code", response_model=RehearsalWithCode)
def new_code(rehearsal_id: str, ctx: Context = Depends(get_context)):
    r, code = svc.new_code(ctx.db, ctx.workspace, rehearsal_id)
    ctx.db.commit()
    return _with_code(r, code)


@router.delete("/{rehearsal_id}", status_code=204)
def delete_rehearsal(rehearsal_id: str, ctx: Context = Depends(get_context)):
    ctx.db.delete(svc.get(ctx.db, ctx.workspace, rehearsal_id, lock=True))
    ctx.db.commit()
    return Response(status_code=204)


# Called by rehearse.py on the device, with ``Authorization: Rehearsal <code>``.
def _device(authorization: str | None = Header(None), db: Session = Depends(get_db)) -> tuple[Session, Rehearsal]:
    return db, svc.resolve(db, authorization)


@device_router.get("/recipe")
def recipe(found: tuple[Session, Rehearsal] = Depends(_device)):
    _, r = found
    return {"title": r.title, "change": r.change, "checks": r.checks}


@device_router.post("/start")
def start(body: RehearsalStartIn, found: tuple[Session, Rehearsal] = Depends(_device)):
    db, r = found
    svc.start(r, body.device.model_dump())
    db.commit()
    return {"message": "started"}


@device_router.post("/stopped")
def stopped(body: RehearsalStoppedIn, found: tuple[Session, Rehearsal] = Depends(_device)):
    db, r = found
    svc.stop(r, body.message)
    db.commit()
    return {"message": "noted"}


@device_router.post("/report")
def report(body: RehearsalReportIn, found: tuple[Session, Rehearsal] = Depends(_device)):
    db, r = found
    svc.finish(r, body)
    db.commit()
    return {"message": "sent. Open the rehearsal on the website to read it."}
