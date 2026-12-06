from __future__ import annotations

import csv
import io
import json
import time

from fastapi import APIRouter, Depends, File, HTTPException, Query, Request, UploadFile
from fastapi.responses import Response
from pydantic import ValidationError
from sqlalchemy import asc, desc, func, select
from sqlalchemy.orm import Session

from .. import config
from ..db import User, Valuation, audit, get_db
from ..limiter import limiter
from ..schemas import BondIn
from ..security import current_user_csrf, get_current_user
from ..service import run_valuation

router = APIRouter(prefix="/api", tags=["valuation"])
SORT_FIELDS = {"created_at": Valuation.created_at, "predicted_clean_price": Valuation.predicted_clean_price,
               "bond_identifier": Valuation.bond_identifier}  # allowlist: never interpolate user input
ALLOWED_COLUMNS = set(BondIn.model_fields)
REQUIRED_COLUMNS = {n for n, f in BondIn.model_fields.items() if f.is_required()}


def _persist(db: Session, user: User, res: dict) -> Valuation:
    fin = res["financials"]
    dirty_pct = (fin["dirty_price"] / (res["predicted_clean_price"] / res["predicted_clean_price_pct"]) if "dirty_price" in fin else None)
    v = Valuation(user_id=user.id, bond_identifier=res["bond_id"], predicted_clean_price=res["predicted_clean_price_pct"],
                  predicted_dirty_price=dirty_pct, lower_bound=res["interval"]["lower_pct"],
                  upper_bound=res["interval"]["upper_pct"], uncertainty_level=res["uncertainty_level"],
                  model_version=res["model_version"], result_json=json.dumps(res))
    db.add(v)
    db.flush()
    res["valuation_id"] = v.id
    return v


@router.post("/valuation/predict")
@limiter.limit("30/minute")
def predict(request: Request, body: BondIn, user: User = Depends(current_user_csrf), db: Session = Depends(get_db)):
    res = run_valuation(body, request.app.state.model)
    _persist(db, user, res)
    db.commit()
    return res


def safe_cell(v):
    """Neutralise CSV formula injection in exported files."""
    if isinstance(v, str) and v[:1] in ("=", "+", "-", "@", "\t", "\r"):
        return "'" + v
    return v


@router.post("/valuation/batch")
@limiter.limit("5/minute")
async def batch(request: Request, file: UploadFile = File(...), user: User = Depends(current_user_csrf),
                db: Session = Depends(get_db)):
    name = (file.filename or "").lower()
    if not name.endswith(".csv"):
        raise HTTPException(400, "Only .csv files are accepted")
    if file.content_type not in (None, "text/csv", "application/vnd.ms-excel", "text/plain", "application/csv"):
        raise HTTPException(400, "Unexpected content type")
    raw = await file.read(config.MAX_UPLOAD_BYTES + 1)  # never trust size headers
    if len(raw) > config.MAX_UPLOAD_BYTES:
        raise HTTPException(413, f"File too large (max {config.MAX_UPLOAD_BYTES // 1000} KB)")
    if b"\x00" in raw:
        raise HTTPException(400, "File is not a text CSV")
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        raise HTTPException(400, "File must be UTF-8 encoded")
    try:
        reader = csv.DictReader(io.StringIO(text, newline=""))
        header = set(reader.fieldnames or [])
        if header - ALLOWED_COLUMNS:
            raise HTTPException(400, f"Unknown columns: {sorted(header - ALLOWED_COLUMNS)[:5]}")
        if REQUIRED_COLUMNS - header:
            raise HTTPException(400, f"Missing columns: {sorted(REQUIRED_COLUMNS - header)}")
        rows = []
        for i, r in enumerate(reader, start=2):
            if len(rows) >= config.MAX_BATCH_ROWS:
                raise HTTPException(400, f"Too many rows (max {config.MAX_BATCH_ROWS})")
            rows.append((i, r))
    except csv.Error:
        raise HTTPException(400, "Malformed CSV")

    vm, results, errors, t0 = request.app.state.model, [], [], time.monotonic()
    for line, r in rows:
        if time.monotonic() - t0 > config.BATCH_TIME_LIMIT_S:
            errors.append({"row": line, "error": "Processing time limit reached; remaining rows skipped"})
            break
        try:
            payload = {k: v for k, v in r.items() if k and v not in (None, "")}
            res = run_valuation(BondIn(**payload), vm)
            _persist(db, user, res)
            results.append({"row": line, "valuation_id": res["valuation_id"], "bond_id": res["bond_id"],
                            "clean_price_pct": res["predicted_clean_price_pct"],
                            "lower_pct": res["interval"]["lower_pct"], "upper_pct": res["interval"]["upper_pct"],
                            "uncertainty_level": res["uncertainty_level"]})
        except ValidationError as e:
            if len(errors) < 50:
                errors.append({"row": line, "error": "; ".join(f"{'.'.join(map(str, x['loc']))}: {x['msg']}" for x in e.errors()[:3])})
    audit(db, user.id, "valuation.batch", "valuation", None, {"ok": len(results), "failed": len(errors)})
    db.commit()
    return {"processed": len(results), "failed": len(errors), "results": results, "errors": errors}


@router.get("/valuation/history")
def history(page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100),
            sort: str = Query("created_at"), order: str = Query("desc", pattern="^(asc|desc)$"),
            q: str | None = Query(None, max_length=40, pattern=r"^[A-Za-z0-9._-]*$"),
            user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if sort not in SORT_FIELDS:
        raise HTTPException(422, f"sort must be one of {sorted(SORT_FIELDS)}")
    base = select(Valuation).where(Valuation.user_id == user.id)  # ownership enforced in the query itself
    if q:
        base = base.where(Valuation.bond_identifier.like(f"{q}%"))
    total = db.scalar(select(func.count()).select_from(base.subquery()))
    col = SORT_FIELDS[sort]
    rows = db.scalars(base.order_by(desc(col) if order == "desc" else asc(col))
                      .offset((page - 1) * page_size).limit(page_size)).all()
    return {"page": page, "page_size": page_size, "total": total, "items": [
        {"id": v.id, "bond_id": v.bond_identifier, "clean_price_pct": v.predicted_clean_price,
         "lower_pct": v.lower_bound, "upper_pct": v.upper_bound, "uncertainty_level": v.uncertainty_level,
         "model_version": v.model_version, "created_at": v.created_at.isoformat()} for v in rows]}


@router.get("/valuation/history/export")
def export(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.scalars(select(Valuation).where(Valuation.user_id == user.id)
                      .order_by(desc(Valuation.created_at)).limit(10000)).all()
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["id", "bond_id", "clean_price_pct", "lower_pct", "upper_pct", "uncertainty", "model_version", "created_at"])
    for v in rows:
        w.writerow([safe_cell(x) for x in (v.id, v.bond_identifier, round(v.predicted_clean_price, 4),
                                           round(v.lower_bound, 4), round(v.upper_bound, 4), v.uncertainty_level,
                                           v.model_version, v.created_at.isoformat())])
    return Response(buf.getvalue(), media_type="text/csv",
                    headers={"Content-Disposition": 'attachment; filename="valuations.csv"'})


@router.get("/valuation/history/{valuation_id}")
def detail(valuation_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    v = db.scalar(select(Valuation).where(Valuation.id == valuation_id, Valuation.user_id == user.id))
    if not v:
        raise HTTPException(404, "Not found")  # 404, not 403: don't reveal other users' ids
    return json.loads(v.result_json) | {"valuation_id": v.id, "created_at": v.created_at.isoformat()}


@router.get("/models/metrics")
def metrics(request: Request, user: User = Depends(get_current_user)):
    return request.app.state.model.metrics
