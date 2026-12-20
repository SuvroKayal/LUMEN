# Changelog

All notable changes to LUMEN are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased] — Public Release Preparation

### Added
- **Repository Governance Drafts:** Added Apache-2.0 `LICENSE` draft (pending copyright holder confirmation), `NOTICE`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `.editorconfig`, `.gitattributes`, Dependabot config, and GitHub issue/PR templates.
- **Sprint C — Circuit Builder Polish & Student Submission:** Taller 660px builder canvas, compact sidebars, collapsible **More Parts**, **Developer View** toggle hiding raw JSON trace, background canvas pan, and immutable versioned `Submit for Review` API (`POST /api/submissions`, `GET /api/submissions`, `PATCH` returning `409`).
- **Sprint B — Unified Intelligent Tutor:** `POST /api/tutor/turn` returning `displayText`, `spokenScript`, controlled `actions`, `followUp`, `verifiedFacts`, and `teachingContext` (`masteryClaimed: false`), strict 8-action registry, and persistent `TutorDock` with always-visible captions, Pause/Resume/Stop/Take over, and `4500ms` Qwen3-TTS timeout fallback to browser `SpeechSynthesis`.
- **Sprint A — Natural Teaching & UI Refinement:** Structured `spokenScript` beats for all 6 study circuits, voice speed (`0.9x` / `1x` / `1.25x`) and English voice selection, live captions, consolidated `Teach me` launcher, and sidebar icon alignment fix.

### Changed
- Updated `README.md`, `docs/FINAL_ACCEPTANCE_REPORT.md`, and `docs/DEPLOYMENT.md` to match the actual implementation and accurately distinguish live, mocked, blocked, and untested checks.

## [0.1.0] — Initial Platform Phases

### Added
- **Phase 1–5 Foundations:** Six deterministic study circuits (Python + JS parity), MongoDB async repository, Google RS256 OAuth foundation, free-form Circuit Builder (`simulate_circuit_graph`), Gemini adaptive teaching with deterministic fallback, optional Hugging Face Qwen3-TTS integration, and student profile/history views.
