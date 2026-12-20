import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import InstructorPanel from '../components/circuits/InstructorPanel';
import {
  SPEECH_RATES,
  getAvailableVoices,
  getDefaultVoice,
  speakText,
  stopSpeech,
} from '../utils/voiceEngine';

describe('Sprint A — Voice Engine & Teaching UI Controls', () => {
  let originalSpeechSynthesis;
  let originalUtterance;
  let spokenUtterances;

  beforeEach(() => {
    spokenUtterances = [];
    originalSpeechSynthesis = window.speechSynthesis;
    originalUtterance = window.SpeechSynthesisUtterance;

    window.SpeechSynthesisUtterance = function MockUtterance(text) {
      this.text = text;
      this.rate = 1;
      this.pitch = 1;
      this.voice = null;
      this.onstart = null;
      this.onend = null;
      this.onerror = null;
    };

    window.speechSynthesis = {
      getVoices: () => [
        { name: 'System Default', lang: 'en-US', voiceURI: 'sys-en-us', localService: true, default: false },
        { name: 'Natural English', lang: 'en-GB', voiceURI: 'nat-en-gb', localService: true, default: true },
        { name: 'French Voice', lang: 'fr-FR', voiceURI: 'fr-voice', localService: true, default: false },
      ],
      speak: vi.fn((u) => {
        spokenUtterances.push(u);
        u.onstart?.();
      }),
      cancel: vi.fn(),
      pause: vi.fn(),
      resume: vi.fn(),
      onvoiceschanged: null,
    };
  });

  afterEach(() => {
    stopSpeech();
    window.speechSynthesis = originalSpeechSynthesis;
    window.SpeechSynthesisUtterance = originalUtterance;
  });

  it('exposes supported speech rates [0.9, 1, 1.25] and ranks English voices with a sensible default', () => {
    expect(SPEECH_RATES).toEqual([0.9, 1, 1.25]);
    const voices = getAvailableVoices();
    expect(voices.length).toBe(2);
    expect(voices.every((v) => /^en/i.test(v.lang))).toBe(true);
    const def = getDefaultVoice(voices);
    expect(def).not.toBeNull();
    expect(def.lang).toMatch(/^en/i);
  });

  it('passes requested rate and voiceURI into SpeechSynthesisUtterance', () => {
    speakText('Hello student', { rate: 1.25, voiceURI: 'sys-en-us' });
    expect(spokenUtterances).toHaveLength(1);
    expect(spokenUtterances[0].rate).toBe(1.25);
    expect(spokenUtterances[0].voice?.voiceURI).toBe('sys-en-us');
  });

  it('renders speed controls, voice selector, mode switch, and live captions in InstructorPanel when voice is enabled', async () => {
    const user = userEvent.setup();
    const lesson = {
      circuitId: 'full-adder',
      circuitName: 'Full Adder',
      intro: 'Display intro text.',
      introBeat: {
        beatType: 'introduction',
        displayText: 'Display intro text.',
        spokenScript: 'Spoken intro script for the Full Adder.',
        facts: { a: 1, b: 1, cin: 0 },
      },
      steps: [],
      summary: 'Summary.',
      summaryBeat: { beatType: 'summary', displayText: 'Summary.', spokenScript: 'Summary spoken.', facts: {} },
      beats: [],
    };

    render(
      <InstructorPanel
        mode="guided"
        lesson={lesson}
        result={{ inputs: { a: 1, b: 1, cin: 0 }, outputs: { sum: 0, cout: 1 } }}
        phase="intro"
        stepIndex={-1}
        isPaused={false}
        voiceEnabled
        onToggleVoice={vi.fn()}
        onSwitchMode={vi.fn()}
        onPause={vi.fn()}
        onResume={vi.fn()}
        onReplay={vi.fn()}
        onPrev={vi.fn()}
        onNext={vi.fn()}
        onStop={vi.fn()}
      />
    );

    // Captions should display the spokenScript while speaking
    expect(screen.getByText(/CAPTIONS:/i)).toBeInTheDocument();
    expect(screen.getByText(/Spoken intro script for the Full Adder\./i)).toBeInTheDocument();

    // Speed buttons should be present and clickable
    const fastBtn = screen.getByRole('button', { name: '1.25x' });
    await user.click(fastBtn);
    expect(fastBtn).toHaveAttribute('aria-pressed', 'true');

    // Voice selector should be present
    expect(screen.getByLabelText('Voice')).toBeInTheDocument();
  });
});
