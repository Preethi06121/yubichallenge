import io

from tests.conftest import Session


def test_register_login_me_no_hash_leak(make_user):
    s = make_user("a@example.com")
    r = s.c.get("/api/users/me")
    assert r.status_code == 200 and r.json()["user"]["email"] == "a@example.com"
    assert "password" not in r.text and "argon2" not in r.text
    assert "HttpOnly" in s.c.post("/api/auth/login", json={"email": "a@example.com", "password": "CorrectHorse123"}).headers["set-cookie"]


def test_generic_login_error_and_lockout(make_user):
    make_user("lock@example.com")
    s = Session()
    msgs = {s.login("nobody@example.com", "x").json()["detail"], s.login("lock@example.com", "wrong").json()["detail"]}
    assert len(msgs) == 1
    for _ in range(5):
        s.login("lock@example.com", "wrong")
    assert s.login("lock@example.com").status_code == 401  # locked even with the right password


def test_predict_requires_auth_and_csrf(make_user, bond):
    assert Session().c.post("/api/valuation/predict", json=bond).status_code == 401
    s = make_user("p@example.com")
    assert s.c.post("/api/valuation/predict", json=bond).status_code == 403
    assert s.c.post("/api/valuation/predict", json=bond, headers={"X-CSRF-Token": "bad"}).status_code == 403
    r = s.c.post("/api/valuation/predict", json=bond, headers=s.h)
    assert r.status_code == 200, r.text
    j = r.json()
    assert j["interval"]["lower_pct"] < j["predicted_clean_price_pct"] < j["interval"]["upper_pct"]
    assert j["financials"]["yield_to_maturity"] > 0 and j["explanation"]["contributions"] and j["cash_flows"]
    base = j["explanation"]["base_value"] + sum(c["contribution"] for c in j["explanation"]["contributions"])
    assert abs(base - j["predicted_clean_price_pct"]) < 1e-3  # SHAP additivity


def test_foreign_origin_rejected(make_user, bond):
    s = make_user("o@example.com")
    r = s.c.post("/api/valuation/predict", json=bond, headers=s.h | {"Origin": "https://evil.example"})
    assert r.status_code == 403


def test_validation_rejects_bad_input(make_user, bond):
    s = make_user("v@example.com")
    for patch in ({"liquidity_score": 5}, {"maturity_date": "2020-01-01"}, {"bond_id": "x'; DROP TABLE users;--"},
                  {"credit_rating": "ZZZ"}, {"unexpected": 1}):
        assert s.c.post("/api/valuation/predict", json=bond | patch, headers=s.h).status_code == 422


def test_history_isolation_between_users(make_user, bond):
    a, b = make_user("iso-a@example.com"), make_user("iso-b@example.com")
    vid = a.c.post("/api/valuation/predict", json=bond, headers=a.h).json()["valuation_id"]
    assert a.c.get("/api/valuation/history").json()["total"] == 1
    assert b.c.get("/api/valuation/history").json()["total"] == 0
    assert b.c.get(f"/api/valuation/history/{vid}").status_code == 404
    assert a.c.get(f"/api/valuation/history/{vid}").status_code == 200


def test_history_sort_allowlist_and_injection(make_user):
    s = make_user("sort@example.com")
    assert s.c.get("/api/valuation/history", params={"sort": "id; DROP TABLE users"}).status_code == 422
    assert s.c.get("/api/valuation/history", params={"q": "' OR 1=1 --"}).status_code == 422
    assert s.c.get("/api/valuation/history", params={"page_size": 100000}).status_code == 422


def test_admin_protection(make_user):
    u = make_user("plain@example.com")
    assert Session().c.get("/api/admin/users").status_code == 401
    assert u.c.get("/api/admin/users").status_code == 403
    assert u.c.get("/api/admin/audit-logs").status_code == 403
    adm = Session()
    assert adm.login("admin@example.com", "AdminPass12345").status_code == 200
    users = adm.c.get("/api/admin/users").json()["items"]
    target = next(x for x in users if x["email"] == "plain@example.com")
    assert u.c.patch(f"/api/admin/users/{target['id']}", json={"is_active": False}, headers=u.h).status_code == 403
    assert adm.c.patch(f"/api/admin/users/{target['id']}", json={"is_active": False}, headers=adm.h).status_code == 200
    assert u.c.get("/api/users/me").status_code == 401  # deactivated -> locked out immediately
    assert any(l["action"] == "admin.user_update" for l in adm.c.get("/api/admin/audit-logs").json()["items"])


def test_refresh_rotation_and_reuse_detection(make_user):
    s = make_user("rot@example.com")
    old = s.c.cookies.get("refresh_token", path="/api/auth")
    r = s.c.post("/api/auth/refresh", headers=s.h)
    assert r.status_code == 200
    s.csrf = r.json()["csrf_token"]
    assert s.c.cookies.get("refresh_token", path="/api/auth") != old
    s.c.cookies.set("refresh_token", old, path="/api/auth")  # replay the rotated token
    assert s.c.post("/api/auth/refresh", headers=s.h).status_code == 401
    s.c.cookies.clear()
    s.login("rot@example.com")  # fresh login still works


def test_logout_revokes_refresh(make_user):
    s = make_user("out@example.com")
    stolen = s.c.cookies.get("refresh_token", path="/api/auth")
    assert s.c.post("/api/auth/logout", headers=s.h).status_code == 204
    s.c.cookies.set("refresh_token", stolen, path="/api/auth")
    assert s.c.post("/api/auth/refresh", headers=s.h).status_code == 401


HEADER = ("bond_id,coupon_rate,issue_date,maturity_date,valuation_date,credit_rating,sector,"
          "last_traded_price,last_trade_date,liquidity_score,benchmark_yield\n")
ROW = "{id},8.5,2023-01-15,2030-01-15,2026-12-01,A,corporate,99.5,2026-10-20,0.5,7.0\n"


def _up(s, content, name="b.csv", ctype="text/csv"):
    return s.c.post("/api/valuation/batch", headers=s.h, files={"file": (name, content, ctype)})


def test_batch_upload_happy_and_partial_failure(make_user):
    s = make_user("csv@example.com")
    r = _up(s, (HEADER + ROW.format(id="B1") + ROW.format(id="B2") + ROW.format(id="=cmd|x")).encode())
    j = r.json()
    assert r.status_code == 200 and j["processed"] == 2 and j["failed"] == 1 and j["errors"][0]["row"] == 4


def test_batch_upload_restrictions(make_user):
    s = make_user("csv2@example.com")
    assert _up(s, b"x", name="evil.exe").status_code == 400
    assert _up(s, b"\x00\x01\x02", name="a.csv").status_code == 400
    assert _up(s, HEADER.encode() + b"\xff\xfe", name="a.csv").status_code == 400  # not utf-8
    assert _up(s, b"bond_id,evil_col\n1,2\n").status_code == 400  # column allowlist
    assert _up(s, b"bond_id\n1\n").status_code == 400  # missing required columns
    assert _up(s, b"a" * 1_100_000).status_code == 413
    assert _up(s, (HEADER + ROW.format(id="B") * 501).encode()).status_code == 400


def test_csv_formula_injection_neutralised(make_user):
    from app.api.valuation import safe_cell
    assert [safe_cell(x) for x in ("=1+1", "+1", "-1", "@x", "ok", 5)] == ["'=1+1", "'+1", "'-1", "'@x", "ok", 5]
    s = make_user("exp@example.com")
    assert s.c.get("/api/valuation/history/export").headers["content-type"].startswith("text/csv")


def test_security_headers_and_health():
    from fastapi.testclient import TestClient
    from app.main import app
    r = TestClient(app).get("/api/health")
    assert r.status_code == 200
    for h in ("content-security-policy", "strict-transport-security", "x-content-type-options", "referrer-policy"):
        assert h in r.headers
