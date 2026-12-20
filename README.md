<p align="center">
  <img src="public/lumen_rel_icon.png" alt="LUMEN Logo" width="88" />
</p>

<h1 align="center">LUMEN</h1>

<p align="center">
  An interactive digital electronics learning platform that pairs deterministic circuit simulation with an adaptive, voice-capable AI tutor.
</p>

---

## Features

- **Circuit Builder (`/app/builder`):** Free-form blackboard-style digital logic workspace supporting component placement, wiring, fan-out, cycle/multi-driver validation, undo/redo, zoom/pan, **More Parts** (combinational & sequential blocks), **Developer View** (raw operation trace), Save/Load, and immutable **Submit for Review** snapshots.
- **Six Study Circuits (`/app/circuit/:circuitId`):** Deterministic interactive modules with complete truth tables, intermediate signal tracing, step-by-step gate highlighting, and practice challenges:
  1. **4:1 Multiplexer** (`/app/circuit/mux-4to1`)
  2. **Full Adder** (`/app/circuit/full-adder`)
  3. **4-bit Adder** (`/app/circuit/adder-4bit`)
  4. **Full Subtractor** (`/app/circuit/full-subtractor`)
  5. **4-bit Subtractor** (`/app/circuit/subtractor-4bit`)
  6. **4-bit Arithmetic Unit** (`/app/circuit/arithmetic-unit`)
- **Unified AI Tutor (`POST /api/tutor/turn` + persistent `TutorDock`):** Shared across Study Circuits, Circuit Builder, and Learning Sessions. Always grounded in deterministic simulation facts (`masteryClaimed: false`), returns separate `displayText` and natural `spokenScript`, suggests strictly validated actions (8-action allowlist), supports Pause/Resume/Stop/Take over, keeps voice disabled until opted in, and provides always-visible captions.
- **Voice Integration (Optional):** Hosted expressive TTS via Hugging Face `Qwen/Qwen3-TTS` (`TTS_ENABLED=false` by default) with a 4.5s timeout fallback to browser `SpeechSynthesis`, `0.9x` / `1x` / `1.25x` playback rates, and English voice selection.
- **Student Profiles & Adaptive Learning:** MongoDB-backed user profiles, learning sessions, attempts, mistakes, recurring misconceptions, evidence-based recommendations, and saved circuits (requires `MONGODB_URI` and Google OAuth configuration).
- **Theme System:** Preserves both the Deep Midnight Teal Light Theme (`#0B3048` / `#F2F0E9` / `#B9F12F`) and the Dark Theme (`#080808` / `#D6D2CB` / `#D9FF36`).

---

## Architecture Overview

1. **Deterministic Simulation Engine (Authority):** Python (`backend/app/circuits/`) and matching JavaScript (`src/circuitEngine.js`, `src/simulator/graphEngine.js`) engines are the sole authority for all circuit outputs, truth tables, and operation traces.
2. **AI Teaching Layer:** `backend/app/services/ai_teaching_service.py` and `tutor_service.py` send verified simulator facts to Gemini (or return deterministic fallback explanations when unconfigured/unavailable). Gemini never calculates or overrides outputs.
3. **Controlled Action Registry:** Both backend and frontend validate tutor actions against an explicit 8-action allowlist (`setInputs`, `run`, `highlightStep`, `openTab`, `goToCircuit`, `askPrediction`, `addComponent`, `connect`).
4. **Persistence & Auth:** MongoDB (`pymongo`) for student learning records, Google RS256 OAuth + `HttpOnly, SameSite=Lax` session cookies, and SQLite default local storage for feedback, rate limits, AI cache, and immutable circuit submissions.

---

## Technology Stack

- **Frontend:** React 19, React Router DOM 7, Vite 8, Lucide React, Vitest, React Testing Library
- **Backend:** Python 3.12+, FastAPI, Pydantic v2, Uvicorn, HTTPX, PyMongo, `gradio_client`, Pytest
- **Database / Auth:** MongoDB (optional local dev), Google Sign-In (RS256 JWKS)
- **AI / Voice (Optional):** Google Gemini (`x-goog-api-key` header), Hugging Face `Qwen/Qwen3-TTS`, Browser `SpeechSynthesis`

---

## Prerequisites

- **Python 3.12** recommended
- **Node.js 22** (18+) and **npm**
- **Git**

```powershell
python --version
node --version
npm --version
git --version
```

---

## Quick Start (Windows PowerShell)

### 1. Backend Setup (Terminal 1)

```powershell
# Navigate to project root
cd C:\Users\suvro\Downloads\LUMEN

# Create venv if it does not exist yet
python -m venv backend\.venv

# Activate virtual environment
backend\.venv\Scripts\Activate.ps1

# Install dependencies (use requirements-dev.txt to include pytest)
python -m pip install -r backend\requirements-dev.txt

# Navigate to backend and start FastAPI
cd backend
python -m uvicorn app.main:app --reload
```

If PowerShell blocks script activation:
```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
backend\.venv\Scripts\Activate.ps1
```

Backend URLs:
- API: `http://127.0.0.1:8000`
- Swagger UI: `http://127.0.0.1:8000/docs`
- Health check: `http://127.0.0.1:8000/api/health`

### 2. Frontend Setup (Terminal 2)

```powershell
cd C:\Users\suvro\Downloads\LUMEN
npm install
npm run dev
```

Default frontend URL: `http://localhost:3000` (follow the actual URL printed by Vite if another port is chosen). Keep both terminals open while using LUMEN.

---

## Environment Configuration (Optional)

Circuit simulations and deterministic tutor fallbacks work without any API keys or database credentials. Copy `.env.example` to `backend\.env` to enable optional services (never commit `backend\.env`):

```powershell
Copy-Item .env.example backend\.env
```

Key variables (see [.env.example](.env.example)):
- **Database:** `MONGODB_URI`, `MONGODB_DB_NAME`, `MONGODB_TIMEOUT_MS`
- **Google Auth & Sessions:** `GOOGLE_CLIENT_ID`, `LUMEN_AUTH_SECRET`, `LUMEN_SESSION_TTL_SECONDS`, `LUMEN_COOKIE_SECURE`
- **CORS:** `LUMEN_CORS_ORIGINS` (explicit origins only, never `*`)
- **AI Instructor:** `LUMEN_AI_PROVIDER`, `GEMINI_API_KEY`, `LUMEN_AI_MODEL`, `LUMEN_AI_TIMEOUT_SECONDS`, `LUMEN_AI_MAX_REQUESTS_PER_MINUTE`
- **Expressive Voice (optional):** `TTS_ENABLED` (default `false`), `TTS_PROVIDER`, `TTS_SPACE_ID`, `TTS_API_NAME`, `TTS_LANGUAGE`, `TTS_MAX_TEXT_LENGTH`, `TTS_TIMEOUT`, `TTS_HF_TOKEN`
- **Submissions:** `LUMEN_SUBMISSIONS_DB_PATH` (optional SQLite path override)

---

## Testing & Build

```powershell
# Backend tests
backend\.venv\Scripts\python.exe -m pytest backend\tests -v

# Frontend tests
npm test

# Deterministic JS circuit engine tests
npm run test:engine

# Production build
npm run build
```

---

## Project Structure

```text
LUMEN/
├── .github/                  # CI workflow, Dependabot, issue & PR templates
├── backend/
│   ├── app/
│   │   ├── api/routes/       # auth, circuits, feedback, health, instructor, learning, submissions, suggestions, tutor, voice
│   │   ├── circuits/         # Deterministic Python engines & graph simulator
│   │   ├── core/             # Config, database, auth, monitoring
│   │   ├── schemas/          # Pydantic request/response schemas
│   │   └── services/         # AI teaching, tutor, cache, rate limiter, stores
│   ├── tests/                # Pytest suite
│   ├── requirements.txt
│   └── requirements-dev.txt
├── docs/                     # Architecture, deployment, audit & acceptance reports
├── public/                   # Official LUMEN logo & favicon assets
├── src/
│   ├── components/           # Circuit diagrams, builder, instructor, unified tutor dock
│   ├── context/              # AuthContext, TutorContext
│   ├── layouts/              # PublicLayout, WorkspaceLayout
│   ├── pages/                # Public, workspace, study circuits, circuit builder
│   ├── services/api.js       # Centralized API client
│   ├── simulator/            # Frontend deterministic graph engine & component registry
│   ├── styles/               # Semantic theme tokens, layout, builder, component CSS
│   ├── test/                 # Vitest + React Testing Library suite
│   └── utils/                # Orchestrator, voice engine, controlled tutor actions
├── test/circuits.test.mjs    # Exhaustive JS circuit engine tests
├── .env.example
├── .editorconfig
├── .gitattributes
├── CHANGELOG.md
├── CODE_OF_CONDUCT.md
├── CONTRIBUTING.md
├── CONTRIBUTORS.md
├── LICENSE                   # Apache License 2.0 (Copyright 2026 Suvro Kayal)
├── MASTER_SPEC.md
├── SECURITY.md
└── package.json
```

---

## Current Limitations & Verification Status

- **Live External Services Not Verified in Local Audit:** Live `MONGODB_URI`, live `GOOGLE_CLIENT_ID` OAuth sign-in, live outbound Gemini calls, and live Hugging Face `Qwen/Qwen3-TTS` synthesis are **not** marked production-verified in this repository's automated audit. See [docs/FINAL_ACCEPTANCE_REPORT.md](docs/FINAL_ACCEPTANCE_REPORT.md) and [docs/REPOSITORY_RELEASE_AUDIT.md](docs/REPOSITORY_RELEASE_AUDIT.md).
- **Teacher/Reviewer Interface Pending:** Student circuit submissions are stored as immutable snapshots with status `Submitted` and are never automatically approved. A separate authorized reviewer interface is planned.
- **SQLite Default for Auxiliary Stores:** Feedback, rate limits, AI cache, and submissions default to local SQLite files. Multi-host deployments require persistent disk or shared database storage (see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)).
- **Live Browser Visual QA:** Desktop and mobile viewport checks (`360px`–`1920px`) should be run in a real browser with live credentials prior to public launch.

---

## Roadmap

- Authorized reviewer/teacher interface for circuit submission status transitions (`Under Review`, `Approved`, `Changes Requested`, `Rejected`).
- Live staging verification of MongoDB Atlas, Google OAuth, Gemini, and Qwen3-TTS.
- Migration of auxiliary SQLite stores (submissions, feedback, rate limits) to shared storage for multi-host scaling.
- Additional MAKAUT Digital Electronics syllabus study circuits built on the shared simulation engine.

---

## Contributors

We acknowledge the contributors to LUMEN — see [CONTRIBUTORS.md](CONTRIBUTORS.md) for full details:

- **Suvro Kayal** — Project Creator, Lead Developer & Contributor
- **Anubhab Naskar** — Contributor
- **Ashranu Mondal** — Contributor
- **Surya Kunti** — Contributor

---

## License

This project is licensed under the **Apache License 2.0** — see [LICENSE](LICENSE) for full terms.

```text
Copyright 2026 Suvro Kayal
```

Third-party libraries, icons, fonts, and assets remain the property of their respective copyright holders and are governed by their own licenses. See [docs/REPOSITORY_RELEASE_AUDIT.md](docs/REPOSITORY_RELEASE_AUDIT.md) for remaining third-party and contributor rights verification items.
