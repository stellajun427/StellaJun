import json
import shutil

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from backend.spokes.agent.adapter.inbound.api.v1.router.agent_router import router
from backend.spokes.agent.adapter.outbound.repository import json_agent_repository

app = FastAPI()
app.include_router(router)
client = TestClient(app)
PERSONA = {"name": "별", "role": "사주 상담사", "personality": "밝고 솔직함",
           "greeting": "반가워요!", "closing": "또 만나요."}


@pytest.fixture
def persona_file(tmp_path, monkeypatch):
    path = tmp_path / "personas.json"
    shutil.copy(json_agent_repository.PERSONA_FILE, path)
    monkeypatch.setattr(json_agent_repository, "PERSONA_FILE", path)
    return path


def login_as(monkeypatch, email):
    def get_admin_email(self, token):
        if email is None:
            return None
        if email != "boss@example.com":
            raise PermissionError("관리자 계정이 아닙니다.")
        return email
    monkeypatch.setenv("ADMIN_EMAILS", "boss@example.com")
    monkeypatch.setattr(
        "backend.spokes.admin.contact.use_cases.interactors.admin_interactor.AdminInteractor.get_admin_email", get_admin_email
    )


def test_get_saju_persona(persona_file):
    body = client.get("/agent/personas/saju").json()
    assert set(body) == {"name", "role", "personality", "greeting", "closing"}
    assert client.get("/agent/personas/nobody").status_code == 404


def test_save_requires_admin(persona_file, monkeypatch):
    login_as(monkeypatch, None)
    assert client.post("/agent/admin/personas/saju", json=PERSONA).status_code == 401
    login_as(monkeypatch, "guest@example.com")
    assert client.post("/agent/admin/personas/saju", json=PERSONA).status_code == 403


def test_admin_saves_persona(persona_file, monkeypatch):
    login_as(monkeypatch, "boss@example.com")
    response = client.post("/agent/admin/personas/saju", json={**PERSONA, "name": "  별  "})
    assert response.status_code == 200
    assert response.json()["name"] == "별"
    assert json.loads(persona_file.read_text(encoding="utf-8"))["saju"]["greeting"] == "반가워요!"
    assert client.get("/agent/personas/saju").json()["name"] == "별"
    assert client.post("/agent/admin/personas/saju", json={**PERSONA, "greeting": "   "}).status_code == 422
    assert client.post("/agent/admin/personas/nobody", json=PERSONA).status_code == 404
