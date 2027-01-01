import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { formatNumber } from "../utils/forwardPass.js";

const clampParameter = (value) => Math.min(10, Math.max(-10, value));

function NumberField({ label, value, onChange }) {
  const [draft, setDraft] = useState(formatNumber(value));

  useEffect(() => {
    const parsed = Number(draft);
    if (draft.trim() === "" || !Number.isFinite(parsed) || parsed !== value) {
      setDraft(formatNumber(value));
    }
  }, [value]);

  const handleChange = (event) => {
    const next = event.currentTarget.value;
    setDraft(next);
    if (!next || next === "-" || next.endsWith(".")) return;
    const parsed = Number(next);
    if (Number.isFinite(parsed)) onChange(clampParameter(parsed));
  };

  const handleBlur = () => {
    const parsed = Number(draft);
    if (draft.trim() !== "" && Number.isFinite(parsed)) {
      onChange(clampParameter(parsed));
    } else {
      setDraft(formatNumber(value));
    }
  };

  return (
    <label className="parameter-field">
      <span>{label}</span>
      <input
        type="number"
        min="-10"
        max="10"
        step="any"
        value={draft}
        onChange={handleChange}
        onBlur={handleBlur}
        aria-label={label}
      />
    </label>
  );
}

export default function ParameterEditor({
  model,
  parameters,
  onInputChange,
  onWeightChange,
  onBiasChange,
  onReset,
}) {
  return (
    <details className="parameter-editor-card">
      <summary className="parameter-editor-summary">
        <div>
          <span className="panel-label">LIVE PARAMETERS</span>
          <strong>Edit inputs, weights &amp; biases</strong>
          <span>Changes recalculate the network immediately.</span>
        </div>
        <span className="parameter-summary-action">EDIT <span>＋</span></span>
      </summary>

      <div className="parameter-editor-body">
        <section className="parameter-group">
          <div className="parameter-group-heading">
            <div><span className="panel-label">01 / INPUT LAYER</span><h3>Input values</h3></div>
            <span>{parameters.inputValues.length} values</span>
          </div>
          <div className="parameter-input-grid">
            {parameters.inputValues.map((value, index) => (
              <NumberField
                key={index}
                label={"Input " + (index + 1)}
                value={value}
                onChange={(nextValue) => onInputChange(index, nextValue)}
              />
            ))}
          </div>
        </section>

        {model.layers.slice(1).map((layer, offset) => {
          const layerIndex = offset + 1;
          const previousLayer = model.layers[layerIndex - 1];
          const weights = parameters.weights[offset];
          const biases = parameters.biases[offset];

          return (
            <section className="parameter-group" key={layer.id}>
              <div className="parameter-group-heading">
                <div>
                  <span className="panel-label">{String(layerIndex + 1).padStart(2, "0")} / {layer.kind.toUpperCase()} LAYER</span>
                  <h3>{layer.label} parameters</h3>
                </div>
                <span>{weights.length * previousLayer.count} weights · {biases.length} biases</span>
              </div>

              <div className="parameter-table-scroll">
                <table className="parameter-table">
                  <thead>
                    <tr>
                      <th scope="col">Neuron</th>
                      {Array.from({ length: previousLayer.count }, (_, sourceIndex) => (
                        <th scope="col" key={sourceIndex}>W{sourceIndex + 1}</th>
                      ))}
                      <th scope="col">Bias</th>
                    </tr>
                  </thead>
                  <tbody>
                    {weights.map((neuronWeights, neuronIndex) => (
                      <tr key={neuronIndex}>
                        <th scope="row">N{neuronIndex + 1}</th>
                        {neuronWeights.map((weight, sourceIndex) => (
                          <td key={sourceIndex}>
                            <NumberField
                              label={"Weight from " + previousLayer.label + " neuron " + (sourceIndex + 1) + " to " + layer.label + " neuron " + (neuronIndex + 1)}
                              value={weight}
                              onChange={(nextValue) => onWeightChange(offset, neuronIndex, sourceIndex, nextValue)}
                            />
                          </td>
                        ))}
                        <td>
                          <NumberField
                            label={"Bias for " + layer.label + " neuron " + (neuronIndex + 1)}
                            value={biases[neuronIndex]}
                            onChange={(nextValue) => onBiasChange(offset, neuronIndex, nextValue)}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          );
        })}

        <div className="parameter-editor-footer">
          <span>Values are limited to −10 through 10.</span>
          <button type="button" className="reset-button" onClick={onReset}>
            <RotateCcw size={14} /> Reset parameters
          </button>
        </div>
      </div>
    </details>
  );
}
