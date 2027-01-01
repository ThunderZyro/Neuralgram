import { useEffect, useState } from "react";
import { BlockMath } from "react-katex";
import { formatNumber } from "../utils/forwardPass.js";

export default function CalculationPanel({
  model,
  activeStep,
  completedSteps,
  defaultMode = "visual",
  showExplanations = false,
}) {
  const [mode, setMode] = useState(defaultMode);
  const complete = completedSteps === model.steps.length;

  useEffect(() => setMode(defaultMode), [defaultMode]);

  if (!activeStep) {
    return (
      <section className="calculation-card">
        <div className="calculation-heading">
          <div><span className="panel-label">READY</span><h2>Start the pass</h2></div>
          <span className="calculation-index">01</span>
        </div>
        {showExplanations && <p className="calculation-copy">Each neuron adds its weighted inputs, then adds its bias before applying the activation.</p>}
        <div className="input-value-list">
          {model.inputValues.map((value, index) => (
            <div className="input-value-chip" key={index}>
              <span>x{index + 1}</span><strong>{formatNumber(value)}</strong>
            </div>
          ))}
        </div>
      </section>
    );
  }

  const expression = activeStep.weightedInputs
    .map((term) => formatNumber(term.inputValue) + " \\times " + formatNumber(term.weight))
    .join(" + ");
  const formula = expression + " + " + formatNumber(activeStep.bias);
  const zValue = formatNumber(activeStep.z);
  const activationValue = formatNumber(activeStep.activation);
  const activationMath = activeStep.activationId === "sigmoid"
    ? "\\sigma(" + zValue + ") = \\frac{1}{1 + e^{-" + "(" + zValue + ")" + "}} = " + activationValue
    : activeStep.activationId === "tanh"
      ? "\\tanh(" + zValue + ") = " + activationValue
      : "\\operatorname{ReLU}(" + zValue + ") = \\max(0, " + zValue + ") = " + activationValue;

  return (
    <section className="calculation-card">
      <div className="calculation-heading">
        <div><span className="panel-label">{complete ? "COMPLETE" : "CALCULATION"}</span><h2>{activeStep.neuronLabel}</h2></div>
        <span className="calculation-index">{String(activeStep.index + 1).padStart(2, "0")}</span>
      </div>

      <div className="mode-switch calculation-mode" role="group" aria-label="Calculation explanation mode">
        <button type="button" className={mode === "visual" ? "mode-button active" : "mode-button"} onClick={() => setMode("visual")} aria-pressed={mode === "visual"}>Visual</button>
        <button type="button" className={mode === "math" ? "mode-button active" : "mode-button"} onClick={() => setMode("math")} aria-pressed={mode === "math"}>Math</button>
      </div>

      {mode === "visual" ? (
        <>
          <div className="weighted-list" aria-label="Incoming contributions and running sum">
            {activeStep.weightedInputs.map((term) => (
              <div className="weighted-row" key={term.sourceIndex}>
                <span>{term.sourceLayerLabel} {term.sourceIndex + 1}</span>
                <strong>{formatNumber(term.inputValue)} × {formatNumber(term.weight)} = {formatNumber(term.contribution)}</strong>
                <b>Σ {formatNumber(term.runningTotal)}</b>
              </div>
            ))}
          </div>
          <div className="calculation-equation">
            <span>Sum + bias</span>
            <strong>{formatNumber(activeStep.weightedSum)} + {formatNumber(activeStep.bias)} = {formatNumber(activeStep.z)}</strong>
          </div>
          <div className="activation-result">
            <div><span>{activeStep.activationName.toUpperCase()}</span><strong>{formatNumber(activeStep.activation)}</strong></div>
          </div>
        </>
      ) : (
        <div className="calculation-math">
          <BlockMath math={"z = " + formula} />
          <BlockMath math={activationMath} />
        </div>
      )}

      {showExplanations && <p className="calculation-copy">{complete
        ? "The output layer now contains the network's final values."
        : "Each input is multiplied by its weight. Add the contributions, add the bias, then apply " + activeStep.activationName + "."}</p>}

      {complete && (
        <div className="output-value-list">
          <span>OUTPUT</span>
          {model.outputs.map((value, index) => (
            <div className="output-value-chip" key={index}><span>y{index + 1}</span><strong>{formatNumber(value)}</strong></div>
          ))}
        </div>
      )}
    </section>
  );
}
