"""Backend API tests for ChallanSEVA.org"""
import io
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://justice-hub-138.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "imamitk17@gmail.com"
ADMIN_PASSWORD = "ChallanSeva@2026"


@pytest.fixture(scope="session")
def session():
    s = requests.Session()
    return s


@pytest.fixture(scope="session")
def admin_session(session):
    r = session.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, f"Login failed: {r.status_code} {r.text}"
    return session


# ----------- Public config -----------
def test_config():
    r = requests.get(f"{API}/config")
    assert r.status_code == 200
    data = r.json()
    for k in ["whatsapp_number", "support_email", "support_phone",
              "challan_api_configured", "payment_configured",
              "whatsapp_api_configured"]:
        assert k in data
    assert data["whatsapp_number"] == "919000000000"
    assert data["support_email"] == "support@challanseva.org"


# ----------- Challan check -----------
def test_challan_check_od():
    r = requests.post(f"{API}/challan/check", json={
        "search_type": "vehicle", "query": "OD02AB1234", "mobile": "9999999901"
    })
    assert r.status_code == 200
    data = r.json()
    assert data["mode"] == "demo"
    assert len(data["records"]) == 1
    assert data["records"][0]["vehicle_number"] == "OD02AB1234"


def test_challan_check_mh():
    r = requests.post(f"{API}/challan/check", json={
        "search_type": "vehicle", "query": "MH02CD5678", "mobile": "9999999902"
    })
    assert r.status_code == 200
    data = r.json()
    assert data["mode"] == "demo"
    assert len(data["records"]) == 2


def test_challan_check_unknown():
    r = requests.post(f"{API}/challan/check", json={
        "search_type": "vehicle", "query": "XX00XX0000"
    })
    assert r.status_code == 200
    data = r.json()
    assert data["mode"] == "unavailable"
    assert data["records"] == []
    assert "support" in data["message"].lower()


def test_challan_check_creates_lead_when_mobile(admin_session):
    unique_mob = f"9{uuid.uuid4().int % (10**9):09d}"
    r = requests.post(f"{API}/challan/check", json={
        "search_type": "vehicle", "query": "OD02AB1234", "mobile": unique_mob
    })
    assert r.status_code == 200
    # Verify lead created via admin endpoint
    r2 = admin_session.get(f"{API}/admin/leads", params={"search": unique_mob})
    assert r2.status_code == 200
    leads = r2.json()
    assert any(l.get("mobile") == unique_mob and l.get("source") == "challan_check" for l in leads)


# ----------- Contact / Leads -----------
def test_contact_creates_lead():
    payload = {"name": "TEST_Contact", "mobile": "9000011111",
               "email": "test@example.com", "message": "Hello"}
    r = requests.post(f"{API}/contact", json=payload)
    assert r.status_code == 200
    data = r.json()
    assert data["source"] == "contact_form"
    assert data["name"] == "TEST_Contact"
    assert "id" in data


def test_leads_endpoint():
    r = requests.post(f"{API}/leads", json={"name": "TEST_Lead", "mobile": "9000022222"})
    assert r.status_code == 200
    assert r.json()["source"] == "website"


# ----------- Upload -----------
def test_upload_valid_pdf():
    files = {"file": ("test.pdf", b"%PDF-1.4 fake content", "application/pdf")}
    r = requests.post(f"{API}/upload", files=files)
    assert r.status_code == 200
    data = r.json()
    assert "id" in data
    assert data["original_name"] == "test.pdf"
    assert "stored_name" not in data  # internal name should not leak


def test_upload_rejects_bad_extension():
    files = {"file": ("test.exe", b"MZ fake", "application/octet-stream")}
    r = requests.post(f"{API}/upload", files=files)
    assert r.status_code == 400


def test_upload_document_not_public(admin_session):
    files = {"file": ("test.png", b"\x89PNG\r\n\x1a\n" + b"0" * 100, "image/png")}
    r = requests.post(f"{API}/upload", files=files)
    file_id = r.json()["id"]
    # Anonymous access should fail
    r2 = requests.get(f"{API}/admin/documents/{file_id}")
    assert r2.status_code == 401
    # Admin should succeed
    r3 = admin_session.get(f"{API}/admin/documents/{file_id}")
    assert r3.status_code == 200


# ----------- Payment -----------
def test_payment_demo_order_and_verify():
    r = requests.post(f"{API}/payment/create-order", json={
        "service": "consult", "amount": 499, "name": "Test", "mobile": "9000033333"
    })
    assert r.status_code == 200
    order = r.json()
    assert order["mode"] == "demo"
    assert order["order_id"].startswith("order_demo_")

    r2 = requests.post(f"{API}/payment/verify", json={
        "order_id": order["order_id"], "payment_id": "pay_demo_abc", "signature": "sig_demo"
    })
    assert r2.status_code == 200
    assert r2.json()["status"] == "success"


def test_payment_verify_rejects_invalid():
    r = requests.post(f"{API}/payment/verify", json={
        "order_id": "order_live_notdemo", "payment_id": "x", "signature": "y"
    })
    assert r.status_code == 400


# ----------- Auth -----------
def test_login_sets_cookies_and_me():
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200
    data = r.json()
    assert data["role"] == "super_admin"
    assert "access_token" in s.cookies
    r2 = s.get(f"{API}/auth/me")
    assert r2.status_code == 200
    assert r2.json()["email"] == ADMIN_EMAIL


def test_login_invalid_password():
    r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": "WRONG"})
    assert r.status_code == 401


def test_admin_endpoints_require_auth():
    for path in ["/admin/stats", "/admin/leads"]:
        r = requests.get(f"{API}{path}")
        assert r.status_code == 401, f"{path} should be 401, got {r.status_code}"


def test_admin_stats(admin_session):
    r = admin_session.get(f"{API}/admin/stats")
    assert r.status_code == 200
    data = r.json()
    for k in ["total_leads", "new_leads", "whatsapp_leads", "challan_requests",
              "legal_assistance_requests", "pending_cases", "completed_cases"]:
        assert k in data


def test_admin_update_lead(admin_session):
    # create a lead first
    cr = requests.post(f"{API}/leads", json={"name": "TEST_UpdateLead", "mobile": "9000044444"})
    lead_id = cr.json()["id"]
    # update status + agent + note
    r = admin_session.patch(f"{API}/admin/leads/{lead_id}", json={
        "status": "contacted", "assigned_agent": "agent1", "note": "Called the user"
    })
    assert r.status_code == 200
    data = r.json()
    assert data["status"] == "contacted"
    assert data["assigned_agent"] == "agent1"
    assert any("Called the user" in (n.get("text") or "") for n in data["notes"])

    # invalid status rejected
    r2 = admin_session.patch(f"{API}/admin/leads/{lead_id}", json={"status": "bogus"})
    assert r2.status_code == 400


# ----------- WhatsApp webhook -----------
def test_whatsapp_webhook_verify_ok():
    r = requests.get(f"{API}/whatsapp/webhook", params={
        "hub.mode": "subscribe",
        "hub.verify_token": "challanseva_verify_token",
        "hub.challenge": "12345",
    })
    assert r.status_code == 200
    assert r.text == "12345"


def test_whatsapp_webhook_verify_bad_token():
    r = requests.get(f"{API}/whatsapp/webhook", params={
        "hub.mode": "subscribe",
        "hub.verify_token": "wrong",
        "hub.challenge": "12345",
    })
    assert r.status_code == 403


def test_whatsapp_webhook_post():
    r = requests.post(f"{API}/whatsapp/webhook", json={"entry": []})
    assert r.status_code == 200
