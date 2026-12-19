# PrepTalk – AI Voice Interview Coach

> **Speak. Practise. Improve. Get Interview Ready.**

![React](https://img.shields.io/badge/Frontend-React%2018%20%2B%20Vite-61DAFB?logo=react&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Styling-Tailwind%20CSS%204-38BDF8?logo=tailwindcss&logoColor=white)
![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?logo=fastapi&logoColor=white)
![Gemini API](https://img.shields.io/badge/AI-Google%20Gemini-8E75B2?logo=google&logoColor=white)
![SQLite](https://img.shields.io/badge/Database-SQLite-003B57?logo=sqlite&logoColor=white)

**PrepTalk** is a full-stack AI-powered **voice interview practice platform** for college students and job seekers. Instead of typing into a generic chatbot, candidates speak naturally through their microphone, receive context-aware follow-up questions generated in real time by **Google Gemini**, hear every AI question read aloud with text-to-speech, and get an honest, **transcript-grounded performance report** when the session ends.

---

## Live Demo

- **Frontend (Vercel):** https://preptalk-ai-voice-interview-coachh.vercel.app
- **Backend API (Render):** https://preptalk-ai-voice-interview-coach.onrender.com/api/health
- **API Documentation (Swagger UI):** https://preptalk-ai-voice-interview-coach.onrender.com/docs

---

## Key Features

### A. Landing Page
- Clean dark navy & purple SaaS interface with the tagline **"Speak. Practise. Improve. Get Interview Ready."**
- Displays live backend & Gemini configuration status and quick access to Start Interview or Dashboard.

### B. Interview Setup
- **Candidate Name**
- **Target Role:** Software Engineer, Data Analyst, AI/ML Engineer, HR Interview, or Custom
- **Experience Level:** Fresher or Experienced
- **Interview Language:** English or Hindi
- **Interview Duration:** 5 or 10 minutes

### C. Live Voice Interview Room
- Requests microphone permission automatically with clear browser guidance if denied.
- Animated waveform responding to `Listening` and `Speaking` states.
- Explicit state indicators: **`Ready`**, **`Listening`**, **`Processing`**, **`Speaking`**, and **`Generating Report`**.
- Converts speech to text via the browser **Web Speech API** (`SpeechRecognition` / `webkitSpeechRecognition`).
- Reads AI responses aloud via browser **`SpeechSynthesis`** (supports English & Hindi voices, with Mute and Replay controls).
- Always-available **manual text input fallback** if microphone access is denied or unsupported.
- Live session timer, progress bar, wrap-up reminder near the end, and **End Interview** confirmation modal.

### D. Context-Aware AI Interviewer
- Acts as a friendly, professional interviewer.
- Asks **one question at a time** — concise and natural for spoken playback.
- Tracks full conversation history to ask relevant follow-ups and avoid repeating questions.
- Never gives away ideal answers before the candidate attempts them.
- Politely handles empty or unclear speech without advancing the question counter.

### E. Structured Performance Report
- **Overall Score**, **Technical Knowledge Score**, and **Communication Score** (out of 100).
- **Clarity & Structure Feedback** — explicitly notes that evaluation is based on transcript text only and does not claim to measure vocal tone/pitch from text alone.
- **Strong Points**, **Areas to Improve**, **Suggestions for Better Answers**, **3 Recommended Topics to Revise**, and **Overall Assessment**.
- Expandable full conversation transcript for review.
- Every score and note is generated strictly from the real conversation transcript — no fake data or hardcoded reports.

### F. Progress Dashboard
- Displays total **completed interviews**, **average score**, and recurring **improvement suggestions**.
- Persisted interview history in **SQLite** with one-click **View Report** and **Delete** actions.

---

## Architecture

```mermaid
flowchart LR
    U["Candidate (Browser)"] -->|"Mic / Text Input"| FE["React + Vite + Tailwind CSS"]
    FE -->|"Web Speech API (STT) / SpeechSynthesis (TTS)"| U
    FE -->|"REST API (/api/interview/*)"| BE["FastAPI Backend"]
    BE -->|"Secure Server-Side Call"| GM["Google Gemini API"]
    BE -->|"Persist Sessions & Reports"| DB["SQLite Database"]
```

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 18, Vite 6, Tailwind CSS 4, Lucide React |
| **Backend** | Python 3.12, FastAPI, Pydantic v2, Uvicorn |
| **AI Model** | Google Gemini API (`google-genai` SDK, default `gemini-3.5-flash-lite`) |
| **Speech-to-Text** | Browser Web Speech API (`en-IN` / `hi-IN`) + Manual Text Fallback |
| **Text-to-Speech** | Browser `SpeechSynthesis` API (English & Hindi) |
| **Database** | SQLite (persists sessions, transcripts & reports) |
| **Deployment** | Render (Backend via `render.yaml`) + Vercel (Frontend via `vercel.json`) |

---

## Project Structure

```text
preptalk-ai-voice-interview-coach/
├── .env.example              # Environment variable template
├── .gitignore                # Excludes .env, *.db, node_modules, dist
├── render.yaml               # Render blueprint for FastAPI backend
├── README.md                 # Documentation & deployment guide
├── backend/
│   ├── Procfile              # Alternative start command (Railway/Heroku)
│   ├── config.py             # Loads env vars (GEMINI_API_KEY, CORS, DB)
│   ├── database.py           # SQLite schema & CRUD helpers
│   ├── gemini_service.py     # Real Gemini prompts, follow-ups & report JSON
│   ├── main.py               # FastAPI endpoints & error handlers
│   ├── models.py             # Pydantic request/response schemas
│   └── requirements.txt      # Python dependencies
└── frontend/
    ├── index.html
    ├── package.json
    ├── vercel.json           # SPA rewrite rules for Vercel
    ├── vite.config.js        # Dev proxy to http://127.0.0.1:8000
    └── src/
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        ├── components/
        │   ├── Dashboard.jsx
        │   ├── InterviewSetup.jsx
        │   ├── LandingPage.jsx
        │   ├── LiveInterview.jsx
        │   ├── Navbar.jsx
        │   ├── PerformanceReport.jsx
        │   └── Waveform.jsx
        ├── hooks/
        │   ├── useSpeechRecognition.js
        │   └── useSpeechSynthesis.js
        └── services/
            └── api.js
```

---

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check, Gemini key status, and active model |
| `POST` | `/api/interview/start` | Creates a session and generates the opening question |
| `POST` | `/api/interview/respond` | Sends candidate answer (or empty audio) and returns next follow-up |
| `POST` | `/api/interview/end` | Ends the session, generates structured report, persists to SQLite |
| `GET` | `/api/interview/history` | Returns completed count, average score, tips, and session list |
| `GET` | `/api/interview/{session_id}` | Fetches a completed interview report and full transcript |
| `DELETE` | `/api/interview/{session_id}` | Deletes a saved interview session |

---

## Getting Your Gemini API Key

1. Visit [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Click **Create API Key** and copy it.
3. Copy `.env.example` to `.env` in the project root:
   ```bash
   cp .env.example .env
   ```
   *(PowerShell: `Copy-Item .env.example .env`)*
4. Add your key in `.env`:
   ```env
   GEMINI_API_KEY=your_actual_gemini_api_key
   GEMINI_MODEL=gemini-3.5-flash-lite
   ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
   ```

> **Security:** Never commit `.env` or place `GEMINI_API_KEY` inside the frontend code. All Gemini calls happen strictly on the FastAPI backend.

---

## Local Setup & Running

### 1. Run the Backend (FastAPI)

```bash
cd backend
python -m venv venv

# Windows PowerShell:
.\venv\Scripts\Activate.ps1
# macOS / Linux:
source venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

- Health check: `http://127.0.0.1:8000/api/health`
- Interactive API docs: `http://127.0.0.1:8000/docs`

### 2. Run the Frontend (React + Vite)

In a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Open **`http://localhost:5173`** in **Google Chrome** or **Microsoft Edge** (recommended for best Web Speech API support).

---

## Deploying Live (Real-Time) — Render + Vercel

Both platforms have free tiers and provide HTTPS automatically (required for browser microphone access).

### Step 1: Deploy Backend on Render
1. Go to [render.com](https://render.com) → **New +** → **Blueprint** (or **Web Service**).
2. Connect your GitHub repository: `tanyaaa0070/preptalk-ai-voice-interview-coach`.
3. Render automatically detects [`render.yaml`](render.yaml) — or configure manually:
   - **Root Directory:** `backend`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path:** `/api/health`
4. Add Environment Variables in Render:
   - `GEMINI_API_KEY` = *(your Gemini API key — rotate to a fresh key before going live)*
   - `GEMINI_MODEL` = `gemini-3.5-flash-lite`
   - `ALLOWED_ORIGINS` = `https://your-frontend.vercel.app` *(update this after Step 2)*
5. Copy your deployed Render backend URL (e.g., `https://preptalk-backend.onrender.com`).

### Step 2: Deploy Frontend on Vercel
1. Go to [vercel.com](https://vercel.com) → **Add New** → **Project**.
2. Import `tanyaaa0070/preptalk-ai-voice-interview-coach`.
3. Configure:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add Environment Variable:
   - `VITE_API_BASE_URL` = `https://preptalk-backend.onrender.com` *(no trailing slash)*
5. Click **Deploy**.
6. Go back to **Render → Environment** and set `ALLOWED_ORIGINS` to your exact Vercel URL (e.g. `https://preptalk-ai.vercel.app`), then redeploy the backend if needed.

> **Note:** On Render's free tier, the backend may sleep after inactivity (~15 min). Opening the frontend triggers `/api/health` to wake it up.

---

## Testing & Verification Checklist

- **Health & Config:** `/api/health` confirms `status: "ok"` and `gemini_configured: true`.
- **Full Voice Interview Flow:** Start interview → allow microphone → speak answers → confirm context-aware follow-ups and TTS playback.
- **Microphone Permission Denial:** Deny mic permission in browser → verify warning banner and smooth continuation via text input fallback.
- **Empty / Unclear Answers:** Submit empty response → AI politely asks to repeat without advancing question count or spoiling the answer.
- **API Failure / Missing Key:** Unsetting `GEMINI_API_KEY` returns HTTP `503` with a clear actionable error (never fakes conversations).
- **Report Generation & Persistence:** End interview → confirm scores, feedback, 3 revision topics, and persistence on the Dashboard across reloads.
- **Responsive Design:** Tested on desktop and mobile viewports (cards, chat bubbles, waveform, mic button, and history table).

---

## Troubleshooting

- **Microphone not capturing speech:** Use Google Chrome or Microsoft Edge over `https://` or `http://localhost:5173`, and ensure site mic permission is set to **Allow**.
- **CORS error after deploying:** Verify `ALLOWED_ORIGINS` on Render matches your exact Vercel URL (no trailing slash).
- **404 Gemini model error:** Ensure `GEMINI_MODEL` is set to `gemini-3.5-flash-lite` (or another active model available to your key).
- **503 Gemini key error:** Double-check `GEMINI_API_KEY` is set in `.env` (local) or Render Environment Variables (production).
