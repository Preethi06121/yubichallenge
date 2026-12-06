from __future__ import annotations

import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError
from fastapi import Depends, HTTPException, Request
from sqlalchemy.orm import Session

from . import config
from .db import User, get_db

ph = PasswordHasher()  # Argon2id by default
_DUMMY_HASH = ph.hash("dummy-password-for-timing")
ACCESS_COOKIE, REFRESH_COOKIE = "access_token", "refresh_token"


def hash_password(pw: str) -> str:
    return ph.hash(pw)


def verify_password(pw: str, hashed: str | None) -> bool:
    try:
        return ph.verify(hashed or _DUMMY_HASH, pw) and hashed is not None
    except (VerifyMismatchError, VerificationError, InvalidHashError):
        return False


def sha256(s: str) -> str:
    return hashlib.sha256(s.encode()).hexdigest()


def create_access_token(user: User, csrf: str) -> str:
    now = datetime.now(timezone.utc)
    payload = {"sub": str(user.id), "role": user.role, "csrf": csrf, "iat": now,
               "exp": now + timedelta(minutes=config.ACCESS_MINUTES)}
    return jwt.encode(payload, config.SECRET_KEY, algorithm="HS256")


def set_session_cookies(response, access: str, refresh: str) -> None:
    common = dict(httponly=True, secure=config.COOKIE_SECURE, samesite=config.COOKIE_SAMESITE)
    response.set_cookie(ACCESS_COOKIE, access, max_age=config.ACCESS_MINUTES * 60, path="/", **common)
    response.set_cookie(REFRESH_COOKIE, refresh, max_age=config.REFRESH_DAYS * 86400, path="/api/auth", **common)


def clear_session_cookies(response) -> None:
    response.delete_cookie(ACCESS_COOKIE, path="/")
    response.delete_cookie(REFRESH_COOKIE, path="/api/auth")


def _check_origin(request: Request) -> None:
    origin = request.headers.get("origin")
    if origin and origin not in config.ALLOWED_ORIGINS:
        raise HTTPException(403, "Origin not allowed")


def get_current_user(request: Request, db: Session = Depends(get_db)) -> User:
    token = request.cookies.get(ACCESS_COOKIE)
    if not token:
        raise HTTPException(401, "Not authenticated")
    try:
        payload = jwt.decode(token, config.SECRET_KEY, algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(401, "Not authenticated")
    user = db.get(User, int(payload["sub"]))
    if not user or not user.is_active:
        raise HTTPException(401, "Not authenticated")
    request.state.csrf = payload.get("csrf", "")
    return user


def current_user_csrf(request: Request, user: User = Depends(get_current_user)) -> User:
    """Use on every state-changing endpoint: Origin check + CSRF token == token bound to the session."""
    _check_origin(request)
    header = request.headers.get("x-csrf-token", "")
    if not header or not hmac.compare_digest(header, request.state.csrf):
        raise HTTPException(403, "CSRF validation failed")
    return user


def admin_user(user: User = Depends(get_current_user)) -> User:
    if user.role != "admin":
        raise HTTPException(403, "Admin access required")
    return user


def admin_user_csrf(request: Request, user: User = Depends(current_user_csrf)) -> User:
    if user.role != "admin":
        raise HTTPException(403, "Admin access required")
    return user


def new_csrf() -> str:
    return secrets.token_urlsafe(32)
