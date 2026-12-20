# LUMEN — Privacy & Student Submissions Policy

*Last updated: 2026-12-20 — Reflects actual implemented behavior only.*

## 1. Learning History & Progress
- **Local guest use:** Without signing in, progress and locally saved builder circuits are stored in your browser's `localStorage`.
- **Authenticated accounts (when MongoDB & Google Sign-In are configured):** LUMEN stores learning sessions, attempts, mistakes, recurring misconceptions, recommendations, and saved circuits in MongoDB scoped to your verified user identifier.
- **No fabricated mastery:** The tutor does not claim mastery without recorded evidence (`masteryClaimed: false`).

## 2. Microphone, Audio Processing & Transcripts
- **Opt-in only:** Voice output is disabled by default until you turn it on. Microphone speech-to-text starts only when you click the microphone control.
- **No raw audio recording:** LUMEN does not record or store raw student audio. Browser speech recognition converts speech to text locally/via your browser engine so you can review or edit the transcript before submitting it.
- **Optional external TTS:** If the operator enables `TTS_ENABLED=true`, tutor response **text** (not student audio) is sent to the configured Hugging Face `Qwen/Qwen3-TTS` Space to synthesize playback audio.

## 3. Student-Created Circuits & Submissions
- Valid circuits submitted via **Submit for Review** are stored as **immutable versioned snapshots** in SQLite (`circuit_submissions`, or the path set by `LUMEN_SUBMISSIONS_DB_PATH`).
- Submitted snapshots include title, optional explanation, nodes, wires, inputs, sequential state, deterministic validation output, timestamp, and status (`Submitted`).
- Revisions create a new version rather than overwriting prior snapshots (`PATCH` returns `409 Conflict`).
- No automatic approval is performed; reviewer actions require a future authorized reviewer interface.

## 4. Data Access & Deletion (Current Limitations)
- Authenticated API endpoints (`GET /api/submissions`, `GET /api/submissions/{id}`, learning history routes) strictly enforce ownership by verified `student_id`.
- **Current limitation:** Self-service automated deletion and full GDPR/export workflows are **not yet implemented** in the UI for backend-stored submissions or MongoDB learning records. Requests for removal must be handled by the repository/deployment operator.
- Local browser `localStorage` data can be cleared at any time in your browser settings.

## 5. Copyright & Third-Party Content
- Do not submit copyrighted material, proprietary schematics, or third-party work unless you have permission to share it.
- Submitting a circuit for review does not transfer copyright to the project owner.

## 6. Acceptable Use, Reporting & Moderation
- Do not include abusive, harassing, unlawful, or inappropriate content in circuit titles, explanations, feedback, or tutor messages.
- **Current limitation:** Automated content moderation and an instructor moderation dashboard are **not yet implemented**. Report issues privately using the process in [SECURITY.md](../SECURITY.md) or [CODE_OF_CONDUCT.md](../CODE_OF_CONDUCT.md).
