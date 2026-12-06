from datetime import date

import pytest

from app.finance.bond import (Bond, accrued_interest, analytics, cash_flow_schedule, clean_price_from_yield,
                              dirty_price_from_yield, year_fraction, yield_to_maturity)


def test_two_year_6pct_at_5pct_yield():
    b = Bond(100, 0.06, date(2027, 1, 1), 2, "30/360")
    assert clean_price_from_yield(b, date(2025, 1, 1), 0.05) == pytest.approx(101.8810, abs=1e-3)


def test_par_bond_prices_at_par_on_coupon_date():
    b = Bond(100, 0.05, date(2035, 6, 30), 2, "30/360")
    assert clean_price_from_yield(b, date(2025, 6, 30), 0.05) == pytest.approx(100.0, abs=1e-9)


def test_accrued_interest_mid_period_30_360():
    b = Bond(100, 0.06, date(2030, 1, 1), 2, "30/360")  # coupon dates 1 Jan / 1 Jul
    assert accrued_interest(b, date(2025, 4, 1)) == pytest.approx(1.5, abs=1e-9)  # 90/360 * 6


def test_dirty_equals_clean_plus_accrued():
    b = Bond(100, 0.07, date(2031, 3, 15), 4, "ACT/365")
    v = date(2026, 12, 5)
    assert dirty_price_from_yield(b, v, 0.08) == pytest.approx(clean_price_from_yield(b, v, 0.08) + accrued_interest(b, v))


@pytest.mark.parametrize("dc", ["ACT/ACT", "ACT/360", "ACT/365", "30/360"])
@pytest.mark.parametrize("freq", [1, 2, 4, 12])
def test_ytm_roundtrip(dc, freq):
    b = Bond(1000, 0.085, date(2032, 8, 31), freq, dc)
    v = date(2026, 12, 5)
    dirty = dirty_price_from_yield(b, v, 0.0925)
    assert yield_to_maturity(b, v, dirty) == pytest.approx(0.0925, abs=1e-9)


def test_modified_duration_matches_numerical_derivative():
    b = Bond(100, 0.07, date(2033, 1, 15), 2, "ACT/ACT")
    v, y, h = date(2026, 12, 5), 0.08, 1e-5
    p = dirty_price_from_yield(b, v, y)
    numeric = -(dirty_price_from_yield(b, v, y + h) - dirty_price_from_yield(b, v, y - h)) / (2 * h * p)
    a = analytics(b, v, clean_price_from_yield(b, v, y))
    assert a["modified_duration"] == pytest.approx(numeric, rel=1e-6)
    assert a["convexity"] > 0 and a["macaulay_duration"] > a["modified_duration"]


def test_zero_coupon_macaulay_equals_maturity():
    b = Bond(100, 0.0, date(2031, 12, 5), 2, "ACT/ACT")
    a = analytics(b, date(2026, 12, 5), 70.0)
    assert a["macaulay_duration"] == pytest.approx(5.0, abs=0.01)


def test_schedule_and_credit_spread():
    b = Bond(100, 0.06, date(2028, 1, 1), 2, "30/360")
    s = cash_flow_schedule(b, date(2026, 12, 5))
    assert [r["date"] for r in s] == ["2027-01-01", "2027-07-01", "2028-01-01"]
    assert s[-1]["total"] == pytest.approx(103.0)
    assert analytics(b, date(2026, 12, 5), 98.0, 0.05)["credit_spread"] > 0


def test_day_count_fractions():
    assert year_fraction(date(2025, 1, 1), date(2025, 7, 1), "ACT/360") == pytest.approx(181 / 360)
    assert year_fraction(date(2025, 1, 31), date(2025, 3, 31), "30/360") == pytest.approx(60 / 360)
    assert year_fraction(date(2024, 1, 1), date(2025, 1, 1), "ACT/ACT") == pytest.approx(1.0)


def test_rejects_valuation_after_maturity():
    with pytest.raises(ValueError):
        clean_price_from_yield(Bond(100, 0.05, date(2025, 1, 1)), date(2025, 1, 1), 0.05)
