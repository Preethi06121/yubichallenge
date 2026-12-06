"""Deterministic fixed-income analytics (no ML here).

Prices are quoted per `face_value`; rates are decimals (0.07 = 7%).
Simplifications (documented on purpose): regular coupon grid generated
backwards from maturity, no ex-coupon periods, no stub-coupon scaling,
no holiday calendars.
"""
from __future__ import annotations

import calendar
from dataclasses import dataclass
from datetime import date

import numpy as np
from dateutil.relativedelta import relativedelta
from scipy.optimize import brentq

DAY_COUNTS = ("ACT/ACT", "ACT/360", "ACT/365", "30/360")
FREQUENCIES = (1, 2, 4, 12)


@dataclass(frozen=True)
class Bond:
    face_value: float
    coupon_rate: float  # decimal
    maturity_date: date
    frequency: int = 2
    day_count: str = "ACT/ACT"

    def __post_init__(self):
        if self.frequency not in FREQUENCIES:
            raise ValueError(f"frequency must be one of {FREQUENCIES}")
        if self.day_count not in DAY_COUNTS:
            raise ValueError(f"day_count must be one of {DAY_COUNTS}")
        if self.face_value <= 0:
            raise ValueError("face_value must be positive")


# --------------------------------------------------------------------------- #
# Day counts
# --------------------------------------------------------------------------- #
def _days_30_360(d1: date, d2: date) -> int:
    dd1 = min(d1.day, 30)
    dd2 = 30 if (d2.day == 31 and d1.day >= 30) else d2.day
    return 360 * (d2.year - d1.year) + 30 * (d2.month - d1.month) + (dd2 - dd1)


def _act_act_isda(d1: date, d2: date) -> float:
    if d2 <= d1:
        return 0.0
    total = 0.0
    for y in range(d1.year, d2.year + 1):
        start, end = max(d1, date(y, 1, 1)), min(d2, date(y + 1, 1, 1))
        if end > start:
            total += (end - start).days / (366 if calendar.isleap(y) else 365)
    return total


def year_fraction(d1: date, d2: date, convention: str) -> float:
    """Day-count fraction between two dates."""
    if convention == "ACT/ACT":
        return _act_act_isda(d1, d2)
    if convention == "ACT/360":
        return (d2 - d1).days / 360
    if convention == "ACT/365":
        return (d2 - d1).days / 365
    if convention == "30/360":
        return _days_30_360(d1, d2) / 360
    raise ValueError(f"unknown day count {convention}")


# --------------------------------------------------------------------------- #
# Schedule
# --------------------------------------------------------------------------- #
def _coupon_date(bond: Bond, k: int) -> date:
    """k-th coupon date counting back from maturity (k=0 is maturity)."""
    return bond.maturity_date - relativedelta(months=(12 // bond.frequency) * k)


def _period_bounds(bond: Bond, val: date):
    if val >= bond.maturity_date:
        raise ValueError("valuation date must be before maturity")
    k = 0
    while _coupon_date(bond, k) > val:
        k += 1
    # remaining coupons = k ; previous coupon date = grid point k ; next = k-1
    return _coupon_date(bond, k), _coupon_date(bond, k - 1), k


def cash_flow_schedule(bond: Bond, val: date) -> list[dict]:
    prev, nxt, n = _period_bounds(bond, val)
    coupon = bond.face_value * bond.coupon_rate / bond.frequency
    rows = []
    for j in range(n - 1, -1, -1):
        d = _coupon_date(bond, j)
        principal = bond.face_value if j == 0 else 0.0
        rows.append({"date": d.isoformat(), "coupon": round(coupon, 6),
                     "principal": principal, "total": round(coupon + principal, 6)})
    return rows


def coupon_payment(bond: Bond) -> float:
    return bond.face_value * bond.coupon_rate / bond.frequency


def _flows(bond: Bond, val: date):
    prev, nxt, n = _period_bounds(bond, val)
    coupon = coupon_payment(bond)
    if bond.day_count == "ACT/ACT":
        elapsed = (val - prev).days / (nxt - prev).days
        accrued = coupon * elapsed
    else:
        accrued = bond.face_value * bond.coupon_rate * year_fraction(prev, val, bond.day_count)
        denom = year_fraction(prev, nxt, bond.day_count)
        elapsed = year_fraction(prev, val, bond.day_count) / denom if denom else 0.0
    elapsed = min(max(elapsed, 0.0), 1.0)
    t = (1.0 - elapsed) + np.arange(n)  # in coupon periods
    cfs = np.full(n, coupon)
    cfs[-1] += bond.face_value
    return t, cfs, accrued


def accrued_interest(bond: Bond, val: date) -> float:
    return _flows(bond, val)[2]


# --------------------------------------------------------------------------- #
# Pricing and risk
# --------------------------------------------------------------------------- #
def _pv(t, cfs, y, f):
    return float(np.sum(cfs / (1.0 + y / f) ** t))


def dirty_price_from_yield(bond: Bond, val: date, ytm: float) -> float:
    t, cfs, _ = _flows(bond, val)
    return _pv(t, cfs, ytm, bond.frequency)


def clean_price_from_yield(bond: Bond, val: date, ytm: float) -> float:
    t, cfs, acc = _flows(bond, val)
    return _pv(t, cfs, ytm, bond.frequency) - acc


def yield_to_maturity(bond: Bond, val: date, dirty_price: float) -> float:
    t, cfs, _ = _flows(bond, val)
    f = bond.frequency
    lo, hi = -0.5, 10.0
    g = lambda y: _pv(t, cfs, y, f) - dirty_price  # noqa: E731
    if g(lo) * g(hi) > 0:
        raise ValueError("price is outside the range that has a solvable yield")
    return float(brentq(g, lo, hi, xtol=1e-12, maxiter=200))


def analytics(bond: Bond, val: date, clean_price_pct: float,
              benchmark_yield: float | None = None) -> dict:
    """All metrics for a bond given a clean price quoted as % of face."""
    t, cfs, acc = _flows(bond, val)
    f = bond.frequency
    dirty = clean_price_pct / 100.0 * bond.face_value + acc
    y = yield_to_maturity(bond, val, dirty)
    pv = cfs / (1 + y / f) ** t
    mac = float(np.sum(pv * t / f) / dirty)
    mod = mac / (1 + y / f)
    conv = float(np.sum(pv * t * (t + 1)) / (1 + y / f) ** 2 / dirty / f ** 2)
    return {
        "coupon_payment": coupon_payment(bond),
        "accrued_interest": acc,
        "clean_price": clean_price_pct / 100.0 * bond.face_value,
        "dirty_price": dirty,
        "yield_to_maturity": y,
        "macaulay_duration": mac,
        "modified_duration": mod,
        "convexity": conv,
        "credit_spread": (y - benchmark_yield) if benchmark_yield is not None else None,
    }
