<div align="center">
  <img src="public/lumen_rel_icon.png" alt="LUMEN" width="96" height="96" />

  <h1>LUMEN</h1>

  <p><strong>Understand Logic. Build Intelligence.</strong></p>

  <p>
    An interactive Digital Logic Learning Environment combining deterministic circuit simulation,
    hands-on circuit construction, and AI-assisted instruction.
  </p>

  <p>
    <a href="https://github.com/SuvroKayal/LUMEN/actions/workflows/ci.yml">
      <img src="https://github.com/SuvroKayal/LUMEN/actions/workflows/ci.yml/badge.svg" alt="LUMEN CI" />
    </a>
    <a href="LICENSE">
      <img src="https://img.shields.io/badge/License-Apache_2.0-0B3048.svg" alt="License: Apache 2.0" />
    </a>
  </p>
</div>

---

## Overview

LUMEN helps students build lasting intuition in Digital Electronics and Computer Organization by moving past static textbook diagrams. Learners change binary inputs, trace signal paths stage by stage, compare predictions against verified truth tables, construct custom logic circuits, and ask targeted questions grounded in real simulation output.

The platform is currently designed for **local development and academic evaluation** (not yet publicly deployed).

---

## Core Areas

### Circuit Builder
A free-form blackboard-style digital logic workspace (`/app/builder`) where learners can:
- Place supported logic gates, input switches, constants, and output probes.
- Connect wires with deterministic validation for fan-out, multi-driver conflicts, and cycles.
- Toggle inputs live, observe verified outputs, and inspect operation traces.
- Undo/redo changes, save and reopen circuits, and create immutable submission snapshots.

### Circuit Labs
Structured, syllabus-aligned Digital Electronics lessons (`/app/circuit/:circuitId`) featuring:
- Six verified combinational and arithmetic circuits with complete truth tables.
- Interactive input controls, intermediate signal tracing, and step-by-step gate highlighting.
- Practice challenges with deterministic answer verification and prediction checks.

### Adaptive AI Teacher
An instructional layer powered by Gemini (`POST /api/tutor/turn` and `POST /api/instructor/ask-why`) featuring:
- Concept explanations and **Ask Why** reasoning strictly grounded in verified simulation results.
- Evidence-based learning feedback using recorded student attempts and recurring misconceptions.
- Guided and interactive teaching modes with validated simulator actions and honest offline fallbacks.
- Optional expressive speech synthesis (`Qwen/Qwen3-TTS`, disabled by default) with browser `SpeechSynthesis` fallback.

### Implementation Status

| Capability | Status |
| --- | --- |
| Six deterministic study circuits & truth tables | **Implemented & tested** |
| Free-form Circuit Builder & validation engine | **Implemented & tested** |
| Google Sign-In (`RS256` JWKS) & `HttpOnly` session cookies | **Implemented** (verified locally; production deployment pending) |
| MongoDB learning records, sessions, progress & token revocation | **Implemented** (`learning` & `revoked_tokens` consolidated; live Atlas re-check pending allowlist update) |
| Gemini text tutor, Ask Why & deterministic fallback | **Implemented** (mock/fallback tested; live outbound API checks run outside CI) |
| Auxiliary stores (feedback, suggestions, submissions, AI cache, rate limits) | **Partial** (still default to local SQLite; MongoDB consolidation pending) |
| Authorized teacher / reviewer submission workflow | **Planned** (not implemented) |
| Real-time bidirectional Live Voice Tutor (Gemini Live) | **Planned** (specification in [docs/LIVE_VOICE_TUTOR_SPEC.md](docs/LIVE_VOICE_TUTOR_SPEC.md)) |

---

## Engineering Principles

**Deterministic Simulation**
Circuit calculations are executed solely by the deterministic Python and JavaScript simulation engines. AI explains verified results and never independently invents, calculates, or overrides circuit outputs.

**Evidence-Based Learning**
Mastery status and recommendations are computed from actual student interactions and repeated mistakes rather than generic praise. Concepts with insufficient attempts are reported honestly.

**Interactive Education**
Students understand digital logic by constructing circuits, testing edge cases, predicting outcomes, and observing signal propagation directly.

**Responsible AI**
AI is strictly an instructional layer. When an external provider is unconfigured, unavailable, or rate-limited, LUMEN degrades cleanly to authored or deterministic offline explanations.

---

## Supported Circuits

Every study circuit is implemented in both `backend/app/circuits/` (authoritative API) and `src/circuitEngine.js` (client truth tables and offline fallback), with automated cross-engine parity tests.

| Circuit | Route | Inputs | Truth Table |
| --- | --- | --- | --- |
| **4:1 Multiplexer** | `/app/circuit/mux-4to1` | `d0–d3`, `s0`, `s1` | 64 rows |
| **Full Adder** | `/app/circuit/full-adder` | `a`, `b`, `cin` | 8 rows |
| **4-bit Adder** | `/app/circuit/adder-4bit` | `a`, `b` (`0–15`), `cin` | 512 rows |
| **Full Subtractor** | `/app/circuit/full-subtractor` | `a`, `b`, `bin` | 8 rows |
| **4-bit Subtractor** | `/app/circuit/subtractor-4bit` | `a`, `b` (`0–15`) | 256 rows |
| **4-bit Arithmetic Unit** | `/app/circuit/arithmetic-unit` | `a`, `b` (`0–15`), `operation` | 1,024 rows |

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, React Router DOM 7, Vite 8, JavaScript (ES Modules), Lucide React, Three.js (lazy-loaded hero) |
| **Backend** | Python 3.12, FastAPI, Pydantic v2, Uvicorn, HTTPX |
| **Database** | MongoDB (`pymongo` `AsyncMongoClient`, `dnspython`); local SQLite for auxiliary stores pending consolidation |
| **Authentication** | Google Identity Services (RS256 JWKS ID-token verification) & `HttpOnly`, `SameSite=Lax` session cookies |
| **AI & Voice (Optional)** | Google Gemini (`x-goog-api-key` header), Hugging Face `gradio_client` (`Qwen/Qwen3-TTS`), Browser `SpeechSynthesis` |
| **Testing & CI** | Vitest 5, React Testing Library, jsdom, Node test runner, Pytest, GitHub Actions |

---

## Architecture Overview

```mermaid
flowchart LR
    U[Student Browser] --> FE[React + Vite Frontend\nlocalhost:3000]
    FE -->|/api proxy| API[FastAPI Backend\n127.0.0.1:8000]
    FE -.->|offline fallback| JSE[JS Circuit Engine\nsrc/circuitEngine.js]

    API --> PYE[Python Circuit Engine\nbackend/app/circuits]
    API --> AUTH[Google Auth & Session\nRS256 JWKS + HttpOnly Cookie]
    API --> DB[(MongoDB\nlumen)]
    API --> AI[AI Instructor Service\nGemini + Deterministic Fallback]
    PYE -->|verified facts| AI
```

- **Frontend (`src/`):** Responsive React application with code-split routes, semantic light/dark themes, and a local simulation fallback.
- **Backend API (`backend/app/`):** FastAPI service handling authentication, simulation, adaptive learning records, tutor turns, rate limiting, and error handling.
- **Deterministic Circuit Engine:** Single source of truth for combinational, arithmetic, and graph-based circuit outputs.
- **MongoDB Persistence:** Stores users, learning sessions, events, attempts, circuit runs, mistakes, misconceptions, mastery, lesson progress, saved circuits, and TTL-indexed revoked session tokens.
- **Authentication:** Verifies Google ID tokens against Google's public JWKS (no Client Secret required), creates `lumen_session` cookies signed with `LUMEN_AUTH_SECRET`, and enforces fail-closed checks on backend outages.

---

## Getting Started (Windows PowerShell)

### Prerequisites

- **Git**
- **Node.js** (22 recommended; 18+) and **npm**
- **Python 3.12**
- **MongoDB Atlas** cluster (for persistent auth and learning records)
- **Google Cloud** OAuth 2.0 Web Client ID (for Google Sign-In)
- **Gemini API key** (optional — deterministic fallbacks work without it)

```powershell
python --version
node --version
npm --version
git --version
```

### 1. Clone the repository

```powershell
git clone https://github.com/SuvroKayal/LUMEN.git
cd LUMEN
```

### 2. Configure environment variables

Copy [.env.example](.env.example) to `backend\.env` and fill in your own local credentials. Never commit `backend\.env`.

```powershell
Copy-Item .env.example backend\.env
```

Required for authentication and persistent learning records:
- `MONGODB_URI` — your MongoDB Atlas SRV connection string targeting database `lumen`
- `MONGODB_DB_NAME` — `lumen`
- `GOOGLE_CLIENT_ID` — Web application OAuth Client ID (with `http://localhost:3000` and `http://127.0.0.1:3000` as authorized JavaScript origins)
- `LUMEN_AUTH_SECRET` — generate locally with:
  ```powershell
  python -c "import secrets; print(secrets.token_urlsafe(32))"
  ```

Optional:
- `LUMEN_AI_PROVIDER=gemini` and `GEMINI_API_KEY` (backend-only, transmitted via `x-goog-api-key` header)
- `LUMEN_COOKIE_SECURE=false` for local HTTP (`true` for HTTPS production)
- `TTS_ENABLED=false` (set to `true` only if enabling optional `Qwen/Qwen3-TTS`)

### 3. Start the backend (Terminal 1)

```powershell
cd backend

# Create virtual environment only if it does not already exist
python -m venv .venv

# Install backend runtime and test dependencies
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt

# Start FastAPI on http://127.0.0.1:8000
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- API base: `http://127.0.0.1:8000`
- Swagger docs: `http://127.0.0.1:8000/docs`
- Health check: `http://127.0.0.1:8000/api/health`

### 4. Start the frontend (Terminal 2)

From the repository root:

```powershell
npm install
npm run dev
```

Open `http://localhost:3000` in your browser. Vite proxies `/api` requests to `http://127.0.0.1:8000`.

---

## Testing & Verification

Run from the repository root:

```powershell
# Frontend dependencies, tests, engine checks & production build
npm ci
npm test
npm run test:engine
npm run build

# Backend pytest suite
backend\.venv\Scripts\python.exe -m pytest backend\tests -q
```

### Continuous Integration

GitHub Actions ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs automatically on pushes and pull requests to `main`:
- **Frontend job:** `npm ci`, `npm test`, `npm run test:engine`, and `npm run build` on Node.js 22.
- **Backend job:** `pip install -r backend/requirements-dev.txt`, `pytest backend/tests -v`, and a startup `/api/health` check on Python 3.12.

---

## Continuous Integration

GitHub Actions workflow: [`.github/workflows/ci.yml`](.github/workflows/ci.yml)

Every pull request targeting `main` and every push to `main` runs three
independent checks: **Frontend (Node 22)** (`npm ci`, dependency audit,
vitest suite, circuit engine tests, Vite build), **Backend
(Python 3.13)** (dependency install from `backend/requirements-dev.txt`,
pytest suite, startup and health-endpoint smoke check), and **Security &
Repository Hygiene** (blocks committed `.env`/database files, scans tracked
files for credential patterns, and verifies diff whitespace). CI performs no
deployment and holds no secrets. Full details, MongoDB integration-testing
strategy, branch protection requirements, and the prepared delivery
architecture are documented in [`docs/CI_CD.md`](docs/CI_CD.md).

---

## Project Structure

```text
LUMEN/
├── .github/workflows/          # GitHub Actions CI (ci.yml)
├── backend/
│   ├── app/
│   │   ├── api/routes/         # auth, circuits, feedback, health, instructor, learning, submissions, suggestions, tutor, voice
│   │   ├── circuits/           # Deterministic Python engines & registry
│   │   ├── core/               # config, database, auth, monitoring
│   │   ├── schemas/            # Pydantic request/response schemas
│   │   └── services/           # AI teaching, tutor, MongoDB repo, cache, rate limiter, stores
│   ├── tests/                  # Pytest suite
│   ├── requirements.txt        # Production runtime dependencies
│   └── requirements-dev.txt    # Runtime + test dependencies
├── docs/                       # Specifications, architecture, audits & reports
├── public/                     # Approved logo (lumen_rel_icon.png) & favicon assets
├── src/
│   ├── components/             # Home 3D hero, circuits, builder, instructor, tutor dock
│   ├── context/                # AuthContext, TutorContext
│   ├── layouts/                # PublicLayout, WorkspaceLayout
│   ├── pages/                  # public, workspace, circuits
│   ├── routes/                 # AppRoutes (route protection & lazy loading)
│   ├── services/               # api.js, authService.js, monitoring.js
│   ├── simulator/              # Client graph engine & component registry
│   ├── test/                   # Vitest + React Testing Library suite
│   └── utils/                  # Orchestrator, voice engine, URL params, tutor actions
├── test/circuits.test.mjs      # Exhaustive JS circuit engine tests
├── .env.example                # Sanitized environment variable template
├── CONTRIBUTING.md
├── LICENSE                     # Apache License 2.0
├── SECURITY.md
├── package.json
└── vite.config.js
```

---

## Contributing & License

Contributions are welcome through feature branches and pull requests. Please keep deterministic simulation engines authoritative, never commit credentials or local databases, and ensure all CI checks pass before merging. See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md) for guidelines.

This project is licensed under the **Apache License 2.0** — see [LICENSE](LICENSE) for full terms.

---

## Contributors

- **Suvro Kayal** — Project Creator & Lead Developer
- **Anubhab Naskar** — Contributor
- **Ashranu Mondal** — Contributor
- **Surya Kunti** — Contributor

---

Copyright © 2026 Suvro Kayal. All rights reserved.
Licensed under the [Apache License 2.0](LICENSE).
