// SPDX-License-Identifier: Apache-2.0
import { ALLOWED_CIRCUIT_IDS, validateTutorAction } from '../utils/tutorActions.js';

const FORBIDDEN_AUTHORITATIVE_KEYS = [
  'outputs',
  'expectedOutputs',
  'computedOutputs',
  'verifiedOutputs',
];

const SEMVER_RE = /^\d+\.\d+\.\d+$/;
const ID_RE = /^[a-z0-9][a-z0-9-]*$/;

export function lessonAudioCacheKey(lesson, beatId) {
  return `${lesson.lessonId}@${lesson.version}:${beatId}`;
}

/**
 * Validate a versioned lesson JSON object independently of React rendering.
 * Enforces deterministic engine authority (no hardcoded outputs) and the
 * controlled tutor action registry.
 */
export function validateLesson(raw) {
  const errors = [];

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, errors: ['Lesson must be a JSON object.'] };
  }

  for (const key of FORBIDDEN_AUTHORITATIVE_KEYS) {
    if (key in raw) {
      errors.push(`Lesson must not contain hardcoded '${key}'; deterministic engine outputs are authoritative.`);
    }
  }

  if (typeof raw.lessonId !== 'string' || !ID_RE.test(raw.lessonId)) {
    errors.push("Field 'lessonId' must be a lowercase kebab-case identifier.");
  }
  if (typeof raw.version !== 'string' || !SEMVER_RE.test(raw.version)) {
    errors.push("Field 'version' must use semver format (e.g., '1.0.0').");
  }
  if (typeof raw.title !== 'string' || raw.title.trim().length < 2) {
    errors.push("Field 'title' must be a non-empty string.");
  }
  if (!ALLOWED_CIRCUIT_IDS.includes(raw.circuitId)) {
    errors.push(`Field 'circuitId' must be one of: ${ALLOWED_CIRCUIT_IDS.join(', ')}.`);
  }
  if (typeof raw.description !== 'string' || raw.description.trim().length < 5) {
    errors.push("Field 'description' must be a non-empty string.");
  }
  if (!raw.initialInputs || typeof raw.initialInputs !== 'object' || Array.isArray(raw.initialInputs)) {
    errors.push("Field 'initialInputs' must be an object.");
  }
  if (!Array.isArray(raw.beats) || raw.beats.length === 0) {
    errors.push("Field 'beats' must be a non-empty array.");
  } else {
    const seenIds = new Set();
    raw.beats.forEach((beat, idx) => {
      const prefix = `beats[${idx}]`;
      if (!beat || typeof beat !== 'object' || Array.isArray(beat)) {
        errors.push(`${prefix} must be an object.`);
        return;
      }
      for (const key of FORBIDDEN_AUTHORITATIVE_KEYS) {
        if (key in beat) {
          errors.push(`${prefix} must not contain hardcoded '${key}'.`);
        }
      }
      if (typeof beat.id !== 'string' || !ID_RE.test(beat.id)) {
        errors.push(`${prefix}.id must be a lowercase kebab-case identifier.`);
      } else if (seenIds.has(beat.id)) {
        errors.push(`${prefix}.id '${beat.id}' is duplicated.`);
      } else {
        seenIds.add(beat.id);
      }
      if (typeof beat.say !== 'string' || beat.say.trim().length < 5) {
        errors.push(`${prefix}.say must be a non-empty student-facing explanation.`);
      }
      if (beat.do !== undefined) {
        if (!Array.isArray(beat.do)) {
          errors.push(`${prefix}.do must be an array of tutor actions.`);
        } else {
          beat.do.forEach((action, aIdx) => {
            const check = validateTutorAction(action, 'study');
            if (!check.valid) {
              errors.push(`${prefix}.do[${aIdx}] invalid action: ${check.reason}`);
            }
          });
        }
      }
      if (beat.pause !== undefined) {
        if (
          !beat.pause ||
          typeof beat.pause !== 'object' ||
          (beat.pause.ms !== undefined && (!Number.isInteger(beat.pause.ms) || beat.pause.ms < 0))
        ) {
          errors.push(`${prefix}.pause.ms must be a non-negative integer.`);
        }
      }
      if (beat.checkQuestion !== undefined) {
        if (
          !beat.checkQuestion ||
          typeof beat.checkQuestion !== 'object' ||
          typeof beat.checkQuestion.prompt !== 'string' ||
          !beat.checkQuestion.prompt.trim()
        ) {
          errors.push(`${prefix}.checkQuestion requires a non-empty prompt.`);
        }
      }
    });
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    lesson: raw,
    audioCacheKeys: raw.beats.map((b) => lessonAudioCacheKey(raw, b.id)),
  };
}
