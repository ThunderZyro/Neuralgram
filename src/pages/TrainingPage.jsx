import { useMemo, useState } from "react";
import { Plus, RotateCcw, Play, StepForward, TrendingDown } from "lucide-react";
import { useThemeSettings } from "../context/ThemeContext.jsx";
import NerdModePanel from "../components/NerdModePanel.jsx";
import {
  calculateNetworkMetrics,
  createNetworkParameters,
  getNetworkDataset,
  NETWORK_DATASET_OPTIONS,
  NETWORK_DEFAULT_HIDDEN_SIZES,
  trainNetworkStep,
} from "../utils/networkTraining.js";
import "../network-training.css";

const format = (value, digits = 4) => Number.isFinite(value) ? value.toFixed(digits) : "—";
const cloneSizes = (sizes) => [...sizes];

function DatasetPlot({ dataset, outputs }) {
  const width = 700;
  const height = 300;
  const left = 48;
  const right = 680;
  const top = 18;
  const bottom = 252;

  if (dataset.task === "classification") {
    const xScale = (value) => left + ((value + 1.1) / 2.2) * (right - left);
    const yScale = (value) => bottom - ((value + 1.1) / 2.2) * (bottom - top);
    return (
      <div className="network-train-chart-wrap">
        <svg viewBox={"0 0 " + width + " " + height} role="img" aria-label="Network classification predictions across the dataset">
          <line x1={left} x2={right} y1={bottom} y2={bottom} className="training-axis" />
          <line x1={left} x2={left} y1={top} y2={bottom} className="training-axis" />
          {dataset.samples.map((sample, index) => {
            const prediction = outputs[index] ?? 0.5;
            const predictedClass = prediction >= 0.5 ? 1 : 0;
            const actualClass = sample.target >= 0.5 ? 1 : 0;
            return (
              <circle
                key={index}
                cx={xScale(sample.inputs[0])}
                cy={yScale(sample.inputs[1])}
                r="6"
                className={"network-train-dot predicted-" + predictedClass + (predictedClass === actualClass ? " correct" : " incorrect")}
              >
                <title>{"Target " + actualClass + " · prediction " + format(prediction, 3)}</title>
              </circle>
            );
          })}
          <text x={left} y={height - 9}>Input 1</text>
          <text x={right} y={height - 9} textAnchor="end">Input 2</text>
          <text x={left - 8} y={top + 5} textAnchor="end">−1</text>
          <text x={left - 8} y={bottom} textAnchor="end">1</text>
        </svg>
        <div className="training-chart-legend">
          <span><i className="network-train-legend positive" /> Class 1</span>
          <span><i className="network-train-legend negative" /> Class 0</span>
          <span><i className="network-train-legend error" /> Incorrect</span>
        </div>
      </div>
    );
  }

  const pairs = dataset.samples.map((sample, index) => ({
    x: sample.inputs[0],
    target: sample.target,
    prediction: outputs[index] ?? 0,
  }));
  const minX = Math.min(...pairs.map((point) => point.x));
  const maxX = Math.max(...pairs.map((point) => point.x));
  const minY = Math.min(...pairs.flatMap((point) => [point.target, point.prediction]));
  const maxY = Math.max(...pairs.flatMap((point) => [point.target, point.prediction]));
  const padding = Math.max(0.25, (maxY - minY) * 0.12);
  const xScale = (value) => left + ((value - minX) / (maxX - minX || 1)) * (right - left);
  const yScale = (value) => bottom - ((value - (minY - padding)) / (maxY - minY + 2 * padding || 1)) * (bottom - top);
  const predictionPath = pairs.map((point, index) =>
    (index === 0 ? "M " : "L ") + xScale(point.x) + " " + yScale(point.prediction)
  ).join(" ");

  return (
    <div className="network-train-chart-wrap">
      <svg viewBox={"0 0 " + width + " " + height} role="img" aria-label="Regression targets and network predictions">
        <line x1={left} x2={right} y1={bottom} y2={bottom} className="training-axis" />
        <line x1={left} x2={left} y1={top} y2={bottom} className="training-axis" />
        <path d={predictionPath} className="network-train-fit-line" />
        {pairs.map((point, index) => (
          <circle key={index} cx={xScale(point.x)} cy={yScale(point.target)} r="4.5" className="training-target-point">
            <title>{"Target " + format(point.target, 3) + " · prediction " + format(point.prediction, 3)}</title>
          </circle>
        ))}
        <text x={left} y={height - 9}>Input</text>
        <text x={right} y={height - 9} textAnchor="end">Target</text>
      </svg>
      <div className="training-chart-legend">
        <span><i className="training-legend-dot" /> Targets</span>
        <span><i className="training-legend-line" /> Network prediction</span>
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
  const maxLoss = Math.max(0.001, ...history.map((entry) => entry.loss));
  const xScale = (epoch) => left + ((epoch - firstEpoch) / epochSpan) * (right - left);
  const yScale = (loss) => bottom - (loss / maxLoss) * (bottom - top);
  const path = history.map((entry, index) =>
    (index === 0 ? "M " : "L ") + xScale(entry.epoch) + " " + yScale(entry.loss)
  ).join(" ");

  return (
    <div className="network-train-chart-wrap loss-history-chart">
      <svg viewBox={"0 0 " + width + " " + height} role="img" aria-label="Training loss history">
        <line x1={left} x2={right} y1={bottom} y2={bottom} className="training-axis" />
        <line x1={left} x2={left} y1={top} y2={bottom} className="training-axis" />
        <path d={path} className="training-loss-line" />
        <circle cx={xScale(latestEpoch)} cy={yScale(history[history.length - 1].loss)} r="4" className="training-loss-point" />
        <text x={left} y={height - 7}>{firstEpoch}</text>
        <text x={right} y={height - 7} textAnchor="end">{latestEpoch} epochs</text>
        <text x={left - 8} y={top + 5} textAnchor="end">Loss</text>
      </svg>
    </div>
  );
}

export default function TrainingPage() {
  const { settings } = useThemeSettings();
  const [datasetId, setDatasetId] = useState("xor");
  const [hiddenSizes, setHiddenSizes] = useState(() => cloneSizes(NETWORK_DEFAULT_HIDDEN_SIZES.xor));
  const [activation, setActivation] = useState("tanh");
  const [learningRate, setLearningRate] = useState(0.08);
  const [parameters, setParameters] = useState(() => createNetworkParameters([2, 6, 4, 1], 42));
  const [history, setHistory] = useState(() => [{ epoch: 0, loss: calculateNetworkMetrics(getNetworkDataset("xor"), createNetworkParameters([2, 6, 4, 1], 42), "tanh").loss }]);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [message, setMessage] = useState("");

  const dataset = useMemo(() => getNetworkDataset(datasetId), [datasetId]);
  const layerSizes = [dataset.inputSize, ...hiddenSizes, 1];
  const metrics = useMemo(
    () => calculateNetworkMetrics(dataset, parameters, activation),
    [dataset, parameters, activation]
  );
  const epoch = history[history.length - 1]?.epoch ?? 0;
  const layerLabel = layerSizes.join(" → ");

  const resetWith = (nextDataset, nextSizes, nextActivation = activation, nextSeed = 42) => {
    const nextParameters = createNetworkParameters([nextDataset.inputSize, ...nextSizes, 1], nextSeed);
    const nextMetrics = calculateNetworkMetrics(nextDataset, nextParameters, nextActivation);
    setParameters(nextParameters);
    setHistory([{ epoch: 0, loss: nextMetrics.loss }]);
    setLastUpdate(null);
    setMessage("");
  };

  const changeDataset = (nextId) => {
    const nextDataset = getNetworkDataset(nextId);
    const nextSizes = cloneSizes(NETWORK_DEFAULT_HIDDEN_SIZES[nextId]);
    setDatasetId(nextId);
    setHiddenSizes(nextSizes);
    resetWith(nextDataset, nextSizes);
  };

  const changeHiddenSize = (index, rawValue) => {
    const nextSizes = hiddenSizes.map((size, sizeIndex) =>
      sizeIndex === index ? Math.min(16, Math.max(1, Number(rawValue) || 1)) : size
    );
    setHiddenSizes(nextSizes);
    resetWith(dataset, nextSizes);
  };

  const addHiddenLayer = () => {
    if (hiddenSizes.length >= 3) return;
    const nextSizes = [...hiddenSizes, 4];
    setHiddenSizes(nextSizes);
    resetWith(dataset, nextSizes);
  };

  const removeHiddenLayer = (index) => {
    if (hiddenSizes.length <= 0) return;
    const nextSizes = hiddenSizes.filter((_, sizeIndex) => sizeIndex !== index);
    setHiddenSizes(nextSizes);
    resetWith(dataset, nextSizes);
  };

  const changeActivation = (nextActivation) => {
    setActivation(nextActivation);
    const nextMetrics = calculateNetworkMetrics(dataset, parameters, nextActivation);
    setHistory([{ epoch: 0, loss: nextMetrics.loss }]);
    setLastUpdate(null);
    setMessage("");
  };

  const reset = () => resetWith(dataset, hiddenSizes, activation, 42);

  const runSteps = (count) => {
    let nextParameters = parameters;
    const additions = [];
    let latest = null;
    let nextEpoch = epoch;
    setMessage("");
    try {
      for (let index = 0; index < count; index += 1) {
        latest = trainNetworkStep(dataset, nextParameters, learningRate, activation);
        nextParameters = latest.parameters;
        nextEpoch += 1;
        additions.push({ epoch: nextEpoch, loss: latest.lossAfter });
        if (latest.lossAfter > 1e8) throw new RangeError("Loss is diverging. Reduce the learning rate.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Training stopped.");
    }
    if (additions.length) {
      setParameters(nextParameters);
      setHistory((current) => [...current, ...additions].slice(-501));
      setLastUpdate(latest);
    }
  };

  return (
    <main id="main-content" tabIndex={-1} className="main-content workspace-page network-training-page">
      <div className="page-heading">
        <div>
          <h1 className="selectable-text">{settings.nerdMode ? <>Batch <span>Optimization.</span></> : <>Network <span>Training.</span></>}</h1>
          {settings.showExplanations && <p>Train a neural network on a dataset.</p>}
        </div>
        <span className="forward-shape-chip"><TrendingDown size={13} /> {dataset.samples.length} samples</span>
      </div>

      <section className="network-train-toolbar">
        <label className="training-field">
          <span>Dataset</span>
          <select value={datasetId} onChange={(event) => changeDataset(event.currentTarget.value)}>
            {NETWORK_DATASET_OPTIONS.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
          </select>
        </label>
        <label className="training-field">
          <span>Activation</span>
          <select value={activation} onChange={(event) => changeActivation(event.currentTarget.value)}>
            <option value="tanh">Tanh</option>
            <option value="relu">ReLU</option>
            <option value="sigmoid">Sigmoid</option>
          </select>
        </label>
        <label className="training-field">
          <span>Learning rate</span>
          <input
            type="number"
            min="0.0001"
            max="1"
            step="0.001"
            value={learningRate}
            onChange={(event) => setLearningRate(Math.min(1, Math.max(0.0001, Number(event.currentTarget.value) || 0.0001)))}
          />
        </label>
      </section>

      <section className="training-layout network-train-layout">
        <div className="training-main">
          <article className="training-card">
            <div className="training-card-heading">
              <div><span className="panel-label">{dataset.task === "classification" ? "CLASSIFICATION" : "REGRESSION"}</span><h2>{dataset.task === "classification" ? "Predicted classes" : "Prediction vs target"}</h2></div>
              <span className="training-epoch">EPOCH {epoch}</span>
            </div>
            <DatasetPlot dataset={dataset} outputs={metrics.outputs} />
            <div className="training-metrics-grid">
              <div><span>Loss</span><strong>{format(metrics.loss, 5)}</strong></div>
              <div><span>{dataset.task === "classification" ? "Accuracy" : "Mean absolute error"}</span><strong>{dataset.task === "classification" ? format(metrics.accuracy * 100, 1) + "%" : format(metrics.meanAbsoluteError, 4)}</strong></div>
              <div><span>Architecture</span><strong>{layerLabel}</strong></div>
              <div><span>Parameters</span><strong>{metrics.parameterCount.toLocaleString()}</strong></div>
            </div>
          </article>

          <article className="training-card">
            <div className="training-card-heading">
              <div><span className="panel-label">OPTIMIZATION</span><h2>Loss history</h2></div>
              <span className="training-loss-label">FULL BATCH</span>
            </div>
            <LossHistoryChart history={history} />
            {settings.showExplanations && <p className="training-note">Each epoch updates every weight and bias using the full dataset.</p>}
          </article>
        </div>

        <aside className="training-side network-train-side">
          <article className="training-card">
            <div className="training-card-heading">
              <div><span className="panel-label">NETWORK</span><h2>Architecture</h2></div>
            </div>
            <div className="network-train-layer-row">
              <span>Input</span><strong>{dataset.inputSize}</strong>
            </div>
            {hiddenSizes.map((size, index) => (
              <div className="network-train-layer-row" key={index}>
                <label className="training-field">
                  <span>Hidden {index + 1}</span>
                  <input type="number" min="1" max="16" value={size} onChange={(event) => changeHiddenSize(index, event.currentTarget.value)} />
                </label>
                <button type="button" className="training-icon-button" aria-label={"Remove hidden layer " + (index + 1)} onClick={() => removeHiddenLayer(index)} disabled={hiddenSizes.length === 0}>
                  <span aria-hidden="true">−</span>
                </button>
              </div>
            ))}
            <button type="button" className="training-add-point" onClick={addHiddenLayer} disabled={hiddenSizes.length >= 3}>
              <Plus size={14} /> Add hidden layer
            </button>
            <div className="network-train-layer-row output-row"><span>Output</span><strong>1</strong></div>
          </article>

          <article className="training-card">
            <div className="training-card-heading">
              <div><span className="panel-label">OPTIMIZATION</span><h2>Gradient descent</h2></div>
            </div>
            <div className="training-actions">
              <button type="button" className="training-button primary" onClick={() => runSteps(1)}><StepForward size={14} /> Step</button>
              <button type="button" className="training-button" onClick={() => runSteps(10)}><Play size={14} /> Train 10</button>
              <button type="button" className="training-button" onClick={() => runSteps(100)}><Play size={14} /> Train 100</button>
              <button type="button" className="training-button quiet" onClick={reset}><RotateCcw size={14} /> Reset</button>
            </div>
            {lastUpdate ? (
              <div className="network-train-update" role="status">
                <span>Last batch</span>
                <strong>{format(lastUpdate.lossBefore, 5)} → {format(lastUpdate.lossAfter, 5)}</strong>
                {dataset.task === "classification" && <small>{format(lastUpdate.accuracyBefore * 100, 1)}% → {format(lastUpdate.accuracyAfter * 100, 1)}% accuracy</small>}
              </div>
            ) : <p className="training-empty-update">Run a step to train the network.</p>}
            {message && <p className="training-warning" role="alert">{message}</p>}
          </article>
        </aside>
      </section>

      {settings.nerdMode && (
        <NerdModePanel
          title="Batch optimization through reverse-mode differentiation"
          description="A dense multilayer perceptron minimizes an empirical objective by accumulating per-sample adjoints and applying one full-batch parameter update per epoch."
        >
          <div className="nerd-equation-grid">
            <div className="nerd-equation-block">
              <span>Layer recurrence</span>
              <code>z⁽ˡ⁾ = W⁽ˡ⁾a⁽ˡ⁻¹⁾ + b⁽ˡ⁾</code>
              <code>a⁽ˡ⁾ = φ(z⁽ˡ⁾)</code>
              <p>Current shape: {layerSizes.join(" × ")}; parameter count: {metrics.parameterCount}.</p>
            </div>
            <div className="nerd-equation-block">
              <span>Empirical objective</span>
              <code>J(θ) = (1 / N) Σᵢ ℓ(fθ(xᵢ), yᵢ)</code>
              <p>Current {dataset.task} objective: {format(metrics.loss, 8)} across {dataset.samples.length} observations.</p>
            </div>
            <div className="nerd-equation-block">
              <span>Reverse recurrence</span>
              <code>δ⁽ˡ⁾ = (W⁽ˡ⁺¹⁾ᵀδ⁽ˡ⁺¹⁾) ⊙ φ′(z⁽ˡ⁾)</code>
              <code>∇W⁽ˡ⁾J = (1 / N) Σᵢ δᵢ⁽ˡ⁾(aᵢ⁽ˡ⁻¹⁾)ᵀ</code>
            </div>
            <div className="nerd-equation-block">
              <span>Parameter update</span>
              <code>θₜ₊₁ = θₜ − η∇θJ(θₜ)</code>
              <p>Learning rate η = {learningRate}; current epoch t = {epoch}.</p>
            </div>
          </div>
        </NerdModePanel>
      )}
    </main>
  );
}
