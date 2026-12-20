# Security Policy

## Reporting a Vulnerability

Please **do not** open public GitHub issues for suspected security vulnerabilities, exposed credentials, or authorization bypasses.

Instead, report vulnerabilities privately via GitHub **Security Advisories** (Repository → **Security** → **Report a vulnerability**) or directly to the repository maintainers. Include:
- Affected component or endpoint
- Steps to reproduce
- Expected vs. actual impact

## Secret Handling & Key Rotation Notice

- **Never commit** `.env`, `backend/.env`, API keys, Google OAuth secrets, `LUMEN_AUTH_SECRET`, MongoDB credentials, or SQLite `.db` files.
- **Compromised Key Advisory:** Any Gemini API key that was previously shared in prompts, chat logs, or outside a local ignored `.env` file must be treated as **compromised** until rotated by its owner in Google AI Studio.
- Only `.env.example` (sanitized placeholders) may be tracked in Git.
- Rotate any accidentally exposed secret immediately before reusing it.

## Security Architecture Summary

- Backend Gemini requests transmit the key via the `x-goog-api-key` HTTP header (never in URL query parameters or frontend code).
- Google Sign-In uses RS256 JWKS token verification with `HttpOnly, SameSite=Lax` session cookies.
- Tutor actions are restricted to an explicit 8-action allowlist validated on both backend and frontend.
- Student learning records and circuit submissions enforce verified `student_id` ownership; submitted circuit snapshots are immutable (`PATCH` returns `409 Conflict`).
- AI endpoints are rate-limited (`429` + `Retry-After`) and use explicit `LUMEN_CORS_ORIGINS` (never `*`).

## Supported Versions

Security fixes target the latest state on the `main` branch.
