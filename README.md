# MinuteXAI — Intelligent Meeting Conversation Analyzer & Action-Item Extraction

MinuteXAI is a full-stack AI-powered SaaS web application built with **React + Vite + Tailwind CSS** and **Python + FastAPI + SQLAlchemy (SQLite / PostgreSQL / Supabase)**.

It analyzes meeting transcripts and audio/video recordings to produce **evidence-grounded**, human-reviewable meeting reports with zero fabrication of owners, deadlines, or decisions.

---

## Key Features & Accuracy Guardrails

1. **Multi-Format Input**: Paste transcripts, upload `.txt` / `.pdf` / `.docx` files with drag-and-drop & progress bar, or upload `.mp3` / `.wav` / `.m4a` / `.mp4` recordings for Whisper speech-to-text (preserving speaker labels & timestamps).
2. **Dual Extraction Modes**:
   - **LLM Mode** (optional via `OPENAI_API_KEY` or `GEMINI_API_KEY` in `backend/.env`)
   - **Built-in Rule-Based NLP Engine** (works 100% locally with zero API keys — never fakes results)
3. **Mandatory Zero-Fabrication Validator** applied to *every* extraction:
   - Never invents decisions, tasks, owners, or deadlines
   - Clearly separates **Explicit Decisions** from **AI Interpretations**
   - Labels interpretations as `Suggested interpretation – needs confirmation`
   - Normalizes missing owners to `Owner not specified`
   - Normalizes missing deadlines to `Deadline not specified`
   - Grounds every item to a transcript segment (`View in Transcript` jump + highlight)
   - Never auto-confirms AI suggestions
4. **Human-in-the-Loop Review**: Confirm, edit, reject, add manual decisions/tasks, and regenerate the structured report from reviewed records.
5. **Action Item Management**: Filter by owner, priority, status, search, sort by deadline, highlight overdue tasks, inline completion toggle, and CSV export.
6. **Precision / Recall / F1 Evaluation Module**: Compare AI extraction against manually annotated ground truth with Decision P/R/F1, Task P/R/F1, Owner Accuracy, Deadline Accuracy, zero-denominator safety, and saved history.
7. **Honest Whisper Handling**: If neither `OPENAI_API_KEY` (Whisper API) nor local `faster-whisper`/`openai-whisper` is available, audio uploads return a clear `503 WHISPER_UNAVAILABLE` error with a one-click Demo Mode sample option — never fake transcripts.
8. **Exports & UX**: Styled PDF report download (ReportLab), CSV export, dark mode, responsive sidebar, toast notifications, and full auth (`scrypt` + HMAC-signed tokens).

---

## Project Structure

```text
meetmind-ai/
├── backend/
│   ├── app/
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── main.py
│   │   ├── models.py
│   │   ├── schemas.py
│   │   ├── security.py
│   │   ├── routers/
│   │   │   ├── auth.py
│   │   │   ├── evaluation.py
│   │   │   ├── items.py
│   │   │   ├── meetings.py
│   │   │   └── system.py
│   │   └── services/
│   │       ├── analysis_engine.py
│   │       ├── evaluation_service.py
│   │       ├── pdf_service.py
│   │       ├── sample_data.py
│   │       ├── transcript_parser.py
│   │       ├── transcription_service.py
│   │       └── validator.py
│   ├── tests/
│   │   └── test_api.py
│   ├── .env.example
│   ├── requirements.txt
│   └── schema.sql          # PostgreSQL / Supabase schema
├── frontend/
│   ├── src/
│   │   ├── components/     # Layout, Badges, BrandLogo
│   │   ├── context/        # AppContext (Auth, Dark Mode, Toasts, System Status)
│   │   ├── lib/            # API client, formatters
│   │   ├── pages/          # All 9 required pages
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
└── sample_data/
    ├── q4_product_launch_review.txt
    └── sprint_24_planning.txt
```

---

## Quick Start

### 1. Backend (FastAPI)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env           # Optional: add OPENAI_API_KEY, GEMINI_API_KEY, or Supabase DATABASE_URL
uvicorn app.main:app --reload --port 8000
```

- API docs: http://127.0.0.1:8000/docs
- Health check: http://127.0.0.1:8000/api/health

### 2. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

- App URL: http://localhost:5173 (proxies `/api` to `http://127.0.0.1:8000`)

### 3. Optional: PostgreSQL / Supabase Setup

1. Run [`backend/schema.sql`](backend/schema.sql) in the Supabase SQL Editor (or your PostgreSQL instance).
2. Set `DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@db.YOUR_PROJECT.supabase.co:5432/postgres` in `backend/.env`.
3. Install `psycopg2-binary` (or `psycopg[binary]`).

### 4. Optional: Whisper Audio Transcription

Set **either**:
- `OPENAI_API_KEY=sk-...` in `backend/.env` to use OpenAI Whisper API (`whisper-1`), **or**
- Install `faster-whisper` and `ffmpeg` locally for offline speech-to-text.

---

## Running Backend Tests

```bash
cd backend
.venv/bin/pytest -v
```

---

## All 9 Pages Included

1. Landing Page (`/`)
2. Login / Signup Page (`/login`)
3. Dashboard (`/dashboard`)
4. New Meeting Analysis Page (`/analyze`)
5. Analysis Results Page (`/reports/:id`) — Overview, Summary, Decisions, Action Items, Unresolved Points, Transcript
6. Action Item Management Page (`/action-items`)
7. Meeting History Page (`/history`)
8. Evaluation & Performance Page (`/evaluation`)
9. Settings Page (`/settings`)
