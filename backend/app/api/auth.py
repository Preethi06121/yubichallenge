from __future__ import annotations

import json
import secrets
from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from .. import config
from ..db import RefreshToken, User, audit, get_db, utcnow
from ..limiter import limiter
from ..schemas import LoginIn, RegisterIn, UserOut
from ..security import (REFRESH_COOKIE, _check_origin, clear_session_cookies, create_access_token, hash_password,
                        new_csrf, set_session_cookies, sha256, verify_password)

router = APIRouter(prefix="/api/auth", tags=["auth"])
GENERIC_LOGIN_ERROR = "Invalid email or password"


def _issue_session(db: Session, user: User, response: Response) -> str:
    csrf, refresh = new_csrf(), secrets.token_urlsafe(48)
    db.add(RefreshToken(user_id=user.id, token_hash=sha256(refresh), csrf_hash=sha256(csrf),
                        expires_at=utcnow() + timedelta(days=config.REFRESH_DAYS)))
    set_session_cookies(response, create_access_token(user, csrf), refresh)
    return csrf


@router.post("/register", status_code=201, response_model=UserOut)
@limiter.limit("5/minute")
def register(request: Request, body: RegisterIn, db: Session = Depends(get_db)):
    email = body.email.lower()
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(409, "Unable to register with these details")
    user = User(name=body.name, email=email, password_hash=hash_password(body.password))
    db.add(user)
    db.flush()
    audit(db, user.id, "user.register", "user", user.id)
    db.commit()
    return user


@router.post("/login")
@limiter.limit("10/minute")
def login(request: Request, body: LoginIn, response: Response, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == body.email.lower()))
    ok = verify_password(body.password, user.password_hash if user else None)  # constant-ish time
    if user and user.locked_until and user.locked_until > utcnow():
        raise HTTPException(401, GENERIC_LOGIN_ERROR)
    if not user or not ok or not user.is_active:
        if user:
            user.failed_logins += 1
            if user.failed_logins >= config.MAX_FAILED_LOGINS:
                user.locked_until = utcnow() + timedelta(minutes=config.LOCKOUT_MINUTES)
                user.failed_logins = 0
                audit(db, user.id, "auth.lockout", "user", user.id)
            db.commit()
        raise HTTPException(401, GENERIC_LOGIN_ERROR)
    user.failed_logins, user.locked_until = 0, None
    csrf = _issue_session(db, user, response)
    audit(db, user.id, "auth.login", "user", user.id)
    db.commit()
    return {"user": UserOut.model_validate(user), "csrf_token": csrf}


def _valid_refresh_row(request: Request, db: Session) -> RefreshToken | None:
    raw = request.cookies.get(REFRESH_COOKIE)
    if not raw:
        return None
    row = db.scalar(select(RefreshToken).where(RefreshToken.token_hash == sha256(raw)))
    if row and row.revoked_at is not None:  # reuse of a rotated token -> kill the whole family
        db.execute(update(RefreshToken).where(RefreshToken.user_id == row.user_id, RefreshToken.revoked_at.is_(None))
                   .values(revoked_at=utcnow()))
        audit(db, row.user_id, "auth.refresh_reuse_detected", "user", row.user_id)
        db.commit()
        return None
    if not row or row.expires_at < utcnow():
        return None
    return row


def _csrf_ok(request: Request, row: RefreshToken) -> bool:
    h = request.headers.get("x-csrf-token", "")
    return bool(h) and secrets.compare_digest(sha256(h), row.csrf_hash)


@router.post("/refresh")
@limiter.limit("30/minute")
def refresh(request: Request, response: Response, db: Session = Depends(get_db)):
    _check_origin(request)
    row = _valid_refresh_row(request, db)
    if not row:
        clear_session_cookies(response)
        raise HTTPException(401, "Session expired")
    if not _csrf_ok(request, row):
        raise HTTPException(403, "CSRF validation failed")
    user = db.get(User, row.user_id)
    if not user or not user.is_active:
        raise HTTPException(401, "Session expired")
    row.revoked_at = utcnow()  # rotation
    csrf = _issue_session(db, user, response)
    db.commit()
    return {"user": UserOut.model_validate(user), "csrf_token": csrf}


@router.post("/logout", status_code=204)
def logout(request: Request, response: Response, db: Session = Depends(get_db)):
    _check_origin(request)
    row = _valid_refresh_row(request, db)
    if row:
        if not _csrf_ok(request, row):
            raise HTTPException(403, "CSRF validation failed")
        row.revoked_at = utcnow()
        audit(db, row.user_id, "auth.logout", "user", row.user_id)
        db.commit()
    clear_session_cookies(response)
    response.status_code = 204
    return response
