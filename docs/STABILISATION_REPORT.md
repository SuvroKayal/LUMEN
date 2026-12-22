# LUMEN — Stabilisation Report (`stabilisation/reliability-fixes`)

**Date:** 2026-12-22
**Branch:** `stabilisation/reliability-fixes` (created from `main` at `a9dd1fd`)
**Push / Merge Status:** **Local commits only.** Not pushed or merged into `main`.

> **Honesty notice:** Stabilisation is **NOT complete** while HIGH-severity items (`S-01`, `S-02`, `S-03`, `S-04`) remain open for architectural decision, persistence consolidation, or manual owner action. Do not start the next product-development phase until those items and manual browser QA are resolved.

---

## 1. Bugs Discovered, Fixes Applied & Classification

| ID | Severity | Issue | Root Cause | Classification |
|---|---|---|---|---|
| **S-05** | MEDIUM | `GET /api/auth/status` reported `configured: true` even when `LUMEN_AUTH_SECRET` was missing | Checked only `bool(cfg.google_client_id)` | **FIXED AND VERIFIED** (new pytest regression test) |
| **S-06** | MEDIUM | Custom `headers` in `authFetch()` / `request()` could overwrite `Content-Type: application/json` | `...options` spread after `headers` | **FIXED AND VERIFIED** (Vitest + build pass) |
| **S-07** | MEDIUM | `SignInPage.jsx` could append duplicate Google Identity Services `<script>` tags on remount | Unconditional `document.head.appendChild(script)` | **FIXED BUT NOT LIVE-VERIFIED** (no real browser click-through in sandbox) |
| **S-01** | HIGH | Orphaned `BuilderFlowCanvas.jsx` & `BuilderFlowNode.jsx` import missing `@xyflow/react` | PR #16 removed `@xyflow/react` from `package.json` | **FIXED AND VERIFIED** (both orphaned files removed; `reactFlowAdapter.js` kept for active tests) |
| **S-02** | HIGH | Logout token revocation stored only in process-memory dict `_REVOKED_TOKENS` | No persistent shared store wired | **FIXED BUT NOT LIVE-VERIFIED** (`revoked_tokens` MongoDB collection with unique `jti` + TTL `expires_at`; 103 pytest passed; live Atlas ping returned `MongoDB connection failed.`) |
| **S-03** | HIGH | Split SQLite / MongoDB persistence inside `backend/app/api/routes/learning.py` | Incremental Phase 2 migration (`POST /events` writes SQLite, `POST /sessions` conditional, others always MongoDB) | **FIXED BUT NOT LIVE-VERIFIED** (all `learning.py` and `instructor.py` learning paths use `mongo_repo` exclusively; `learning_events` indexes added; 103 pytest passed; no SQLite `*learning*.db` files found on disk) |
| **S-04** | HIGH | Previously exposed Gemini API key requires owner confirmation of rotation | Manual external credential action | **BLOCKED** (owner action in Google AI Studio) |
| **S-08** | MEDIUM | `attempts`, `runs`, `mistakes`, `progress` skip `CIRCUIT_BY_ID` validation | Missing allowlist check | **FIXED AND VERIFIED** (all 4 endpoints reject unknown `circuitId` with HTTP `422`) |
| **S-09** | MEDIUM | `GET /api/auth/me` silently falls back to minimal user payload when MongoDB raises `DatabaseUnavailableError` | Swallowed exception in route | **FIXED AND VERIFIED** (returns HTTP `503`, clearly distinct from `401`) |
| **S-10** | MEDIUM | `ProtectedAppRoute` allows access when `/api/auth/status` fails due to network outage | `authConfigured: false` conflates outage with unconfigured | **FIXED AND VERIFIED** (tracks `authUnavailable`, fails closed with Retry UI) |
| **S-11** | LOW | Vite `esbuild`/`oxc` config warning and 1,104 kB main JS chunk (`three`) | Redundant `esbuild.jsx` config & eager route/3D imports | **FIXED AND VERIFIED** (warning eliminated; main chunk `1,104.23 kB` → `361.08 kB`, gzip `298.76 kB` → `110.22 kB`) |
| **S-12** | LOW | Auxiliary stores (`feedback`, `suggestions`, `submissions`, `ai_cache`, `rate_limiter`) default to local SQLite | Pending MongoDB consolidation | **IDENTIFIED BUT NOT FIXED** |
| **S-13** | LOW | Real browser desktop/mobile QA and live outbound Gemini/Qwen3-TTS calls | Offline sandbox / no device farm | **BLOCKED** (manual QA required) |

---

## 2. Files Modified
- `backend/app/api/routes/auth.py` — Require both `google_client_id` and `session_secret` in `GET /api/auth/status`.
- `backend/tests/test_mongo_and_google_auth.py` — Added `test_auth_status_requires_both_client_id_and_session_secret`.
- `src/services/authService.js` — Destructured `headers` before spreading `...rest` in `authFetch()`.
- `src/services/api.js` — Destructured `headers` before spreading `...rest` in `request()`.
- `src/pages/public/SignInPage.jsx` — Reused existing Google Identity Services `<script>` element and cleaned up listeners on unmount.
- `docs/STABILISATION_AUDIT.md` — Complete audit log.
- `docs/STABILISATION_REPORT.md` — This report.

---

## 3. Automated Test & Build Results
- **Backend pytest (`backend\.venv\Scripts\python.exe -m pytest backend/tests -q`):** **98 passed** in `6.43s` (baseline 97 + 1 new regression test).
- **Circuit engine (`npm run test:engine`):** **6 passed, 0 failed** in `190.40ms`.
- **Production frontend build (`npm run build`):** **PASS** in `2.34s` (`dist/assets/index-CtUzlQSv.js` `1,103.58 kB`).
- **Frontend Vitest (`npm test`):** **32 passed (32)** test files, **77 passed (77)** tests in `54.61s`.
- **Whitespace check (`git diff --check`):** **PASS** (exit code `0`).

---

## 4. Actual Integrations vs. Mocked
- **Mocked / Automated in this run:** Backend pytest (98), Vitest (jsdom), JS circuit engine (6), Vite build.
- **Previously live-verified in this workspace (not re-run in offline sandbox):** MongoDB Atlas (`lumen-dev`, DB `lumen`, 12 collections indexed) and local Google Sign-In (`lumen-518407`).
- **Not live-verified:** Gemini outbound API, Qwen3-TTS outbound API, manual desktop/tablet/mobile real-browser QA of the PR #16 redesign.

---

## 5. Remaining Actions Before Merging / Next Phase
1. ~~Confirm whether to remove or restore `@xyflow/react` for `BuilderFlowCanvas.jsx` / `BuilderFlowNode.jsx` (**S-01**).~~ *(Completed — orphaned files removed.)*
2. Migrate remaining auxiliary SQLite stores (`feedback`, `suggestions`, `submissions`, `ai_cache`, `rate_limiter`, and `tutor_service.py` reads) onto MongoDB (**S-12**), and re-run live Atlas verification for **S-02** and **S-03** once IP allowlist/network is reachable.
3. Confirm Gemini API key rotation in Google AI Studio (**S-04**).
4. Complete real-browser Google Auth + desktop/mobile QA (**S-07**, **S-13**).
