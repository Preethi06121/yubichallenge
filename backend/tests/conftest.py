import os
import tempfile

_tmp = tempfile.mkdtemp()
os.environ.update(DATABASE_URL=f"sqlite:///{_tmp}/test.db", ARTIFACT_DIR=f"{_tmp}/artifacts",
                  RATE_LIMIT_ENABLED="false", ADMIN_EMAIL="admin@example.com", ADMIN_PASSWORD="AdminPass12345",
                  TRAIN_ROWS="2500", ENV="test")

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402

BOND = {"bond_id": "TEST-001", "face_value": 1000, "coupon_rate": 8.5, "issue_date": "2023-01-15",
        "maturity_date": "2030-01-15", "valuation_date": "2026-12-01", "coupon_frequency": 2,
        "day_count": "30/360", "credit_rating": "A", "sector": "infrastructure", "currency": "INR",
        "last_traded_price": 99.5, "last_trade_date": "2026-10-20", "liquidity_score": 0.4,
        "benchmark_yield": 7.0}


@pytest.fixture(scope="session", autouse=True)
def _lifespan():
    with TestClient(app):
        yield


class Session:
    def __init__(self):
        self.c = TestClient(app)
        self.csrf = None

    def register(self, email, pw="CorrectHorse123"):
        return self.c.post("/api/auth/register", json={"name": "T", "email": email, "password": pw})

    def login(self, email, pw="CorrectHorse123"):
        r = self.c.post("/api/auth/login", json={"email": email, "password": pw})
        if r.status_code == 200:
            self.csrf = r.json()["csrf_token"]
        return r

    @property
    def h(self):
        return {"X-CSRF-Token": self.csrf}


@pytest.fixture
def make_user():
    def _make(email):
        s = Session()
        assert s.register(email).status_code == 201
        assert s.login(email).status_code == 200
        return s
    return _make


@pytest.fixture
def bond():
    return dict(BOND)
