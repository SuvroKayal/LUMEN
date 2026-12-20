// SPDX-License-Identifier: Apache-2.0

export const GRID_SIZE = 24;
export const DEFAULT_NODE_W = 132;
export const DEFAULT_NODE_H = 72;
export const PLACEMENT_GAP = 24;

export function snapToGrid(value, gridSize = GRID_SIZE) {
  return Math.round(Number(value || 0) / gridSize) * gridSize;
}

export function rectsOverlap(a, b, gap = PLACEMENT_GAP) {
  return !(
    a.x + a.width + gap <= b.x ||
    b.x + b.width + gap <= a.x ||
    a.y + a.height + gap <= b.y ||
    b.y + b.height + gap <= a.y
  );
}

/**
 * Find the first deterministic, grid-snapped position that does not overlap
 * any existing node bounding box.
 */
export function findOpenPosition(
  existingNodes = [],
  {
    width = DEFAULT_NODE_W,
    height = DEFAULT_NODE_H,
    startX = 144,
    startY = 96,
    cols = 6,
    gridSize = GRID_SIZE,
  } = {}
) {
  const occupied = existingNodes.map((n) => ({
    x: Number(n.x) || 0,
    y: Number(n.y) || 0,
    width: DEFAULT_NODE_W,
    height: DEFAULT_NODE_H,
  }));

  const stepX = snapToGrid(width + PLACEMENT_GAP * 2, gridSize);
  const stepY = snapToGrid(height + PLACEMENT_GAP * 2, gridSize);

  for (let row = 0; row < 40; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const candidate = {
        x: snapToGrid(startX + col * stepX, gridSize),
        y: snapToGrid(startY + row * stepY, gridSize),
        width,
        height,
      };
      if (!occupied.some((box) => rectsOverlap(candidate, box))) {
        return { x: candidate.x, y: candidate.y };
      }
    }
  }

  // Deterministic fallback well below existing nodes
  const maxY = occupied.reduce((m, b) => Math.max(m, b.y + b.height), startY);
  return { x: snapToGrid(startX, gridSize), y: snapToGrid(maxY + PLACEMENT_GAP * 2, gridSize) };
}
