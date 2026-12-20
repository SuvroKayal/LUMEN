// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from 'vitest';
import lesson from '../lessons/data/full-adder-complete.v1.json';
import { lessonAudioCacheKey, validateLesson } from '../lessons/validateLesson';
import { fullAdderGates } from '../circuitEngine';

const INTERNAL_TOKENS = [
  'fa-xor1',
  'fa-xor2',
  'fa-and1',
  'fa-and2',
  'fa-or1',
  'wire-',
  'svg',
  'operationMap',
];

describe('Sprint D3 — Verified Full-Adder Teaching Lesson', () => {
  it('passes schema validation, stays pending-review, and avoids internal IDs in student-facing text', () => {
    const res = validateLesson(lesson);
    expect(res.valid).toBe(true);
    expect(lesson.reviewStatus).toBe('pending-review');
    expect(lesson.beats.length).toBeGreaterThanOrEqual(8);

    for (const beat of lesson.beats) {
      const texts = [
        beat.say,
        beat.checkQuestion?.prompt || '',
        beat.checkQuestion?.hint || '',
        beat.checkQuestion?.correctionMessage || '',
      ];
      for (const text of texts) {
        for (const tok of INTERNAL_TOKENS) {
          expect(text.toLowerCase()).not.toContain(tok.toLowerCase());
        }
        expect(text).not.toContain('_');
      }
      expect(lessonAudioCacheKey(lesson, beat.id)).toBe(
        `full-adder-complete@1.0.0:${beat.id}`
      );
    }
  });

  it('matches deterministic Full Adder outputs for both teaching cases and includes accurate correction', () => {
    // Case 1: A=1, B=1, Cin=0 -> Sum=0, Cout=1 (binary 10, decimal 2)
    const case1 = fullAdderGates(1, 1, 0);
    expect(case1.sum).toBe(0);
    expect(case1.cout).toBe(1);
    expect(case1.xor1).toBe(0);
    expect(case1.and1).toBe(1);
    expect(case1.and2).toBe(0);

    const summaryBeat = lesson.beats.find((b) => b.id === 'verified-first-result');
    expect(summaryBeat.say).toContain('binary 10');
    expect(summaryBeat.say).toContain('decimal 2');
    expect(summaryBeat.say).toContain('Sum is 0');
    expect(summaryBeat.say).toContain('Carry-out is 1');

    // Case 2: A=1, B=1, Cin=1 -> Sum=1, Cout=1 (binary 11, decimal 3)
    const case2 = fullAdderGates(1, 1, 1);
    expect(case2.sum).toBe(1);
    expect(case2.cout).toBe(1);

    const predictBeat = lesson.beats.find((b) => b.id === 'predict-with-carry-in');
    expect(predictBeat.checkQuestion.correctionMessage).toContain('binary 11');
    expect(predictBeat.checkQuestion.correctionMessage).toContain('Sum is 1');
    expect(predictBeat.checkQuestion.correctionMessage).toContain('Carry-out is 1');
  });
});
