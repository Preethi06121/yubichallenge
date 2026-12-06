import os
import secrets

ENV = os.getenv("ENV", "development")
IS_PROD = ENV == "production"

SECRET_KEY = os.getenv("SECRET_KEY")
if not SECRET_KEY:
    if IS_PROD:
        raise RuntimeError("SECRET_KEY must be set in production")
    SECRET_KEY = secrets.token_urlsafe(48)  # dev only: sessions reset on restart

_db = os.getenv("DATABASE_URL", "sqlite:///./app.db")
DATABASE_URL = _db.replace("postgres://", "postgresql://", 1) if _db.startswith("postgres://") else _db

ALLOWED_ORIGINS = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",") if o.strip()]
COOKIE_SAMESITE = os.getenv("COOKIE_SAMESITE", "lax")  # use a same-origin proxy (Vercel rewrite) and keep lax/strict
COOKIE_SECURE = IS_PROD
ARTIFACT_DIR = os.getenv("ARTIFACT_DIR", "artifacts")
TRAIN_ROWS = int(os.getenv("TRAIN_ROWS", "8000"))
RATE_LIMIT_ENABLED = os.getenv("RATE_LIMIT_ENABLED", "true").lower() == "true"

ADMIN_EMAIL = os.getenv("ADMIN_EMAIL")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD")

ACCESS_MINUTES = 15
REFRESH_DAYS = 7
MAX_UPLOAD_BYTES = 1_000_000
MAX_BATCH_ROWS = 500
BATCH_TIME_LIMIT_S = 20
MAX_FAILED_LOGINS = 5
LOCKOUT_MINUTES = 15
