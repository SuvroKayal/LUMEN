// SPDX-License-Identifier: Apache-2.0
function formatSignals(obj) {
  if (!obj || typeof obj !== 'object') return '—';
  return Object.entries(obj)
    .map(([k, v]) => `${k}=${v}`)
    .join(', ');
}

function getStagePhrase(stage) {
  if (!stage || stage === 'core') return '';
  if (stage.startsWith('stage-')) {
    return `In bit stage ${stage.replace('stage-', '')}, `;
  }
  return '';
}

function buildIntroBeat(circuit, result) {
  const inp = result?.inputs || {};
  let displayText = `Welcome to the ${circuit.name} lesson.`;
  let spokenScript = `Welcome to the ${circuit.name} lesson. Let's trace how the signals move through it together.`;
  let facts = { ...inp };
  let allowedTokens = [];

  switch (circuit.id) {
    case 'mux-4to1':
      displayText = `Welcome to the 4:1 Multiplexer lesson. With selector S1S0 = ${inp.s1}${inp.s0}, we will trace how the multiplexer chooses one of D0..D3 and routes it to Y.`;
      spokenScript = `Welcome to the 4 to 1 multiplexer lesson. Right now, selector bit S1 is ${inp.s1} and selector bit S0 is ${inp.s0}. Let's see how the multiplexer picks the matching data line and sends it to the output.`;
      facts = { s1: inp.s1, s0: inp.s0, selected: result.selected };
      allowedTokens = [{ token: 'S1', reason: 'Standard multiplexer select bit label' }, { token: 'S0', reason: 'Standard multiplexer select bit label' }];
      break;
    case 'full-adder':
      displayText = `Welcome to the Full Adder lesson. Using A=${inp.a}, B=${inp.b}, and Cin=${inp.cin}, we will walk through the 5 logic gates that compute Sum and Carry-out.`;
      spokenScript = `Welcome to the Full Adder lesson. Input A is ${inp.a}, input B is ${inp.b}, and carry-in is ${inp.cin}. We'll follow the five gates step by step to see why Sum and carry-out end up where they do.`;
      facts = { a: inp.a, b: inp.b, cin: inp.cin };
      break;
    case 'adder-4bit':
      displayText = `Welcome to the 4-bit Ripple-Carry Adder lesson. We will trace ${inp.a} (${inp.a.toString(2).padStart(4, '0')}) + ${inp.b} (${inp.b.toString(2).padStart(4, '0')}) + Cin(${inp.cin}) from Stage 0 (LSB) to Stage 3 (MSB).`;
      spokenScript = `Welcome to the 4-bit ripple-carry adder. We're adding ${inp.a} and ${inp.b}, with an incoming carry of ${inp.cin}. We'll start at bit stage 0 and watch how any carry ripples upward to bit stage 3.`;
      facts = { a: inp.a, b: inp.b, cin: inp.cin };
      break;
    case 'full-subtractor':
      displayText = `Welcome to the Full Subtractor lesson. Using A=${inp.a}, B=${inp.b}, and Bin=${inp.bin}, we will trace the 7 gates that compute Difference and Borrow-out.`;
      spokenScript = `Welcome to the Full Subtractor lesson. Input A is ${inp.a}, input B is ${inp.b}, and borrow-in is ${inp.bin}. Let's walk through how the gates subtract B and the incoming borrow from A.`;
      facts = { a: inp.a, b: inp.b, bin: inp.bin };
      break;
    case 'subtractor-4bit':
      displayText = `Welcome to the 4-bit Ripple-Borrow Subtractor lesson. We will trace ${inp.a} (${inp.a.toString(2).padStart(4, '0')}) − ${inp.b} (${inp.b.toString(2).padStart(4, '0')}) from Stage 0 (LSB) to Stage 3 (MSB).`;
      spokenScript = `Welcome to the 4-bit ripple-borrow subtractor. We're subtracting ${inp.b} from ${inp.a}. We'll move from bit stage 0 to bit stage 3 and see whenever a stage needs to borrow from the next bit.`;
      facts = { a: inp.a, b: inp.b };
      break;
    case 'arithmetic-unit':
      displayText = `Welcome to the 4-bit Arithmetic Unit lesson. We will see how selector mode ${result.modeCode} (${inp.operation}) configures the Operand-B MUX, Carry-In MUX, and four Full-Adder stages.`;
      spokenScript = `Welcome to the 4-bit Arithmetic Unit. It's currently set to the ${inp.operation} operation with A at ${inp.a} and B at ${inp.b}. Let's see how the mode switches prepare operand B and carry-in before the adder stages run.`;
      facts = { a: inp.a, b: inp.b, operation: inp.operation, modeCode: result.modeCode };
      break;
    default:
      break;
  }

  return {
    beatType: 'introduction',
    displayText,
    spokenScript,
    facts,
    allowedTokens,
  };
}

function buildSummaryBeat(circuit, result) {
  const o = result?.outputs || {};
  let displayText = 'Lesson complete.';
  let spokenScript = "That completes this lesson. You've traced every stage from the inputs to the final output.";
  let facts = { ...o };

  switch (circuit.id) {
    case 'mux-4to1':
      displayText = `Lesson complete. Output Y = ${o.y} because selector S1S0 routed channel D${result.selected}.`;
      spokenScript = `We're all done. The output is ${o.y} because the selector pointed to data channel ${result.selected}.`;
      facts = { y: o.y, selected: result.selected };
      break;
    case 'full-adder':
      displayText = `Lesson complete. Final outputs: Sum = ${o.sum}, Cout = ${o.cout}.`;
      spokenScript = `That's the Full Adder complete. Sum finishes at ${o.sum}, and carry-out finishes at ${o.cout}.`;
      facts = { sum: o.sum, cout: o.cout };
      break;
    case 'adder-4bit':
      displayText = `Lesson complete. Final 4-bit Sum = ${o.sum.toString(2).padStart(4, '0')} (decimal ${o.sum}) with Carry-out Cout = ${o.cout}.`;
      spokenScript = `We've finished all four adder stages. The final sum is ${o.sum}, and the final carry-out is ${o.cout}.`;
      facts = { sum: o.sum, cout: o.cout };
      break;
    case 'full-subtractor':
      displayText = `Lesson complete. Final outputs: Difference = ${o.difference}, Bout = ${o.bout}.`;
      spokenScript = `That completes the Full Subtractor. The difference bit is ${o.difference}, and borrow-out is ${o.bout}.`;
      facts = { difference: o.difference, bout: o.bout };
      break;
    case 'subtractor-4bit':
      displayText = `Lesson complete. Final 4-bit Difference = ${o.difference.toString(2).padStart(4, '0')} (decimal ${o.difference}) with Borrow = ${o.borrow}.`;
      spokenScript = `All four subtractor stages are complete. The final difference is ${o.difference}, and the borrow flag is ${o.borrow}.`;
      facts = { difference: o.difference, borrow: o.borrow };
      break;
    case 'arithmetic-unit':
      displayText = `Lesson complete. Result[3:0] = ${o.result.toString(2).padStart(4, '0')} (decimal ${o.result}) with ${o.flagLabel} = ${o.flag}.`;
      spokenScript = `That wraps up the Arithmetic Unit. The 4-bit result is ${o.result}, with the ${o.flagLabel} flag at ${o.flag}.`;
      facts = { result: o.result, flag: o.flag };
      break;
    default:
      break;
  }

  return {
    beatType: 'summary',
    displayText,
    spokenScript,
    facts,
    allowedTokens: [],
  };
}

function buildStepContent(circuitId, op) {
  const inputSummary = formatSignals(op.inputs);
  const outputEntries = Object.entries(op.output || {});
  const [primaryKey, primaryVal] = outputEntries[0] || ['output', 0];
  const expectedAnswer = String(primaryVal);
  const stagePrefix = getStagePhrase(op.stage);

  let explanation = `Operation ${op.operationId} (${op.gateType}) receives ${inputSummary} and produces ${formatSignals(op.output)}.`;
  let spokenScript = `${stagePrefix}This ${op.gateType} step takes the incoming signals and produces ${primaryVal}.`;
  let prompt = `Given ${inputSummary}, what is the output value of ${primaryKey}?`;
  let hint = `Evaluate ${op.gateType} on ${inputSummary}.`;
  let allowedTokens = [];

  if (circuitId === 'mux-4to1') {
    const sel = op.output.selected;
    explanation = `The 4:1 MUX decodes S1S0=${op.inputs.s1}${op.inputs.s0} to select D${sel}, passing ${primaryVal} to Y.`;
    spokenScript = `The multiplexer reads selector bits ${op.inputs.s1} and ${op.inputs.s0}. That points to data channel ${sel}, so it passes ${primaryVal} straight to the output.`;
    prompt = `With S1=${op.inputs.s1}, S0=${op.inputs.s0}, and selected input = ${op.inputs[`d${sel}`]}, what is output Y?`;
    hint = `When S1S0 = ${op.inputs.s1}${op.inputs.s0}, Y equals D${sel}.`;
  } else if (op.gateType === 'XOR') {
    const vals = Object.values(op.inputs || {});
    const differ = vals[0] !== vals[1];
    explanation = `XOR outputs 1 when its inputs differ and 0 when they match: ${op.expression}.`;
    spokenScript = differ
      ? `Here we have an XOR gate with inputs ${vals[0]} and ${vals[1]}. Since they're different, the XOR gate outputs 1.`
      : `Here we have an XOR gate with inputs ${vals[0]} and ${vals[1]}. Because both inputs match, the XOR gate outputs 0.`;
    prompt = `What does this XOR gate output for ${inputSummary}?`;
    hint = 'XOR returns 1 if the two inputs are different, and 0 if they are the same.';
    allowedTokens = [{ token: 'XOR', reason: 'Standard logic gate name' }];
  } else if (op.gateType === 'AND') {
    const vals = Object.values(op.inputs || {});
    explanation = `AND outputs 1 only when both inputs are 1: ${op.expression}.`;
    spokenScript = primaryVal === 1
      ? `This AND gate sees ${vals[0]} and ${vals[1]}. Because both inputs are high, it outputs 1.`
      : `This AND gate sees ${vals[0]} and ${vals[1]}. Since they aren't both 1, the AND gate outputs 0.`;
    prompt = `What does this AND gate output for ${inputSummary}?`;
    hint = 'AND returns 1 only when every input is 1.';
    allowedTokens = [{ token: 'AND', reason: 'Standard logic gate name' }];
  } else if (op.gateType === 'OR') {
    const vals = Object.values(op.inputs || {});
    explanation = `OR combines the product terms and outputs 1 if either input is 1: ${op.expression}.`;
    spokenScript = primaryVal === 1
      ? `Now the OR gate checks ${vals[0]} and ${vals[1]}. At least one input is 1, so it drives the output to 1.`
      : `Now the OR gate checks ${vals[0]} and ${vals[1]}. Neither input is 1, so the output stays 0.`;
    prompt = `What does this OR gate output for ${inputSummary}?`;
    hint = 'OR returns 1 if at least one input is 1.';
    allowedTokens = [{ token: 'OR', reason: 'Standard logic gate name' }];
  } else if (op.gateType === 'NOT') {
    const val = Object.values(op.inputs || {})[0];
    explanation = `The NOT inverter complements its input bit: ${op.expression}.`;
    spokenScript = `This inverter flips its input from ${val} to ${primaryVal}.`;
    prompt = `What does this NOT inverter output for ${inputSummary}?`;
    hint = 'NOT flips 0 to 1 and 1 to 0.';
    allowedTokens = [{ token: 'NOT', reason: 'Standard logic gate name' }];
  } else if (op.gateType === 'FA') {
    const isCarry = primaryKey === 'carryOut';
    const bVal = op.inputs.b ?? op.inputs.y;
    explanation = isCarry
      ? `In ${op.stage}, the Full Adder computes outgoing carry: ${op.expression}.`
      : `In ${op.stage}, the Full Adder computes bit sum: ${op.expression}.`;
    spokenScript = isCarry
      ? `${stagePrefix}the full adder checks if at least two of its three bits are 1. With ${op.inputs.a}, ${bVal}, and carry-in ${op.inputs.carryIn}, the outgoing carry is ${primaryVal}.`
      : `${stagePrefix}the full adder combines ${op.inputs.a}, ${bVal}, and carry-in ${op.inputs.carryIn}. That gives a bit sum of ${primaryVal}.`;
    prompt = isCarry
      ? `In ${op.stage} (a=${op.inputs.a}, b/y=${bVal}, carryIn=${op.inputs.carryIn}), what is carryOut?`
      : `In ${op.stage} (a=${op.inputs.a}, b/y=${bVal}, carryIn=${op.inputs.carryIn}), what is sum?`;
    hint = isCarry
      ? 'CarryOut is 1 when at least two of (a, b/y, carryIn) are 1.'
      : 'Sum is (a XOR b/y XOR carryIn).';
  } else if (op.gateType === 'FS') {
    const isBorrow = primaryKey === 'borrowOut';
    explanation = isBorrow
      ? `In ${op.stage}, the Full Subtractor computes outgoing borrow: ${op.expression}.`
      : `In ${op.stage}, the Full Subtractor computes bit difference: ${op.expression}.`;
    spokenScript = isBorrow
      ? `${stagePrefix}we check whether ${op.inputs.a} is smaller than ${op.inputs.b} plus borrow-in ${op.inputs.borrowIn}. That makes the outgoing borrow ${primaryVal}.`
      : `${stagePrefix}we subtract ${op.inputs.b} and borrow-in ${op.inputs.borrowIn} from ${op.inputs.a}. That leaves a bit difference of ${primaryVal}.`;
    prompt = isBorrow
      ? `In ${op.stage} (a=${op.inputs.a}, b=${op.inputs.b}, borrowIn=${op.inputs.borrowIn}), what is borrowOut?`
      : `In ${op.stage} (a=${op.inputs.a}, b=${op.inputs.b}, borrowIn=${op.inputs.borrowIn}), what is difference?`;
    hint = isBorrow
      ? 'BorrowOut is 1 when a < (b + borrowIn).'
      : 'Difference is (a XOR b XOR borrowIn).';
  } else if (op.operationId === 'alu-mux-b') {
    explanation = `The Operand-B MUX selects the second 4-bit operand for mode ${op.inputs.operation}: ${op.expression}.`;
    spokenScript = `For the ${op.inputs.operation} operation, the operand B multiplexer prepares ${primaryVal} from B at ${op.inputs.b}.`;
    prompt = `What decimal value (0–15) does Operand-B MUX output on Y[3:0] for mode '${op.inputs.operation}' (B=${op.inputs.b})?`;
    hint = '00 passes B, 01 passes ~B (15 - B), 10 passes 0, 11 passes 15.';
  } else if (op.operationId === 'alu-mux-cin') {
    explanation = `The Carry-In MUX sets the initial Cin for Stage 0: ${op.expression}.`;
    spokenScript = primaryVal === 1
      ? `Because this is the ${op.inputs.operation} operation, the carry-in multiplexer injects a 1 into bit stage 0.`
      : `For the ${op.inputs.operation} operation, the carry-in multiplexer keeps the starting carry at 0.`;
    prompt = `What Carry-in (0 or 1) does Carry-In MUX provide for mode '${op.inputs.operation}'?`;
    hint = 'Modes sub (01) and inc (10) inject Cin=1; add (00) and dec (11) use Cin=0.';
  }

  const answerChoices = op.operationId === 'alu-mux-b' ? null : ['0', '1'];

  return {
    beatType: 'operation',
    operation: op,
    explanation,
    displayText: explanation,
    spokenScript,
    facts: { ...(op.inputs || {}), ...(op.output || {}) },
    allowedTokens,
    question: {
      beatType: 'prediction',
      prompt,
      spokenScript: prompt,
      expectedAnswer,
      answerChoices,
      hint,
      answerExplanation: `${op.expression} → ${primaryKey} = ${expectedAnswer}.`,
    },
  };
}

export function createLessonPlan(circuit, result) {
  const ops = Array.isArray(result?.operationMap) ? result.operationMap : [];
  if (!circuit || ops.length === 0) return null;

  const introBeat = buildIntroBeat(circuit, result);
  const steps = ops.map((op) => buildStepContent(circuit.id, op));
  const summaryBeat = buildSummaryBeat(circuit, result);

  return {
    circuitId: circuit.id,
    circuitName: circuit.name,
    intro: introBeat.displayText,
    introBeat,
    steps,
    summary: summaryBeat.displayText,
    summaryBeat,
    beats: [introBeat, ...steps, summaryBeat],
  };
}
