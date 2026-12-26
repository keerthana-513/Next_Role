"""Per-user limit on the routes that call Gemini. Kept in memory: resets on restart."""
import time

from fastapi.responses import JSONResponse

LIMIT, WINDOW = 15, 60  # requests per user per 60 seconds
AI_PATHS = ("/chat", "/match", "/resume/tailor", "/learn/course", "/learn/finish", "/comm/", "/rag/", "/voice/", "/interview/")
hits = {}


async def limit_ai(request, call_next):
    token = request.headers.get("authorization")
    if request.method == "POST" and token and request.url.path.startswith(AI_PATHS):
        now = time.monotonic()
        recent = [t for t in hits.get(token, []) if now - t < WINDOW]
        if len(recent) >= LIMIT:
            return JSONResponse({"detail": "You're going too fast. Try again in a minute."}, status_code=429)
        hits[token] = recent + [now]
    return await call_next(request)
