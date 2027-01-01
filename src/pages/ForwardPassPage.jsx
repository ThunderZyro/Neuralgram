import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Network } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import ActivationLab from "../components/ActivationLab.jsx";
import CalculationPanel from "../components/CalculationPanel.jsx";
import ForwardPassCanvas from "../components/ForwardPassCanvas.jsx";
import ParameterEditor from "../components/ParameterEditor.jsx";
import PlaybackControls from "../components/PlaybackControls.jsx";
import NerdModePanel from "../components/NerdModePanel.jsx";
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
  const [activationFunction, setActivationFunction] = useState("relu");

  const model = useMemo(
    () => createForwardPass(architecture, parameters, activationFunction),
    [architecture, parameters, activationFunction]
  );
  const [stepIndex, setStepIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    setStepIndex(-1);
    setIsPlaying(false);
  }, [model]);

  const playbackDelay = settings.animationSpeed === "fast" ? 700 : settings.animationSpeed === "slow" ? 1500 : 1050;

  useEffect(() => {
    if (!isPlaying) return undefined;
    if (stepIndex >= model.steps.length - 1) {
      setIsPlaying(false);
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setStepIndex((current) => Math.min(current + 1, model.steps.length - 1));
    }, playbackDelay);
    return () => window.clearTimeout(timer);
  }, [isPlaying, stepIndex, model.steps.length, playbackDelay]);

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
    <main id="main-content" tabIndex={-1} className="main-content workspace-page">
      <div className="page-heading">
        <div>
          <h1 className="selectable-text">{settings.nerdMode ? <>Layerwise <span>Propagation.</span></> : <>Forward <span>Pass.</span></>}</h1>
          {settings.showExplanations && <p>Follow each weighted input through its sum, bias, and activation.</p>}
        </div>
        <span className="forward-shape-chip"><Network size={13} /> {networkShape}</span>
      </div>

      <div className="forward-meta-row">
        <span>{model.totalNeurons} neurons</span>
        <span>{model.connectionCount.toLocaleString()} connections</span>
        <span>{model.trainableParameterCount.toLocaleString()} trainable parameters</span>
      </div>

      {settings.nerdMode && (
        <NerdModePanel
          title="Vectorized forward propagation"
          description="The scalar neuron recurrence generalizes to a sequence of affine operators over finite-dimensional vector spaces. The implementation evaluates each destination unit from the preceding layer's activation vector."
        >
          <div className="nerd-equation-grid">
            <div className="nerd-equation-block">
              <span>Layer recurrence</span>
              <code>z⁽ˡ⁾ = W⁽ˡ⁾a⁽ˡ⁻¹⁾ + b⁽ˡ⁾</code>
              <p>For the current architecture, the layer-shape signature is [{networkShape}].</p>
            </div>
            <div className="nerd-equation-block">
              <span>Nonlinear transformation</span>
              <code>a⁽ˡ⁾ = φ(z⁽ˡ⁾), &nbsp; φ = {activationFunction}</code>
              <p>The selected activation is applied component-wise to each pre-activation coordinate.</p>
            </div>
            <div className="nerd-equation-block">
              <span>Affine operator dimensions</span>
              <code>W⁽ˡ⁾ ∈ ℝ^(nₗ × nₗ₋₁)</code>
              <p>Every matrix multiplication maps the previous representation into the dimensionality of the destination layer.</p>
            </div>
            <div className="nerd-equation-block">
              <span>Computational graph cardinality</span>
              <code>|V| = {model.totalNeurons}; &nbsp; |E| = {model.connectionCount}</code>
              <p>The current graph contains {model.steps.length} neuron evaluations and {model.trainableParameterCount.toLocaleString()} trainable scalar parameters.</p>
            </div>
          </div>
          <p className="nerd-panel-footnote">The forward operator is a deterministic composition f = fᴸ ∘ … ∘ f¹, where each fˡ(a) = φ(W⁽ˡ⁾a + b⁽ˡ⁾). The playback controls expose the sequential evaluation of this computational graph.</p>
        </NerdModePanel>
      )}

      <ActivationLab
        activation={activationFunction}
        onActivationChange={setActivationFunction}
      />

      <ParameterEditor
        model={model}
        parameters={parameters}
        onInputChange={updateInput}
        onWeightChange={updateWeight}
        onBiasChange={updateBias}
        onReset={resetParameters}
        onRandomize={randomizeParameters}
        showExplanations={settings.showExplanations}
      />

      <section className="forward-layout">
        <div className="canvas-card forward-canvas-card">
          <div className="card-heading forward-canvas-heading">
            <h2>{settings.nerdMode ? "Computational Graph" : "Network"}</h2>
            <span className="forward-status" aria-live="polite">{complete ? "Complete" : isPlaying ? "Playing" : "Paused"}</span>
          </div>
          <ForwardPassCanvas
            model={model}
            layerValues={layerValues}
            activeStep={activeStep}
            showLabels={settings.showDiagramLabels}
            animationIntensity={settings.animationIntensity}
            animationSpeed={settings.animationSpeed}
          />
          <div className="forward-canvas-legend">
            <span><i className="forward-dot input" /> Input</span>
            <span><i className="forward-dot computed" /> Calculated</span>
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
            showExplanations={settings.showExplanations}
          />
        </div>

        <aside className="forward-side">
          <CalculationPanel
            model={model}
            activeStep={activeStep}
            completedSteps={completedSteps}
            defaultMode={settings.defaultExplanation}
            showExplanations={settings.showExplanations}
          />
          <Link className="back-link" to="/learn/architecture"><ArrowLeft size={14} /> Architecture</Link>
        </aside>
      </section>
    </main>
  );
}
