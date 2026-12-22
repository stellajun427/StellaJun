from fastapi import FastAPI
from fastapi.testclient import TestClient

from backend.spokes.admin.contact.adapter.inbound.api.v1.router.contact_router import router

app = FastAPI()
app.include_router(router)

client = TestClient(app)
SETTINGS = {"MAIL_TO": "owner@example.com", "MAIL_FROM": "bot@example.com", "RESEND_API_KEY": "re_test"}
SENT = []


def configure(monkeypatch, **overrides):
    for key, value in {**SETTINGS, **overrides}.items():
        monkeypatch.setenv(key, value)
    monkeypatch.setattr("resend.Emails.send", lambda params: SENT.append(params) or {"id": "test"})
    SENT.clear()


def test_get_contact_returns_recipient(monkeypatch):
    configure(monkeypatch)
    assert client.get("/contact").json() == {"email": "owner@example.com"}


def test_send_with_attachment(monkeypatch):
    configure(monkeypatch)
    response = client.post(
        "/contact",
        data={"reply_to": "visitor@example.com", "content": "안녕하세요"},
        files=[("files", ("note.txt", b"hello", "text/plain"))],
    )
    assert response.status_code == 200
    mail = SENT[0]
    assert mail["to"] == ["owner@example.com"] and mail["reply_to"] == "visitor@example.com"
    assert [item["filename"] for item in mail["attachments"]] == ["note.txt"]


def test_rejects_bad_email_and_files(monkeypatch):
    configure(monkeypatch)
    assert client.post("/contact", data={"reply_to": "nope", "content": "hi"}).status_code == 422
    four = [("files", (f"a{i}.txt", b"x", "text/plain")) for i in range(4)]
    assert client.post("/contact", data={"reply_to": "a@b.co", "content": "hi"}, files=four).status_code == 422
    exe = [("files", ("run.exe", b"x", "application/octet-stream"))]
    assert client.post("/contact", data={"reply_to": "a@b.co", "content": "hi"}, files=exe).status_code == 422
    assert SENT == []


def test_missing_settings_is_503(monkeypatch):
    configure(monkeypatch, RESEND_API_KEY="")
    response = client.post("/contact", data={"reply_to": "a@b.co", "content": "hi"})
    assert response.status_code == 503
