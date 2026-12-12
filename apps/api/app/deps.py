from __future__ import annotations

from dataclasses import dataclass

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from .db import get_db
from .models import User, Workspace, WorkspaceMember
from .security import decode_access_token

bearer = HTTPBearer(auto_error=False)


@dataclass
class Context:
    db: Session
    user: User
    workspace: Workspace
    role: str


def get_current_user(
    creds: HTTPAuthorizationCredentials | None = Depends(bearer), db: Session = Depends(get_db)
) -> User:
    if creds is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not authenticated")
    user_id = decode_access_token(creds.credentials)
    user = db.get(User, user_id) if user_id else None
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid or expired token")
    return user


def get_context(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Context:
    # Phase 1: every user has exactly one workspace. Multi-workspace selection
    # (e.g. an X-Workspace-Id header) slots in here later.
    row = db.execute(
        select(Workspace, WorkspaceMember.role)
        .join(WorkspaceMember, WorkspaceMember.workspace_id == Workspace.id)
        .where(WorkspaceMember.user_id == user.id)
        .order_by(Workspace.created_at)
    ).first()
    if row is None:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "No workspace")
    return Context(db=db, user=user, workspace=row[0], role=row[1])
