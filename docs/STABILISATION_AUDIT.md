# LUMEN — Stabilisation Audit (`stabilisation/reliability-fixes`)

**Audit Date:** 2026-12-22
**Branch:** `stabilisation/reliability-fixes` (branched from `main` at `a9dd1fd`)
**Scope:** Complete reliability, security, auth, database, API-contract, AI, and frontend audit prior to any further feature development.

---

## Summary of Findings

| ID | Severity | Area | Summary | Status |
|---|---|---|---|---|
| **S-01** | **HIGH** | Frontend / Builder | Orphaned `BuilderFlowCanvas.jsx` & `BuilderFlowNode.jsx` import `@xyflow/react`, which was removed from `package.json` in PR #16. | **FIXED AND VERIFIED** *(orphaned files removed; `reactFlowAdapter.js` retained because existing tests import it)* |
| **S-02** | **HIGH** | Backend / Auth | `POST /api/auth/logout` stores revoked tokens only in an in-memory dict (`_REVOKED_TOKENS`). Restarts or multi-worker deployments allow previously logged-out cookies to remain valid until `exp`. | **FIXED (unit-verified; live Atlas check unreachable)** *(MongoDB `revoked_tokens` with unique `jti` + TTL `expires_at`)* |
| **S-03** | **HIGH** | Backend / Persistence | Mixed SQLite + MongoDB paths in `backend/app/api/routes/learning.py`: `POST /api/learning/events` always writes to SQLite, `POST /api/learning/sessions` checks `_use_mongo()`, while `GET /sessions`, `/attempts`, `/runs`, `/mistakes`, `/progress`, `/history`, `/saved-circuits` always call `mongo_repo`. | **FIXED (unit-verified; live Atlas check unreachable)** *(all `learning.py` and `instructor.py` learning reads/writes consolidated on MongoDB; zero `*learning*.db` files on disk)* |
| **S-04** | **HIGH** | Security | Previously exposed Gemini API key and MongoDB Atlas password (rotated locally) require ongoing hygiene; Gemini key rotation must be confirmed by owner in Google AI Studio. | **BLOCKED (manual owner action)** |
| **S-05** | **MEDIUM** | Backend / Auth | `GET /api/auth/status` returns `configured: bool(cfg.google_client_id)` without checking `cfg.session_secret` (`LUMEN_AUTH_SECRET`), causing the Sign-In button to appear and fail with `503` if `LUMEN_AUTH_SECRET` is missing. | **FIXED AND VERIFIED** |
| **S-06** | **MEDIUM** | Frontend / API Client | `authFetch()` (`src/services/authService.js`) and `request()` (`src/services/api.js`) spread `...options` *after* `headers`, allowing callers that pass custom `headers` to accidentally overwrite `Content-Type: application/json`. | **FIXED AND VERIFIED** |
| **S-07** | **MEDIUM** | Frontend / Google Auth | `SignInPage.jsx` appends `<script src="https://accounts.google.com/gsi/client">` unconditionally whenever `window.google?.accounts?.id` is not yet ready, causing duplicate script tags on remount. | **FIXED AND VERIFIED** |
| **S-08** | **MEDIUM** | Backend / Learning | `POST /api/learning/attempts`, `/runs`, `/mistakes`, and `/progress` do not validate `circuitId` against `CIRCUIT_BY_ID` (unlike `/sessions` and `/events`). | **FIXED AND VERIFIED** *(consistent `422` validation added across all four endpoints)* |
| **S-09** | **MEDIUM** | Backend / Auth | `GET /api/auth/me` silently returns a minimal `{ studentId, authenticated: true }` payload (without `email`/`displayName`) if `mongo_repo.get_user_by_id()` raises `DatabaseUnavailableError`. | **FIXED AND VERIFIED** *(returns HTTP `503` instead of swallowing `DatabaseUnavailableError`)* |
| **S-10** | **MEDIUM** | Frontend / Routing | `ProtectedAppRoute` in `src/routes/AppRoutes.jsx` falls through into `/app/*` whenever `authConfigured` is `false` — including when `/api/auth/status` failed due to a network error/outage. | **FIXED AND VERIFIED** *(tracks `authUnavailable` distinctly and fails closed with retry UI)* |
| **S-11** | **LOW** | Tooling / Build | Vite emits `Both esbuild and oxc options were set` warning (`vite.config.js`), and production JS bundle is `1,103.38 kB` (`three@0.187.0` included in main chunk). | **FIXED AND VERIFIED** *(removed redundant `esbuild.jsx`; lazy-loaded `LogicGateScene3D`, `CircuitPage`, and `CircuitBuilderPage` — main chunk `1,104.23 kB` → `361.08 kB`, `-67.3%`)* |
| **S-12** | **LOW** | Persistence / Auxiliary | Feedback, suggestions, submissions, AI cache, and rate limits still default to local SQLite (`*.db`). Multi-host deployments require shared MongoDB storage. | **IDENTIFIED** *(Stage 2 persistence consolidation)* |
| **S-13** | **LOW** | Testing / QA | Real browser desktop/mobile visual QA and live Gemini/Qwen3-TTS outbound verification remain outstanding outside the offline sandbox. | **BLOCKED (manual browser/network QA)** |

---

## Detailed Root-Cause Notes

### S-01 — Orphaned React Flow Builder Files
- **Affected files:** `src/components/builder/BuilderFlowCanvas.jsx`, `src/components/builder/BuilderFlowNode.jsx`, `package.json`
- **Root cause:** PR #16 (`b42cfd3`) redesigned the frontend and removed `@xyflow/react` from `package.json`, leaving these two files unimported on disk with broken module imports.
- **Verification:** `git grep -n "@xyflow/react" -- src/ package.json` and `git grep -n "BuilderFlowCanvas\|BuilderFlowNode" -- src/`.

### S-02 — In-Memory Logout Token Revocation
- **Affected files:** `backend/app/core/auth.py` (`_REVOKED_TOKENS`, `revoke_token`, `is_token_revoked`), `backend/app/api/routes/auth.py` (`logout`)
- **Root cause:** Process-local dict clears on restart and is not shared across workers.
- **Proposed fix:** Persist revoked token hashes with a MongoDB TTL index (`expires_at`) during persistence consolidation.

### S-03 — Split SQLite / MongoDB Paths in `learning.py`
- **Affected files:** `backend/app/api/routes/learning.py`
- **Root cause:** Incremental Phase 2 migration moved most endpoints to `mongo_repo` while leaving `POST /events` on SQLite and `POST /sessions` conditional on `_use_mongo()`.
- **Proposed fix:** Migrate `POST /events` and remove the conditional split once MongoDB is mandated across all environments and backup/migration checks are approved.

### S-05 — `/api/auth/status` Missing `session_secret` Check
- **Affected files:** `backend/app/api/routes/auth.py`
- **Root cause:** `auth_status()` checked only `bool(cfg.google_client_id)`, whereas `POST /api/auth/google` requires both `google_client_id` and `session_secret`.
- **Correction:** Check `bool(cfg.google_client_id and cfg.session_secret)`.

### S-06 — `...options` Overwriting Default `Content-Type` Header
- **Affected files:** `src/services/api.js` (`request`), `src/services/authService.js` (`authFetch`)
- **Root cause:** Object spread `...options` placed after `headers:` replaces the merged `headers` object whenever `options.headers` is provided.
- **Correction:** Destructure `const { headers, ...rest } = options;` and spread `...rest` separately.

### S-07 — Duplicate Google Identity Services Script Tag
- **Affected files:** `src/pages/public/SignInPage.jsx`
- **Root cause:** Always calls `document.head.appendChild(script)` without checking if an existing `script[src="https://accounts.google.com/gsi/client"]` element is already loading in the DOM.
- **Correction:** Reuse the existing script element and attach/clean up listeners cleanly.
