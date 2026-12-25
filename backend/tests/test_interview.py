from fastapi.testclient import TestClient

import interview
from main import app
from resume import current_user

c = TestClient(app)


def test_interview_and_voice(monkeypatch):
    app.dependency_overrides[current_user] = lambda: {"id": "u"}
    monkeypatch.setattr(interview, "gemini", lambda *a, **k: " hello ")
    monkeypatch.setattr(interview, "ask", lambda *a, **k: {"relevance": 40, "depth": 10, "clarity": 20, "correctness": -5, "feedback": "ok"})
    base = {"role": "AI Intern", "language": "English"}
    assert c.post("/interview/next", json=base).json()["question"] == "hello"
    turn = {"question": "q", "answer": "a"}
    assert c.post("/interview/score", json={**base, "turns": [turn]}).json()["score"] == 55
    assert c.post("/interview/score", json=base).status_code == 400
    assert c.post("/voice/transcribe", files={"file": ("a.wav", b"RIFF")}).json() == {"text": "hello"}
    app.dependency_overrides.clear()
