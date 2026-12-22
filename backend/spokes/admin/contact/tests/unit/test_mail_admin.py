import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from backend.spokes.admin.contact.adapter.inbound.api.v1.router.contact_router import router

app = FastAPI()
app.include_router(router)

client = TestClient(app)
EMAILS = [{"id": f"m{i:03d}", "from": "a@b.co", "to": ["hello@stellajun.com"], "subject": f"제목 {i}",
           "created_at": "2026-12-18", "last_event": "delivered"} for i in range(45)]
SENT = []


def fake_list(params):
    start = 0 if "after" not in params else next(i for i, e in enumerate(EMAILS) if e["id"] == params["after"]) + 1
    batch = EMAILS[start:start + params["limit"]]
    return {"data": batch, "has_more": start + params["limit"] < len(EMAILS)}


@pytest.fixture
def admin(monkeypatch):
    monkeypatch.setenv("RESEND_API_KEY", "re_test")
    monkeypatch.setenv("MAIL_FROM", "bot@stellajun.com")
    monkeypatch.setenv("ADMIN_EMAILS", "boss@example.com")
    monkeypatch.setattr("resend.Emails.list", fake_list)
    monkeypatch.setattr("resend.Emails.get", lambda email_id: {**EMAILS[0], "text": "본문", "reply_to": "v@x.co"})
    monkeypatch.setattr("resend.Emails.send", lambda params: SENT.append(params) or {"id": "new"})
    SENT.clear()

    def login_as(email):
        monkeypatch.setattr(
            "backend.spokes.admin.contact.use_cases.interactors.admin_interactor.AdminInteractor.get_admin_email",
            lambda self, token: email if email == "boss@example.com" else (_ for _ in ()).throw(PermissionError("관리자 계정이 아닙니다.")),
        )
    return login_as


def test_requires_admin(admin, monkeypatch):
    monkeypatch.setattr("backend.spokes.admin.contact.use_cases.interactors.admin_interactor.AdminInteractor.get_admin_email", lambda self, token: None)
    assert client.get("/contact/admin/emails").status_code == 401
    admin("someone@example.com")
    assert client.get("/contact/admin/emails").status_code == 403


def test_list_pages_of_20(admin):
    admin("boss@example.com")
    first = client.get("/contact/admin/emails").json()
    assert first["total"] == 45 and len(first["items"]) == 20 and first["items"][0]["id"] == "m000"
    last = client.get("/contact/admin/emails?page=3").json()
    assert [item["id"] for item in last["items"]] == [f"m{i:03d}" for i in range(40, 45)]


def test_detail_and_send(admin):
    admin("boss@example.com")
    detail = client.get("/contact/admin/emails/m000").json()
    assert detail["text"] == "본문" and detail["reply_to"] == ["v@x.co"]
    response = client.post("/contact/admin/emails", json={"to": "user@example.com", "subject": "안내", "content": "안녕하세요"})
    assert response.status_code == 200 and SENT[0]["to"] == ["user@example.com"]
    assert client.post("/contact/admin/emails", json={"to": "bad", "subject": "s", "content": "c"}).status_code == 422
