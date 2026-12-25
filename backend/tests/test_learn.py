import json

from fastapi.testclient import TestClient

import learn
from main import app
from resume import current_user


def test_learn(monkeypatch):
    app.dependency_overrides[current_user] = lambda: {"id": "1"}
    good = {"lessons": [{"title": "A", "text": "B"}], "quiz": [{"question": "Q", "options": ["x", "y"], "answer": 1}], "project": "P"}
    client = TestClient(app)
    body = {"skill": "Docker", "language": "English"}
    try:
        monkeypatch.setattr(learn, "gemini", lambda *a, **k: json.dumps(good))
        assert client.post("/learn/course", json=body).status_code == 200
        replies = iter(["not json", json.dumps({**good, "quiz": [{**good["quiz"][0], "answer": "1"}]})])
        monkeypatch.setattr(learn, "gemini", lambda *a, **k: next(replies))
        assert client.post("/learn/course", json=body).json()["quiz"][0]["answer"] == 1
        monkeypatch.setattr(learn, "gemini", lambda *a, **k: json.dumps({**good, "quiz": []}))
        assert client.post("/learn/course", json=body).status_code == 502
        assert client.post("/learn/certificate", json={"name": "Asha", "skill": "Docker"}).content.startswith(b"%PDF")
    finally:
        app.dependency_overrides.clear()
