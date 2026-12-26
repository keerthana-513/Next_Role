from fastapi.testclient import TestClient

import chat
from main import app
from resume import current_user


def test_chat_gets_profile(monkeypatch):
    app.dependency_overrides[current_user] = lambda: {"id": "u"}
    seen = []
    monkeypatch.setattr(chat, "gemini", lambda system, *a, **k: seen.append(system) or "ok")
    body = {"profile": "Skills: Python", "messages": [{"role": "user", "text": "make my resume"}]}
    assert TestClient(app).post("/chat", json=body).status_code == 200
    assert "Skills: Python" in seen[0]
    app.dependency_overrides.clear()
