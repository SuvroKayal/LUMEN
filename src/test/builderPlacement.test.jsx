// SPDX-License-Identifier: Apache-2.0
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import CircuitBuilderPage from '../pages/circuits/CircuitBuilderPage';
import {
  DEFAULT_NODE_H,
  DEFAULT_NODE_W,
  GRID_SIZE,
  findOpenPosition,
  rectsOverlap,
  snapToGrid,
} from '../simulator/placement';

describe('Sprint E2 — Grid Placement, Palette Search & Fit View', () => {
  it('snaps coordinates to the 24px grid and places 10 consecutive nodes with zero overlap', () => {
    expect(snapToGrid(13)).toBe(24);
    expect(snapToGrid(35)).toBe(24);
    expect(snapToGrid(48)).toBe(48);

    const nodes = [
      { id: 'sw_a', x: 96, y: 120 },
      { id: 'sw_b', x: 96, y: 240 },
    ];

    for (let i = 0; i < 10; i += 1) {
      const pos = findOpenPosition(nodes);
      expect(pos.x % GRID_SIZE).toBe(0);
      expect(pos.y % GRID_SIZE).toBe(0);

      const box = { x: pos.x, y: pos.y, width: DEFAULT_NODE_W, height: DEFAULT_NODE_H };
      for (const existing of nodes) {
        const other = {
          x: existing.x,
          y: existing.y,
          width: DEFAULT_NODE_W,
          height: DEFAULT_NODE_H,
        };
        expect(rectsOverlap(box, other, 0)).toBe(false);
      }
      nodes.push({ id: `added_${i}`, x: pos.x, y: pos.y });
    }
    expect(nodes).toHaveLength(12);
  });

  it('filters palette items across categories via search and renders Fit View control', () => {
    render(
      <MemoryRouter>
        <CircuitBuilderPage />
      </MemoryRouter>
    );

    const search = screen.getByLabelText('Search components');
    fireEvent.change(search, { target: { value: 'Flip-Flop' } });
    expect(screen.getByRole('button', { name: /JK Flip-Flop/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^AND Gate$/i })).not.toBeInTheDocument();

    expect(screen.getByRole('button', { name: /Fit view/i })).toBeInTheDocument();
  });
});
