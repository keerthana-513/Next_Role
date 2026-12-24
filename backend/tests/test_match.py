import json

from fastapi.testclient import TestClient

import match
from main import app
from resume import current_user


def test_match(monkeypatch):
    app.dependency_overrides[current_user] = lambda: {"id": "1"}
    skills = [{"skill": "Python", "evidence": "Built tools in Python"}, {"skill": "Docker", "evidence": "Used Docker daily"}]
    monkeypatch.setattr(match, "gemini", lambda *a, **k: json.dumps({"skills": skills}))
    monkeypatch.setattr(match, "similarity", lambda jd, resume: 0.5)
    try:
        r = TestClient(app).post("/match", json={"resume": "Built tools in Python. " * 4, "jd": "Need Python and Docker. " * 4}).json()
        assert (r["score"], r["missing"]) == (50, ["Docker"])  # invented evidence is rejected
        assert r["matched"][0]["skill"] == "Python"
    finally:
        app.dependency_overrides.clear()
