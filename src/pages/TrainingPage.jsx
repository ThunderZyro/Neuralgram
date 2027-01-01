import { useMemo, useState } from "react";
import { Play, Plus, RotateCcw, StepForward, Trash2, TrendingDown } from "lucide-react";
import { useThemeSettings } from "../context/ThemeContext.jsx";
import NerdModePanel from "../components/NerdModePanel.jsx";
import {
  calculateTrainingMetrics,
  DEFAULT_TRAINING_POINTS,
  gradientDescentStep,
  LOSS_FUNCTIONS,
  NOISY_TRAINING_POINTS,
} from "../utils/training.js";

const INITIAL_PARAMETERS = { weight: 0, bias: 0 };
const clonePoints = (points) => points.map((point) => ({ ...point }));
const clampDataValue = (value) => Math.min(10, Math.max(-10, Number(value) || 0));
const format = (value, digits = 4) => Number.isFinite(value) ? value.toFixed(digits) : "—";

function ModelFitChart({ points, weight, bias }) {
  const width = 700;
  const height = 270;
  const left = 44;
  const right = 680;
  const top = 18;
  const bottom = 226;
  const minX = Math.min(...points.map((point) => point.x)) - 0.4;
  const maxX = Math.max(...points.map((point) => point.x)) + 0.4;
  const predictedAtEdges = [weight * minX + bias, weight * maxX + bias];
  const allY = [...points.map((point) => point.y), ...predictedAtEdges];
  const rawMinY = Math.min(...allY);
  const rawMaxY = Math.max(...allY);
  const yPadding = Math.max(0.5, (rawMaxY - rawMinY) * 0.14);
  const minY = rawMinY - yPadding;
  const maxY = rawMaxY + yPadding;
  const xScale = (x) => left + ((x - minX) / (maxX - minX || 1)) * (right - left);
  const yScale = (y) => bottom - ((y - minY) / (maxY - minY || 1)) * (bottom - top);
  const linePath = "M " + xScale(minX) + " " + yScale(weight * minX + bias) +
    " L " + xScale(maxX) + " " + yScale(weight * maxX + bias);

  return (
    <div className="training-chart-wrap">
      <svg viewBox={"0 0 " + width + " " + height} role="img" aria-label="Scatter plot of training targets and the current linear model prediction">
        {minY <= 0 && maxY >= 0 && <line x1={left} x2={right} y1={yScale(0)} y2={yScale(0)} className="training-zero-axis" />}
        <line x1={left} x2={right} y1={bottom} y2={bottom} className="training-axis" />
        <line x1={left} x2={left} y1={top} y2={bottom} className="training-axis" />
        <path d={linePath} className="training-fit-line" />
        {points.map((point, index) => {
          const prediction = weight * point.x + bias;
          return (
            <g key={index}>
              <line x1={xScale(point.x)} x2={xScale(point.x)} y1={yScale(point.y)} y2={yScale(prediction)} className="training-residual-line" />
              <circle cx={xScale(point.x)} cy={yScale(point.y)} r="5.5" className="training-target-point">
                <title>{"Target " + format(point.y, 2) + " at x " + format(point.x, 2)}</title>
              </circle>
            </g>
          );
        })}
        <text x={left} y={height - 10}>x</text>
        <text x={right} y={height - 10} textAnchor="end">Training data</text>
        <text x={left - 8} y={top + 5} textAnchor="end">y</text>
      </svg>
      <div className="training-chart-legend">
        <span><i className="training-legend-dot" /> Targets</span>
        <span><i className="training-legend-line" /> Model prediction</span>
        <span><i className="training-legend-residual" /> Error</span>
      </div>
    </div>
  );
}

function LossHistoryChart({ history }) {
  const width = 700;
  const height = 170;
  const left = 42;
  const right = 680;
  const top = 12;
  const bottom = 132;
  const firstEpoch = history[0]?.epoch ?? 0;
  const latestEpoch = history[history.length - 1]?.epoch ?? 0;
  const epochSpan = Math.max(1, latestEpoch - firstEpoch);
  const maxLoss = Math.max(0.01, ...history.map((entry) => entry.loss));
  const xScale = (epoch) => left + ((epoch - firstEpoch) / epochSpan) * (right - left);
  const yScale = (loss) => bottom - (loss / maxLoss) * (bottom - top);
  const path = history.map((entry, index) =>
    (index === 0 ? "M " : "L ") + xScale(entry.epoch) + " " + yScale(entry.loss)
  ).join(" ");

  return (
    <div className="training-chart-wrap loss-history-chart">
      <svg viewBox={"0 0 " + width + " " + height} role="img" aria-label="Training loss history; lower values are better">
        <line x1={left} x2={right} y1={bottom} y2={bottom} className="training-axis" />
        <line x1={left} x2={left} y1={top} y2={bottom} className="training-axis" />
        <path d={path} className="training-loss-line" />
        <circle cx={xScale(latestEpoch)} cy={yScale(history[history.length - 1].loss)} r="4" className="training-loss-point" />
        <text x={left} y={height - 7}>{firstEpoch}</text>
        <text x={right} y={height - 7} textAnchor="end">{latestEpoch} steps</text>
        <text x={left - 8} y={top + 5} textAnchor="end">Loss</text>
      </svg>
    </div>
  );
}

export default function TrainingPage() {
  const { settings } = useThemeSettings();
  const [points, setPoints] = useState(() => clonePoints(DEFAULT_TRAINING_POINTS));
  const [datasetMode, setDatasetMode] = useState("linear");
  const [lossType, setLossType] = useState("mse");
  const [learningRate, setLearningRate] = useState(0.05);
  const [startingParameters, setStartingParameters] = useState({ ...INITIAL_PARAMETERS });
  const [parameters, setParameters] = useState({ ...INITIAL_PARAMETERS });
  const [history, setHistory] = useState(() => [{
    epoch: 0,
    loss: calculateTrainingMetrics(DEFAULT_TRAINING_POINTS, INITIAL_PARAMETERS, "mse").loss,
  }]);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [message, setMessage] = useState("");

  const metrics = useMemo(
    () => calculateTrainingMetrics(points, parameters, lossType),
    [points, parameters, lossType]
  );

  const resetRun = (nextPoints = points, nextLoss = lossType, nextStart = startingParameters) => {
    const start = { ...nextStart };
    const initialMetrics = calculateTrainingMetrics(nextPoints, start, nextLoss);
    setParameters(start);
    setHistory([{ epoch: 0, loss: initialMetrics.loss }]);
    setLastUpdate(null);
    setMessage("");
  };

  const chooseDataset = (mode) => {
    const nextPoints = mode === "noisy"
      ? clonePoints(NOISY_TRAINING_POINTS)
      : mode === "linear"
        ? clonePoints(DEFAULT_TRAINING_POINTS)
        : points;
    setDatasetMode(mode);
    if (mode !== "custom") {
      setPoints(nextPoints);
      resetRun(nextPoints);
    }
  };

  const changeLoss = (nextLoss) => {
    setLossType(nextLoss);
    resetRun(points, nextLoss);
  };

  const changeStartingParameter = (key, rawValue) => {
    const value = clampDataValue(rawValue);
    const nextStart = { ...startingParameters, [key]: value };
    setStartingParameters(nextStart);
    resetRun(points, lossType, nextStart);
  };

  const changePoint = (index, key, rawValue) => {
    const nextPoints = points.map((point, pointIndex) =>
      pointIndex === index ? { ...point, [key]: clampDataValue(rawValue) } : point
    );
    setPoints(nextPoints);
    setDatasetMode("custom");
    resetRun(nextPoints);
  };

  const addPoint = () => {
    if (points.length >= 12) return;
    const lastX = points[points.length - 1].x;
    const nextX = clampDataValue(lastX < 10 ? lastX + 1 : points[0].x > -10 ? points[0].x - 1 : 0);
    const nextPoints = [...points, { x: nextX, y: parameters.weight * nextX + parameters.bias }];
    setPoints(nextPoints);
    setDatasetMode("custom");
    resetRun(nextPoints);
  };

  const removePoint = (index) => {
    if (points.length <= 2) return;
    const nextPoints = points.filter((_, pointIndex) => pointIndex !== index);
    setPoints(nextPoints);
    setDatasetMode("custom");
    resetRun(nextPoints);
  };

  const runSteps = (count) => {
    setMessage("");
    let nextParameters = { ...parameters };
    const additions = [];
    let last = null;
    let epoch = history[history.length - 1]?.epoch ?? 0;

    try {
      for (let index = 0; index < count; index += 1) {
        last = gradientDescentStep(points, nextParameters, learningRate, lossType);
        nextParameters = last.parameters;
        epoch += 1;
        additions.push({ epoch, loss: last.lossAfter });
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Training stopped because the update was unstable.");
    }

    if (additions.length) {
      setParameters(nextParameters);
      setHistory((current) => [...current, ...additions].slice(-501));
      setLastUpdate(last);
    }
  };

  const lossDefinition = LOSS_FUNCTIONS[lossType];
  const latestEpoch = history[history.length - 1]?.epoch ?? 0;

  return (
    <main id="main-content" tabIndex={-1} className="main-content workspace-page training-page">
      <div className="page-heading">
        <div>
          <h1 className="selectable-text">{settings.nerdMode ? <>Empirical Risk <span>Optimization.</span></> : <>Loss & <span>Training.</span></>}</h1>
          {settings.showExplanations && <p>Fit a simple model, measure its errors, and improve it with gradient descent.</p>}
        </div>
        <span className="forward-shape-chip"><TrendingDown size={13} /> {points.length} data points</span>
      </div>

      <section className="training-toolbar">
        <label className="training-field">
          <span>{settings.nerdMode ? "Objective functional" : "Loss function"}</span>
          <select value={lossType} onChange={(event) => changeLoss(event.currentTarget.value)}>
            <option value="mse">Mean Squared Error (MSE)</option>
            <option value="mae">Mean Absolute Error (MAE)</option>
          </select>
        </label>
        <label className="training-field">
          <span>{settings.nerdMode ? "Empirical sample set" : "Dataset"}</span>
          <select value={datasetMode} onChange={(event) => chooseDataset(event.currentTarget.value)}>
            <option value="linear">Linear target</option>
            <option value="noisy">Noisy target</option>
            <option value="custom">Custom data</option>
          </select>
        </label>
        <label className="training-field">
          <span>{settings.nerdMode ? "Step-size coefficient (η)" : "Learning rate"}</span>
          <input type="number" min="0.001" max="0.2" step="0.001" value={learningRate} onChange={(event) => setLearningRate(Math.min(0.2, Math.max(0.001, Number(event.currentTarget.value) || 0.001)))} />
        </label>
      </section>

      <section className="training-layout">
        <div className="training-main">
          <article className="training-card">
            <div className="training-card-heading">
              <div><span className="panel-label">MODEL FIT</span><h2>Prediction vs target</h2></div>
              <span className="training-epoch">EPOCH {latestEpoch}</span>
            </div>
            <ModelFitChart points={points} weight={parameters.weight} bias={parameters.bias} />
            <div className="training-metrics-grid">
              <div><span>Weight (w)</span><strong>{format(parameters.weight, 3)}</strong></div>
              <div><span>Bias (b)</span><strong>{format(parameters.bias, 3)}</strong></div>
              <div><span>{lossDefinition.shortLabel} loss</span><strong>{format(metrics.loss, 4)}</strong></div>
              <div><span>{lossType === "mse" ? "MAE" : "MSE"} comparison</span><strong>{format(lossType === "mse" ? metrics.meanAbsoluteError : metrics.meanSquaredError, 4)}</strong></div>
            </div>
          </article>

          <article className="training-card">
            <div className="training-card-heading">
              <div><span className="panel-label">OPTIMIZATION</span><h2>Loss history</h2></div>
              <span className="training-loss-label">{lossDefinition.shortLabel}</span>
            </div>
            <LossHistoryChart history={history} />
            {settings.showExplanations && <p className="training-note">The goal is to move the loss downward. A learning rate that is too large can overshoot and make it rise.</p>}
          </article>
        </div>

        <aside className="training-side">
          <article className="training-card">
            <div className="training-card-heading">
              <div><span className="panel-label">MODEL CONTROLS</span><h2>{settings.nerdMode ? "Parameter-space optimization" : "Gradient descent"}</h2></div>
            </div>
            <div className="training-start-grid">
              <label className="training-field">
                <span>Starting weight</span>
                <input type="number" min="-10" max="10" step="0.1" value={startingParameters.weight} onChange={(event) => changeStartingParameter("weight", event.currentTarget.value)} />
              </label>
              <label className="training-field">
                <span>Starting bias</span>
                <input type="number" min="-10" max="10" step="0.1" value={startingParameters.bias} onChange={(event) => changeStartingParameter("bias", event.currentTarget.value)} />
              </label>
            </div>
            <div className="training-actions">
              <button type="button" className="training-button primary" onClick={() => runSteps(1)}><StepForward size={14} /> Step</button>
              <button type="button" className="training-button" onClick={() => runSteps(10)}><Play size={14} /> Train 10</button>
              <button type="button" className="training-button" onClick={() => runSteps(50)}><Play size={14} /> Train 50</button>
              <button type="button" className="training-button quiet" onClick={() => resetRun()}><RotateCcw size={14} /> Reset</button>
            </div>
            {lastUpdate ? (
              <div className="training-update-readout">
                <span>Last update · {lastUpdate.lossType.toUpperCase()}</span>
                <div><span>∂L/∂w</span><strong>{format(lastUpdate.gradientWeight, 5)}</strong></div>
                <div><span>∂L/∂b</span><strong>{format(lastUpdate.gradientBias, 5)}</strong></div>
                <div><span>Loss change</span><strong>{format(lastUpdate.lossBefore, 4)} → {format(lastUpdate.lossAfter, 4)}</strong></div>
                <p
                  className={"training-loss-direction " + (lastUpdate.lossAfter < lastUpdate.lossBefore ? "improved" : lastUpdate.lossAfter > lastUpdate.lossBefore ? "increased" : "")}
                  role="status"
                >
                  {lastUpdate.lossAfter < lastUpdate.lossBefore ? "Loss decreased on this update." : lastUpdate.lossAfter > lastUpdate.lossBefore ? "Loss increased on this update. Try a smaller learning rate." : "Loss did not change on this update."}
                </p>
              </div>
            ) : (
              <p className="training-empty-update">Take one step to inspect the gradients and parameter update.</p>
            )}
            {message && <p className="training-warning" role="alert">{message}</p>}
          </article>

          <details className="training-card training-data-card" open>
            <summary className="training-data-summary">
              <div><span className="panel-label">DATASET</span><h2>Edit training points</h2></div>
              <span>{points.length} / 12</span>
            </summary>
            <div className="training-data-list">
              {points.map((point, index) => (
                <div className="training-data-row" key={index}>
                  <span className="training-data-index">{String(index + 1).padStart(2, "0")}</span>
                  <label className="training-field"><span>x</span><input type="number" min="-10" max="10" step="0.1" value={point.x} onChange={(event) => changePoint(index, "x", event.currentTarget.value)} /></label>
                  <label className="training-field"><span>Target y</span><input type="number" min="-10" max="10" step="0.1" value={point.y} onChange={(event) => changePoint(index, "y", event.currentTarget.value)} /></label>
                  <button type="button" className="training-icon-button" aria-label={"Remove point " + (index + 1)} onClick={() => removePoint(index)} disabled={points.length <= 2}><Trash2 size={14} /></button>
                </div>
              ))}
              <button type="button" className="training-add-point" onClick={addPoint} disabled={points.length >= 12}><Plus size={14} /> Add data point</button>
            </div>
          </details>

          <article className="training-card training-equation-card">
            <span className="panel-label">LOSS EQUATION</span>
            <h2>{lossDefinition.label}</h2>
            <code>{lossDefinition.formula}</code>
            {settings.showExplanations && <p>{lossType === "mse"
              ? "MSE squares each prediction error, so large errors count more heavily."
              : "MAE averages absolute errors, so each unit of error has the same direct cost."}</p>}
            <div className="training-equation-divider" />
            <span className="panel-label">GRADIENTS</span>
            {lossType === "mse" ? (
              <>
                <code>∂L/∂w = (2 / n) Σ xᵢ(ŷᵢ − yᵢ)</code>
                <code>∂L/∂b = (2 / n) Σ (ŷᵢ − yᵢ)</code>
              </>
            ) : (
              <>
                <code>∂L/∂w = (1 / n) Σ sign(eᵢ)xᵢ</code>
                <code>∂L/∂b = (1 / n) Σ sign(eᵢ)</code>
              </>
            )}
            <div className="training-equation-divider" />
            <span className="panel-label">UPDATE RULE</span>
            <code>w ← w − η · ∂L/∂w</code>
            <code>b ← b − η · ∂L/∂b</code>
          </article>
        </aside>
      </section>
      {settings.nerdMode && (
        <NerdModePanel
          title="Empirical risk minimization and parameter-space optimization"
          description="The training routine performs iterative first-order optimization over a two-dimensional parameter manifold, with the empirical objective determined by the selected discrepancy functional and the currently supplied finite dataset."
        >
          <div className="nerd-equation-grid">
            <div className="nerd-equation-block">
              <span>Parametric hypothesis class</span>
              <code>fθ(x) = wx + b; &nbsp; θ = (w, b) ∈ ℝ²</code>
              <p>Current parameter vector: θ = ({format(parameters.weight, 5)}, {format(parameters.bias, 5)}).</p>
            </div>
            <div className="nerd-equation-block">
              <span>Empirical objective</span>
              <code>{lossType === "mse" ? "J(θ) = (1/n) Σᵢ (fθ(xᵢ) − yᵢ)²" : "J(θ) = (1/n) Σᵢ |fθ(xᵢ) − yᵢ|"}</code>
              <p>For n = {points.length} observations, the presently selected empirical risk evaluates to {format(metrics.loss, 6)}.</p>
            </div>
            <div className="nerd-equation-block">
              <span>Analytical parameter derivatives</span>
              <code>{lossType === "mse" ? "∂J/∂w = (2/n)Σ xᵢ(fθ(xᵢ)−yᵢ)" : "∂J/∂w = (1/n)Σ sign(eᵢ)xᵢ"}</code>
              <code>{lossType === "mse" ? "∂J/∂b = (2/n)Σ(fθ(xᵢ)−yᵢ)" : "∂J/∂b = (1/n)Σ sign(eᵢ)"}</code>
              <p>Current gradient: ({format(metrics.gradientWeight, 6)}, {format(metrics.gradientBias, 6)}).</p>
            </div>
            <div className="nerd-equation-block">
              <span>Discrete gradient-flow approximation</span>
              <code>θₜ₊₁ = θₜ − η∇θJ(θₜ)</code>
              <p>The configured step size is η = {learningRate}; the latest optimization state is epoch {latestEpoch}.</p>
            </div>
          </div>
          <p className="nerd-panel-footnote">The MAE objective is not differentiable at zero residual; this implementation adopts the zero subgradient convention at exact predictions. The current optimizer is full-batch gradient descent over a single affine scalar model, not stochastic optimization of a multilayer parameterization.</p>
        </NerdModePanel>
      )}
    </main>
  );
}
