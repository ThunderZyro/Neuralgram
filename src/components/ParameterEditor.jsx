import { useEffect, useState } from "react";
import { RotateCcw, Shuffle } from "lucide-react";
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
  onRandomize,
}) {
  const [selectedLayerIndex, setSelectedLayerIndex] = useState(0);
  const [selectedNeuronIndex, setSelectedNeuronIndex] = useState(0);
  const editableLayers = model.layers.slice(1);
  const layer = editableLayers[Math.min(selectedLayerIndex, editableLayers.length - 1)];
  const sourceLayer = model.layers[Math.min(selectedLayerIndex, model.layers.length - 2)];
  const safeNeuronIndex = Math.min(selectedNeuronIndex, Math.max(0, (layer?.count ?? 1) - 1));

  useEffect(() => {
    setSelectedLayerIndex((current) => Math.min(current, Math.max(0, editableLayers.length - 1)));
  }, [editableLayers.length]);

  useEffect(() => {
    setSelectedNeuronIndex((current) => Math.min(current, Math.max(0, (layer?.count ?? 1) - 1)));
  }, [selectedLayerIndex, layer?.count]);

  return (
    <details className="parameter-editor-card">
      <summary className="parameter-editor-summary">
        <div>
          <span className="panel-label">LIVE PARAMETERS</span>
          <strong>Edit inputs, weights &amp; biases</strong>
          <span>Choose a neuron to edit its incoming connections.</span>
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

        <section className="parameter-group">
          <div className="parameter-group-heading">
            <div><span className="panel-label">02 / CONNECTIONS</span><h3>Selected neuron parameters</h3></div>
            <span>{layer?.label ?? "Layer"} · {sourceLayer?.count ?? 0} incoming weights</span>
          </div>
          <div className="parameter-selector-row">
            <label className="parameter-select-field">
              <span>Target layer</span>
              <select value={selectedLayerIndex} onChange={(event) => { setSelectedLayerIndex(Number(event.currentTarget.value)); setSelectedNeuronIndex(0); }}>
                {editableLayers.map((item, index) => (
                  <option value={index} key={item.id}>{item.label}</option>
                ))}
              </select>
            </label>
            <label className="parameter-select-field">
              <span>Target neuron</span>
              <select value={safeNeuronIndex} onChange={(event) => setSelectedNeuronIndex(Number(event.currentTarget.value))}>
                {Array.from({ length: layer?.count ?? 1 }, (_, index) => (
                  <option value={index} key={index}>Neuron {index + 1}</option>
                ))}
              </select>
            </label>
          </div>

          {layer && sourceLayer && (
            <>
              <div className="parameter-subheading">
                <strong>{sourceLayer.label} → {layer.label} neuron {safeNeuronIndex + 1}</strong>
                <span>{parameters.weights[selectedLayerIndex][safeNeuronIndex].length} editable weights</span>
              </div>
              <div className="parameter-input-grid">
                {parameters.weights[selectedLayerIndex][safeNeuronIndex].map((weight, sourceIndex) => (
                  <NumberField
                    key={sourceIndex}
                    label={"From " + sourceLayer.label + " N" + (sourceIndex + 1)}
                    value={weight}
                    onChange={(nextValue) => onWeightChange(selectedLayerIndex, safeNeuronIndex, sourceIndex, nextValue)}
                  />
                ))}
                <NumberField
                  label={"Bias · " + layer.label + " N" + (safeNeuronIndex + 1)}
                  value={parameters.biases[selectedLayerIndex][safeNeuronIndex]}
                  onChange={(nextValue) => onBiasChange(selectedLayerIndex, safeNeuronIndex, nextValue)}
                />
              </div>
            </>
          )}
        </section>

        <div className="parameter-editor-footer">
          <span>Values are limited to −10 through 10. Changes recalculate the network.</span>
          <div className="parameter-action-group">
            <button type="button" className="randomize-button" onClick={onRandomize}>
              <Shuffle size={14} /> Randomize values
            </button>
            <button type="button" className="reset-button" onClick={onReset}>
              <RotateCcw size={14} /> Reset
            </button>
          </div>
        </div>
      </div>
    </details>
  );
}
