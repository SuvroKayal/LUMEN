// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from 'vitest';
import fullAdderLesson from '../lessons/data/full-adder-basics.v1.json';
import { lessonAudioCacheKey, validateLesson } from '../lessons/validateLesson';

describe('Sprint D2 — Versioned Lesson Data Architecture (JS)', () => {
  it('validates the representative full-adder-basics.v1.json fixture and generates versioned audio keys', () => {
    const res = validateLesson(fullAdderLesson);
    expect(res.valid).toBe(true);
    expect(res.audioCacheKeys).toEqual([
      'full-adder-basics@1.0.0:intro',
      'full-adder-basics@1.0.0:step-1-highlight',
      'full-adder-basics@1.0.0:verify-table',
    ]);

    const bumped = { ...fullAdderLesson, version: '1.1.0' };
    expect(lessonAudioCacheKey(bumped, 'intro')).not.toBe(
      lessonAudioCacheKey(fullAdderLesson, 'intro')
    );
  });

  it('rejects hardcoded outputs, invalid actions, duplicate beat IDs, and missing required fields', () => {
    const withOutputs = { ...fullAdderLesson, outputs: { sum: 0, cout: 1 } };
    expect(validateLesson(withOutputs).valid).toBe(false);
    expect(validateLesson(withOutputs).errors.join(' ')).toMatch(/outputs/i);

    const badAction = {
      ...fullAdderLesson,
      beats: [
        {
          id: 'bad',
          say: 'Trying an unsafe action.',
          do: [{ type: 'eval', payload: { code: 'alert(1)' }, label: 'Bad' }],
        },
      ],
    };
    expect(validateLesson(badAction).valid).toBe(false);

    const wrongSurfaceAction = {
      ...fullAdderLesson,
      beats: [
        {
          id: 'wrong-surface',
          say: 'Builder-only action on study lesson.',
          do: [{ type: 'addComponent', payload: { componentType: 'AND' }, label: 'Add' }],
        },
      ],
    };
    expect(validateLesson(wrongSurfaceAction).valid).toBe(false);

    const dupBeats = {
      ...fullAdderLesson,
      beats: [
        { id: 'same', say: 'First beat text.' },
        { id: 'same', say: 'Second beat text.' },
      ],
    };
    expect(validateLesson(dupBeats).valid).toBe(false);

    expect(validateLesson({ lessonId: 'incomplete' }).valid).toBe(false);
  });
});
