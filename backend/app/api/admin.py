from __future__ import annotations

import json

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session

from ..db import AuditLog, RefreshToken, User, audit, get_db, utcnow
from ..schemas import AdminUserUpdate, UserOut
from ..security import admin_user, admin_user_csrf

router = APIRouter(prefix="/api/admin", tags=["admin"])


@router.get("/users")
def list_users(page: int = Query(1, ge=1), page_size: int = Query(25, ge=1, le=100),
               admin: User = Depends(admin_user), db: Session = Depends(get_db)):
    total = db.scalar(select(func.count()).select_from(User))
    rows = db.scalars(select(User).order_by(User.id).offset((page - 1) * page_size).limit(page_size)).all()
    return {"page": page, "page_size": page_size, "total": total, "items": [UserOut.model_validate(u) for u in rows]}


@router.patch("/users/{user_id}", response_model=UserOut)
def update_user(user_id: int, body: AdminUserUpdate, admin: User = Depends(admin_user_csrf),
                db: Session = Depends(get_db)):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(404, "Not found")
    if user.id == admin.id and (body.is_active is False or body.role == "user"):
        raise HTTPException(400, "Admins cannot deactivate or demote themselves")
    changes = {}
    if body.is_active is not None and body.is_active != user.is_active:
        user.is_active = body.is_active
        changes["is_active"] = body.is_active
        if not body.is_active:  # kill live sessions
            for t in db.scalars(select(RefreshToken).where(RefreshToken.user_id == user.id, RefreshToken.revoked_at.is_(None))):
                t.revoked_at = utcnow()
    if body.role is not None and body.role != user.role:
        user.role = body.role
        changes["role"] = body.role
    audit(db, admin.id, "admin.user_update", "user", user.id, changes)
    db.commit()
    return user


@router.get("/audit-logs")
def audit_logs(page: int = Query(1, ge=1), page_size: int = Query(50, ge=1, le=200),
               admin: User = Depends(admin_user), db: Session = Depends(get_db)):
    total = db.scalar(select(func.count()).select_from(AuditLog))
    rows = db.scalars(select(AuditLog).order_by(desc(AuditLog.timestamp)).offset((page - 1) * page_size)
                      .limit(page_size)).all()
    return {"page": page, "page_size": page_size, "total": total, "items": [
        {"id": r.id, "actor_user_id": r.actor_user_id, "action": r.action, "resource_type": r.resource_type,
         "resource_id": r.resource_id, "timestamp": r.timestamp.isoformat(),
         "metadata": json.loads(r.meta) if r.meta else None} for r in rows]}
