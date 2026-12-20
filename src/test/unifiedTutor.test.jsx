import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { TutorProvider, useTutor } from '../context/TutorContext';
import TutorDock from '../components/tutor/TutorDock';
import { executeTutorAction, validateTutorAction } from '../utils/tutorActions';
import { useEffect } from 'react';

function StudyHarness({ handlers }) {
  const tutor = useTutor();
  useEffect(() => {
    tutor.setOpen(true);
    return tutor.registerSurface('study', () => ({ circuitId: 'full-adder', inputs: { a: 1, b: 1, cin: 0 } }), handlers);
  }, []);
  return <TutorDock />;
}

describe('Sprint B — Unified Tutor Actions & Persistent Tutor Dock', () => {
  const origFetch = global.fetch;

  beforeEach(() => {
    global.fetch = vi.fn(async (url) => {
      if (String(url).includes('/tutor/turn')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            displayText: 'With A=1, B=1, Cin=0, Sum is 0 and Cout is 1.',
            spokenScript: 'With A at 1, B at 1, and carry-in at 0, Sum is 0 and carry-out is 1.',
            actions: [
              { type: 'openTab', payload: { tab: 'truth-table' }, label: 'Open Truth Table', reason: 'Verify all rows' },
            ],
            followUp: 'What happens if Cin becomes 1?',
            verifiedFacts: { surface: 'study', outputs: { sum: 0, cout: 1 } },
            teachingContext: { surface: 'study', mode: 'ask', masteryClaimed: false },
            source: 'deterministic-fallback',
            provider: 'deterministic',
            personalized: false,
          }),
        };
      }
      return { ok: false, status: 503, json: async () => ({ detail: 'Unavailable' }) };
    });
  });

  afterEach(() => {
    global.fetch = origFetch;
  });

  it('validates allowed actions strictly and blocks unsafe or wrong-surface actions', () => {
    expect(validateTutorAction({ type: 'setInputs', payload: { inputs: { a: 1 } } }, 'study').valid).toBe(true);
    expect(validateTutorAction({ type: 'run', payload: {} }, 'builder').valid).toBe(true);
    expect(validateTutorAction({ type: 'highlightStep', payload: { stepIndex: 1 } }, 'study').valid).toBe(true);
    expect(validateTutorAction({ type: 'openTab', payload: { tab: 'truth-table' } }, 'study').valid).toBe(true);
    expect(validateTutorAction({ type: 'goToCircuit', payload: { circuitId: 'mux-4to1' } }, 'learning').valid).toBe(true);
    expect(validateTutorAction({ type: 'askPrediction', payload: { prompt: 'Guess Y?' } }, 'study').valid).toBe(true);
    expect(validateTutorAction({ type: 'addComponent', payload: { componentType: 'XOR' } }, 'builder').valid).toBe(true);
    expect(
      validateTutorAction(
        { type: 'connect', payload: { fromNode: 'a', fromPin: 'q', toNode: 'g', toPin: 'a' } },
        'builder'
      ).valid
    ).toBe(true);

    // Unsafe / invalid / wrong surface
    expect(validateTutorAction({ type: 'execJs', payload: { code: 'x' } }, 'study').valid).toBe(false);
    expect(validateTutorAction({ type: 'addComponent', payload: { componentType: 'XOR' } }, 'study').valid).toBe(false);
    expect(validateTutorAction({ type: 'openTab', payload: { tab: 'settings' } }, 'study').valid).toBe(false);
    expect(executeTutorAction({ type: 'deleteData', payload: {} }, 'study', {}).ok).toBe(false);
  });

  it('renders TutorDock with voice off by default, always-visible captions, Ask Why, action execution, and Take over pause', async () => {
    const user = userEvent.setup();
    const openTab = vi.fn();

    render(
      <MemoryRouter>
        <TutorProvider>
          <StudyHarness handlers={{ openTab }} />
        </TutorProvider>
      </MemoryRouter>
    );

    expect(screen.getByRole('button', { name: /Voice Off/i })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByLabelText('Tutor captions')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Ask Why/i }));
    await waitFor(() => {
      expect(screen.getByText(/With A=1, B=1, Cin=0, Sum is 0 and Cout is 1\./i)).toBeInTheDocument();
      expect(screen.getByText(/With A at 1, B at 1, and carry-in at 0/i)).toBeInTheDocument();
    });

    // Execute safe suggested action
    await user.click(screen.getByRole('button', { name: /Open Truth Table/i }));
    expect(openTab).toHaveBeenCalledWith({ tab: 'truth-table' }, expect.any(Object));

    // Take over pauses automated tutor actions
    await user.click(screen.getByRole('button', { name: /Take over/i }));
    expect(screen.getByRole('button', { name: /Resume/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Open Truth Table/i })).toBeDisabled();

    // Clear removes history
    await user.click(screen.getByRole('button', { name: /Clear/i }));
    expect(screen.getByText(/Ask a question or click Ask Why/i)).toBeInTheDocument();
  });
});
