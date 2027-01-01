import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check, RotateCcw } from "lucide-react";
import { useThemeSettings } from "../context/ThemeContext.jsx";
import NerdModePanel from "../components/NerdModePanel.jsx";
import {
  applyBackpropagationStep,
  calculateBackpropagation,
  createDefaultBackpropParameters,
} from "../utils/backpropagation.js";
import "../backprop.css";

const format = (value, digits = 4) =>
  Number.isFinite(value) ? Number(value).toFixed(digits) : "—";

function makeSteps(layers) {
  return [
    ...layers.map((layer) => ({
      kind: "forward",
      layerIndex: layer.index,
      title: "Forward · " + layer.label,
      description: "Calculate weighted sums, add each bias, then apply the activation function.",
    })),
    ...[...layers].reverse().map((layer) => ({
      kind: "backward",
      layerIndex: layer.index,
      title: "Backward · " + layer.label,
      description: "Apply the chain rule to calculate each neuron's error signal and parameter gradients.",
    })),
  ];
}

function LayerCard({
  label,
  kind,
  values,
  gradients,
  layerIndex,
  forwardVisible,
  backwardVisible,
  selectedNeuron,
  onSelectNeuron,
}) {
  return (
    <section className={"bp-layer-card " + kind}>
      <div className="bp-layer-heading">
        <strong>{label}</strong>
        <span>{kind === "input" ? "INPUT" : kind === "output" ? "OUTPUT" : "HIDDEN"}</span>
      </div>
      <div className="bp-node-list">
        {values.map((value, index) => {
          const selected = selectedNeuron?.layerIndex === layerIndex &&
            selectedNeuron?.neuronIndex === index;
          return kind === "input" ? (
            <div className="bp-node input-node" key={index}>
              <strong>x{index + 1}</strong>
              <span>a = {format(value, 3)}</span>
            </div>
          ) : (
            <button
              className={"bp-node" + (selected ? " selected" : "")}
              type="button"
              key={index}
              onClick={() => onSelectNeuron({ layerIndex, neuronIndex: index })}
              aria-pressed={selected}
            >
              <strong>N{index + 1}</strong>
              <span>a = {forwardVisible ? format(value, 3) : "pending"}</span>
              <small>{backwardVisible ? "δ " + format(gradients.neurons[index].delta, 3) : "δ pending"}</small>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default function BackpropagationPage() {
  const { settings } = useThemeSettings();
  const [parameters, setParameters] = useState(() => createDefaultBackpropParameters());
  const [activation, setActivation] = useState("tanh");
  const [selectedNeuron, setSelectedNeuron] = useState({ layerIndex: 2, neuronIndex: 0 });
  const [stepIndex, setStepIndex] = useState(0);
  const [learningRate, setLearningRate] = useState(0.1);
  const [updateNotice, setUpdateNotice] = useState("");

  const model = useMemo(
    () => calculateBackpropagation(parameters, activation),
    [parameters, activation]
  );
  const steps = useMemo(() => makeSteps(model.layers), [model.layers]);
  const currentStep = steps[stepIndex];
  const backwardStarted = currentStep.kind === "backward";
  const allForwardVisible = backwardStarted;
  const forwardLayerVisible = (layerIndex) =>
    allForwardVisible || layerIndex <= currentStep.layerIndex;
  const backwardLayerVisible = (layerIndex) =>
    backwardStarted && layerIndex >= currentStep.layerIndex;

  const safeSelection = model.layers[selectedNeuron.layerIndex]?.neurons[selectedNeuron.neuronIndex]
    ? selectedNeuron
    : { layerIndex: model.layers.length - 1, neuronIndex: 0 };
  const selectedLayer = model.layers[safeSelection.layerIndex];
  const selectedCalculation = selectedLayer.neurons[safeSelection.neuronIndex];
  const gradientsVisible = backwardLayerVisible(safeSelection.layerIndex);
  const previousActivations = model.activations[safeSelection.layerIndex];

  const updateParameter = (change) => {
    setParameters((current) => {
      const next = {
        inputs: [...current.inputs],
        targets: [...current.targets],
        weights: current.weights.map((layer) => layer.map((neuron) => [...neuron])),
        biases: current.biases.map((layer) => [...layer]),
      };
      change(next);
      return next;
    });
    setStepIndex(0);
    setUpdateNotice("");
  };

  const updateInput = (index, value) => updateParameter((next) => {
    next.inputs[index] = value;
  });

  const updateWeight = (sourceIndex, value) => updateParameter((next) => {
    next.weights[safeSelection.layerIndex][safeSelection.neuronIndex][sourceIndex] = value;
  });

  const resetParameters = () => {
    setParameters(createDefaultBackpropParameters());
    setActivation("tanh");
    setSelectedNeuron({ layerIndex: 2, neuronIndex: 0 });
    setStepIndex(0);
    setLearningRate(0.1);
    setUpdateNotice("");
  };

  const applyUpdate = () => {
    const nextParameters = applyBackpropagationStep(parameters, model, learningRate);
    const nextModel = calculateBackpropagation(nextParameters, activation);
    setParameters(nextParameters);
    setStepIndex(steps.length - 1);
    setUpdateNotice(
      "Loss " + format(model.loss, 5) + " → " + format(nextModel.loss, 5) +
      (nextModel.loss < model.loss ? " · decreased" : nextModel.loss > model.loss ? " · increased" : " · unchanged")
    );
  };

  const inputLayer = {
    label: "Input",
    kind: "input",
    values: model.parameters.inputs,
  };
  const gradientsReady = backwardStarted && stepIndex === steps.length - 1;

  return (
    <main id="main-content" tabIndex={-1} className="main-content workspace-page backprop-page">
      <div className="page-heading">
        <div>
          <h1 className="selectable-text">{settings.nerdMode ? <>Reverse-Mode <span>Differentiation.</span></> : <>Backpropagation <span>Explorer.</span></>}</h1>
          {settings.showExplanations && (
            <p>Follow the forward calculations, then trace the loss gradients back through every layer.</p>
          )}
        </div>
        <span className="bp-shape-chip">2 → 3 → 2 → 1</span>
      </div>

      <section className="bp-toolbar">
        <label className="training-field">
          <span>Activation</span>
          <select value={activation} onChange={(event) => {
            setActivation(event.currentTarget.value);
            setStepIndex(0);
            setUpdateNotice("");
          }}>
            <option value="relu">ReLU</option>
            <option value="sigmoid">Sigmoid</option>
            <option value="tanh">Tanh</option>
          </select>
        </label>
        {model.parameters.inputs.map((value, index) => (
          <label className="training-field" key={"input-" + index}>
            <span>Input x{index + 1}</span>
            <input
              type="number"
              min="-3"
              max="3"
              step="0.1"
              value={value}
              onChange={(event) => updateInput(index, Number(event.currentTarget.value))}
            />
          </label>
        ))}
        <label className="training-field">
          <span>Target y</span>
          <input
            type="number"
            min="-5"
            max="5"
            step="0.1"
            value={model.parameters.targets[0]}
            onChange={(event) => updateParameter((next) => {
              next.targets[0] = Number(event.currentTarget.value);
            })}
          />
        </label>
        <div className="bp-loss-readout">
          <span>{settings.nerdMode ? "Scalar objective J(θ)" : "Mean squared error"}</span>
          <strong>{format(model.loss, 5)}</strong>
        </div>
      </section>

      <section className="bp-card bp-network-card">
        <div className="bp-card-heading">
          <div>
            <span className="panel-label">NETWORK FLOW</span>
            <h2>{settings.nerdMode ? "Primal Activations & Adjoint Gradients" : "Activations and gradients"}</h2>
          </div>
          <span className="bp-progress">{stepIndex + 1} / {steps.length}</span>
        </div>

        <div className="bp-network-scroll">
          <div className="bp-network">
            <LayerCard
              {...inputLayer}
              forwardVisible
              backwardVisible={false}
              gradients={null}
              selectedNeuron={safeSelection}
              onSelectNeuron={setSelectedNeuron}
            />
            {model.layers.map((layer, index) => (
              <div className="bp-layer-group" key={layer.index}>
                <span className="bp-layer-arrow" aria-hidden="true">→</span>
                <LayerCard
                  label={layer.label}
                  kind={layer.kind}
                  values={model.activations[index + 1]}
                  gradients={layer}
                  layerIndex={index}
                  forwardVisible={forwardLayerVisible(index)}
                  backwardVisible={backwardLayerVisible(index)}
                  selectedNeuron={safeSelection}
                  onSelectNeuron={setSelectedNeuron}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="bp-step-panel">
          <div>
            <span className="panel-label">CURRENT CALCULATION</span>
            <strong>{currentStep.title}</strong>
            <p>{currentStep.description}</p>
          </div>
          <div className="bp-step-actions">
            <button type="button" className="training-button" onClick={() => setStepIndex(0)} disabled={stepIndex === 0}>
              <RotateCcw size={13} /> Restart
            </button>
            <button type="button" className="training-button" onClick={() => setStepIndex(Math.max(0, stepIndex - 1))} disabled={stepIndex === 0}>
              <ArrowLeft size={13} /> Previous
            </button>
            <button type="button" className="training-button primary" onClick={() => setStepIndex(Math.min(steps.length - 1, stepIndex + 1))} disabled={stepIndex === steps.length - 1}>
              Next <ArrowRight size={13} />
            </button>
          </div>
        </div>

        <div className="bp-quick-actions">
          <button type="button" className="bp-text-button" onClick={() => setStepIndex(model.layers.length - 1)}>Show forward pass</button>
          <button type="button" className="bp-text-button" onClick={() => setStepIndex(model.layers.length)}>Start backpropagation</button>
          <button type="button" className="bp-text-button" onClick={() => setStepIndex(steps.length - 1)}>Show all gradients</button>
        </div>
      </section>

      <section className="bp-inspector-layout">
        <article className="bp-card bp-inspector-card">
          <div className="bp-card-heading">
            <div>
              <span className="panel-label">NEURON INSPECTOR</span>
              <h2>{selectedLayer.label} · Neuron {safeSelection.neuronIndex + 1}</h2>
            </div>
            <span className="bp-node-role">{selectedLayer.kind.toUpperCase()}</span>
          </div>

          <div className="bp-stat-grid">
            <div><span>Pre-activation z</span><strong>{forwardLayerVisible(safeSelection.layerIndex) ? format(selectedCalculation.z) : "—"}</strong></div>
            <div><span>Activation a</span><strong>{forwardLayerVisible(safeSelection.layerIndex) ? format(selectedCalculation.activation) : "—"}</strong></div>
            <div><span>Activation derivative</span><strong>{forwardLayerVisible(safeSelection.layerIndex) ? format(selectedCalculation.derivative) : "—"}</strong></div>
            <div><span>∂L / ∂a</span><strong>{gradientsVisible ? format(selectedCalculation.gradientActivation) : "—"}</strong></div>
            <div><span>δ = ∂L / ∂z</span><strong>{gradientsVisible ? format(selectedCalculation.delta) : "—"}</strong></div>
            <div><span>∂L / ∂b</span><strong>{gradientsVisible ? format(selectedCalculation.biasGradient) : "—"}</strong></div>
          </div>

          <div className="bp-weights-heading">
            <h3>Incoming connections</h3>
            <span>∂L / ∂w = δ × previous activation</span>
          </div>
          <div className="bp-weight-list">
            {selectedCalculation.weightGradients.map((gradient, sourceIndex) => (
              <div className="bp-weight-row" key={sourceIndex}>
                <div className="bp-weight-source">
                  <strong>{selectedLayer.label} N{safeSelection.neuronIndex + 1} ← {selectedLayer.index === 0 ? "Input" : model.layers[selectedLayer.index - 1].label} N{sourceIndex + 1}</strong>
                  <span>Previous activation: {format(previousActivations[sourceIndex], 4)}</span>
                </div>
                <label className="bp-weight-editor">
                  <span>Weight</span>
                  <input
                    type="number"
                    min="-5"
                    max="5"
                    step="0.05"
                    value={model.parameters.weights[safeSelection.layerIndex][safeSelection.neuronIndex][sourceIndex]}
                    onChange={(event) => updateWeight(sourceIndex, Number(event.currentTarget.value))}
                  />
                </label>
                <div className="bp-gradient-value">
                  <span>∂L / ∂w</span>
                  <strong>{gradientsVisible ? format(gradient) : "—"}</strong>
                </div>
              </div>
            ))}
          </div>

          <div className="bp-bias-row">
            <label className="bp-weight-editor">
              <span>Bias</span>
              <input
                type="number"
                min="-5"
                max="5"
                step="0.05"
                value={model.parameters.biases[safeSelection.layerIndex][safeSelection.neuronIndex]}
                onChange={(event) => updateParameter((next) => {
                  next.biases[safeSelection.layerIndex][safeSelection.neuronIndex] = Number(event.currentTarget.value);
                })}
              />
            </label>
            <div className="bp-gradient-value">
              <span>∂L / ∂b</span>
              <strong>{gradientsVisible ? format(selectedCalculation.biasGradient) : "—"}</strong>
            </div>
          </div>

          <p className="bp-inspector-note">
            Select a neuron in the network to inspect its incoming weights and their gradients.
          </p>
        </article>

        <aside className="bp-card bp-update-card">
          <span className="panel-label">ONE UPDATE</span>
          <h2>{settings.nerdMode ? "Parameter-space update" : "Gradient descent"}</h2>
          <label className="training-field">
            <span>Learning rate</span>
            <input
              type="number"
              min="0.001"
              max="1"
              step="0.001"
              value={learningRate}
              onChange={(event) => setLearningRate(Math.min(1, Math.max(0.001, Number(event.currentTarget.value) || 0.001)))}
            />
          </label>
          <button type="button" className="training-button primary bp-update-button" onClick={applyUpdate} disabled={!gradientsReady}>
            <Check size={14} /> Apply one update
          </button>
          {!gradientsReady && <p className="bp-update-help">Finish the backward steps to apply the gradients.</p>}
          {updateNotice && <p className="bp-update-notice" role="status">{updateNotice}</p>}
          <button type="button" className="training-button bp-reset-button" onClick={resetParameters}>
            <RotateCcw size={13} /> Reset parameters
          </button>
          {settings.showExplanations && (
            <div className="bp-formula-note">
              <strong>Chain rule</strong>
              <code>δ = (∂L / ∂a) × f′(z)</code>
              <code>∂L / ∂w = δ × a(previous)</code>
              <code>∂L / ∂b = δ</code>
              <p>Hidden-layer gradients combine the next layer's deltas and connection weights. The loss uses one input-target example.</p>
            </div>
          )}
        </aside>
      </section>
      {settings.nerdMode && (
        <NerdModePanel
          title="Reverse-mode automatic differentiation and adjoint propagation"
          description="Backpropagation is reverse-mode differentiation over a directed acyclic computational graph. The forward sweep caches primal activations; the reverse sweep propagates adjoint sensitivities by repeated application of the multivariate chain rule."
        >
          <div className="nerd-equation-grid">
            <div className="nerd-equation-block">
              <span>Forward recurrence</span>
              <code>z⁽ˡ⁾ = W⁽ˡ⁾a⁽ˡ⁻¹⁾ + b⁽ˡ⁾; &nbsp; a⁽ˡ⁾ = φ(z⁽ˡ⁾)</code>
              <p>The fixed topology is 2 → 3 → 2 → 1, and the evaluated scalar objective is L = {format(model.loss, 7)}.</p>
            </div>
            <div className="nerd-equation-block">
              <span>Output adjoint initialization</span>
              <code>∂L/∂a⁽ᴸ⁾ = 2(a⁽ᴸ⁾ − y)</code>
              <p>For the single-output squared-error objective, the terminal adjoint is twice the prediction residual.</p>
            </div>
            <div className="nerd-equation-block">
              <span>Hidden-layer reverse recurrence</span>
              <code>δ⁽ˡ⁾ = (W⁽ˡ⁺¹⁾ᵀδ⁽ˡ⁺¹⁾) ⊙ φ′(z⁽ˡ⁾)</code>
              <p>The transposed downstream weight operator transports the adjoint into the preceding layer; the Hadamard product applies its local activation Jacobian.</p>
            </div>
            <div className="nerd-equation-block">
              <span>Parameter Jacobians</span>
              <code>∂L/∂W⁽ˡ⁾ = δ⁽ˡ⁾(a⁽ˡ⁻¹⁾)ᵀ</code>
              <code>∂L/∂b⁽ˡ⁾ = δ⁽ˡ⁾</code>
              <p>The rank-one outer product yields the complete weight-gradient matrix for each dense affine layer.</p>
            </div>
          </div>
          <p className="nerd-panel-footnote">The currently selected neuron is {selectedLayer.label} / N{safeSelection.neuronIndex + 1}; its pre-activation is z = {format(selectedCalculation.z, 6)}, its adjoint is ∂L/∂a = {format(selectedCalculation.gradientActivation, 6)}, and its local error signal is δ = {format(selectedCalculation.delta, 6)}. The displayed calculation is for one input-target pair, not a batch-averaged dataset gradient.</p>
        </NerdModePanel>
      )}
    </main>
  );
}
