<p align="center">
  <img src="public/lumen_rel_icon.png" alt="LUMEN Logo" width="88" />
</p>

<h1 align="center">LUMEN</h1>

<p align="center">
  An interactive Digital Electronics learning environment combining deterministic circuit simulation, visual learning, and AI-assisted instruction.
</p>

---

## Features

### Implemented & Verified
- **Six Study Circuits (`/app/circuit/:circuitId`):** Deterministic interactive modules with complete truth tables, intermediate signal tracing, step-by-step gate highlighting, and practice challenges:
  1. **4:1 Multiplexer** (`/app/circuit/mux-4to1`) — 64-row truth table ($2^6$)
  2. **Full Adder** (`/app/circuit/full-adder`) — 8-row truth table ($2^3$)
  3. **4-bit Adder** (`/app/circuit/adder-4bit`) — 512-row truth table ($16 \times 16 \times 2$)
  4. **Full Subtractor** (`/app/circuit/full-subtractor`) — 8-row truth table ($2^3$)
  5. **4-bit Subtractor** (`/app/circuit/subtractor-4bit`) — 256-row truth table ($16 \times 16$)
  6. **4-bit Arithmetic Unit** (`/app/circuit/arithmetic-unit`) — 1,024-row truth table ($16 \times 16 \times 4$)
- **Circuit Builder (`/app/builder`):** Free-form blackboard-style digital logic workspace built with React Flow (`@xyflow/react`), supporting drag/click component placement, wiring, fan-out, cycle/multi-driver validation, undo/redo, zoom/pan, fit view, starter circuits, **More Parts**, **Developer View** (raw operation trace), Save/Load, and immutable **Submit for Review** snapshots.
- **Unified AI Tutor (`POST /api/tutor/turn` + persistent `TutorDock`):** Shared across Study Circuits, Circuit Builder, and Learning Sessions. Grounded in deterministic simulation facts (`masteryClaimed: false`), returns separate `displayText` and natural `spokenScript`, suggests strictly validated actions (8-action allowlist), supports Pause/Resume/Stop/Take over, keeps voice disabled until opted in, and provides always-visible captions.
- **Google Sign-In Authentication:** Google Identity Services ID-token verification (RS256 via Google's public JWKS) with `HttpOnly, SameSite=Lax` LUMEN session cookies. Real local login has succeeded against the configured Google Cloud Web client.
- **Theme System:** Preserves both the Deep Midnight Teal Light Theme (`#0B3048` / `#F2F0E9` / `#B9F12F`) and the Dark Theme (`#080808` / `#D6D2CB` / `#D9FF36`).

### Partially Implemented / Pending Verification
- **MongoDB Persistence:** `AsyncMongoClient` lifecycle (`backend/app/core/database.py`), index initialization across 12 collections, and `MongoLearningRepository` are implemented. Live connectivity to the MongoDB Atlas development cluster (`lumen-dev`, AWS Mumbai `ap-south-1`, database `lumen`, user `lumen_app`) has been verified. **Full consolidation is still pending:** auxiliary stores (`feedback_store.py`, `suggestion_store.py`, `submission_store.py`, `explanation_cache.py`, `rate_limiter.py`, and fallback branches in `learning_store.py`) still use local SQLite, and legacy Supabase scaffolding remains in the repository.
- **Gemini Text AI & Expressive Voice (`Qwen/Qwen3-TTS`):** Implemented with header-based authentication (`x-goog-api-key`), rate limiting, bounded caching, and deterministic/browser `SpeechSynthesis` fallbacks. Tested with mocks and offline fallbacks; live outbound API checks remain separate from the automated CI suite.
- **Circuit Submissions:** Student submission of immutable versioned snapshots (`Submitted`) is implemented via `SQLiteSubmissionStore`. There is **no reviewer role, approval endpoint, or teacher UI** yet.

### Planned (Not Implemented)
- **Live Voice Tutor (Gemini Live):** Technical specification only in [docs/LIVE_VOICE_TUTOR_SPEC.md](docs/LIVE_VOICE_TUTOR_SPEC.md).
- **Teacher / Reviewer Dashboard:** Authorized status transitions (`Under Review`, `Approved`, `Changes Requested`, `Rejected`).
- **Full Persistence Consolidation:** Migrating auxiliary SQLite/Supabase paths onto MongoDB.
- **Production Deployment:** Frontend target is Vercel; backend deployment architecture is pending separately.

---

## Architecture Overview

1. **Deterministic Simulation Engine (Authority):** Python (`backend/app/circuits/`) and matching JavaScript (`src/circuitEngine.js`, `src/simulator/graphEngine.js`) engines are the sole authority for all circuit outputs, truth tables, and operation traces.
2. **AI Teaching Layer:** `backend/app/services/ai_teaching_service.py` and `tutor_service.py` send verified simulator facts to Gemini (via `x-goog-api-key` header) or return deterministic/honest offline fallback explanations. Gemini never calculates or overrides circuit outputs.
3. **Controlled Action Registry:** Both backend and frontend validate tutor actions against an explicit 8-action allowlist (`setInputs`, `run`, `highlightStep`, `openTab`, `goToCircuit`, `askPrediction`, `addComponent`, `connect`).
4. **Authentication & Sessions:** `SignInPage.jsx` loads `googleClientId` dynamically from `GET /api/auth/status` and sends the Google ID token to `POST /api/auth/google`. The backend verifies the RS256 token via Google's public JWKS (`https://www.googleapis.com/oauth2/v3/certs`), upserts the student in MongoDB, and issues an `HttpOnly, SameSite=Lax` cookie signed with `LUMEN_AUTH_SECRET`. No Google Client Secret is required for this flow.
5. **Persistence Layer:** MongoDB (`pymongo` `AsyncMongoClient`) is the target single database and has live-verified development connectivity for core learning collections (`users`, `learning_sessions`, `attempts`, `circuit_runs`, `saved_circuits`, `mistakes`, `misconceptions`, `concept_mastery`, `lesson_progress`, `recommendations`, `feedback_submissions`, `circuit_suggestions`). Auxiliary SQLite stores (`feedback`, `suggestions`, `submissions`, `explanation_cache`, `rate_limiter`) and legacy Supabase scaffolding remain pending consolidation.

---

## Technology Stack

- **Frontend:** React 19, React Router DOM 7, Vite 8, React Flow (`@xyflow/react`), Lucide React, Vitest, React Testing Library
- **Backend:** Python 3.12, FastAPI, Pydantic v2, Uvicorn, HTTPX, PyMongo (`AsyncMongoClient`), `dnspython`, `gradio_client`, Pytest
- **Database:** MongoDB Atlas (development connectivity verified); local SQLite auxiliary stores (pending consolidation)
- **Authentication:** Google Sign-In (RS256 JWKS ID-token verification) + `HttpOnly, SameSite=Lax` LUMEN session cookies
- **AI / Voice (Optional):** Google Gemini (`x-goog-api-key` header), Hugging Face `Qwen/Qwen3-TTS`, Browser `SpeechSynthesis`

---

## Prerequisites

- **Git**
- **Node.js** and **npm** (used with Vite 8 and Vitest 5)
- **Python 3.12** (recommended; virtual environment in `backend\.venv`)
- **MongoDB Atlas account** (for persistent user/learning data)
- **Google Cloud account** (for OAuth 2.0 Web Client ID)
- **Gemini API key** (optional; deterministic fallback works without it)

```powershell
python --version
node --version
npm --version
git --version
```

---

## Installation & Local Development (Windows PowerShell)

### 1. Clone the repository

```powershell
git clone https://github.com/SuvroKayal/LUMEN.git
cd LUMEN
```

### 2. Backend setup (Terminal 1)

From the repository root:

```powershell
cd backend

# Create the virtual environment only if it does not already exist
python -m venv .venv

# Install backend runtime and test dependencies (requirements-dev.txt includes requirements.txt)
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt

# Start the FastAPI server on http://127.0.0.1:8000
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Backend URLs:
- API: `http://127.0.0.1:8000`
- Swagger UI: `http://127.0.0.1:8000/docs`
- Health check: `http://127.0.0.1:8000/api/health`

*(Optional: to activate the venv directly, run `.\.venv\Scripts\Activate.ps1`. If PowerShell blocks activation scripts, run `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` first.)*

### 3. Frontend setup (Terminal 2)

Open a second terminal at the repository root:

```powershell
npm install
npm run dev
```

Frontend configuration (`package.json` and `vite.config.js`):
- Local URL: `http://localhost:3000`
- Port: `3000`
- Host binding: `0.0.0.0`
- API proxy: `/api` → `http://127.0.0.1:8000`

Keep both terminals running while using LUMEN.

---

## Environment Configuration

Copy [.env.example](.env.example) to `backend\.env` and edit **only `backend\.env` locally**. Never commit `backend\.env` or paste real credentials into tracked files.

```powershell
Copy-Item .env.example backend\.env
```

No frontend `.env` file is needed for Google Sign-In because the frontend fetches `googleClientId` dynamically from `GET /api/auth/status`.

| Variable | Required? | Purpose / Default |
|---|---|---|
| `MONGODB_URI` | Required for auth & DB | MongoDB Atlas connection string (`mongodb+srv://...`), targeting database `lumen` |
| `MONGODB_DB_NAME` | Optional | Database name (default: `lumen`) |
| `MONGODB_TIMEOUT_MS` | Optional | Connection/selection timeout in ms (default: `5000`, clamped `1000..30000`) |
| `GOOGLE_CLIENT_ID` | Required for Google Sign-In | Google OAuth 2.0 Web Client ID (no Client Secret required) |
| `LUMEN_AUTH_SECRET` | Required for Google Sign-In | Random secret used to sign `HttpOnly` session cookies |
| `LUMEN_SESSION_TTL_SECONDS` | Optional | Session cookie TTL in seconds (default: `86400`) |
| `LUMEN_COOKIE_SECURE` | Optional | `false` for local HTTP, **`true` for HTTPS production** |
| `LUMEN_CORS_ORIGINS` | Optional | Comma-separated explicit allowed origins (never `*` in production) |
| `LUMEN_AI_PROVIDER` | Optional | `none` (default) or `gemini` |
| `GEMINI_API_KEY` | Optional | Backend-only Gemini API key sent via `x-goog-api-key` header |
| `LUMEN_AI_MODEL` | Optional | Gemini model name (default: `gemini-3.5-flash-lite`) |
| `LUMEN_AI_TIMEOUT_SECONDS` | Optional | AI request timeout (default: `8.0`) |
| `LUMEN_AI_MAX_REQUESTS_PER_MINUTE` | Optional | Per-minute AI request cap (default: `30`) |
| `TTS_ENABLED` | Optional | Enable external `Qwen/Qwen3-TTS` synthesis (default: `false`) |
| `TTS_HF_TOKEN` | Optional | Optional Hugging Face token if TTS is enabled |
| `LUMEN_SUBMISSIONS_DB_PATH` | Optional | Local SQLite path override for immutable circuit submissions |

Generate `LUMEN_AUTH_SECRET` locally with Python:

```powershell
backend\.venv\Scripts\python.exe -c "import secrets; print(secrets.token_urlsafe(32))"
```

### MongoDB Atlas Development Target

The development connection has been verified against:
- **Provider:** MongoDB Atlas (Free M0)
- **Cluster:** `lumen-dev` (AWS Mumbai, `ap-south-1`)
- **Database:** `lumen`
- **Database user:** `lumen_app` (least-privilege application user; never use the Atlas admin account)

### Google OAuth Setup

1. Create or open a Google Cloud project (development project ID: `lumen-518407`).
2. Configure the **OAuth consent screen** (add yourself and collaborators as **Test users** while in Testing mode).
3. Create an **OAuth 2.0 Client ID** of type **Web application**.
4. Add **Authorized JavaScript origins**:
   - `http://localhost:3000`
   - `http://127.0.0.1:3000`
   - *(Add your deployed HTTPS origin before production launch.)*
5. Copy the generated **Client ID** into `GOOGLE_CLIENT_ID=` inside your local `backend\.env`.
6. **Do not** add a Google Client Secret—LUMEN uses RS256 ID-token verification via Google's public JWKS.

---

## Testing & Build

```powershell
# Backend test suite
backend\.venv\Scripts\python.exe -m pytest backend\tests -v

# Frontend test suite
npm test

# Deterministic JS circuit engine tests
npm run test:engine

# Production frontend build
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

## Deployment Status

LUMEN is **not yet production-deployed**. Local development authentication (Google Sign-In) and MongoDB Atlas development connectivity (`lumen-dev`, database `lumen`) have been verified, but production hosting is still pending:

- **Frontend target:** Vercel (with explicit `VITE_` configuration if needed; Google Client ID is served by the backend).
- **Backend hosting:** Pending separate deployment setup with persistent secret management.
- Before deploying, set `LUMEN_COOKIE_SECURE=true`, configure HTTPS origins in Google Cloud Console (`Authorized JavaScript origins`), restrict `LUMEN_CORS_ORIGINS`, and finish consolidating auxiliary SQLite stores onto shared MongoDB storage.

---

## Security

- **Never commit** `.env`, `backend\.env`, API keys, session secrets, or database credentials.
- Use **HTTPS** and `LUMEN_COOKIE_SECURE=true` in production.
- Keep **MongoDB credentials server-side** using a least-privilege application user (e.g., `lumen_app`).
- Keep **Gemini API keys server-side** (transmitted strictly via the `x-goog-api-key` header).
- Generate strong random values for `LUMEN_AUTH_SECRET` locally.
- See [SECURITY.md](SECURITY.md) for vulnerability reporting and key-rotation guidance.

---

## Current Limitations & Verification Status

- **Google Sign-In (Local):** Verified locally against Google Cloud project `lumen-518407` with `HttpOnly, SameSite=Lax` session cookies.
- **MongoDB Atlas (Development):** Connectivity, asynchronous ping, and index initialization across 12 collections verified against cluster `lumen-dev` (database `lumen`). **Auxiliary SQLite stores** (feedback, suggestions, submissions, AI cache, rate limits) and legacy Supabase scaffolding are **not yet consolidated** into MongoDB.
- **Gemini Text AI & Qwen3-TTS:** Verified with mocks and offline fallbacks in the automated suite; live outbound synthesis/generation is not run inside automated CI.
- **Teacher/Reviewer Interface Pending:** Student circuit submissions are stored as immutable snapshots with status `Submitted` and are never automatically approved. A separate authorized reviewer interface is planned.
- **Live Browser Mobile/Tablet QA:** Manual device verification across `360px`–`1920px` remains recommended prior to public launch.

---

## Roadmap

- Complete persistence consolidation by migrating auxiliary SQLite/Supabase stores onto MongoDB.
- Build an authorized reviewer/teacher interface for circuit submission status transitions (`Under Review`, `Approved`, `Changes Requested`, `Rejected`).
- Implement approved knowledge packs and live voice tutoring per [docs/LIVE_VOICE_TUTOR_SPEC.md](docs/LIVE_VOICE_TUTOR_SPEC.md).
- Complete production deployment (Vercel frontend + dedicated backend host) and live staging verification.
- Add further Digital Electronics syllabus study circuits built on the shared deterministic simulation engine.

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
