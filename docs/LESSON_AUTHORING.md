# LUMEN — Versioned Lesson Data Authoring & Migration Guide

## 1. Purpose

Lesson content is stored as versioned JSON files under `src/lessons/data/` so educators and reviewers can edit, diff, validate, and version lessons independently of React components and large `switch` statements.

The representative fixture is:
- `src/lessons/data/full-adder-basics.v1.json`

## 2. Core Rules

1. **Deterministic engine is authoritative:** Lesson files must **never** include hardcoded calculated outputs (`outputs`, `expectedOutputs`, `computedOutputs`, `verifiedOutputs`). Use `factRefs` (e.g., `["outputs.sum", "outputs.cout"]`) to reference values computed live by the simulator.
2. **Controlled action registry only:** Every entry in `beat.do` is validated against the existing 8-action registry (`validateTutorAction` / `validate_tutor_action`).
3. **Versioned audio/cache invalidation:** Audio/TTS caches key entries with `${lessonId}@${version}:${beat.id}`. Whenever a beat's `say` script changes meaningfully, bump the lesson `version` (semver, e.g. `1.0.0` → `1.1.0`) so stale audio is invalidated automatically.

## 3. Schema Fields

### Top-level fields
- `lessonId` (string, required): Lowercase kebab-case identifier (e.g., `"full-adder-basics"`).
- `version` (string, required): Semantic version (`MAJOR.MINOR.PATCH`).
- `title` (string, required): Student-facing lesson title.
- `circuitId` (string, required): One of the 6 supported study circuit IDs (`mux-4to1`, `full-adder`, `adder-4bit`, `full-subtractor`, `subtractor-4bit`, `arithmetic-unit`).
- `description` (string, required): Short summary of what the lesson teaches.
- `initialInputs` (object, required): Initial switch values for the circuit.
- `beats` (array, required): Ordered non-empty list of lesson beats.

### Beat fields
- `id` (string, required): Unique kebab-case identifier within the lesson.
- `say` (string, required): Natural, conversational student-facing explanation (also used for captions and voice).
- `do` (array, optional): Validated controlled tutor actions to suggest/run (`setInputs`, `run`, `highlightStep`, `openTab`, `goToCircuit`, `askPrediction`).
- `pause` (object, optional): `{ "mode": "after-speech" | "wait-for-student" | "none", "ms": 0..30000 }`.
- `checkQuestion` (object, optional): `{ "prompt": "...", "hint": "...", "targetField": "cout" }`.
- `factRefs` (array, optional): References to live simulator inputs/outputs used by the beat.

## 4. Validation

Zero extra dependencies are required:
- **Frontend / JS:** `validateLesson(raw)` in `src/lessons/validateLesson.js`
- **Backend / Python:** `LessonDefinition.model_validate(raw)` in `backend/app/schemas/lessons.py`

## 5. Authoring & Review Checklist

- [ ] No hardcoded calculated outputs (`outputs`, `expectedOutputs`, etc.).
- [ ] `version` bumped when `say` narration changes.
- [ ] All `beat.do` actions pass both JS and Python action registry validation.
- [ ] Natural English in `say` (no raw gate IDs, JSON dumps, or underscores).
- [ ] Validation tests pass (`npm test` and `pytest`).

## 6. Migration Path from `instructorOrchestrator.js`

1. Keep `src/utils/instructorOrchestrator.js` working as the legacy fallback while migrating one circuit at a time.
2. Author `<circuit>-basics.v1.json` in `src/lessons/data/` using `full-adder-basics.v1.json` as the template.
3. Validate each new file via `validateLesson` (Vitest) and `LessonDefinition` (Pytest).
4. Update the lesson loader to prefer validated JSON lessons for migrated circuits before falling back to `createLessonPlan`.
5. Remove each circuit's `switch` branch only after parity and regression tests pass.
