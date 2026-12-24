# NextRole progress

## Done
- Step 1: React + Vite + Tailwind frontend, FastAPI backend, .env.example, .gitignore, GET /health.
  Tested: pytest 1 passed, frontend build ok, /health 200 with CORS, dev server 200.
  Not tested: visual check in a browser.

## Pending
- Push to GitHub (no repo URL yet)
- Steps 2-11

## Decisions
- One .env at the repo root; only VITE_ values reach the browser.
- Supabase, Gemini and sentence-transformers are added in the steps that use them.

## Next step
Step 2: landing page.

## Run
    cp .env.example .env
    python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
    pip install -r backend/requirements.txt -r backend/requirements-dev.txt
    cd backend && uvicorn main:app --reload
    # second terminal
    cd frontend && npm install && npm run dev
