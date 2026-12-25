import json

from fastapi.testclient import TestClient

import match
from main import app
from resume import current_user


def test_light_mode_uses_coverage_only(monkeypatch):
    app.dependency_overrides[current_user] = lambda: {"id": "u"}
    monkeypatch.setenv("LIGHT_MODE", "1")
    line = "Built a REST API in Python for a college library project."
    reply = {"skills": [{"skill": "Python", "evidence": line}, {"skill": "Docker", "evidence": ""}]}
    monkeypatch.setattr(match, "gemini", lambda *a, **k: json.dumps(reply))
    r = TestClient(app).post("/match", json={"resume": line, "jd": "We need Python and Docker skills for this backend intern role."}).json()
    assert (r["score"], r["similarity"]) == (50, None)
    app.dependency_overrides.clear()
