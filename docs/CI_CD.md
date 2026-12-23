# LUMEN — CI/CD Reference

This document describes the Continuous Integration pipeline, the security and
hygiene gates, the MongoDB integration-testing strategy, the required branch
protection settings, and the prepared (not yet connected) Continuous Delivery
architecture. No deployment is performed by CI today. Operational deployment
and environment-variable guidance lives in
[`docs/DEPLOYMENT.md`](DEPLOYMENT.md).

## 1. CI/CD Architecture

```
GitHub (SuvroKayal/LUMEN)
  └── .github/workflows/ci.yml  (name: LUMEN CI)
        ├── job: Frontend (Node 22)          — npm ci, prod audit, vitest, engine tests, Vite build
        ├── job: Backend (Python 3.13)        — pip install from requirements-dev.txt, pytest, startup/health check
        └── job: Security & Repository Hygiene — .env/.db/venv tracking blocks, credential-pattern scan, whitespace check
```

The three jobs are independent. A failure in one job still produces a failed
check for that job alone, so the cause is visible on the pull request without
being masked by a combined status. No job performs deployment, database access,
or secret handling beyond read-only repository access.

Future Continuous Delivery will live in a separate workflow file (for example
`.github/workflows/deploy.yml`) that references a protected GitHub environment
and is triggered only by tags or manual dispatch on `main`. It does not exist
yet; see section 9.

## 2. Workflow Trigger Conditions

- `push` to `main`.
- `pull_request` targeting `main`.

Concurrency control cancels obsolete runs for the same pull request ref. Runs
on `main` are never cancelled, so the tip of `main` always retains a complete
validation record. The workflow token has `permissions: contents: read` only.

## 3. Job Descriptions

### Frontend (Node 22)

Runs from the repository root, where the Vite project lives.

1. `actions/checkout@v4`
2. `actions/setup-node@v4` with Node 22 (LTS; satisfies Vite 8's Node
   requirement of 20.19+ or 22.12+) and npm dependency caching from the
   committed `package-lock.json`.
3. `npm ci` — lockfile-only install. `npm install` is never used in CI, so
   dependency versions cannot drift on the build machine.
4. `npm audit --audit-level=moderate` — gates the complete dependency
   graph, runtime and development chains alike.
5. `npm test` — the full vitest suite.
6. `npm run test:engine` — deterministic JavaScript circuit engine tests via
   `node --test test/circuits.test.mjs`.
7. `npm run build` — Vite production build; failure blocks the job.

Job timeout: 20 minutes.

### Backend (Python 3.13)

1. `actions/checkout@v4`
2. `actions/setup-python@v5` with Python 3.13 (matching the local development
   interpreter) and pip caching keyed on `backend/requirements-dev.txt`.
3. `pip install -r backend/requirements-dev.txt` — installs
   `backend/requirements.txt` (FastAPI, Pydantic, Uvicorn, HTTPX, Gradio
   client, PyMongo) plus pytest.
4. `python -m pytest backend/tests -v` — verbose output preserved; any test
   failure fails the job.
5. Startup verification: imports `app.main:app` with `backend` on
   `sys.path`, boots it with FastAPI's `TestClient`, and asserts
   `GET /api/health` returns HTTP 200 with `"status": "ok"`.

Job timeout: 15 minutes.

### Security & Repository Hygiene

Uses a full-history checkout so whitespace checks can diff against the pull
request base. Checks, each failing the job on detection:

- Committed `.env` files (`.env.example` is explicitly allowed).
- Committed database files (`*.db`, `*.sqlite`, `*.sqlite3`,
  `.lumen_*.db`).
- Tracked `node_modules/`, `.venv/`, or `backend/.venv/` content.
- Credential-pattern scan over tracked text files (private-key headers,
   AWS access-key IDs, GitHub tokens, Google API keys, OpenAI-style keys,
   Slack tokens). Only file names are printed; matched content is never
   echoed to logs.
- `git diff --check <merge-base> HEAD` for whitespace errors and patch
   marker problems.

Job timeout: 10 minutes.

## 4. Test Commands

| Layer | Command |
| --- | --- |
| Frontend unit/component tests | `npm test` |
| Circuit engine tests | `npm run test:engine` |
| Frontend production build | `npm run build` |
| Backend tests | `python -m pytest backend/tests -v` |
| Backend startup smoke check | `TestClient(app).get('/api/health')` |
| Production dependency audit | `npm audit --audit-level=moderate` |

## 5. Security Checks and Audit Scope

CI gates the complete dependency graph with
`npm audit --audit-level=moderate`, which currently reports zero
vulnerabilities.

History: earlier revisions of this pipeline scoped the audit to production
dependencies (`--omit=dev`) because the unrestricted audit reported 8
advisories inside development-only chains — `tinypool` (GHSA-5gmw-xhrv-c9v3,
GHSA-85c8-ppgw-ccpr), `parse5` via `jsdom` 25 (GHSA-wp8c-jm64-5g84), and
moderate `vitest`/`vite-node`/nested `vite`/`esbuild` findings
(GHSA-82fw-gwwq-j7x9, GHSA-qxg6-89mg-rqv8, GHSA-67mh-4wv8-2f99). The
`vitest` 2.1.9 → 5.1.2 and `jsdom` 25 → 31.3.0 upgrades merged on main
resolved every one of them, so the full audit — runtime and development
chains — is now the required gate. No advisory suppression, pinned
ignore list, or `npm audit fix --force` is used.

## 6. MongoDB Integration-Testing Strategy

The backend test suite verifies MongoDB-backed behavior at unit level:

- `backend/tests/test_mongo_and_google_auth.py` exercises index creation
  (`ensure_indexes`), user-session handling, learning-record persistence, and
  cross-user isolation against in-memory fake collections that mimic the
  PyMongo API surface (`find_one`, `insert_one`, `update_one`, cursors).
- `db_manager.get_db` is monkeypatched, so no network client is constructed.
- Google Sign-In verification is tested with a locally generated RSA keypair
  and a monkeypatched JWKS fetch; no external Google service is contacted.
- Failure-path coverage asserts HTTP 503 when the database is unavailable.

CI deliberately runs these tests with no `MONGODB_URI` in the environment. The
application boots in its documented "database unconfigured" mode, and
`app.core.database.DatabaseUnavailableError` drives 503 responses, so CI can
never read, modify, or delete production student records. Production Atlas
credentials are never stored in GitHub Actions.

Limitation: no automated test currently executes against a real MongoDB
server, so wire-level behaviors (replica-set topology errors, retryable
writes, actual index creation against Atlas) are not covered by CI. When that
coverage is wanted, the recommended path is a dedicated
`mongodb-integration` job using an isolated, ephemeral service container with
a disposable database name, plus new tests marked for that environment.
Adding a service container today without such tests would provide no coverage
while increasing runtime, so it is documented rather than implemented.

## 7. Required Branch Protection Settings for `main`

Configure in GitHub under Settings → Branches → Branch protection rules for
`main`:

- Require a pull request before merging.
  - Require approvals: at least 1.
  - Dismiss stale pull request approvals when new commits are pushed.
- Require status checks to pass before merging.
  - Require branches to be up to date before merging.
  - Required checks (select the check names exactly as GitHub lists them for
    the `LUMEN CI` workflow):
    - `Frontend (Node 22)`
    - `Backend (Python 3.13)`
    - `Security & Repository Hygiene`
- Require conversation resolution before merging.
- Block force pushes to `main`.
- Restrict deletions of `main`.

These settings are recommendations; they have not been applied or verified
through GitHub by this change, and enabling them is a repository-owner action.

## 8. GitHub Actions Secrets and Variables (Future)

No secrets are required by the CI workflow. For future delivery/deployment
workflows, configure the following names only (values stay in GitHub
Environments/secret store, never in code):

Frontend (Vercel):

- `VERCEL_TOKEN`
- `VERCEL_ORG_ID`
- `VERCEL_PROJECT_ID`

Backend (host TBD):

- `LUMEN_AI_API_KEY` (or `GEMINI_API_KEY`)
- `MONGODB_URI`
- `LUMEN_AUTH_SECRET`
- `GOOGLE_CLIENT_ID`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_JWT_SECRET`
- `LUMEN_SENTRY_DSN` and `VITE_SENTRY_DSN`
- `TTS_HF_TOKEN` (only if external expressive TTS is enabled)
- Host-specific deploy credentials (for example `RENDER_DEPLOY_HOOK`)

Also configure repository variables `LUMEN_ENV=production`,
`VITE_APP_ENV=production`, and `LUMEN_COOKIE_SECURE=true` for production.

## 9. Future Deployment Architecture

Operational details — the exact production environment variable guide, Google
OAuth setup steps, health endpoint semantics, backup and restore commands,
and free-tier constraints — live in
[`docs/DEPLOYMENT.md`](DEPLOYMENT.md). This section records the delivery
architecture and gating decisions that complement that guide.

Frontend — Vercel:

- Static SPA build (`vercel.json` already declares the Vite framework,
  `npm run build`, `dist` output, and SPA rewrites).
- Set `VITE_API_BASE_URL` to the backend's public origin at build time.
- The backend's `LUMEN_CORS_ORIGINS` must include the exact Vercel origin
  (comma-separated, no wildcard; wildcard origins are rejected by
  `get_cors_origins()`).

Backend — hosting options (no default chosen yet):

The FastAPI service is not suitable for Vercel-style per-request serverless
functions because it relies on a long-lived process: a lifespan-managed
`AsyncMongoClient` connection pool, persistent SQLite files for rate limiting,
feedback, learning records, AI explanation cache, and suggestions
(`.lumen_*.db` paths), cookie-based sessions, and external TTS calls with
timeouts up to 90 seconds. Viable hosts:

1. Render (preferred starting point; `render.yaml` already describes the
   service, build command, `uvicorn` start command, and `/api/health` health
   check path).
2. Fly.io or Railway with a persistent volume mounted at the SQLite paths.
3. A small self-managed VM/container with systemd and reverse proxy.

If MongoDB becomes the system of record, the SQLite paths remain as fallback
stores and do not block hosting.

Deployment gating requirements:

- Deploy only from `main` after the three CI checks pass, triggered by a
  version tag (`v*`) or a manual `workflow_dispatch` approved through a
  protected `production` GitHub environment with required reviewers.
- Feature branches and ordinary pull requests must never reach any deploy
  step; the deploy workflow must filter triggers accordingly.
- No deploy step exists in the repository today.

## 10. Health Checks, Verification, Rollback, and Migrations

Health checks:

- Backend liveness/readiness: `GET /api/health` must return HTTP 200 with
  `"status": "ok"`; `database` reports `unconfigured` or `connected`.
- API surface listing: `GET /docs` (Swagger UI) and `GET /openapi.json`.
- Frontend: an HTTP 200 response for `/` and a successful load of the hashed
  asset referenced by `dist/index.html`.

Post-deployment verification procedure:

1. Confirm `GET <backend-origin>/api/health` returns 200/`ok`.
2. Confirm `GET <frontend-origin>/` returns 200 and serves the current build
   hash.
3. Exercise one deterministic simulation endpoint, for example
   `POST /api/circuits/full-adder/simulate`, and compare the output bits to
   the values asserted by `test/circuits.test.mjs`.
4. Check Sentry (if configured) for a spike in backend exceptions.

Rollback:

- Frontend (Vercel): redeploy the previous immutable build from the Vercel
  dashboard (instant rollback); no database state is involved.
- Backend (Render/Fly/Railway): redeploy the previous commit or known-good
  service version; health checks gate traffic during the redeploy.
- Because both tiers deploy independently, a backend rollback never forces a
  frontend rollback unless the frontend build embeds a backend URL that only
  the new backend supports.

Database migration safety:

- There is no migration framework in the repository. MongoDB indexes are
  created idempotently at startup by `ensure_indexes()` in
  `app/core/database.py`; rolling out index changes therefore requires no
  destructive migration.
- Before any manual Atlas change: take an Atlas snapshot/backup, apply
  changes during a low-traffic window, and keep the previous snapshot until
  verification passes.
- SQLite stores are disposable caches/queues by design; never treat them as
  the system of record, and never migrate them between hosts by copying files
  while the service is running.

Failure handling:

- A failing CI job blocks merge through branch protection; the pull request
  author fixes the branch and pushes again.
- A failed deploy attempt must not alter DNS, Atlas network access, or Google
  OAuth configuration; those are manual, owner-controlled changes only.

## 11. Known Limitations

- No real-MongoDB integration job exists yet; see section 6.
- Branch protection on `main` is documented but not applied.
- No GitHub Actions run has been observed for the updated workflow yet;
  local verification only.
