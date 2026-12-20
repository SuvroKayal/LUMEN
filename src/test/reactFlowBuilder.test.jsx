// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from 'vitest';
import {
  SYMBOL_GATE_TYPES,
  applyNodePositionChanges,
  lumenGraphToReactFlow,
  validateWireConnection,
} from '../simulator/reactFlowAdapter';
import { simulateCircuitGraph } from '../simulator/graphEngine';

const BASE_GRAPH = {
  nodes: [
    { id: 'sw_a', type: 'SWITCH', label: 'A', x: 90, y: 120, config: { value: 1 } },
    { id: 'sw_b', type: 'SWITCH', label: 'B', x: 90, y: 230, config: { value: 0 } },
    { id: 'g_xor', type: 'XOR', label: 'XOR1', x: 310, y: 170, config: {} },
    { id: 'g_and', type: 'AND', label: 'AND1', x: 310, y: 280, config: {} },
    { id: 'led_y', type: 'PROBE', label: 'Y', x: 540, y: 175, config: {} },
  ],
  wires: [
    { id: 'w1', fromNode: 'sw_a', fromPin: 'q', toNode: 'g_xor', toPin: 'a' },
    { id: 'w2', fromNode: 'sw_b', fromPin: 'q', toNode: 'g_xor', toPin: 'b' },
    { id: 'w3', fromNode: 'g_xor', fromPin: 'y', toNode: 'led_y', toPin: 'd' },
  ],
};

describe('Sprint E1 — React Flow Adapter & Connection Validation', () => {
  it('supports all seven symbol gate types', () => {
    expect(SYMBOL_GATE_TYPES).toEqual(['AND', 'OR', 'NOT', 'XOR', 'NAND', 'NOR', 'XNOR']);
  });

  it('validates output-to-input direction, rejects duplicates, and rejects already-driven inputs', () => {
    // Valid connection to open AND input
    expect(
      validateWireConnection(
        { source: 'sw_a', sourceHandle: 'q', target: 'g_and', targetHandle: 'a' },
        BASE_GRAPH
      ).valid
    ).toBe(true);

    // Duplicate wire rejected
    const dup = validateWireConnection(
      { source: 'sw_a', sourceHandle: 'q', target: 'g_xor', targetHandle: 'a' },
      BASE_GRAPH
    );
    expect(dup.valid).toBe(false);
    expect(dup.reason).toMatch(/duplicate/i);

    // Already-driven input pin rejected
    const driven = validateWireConnection(
      { source: 'sw_b', sourceHandle: 'q', target: 'g_xor', targetHandle: 'a' },
      BASE_GRAPH
    );
    expect(driven.valid).toBe(false);
    expect(driven.reason).toMatch(/already has a driver/i);

    // Reverse direction (input -> output) rejected
    const reverse = validateWireConnection(
      { source: 'g_xor', sourceHandle: 'a', target: 'sw_a', targetHandle: 'q' },
      BASE_GRAPH
    );
    expect(reverse.valid).toBe(false);
  });

  it('maps LUMEN graph <-> React Flow accurately and preserves exact drag coordinates (100px = 100px)', () => {
    const sim = simulateCircuitGraph(BASE_GRAPH.nodes, BASE_GRAPH.wires, {}, false);
    const { rfNodes, rfEdges } = lumenGraphToReactFlow(BASE_GRAPH, sim);
    expect(rfNodes).toHaveLength(BASE_GRAPH.nodes.length);
    expect(rfEdges).toHaveLength(BASE_GRAPH.wires.length);

    // Moving node by exactly 100 canvas px updates LUMEN node position by 100 px
    const moved = applyNodePositionChanges(BASE_GRAPH.nodes, [
      { type: 'position', id: 'g_xor', position: { x: 410, y: 270 } },
    ]);
    const updatedXor = moved.find((n) => n.id === 'g_xor');
    expect(updatedXor.x - 310).toBe(100);
    expect(updatedXor.y - 170).toBe(100);
  });
});
