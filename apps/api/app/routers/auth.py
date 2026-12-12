from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import Context, get_context
from ..models import User
from ..schemas import LoginIn, MeOut, RegisterIn, TokenOut, UserOut, WorkspaceOut
from ..security import create_access_token, verify_password
from ..services.provisioning import provision_user

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=TokenOut, status_code=201)
def register(body: RegisterIn, db: Session = Depends(get_db)) -> TokenOut:
    user = provision_user(db, body.email, body.password, body.name)
    db.commit()
    return TokenOut(access_token=create_access_token(user.id), user=UserOut.model_validate(user))


@router.post("/login", response_model=TokenOut)
def login(body: LoginIn, db: Session = Depends(get_db)) -> TokenOut:
    user = db.scalar(select(User).where(func.lower(User.email) == body.email.strip().lower()))
    if user is None or not verify_password(body.password, user.password_hash):
        raise HTTPException(401, "Incorrect email or password")
    return TokenOut(access_token=create_access_token(user.id), user=UserOut.model_validate(user))


@router.get("/me", response_model=MeOut)
def me(ctx: Context = Depends(get_context)) -> MeOut:
    return MeOut(user=UserOut.model_validate(ctx.user), workspace=WorkspaceOut.model_validate(ctx.workspace), role=ctx.role)
