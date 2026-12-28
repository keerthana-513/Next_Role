# NextRole progress

## Done
- Step 1: React + Vite + Tailwind frontend, FastAPI backend, .env.example, .gitignore, GET /health.
  Tested: pytest 1 passed, frontend build ok, /health 200 with CORS, dev server 200.
  Not tested: visual check in a browser.

- Step 2: landing page from user's mockup in burgundy/cream; replaces the status page. Build ok, checked at 1280px and 390px, no page errors. Sign in/up wait for Step 3.

- Step 3 (code): sign up, sign in, forgot/reset password, sign out, profiles table with RLS (supabase/001_profiles.sql).
  Tested: build ok; sign-in error and forgot password in a headless browser with a stubbed Supabase.
  Not tested: real Supabase, sign up, password reset link, RLS policies.

- Step 4 (code): PDF/DOCX upload, text extraction (backend/resume.py), edit and save to profile (supabase/002_resume.sql).
  Tested: pytest 3 passed, frontend build ok. Not tested: browser upload, real Supabase.

- User confirmed on real Supabase: sign in, resume upload, save.
- Step 5 (code): sidebar, chat history and search, Gemini replies, export, attach, mic (supabase/003_chat.sql).
  Tested: pytest (Gemini stubbed), frontend build. Not tested: real Gemini, chat UI in a browser.

- User confirmed Step 5: sidebar, history, Gemini reply, attach. Then fixed: attachments show as file name, bold renders, table grants added to SQL (fix build ok, not seen in browser).
- Mic failed on user's machine (permission), not confirmed. Export not confirmed.

- Step 6 (code): JD Match page. Score = 70% skill coverage (Gemini, evidence checked against resume) + 30% sentence-transformers similarity.
  Tested: pytest with Gemini and embeddings stubbed, frontend build. Not tested: real model, real Gemini, UI.

- User confirmed Step 6 works.
- Step 7 (code): My Resumes page, tailored resume built only from exact resume lines, saved by role (supabase/004_resumes.sql), PDF and Word download.
  Tested: pytest (Gemini stubbed), frontend build. Not tested: real Gemini, UI, Supabase table.

- User confirmed Step 7 creates and saves a resume.
- Step 8 (code): course (roadmap, lessons, quiz, mini project) in chosen language, certificate PDF, badges (supabase/005_courses.sql).
  Completion is checked in the browser, so it is not tamper-proof.
  Tested: pytest (Gemini stubbed), frontend build. Not tested: real Gemini, UI, Supabase table.

- User confirmed Step 8: course, quiz, mini project completed; certificate and badge earned.
- Step 9 (code): Mock Interview page (text and voice, score, supabase/006_interviews.sql), mic typing via Gemini transcription, chat voice assistant.
  Tested: pytest 8 passed (Gemini stubbed), build, browser run with fake mic and stubbed APIs. Not tested: real mic, real Gemini, Supabase table.

- Chat history: delete and share per chat.

- User confirmed Step 9: interview score saves.
- Step 10 (code): Job Tracker page: add, change status, delete (supabase/007_jobs.sql).
  Tested: frontend build. Not tested: browser, Supabase table.

- English Communication Test (voice) with coach below 60; scores go in the interviews table.
  Not tested: real mic, real Gemini, browser.

- User ran 007_jobs.sql successfully.
- Calendar and Notifications pages (in-app, from job next dates). Build only; not tested in browser.

- Follow-up drafts (Applied jobs, copy only) and Progress Dashboard. Build only; not tested in browser.

- Friendly AI busy message and 15/minute per-user limit on AI routes.

- LIGHT_MODE=1 and backend/requirements-deploy.txt for free hosting (not deployed yet).

- Certificate with logo and private signature (backend/private/, not in git; SIGNATURE_B64 on hosting). Badge logo.

- Job Tracker: approve before applying, then save proof (text or file) (supabase/008_job_proof.sql).
  Tested: build, headless browser with stubbed Supabase. Not tested: real Supabase, file upload. Enforced in the UI only.

- Gmail read-only updates in Job Tracker (frontend only, token in memory, nothing saved).
  Tested: build, headless browser with stubbed Google and Gmail. Not tested: real Google sign-in.

- Prompt injection checks for JD match, tailoring and interview score. Step 4 not yet confirmed by user.

## Pending
- Set VITE_GOOGLE_CLIENT_ID in .env
- Add Supabase keys to .env, run the SQL, test auth for real
- Verify Step 10, then Step 11

## Decisions
- Theme now darkest burgundy #3B0010 on beige #F1E4CC (replaces #800020 and #FFF3E0).
- One .env at the repo root; only VITE_ values reach the browser.
- Supabase, Gemini and sentence-transformers are added in the steps that use them.

- Landing text follows the mockup, not the first prompt's headline.
- Later: login page (Step 3) and chat (Step 5) follow the mockups.

- Only the extracted resume text is saved, not the file.

## Next step
Verify approval, proof and Gmail, then Step 11.

## Run
    cp .env.example .env
    python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
    pip install -r backend/requirements.txt -r backend/requirements-dev.txt
    cd backend && uvicorn main:app --reload
    # second terminal
    cd frontend && npm install && npm run dev

- Course completion now checked by the backend (supabase/010_course_check.sql). Tested with a stubbed database; not tested on real Supabase.

- Calendar: month view for any year (1900-2100) with named important dates (supabase/013_important_dates.sql). Build and browser check with stubbed data; real Supabase not tested.
