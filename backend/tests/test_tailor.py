import json

from fastapi.testclient import TestClient

import tailor
from main import app
from resume import current_user

RESUME = "Asha K\nStudent\nasha@example.com\nSKILLS\nPython\nSQL\nBuilt a chatbot — in Python"


def test_tailor_and_export(monkeypatch):
    app.dependency_overrides[current_user] = lambda: {"id": "1"}
    reply = {"sections": [{"title": "Skills", "lines": ["SQL", "Docker expert"]}]}
    monkeypatch.setattr(tailor, "gemini", lambda *a, **k: json.dumps(reply))
    client = TestClient(app)
    try:
        content = client.post("/resume/tailor", json={"resume": RESUME, "jd": "Need SQL. " * 10}).json()["content"]
        assert "SQL" in content and "Docker" not in content  # invented line is dropped
        for fmt, magic in (("pdf", b"%PDF"), ("docx", b"PK")):
            assert client.post("/resume/export", json={"content": content, "format": fmt}).content.startswith(magic)
    finally:
        app.dependency_overrides.clear()
