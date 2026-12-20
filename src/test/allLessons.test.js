// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from 'vitest';
import muxLesson from '../lessons/data/mux-4to1-complete.v1.json';
import fullAdderLesson from '../lessons/data/full-adder-complete.v1.json';
import adder4Lesson from '../lessons/data/adder-4bit-complete.v1.json';
import fullSubLesson from '../lessons/data/full-subtractor-complete.v1.json';
import sub4Lesson from '../lessons/data/subtractor-4bit-complete.v1.json';
import aluLesson from '../lessons/data/arithmetic-unit-complete.v1.json';
import { lessonAudioCacheKey, validateLesson } from '../lessons/validateLesson';

const ALL_LESSONS = [
  muxLesson,
  fullAdderLesson,
  adder4Lesson,
  fullSubLesson,
  sub4Lesson,
  aluLesson,
];

const INTERNAL_TOKENS = [
  'fa-xor1',
  'fa-xor2',
  'fa-and1',
  'fa-and2',
  'fa-or1',
  'fs-xor1',
  'alu-mux-b',
  'alu-mux-cin',
  'wire-',
  'svg',
  'operationMap',
];

describe('Sprint D4 — Complete Initial Study Lesson Catalogue (6 Circuits)', () => {
  it('validates all six lessons with pending-review status, clean text, correction messages, and versioned keys', () => {
    const circuitIds = new Set();

    for (const lesson of ALL_LESSONS) {
      const res = validateLesson(lesson);
      expect(res.valid, `${lesson.lessonId}: ${res.errors?.join('; ')}`).toBe(true);
      expect(lesson.reviewStatus).toBe('pending-review');
      circuitIds.add(lesson.circuitId);

      let hasCheck = false;
      for (const beat of lesson.beats) {
        if (beat.checkQuestion) {
          hasCheck = true;
          expect(beat.checkQuestion.correctionMessage?.length).toBeGreaterThan(10);
        }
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
          `${lesson.lessonId}@${lesson.version}:${beat.id}`
        );
      }
      expect(hasCheck).toBe(true);
    }

    expect(circuitIds).toEqual(
      new Set([
        'mux-4to1',
        'full-adder',
        'adder-4bit',
        'full-subtractor',
        'subtractor-4bit',
        'arithmetic-unit',
      ])
    );
  });
});
