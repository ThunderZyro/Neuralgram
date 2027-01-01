import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Network } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import CalculationPanel from "../components/CalculationPanel.jsx";
import ForwardPassCanvas from "../components/ForwardPassCanvas.jsx";
import ParameterEditor from "../components/ParameterEditor.jsx";
import PlaybackControls from "../components/PlaybackControls.jsx";
import { useThemeSettings } from "../context/ThemeContext.jsx";
import {
  createDefaultParameters,
  createForwardPass,
  getVisibleLayerValues,
  normalizeArchitecture,
} from "../utils/forwardPass.js";

const DEFAULT_NETWORK = { inputCount: 3, hiddenSizes: [3, 3], outputCount: 2 };

export default function ForwardPassPage() {
  const location = useLocation();
  const { settings } = useThemeSettings();
  const architecture = useMemo(
    () => normalizeArchitecture(location.state?.architecture ?? DEFAULT_NETWORK),
    [location.state]
  );
  const architectureKey = JSON.stringify(architecture);
  const defaultParameters = useMemo(() => createDefaultParameters(architecture), [architecture]);
  const [parameterState, setParameterState] = useState(null);
  const parameters = parameterState?.architectureKey === architectureKey
    ? parameterState.value
    : defaultParameters;
  const model = useMemo(
    () => createForwardPass(architecture, parameters),
    [architecture, parameters]
  );
  const [stepIndex, setStepIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    setStepIndex(-1);
    setIsPlaying(false);
  }, [model]);

  useEffect(() => {
    if (!isPlaying) return undefined;
    if (stepIndex >= model.steps.length - 1) {
      setIsPlaying(false);
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setStepIndex((current) => Math.min(current + 1, model.steps.length - 1));
    }, 1050);

    return () => window.clearTimeout(timer);
  }, [isPlaying, stepIndex, model.steps.length]);

  const completedSteps = Math.max(0, Math.min(model.steps.length, stepIndex + 1));
  const activeStep = model.steps[stepIndex] ?? null;
  const layerValues = useMemo(
    () => getVisibleLayerValues(model, completedSteps),
    [model, completedSteps]
  );
  const complete = completedSteps === model.steps.length;
  const networkShape = [model.architecture.inputCount, ...model.architecture.hiddenSizes, model.architecture.outputCount].join(" → ");

  const saveParameters = (nextParameters) => {
    setIsPlaying(false);
    setStepIndex(-1);
    setParameterState({ architectureKey, value: nextParameters });
  };

  const updateInput = (inputIndex, value) => {
    const nextParameters = {
      ...parameters,
      inputValues: parameters.inputValues.map((current, index) => index === inputIndex ? value : current),
    };
    saveParameters(nextParameters);
  };

  const updateWeight = (layerIndex, neuronIndex, sourceIndex, value) => {
    const nextWeights = parameters.weights.map((layer) => layer.map((neuron) => [...neuron]));
    nextWeights[layerIndex][neuronIndex][sourceIndex] = value;
    saveParameters({ ...parameters, weights: nextWeights });
  };

  const updateBias = (layerIndex, neuronIndex, value) => {
    const nextBiases = parameters.biases.map((layer) => [...layer]);
    nextBiases[layerIndex][neuronIndex] = value;
    saveParameters({ ...parameters, biases: nextBiases });
  };

  const resetParameters = () => saveParameters(defaultParameters);
  const randomizeParameters = () => saveParameters(createDefaultParameters(architecture));

  const previous = () => {
    setIsPlaying(false);
    setStepIndex((current) => Math.max(-1, current - 1));
  };
  const next = () => {
    setIsPlaying(false);
    setStepIndex((current) => Math.min(model.steps.length - 1, current + 1));
  };
  const reset = () => {
    setIsPlaying(false);
    setStepIndex(-1);
  };
  const togglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (complete) setStepIndex(-1);
    setIsPlaying(true);
  };

  return (
    <main className="main-content workspace-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow"><span className="eyebrow-line" /> MODULE 03</span>
          <h1>Forward <span>Pass.</span></h1>
          <p>Watch every incoming value add to the neuron before it activates.</p>
        </div>
        <span className="version-chip">V0.5.1</span>
      </div>

      <section className="forward-summary-bar">
        <div><Network size={15} /><span>NETWORK</span><strong>{networkShape}</strong></div>
        <div><span>NEURONS</span><strong>{model.totalNeurons}</strong></div>
        <div><span>CONNECTIONS</span><strong>{model.connectionCount.toLocaleString()}</strong></div>
      </section>

      <ParameterEditor
        model={model}
        parameters={parameters}
        onInputChange={updateInput}
        onWeightChange={updateWeight}
        onBiasChange={updateBias}
        onReset={resetParameters}
        onRandomize={randomizeParameters}
      />

      <section className="forward-layout">
        <div className="canvas-card forward-canvas-card">
          <div className="card-heading">
            <div><span className="panel-label">LIVE SIMULATION</span><h2>Signal propagation</h2></div>
            <span className="live-mark"><i /> {complete ? "COMPLETE" : isPlaying ? "RUNNING" : "READY"}</span>
          </div>
          <ForwardPassCanvas
            model={model}
            layerValues={layerValues}
            activeStep={activeStep}
            showLabels={settings.showDiagramLabels}
            animationIntensity={settings.animationIntensity}
          />
          <div className="forward-canvas-legend">
            <span><i className="forward-dot input" /> Input value</span>
            <span><i className="forward-dot computed" /> Calculated activation</span>
            <span><i className="forward-dot pending" /> Waiting</span>
          </div>
          <PlaybackControls
            stepIndex={stepIndex}
            totalSteps={model.steps.length}
            completedSteps={completedSteps}
            isPlaying={isPlaying}
            onPrevious={previous}
            onNext={next}
            onTogglePlay={togglePlay}
            onReset={reset}
          />
        </div>

        <aside className="forward-side">
          <CalculationPanel model={model} activeStep={activeStep} completedSteps={completedSteps} />
          <Link className="back-link" to="/learn/architecture"><ArrowLeft size={14} /> Back to architecture</Link>
        </aside>
      </section>

      <footer className="footer">
        <span className="footer-brand">NEURALGRAM / FORWARD PASS</span>
        <span>{completedSteps} of {model.steps.length} neurons calculated</span>
        <span>{complete ? "Forward pass complete" : "ReLU activation"}</span>
      </footer>
    </main>
  );
}
