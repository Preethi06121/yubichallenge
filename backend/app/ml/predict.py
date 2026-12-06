from __future__ import annotations

import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import shap


class ValuationModel:
    def __init__(self, artifact_dir: str | Path):
        d = Path(artifact_dir)
        bundle = joblib.load(d / "model.joblib")
        self.model, self.features, self.kind = bundle["model"], bundle["features"], bundle["kind"]
        self.stats, self.default_vol = bundle["stats"], bundle["default_vol"]
        conf = json.loads((d / "conformal.json").read_text())
        self.alpha, self.edges = conf["alpha"], conf["liq_edges"]
        self.q = [conf["q_bucket"][k] for k in ("low", "mid", "high")]
        self.metrics = json.loads((d / "metrics.json").read_text())
        self.version = self.metrics["model_version"]
        self.explainer = None if self.kind == "linear_regression" else shap.TreeExplainer(self.model)

    def _contributions(self, x: pd.DataFrame):
        if self.kind == "linear_regression":
            z = self.model.named_steps["scale"].transform(x)[0]
            lr = self.model.named_steps["lr"]
            return float(lr.intercept_), z * lr.coef_
        sv = self.explainer.shap_values(x)[0]
        return float(np.ravel(self.explainer.expected_value)[0]), sv

    def predict(self, feats: dict) -> dict:
        x = pd.DataFrame([{f: feats[f] for f in self.features}])
        price = float(self.model.predict(x)[0])
        bucket = int(np.digitize(feats["liquidity_score"], self.edges))
        q = self.q[bucket]
        base, contrib = self._contributions(x)
        ood = [f"{f} = {feats[f]:.3g} is outside the training range "
               f"[{self.stats[f]['p1']:.3g}, {self.stats[f]['p99']:.3g}]"
               for f in self.features if not (self.stats[f]["p1"] <= feats[f] <= self.stats[f]["p99"])]
        return {
            "price": price, "lower": max(0.0, price - q), "upper": price + q,
            "nominal_coverage": 1 - self.alpha, "liquidity_bucket": ["low", "mid", "high"][bucket],
            "model_version": self.version, "ood_warnings": ood,
            "explanation": {"base_value": base, "contributions": sorted(
                ({"feature": f, "value": float(feats[f]), "contribution": float(c)}
                 for f, c in zip(self.features, contrib)), key=lambda d: -abs(d["contribution"]))},
        }
