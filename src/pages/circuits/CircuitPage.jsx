import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import WorkspaceLayout from '../../layouts/WorkspaceLayout';
import NotFoundPage from '../workspace/NotFoundPage';
import CircuitDiagram from '../../components/CircuitDiagram';
import CircuitToolbar from '../../components/circuits/CircuitToolbar';
import CircuitControlsBar from '../../components/circuits/CircuitControlsBar';
import CircuitLearningTabs from '../../components/circuits/CircuitLearningTabs';
import PredictionResultStrip from '../../components/circuits/PredictionResultStrip';
import StepLearningPanel from '../../components/circuits/StepLearningPanel';
import InstructorPanel from '../../components/circuits/InstructorPanel';
import { circuits, getCircuit } from '../../data';
import { defaultInputs } from '../../circuitEngine';
import { useCircuitSimulation } from '../../hooks/useCircuitSimulation';
import { useInstructorLesson } from '../../hooks/useInstructorLesson';
import { useTutor } from '../../context/TutorContext';
import { askWhyApi, isFallbackEligibleError } from '../../services/api';
import { stopSpeech } from '../../utils/voiceEngine';
import { buildCircuitShareUrl } from '../../utils/circuitUrlParams';
import { comparePrediction } from '../../utils/predictionCompare';

export default function CircuitPage() {
  const { circuitId } = useParams();
  const navigate = useNavigate();
  const circuit = getCircuit(circuitId);

  const {
    inputs,
    urlError,
    result,
    loading,
    error,
    applyInputs,
    executeSimulation,
    toggleBit,
    toggleNibbleBit,
    cycleOperation,
  } = useCircuitSimulation(circuit, circuitId);

  const instructor = useInstructorLesson(circuit, result);
  const tutor = useTutor();

  const [prediction, setPrediction] = useState({});
  const [predictionStatus, setPredictionStatus] = useState(null);
  const [stepIndex, setStepIndex] = useState(-1);
  const [activeTab, setActiveTab] = useState('theory');
  const [askWhyLoading, setAskWhyLoading] = useState(false);
  const [askWhyResult, setAskWhyResult] = useState(null);
  const [askWhyHistory, setAskWhyHistory] = useState([]);
  const [shareStatus, setShareStatus] = useState(null);

  useEffect(() => {
    if (!circuit) return;
    setPrediction({});
    setPredictionStatus(null);
    setStepIndex(-1);
    setActiveTab('theory');
    setAskWhyResult(null);
    setAskWhyHistory([]);
    setShareStatus(null);
  }, [circuit?.id]);

  useEffect(() => {
    if (!circuit || urlError) return undefined;
    const controller = new AbortController();
    setPredictionStatus(null);
    setStepIndex(-1);
    setAskWhyResult(null);
    setShareStatus(null);
    instructor.resetLessonProgress();
    executeSimulation(inputs, controller.signal);
    return () => controller.abort();
  }, [circuit?.id, inputs, urlError]);

  if (!circuit) {
    return (
      <WorkspaceLayout>
        <NotFoundPage />
      </WorkspaceLayout>
    );
  }

  const index = circuits.findIndex((item) => item.id === circuit.id);
  const prev = circuits[(index + circuits.length - 1) % circuits.length];
  const next = circuits[(index + 1) % circuits.length];
  const operationMap = result?.operationMap || [];

  const resetAll = () => {
    applyInputs({ ...defaultInputs[circuit.id] });
    setPrediction({});
    setPredictionStatus(null);
    setStepIndex(-1);
  };

  const handleRunCircuit = async () => {
    const simResult = await executeSimulation(inputs, undefined);
    if (simResult) {
      setPredictionStatus(comparePrediction(circuit, prediction, simResult));
    }
  };

  const handleAskWhy = async (questionText) => {
    if (!circuit || !result) return;
    stopSpeech();
    const trimmedQuestion = typeof questionText === 'string' ? questionText.trim() : '';
    const recentHistory = askWhyHistory.slice(-6);
    setAskWhyLoading(true);
    try {
      const response = await askWhyApi({
        circuitId: circuit.id,
        inputs,
        selectedOperationId: highlightedOperation?.operationId || undefined,
        question: trimmedQuestion || undefined,
        history: recentHistory.length ? recentHistory : undefined,
      });
      setAskWhyResult(response);
      setAskWhyHistory((prevHistory) => {
        const nextTurns = trimmedQuestion
          ? [...prevHistory, { role: 'student', text: trimmedQuestion }, { role: 'tutor', text: response.explanation }]
          : [...prevHistory, { role: 'tutor', text: response.explanation }];
        return nextTurns.slice(-6);
      });
    } catch (err) {
      if (isFallbackEligibleError(err)) {
        const fallback = {
          source: 'deterministic-fallback',
          provider: 'deterministic',
          explanation: `${circuit.name}: ${circuit.rule}. ${circuit.why}`,
          hint: `Inspect the active inputs and intermediate steps for ${circuit.name}.`,
          followUpQuestion: 'What happens if you toggle one input bit?',
        };
        setAskWhyResult(fallback);
        setAskWhyHistory((prevHistory) => {
          const nextTurns = trimmedQuestion
            ? [...prevHistory, { role: 'student', text: trimmedQuestion }, { role: 'tutor', text: fallback.explanation }]
            : [...prevHistory, { role: 'tutor', text: fallback.explanation }];
          return nextTurns.slice(-6);
        });
      }
    } finally {
      setAskWhyLoading(false);
    }
  };

  const handleStartInstructor = (mode) => {
    setStepIndex(-1);
    instructor.startInstructor(mode);
  };

  const handleCopyLink = async () => {
    if (!circuit) return;
    const shareUrl = buildCircuitShareUrl(circuit.id, inputs);
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard unavailable');
      }
      await navigator.clipboard.writeText(shareUrl);
      setShareStatus({ copied: true, message: 'Share link copied to clipboard.' });
    } catch {
      setShareStatus({
        copied: false,
        message: `Clipboard unavailable — copy link manually: ${shareUrl}`,
      });
    }
  };

  const highlightedOperation =
    instructor.activeOperation ||
    (stepIndex >= 0 && stepIndex < operationMap.length ? operationMap[stepIndex] : null);

  useEffect(() => {
    if (!tutor || !circuit) return undefined;
    return tutor.registerSurface(
      'study',
      () => ({
        circuitId: circuit.id,
        circuitName: circuit.name,
        inputs,
        stepIndex: stepIndex >= 0 ? stepIndex : undefined,
        selectedOperationId: highlightedOperation?.operationId || undefined,
      }),
      {
        setInputs: (p) => {
          applyInputs({ ...inputs, ...(p?.inputs || {}) });
        },
        run: () => {
          executeSimulation(inputs, undefined);
        },
        highlightStep: (p) => {
          if (Number.isInteger(p?.stepIndex) && p.stepIndex >= 0 && p.stepIndex < operationMap.length) {
            setStepIndex(p.stepIndex);
          } else if (p?.operationId) {
            const idx = operationMap.findIndex((op) => op.operationId === p.operationId);
            if (idx >= 0) setStepIndex(idx);
          }
        },
        openTab: (p) => {
          if (p?.tab) setActiveTab(p.tab);
        },
        goToCircuit: (p) => {
          if (p?.circuitId) navigate(`/app/circuit/${p.circuitId}`);
        },
        askPrediction: (p) => {
          if (p?.prompt) {
            setPredictionStatus({
              matched: false,
              message: `Prediction prompt: ${p.prompt}`,
            });
          }
        },
      }
    );
  }, [
    tutor,
    circuit,
    inputs,
    stepIndex,
    highlightedOperation,
    operationMap,
    applyInputs,
    executeSimulation,
    navigate,
  ]);

  return (
    <WorkspaceLayout>
      <main className="simulator-page">
        <CircuitToolbar
          circuit={circuit}
          index={index}
          total={circuits.length}
          prevId={prev.id}
          nextId={next.id}
          instructorMode={instructor.instructorMode}
          onNavigateCircuit={(id) => navigate(`/app/circuit/${id}`)}
          onStartInstructor={handleStartInstructor}
          onCopyLink={handleCopyLink}
          shareStatus={shareStatus}
        />

        <InstructorPanel
          mode={instructor.instructorMode}
          lesson={instructor.lesson}
          result={result}
          phase={instructor.instructorPhase}
          stepIndex={instructor.instructorStepIndex}
          isPaused={instructor.isPaused}
          voiceEnabled={instructor.voiceEnabled}
          onToggleVoice={() => instructor.setVoiceEnabled((v) => !v)}
          onSwitchMode={instructor.startInstructor}
          onPause={() => instructor.setIsPaused(true)}
          onResume={() => instructor.setIsPaused(false)}
          onReplay={instructor.resetLessonProgress}
          onPrev={instructor.prevInstructor}
          onNext={instructor.advanceInstructor}
          onStop={instructor.stopInstructor}
        />

        {error && (
          <div className="status-banner is-error" role="alert">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <CircuitControlsBar
          circuit={circuit}
          inputs={inputs}
          setInputs={applyInputs}
          onReset={resetAll}
        />

        <section className="simulator-stage-hero" aria-label="Interactive circuit schematic">
          <CircuitDiagram
            circuit={circuit}
            result={result}
            highlightedOperation={highlightedOperation}
            onToggleBit={toggleBit}
            onToggleNibbleBit={toggleNibbleBit}
            onCycleOperation={cycleOperation}
          />
          <StepLearningPanel
            operationMap={operationMap}
            stepIndex={stepIndex}
            onStartOrNext={() =>
              setStepIndex((i) => (i < 0 ? 0 : Math.min(operationMap.length - 1, i + 1)))
            }
            onPrev={() => setStepIndex((i) => Math.max(0, i - 1))}
            onReplay={() => setStepIndex(0)}
            onReset={() => setStepIndex(-1)}
          />
        </section>

        <PredictionResultStrip
          circuit={circuit}
          result={result}
          prediction={prediction}
          setPrediction={setPrediction}
          predictionStatus={predictionStatus}
          loading={loading}
          onRunCircuit={handleRunCircuit}
          onAskWhy={handleAskWhy}
          askWhyLoading={askWhyLoading}
          askWhyResult={askWhyResult}
          askWhyHistory={askWhyHistory}
        />

        <CircuitLearningTabs
          circuit={circuit}
          inputs={inputs}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onSelectRow={(rowInput) => applyInputs({ ...rowInput })}
          onCheckChallenge={() => executeSimulation(inputs, undefined)}
        />
      </main>
    </WorkspaceLayout>
  );
}
