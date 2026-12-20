// SPDX-License-Identifier: Apache-2.0
import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import PredictionResultStrip from '../components/circuits/PredictionResultStrip';
import { getCircuit } from '../data';

function PredictionHarness() {
  const circuit = getCircuit('full-adder');
  const [prediction, setPrediction] = useState({});
  const [predictionStatus, setPredictionStatus] = useState(null);
  const result = {
    inputs: { a: 1, b: 1, cin: 0 },
    outputs: { sum: 0, cout: 1 },
  };

  return (
    <PredictionResultStrip
      circuit={circuit}
      result={result}
      prediction={prediction}
      setPrediction={setPrediction}
      predictionStatus={predictionStatus}
      loading={false}
      onRunCircuit={() =>
        setPredictionStatus({
          matched: prediction.sum === '0' && prediction.cout === '1',
          headline: 'Checked',
          explanation: 'Verified against simulator outputs.',
        })
      }
    />
  );
}

describe('Sprint D1 — Predict & Verify Output Hiding', () => {
  it('shows live outputs normally, hides them while predicting, and reveals them after Run Circuit', async () => {
    const user = userEvent.setup();
    render(<PredictionHarness />);

    // Ordinary view (no prediction entered yet): live outputs are visible
    expect(screen.getByText(/Sum = 0 and Carry-out = 1/i)).toBeInTheDocument();
    expect(screen.queryByText(/Outputs are hidden while you enter your prediction/i)).not.toBeInTheDocument();

    // Entering a prediction hides actual outputs before submission
    await user.type(screen.getByLabelText('Expected Sum'), '1');
    expect(screen.getByText(/Outputs are hidden while you enter your prediction/i)).toBeInTheDocument();
    expect(screen.queryByText(/Sum = 0 and Carry-out = 1/i)).not.toBeInTheDocument();

    // Submitting reveals verified outputs
    await user.click(screen.getByRole('button', { name: /Run Circuit/i }));
    expect(screen.queryByText(/Outputs are hidden while you enter your prediction/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Sum = 0 and Carry-out = 1/i)).toBeInTheDocument();
  });
});
