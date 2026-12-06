"""SYNTHETIC illiquid-bond dataset generator.

Everything produced here is synthetic. Metrics computed on it demonstrate the
pipeline (chronological splits, conformal calibration, SHAP) - they are NOT
evidence of real-market performance. Swap `generate()` for real transaction
data (same columns) before making any real-world claim.
"""
from __future__ import annotations

import numpy as np
import pandas as pd

RATINGS = ["AAA", "AA", "A", "BBB", "BB", "B"]
RATING_SPREAD = {"AAA": 0.5, "AA": 0.9, "A": 1.5, "BBB": 2.5, "BB": 4.5, "B": 7.0}  # % over benchmark
SECTORS = ["financial", "infrastructure", "corporate", "utilities", "real_estate", "energy"]
SECTOR_ADJ = {"financial": 0.0, "infrastructure": 0.1, "corporate": 0.0,
              "utilities": -0.1, "real_estate": 0.4, "energy": -0.05}
FEATURES = ["coupon_rate", "time_to_maturity", "rating_code", "benchmark_yield",
            "peer_spread", "modified_duration", "liquidity_score", "sector_code",
            "previous_price", "days_since_trade", "market_volatility"]


def price_pct(coupon_pct, y_pct, ttm, f=2):
    """Vectorised clean-ish price (% of face), fractional-period approximation."""
    i = np.asarray(y_pct, dtype=float) / 100.0 / f
    n = np.asarray(ttm, dtype=float) * f
    c = np.asarray(coupon_pct, dtype=float) / f
    i = np.where(np.abs(i) < 1e-9, 1e-9, i)
    return c * (1 - (1 + i) ** -n) / i + 100.0 * (1 + i) ** -n


def modified_duration(coupon_pct, y_pct, ttm, f=2):
    h = 0.01  # 1bp in % units
    p = price_pct(coupon_pct, y_pct, ttm, f)
    return (price_pct(coupon_pct, y_pct - h, ttm, f) - price_pct(coupon_pct, y_pct + h, ttm, f)) / (2 * h * p) * 100.0


def peer_spread_for(rating: str, sector: str) -> float:
    return RATING_SPREAD[rating] + SECTOR_ADJ[sector]


def generate(n: int = 8000, seed: int = 42) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    dates = pd.bdate_range("2022-01-03", periods=800)
    bench = np.empty(len(dates))
    bench[0] = 7.0
    for t in range(1, len(dates)):  # mean-reverting benchmark yield (%)
        bench[t] = bench[t - 1] + 0.02 * (7.0 - bench[t - 1]) + rng.normal(0, 0.04)
    vol = pd.Series(np.diff(bench, prepend=bench[0])).rolling(20).std().bfill().to_numpy() * 100  # bps

    di = np.sort(rng.integers(0, len(dates), n))
    rating = rng.choice(len(RATINGS), n, p=[0.10, 0.20, 0.30, 0.25, 0.10, 0.05])
    sector = rng.integers(0, len(SECTORS), n)
    liq = np.clip(rng.beta(2, 2, n), 0.02, 0.99)
    ttm = rng.uniform(0.5, 10, n)
    base = np.array([peer_spread_for(RATINGS[r], SECTORS[s]) for r, s in zip(rating, sector)])
    b = bench[di]

    true_spread = base + (1 - liq) * 1.2 + 0.08 * ttm + rng.normal(0, 0.25, n)  # % (issuer-specific + illiquidity)
    y = b + true_spread
    coupon = np.round(np.clip(y + rng.normal(0, 1.0, n), 2, 14) * 4) / 4
    true_price = price_pct(coupon, y, ttm)
    price = true_price + rng.normal(0, 1, n) * (0.15 + 0.6 * (1 - liq))  # heteroskedastic noise

    days_since = np.clip(rng.exponential(30 * (1 + 4 * (1 - liq))).astype(int) + 1, 1, 365)
    prev_price = true_price * (1 + rng.normal(0, 0.0015, n) * np.sqrt(days_since)) + rng.normal(0, 0.1, n)

    peer = base + rng.normal(0, 0.15, n)
    dur = modified_duration(coupon, b + peer, ttm)

    return pd.DataFrame({
        "date": dates[di], "coupon_rate": coupon, "time_to_maturity": ttm,
        "rating_code": rating + 1, "rating": [RATINGS[r] for r in rating],
        "benchmark_yield": b, "peer_spread": peer, "modified_duration": dur,
        "liquidity_score": liq, "sector_code": sector, "previous_price": prev_price,
        "days_since_trade": days_since, "market_volatility": vol[di], "price": price,
        "synthetic": True,
    })
