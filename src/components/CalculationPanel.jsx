import { useState } from "react";
import { BlockMath } from "react-katex";
import { formatNumber } from "../utils/forwardPass.js";

export default function CalculationPanel({ model, activeStep, completedSteps }) {
  const [mode, setMode] = useState("visual");
  const complete = completedSteps === model.steps.length;

  if (!activeStep) {
    return (
      <section className="calculation-card">
        <div className="calculation-heading">
          <div><span className="panel-label">READY TO RUN</span><h2>Start with the inputs</h2></div>
          <span className="calculation-index">01</span>
        </div>
        <p className="calculation-copy">
          Each neuron receives values from the previous layer. Its incoming contributions are added together before the bias and activation are applied.
        </p>
        <div className="input-value-list">
          {model.inputValues.map((value, index) => (
            <div className="input-value-chip" key={index}>
              <span>x{index + 1}</span><strong>{formatNumber(value)}</strong>
            </div>
          ))}
        </div>
        <div className="calculation-note">Press Next or Play to watch the incoming values, running total, bias, and activation.</div>
      </section>
    );
  }

  const expression = activeStep.weightedInputs
    .map((term) => formatNumber(term.inputValue) + " \\times " + formatNumber(term.weight))
    .join(" + ");
  const formula = expression + " + " + formatNumber(activeStep.bias);

  return (
    <section className="calculation-card">
      <div className="calculation-heading">
        <div><span className="panel-label">{complete ? "FORWARD PASS COMPLETE" : "CURRENT CALCULATION"}</span><h2>{activeStep.neuronLabel}</h2></div>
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
                <span>{activeStep.sourceLayerLabel} {term.sourceIndex + 1}</span>
                <strong>
                  {formatNumber(term.inputValue)} × {formatNumber(term.weight)} = {formatNumber(term.contribution)}
                </strong>
                <b>Σ {formatNumber(term.runningTotal)}</b>
              </div>
            ))}
          </div>
          <div className="calculation-equation">
            <span>Final running total + bias</span>
            <strong>{formatNumber(activeStep.weightedSum)} + {formatNumber(activeStep.bias)} = {formatNumber(activeStep.z)}</strong>
          </div>
          <div className="activation-result">
            <div><span>AFTER {activeStep.activationName.toUpperCase()}</span><strong>{formatNumber(activeStep.activation)}</strong></div>
            <span className="layer-tag hidden">{activeStep.activationName}</span>
          </div>
        </>
      ) : (
        <div className="calculation-math">
          <BlockMath math={"z = " + formula} />
          <BlockMath math={"a = \\max(0, " + formatNumber(activeStep.z) + ") = " + formatNumber(activeStep.activation)} />
        </div>
      )}

      <p className="calculation-copy">
        {complete
          ? "Every neuron has been calculated. The values at the output layer are the network's final predictions."
          : "Each incoming value is multiplied by its connection weight. The running total grows as each contribution is added; then the bias is added and ReLU is applied."}
      </p>

      {complete && (
        <div className="output-value-list">
          <span>FINAL OUTPUT</span>
          {model.outputs.map((value, index) => (
            <div className="output-value-chip" key={index}><span>y{index + 1}</span><strong>{formatNumber(value)}</strong></div>
          ))}
        </div>
      )}
    </section>
  );
}
