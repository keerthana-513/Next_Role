from fastapi.testclient import TestClient

import comm
from main import app
from resume import current_user

body = {"turns": [{"question": "Introduce yourself.", "answer": "I is a student."}]}


def test_score_and_coach(monkeypatch):
    app.dependency_overrides[current_user] = lambda: {"id": "u"}
    client = TestClient(app)
    monkeypatch.setattr(comm, "ask", lambda *a: {"score": 140, "feedback": "ok"})
    assert client.post("/comm/score", json=body).json()["score"] == 100
    monkeypatch.setattr(comm, "ask", lambda *a: {"better": "I am a student.", "tip": "t", "next": "q"})
    assert client.post("/comm/coach", json=body).json()["better"] == "I am a student."
    app.dependency_overrides.clear()


def test_pronounce(monkeypatch):
    app.dependency_overrides[current_user] = lambda: {"id": "u"}
    client = TestClient(app)
    audio = {"file": ("v.wav", b"RIFF", "audio/wav")}
    monkeypatch.setattr(comm, "gemini", lambda *a, **k: '{"score": 130, "tip": "t"}')
    assert client.post("/comm/pronounce", files=audio).json() == {"score": 100, "tip": "t"}
    monkeypatch.setattr(comm, "gemini", lambda *a, **k: "[]")
    assert client.post("/comm/pronounce", files=audio).status_code == 502
    app.dependency_overrides.clear()
