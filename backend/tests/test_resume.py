import io

from docx import Document
from fastapi.testclient import TestClient

from main import app
from resume import current_user

client = TestClient(app)


def post(name, data):
    return client.post("/resume/extract", files={"file": (name, data)})


def test_needs_sign_in(monkeypatch):
    monkeypatch.setenv("VITE_SUPABASE_URL", "https://fake.supabase.co")
    monkeypatch.setenv("VITE_SUPABASE_ANON_KEY", "fake")
    assert post("a.pdf", b"x").status_code == 401


def test_extract():
    app.dependency_overrides[current_user] = lambda: {"id": "1"}
    try:
        doc = Document()
        doc.add_paragraph("Python developer")
        doc.add_table(rows=1, cols=1).cell(0, 0).text = "SQL"
        out = io.BytesIO()
        doc.save(out)
        assert post("a.docx", out.getvalue()).json()["text"] == "Python developer\nSQL"
        assert post("a.txt", b"x").status_code == 400
        assert post("a.pdf", b"broken").status_code == 422
    finally:
        app.dependency_overrides.clear()
