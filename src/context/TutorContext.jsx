// SPDX-License-Identifier: Apache-2.0
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { speakTextApi, tutorTurnApi } from '../services/api';
import { executeTutorAction } from '../utils/tutorActions';
import {
  getAvailableVoices,
  getDefaultVoice,
  isVoiceSupported,
  pauseAudio,
  pauseSpeech,
  playAudioBlob,
  resumeAudio,
  resumeSpeech,
  segmentTextForSpeech,
  speakText,
  stopAudio,
  stopSpeech,
} from '../utils/voiceEngine';

const HOSTED_TTS_TIMEOUT_MS = 4500;

const TutorContext = createContext(null);

export function TutorProvider({ children }) {
  const [open, setOpen] = useState(false);
  const [surface, setSurface] = useState('learning'); // 'study' | 'builder' | 'learning'
  const [history, setHistory] = useState([]);
  const [latestTurn, setLatestTurn] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [paused, setPaused] = useState(false);
  const [activeAction, setActiveAction] = useState(null);
  const [actionNotice, setActionNotice] = useState(null);

  // Voice remains disabled until the student explicitly enables it.
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [speechRate, setSpeechRate] = useState(1);
  const [voices, setVoices] = useState(() => getAvailableVoices());
  const [selectedVoiceUri, setSelectedVoiceUri] = useState(() => getDefaultVoice()?.voiceURI || '');
  const [audioState, setAudioState] = useState('idle'); // idle | loading | playing | paused | error
  const [audioMode, setAudioMode] = useState(null); // external | browser | null
  const [audioMessage, setAudioMessage] = useState(null);
  const [captions, setCaptions] = useState('');

  const surfaceRef = useRef({
    surface: 'learning',
    getContext: () => ({}),
    handlers: {},
  });
  const requestAbortRef = useRef(null);
  const audioAbortRef = useRef(null);
  const latestTurnIdRef = useRef(0);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return undefined;
    const syncVoices = () => {
      const list = getAvailableVoices();
      setVoices(list);
      setSelectedVoiceUri((prev) => {
        if (prev && list.some((v) => v.voiceURI === prev)) return prev;
        return getDefaultVoice(list)?.voiceURI || '';
      });
    };
    syncVoices();
    const synth = window.speechSynthesis;
    const prevHandler = synth.onvoiceschanged;
    synth.onvoiceschanged = syncVoices;
    return () => {
      if (synth.onvoiceschanged === syncVoices) {
        synth.onvoiceschanged = prevHandler || null;
      }
    };
  }, []);

  const stopAllAudio = useCallback(() => {
    audioAbortRef.current?.abort();
    audioAbortRef.current = null;
    stopAudio();
    stopSpeech();
    setAudioState('idle');
    setAudioMode(null);
  }, []);

  useEffect(() => {
    return () => {
      requestAbortRef.current?.abort();
      stopAllAudio();
    };
  }, [stopAllAudio]);

  const registerSurface = useCallback((nextSurface, getContext, handlers = {}) => {
    surfaceRef.current = { surface: nextSurface, getContext, handlers };
    setSurface(nextSurface);
    return () => {
      if (surfaceRef.current.getContext === getContext) {
        surfaceRef.current = { surface: 'learning', getContext: () => ({}), handlers: {} };
        setSurface('learning');
      }
    };
  }, []);

  const speakWithFallback = useCallback(
    async (text) => {
      const spoken = String(text || '').trim();
      if (!spoken) return;
      stopAllAudio();
      setCaptions(spoken);
      setAudioMessage(null);

      const chunks = segmentTextForSpeech(spoken, 900);
      if (!chunks.length) return;

      const controller = new AbortController();
      audioAbortRef.current = controller;
      setAudioState('loading');

      const playBlobAsync = (blob) =>
        new Promise((resolve, reject) => {
          playAudioBlob(blob, {
            playbackRate: speechRate,
            onStart: () => setAudioState('playing'),
            onPause: () => setAudioState('paused'),
            onResume: () => setAudioState('playing'),
            onEnd: () => resolve(),
            onError: (msg) => reject(new Error(msg || 'Generated audio playback failed.')),
          });
        });

      const timer = setTimeout(() => {
        if (!controller.signal.aborted) {
          controller.abort();
        }
      }, HOSTED_TTS_TIMEOUT_MS);

      try {
        const audioPayload = await speakTextApi({ text: chunks[0] }, controller.signal);
        clearTimeout(timer);
        if (controller.signal.aborted) return;
        setAudioMode('external');
        await playBlobAsync(audioPayload.blob);
        for (let i = 1; i < chunks.length; i += 1) {
          if (controller.signal.aborted) return;
          const nextPayload = await speakTextApi({ text: chunks[i] }, controller.signal);
          if (controller.signal.aborted) return;
          await playBlobAsync(nextPayload.blob);
        }
        if (!controller.signal.aborted) {
          setAudioState('idle');
          setAudioMode(null);
        }
      } catch (err) {
        clearTimeout(timer);
        // Never hang indefinitely on hosted TTS; fall back to browser speech synthesis.
        if (isVoiceSupported()) {
          setAudioMode('browser');
          setAudioMessage(
            err?.name === 'AbortError'
              ? 'Hosted voice timed out; switched to browser voice.'
              : 'Hosted voice unavailable; using browser voice fallback.'
          );
          speakText(spoken, {
            rate: speechRate,
            voiceURI: selectedVoiceUri,
            onStart: () => setAudioState('playing'),
            onEnd: () => {
              setAudioState('idle');
              setAudioMode(null);
            },
            onError: (msg) => {
              setAudioState('error');
              setAudioMode(null);
              setAudioMessage(msg || 'Browser voice fallback failed.');
            },
          });
        } else {
          setAudioState('error');
          setAudioMode(null);
          setAudioMessage('Audio playback is unavailable in this browser.');
        }
      }
    },
    [selectedVoiceUri, speechRate, stopAllAudio]
  );

  const sendTurn = useCallback(
    async ({ mode = 'ask', question = undefined, studentAnswer = undefined, level = 'standard', stepIndex = undefined } = {}) => {
      const { surface: activeSurface, getContext } = surfaceRef.current;
      const ctx = (typeof getContext === 'function' ? getContext() : {}) || {};

      requestAbortRef.current?.abort();
      const controller = new AbortController();
      requestAbortRef.current = controller;
      const turnId = latestTurnIdRef.current + 1;
      latestTurnIdRef.current = turnId;

      setLoading(true);
      setError(null);
      setPaused(false);
      setActionNotice(null);

      const historyPayload = history.slice(-6).map((item) => ({
        role: item.role,
        text: item.text.slice(0, 400),
      }));

      if (question) {
        setHistory((prev) => [...prev.slice(-11), { role: 'student', text: question }]);
      }

      try {
        const res = await tutorTurnApi(
          {
            surface: activeSurface,
            mode,
            circuitId: ctx.circuitId || undefined,
            circuitName: ctx.circuitName || undefined,
            inputs: ctx.inputs || {},
            nodes: ctx.nodes || [],
            wires: ctx.wires || [],
            sequentialState: ctx.sequentialState || {},
            simulationVersion: ctx.simulationVersion || undefined,
            selectedOperationId: ctx.selectedOperationId || undefined,
            stepIndex: stepIndex !== undefined ? stepIndex : ctx.stepIndex,
            question: question || undefined,
            studentAnswer: studentAnswer || undefined,
            level,
            history: historyPayload,
          },
          controller.signal
        );

        if (controller.signal.aborted || turnId !== latestTurnIdRef.current) {
          return null;
        }

        setLatestTurn(res);
        setCaptions(res.spokenScript || res.displayText || '');
        setHistory((prev) => [...prev.slice(-11), { role: 'tutor', text: res.displayText }]);

        if (voiceEnabled && res.spokenScript) {
          speakWithFallback(res.spokenScript);
        }
        return res;
      } catch (err) {
        if (controller.signal.aborted || err?.name === 'AbortError') return null;
        setError(err?.message || 'Tutor service is currently unavailable.');
        return null;
      } finally {
        if (turnId === latestTurnIdRef.current) {
          setLoading(false);
        }
      }
    },
    [history, speakWithFallback, voiceEnabled]
  );

  const performAction = useCallback(
    (action) => {
      if (paused) {
        setActionNotice('Tutor is paused. Resume before running tutor actions.');
        return { ok: false, reason: 'Tutor is paused.' };
      }
      const { surface: activeSurface, handlers } = surfaceRef.current;
      setActiveAction(action?.label || action?.type || 'action');
      const result = executeTutorAction(action, activeSurface, handlers);
      if (result.ok) {
        setActionNotice(`Executed: ${result.action.label}`);
      } else {
        setActionNotice(`Blocked: ${result.reason}`);
      }
      setActiveAction(null);
      return result;
    },
    [paused]
  );

  const interruptTutor = useCallback(
    (reason = 'Paused because you interacted with the circuit.') => {
      requestAbortRef.current?.abort();
      stopAllAudio();
      setLoading(false);
      setPaused(true);
      setActiveAction(null);
      setActionNotice(reason);
    },
    [stopAllAudio]
  );

  const pauseTutor = useCallback(() => {
    setPaused(true);
    if (audioMode === 'external') pauseAudio();
    else if (audioMode === 'browser') pauseSpeech();
    if (audioState === 'playing') setAudioState('paused');
  }, [audioMode, audioState]);

  const resumeTutor = useCallback(() => {
    setPaused(false);
    setActionNotice(null);
    if (audioMode === 'external') resumeAudio();
    else if (audioMode === 'browser') resumeSpeech();
    if (audioState === 'paused') setAudioState('playing');
  }, [audioMode, audioState]);

  const stopTutor = useCallback(() => {
    requestAbortRef.current?.abort();
    stopAllAudio();
    setLoading(false);
    setActiveAction(null);
    setPaused(false);
    setActionNotice('Tutor stopped.');
  }, [stopAllAudio]);

  const takeOver = useCallback(() => {
    interruptTutor('You have taken over control of the workspace.');
  }, [interruptTutor]);

  const clearHistory = useCallback(() => {
    stopAllAudio();
    setHistory([]);
    setLatestTurn(null);
    setCaptions('');
    setError(null);
    setActionNotice(null);
  }, [stopAllAudio]);

  const value = {
    open,
    setOpen,
    surface,
    history,
    latestTurn,
    loading,
    error,
    paused,
    activeAction,
    actionNotice,
    voiceEnabled,
    setVoiceEnabled: (next) => {
      const resolved = typeof next === 'function' ? next(voiceEnabled) : next;
      setVoiceEnabled(resolved);
      if (!resolved) {
        stopAllAudio();
      }
    },
    speechRate,
    setSpeechRate,
    voices,
    selectedVoiceUri,
    setSelectedVoiceUri,
    audioState,
    audioMode,
    audioMessage,
    captions,
    registerSurface,
    sendTurn,
    performAction,
    speakWithFallback,
    stopAllAudio,
    interruptTutor,
    pauseTutor,
    resumeTutor,
    stopTutor,
    takeOver,
    clearHistory,
  };

  return <TutorContext.Provider value={value}>{children}</TutorContext.Provider>;
}

export function useTutor() {
  return useContext(TutorContext);
}
