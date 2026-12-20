// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from 'vitest';
import { executeTutorAction } from '../utils/tutorActions';
import { simulateCircuitGraph } from '../simulator/graphEngine';
import { lumenGraphToReactFlow, validateWireConnection } from '../simulator/reactFlowAdapter';
import { STARTER_CIRCUITS } from '../simulator/starterCircuits';

describe('Sprint E4 — Builder Integration with Tutor Actions, Save/Load & Truth Table', () => {
  it('verifies a Half Adder built from gates across all 4 input combinations', () => {
    const starter = STARTER_CIRCUITS.find((s) => s.id === 'starter-half-adder');
    const truthTable = [
      { a: 0, b: 0, sum: 0, cout: 0 },
      { a: 0, b: 1, sum: 1, cout: 0 },
      { a: 1, b: 0, sum: 1, cout: 0 },
      { a: 1, b: 1, sum: 0, cout: 1 },
    ];

    for (const row of truthTable) {
      const nodes = starter.nodes.map((n) => {
        if (n.id === 'sw_a') return { ...n, config: { value: row.a } };
        if (n.id === 'sw_b') return { ...n, config: { value: row.b } };
        return n;
      });
      const sim = simulateCircuitGraph(nodes, starter.wires, {}, false);
      expect(sim.valid).toBe(true);
      expect(sim.probeOutputs.p_sum.value).toBe(row.sum);
      expect(sim.probeOutputs.p_cout.value).toBe(row.cout);
    }
  });

  it('executes valid tutor addComponent/connect and rejects invalid or duplicate connections', () => {
    let graph = {
      nodes: [
        { id: 'sw_a', type: 'SWITCH', label: 'A', x: 72, y: 120, config: { value: 1 } },
        { id: 'sw_b', type: 'SWITCH', label: 'B', x: 72, y: 240, config: { value: 0 } },
      ],
      wires: [],
    };

    const handlers = {
      addComponent: (p) => {
        graph = {
          ...graph,
          nodes: [
            ...graph.nodes,
            { id: `g_${graph.nodes.length}`, type: p.componentType, label: p.label || p.componentType, x: 240, y: 168, config: {} },
          ],
        };
      },
      connect: (p) => {
        const check = validateWireConnection(p, graph);
        if (!check.valid) throw new Error(check.reason);
        graph = {
          ...graph,
          wires: [
            ...graph.wires,
            { id: `w_${graph.wires.length + 1}`, fromNode: p.fromNode, fromPin: p.fromPin, toNode: p.toNode, toPin: p.toPin },
          ],
        };
      },
    };

    // Valid addComponent + connect
    const addRes = executeTutorAction(
      { type: 'addComponent', payload: { componentType: 'AND', label: 'AND1' }, label: 'Add AND' },
      'builder',
      handlers
    );
    expect(addRes.ok).toBe(true);
    expect(graph.nodes).toHaveLength(3);

    const connRes = executeTutorAction(
      { type: 'connect', payload: { fromNode: 'sw_a', fromPin: 'q', toNode: 'g_2', toPin: 'a' }, label: 'Connect A' },
      'builder',
      handlers
    );
    expect(connRes.ok).toBe(true);
    expect(graph.wires).toHaveLength(1);

    // Duplicate connection rejected
    const dupRes = executeTutorAction(
      { type: 'connect', payload: { fromNode: 'sw_a', fromPin: 'q', toNode: 'g_2', toPin: 'a' }, label: 'Duplicate' },
      'builder',
      handlers
    );
    expect(dupRes.ok).toBe(false);
    expect(dupRes.reason).toMatch(/duplicate/i);

    // Unsupported component rejected
    const badComp = executeTutorAction(
      { type: 'addComponent', payload: { componentType: 'FAKE_GATE' }, label: 'Bad' },
      'builder',
      handlers
    );
    expect(badComp.ok).toBe(false);
  });

  it('preserves exact canonical graph equivalence and simulation outputs across JSON save/reload without RF internal state', () => {
    const starter = STARTER_CIRCUITS.find((s) => s.id === 'starter-half-adder');
    const canonical = { nodes: starter.nodes, wires: starter.wires };
    const beforeSim = simulateCircuitGraph(canonical.nodes, canonical.wires, {}, false);

    // Round-trip JSON persistence (no React Flow selected/dragging/positionAbsolute keys)
    const reloaded = JSON.parse(JSON.stringify(canonical));
    expect(reloaded).toEqual(canonical);

    const afterSim = simulateCircuitGraph(reloaded.nodes, reloaded.wires, {}, false);
    expect(afterSim.probeOutputs).toEqual(beforeSim.probeOutputs);
    expect(afterSim.wireStates).toEqual(beforeSim.wireStates);

    // Adapter renders reloaded graph cleanly
    const { rfNodes, rfEdges } = lumenGraphToReactFlow(reloaded, afterSim);
    expect(rfNodes).toHaveLength(canonical.nodes.length);
    expect(rfEdges).toHaveLength(canonical.wires.length);
  });
});
