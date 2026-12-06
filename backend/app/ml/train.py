"""Train valuation models, calibrate conformal intervals, write artifacts.

Chronological split: train 60% | selection 10% | calibration 15% | test 15%.
The selected model is NOT refit after calibration (keeps conformal valid).
Served intervals: split conformal with Mondrian (per-liquidity-bucket) quantiles.
"""
from __future__ import annotations

import argparse
import json
import math
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import shap
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from xgboost import XGBRegressor

from .data import FEATURES, RATINGS, generate

LIQ_EDGES = [0.35, 0.65]  # low / mid / high liquidity buckets
LIQ_NAMES = ["low", "mid", "high"]


def bucket_of(liq) -> np.ndarray:
    return np.digitize(np.asarray(liq), LIQ_EDGES)


def conformal_quantile(scores: np.ndarray, alpha: float) -> float:
    n = len(scores)
    k = math.ceil((n + 1) * (1 - alpha))
    return float("inf") if k > n else float(np.sort(scores)[k - 1])


def _metrics(y, p) -> dict:
    return {"mae": float(mean_absolute_error(y, p)),
            "rmse": float(np.sqrt(mean_squared_error(y, p))),
            "r2": float(r2_score(y, p)),
            "mape": float(np.mean(np.abs((y - p) / y)) * 100)}


def train(out_dir: str | Path = "artifacts", n_rows: int = 8000, alpha: float = 0.10, seed: int = 42) -> dict:
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    df = generate(n_rows, seed).sort_values("date").reset_index(drop=True)
    n = len(df)
    i1, i2, i3 = int(.60 * n), int(.70 * n), int(.85 * n)
    tr, sel, cal, te = df[:i1], df[i1:i2], df[i2:i3], df[i3:]

    models = {
        "linear_regression": Pipeline([("scale", StandardScaler()), ("lr", LinearRegression())]),
        "random_forest": RandomForestRegressor(n_estimators=300, min_samples_leaf=3, n_jobs=-1, random_state=seed),
        "xgboost": XGBRegressor(n_estimators=500, max_depth=4, learning_rate=0.04, subsample=0.8,
                                colsample_bytree=0.9, random_state=seed, n_jobs=-1),
    }
    comparison = {}
    for name, m in models.items():
        m.fit(tr[FEATURES], tr["price"])
        comparison[name] = {"selection": _metrics(sel["price"], m.predict(sel[FEATURES]))}
    best = min(comparison, key=lambda k: comparison[k]["selection"]["mae"])
    model = models[best]
    for name, m in models.items():
        comparison[name]["test"] = _metrics(te["price"], m.predict(te[FEATURES]))

    # ---- conformal calibration ----
    cal_scores = np.abs(cal["price"].to_numpy() - model.predict(cal[FEATURES]))
    cal_b = bucket_of(cal["liquidity_score"])
    q_global = conformal_quantile(cal_scores, alpha)
    q_bucket = [conformal_quantile(cal_scores[cal_b == b], alpha) if (cal_b == b).sum() >= 50 else q_global
                for b in range(3)]

    # ---- coverage on held-out test ----
    pred_te = model.predict(te[FEATURES])
    err = np.abs(te["price"].to_numpy() - pred_te)
    te_b = bucket_of(te["liquidity_score"])
    q_te = np.array(q_bucket)[te_b]
    q_g = np.full(len(te), q_global)

    def grp(codes, names, q):
        res = {}
        for i, nm in enumerate(names):
            m = codes == i
            if m.sum():
                res[nm] = {"n": int(m.sum()), "coverage": float(np.mean(err[m] <= q[m])),
                           "avg_width": float(np.mean(2 * q[m]))}
        return res

    rating_idx = te["rating_code"].to_numpy() - 1
    coverage = {"nominal": 1 - alpha}
    for label, q in (("global_quantile", q_g), ("mondrian_by_liquidity_SERVED", q_te)):
        coverage[label] = {"coverage": float(np.mean(err <= q)), "avg_width": float(np.mean(2 * q)),
                           "by_liquidity": grp(te_b, LIQ_NAMES, q), "by_rating": grp(rating_idx, RATINGS, q)}

    # ---- global SHAP importance (test sample) ----
    sample = te[FEATURES].sample(min(300, len(te)), random_state=seed)
    if best == "linear_regression":
        z = model.named_steps["scale"].transform(sample)
        imp = np.abs(z * model.named_steps["lr"].coef_).mean(axis=0)
    else:
        imp = np.abs(shap.TreeExplainer(model).shap_values(sample)).mean(axis=0)
    importance = sorted(({"feature": f, "mean_abs_shap": float(v)} for f, v in zip(FEATURES, imp)),
                        key=lambda d: -d["mean_abs_shap"])

    stats = {f: {"p1": float(tr[f].quantile(.01)), "p99": float(tr[f].quantile(.99))} for f in FEATURES}
    version = f"{best}-{datetime.now(timezone.utc):%Y%m%d}"
    metrics = {
        "model_version": version, "selected_model": best, "trained_at": datetime.now(timezone.utc).isoformat(),
        "data": {"source": "SYNTHETIC", "rows": n, "train": len(tr), "selection": len(sel),
                 "calibration": len(cal), "test": len(te), "split": "chronological"},
        "comparison": comparison, "conformal": {"alpha": alpha, "method": "split conformal, Mondrian by liquidity bucket",
                                                "q_global": q_global, "q_bucket": dict(zip(LIQ_NAMES, q_bucket))},
        "coverage": coverage, "global_importance": importance,
        "note": "Synthetic data: metrics demonstrate the pipeline, not real-market accuracy.",
    }
    joblib.dump({"model": model, "features": FEATURES, "kind": best, "stats": stats,
                 "default_vol": float(tr["market_volatility"].median())}, out / "model.joblib")
    (out / "conformal.json").write_text(json.dumps(metrics["conformal"] | {"liq_edges": LIQ_EDGES}, indent=2))
    (out / "metrics.json").write_text(json.dumps(metrics, indent=2))
    return metrics


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="artifacts")
    ap.add_argument("--rows", type=int, default=8000)
    a = ap.parse_args()
    m = train(a.out, a.rows)
    print(json.dumps({k: m[k] for k in ("model_version", "comparison")}, indent=1))
    print(json.dumps(m["coverage"], indent=1))
