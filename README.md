# NextRole

AI career agent: chat, resume upload and tailoring, job description matching, courses with certificates and badges, mock interview, English communication test, job tracker, calendar, notifications and progress dashboard.

Stack: React, Vite, Tailwind, FastAPI, Supabase, Gemini, sentence-transformers.

## Setup (Windows)

1. Copy `.env.example` to `.env` and fill in your keys. Never commit `.env`.
2. In the Supabase SQL Editor, run the files in `supabase/` in number order.
3. Backend:

       python -m venv .venv
       .venv\Scripts\activate
       pip install -r backend/requirements.txt -r backend/requirements-dev.txt
       cd backend
       python -m uvicorn main:app --reload

4. Frontend, in a second terminal:

       cd frontend
       npm install
       npm run dev

## Tests

- `python -m pytest -q` in `backend/`
- `npm run build` in `frontend/`
- `python evaluate.py` in `backend/` prints precision, recall, F1 and faithfulness for JD matching. It uses 3 Gemini calls on 3 small made-up cases, so treat the numbers as a smoke check.

## Limits

- Gemini quotas can cause error 429.
- The app never submits applications. Follow-up drafts are copy-only.
- The communication test scores transcripts, not pronunciation.
- Not built yet: Gmail updates, application approval, deployment.
