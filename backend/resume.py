import io
import os

import httpx
from docx import Document
from fastapi import APIRouter, Depends, Header, HTTPException, UploadFile
from pypdf import PdfReader

router = APIRouter()
MAX_BYTES = 5 * 1024 * 1024


def current_user(authorization: str = Header("")):
    url, key = os.getenv("VITE_SUPABASE_URL"), os.getenv("VITE_SUPABASE_ANON_KEY")
    if not url or not key:
        raise HTTPException(503, "Supabase is not set up in .env")
    if not authorization.startswith("Bearer "):
        raise HTTPException(401, "Sign in first")
    try:
        r = httpx.get(f"{url}/auth/v1/user", headers={"apikey": key, "Authorization": authorization})
    except httpx.HTTPError:
        raise HTTPException(503, "Could not reach Supabase")
    if r.status_code != 200:
        raise HTTPException(401, "Sign in again")
    return r.json()


def docx_text(data):
    def walk(block):
        for item in block.iter_inner_content():
            if hasattr(item, "rows"):
                for row in item.rows:
                    for cell in row.cells:
                        yield from walk(cell)
            else:
                yield item.text

    return "\n".join(walk(Document(io.BytesIO(data))))


@router.post("/resume/extract")
def extract(file: UploadFile, user=Depends(current_user)):
    name = (file.filename or "").lower()
    if not name.endswith((".pdf", ".docx")):
        raise HTTPException(400, "Upload a PDF or DOCX file")
    data = file.file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "File must be under 5 MB")
    try:
        if name.endswith(".pdf"):
            text = "\n".join(p.extract_text() or "" for p in PdfReader(io.BytesIO(data)).pages)
        else:
            text = docx_text(data)
    except Exception:
        raise HTTPException(422, "Could not read this file")
    if not text.strip():
        raise HTTPException(422, "No text found. Scanned resumes are not supported yet")
    return {"text": text.strip()}
