import { useState } from "react";
import { ACTIVATION_FUNCTIONS, applyActivation } from "../utils/forwardPass.js";

const ACTIVATION_IDS = ["relu", "sigmoid", "tanh"];
const CHARTS = {
  relu: { min: 0, max: 6 },
  sigmoid: { min: 0, max: 1 },
  tanh: { min: -1, max: 1 },
};

function chartY(value, min, max) {
  const top = 9;
  const bottom = 76;
  const bounded = Math.min(max, Math.max(min, value));
  return bottom - ((bounded - min) / (max - min)) * (bottom - top);
}

function chartX(value) {
  return 10 + ((value + 6) / 12) * 240;
}

function createCurvePath(activationId) {
  const { min, max } = CHARTS[activationId];
  return Array.from({ length: 97 }, (_, index) => {
    const z = -6 + (index / 96) * 12;
    const x = chartX(z);
    const y = chartY(applyActivation(z, activationId), min, max);
    return (index === 0 ? "M" : "L") + x.toFixed(2) + " " + y.toFixed(2);
  }).join(" ");
}

export default function ActivationLab({ activation, onActivationChange }) {
  const [probeZ, setProbeZ] = useState(1);
  const probeX = chartX(probeZ);

  return (
    <section className="activation-lab-card" aria-labelledby="activation-lab-title">
      <div className="activation-lab-header">
        <div>
          <span className="panel-label">ACTIVATION LAB</span>
          <h2 id="activation-lab-title">Choose an activation</h2>
        </div>
        <label className="activation-select-field">
          <span>Network function</span>
          <select value={activation} onChange={(event) => onActivationChange(event.currentTarget.value)}>
            {ACTIVATION_IDS.map((id) => (
              <option value={id} key={id}>{ACTIVATION_FUNCTIONS[id].label}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="activation-probe">
        <label htmlFor="activation-probe">
          Compare at <strong>z = {probeZ.toFixed(1)}</strong>
        </label>
        <input
          id="activation-probe"
          type="range"
          min="-6"
          max="6"
          step="0.1"
          value={probeZ}
          onChange={(event) => setProbeZ(Number(event.currentTarget.value))}
        />
        <div className="activation-probe-hints"><span>−6</span><span>0</span><span>6</span></div>
      </div>

      <div className="activation-curve-grid">
        {ACTIVATION_IDS.map((id) => {
          const definition = ACTIVATION_FUNCTIONS[id];
          const { min, max } = CHARTS[id];
          const output = applyActivation(probeZ, id);
          const markerY = chartY(output, min, max);
          const selected = activation === id;

          return (
            <article className={"activation-curve-card" + (selected ? " selected" : "")} key={id}>
              <div className="activation-curve-heading">
                <strong>{definition.label}</strong>
                {selected && <span>IN USE</span>}
              </div>
              <code>{definition.formula}</code>
              <svg
                className={"activation-curve-plot " + id}
                viewBox="0 0 260 92"
                role="img"
                aria-label={definition.label + " curve from z minus 6 to plus 6; output " + output.toFixed(4) + " at z " + probeZ.toFixed(1)}
              >
                <line x1="10" y1={chartY(0, min, max)} x2="250" y2={chartY(0, min, max)} className="activation-axis" />
                <line x1="130" y1="8" x2="130" y2="76" className="activation-zero-axis" />
                <line x1={probeX} y1="8" x2={probeX} y2="76" className="activation-probe-line" />
                <path d={createCurvePath(id)} className="activation-curve-line" />
                <circle cx={probeX} cy={markerY} r="4" className="activation-probe-dot" />
                <text x="10" y="89">−6</text>
                <text x="130" y="89" textAnchor="middle">0</text>
                <text x="250" y="89" textAnchor="end">6</text>
              </svg>
              <div className="activation-readout">
                <span>Output at this z</span>
                <strong>{output.toFixed(4)}</strong>
              </div>
              <p>{definition.description}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
