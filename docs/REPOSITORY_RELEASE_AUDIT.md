# LUMEN — Repository Release Audit (Public Open-Source Readiness)

> **Historical Snapshot Note:** This audit reflects repository state on `2026-12-20` (`sprint-a-natural-teaching`, `83ffed0`). The root `LICENSE` file has since been updated to `Copyright 2026 Suvro Kayal` (Apache License 2.0), and no `NOTICE` file is currently present. See [README.md](../README.md) and [requirements.md](../requirements.md) for current verification status.

**Audit Date:** 2026-12-20
**Branch:** `sprint-a-natural-teaching` (HEAD: `83ffed0`)
**Target Visibility:** Public (NOT changed during this audit)
**Target License:** Apache License 2.0 (**DRAFT / BLOCKED** pending copyright holder confirmation)

---

## 1. Summary Table

| # | Item | Status | Notes |
|---|---|---|---|
| 1 | Repository audit (git status, branches, remotes, tracked files) | **PASS** | Inspected `origin` (`SuvroKayal/LUMEN.git`) and `AshranuM` remote; 213 tracked files scanned. |
| 2 | Official Apache-2.0 `LICENSE` text prepared | **BLOCKED** | Complete official Apache-2.0 text written to `LICENSE`, but Appendix copyright holder uses explicit placeholder `[COPYRIGHT HOLDER — CONFIRMATION REQUIRED]`. Do **not** publish as final notice until ownership is confirmed. |
| 3 | `NOTICE` third-party attribution draft | **BLOCKED** | Lists npm and PyPI dependency licenses and flags `public/` brand artwork for ownership verification. |
| 4 | Contributor copyright confirmation | **BLOCKED** | Git history shows 3 contributors: `Suvro Kayal` (25 commits), `AshranuM` (2 commits), `Anubhab Naskar` (1 commit). Written copyright/license agreement under Apache-2.0 has not been confirmed. |
| 5 | `README.md` modernization | **PASS** | Updated with official `public/lumen_rel_icon.png` logo, accurate feature list (Circuit Builder, 6 Study Circuits, Unified AI Tutor, Submit for Review), exact `.env.example` vars, Windows setup, testing, honest limitations, roadmap, and draft license note. |
| 6 | Community & governance docs | **PASS** | Created `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `CHANGELOG.md`, `.editorconfig`, `.gitattributes`. |
| 7 | GitHub CI workflow (`.github/workflows/ci.yml`) | **PASS** | Already present and covers `npm ci`, `npm test`, `npm run test:engine`, `npm run build`, `pip install -r backend/requirements-dev.txt`, `pytest backend/tests -v`, and `/api/health` startup check. |
| 8 | Dependabot & GitHub templates | **PASS** | Added `.github/dependabot.yml` (npm, pip, github-actions), `.github/ISSUE_TEMPLATE/bug_report.md`, `.github/ISSUE_TEMPLATE/feature_request.md`, and `.github/PULL_REQUEST_TEMPLATE.md`. |
| 9 | Git hygiene (`.gitignore` & `.gitattributes`) | **PASS** | Verified only `.env.example` is tracked; no `.env`, `.db`, `.sqlite`, `.venv`, or `node_modules` are tracked. Added `export-ignore` rules in `.gitattributes` for ZIP/archive exports. Local untracked `.lumen_ai_cache.db` remains safely ignored. |
| 10 | Secret scan across tracked files | **PASS** *(tracked files)* / **BLOCKED** *(rotation required)* | Automated regex scan of all 213 tracked files returned 3 matches — all verified as mock test placeholders (`backend/tests/test_ask_why.py:58`, `backend/tests/test_instructor_ai.py:145`, `backend/tests/test_instructor_ai.py:200`). However, the **previously exposed Gemini API key must be treated as compromised** until rotated by its owner. |
| 11 | Backend automated tests (`pytest`) | **PASS** | `86 passed` in 5.80s (`backend\.venv\Scripts\python.exe -m pytest backend\tests -q`). |
| 12 | JS circuit engine tests (`npm run test:engine`) | **PASS** | `6 passed, 0 failed` in 192.40ms. |
| 13 | Production frontend build (`npm run build`) | **PASS** | Built cleanly in 2.43s (`dist/`). |
| 14 | Frontend automated tests (`npx vitest run`) | **NOT TESTED** *(this doc-only step)* | No application code was changed during this repository-setup task; previous Sprint C/Audit run passed **24 files / 60 tests**. |
| 15 | Third-party dependency license audit | **NOT TESTED** *(full transitive)* | Direct dependencies documented in `NOTICE` (MIT, ISC, BSD-3-Clause, Apache-2.0); full transitive license-scanner run was not performed. |
| 16 | Live external services (MongoDB, Google OAuth, Gemini, Qwen3-TTS) | **BLOCKED / NOT TESTED** | `MONGODB_URI`, `GOOGLE_CLIENT_ID`, `LUMEN_AUTH_SECRET`, and `TTS_ENABLED` are `UNSET` locally. Live deployment readiness remains tracked in [FINAL_ACCEPTANCE_REPORT.md](FINAL_ACCEPTANCE_REPORT.md). |
| 17 | Contact email / advisory channel in `CODE_OF_CONDUCT.md` & `SECURITY.md` | **BLOCKED** | Maintainer public contact / GitHub private advisory enablement must be confirmed before making the repository public. |

---

## 2. Required Actions Before Making Repository Public

1. **Rotate Compromised Gemini API Key:** Rotate the previously exposed Gemini API key in Google AI Studio and update local `backend/.env` only.
2. **Confirm Copyright Holder & Contributor Rights:** Obtain explicit written confirmation from all contributors (`Suvro Kayal`, `AshranuM`, `Anubhab Naskar`) for Apache-2.0 licensing and replace `[YYYY] [COPYRIGHT HOLDER — CONFIRMATION REQUIRED]` in `LICENSE` and `NOTICE`.
3. **Verify Brand Artwork Ownership:** Confirm `public/lumen_rel_icon.png`, `public/lumen-logo.png`, `public/lumen-mark.png`, and generated favicons are owned and cleared for redistribution.
4. **Enable GitHub Security Settings:** Enable private vulnerability reporting (Security Advisories), Dependabot alerts, and branch protection on `main`.
5. **Run Full Frontend Test Suite in CI:** Confirm `.github/workflows/ci.yml` passes on GitHub Actions after opening a PR (since no push was performed in this local-only task).
6. **Review `git diff` Before Committing:** No changes were committed, pushed, merged, or published by this task.
