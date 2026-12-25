from fastapi.testclient import TestClient

import rag
from main import app
from rag_eval import metrics
from resume import current_user


def test_metrics():
    assert metrics([([0, 1], 0), ([1, 0], 0)]) == (0.5, 1.0, 0.75)


def test_uncited_answer_is_not_shown(monkeypatch):
    app.dependency_overrides[current_user] = lambda: {"id": "u"}
    client = TestClient(app)
    body = {"question": "What do I know?", "chunks": ["Python and Git."]}
    monkeypatch.setattr(rag, "ask", lambda *a, **k: {"answer": "Python", "sources": [1]})
    assert client.post("/rag/answer", json=body).json() == {"answer": "Python", "sources": [1]}
    monkeypatch.setattr(rag, "ask", lambda *a, **k: {"answer": "Made up", "sources": [9]})
    assert client.post("/rag/answer", json=body).json()["answer"] == rag.NOT_FOUND
    app.dependency_overrides.clear()
