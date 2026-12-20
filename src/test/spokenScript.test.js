import { describe, expect, it } from 'vitest';
import { circuits } from '../data';
import { defaultInputs, engineMap } from '../circuitEngine';
import { createLessonPlan } from '../utils/instructorOrchestrator';

function buildOperationMapForTest(circuitId, sim) {
  const inp = sim.inputs || {};
  const out = sim.outputs || {};

  if (circuitId === 'mux-4to1') {
    return [
      {
        operationId: 'mux-4to1-core',
        stage: 'core',
        gateType: 'MUX',
        inputs: { ...inp },
        output: { y: out.y },
        expression: `MUX(${inp.s1}${inp.s0}) -> D${sim.selected} = ${out.y}`,
      },
    ];
  }

  if (circuitId === 'full-adder') {
    const g = sim.gates || {};
    return [
      { operationId: 'fa-xor1', stage: 'core', gateType: 'XOR', inputs: { a: inp.a, b: inp.b }, output: { out: g.xor1 }, expression: `${inp.a} XOR ${inp.b} = ${g.xor1}` },
      { operationId: 'fa-xor2', stage: 'core', gateType: 'XOR', inputs: { a: g.xor1, b: inp.cin }, output: { sum: out.sum }, expression: `${g.xor1} XOR ${inp.cin} = ${out.sum}` },
      { operationId: 'fa-and1', stage: 'core', gateType: 'AND', inputs: { a: inp.a, b: inp.b }, output: { out: g.and1 }, expression: `${inp.a} AND ${inp.b} = ${g.and1}` },
      { operationId: 'fa-and2', stage: 'core', gateType: 'AND', inputs: { a: g.xor1, b: inp.cin }, output: { out: g.and2 }, expression: `${g.xor1} AND ${inp.cin} = ${g.and2}` },
      { operationId: 'fa-or1', stage: 'core', gateType: 'OR', inputs: { a: g.and1, b: g.and2 }, output: { cout: out.cout }, expression: `${g.and1} OR ${g.and2} = ${out.cout}` },
    ];
  }

  if (circuitId === 'adder-4bit') {
    return (sim.stages || []).flatMap((st, idx) => [
      { operationId: `add4-s${idx}-sum`, stage: `stage-${idx}`, gateType: 'FA', inputs: { a: st.a, b: st.b, carryIn: st.cin }, output: { sum: st.sum }, expression: `${st.a} + ${st.b} + ${st.cin} -> sum ${st.sum}` },
      { operationId: `add4-s${idx}-cout`, stage: `stage-${idx}`, gateType: 'FA', inputs: { a: st.a, b: st.b, carryIn: st.cin }, output: { carryOut: st.cout }, expression: `${st.a} + ${st.b} + ${st.cin} -> cout ${st.cout}` },
    ]);
  }

  if (circuitId === 'full-subtractor') {
    const g = sim.gates || {};
    return [
      { operationId: 'fs-xor1', stage: 'core', gateType: 'XOR', inputs: { a: inp.a, b: inp.b }, output: { out: g.xor1 }, expression: `${inp.a} XOR ${inp.b} = ${g.xor1}` },
      { operationId: 'fs-xor2', stage: 'core', gateType: 'XOR', inputs: { a: g.xor1, b: inp.bin }, output: { difference: out.difference }, expression: `${g.xor1} XOR ${inp.bin} = ${out.difference}` },
      { operationId: 'fs-not1', stage: 'core', gateType: 'NOT', inputs: { a: inp.a }, output: { out: g.notA }, expression: `NOT ${inp.a} = ${g.notA}` },
      { operationId: 'fs-and1', stage: 'core', gateType: 'AND', inputs: { a: g.notA, b: inp.b }, output: { out: g.and1 }, expression: `${g.notA} AND ${inp.b} = ${g.and1}` },
      { operationId: 'fs-not2', stage: 'core', gateType: 'NOT', inputs: { a: g.xor1 }, output: { out: g.notXor1 }, expression: `NOT ${g.xor1} = ${g.notXor1}` },
      { operationId: 'fs-and2', stage: 'core', gateType: 'AND', inputs: { a: g.notXor1, b: inp.bin }, output: { out: g.and2 }, expression: `${g.notXor1} AND ${inp.bin} = ${g.and2}` },
      { operationId: 'fs-or1', stage: 'core', gateType: 'OR', inputs: { a: g.and1, b: g.and2 }, output: { bout: out.bout }, expression: `${g.and1} OR ${g.and2} = ${out.bout}` },
    ];
  }

  if (circuitId === 'subtractor-4bit') {
    return (sim.stages || []).flatMap((st, idx) => [
      { operationId: `sub4-s${idx}-diff`, stage: `stage-${idx}`, gateType: 'FS', inputs: { a: st.a, b: st.b, borrowIn: st.bin }, output: { difference: st.difference }, expression: `${st.a} - ${st.b} - ${st.bin} -> diff ${st.difference}` },
      { operationId: `sub4-s${idx}-bout`, stage: `stage-${idx}`, gateType: 'FS', inputs: { a: st.a, b: st.b, borrowIn: st.bin }, output: { borrowOut: st.bout }, expression: `${st.a} - ${st.b} - ${st.bin} -> bout ${st.bout}` },
    ]);
  }

  if (circuitId === 'arithmetic-unit') {
    const ops = [
      { operationId: 'alu-mux-b', stage: 'core', gateType: 'MUX', inputs: { operation: inp.operation, b: inp.b }, output: { yBus: sim.operandMux?.yBus }, expression: `Y = ${sim.operandMux?.yBus}` },
      { operationId: 'alu-mux-cin', stage: 'core', gateType: 'MUX', inputs: { operation: inp.operation }, output: { cin: sim.operandMux?.cin }, expression: `Cin = ${sim.operandMux?.cin}` },
    ];
    for (const [idx, st] of (sim.stages || []).entries()) {
      ops.push({ operationId: `alu-s${idx}-sum`, stage: `stage-${idx}`, gateType: 'FA', inputs: { a: st.a, y: st.y ?? st.b, carryIn: st.cin }, output: { sum: st.sum }, expression: `${st.a} + ${st.y ?? st.b} + ${st.cin} -> sum ${st.sum}` });
    }
    return ops;
  }

  return [];
}

describe('Sprint A — Spoken-Script Architecture & Validation (All 6 Study Circuits)', () => {
  it('generates natural, fact-grounded spokenScript beats without raw IDs, JSON, underscores, or assignment syntax', () => {
    const rawGateIds = ['fa-xor1', 'fa-xor2', 'fa-and1', 'fa-and2', 'fa-or1', 'alu-mux-b', 'alu-mux-cin', 'mux-4to1-core'];

    for (const circuit of circuits) {
      const baseSim = engineMap[circuit.id](defaultInputs[circuit.id]);
      const sim = { ...baseSim, operationMap: buildOperationMapForTest(circuit.id, baseSim) };
      const plan = createLessonPlan(circuit, sim);
      expect(plan).not.toBeNull();
      expect(plan.beats.length).toBeGreaterThanOrEqual(3);

      for (const beat of plan.beats) {
        expect(beat.beatType).toMatch(/^(introduction|operation|prediction|result|summary)$/);
        expect(typeof beat.displayText).toBe('string');
        expect(typeof beat.spokenScript).toBe('string');
        expect(beat.spokenScript.trim().length).toBeGreaterThan(10);
        expect(beat.facts).toBeTypeOf('object');

        // No raw JSON/object dumps, underscores, or assignment-style notation (x=1)
        expect(beat.spokenScript).not.toMatch(/[{}]/);
        expect(beat.spokenScript).not.toContain('_');
        expect(beat.spokenScript).not.toMatch(/\b[a-zA-Z0-9]+\s*=\s*[0-9]+/);
        for (const rawId of rawGateIds) {
          expect(beat.spokenScript).not.toContain(rawId);
        }

        // Reasonable sentence length for natural speech
        const sentences = beat.spokenScript.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
        for (const sentence of sentences) {
          const wordCount = sentence.split(/\s+/).length;
          expect(wordCount).toBeLessThanOrEqual(28);
        }

        // Every allowed token must include an explicit reason
        for (const entry of beat.allowedTokens || []) {
          expect(entry.token).toBeTruthy();
          expect(entry.reason).toBeTruthy();
        }
      }

      // Verify numerical facts in summaryBeat match deterministic simulation outputs
      const summary = plan.summaryBeat;
      for (const val of Object.values(summary.facts)) {
        if (typeof val === 'number') {
          expect(summary.spokenScript).toContain(String(val));
        }
      }
    }
  });
});
