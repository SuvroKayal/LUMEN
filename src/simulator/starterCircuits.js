// SPDX-License-Identifier: Apache-2.0

/**
 * Verified beginner starter circuits using canonical LUMEN graph schema.
 * No outputs are hardcoded — all signals are computed live by simulateCircuitGraph.
 */
export const STARTER_CIRCUITS = [
  {
    id: 'starter-half-adder',
    name: 'Half Adder (Starter)',
    description: 'Two input switches driving XOR (Sum) and AND (Carry) probes.',
    nodes: [
      { id: 'sw_a', type: 'SWITCH', label: 'A', x: 72, y: 120, rotation: 0, config: { value: 1 } },
      { id: 'sw_b', type: 'SWITCH', label: 'B', x: 72, y: 240, rotation: 0, config: { value: 1 } },
      { id: 'g_xor', type: 'XOR', label: 'Sum', x: 288, y: 96, rotation: 0, config: {} },
      { id: 'g_and', type: 'AND', label: 'Carry', x: 288, y: 240, rotation: 0, config: {} },
      { id: 'p_sum', type: 'PROBE', label: 'Sum', x: 504, y: 96, rotation: 0, config: {} },
      { id: 'p_cout', type: 'PROBE', label: 'Carry', x: 504, y: 240, rotation: 0, config: {} },
    ],
    wires: [
      { id: 'w1', fromNode: 'sw_a', fromPin: 'q', toNode: 'g_xor', toPin: 'a' },
      { id: 'w2', fromNode: 'sw_b', fromPin: 'q', toNode: 'g_xor', toPin: 'b' },
      { id: 'w3', fromNode: 'sw_a', fromPin: 'q', toNode: 'g_and', toPin: 'a' },
      { id: 'w4', fromNode: 'sw_b', fromPin: 'q', toNode: 'g_and', toPin: 'b' },
      { id: 'w5', fromNode: 'g_xor', fromPin: 'y', toNode: 'p_sum', toPin: 'd' },
      { id: 'w6', fromNode: 'g_and', fromPin: 'y', toNode: 'p_cout', toPin: 'd' },
    ],
  },
  {
    id: 'starter-sr-latch',
    name: 'SR Latch (Starter)',
    description: 'Set and Reset switches controlling a sequential SR Latch with Q and Q-bar probes.',
    nodes: [
      { id: 'sw_s', type: 'SWITCH', label: 'Set (S)', x: 72, y: 120, rotation: 0, config: { value: 1 } },
      { id: 'sw_r', type: 'SWITCH', label: 'Reset (R)', x: 72, y: 240, rotation: 0, config: { value: 0 } },
      { id: 'sr_1', type: 'SR_LATCH', label: 'SR Latch', x: 288, y: 168, rotation: 0, config: {} },
      { id: 'p_q', type: 'PROBE', label: 'Q', x: 528, y: 120, rotation: 0, config: {} },
      { id: 'p_qbar', type: 'PROBE', label: 'Q-bar', x: 528, y: 240, rotation: 0, config: {} },
    ],
    wires: [
      { id: 'w1', fromNode: 'sw_s', fromPin: 'q', toNode: 'sr_1', toPin: 's' },
      { id: 'w2', fromNode: 'sw_r', fromPin: 'q', toNode: 'sr_1', toPin: 'r' },
      { id: 'w3', fromNode: 'sr_1', fromPin: 'q', toNode: 'p_q', toPin: 'd' },
      { id: 'w4', fromNode: 'sr_1', fromPin: 'qbar', toNode: 'p_qbar', toPin: 'd' },
    ],
  },
];
