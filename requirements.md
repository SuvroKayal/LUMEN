# LUMEN Requirements & Current Architecture Status

## Overview

LUMEN is a Windows-first, AI-assisted interactive Digital Electronics learning platform built with a React/Vite frontend and a FastAPI Python backend.

It provides:
- A public landing site and authenticated student learning workspace.
- Six deterministic study circuits (`mux-4to1`, `full-adder`, `adder-4bit`, `full-subtractor`, `subtractor-4bit`, `arithmetic-unit`) implemented in both `backend/app/circuits/` (authoritative API) and `src/circuitEngine.js` (client truth tables and offline fallback).
- A free-form React Flow (`@xyflow/react`) digital logic Circuit Builder backed by a deterministic graph simulation engine.
- A unified AI tutor interface with verified-facts grounding, controlled simulator actions, spoken-script support, and deterministic/honest offline fallback.
- Light and dark themes with semantic design tokens and persistent theme preference.

## Architecture & Component Status

| Area | Architecture | Status |
|---|---|---|
| **Frontend UI** | React 18/Vite SPA, React Router, `@xyflow/react` builder, semantic CSS tokens, Vitest + Testing Library | **Implemented and tested** (automated unit/component tests and production build; manual tablet/mobile device QA pending) |
| **Circuit Simulation Engine** | Deterministic Python (`backend/app/circuits/`) and JS (`src/circuitEngine.js`) engines plus graph simulator | **Implemented and tested** (exhaustive truth-table checks, including 1,024-row `arithmetic-unit` table) |
| **Backend API** | FastAPI (`backend/app/main.py`) exposing `/api/health`, `/api/auth`, `/api/circuits`, `/api/feedback`, `/api/instructor`, `/api/tutor`, `/api/learning`, `/api/submissions`, `/api/suggestions`, `/api/voice` | **Implemented and tested** (pytest suite with mocks/fixtures) |
| **Authentication** | Google Sign-In RS256 ID-token verification (`backend/app/api/routes/auth.py`, `backend/app/core/auth.py`) with `HttpOnly`, `SameSite=Lax` session cookies. Legacy Supabase client scaffolding remains unused in `src/services/supabaseAuth.js`. | **Implemented but not live-verified** (`GOOGLE_CLIENT_ID` not configured in local `backend/.env`) |
| **Database Persistence** | MongoDB (`pymongo` `AsyncMongoClient` in `backend/app/core/database.py` and `backend/app/services/mongo_repository.py`) is the target single persistence layer for users, learning records, saved circuits, sessions, attempts, mistakes, mastery, progress, and recommendations. Auxiliary stores (`feedback_store.py`, `suggestion_store.py`, `submission_store.py`, `explanation_cache.py`, `rate_limiter.py`, and fallback paths in `learning_store.py`) still use local SQLite. | **Partially implemented / not live-verified** (`MONGODB_URI` not configured in local `backend/.env`; auxiliary SQLite stores not yet migrated to MongoDB) |
| **Gemini Text AI Tutor** | Backend-only Gemini API via `x-goog-api-key` header (`backend/app/services/ai_teaching_service.py`, `backend/app/services/tutor_service.py`), rate limiting, bounded cache, verified-facts grounding, and deterministic/offline fallback. | **Implemented and tested with mocks; not live-verified in this sandbox** (`GEMINI_API_KEY` is set in local `backend/.env`) |
| **Expressive TTS / Voice** | Browser `SpeechRecognition` input, optional backend Hugging Face `Qwen/Qwen3-TTS` synthesis (`backend/app/services/tts_service.py`), and browser `SpeechSynthesis` fallback. | **Implemented and tested with mocks; not live-verified** |
| **Circuit Submissions & Review** | Immutable versioned snapshots (`POST /api/submissions`, `GET /api/submissions`, `PATCH /api/submissions/{id}` rejected with `409 Conflict`) stored in SQLite (`submissions.db`) with status `Submitted`. | **Implemented (student submission only)** — no reviewer role, approval endpoint, or teacher UI yet |
| **Live Voice Tutor (Gemini Live)** | Real-time bidirectional voice professor specification in `docs/LIVE_VOICE_TUTOR_SPEC.md`. | **Planned, not implemented** |
| **Teacher / Reviewer Dashboard** | Authorized review workflow (`Under Review`, `Approved`, `Changes Requested`, `Rejected`) for submitted circuits. | **Planned, not implemented** |

## Deterministic Calculation Rule

The deterministic circuit engine is the sole authority for circuit outputs, truth tables, and graph validation. AI providers may only explain verified results and emit schema-validated simulator actions; they must never calculate or override circuit outputs.

## UX & Security Rules

- Public landing experience remains calm and uncluttered; workspace pages prioritize reading-first typography and high-contrast light/dark themes.
- Secrets (`GEMINI_API_KEY`, `MONGODB_URI`, `GOOGLE_CLIENT_ID`, optional `TTS_HF_TOKEN`) live strictly in backend environment variables (`backend/.env`, gitignored). `.env.example` contains empty placeholders only.
- Active signal states must be visually distinct without relying on color alone and must respect `prefers-reduced-motion`.
- Mobile and tablet navigation must remain usable without horizontal overflow.
- Unknown routes must render a clear 404 page.

## Deployment Notes

- Target split deployment: React/Vite static frontend (e.g., Vercel) + FastAPI backend (e.g., Render) + MongoDB Atlas.
- Local SQLite auxiliary files are **not** safe for ephemeral or multi-host production deployments. Completing consolidation onto MongoDB is required before horizontal scaling.
