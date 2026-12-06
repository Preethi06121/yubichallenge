from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from sqlalchemy import select
from sqlalchemy.orm import Session

from . import config
from .api import admin, auth, valuation
from .db import Base, SessionLocal, User, engine, get_db
from .limiter import limiter
from .ml.predict import ValuationModel
from .ml.train import train
from .schemas import ProfileUpdate, UserOut
from .security import current_user_csrf, get_current_user, hash_password

log = logging.getLogger("app")


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(engine)  # use Alembic migrations once the schema stabilises
    if config.ADMIN_EMAIL and config.ADMIN_PASSWORD:
        with SessionLocal() as db:
            if not db.scalar(select(User).where(User.email == config.ADMIN_EMAIL.lower())):
                db.add(User(name="Admin", email=config.ADMIN_EMAIL.lower(), role="admin", is_verified=True,
                            password_hash=hash_password(config.ADMIN_PASSWORD)))
                db.commit()
    if not (Path(config.ARTIFACT_DIR) / "model.joblib").exists():
        log.warning("No model artifacts found - training on synthetic data")
        train(config.ARTIFACT_DIR, config.TRAIN_ROWS)
    app.state.model = ValuationModel(config.ARTIFACT_DIR)
    yield


app = FastAPI(title="Illiquid Asset Valuation API", lifespan=lifespan,
              docs_url=None if config.IS_PROD else "/docs", redoc_url=None, openapi_url=None if config.IS_PROD else "/openapi.json")
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)  # HTTP 429

app.add_middleware(CORSMiddleware, allow_origins=config.ALLOWED_ORIGINS, allow_credentials=True,
                   allow_methods=["GET", "POST", "PATCH", "OPTIONS"], allow_headers=["Content-Type", "X-CSRF-Token"])


@app.middleware("http")
async def security_headers(request: Request, call_next):
    resp = await call_next(request)
    resp.headers.update({
        "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'" if config.IS_PROD else
        "default-src 'self' 'unsafe-inline' cdn.jsdelivr.net; img-src 'self' data:; frame-ancestors 'none'",
        "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
        "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer",
        "Permissions-Policy": "camera=(), microphone=(), geolocation=()", "Cache-Control": "no-store"})
    return resp


@app.exception_handler(Exception)
async def unhandled(request: Request, exc: Exception):
    log.exception("Unhandled error on %s", request.url.path)  # details stay in logs, never in the response
    return JSONResponse({"detail": "Internal server error"}, status_code=500)


app.include_router(auth.router)
app.include_router(valuation.router)
app.include_router(admin.router)


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/users/me")
def me(request: Request, user: User = Depends(get_current_user)):
    return {"user": UserOut.model_validate(user), "csrf_token": request.state.csrf}


@app.patch("/api/users/me", response_model=UserOut)
def update_me(body: ProfileUpdate, user: User = Depends(current_user_csrf), db: Session = Depends(get_db)):
    user.name = body.name
    db.commit()
    return user
