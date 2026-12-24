# NextRole progress

## Done
- Step 1: React + Vite + Tailwind frontend, FastAPI backend, .env.example, .gitignore, GET /health.
  Tested: pytest 1 passed, frontend build ok, /health 200 with CORS, dev server 200.
  Not tested: visual check in a browser.

- Step 2: landing page from user's mockup in burgundy/cream; replaces the status page. Build ok, checked at 1280px and 390px, no page errors. Sign in/up wait for Step 3.

## Pending
- Push to GitHub (no repo URL yet)
- Steps 3-11

## Decisions
- Theme now darkest burgundy #3B0010 on beige #F1E4CC (replaces #800020 and #FFF3E0).
- One .env at the repo root; only VITE_ values reach the browser.
- Supabase, Gemini and sentence-transformers are added in the steps that use them.

- Landing text follows the mockup, not the first prompt's headline.
- Later: login page (Step 3) and chat (Step 5) follow the mockups.

## Next step
Step 3: auth.

## Run
    cp .env.example .env
    python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
    pip install -r backend/requirements.txt -r backend/requirements-dev.txt
    cd backend && uvicorn main:app --reload
    # second terminal
    cd frontend && npm install && npm run dev
