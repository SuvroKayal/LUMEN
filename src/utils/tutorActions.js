// SPDX-License-Identifier: Apache-2.0
export const ALLOWED_ACTION_TYPES = Object.freeze([
  'setInputs',
  'run',
  'highlightStep',
  'openTab',
  'goToCircuit',
  'askPrediction',
  'addComponent',
  'connect',
]);

export const ALLOWED_TABS = Object.freeze(['theory', 'truth-table', 'challenges']);

export const ALLOWED_CIRCUIT_IDS = Object.freeze([
  'mux-4to1',
  'full-adder',
  'adder-4bit',
  'full-subtractor',
  'subtractor-4bit',
  'arithmetic-unit',
]);

export const ALLOWED_BUILDER_COMPONENT_TYPES = Object.freeze([
  'SWITCH',
  'CONST_0',
  'CONST_1',
  'CLOCK',
  'PROBE',
  'AND',
  'OR',
  'NOT',
  'NAND',
  'NOR',
  'XOR',
  'XNOR',
  'MUX_4_1',
  'HALF_ADDER',
  'FULL_ADDER',
  'HALF_SUBTRACTOR',
  'FULL_SUBTRACTOR',
  'D_FF',
  'JK_FF',
  'SR_FF',
  'T_FF',
  'SR_LATCH',
]);

/**
 * Validate a proposed tutor action strictly on the frontend before executing anything.
 * Returns { valid: true, action } or { valid: false, reason }.
 */
export function validateTutorAction(raw, surface) {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, reason: 'Action must be an object.' };
  }
  const type = raw.type;
  if (!ALLOWED_ACTION_TYPES.includes(type)) {
    return { valid: false, reason: `Unsupported tutor action '${String(type)}'.` };
  }
  const payload = raw.payload && typeof raw.payload === 'object' ? raw.payload : {};

  if (type === 'setInputs') {
    if (surface !== 'study') {
      return { valid: false, reason: 'setInputs is only supported on study circuits.' };
    }
    if (!payload.inputs || typeof payload.inputs !== 'object' || Array.isArray(payload.inputs)) {
      return { valid: false, reason: 'setInputs requires an inputs object.' };
    }
    for (const [k, v] of Object.entries(payload.inputs)) {
      if (typeof k !== 'string' || k.length > 24) {
        return { valid: false, reason: `Invalid input key '${String(k)}'.` };
      }
      if (typeof v === 'boolean' || (typeof v !== 'number' && typeof v !== 'string')) {
        return { valid: false, reason: `Invalid input value for '${k}'.` };
      }
    }
  } else if (type === 'run') {
    if (surface !== 'study' && surface !== 'builder') {
      return { valid: false, reason: 'run is only supported in study or builder views.' };
    }
  } else if (type === 'highlightStep') {
    if (surface !== 'study' && surface !== 'builder') {
      return { valid: false, reason: 'highlightStep is only supported in study or builder views.' };
    }
    const hasStep = Number.isInteger(payload.stepIndex) && payload.stepIndex >= 0;
    const hasOp = typeof payload.operationId === 'string' && payload.operationId.length > 0 && payload.operationId.length <= 64;
    if (!hasStep && !hasOp) {
      return { valid: false, reason: 'highlightStep requires a non-negative stepIndex or operationId.' };
    }
  } else if (type === 'openTab') {
    if (surface !== 'study') {
      return { valid: false, reason: 'openTab is only supported on study circuits.' };
    }
    if (!ALLOWED_TABS.includes(payload.tab)) {
      return { valid: false, reason: `Unsupported tab '${String(payload.tab)}'.` };
    }
  } else if (type === 'goToCircuit') {
    if (!ALLOWED_CIRCUIT_IDS.includes(payload.circuitId)) {
      return { valid: false, reason: `Unknown circuit '${String(payload.circuitId)}'.` };
    }
  } else if (type === 'askPrediction') {
    if (typeof payload.prompt !== 'string' || !payload.prompt.trim()) {
      return { valid: false, reason: 'askPrediction requires a non-empty prompt.' };
    }
  } else if (type === 'addComponent') {
    if (surface !== 'builder') {
      return { valid: false, reason: 'addComponent is only supported in the Circuit Builder.' };
    }
    if (!ALLOWED_BUILDER_COMPONENT_TYPES.includes(payload.componentType)) {
      return { valid: false, reason: `Unsupported component type '${String(payload.componentType)}'.` };
    }
  } else if (type === 'connect') {
    if (surface !== 'builder') {
      return { valid: false, reason: 'connect is only supported in the Circuit Builder.' };
    }
    for (const key of ['fromNode', 'fromPin', 'toNode', 'toPin']) {
      if (typeof payload[key] !== 'string' || !payload[key].trim() || payload[key].length > 64) {
        return { valid: false, reason: `connect requires a valid '${key}'.` };
      }
    }
  }

  return {
    valid: true,
    action: {
      type,
      payload,
      label: typeof raw.label === 'string' && raw.label.trim() ? raw.label.trim().slice(0, 100) : type,
      reason: typeof raw.reason === 'string' ? raw.reason.trim().slice(0, 240) : '',
    },
  };
}

/**
 * Validate and execute a controlled tutor action via explicitly registered UI handlers.
 * Never executes arbitrary JS, API calls, or unsupported surface actions.
 */
export function executeTutorAction(raw, surface, handlers = {}) {
  const check = validateTutorAction(raw, surface);
  if (!check.valid) {
    return { ok: false, reason: check.reason };
  }
  const { action } = check;
  const handler = handlers?.[action.type];
  if (typeof handler !== 'function') {
    return {
      ok: false,
      reason: `Action '${action.type}' is not supported by the current UI state.`,
    };
  }
  try {
    handler(action.payload, action);
    return { ok: true, action };
  } catch (err) {
    return {
      ok: false,
      reason: err?.message || `Action '${action.type}' failed to execute safely.`,
    };
  }
}
