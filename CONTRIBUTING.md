# Contributing to LUMEN

Thank you for your interest in contributing to LUMEN.

## Guiding Principles

1. **Deterministic engines are authoritative.** AI features explain verified outputs from the Python/JavaScript simulation engines; they must never calculate, fabricate, or override circuit results.
2. **Keep frontend and backend contracts synchronized.** Any change to circuit engines, API schemas, or controlled tutor actions must keep both sides aligned and covered by tests.
3. **Never commit secrets or local databases.** Keep real API keys, OAuth secrets, MongoDB URIs, and SQLite `.db` files strictly out of Git.
4. **No unverified components or auto-approval.** Do not add builder components without verified deterministic simulation semantics.

## Local Setup (Windows PowerShell)

1. Install **Python 3.12**, **Node.js 22** (18+), and **Git**.
2. Backend virtual environment:
   ```powershell
   python -m venv backend\.venv
   backend\.venv\Scripts\python.exe -m pip install -r backend\requirements-dev.txt
   ```
3. Frontend dependencies:
   ```powershell
   npm install
   ```
4. Copy `.env.example` to `backend\.env` and configure only the optional integrations you need.

## Branching & Pull Requests

- Create a focused branch off `main` (e.g., `feat/my-feature` or `fix/my-bug`).
- Use [Conventional Commits](https://www.conventionalcommits.org/) (`feat(scope): ...`, `fix(scope): ...`, `docs(scope): ...`, `test(scope): ...`).
- Keep changes minimal and scoped; do not include unrelated formatting or generated build files.
- Before opening a pull request, run all checks:
  ```powershell
  backend\.venv\Scripts\python.exe -m pytest backend\tests -v
  npm test
  npm run test:engine
  npm run build
  git diff --check
  ```

## Licensing of Contributions

Accepted contributions to LUMEN are submitted under the **Apache License 2.0** ([LICENSE](LICENSE)), subject to **Section 5 (Submission of Contributions)** of that license and any separate written agreement executed with the maintainer.

Contributors retain copyright in their own contributions; submitting a pull request does not constitute an assignment of copyright to Suvro Kayal. Please ensure you have the right to license any code or assets you submit under Apache License 2.0.
