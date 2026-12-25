import hashlib
import json
import os

import httpx
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from resume import current_user

router = APIRouter()
SYSTEM = "You are NextRole, a career assistant. Be clear and short. Never invent facts about the user. Reply in the user's language."


class Message(BaseModel):
    role: str = Field(pattern="^(user|model)$")
    text: str = Field(min_length=1, max_length=30000)


class Chat(BaseModel):
    messages: list[Message] = Field(min_length=1, max_length=40)


cache = {}  # replies for identical requests; in memory, so a restart clears it


def gemini(system, messages, json_reply=False, timeout=60, reuse=False):
    saved = hashlib.sha256(json.dumps([system, messages]).encode()).hexdigest()
    if reuse and saved in cache:
        return cache[saved]
    key = os.getenv("GEMINI_API_KEY")
    if not key:
        raise HTTPException(503, "Add GEMINI_API_KEY to .env and restart the backend")
    model = os.getenv("GEMINI_MODEL", "gemini-3.6-flash")
    backup = os.getenv("GEMINI_FALLBACK_MODEL")
    try:
        send = lambda name: httpx.post(
            f"https://generativelanguage.googleapis.com/v1beta/models/{name}:generateContent",
            headers={"x-goog-api-key": key},
            json={
                "systemInstruction": {"parts": [{"text": system}]},
                "contents": [{"role": r, "parts": t if isinstance(t, list) else [{"text": t}]} for r, t in messages],
                **({"generationConfig": {"responseMimeType": "application/json"}} if json_reply else {}),
            },
            timeout=timeout,
        )
        try:
            r = send(model)
        except httpx.TimeoutException:
            if not backup:
                raise
            r = None
        if (r is None or r.status_code in (429, 503)) and backup:
            r = send(backup)
        r.raise_for_status()
        parts = r.json()["candidates"][0]["content"]["parts"]
        reply = "".join(p.get("text", "") for p in parts if not p.get("thought"))
    except httpx.HTTPStatusError as e:
        if e.response.status_code == 503:
            raise HTTPException(503, "The AI service is overloaded right now. Try again in a minute.")
        if e.response.status_code == 429:
            raise HTTPException(429, "The AI is busy. Try again in a minute. If it continues, today's limit may be used up.")
        raise HTTPException(502, f"Gemini error {e.response.status_code}")
    except (httpx.HTTPError, KeyError, IndexError, ValueError):
        raise HTTPException(502, "Gemini did not reply. Try again")
    if not reply:
        raise HTTPException(502, "Gemini did not reply. Try again")
    if reuse:
        try:
            json.loads(reply)  # never keep a broken JSON reply
            cache[saved] = reply
        except ValueError:
            pass
    return reply


@router.post("/chat")
def chat(body: Chat, user=Depends(current_user)):
    return {"reply": gemini(SYSTEM, [(m.role, m.text) for m in body.messages])}
