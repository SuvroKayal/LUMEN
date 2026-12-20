// SPDX-License-Identifier: Apache-2.0

/**
 * Translate raw graph-engine diagnostic messages into friendly, student-readable feedback.
 * Raw messages remain available under Developer View.
 */
export function formatStudentDiagnostic(rawMessage) {
  const msg = String(rawMessage || '').trim();
  const low = msg.toLowerCase();

  if (!msg) return '';
  if (low.includes('cycle')) {
    return 'A wire loops back into an earlier gate without a flip-flop or latch. Remove the loop to simulate.';
  }
  if (low.includes('already has a driver') || low.includes('multiple drivers')) {
    return 'This input already has a wire connected to it. Delete the existing wire before connecting another.';
  }
  if (low.includes('unconnected')) {
    const match = msg.match(/input\s+['"]?([a-zA-Z0-9_]+)['"]?\s+of\s+([a-zA-Z0-9_]+)/i);
    if (match) {
      return `Input ${match[1].toUpperCase()} on this component isn't connected yet.`;
    }
    return "One of this component's inputs isn't connected yet.";
  }
  if (low.includes('no probe')) {
    return 'Connect an Output LED probe to inspect the final signal.';
  }
  return msg;
}
