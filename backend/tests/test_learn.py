import json

from fastapi.testclient import TestClient

import learn
from main import app
from resume import current_user


def test_learn(monkeypatch):
    app.dependency_overrides[current_user] = lambda: {"id": "1"}
    good = {"lessons": [{"title": "A", "text": "B"}], "quiz": [{"question": "Q", "options": ["x", "y"], "answer": 1}], "project": "P"}
    client = TestClient(app)
    tables = {"courses": {}, "course_keys": {}}

    def fake_db(method, table, prefer="", params=None, json=None):
        row = tables[table]
        if method == "GET":
            return [dict(row)] if row else []
        row.update(json)

    monkeypatch.setattr(learn, "db", fake_db)
    body = {"skill": "Docker", "language": "English"}
    try:
        monkeypatch.setattr(learn, "gemini", lambda *a, **k: json.dumps(good))
        assert client.post("/learn/course", json=body).status_code == 200
        replies = iter(["not json", json.dumps({**good, "quiz": [{**good["quiz"][0], "answer": "1"}]})])
        monkeypatch.setattr(learn, "gemini", lambda *a, **k: next(replies))
        assert client.post("/learn/course", json=body).json()["quiz"][0] == {"question": "Q", "options": ["x", "y"]}
        cert = {"name": "Asha", "skill": "Docker"}
        assert client.post("/learn/certificate", json=cert).status_code == 403
        done = {"skill": "Docker", "picks": [0], "answer": "a" * 40}
        assert client.post("/learn/finish", json=done).json()["passed"] is False
        monkeypatch.setattr(learn, "gemini", lambda *a, **k: json.dumps({"passed": True, "feedback": "ok"}))
        assert client.post("/learn/finish", json={**done, "picks": [1]}).json()["passed"] is True
        assert client.post("/learn/certificate", json=cert).content.startswith(b"%PDF")
        assert client.post("/learn/course", json=body).status_code == 409
        tables["courses"].clear()
        monkeypatch.setattr(learn, "gemini", lambda *a, **k: json.dumps({**good, "quiz": []}))
        assert client.post("/learn/course", json=body).status_code == 502
    finally:
        app.dependency_overrides.clear()
