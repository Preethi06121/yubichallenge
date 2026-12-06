from __future__ import annotations

from .finance.bond import Bond, analytics, cash_flow_schedule
from .ml.data import RATINGS, SECTORS, modified_duration, peer_spread_for
from .ml.predict import ValuationModel
from .schemas import BondIn


def _level(width_pct: float) -> str:
    return "low" if width_pct < 2 else "medium" if width_pct < 5 else "high"


def run_valuation(b: BondIn, vm: ValuationModel) -> dict:
    ttm = (b.maturity_date - b.valuation_date).days / 365.25
    peer = peer_spread_for(b.credit_rating, b.sector)
    feats = {
        "coupon_rate": b.coupon_rate, "time_to_maturity": ttm,
        "rating_code": RATINGS.index(b.credit_rating) + 1, "benchmark_yield": b.benchmark_yield,
        "peer_spread": peer,
        "modified_duration": float(modified_duration(b.coupon_rate, b.benchmark_yield + peer, ttm)),
        "liquidity_score": b.liquidity_score, "sector_code": SECTORS.index(b.sector),
        "previous_price": b.last_traded_price, "days_since_trade": (b.valuation_date - b.last_trade_date).days,
        "market_volatility": b.market_volatility if b.market_volatility is not None else vm.default_vol,
    }
    pred = vm.predict(feats)
    bond = Bond(b.face_value, b.coupon_rate / 100, b.maturity_date, b.coupon_frequency, b.day_count)
    try:
        fin = analytics(bond, b.valuation_date, pred["price"], b.benchmark_yield / 100)
        schedule = cash_flow_schedule(bond, b.valuation_date)
    except ValueError as e:  # e.g. extreme price with no solvable yield
        fin, schedule = {"error": str(e)}, []
    scale = b.face_value / 100
    width = pred["upper"] - pred["lower"]
    return {
        "bond_id": b.bond_id, "currency": b.currency, "model_version": pred["model_version"],
        "predicted_clean_price_pct": pred["price"],
        "interval": {"lower_pct": pred["lower"], "upper_pct": pred["upper"], "width_pct": width,
                     "nominal_coverage": pred["nominal_coverage"], "liquidity_bucket": pred["liquidity_bucket"],
                     "note": "Calibrated prediction interval: across bonds like those in the calibration data, "
                             "about this share of true prices fall inside. Not a probability for this single bond."},
        "predicted_clean_price": pred["price"] * scale,
        "interval_amount": {"lower": pred["lower"] * scale, "upper": pred["upper"] * scale},
        "uncertainty_level": _level(width),
        "financials": fin, "cash_flows": schedule,
        "explanation": pred["explanation"], "ood_warnings": pred["ood_warnings"],
    }
