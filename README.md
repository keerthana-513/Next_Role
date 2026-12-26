# NextRole

An AI career agent: find your skill gaps, learn them, build a resume, practise interviews and track applications.

**Live app:** https://nextrole-knxd.onrender.com
The free server sleeps when idle, so the first request can take about a minute.

## Features
- **Chat:** career help with history, search, share, delete, file attach and voice. Builds an ATS resume from your profile, with PDF and Word download.
- **Profile and resumes:** upload PDF or DOCX, correct the text, and tailor it to a job using only lines already in your resume.
- **JD Match:** match score with matched and missing skills, checked against your resume.
- **Ask My Docs:** answers from your own documents (RAG with pgvector), with sources.
- **Learning:** roadmap, lessons in your language, quiz, mini project, certificate and badge.
- **Practice:** text and voice mock interview, and a spoken English communication test.
- **Jobs:** tracker with approval and proof, calendar, notifications, follow-up drafts and read-only Gmail updates.
- **Progress Dashboard** to see where you stand.

## Tech stack
React, Vite, Tailwind CSS, FastAPI, Supabase (auth, database, storage), Gemini API, sentence-transformers.

## Evaluation
Small tests on made-up data, so treat the numbers as indicative.

| Skill matching (20 cases) | Precision | Recall | F1 |
|---|---|---|---|
| Keywords | 1.00 | 0.30 | 0.47 |
| Embeddings | 1.00 | 0.39 | 0.57 |
| Gemini with checked evidence | 1.00 | 0.73 | 0.84 |

On 8 retrieval questions, embeddings reached Recall@1 of 1.00, against 0.38 for word overlap. Details are in [EVALUATION.md](EVALUATION.md).

## Run locally
1. Clone the repo and copy `.env.example` to `.env`, then fill in your keys.
2. Run the files in `supabase/` in number order in the Supabase SQL Editor.
3. Backend:
```bash
python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r backend/requirements.txt
cd backend
uvicorn main:app --reload
```
4. Frontend, in a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173.

## Deployment
Hosted on Render: the backend as a Web Service (`backend/requirements-deploy.txt`, `LIGHT_MODE=1`) and the frontend as a Static Site.

## Limitations
- The hosted version uses light mode, so JD Match scores skill coverage without embedding similarity.
- Gmail updates work only for approved Google test users.
- Course completion is checked in the browser, so certificates are not tamper-proof.
- AI scores and answers can be wrong; check them before relying on them.

## Author
Keerthana, B.Tech Artificial Intelligence and Data Science, V.S.B Engineering College, Karur.
