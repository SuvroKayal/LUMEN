// SPDX-License-Identifier: Apache-2.0
import { COMPONENT_REGISTRY } from './componentRegistry.js';

export const SYMBOL_GATE_TYPES = Object.freeze([
  'AND',
  'OR',
  'NOT',
  'XOR',
  'NAND',
  'NOR',
  'XNOR',
]);

/**
 * Validate a proposed wire connection against LUMEN's deterministic graph rules.
 * Never delegates logic semantics to React Flow.
 */
export function validateWireConnection(conn, graph) {
  const fromNode = conn?.fromNode ?? conn?.source;
  const fromPin = conn?.fromPin ?? conn?.sourceHandle;
  const toNode = conn?.toNode ?? conn?.target;
  const toPin = conn?.toPin ?? conn?.targetHandle;

  if (!fromNode || !fromPin || !toNode || !toPin) {
    return { valid: false, reason: 'Connection must link a source output pin to a target input pin.' };
  }
  const src = (graph?.nodes || []).find((n) => n.id === fromNode);
  const dst = (graph?.nodes || []).find((n) => n.id === toNode);
  if (!src || !dst) {
    return { valid: false, reason: 'Connected component no longer exists.' };
  }
  const srcSpec = COMPONENT_REGISTRY[src.type];
  const dstSpec = COMPONENT_REGISTRY[dst.type];
  if (!srcSpec?.outputs?.includes(fromPin)) {
    return { valid: false, reason: `Pin '${fromPin}' on ${src.type} is not an output terminal.` };
  }
  if (!dstSpec?.inputs?.includes(toPin)) {
    return { valid: false, reason: `Pin '${toPin}' on ${dst.type} is not an input terminal.` };
  }
  const duplicate = (graph?.wires || []).some(
    (w) => w.fromNode === fromNode && w.fromPin === fromPin && w.toNode === toNode && w.toPin === toPin
  );
  if (duplicate) {
    return { valid: false, reason: 'Duplicate wire: these two terminals are already connected.' };
  }
  const alreadyDriven = (graph?.wires || []).some(
    (w) => w.toNode === toNode && w.toPin === toPin
  );
  if (alreadyDriven) {
    return {
      valid: false,
      reason: `Input terminal ${toNode}.${toPin} already has a driver. Delete the existing wire first.`,
    };
  }
  return { valid: true };
}

/**
 * Convert LUMEN graph model ({ nodes, wires }) into React Flow ({ rfNodes, rfEdges }).
 */
export function lumenGraphToReactFlow(graph, simResult, callbacks = {}, selection = {}) {
  const { selectedNodeId = null, selectedWireId = null, activeStepNodeId = null, pendingWire = null } = selection;

  const rfNodes = (graph?.nodes || []).map((node) => ({
    id: node.id,
    type: 'lumenNode',
    position: { x: Number(node.x) || 0, y: Number(node.y) || 0 },
    selected: selectedNodeId === node.id || activeStepNodeId === node.id,
    data: {
      node,
      spec: COMPONENT_REGISTRY[node.type],
      outputs: simResult?.nodeOutputs?.[node.id] || {},
      isHighlighted: activeStepNodeId === node.id,
      pendingWire,
      onToggleInput: callbacks.onToggleInput,
      onOutputPinClick: callbacks.onOutputPinClick,
      onInputPinClick: callbacks.onInputPinClick,
    },
  }));

  const rfEdges = (graph?.wires || []).map((wire) => {
    const isHigh = simResult?.wireStates?.[wire.id] === 1;
    const isSelected = selectedWireId === wire.id;
    return {
      id: wire.id,
      source: wire.fromNode,
      sourceHandle: wire.fromPin,
      target: wire.toNode,
      targetHandle: wire.toPin,
      type: 'smoothstep',
      selected: isSelected,
      animated: isHigh,
      data: { value: isHigh ? 1 : 0 },
      label: isSelected ? `Signal: ${isHigh ? '1 (HIGH)' : '0 (LOW)'}` : undefined,
      ariaLabel: `${wire.fromNode}.${wire.fromPin} to ${wire.toNode}.${wire.toPin}: ${isHigh ? '1 (HIGH)' : '0 (LOW)'}`,
      className: `builder-rf-edge ${isHigh ? 'is-high' : 'is-low'} ${isSelected ? 'is-selected' : ''}`,
      style: {
        stroke: isSelected ? 'var(--error)' : isHigh ? 'var(--wire-active)' : 'var(--wire-idle)',
        strokeWidth: isSelected ? 4 : isHigh ? 3.5 : 2.2,
        strokeDasharray: isHigh ? '8 4' : isSelected ? 'none' : 'none',
        opacity: isHigh || isSelected ? 1 : 0.6,
      },
    };
  });

  return { rfNodes, rfEdges };
}

/**
 * Apply React Flow position updates back into LUMEN's canonical node array
 * so save/load/submission formats remain unchanged.
 */
export function applyNodePositionChanges(nodes, changes) {
  const posById = new Map();
  for (const ch of changes || []) {
    if (ch.type === 'position' && ch.position && ch.id) {
      posById.set(ch.id, {
        x: Math.round(ch.position.x),
        y: Math.round(ch.position.y),
      });
    }
  }
  if (posById.size === 0) return nodes;
  return nodes.map((n) => (posById.has(n.id) ? { ...n, ...posById.get(n.id) } : n));
}
