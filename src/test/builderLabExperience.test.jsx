// SPDX-License-Identifier: Apache-2.0
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import CircuitBuilderPage from '../pages/circuits/CircuitBuilderPage';
import { STARTER_CIRCUITS } from '../simulator/starterCircuits';
import { simulateCircuitGraph } from '../simulator/graphEngine';
import { lumenGraphToReactFlow } from '../simulator/reactFlowAdapter';
import { formatStudentDiagnostic } from '../simulator/diagnosticsFormatter';

describe('Sprint E3 — Circuit Laboratory Experience', () => {
  it('simulates both starter circuits deterministically with matching wire signal annotations', () => {
    const halfAdder = STARTER_CIRCUITS.find((s) => s.id === 'starter-half-adder');
    const haSim = simulateCircuitGraph(halfAdder.nodes, halfAdder.wires, {}, false);
    expect(haSim.valid).toBe(true);
    expect(haSim.probeOutputs.p_sum.value).toBe(0);
    expect(haSim.probeOutputs.p_cout.value).toBe(1);

    const { rfEdges } = lumenGraphToReactFlow(halfAdder, haSim, {}, { selectedWireId: 'w6' });
    const carryWire = rfEdges.find((e) => e.id === 'w6');
    expect(carryWire.animated).toBe(true);
    expect(carryWire.data.value).toBe(1);
    expect(carryWire.label).toBe('Signal: 1 (HIGH)');

    const sumWire = rfEdges.find((e) => e.id === 'w5');
    expect(sumWire.animated).toBe(false);
    expect(sumWire.data.value).toBe(0);
    expect(sumWire.ariaLabel).toContain('0 (LOW)');

    const srLatch = STARTER_CIRCUITS.find((s) => s.id === 'starter-sr-latch');
    const srSim = simulateCircuitGraph(srLatch.nodes, srLatch.wires, {}, false);
    expect(srSim.valid).toBe(true);
    expect(srSim.probeOutputs.p_q.value).toBe(1);
    expect(srSim.probeOutputs.p_qbar.value).toBe(0);
  });

  it('formats raw diagnostics into clear student-readable feedback', () => {
    expect(formatStudentDiagnostic('Combinational cycle detected')).toMatch(/loops back/i);
    expect(formatStudentDiagnostic('Input already has a driver')).toMatch(/already has a wire/i);
    expect(formatStudentDiagnostic("Input 'b' of g1 is unconnected")).toMatch(/Input B/i);
    expect(formatStudentDiagnostic('No probe nodes connected')).toMatch(/Output LED probe/i);
  });

  it('renders dismissible first-wire coach marks and starter circuit buttons', () => {
    render(
      <MemoryRouter>
        <CircuitBuilderPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('note', { name: /First-wire guide/i })).toBeInTheDocument();
    expect(screen.getByText(/Select or drag from an output/i)).toBeInTheDocument();
    const starters = screen.getByRole('region', { name: /Starter circuits/i });
    expect(within(starters).getByRole('button', { name: /^Half Adder$/i })).toBeInTheDocument();
    expect(within(starters).getByRole('button', { name: /^SR Latch$/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Dismiss guide/i }));
    expect(screen.queryByRole('note', { name: /First-wire guide/i })).not.toBeInTheDocument();
  });
});
