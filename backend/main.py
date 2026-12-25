import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from limit import limit_ai

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

app = FastAPI(title="NextRole API")
app.middleware("http")(limit_ai)  # added before CORS so its replies keep CORS headers
app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok", "service": "nextrole-api"}


from resume import router as resume_router  # noqa: E402

app.include_router(resume_router)

from chat import router as chat_router  # noqa: E402

app.include_router(chat_router)

from match import router as match_router  # noqa: E402

app.include_router(match_router)

from tailor import router as tailor_router  # noqa: E402

app.include_router(tailor_router)

from learn import router as learn_router  # noqa: E402

app.include_router(learn_router)

from comm import router as comm_router  # noqa: E402

app.include_router(comm_router)

from rag import router as rag_router  # noqa: E402

app.include_router(rag_router)

from interview import router as interview_router  # noqa: E402

app.include_router(interview_router)
