import httpx
from fastapi.testclient import TestClient

from main import app
from resume import current_user


def test_chat(monkeypatch):
    app.dependency_overrides[current_user] = lambda: {"id": "1"}
    monkeypatch.setenv("GEMINI_API_KEY", "fake")
    reply = {"candidates": [{"content": {"parts": [{"text": "Hello"}]}}]}
    monkeypatch.setattr(httpx, "post", lambda url, **kw: httpx.Response(200, json=reply, request=httpx.Request("POST", url)))
    try:
        r = TestClient(app).post("/chat", json={"messages": [{"role": "user", "text": "Hi"}]})
        assert r.json() == {"reply": "Hello"}
    finally:
        app.dependency_overrides.clear()
