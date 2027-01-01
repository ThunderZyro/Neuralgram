import { useEffect, useMemo, useState } from "react";
import { Activity, CircleDot, Zap } from "lucide-react";
import { BlockMath } from "react-katex";
import NeuronDiagram from "../components/NeuronDiagram.jsx";
import NerdModePanel from "../components/NerdModePanel.jsx";
import { useThemeSettings } from "../context/ThemeContext.jsx";
import { ACTIVATION_FUNCTIONS } from "../utils/forwardPass.js";
import { calculateNeuron } from "../utils/neuron.js";

const INITIAL_INPUTS = [1, 0.5, -1, 0.25, 0.75];
const INITIAL_WEIGHTS = [0.8, -0.4, 0.6, 0.2, -0.3];
const clampValue = (value) => Math.min(10, Math.max(-10, Number(value) || 0));
const format = (value) => Number.isFinite(value) ? value.toFixed(4) : "—";

function ExplanationMode({ mode, onChange }) {
  return (
    <div className="mode-switch" role="group" aria-label="Explanation mode">
      <button type="button" className={mode === "visual" ? "mode-button active" : "mode-button"} onClick={() => onChange("visual")} aria-pressed={mode === "visual"}>Visual</button>
      <button type="button" className={mode === "math" ? "mode-button active" : "mode-button"} onClick={() => onChange("math")} aria-pressed={mode === "math"}><Activity size={14} /> Math</button>
    </div>
  );
}

export default function NeuronPage() {
  const { settings } = useThemeSettings();
  const [neuronCount, setNeuronCount] = useState(3);
  const [selectedNeuron, setSelectedNeuron] = useState("input-1");
  const [mode, setMode] = useState(settings.defaultExplanation);
  const [inputValues, setInputValues] = useState(INITIAL_INPUTS);
  const [weights, setWeights] = useState(INITIAL_WEIGHTS);
  const [bias, setBias] = useState(0.2);
  const [activation, setActivation] = useState("relu");

  const isOutput = selectedNeuron === "output";
  const neuronNumber = isOutput ? null : Number(selectedNeuron.split("-")[1]);
  const title = isOutput ? "Output neuron" : "Input neuron " + neuronNumber;
  const activeInputs = inputValues.slice(0, neuronCount);
  const activeWeights = weights.slice(0, neuronCount);
  const calculation = useMemo(
    () => calculateNeuron(activeInputs, activeWeights, bias, activation),
    [activeInputs, activeWeights, bias, activation]
  );

  useEffect(() => {
    setMode(settings.defaultExplanation);
  }, [settings.defaultExplanation]);

  const changeNeuronCount = (value) => {
    const next = Number(value);
    setNeuronCount(next);
    if (!isOutput && neuronNumber > next) setSelectedNeuron("input-1");
  };

  const changeValue = (setter, index, rawValue) => {
    const value = clampValue(rawValue);
    setter((current) => current.map((item, itemIndex) => itemIndex === index ? value : item));
  };

  const selectedInputValue = isOutput ? null : activeInputs[neuronNumber - 1];
  const selectedWeight = isOutput ? null : activeWeights[neuronNumber - 1];

  return (
    <main id="main-content" tabIndex={-1} className="main-content workspace-page">
      <div className="page-heading">
        <div>
          <h1 className="selectable-text">{settings.nerdMode ? <>Affine <span>Functional.</span></> : <>Neuron <span>Explorer.</span></>}</h1>
          {settings.showExplanations && <p>Select a node, then experiment with the values that determine its output.</p>}
        </div>
      </div>

      <section className="neuron-layout">
        <div className="canvas-card neuron-canvas-card">
          <NeuronDiagram
            neuronCount={neuronCount}
            selectedNeuron={selectedNeuron}
            onSelectNeuron={setSelectedNeuron}
            showLabels={settings.showDiagramLabels}
            animationIntensity={settings.animationIntensity}
            animationSpeed={settings.animationSpeed}
          />
          <div className="neuron-count-control">
            <div><label htmlFor="neuron-count">{settings.nerdMode ? "Input dimensionality (n)" : "Input neurons"}</label><output>{neuronCount}</output></div>
            <input id="neuron-count" type="range" min="1" max="5" value={neuronCount} onChange={(event) => changeNeuronCount(event.currentTarget.value)} />
            <div className="range-hints"><span>1</span><span>5</span></div>
          </div>
        </div>

        <aside className="neuron-side">
          <div className="inspector-card">
            <div className="selected-title">
              <span className={isOutput ? "selected-icon output" : "selected-icon"}>{isOutput ? <Zap size={18} /> : <CircleDot size={18} />}</span>
              <h2>{title}</h2>
            </div>
            <ExplanationMode mode={mode} onChange={setMode} />
            {settings.showExplanations && (
              mode === "visual"
                ? <p>{isOutput
                    ? "Combines every weighted input, adds the bias, then applies the activation function."
                    : "This input carries a value into the neuron. Its weight controls the strength and sign of its contribution."}</p>
                : <div className="neuron-math">
                    {isOutput
                      ? <><BlockMath math="z = \\sum_{i=1}^{n} x_i w_i + b" /><BlockMath math="y = f(z)" /></>
                      : <BlockMath math={"x_{" + neuronNumber + "} \\cdot w_{" + neuronNumber + "}"} />}
                  </div>
            )}
            {!settings.showExplanations && mode === "math" && (
              <div className="neuron-math">
                {isOutput
                  ? <><BlockMath math="z = \\sum_{i=1}^{n} x_i w_i + b" /><BlockMath math="y = f(z)" /></>
                  : <BlockMath math={"x_{" + neuronNumber + "} \\cdot w_{" + neuronNumber + "}"} />}
              </div>
            )}
            {!isOutput && (
              <div className="neuron-selection-readout">
                <span>Current input</span><strong>{format(selectedInputValue)}</strong>
                <span>Connection weight</span><strong>{format(selectedWeight)}</strong>
                <span>Contribution</span><strong>{format(selectedInputValue * selectedWeight)}</strong>
              </div>
            )}
          </div>

          <div className="neuron-selection-summary">
            <span>{neuronCount} INPUTS</span>
            <span>1 OUTPUT</span>
          </div>

          <div className="controls-card neuron-calculator-card">
            <div className="neuron-calculator-heading">
              <h2>{settings.nerdMode ? "Affine Operator Parameterization" : "Single-neuron calculator"}</h2>
              <label>
                <span className="sr-only">Activation function</span>
                <select value={activation} onChange={(event) => setActivation(event.currentTarget.value)} aria-label="Activation function">
                  {Object.entries(ACTIVATION_FUNCTIONS).map(([id, definition]) => (
                    <option value={id} key={id}>{definition.label}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="neuron-value-grid">
              {activeInputs.map((value, index) => (
                <div className="neuron-value-row" key={index}>
                  <label className="neuron-value-field">
                    <span>Input x{index + 1}</span>
                    <input type="number" min="-10" max="10" step="0.1" value={value} onChange={(event) => changeValue(setInputValues, index, event.currentTarget.value)} />
                  </label>
                  <label className="neuron-value-field">
                    <span>Weight w{index + 1}</span>
                    <input type="number" min="-10" max="10" step="0.1" value={activeWeights[index]} onChange={(event) => changeValue(setWeights, index, event.currentTarget.value)} />
                  </label>
                </div>
              ))}
            </div>

            <label className="neuron-bias-field">
              <span>Bias b</span>
              <input type="number" min="-10" max="10" step="0.1" value={bias} onChange={(event) => setBias(clampValue(event.currentTarget.value))} />
            </label>

            <div className="neuron-calculation-list" aria-label="Weighted input contributions">
              {calculation.contributions.map((contribution, index) => (
                <div className="neuron-calculation-row" key={index}>
                  <span>x{index + 1} × w{index + 1}</span>
                  <strong>{format(activeInputs[index])} × {format(activeWeights[index])} = {format(contribution)}</strong>
                </div>
              ))}
              <div className="neuron-calculation-row">
                <span>Bias</span><strong>{format(bias)}</strong>
              </div>
            </div>

            <div className="neuron-result-grid" aria-live="polite">
              <div><span>Weighted sum</span><strong>{format(calculation.weightedSum)}</strong></div>
              <div><span>Pre-activation z</span><strong>{format(calculation.z)}</strong></div>
              <div className="neuron-final-output"><span>Output f(z)</span><strong>{format(calculation.output)}</strong></div>
            </div>
            {settings.showExplanations && (
              <p className="neuron-calculator-note">
                Multiply each input by its weight, add the bias, then apply {ACTIVATION_FUNCTIONS[activation].label}.
              </p>
            )}
          </div>

        </aside>
      </section>
      {settings.nerdMode && (
        <NerdModePanel
          title="Affine aggregation and nonlinear transfer"
          description="A neuron is a scalar-valued composition of an affine functional and a nonlinear activation operator. Its parameters determine both the orientation and offset of the induced decision geometry."
        >
          <div className="nerd-equation-grid">
            <div className="nerd-equation-block">
              <span>Pre-activation · affine map</span>
              <code>z = wᵀx + b = Σᵢ₌₁ⁿ wᵢxᵢ + b</code>
              <p>Current evaluation: {format(calculation.weightedSum)} + {format(bias)} = {format(calculation.z)}.</p>
            </div>
            <div className="nerd-equation-block">
              <span>Nonlinear transfer</span>
              <code>a = φ(z) = {ACTIVATION_FUNCTIONS[activation].formula}</code>
              <p>Selected operator: {ACTIVATION_FUNCTIONS[activation].label}; evaluated output: {format(calculation.output)}.</p>
            </div>
            <div className="nerd-equation-block">
              <span>Local differential sensitivity</span>
              <code>da = φ′(z) dz</code>
              <p>The derivative is the local gain of the activation map and determines how perturbations in the pre-activation propagate to the output.</p>
            </div>
            <div className="nerd-equation-block">
              <span>Parameter dimensionality</span>
              <code>θ = [w₁, …, wₙ, b]ᵀ ∈ ℝⁿ⁺¹</code>
              <p>The weight vector defines the input-space direction; the scalar bias translates the affine hyperplane without altering its normal vector.</p>
            </div>
          </div>
          <p className="nerd-panel-footnote">For this scalar neuron, the input Jacobian is ∂a/∂x = φ′(z)wᵀ, while the parameter gradient is ∇θa = φ′(z)[xᵀ, 1]ᵀ.</p>
        </NerdModePanel>
      )}
    </main>
  );
}
