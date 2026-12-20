// SPDX-License-Identifier: Apache-2.0
import { useState } from 'react';
import {
  Hand,
  MessageSquare,
  Pause,
  Play,
  Send,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useTutor } from '../../context/TutorContext';
import { SPEECH_RATES, isVoiceSupported } from '../../utils/voiceEngine';

export default function TutorDock() {
  const tutor = useTutor();
  const [question, setQuestion] = useState('');

  if (!tutor || !tutor.open) return null;

  const {
    surface,
    history,
    latestTurn,
    loading,
    error,
    paused,
    activeAction,
    actionNotice,
    voiceEnabled,
    setVoiceEnabled,
    speechRate,
    setSpeechRate,
    voices,
    selectedVoiceUri,
    setSelectedVoiceUri,
    audioState,
    audioMode,
    audioMessage,
    captions,
    sendTurn,
    performAction,
    speakWithFallback,
    stopAllAudio,
    pauseTutor,
    resumeTutor,
    stopTutor,
    takeOver,
    clearHistory,
    setOpen,
  } = tutor;

  const handleAsk = async (e) => {
    e?.preventDefault();
    const q = question.trim();
    if (!q || loading) return;
    setQuestion('');
    await sendTurn({ mode: 'ask', question: q });
  };

  const handleAskWhy = async () => {
    if (loading) return;
    await sendTurn({ mode: 'live', question: 'Why does the circuit produce this output right now?' });
  };

  const handleSummary = async () => {
    if (loading) return;
    await sendTurn({ mode: 'summary' });
  };

  return (
    <aside
      className="tutor-dock"
      aria-label="LUMEN Unified Tutor"
      data-surface={surface}
    >
      <div className="tutor-dock-header">
        <div>
          <span className="eyebrow">Unified AI Tutor • {surface}</span>
          <h2>LUMEN Tutor</h2>
        </div>
        <button
          type="button"
          className="button button-small button-secondary"
          onClick={() => setOpen(false)}
          aria-label="Close tutor dock"
        >
          <X size={16} />
        </button>
      </div>

      <div className="tutor-dock-controls" role="group" aria-label="Tutor playback controls">
        <button
          type="button"
          className={`button button-small ${voiceEnabled ? 'button-primary' : 'button-secondary'}`}
          onClick={() => setVoiceEnabled((v) => !v)}
          aria-pressed={voiceEnabled}
          disabled={!isVoiceSupported()}
        >
          {voiceEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
          {voiceEnabled ? 'Voice On' : 'Voice Off'}
        </button>
        {paused ? (
          <button type="button" className="button button-small button-primary" onClick={resumeTutor}>
            <Play size={14} /> Resume
          </button>
        ) : (
          <button type="button" className="button button-small button-secondary" onClick={pauseTutor}>
            <Pause size={14} /> Pause
          </button>
        )}
        <button type="button" className="button button-small button-secondary" onClick={stopTutor}>
          <Square size={14} /> Stop
        </button>
        <button type="button" className="button button-small button-secondary" onClick={takeOver}>
          <Hand size={14} /> Take over
        </button>
        <button type="button" className="button button-small button-secondary" onClick={clearHistory}>
          <Trash2 size={14} /> Clear
        </button>
      </div>

      {voiceEnabled && (
        <div className="tutor-dock-voice-row">
          <div className="voice-speed-group" role="group" aria-label="Tutor speech speed">
            {SPEECH_RATES.map((rate) => (
              <button
                key={rate}
                type="button"
                className={`button button-small ${speechRate === rate ? 'button-primary' : 'button-secondary'}`}
                onClick={() => setSpeechRate(rate)}
                aria-pressed={speechRate === rate}
              >
                {rate}x
              </button>
            ))}
          </div>
          {voices.length > 0 && (
            <select
              aria-label="Tutor voice"
              value={selectedVoiceUri}
              onChange={(e) => setSelectedVoiceUri(e.target.value)}
              className="voice-select"
            >
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          )}
          {latestTurn?.spokenScript && (
            <button
              type="button"
              className="button button-small button-secondary"
              onClick={() =>
                audioState === 'playing' || audioState === 'loading'
                  ? stopAllAudio()
                  : speakWithFallback(latestTurn.spokenScript)
              }
            >
              {audioState === 'playing' || audioState === 'loading' ? 'Stop voice' : 'Listen'}
            </button>
          )}
        </div>
      )}

      {(activeAction || actionNotice) && (
        <div className="tutor-action-indicator" role="status" aria-live="polite">
          <span className="mono">
            {activeAction ? `ACTION: ${activeAction}` : actionNotice}
          </span>
        </div>
      )}

      <div className="tutor-captions-always" role="status" aria-live="polite" aria-label="Tutor captions">
        <span className="mono">
          CAPTIONS {audioState === 'playing' ? `(${audioMode || 'voice'})` : ''}
        </span>
        <p>{captions || 'Captions appear here when the tutor explains or speaks.'}</p>
      </div>

      {audioMessage && (
        <p className="voice-error-note" role="status">
          {audioMessage}
        </p>
      )}
      {error && (
        <p className="voice-error-note" role="alert">
          {error}
        </p>
      )}

      <div className="tutor-dock-quick">
        <button type="button" className="button button-small button-primary" onClick={handleAskWhy} disabled={loading}>
          <Sparkles size={14} /> Ask Why
        </button>
        <button type="button" className="button button-small button-secondary" onClick={handleSummary} disabled={loading}>
          Session Summary
        </button>
      </div>

      <div className="tutor-dock-history" aria-label="Tutor conversation history">
        {history.length === 0 ? (
          <p className="tutor-empty">
            <MessageSquare size={15} /> Ask a question or click Ask Why to start a verified explanation.
          </p>
        ) : (
          history.map((turn, idx) => (
            <div key={`${turn.role}-${idx}`} className={`tutor-msg is-${turn.role}`}>
              <strong className="mono">{turn.role === 'student' ? 'YOU' : 'TUTOR'}</strong>
              <p>{turn.text}</p>
            </div>
          ))
        )}
      </div>

      {latestTurn?.actions?.length > 0 && (
        <div className="tutor-dock-actions" aria-label="Suggested tutor actions">
          <span className="mono">SUGGESTED ACTIONS</span>
          <div className="tutor-action-list">
            {latestTurn.actions.map((action, idx) => (
              <button
                key={`${action.type}-${idx}`}
                type="button"
                className="button button-small button-secondary"
                onClick={() => performAction(action)}
                disabled={paused}
                title={action.reason}
              >
                {action.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {latestTurn?.followUp && (
        <p className="tutor-followup">
          <strong>Follow-up:</strong> {latestTurn.followUp}
        </p>
      )}

      <form className="tutor-dock-form" onSubmit={handleAsk}>
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask your tutor a question..."
          aria-label="Tutor question"
        />
        <button type="submit" className="button button-small button-primary" disabled={loading || !question.trim()}>
          <Send size={14} /> Send
        </button>
      </form>
    </aside>
  );
}
