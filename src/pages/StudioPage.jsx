import { useMemo, useState } from "react";
import {
  Activity,
  ArrowRight,
  BarChart3,
  BrainCircuit,
  Check,
  CircleAlert,
  Cpu,
  Eye,
  Layers3,
  Play,
  RotateCcw,
  Settings2,
  Workflow,
} from "lucide-react";
import { useThemeSettings } from "../context/ThemeContext.jsx";
import {
  createDefaultModelConfig,
  validateModelConfig,
} from "../utils/modelConfig.js";
import {
  calculateNetworkMetrics,
  createNetworkParameters,
  getNetworkDataset,
  trainNetworkStep,
} from "../utils/networkTraining.js";
import {
  analyzeTransformer,
  createTransformerParameters,
} from "../utils/transformer.js";
import {
  createModelGraph,
  getModelStudioSummary,
  summarizeTransformerParameters,
} from "../utils/modelStudio.js";
import "../studio.css";

const STAGES = [
  { id: "configure", label: "Configure", icon: Settings2 },
  { id: "train", label: "Train", icon: Activity },
  { id: "inspect", label: "Inspect", icon: Eye },
  { id: "evaluate", label: "Evaluate", icon: BarChart3 },
];

const DATASETS = [
  { id: "xor", label: "XOR", inputSize: 2, task: "classification" },
  { id: "circle", label: "Circle", inputSize: 2, task: "classification" },
  { id: "line", label: "Linear", inputSize: 1, task: "regression" },
];

const HEAD_OPTIONS = [1, 2, 4, 8, 16];
const EMBEDDING_OPTIONS = [4, 8, 16, 32, 64, 128];
const FEED_FORWARD_OPTIONS = [4, 8, 16, 32, 64, 128, 256, 512];
const SEQUENCE_OPTIONS = [8, 16, 32, 64, 128, 256, 512];

const format = (value, digits = 4) => Number.isFinite(value) ? value.toFixed(digits) : "—";
const clone = (value) => JSON.parse(JSON.stringify(value));

function Metric({ label, value, detail }) {
  return (
    <div className="studio-metric">
      <span>{label}</span>
      <strong>{value}</strong>
      {detail && <small>{detail}</small>}
    </div>
  );
}

function NumberField({ label, value, min, max, onChange, hint }) {
  return (
    <label className="studio-field">
      <span>{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(Number(event.currentTarget.value))}
      />
      {hint && <small>{hint}</small>}
    </label>
  );
}

function SelectField({ label, value, onChange, options, hint }) {
  return (
    <label className="studio-field">
      <span>{label}</span>
      <select value={String(value)} onChange={(event) => onChange(event.currentTarget.value)}>
        {options.map((option) => {
          const item = typeof option === "object" ? option : { value: option, label: option };
          return <option value={String(item.value)} key={String(item.value)}>{item.label}</option>;
        })}
      </select>
      {hint && <small>{hint}</small>}
    </label>
  );
}

function ArchitectureGraph({ nodes }) {
  return (
    <div className="studio-graph-scroll" role="img" aria-label="Model architecture graph">
      <div className="studio-graph">
        {nodes.map((node, index) => (
          <div className="studio-graph-step" key={node.id}>
            <div className={"studio-graph-node" + (index === 0 || index === nodes.length - 1 ? " endpoint" : "")}>
              <span>{node.label}</span>
              <strong>{node.detail}</strong>
            </div>
            {index < nodes.length - 1 && <ArrowRight className="studio-graph-arrow" size={17} aria-hidden="true" />}
          </div>
        ))}
      </div>
    </div>
  );
}

function SectionTitle({ eyebrow, title, detail, showDetail = true }) {
  return (
    <div className="studio-section-title">
      <span>{eyebrow}</span>
      <h2>{title}</h2>
      {showDetail && detail && <p>{detail}</p>}
    </div>
  );
}

function ValidationMessages({ errors }) {
  if (!errors.length) return null;
  return (
    <div className="studio-validation" role="alert">
      <CircleAlert size={16} />
      <div>
        <strong>Configuration needs attention</strong>
        {errors.map((error) => <p key={error}>{error}</p>)}
      </div>
    </div>
  );
}

function ParameterTable({ parameters }) {
  return (
    <div className="studio-parameter-list">
      {parameters.weights.map((layer, layerIndex) => (
        <section className="studio-parameter-layer" key={layerIndex}>
          <div className="studio-parameter-heading">
            <strong>Layer {layerIndex + 1}</strong>
            <span>{layer.length} × {layer[0]?.length ?? 0} weights</span>
          </div>
          <div className="studio-parameter-rows">
            {layer.map((row, neuronIndex) => (
              <div className="studio-parameter-row" key={neuronIndex}>
                <span>Neuron {neuronIndex + 1}</span>
                <code>[{row.map((value) => format(value, 3)).join(", ")}]</code>
                <small>b {format(parameters.biases[layerIndex][neuronIndex], 3)}</small>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export default function StudioPage() {
  const { settings } = useThemeSettings();
  const [stage, setStage] = useState("configure");
  const [config, setConfig] = useState(() => createDefaultModelConfig("dense"));
  const [datasetId, setDatasetId] = useState("xor");
  const [modelState, setModelState] = useState(null);
  const [learningRate, setLearningRate] = useState("0.08");
  const [trainMessage, setTrainMessage] = useState("");
  const [evaluationText, setEvaluationText] = useState("the cat sat on mat");
  const [focusIndex, setFocusIndex] = useState(0);
  const [selectedHead, setSelectedHead] = useState(0);

  const validation = useMemo(() => validateModelConfig(config), [config]);
  const summary = useMemo(() => validation.valid ? getModelStudioSummary(config) : null, [config, validation.valid]);
  const graph = useMemo(() => summary ? createModelGraph(config) : [], [config, summary]);
  const selectedDataset = DATASETS.find((item) => item.id === datasetId) ?? DATASETS[0];
  const sameAsInitialized = Boolean(modelState) &&
    JSON.stringify(modelState.config) === JSON.stringify(config);
  const currentModel = sameAsInitialized ? modelState : null;
  const denseDatasetCompatible = config.modelType === "dense" &&
    selectedDataset.inputSize === config.architecture.layerSizes[0] &&
    selectedDataset.task === config.architecture.task;

  const denseDataset = useMemo(
    () => getNetworkDataset(datasetId),
    [datasetId]
  );
  const denseMetrics = useMemo(() => {
    if (!currentModel || currentModel.config.modelType !== "dense" || !denseDatasetCompatible) return null;
    return calculateNetworkMetrics(
      denseDataset,
      currentModel.parameters,
      currentModel.config.architecture.activation
    );
  }, [currentModel, denseDataset, denseDatasetCompatible]);

  const transformerAnalysis = useMemo(() => {
    if (!currentModel || currentModel.config.modelType !== "transformer") return null;
    const architecture = {
      ...currentModel.config.architecture,
      seed: currentModel.config.seed,
    };
    return analyzeTransformer(
      evaluationText,
      focusIndex,
      true,
      architecture,
      { selectedHead, parameters: currentModel.parameters }
    );
  }, [currentModel, evaluationText, focusIndex, selectedHead]);

  const transformerParameterSummary = useMemo(
    () => currentModel?.config.modelType === "transformer"
      ? summarizeTransformerParameters(currentModel.parameters)
      : [],
    [currentModel]
  );

  const updateDenseArchitecture = (patch) => {
    setConfig((previous) => ({
      ...previous,
      architecture: { ...previous.architecture, ...patch },
    }));
    setModelState(null);
    setTrainMessage("");
  };

  const updateTransformerArchitecture = (key, value) => {
    setModelState(null);
    setConfig((previous) => {
      const architecture = { ...previous.architecture, [key]: value };
      if (key === "embeddingSize" && architecture.embeddingSize % architecture.numHeads !== 0) {
        architecture.numHeads = [...HEAD_OPTIONS].reverse().find((head) => value % head === 0) ?? 1;
      }
      return { ...previous, architecture };
    });
  };

  const changeModelType = (type) => {
    setConfig(createDefaultModelConfig(type));
    setDatasetId("xor");
    setModelState(null);
    setStage("configure");
    setTrainMessage("");
    setFocusIndex(0);
    setSelectedHead(0);
  };

  const selectDataset = (id) => {
    const selected = DATASETS.find((item) => item.id === id);
    if (!selected) return;
    setDatasetId(id);
    if (config.modelType === "dense") {
      updateDenseArchitecture({
        layerSizes: [
          selected.inputSize,
          ...config.architecture.layerSizes.slice(1, -1),
          1,
        ],
        task: selected.task,
      });
    }
  };

  const initializeModel = () => {
    const checked = validateModelConfig(config);
    if (!checked.valid) return;
    try {
      let parameters;
      if (config.modelType === "dense") {
        parameters = createNetworkParameters(config.architecture.layerSizes, config.seed);
      } else {
        parameters = createTransformerParameters(
          { ...config.architecture, seed: config.seed },
          config.seed
        );
      }
      const initial = {
        config: clone(config),
        parameters,
        epoch: 0,
        history: [],
      };
      if (config.modelType === "dense") {
        const dataset = getNetworkDataset(datasetId);
        if (dataset.inputSize === config.architecture.layerSizes[0] &&
            dataset.task === config.architecture.task) {
          const metrics = calculateNetworkMetrics(
            dataset,
            parameters,
            config.architecture.activation
          );
          initial.history = [{ epoch: 0, loss: metrics.loss }];
        }
      }
      setModelState(initial);
      setTrainMessage("Model initialized from seed " + config.seed + ".");
      setFocusIndex(0);
      setSelectedHead(0);
    } catch (error) {
      setTrainMessage(error.message || "The model could not be initialized.");
    }
  };

  const trainDense = (steps) => {
    if (!currentModel || currentModel.config.modelType !== "dense") {
      setTrainMessage("Initialize the current dense configuration first.");
      return;
    }
    if (!denseDatasetCompatible) {
      setTrainMessage("Choose a dataset that matches the input size and task.");
      return;
    }
    try {
      let parameters = currentModel.parameters;
      let nextEpoch = currentModel.epoch;
      const history = [...currentModel.history];
      for (let index = 0; index < steps; index += 1) {
        const update = trainNetworkStep(
          denseDataset,
          parameters,
          Number(learningRate),
          currentModel.config.architecture.activation
        );
        parameters = update.parameters;
        nextEpoch += 1;
        if (nextEpoch % 1 === 0) {
          const metrics = calculateNetworkMetrics(
            denseDataset,
            parameters,
            currentModel.config.architecture.activation
          );
          history.push({ epoch: nextEpoch, loss: metrics.loss });
        }
      }
      setModelState({ ...currentModel, parameters, epoch: nextEpoch, history: history.slice(-80) });
      setTrainMessage("Completed " + steps + " optimization step" + (steps === 1 ? "" : "s") + ".");
    } catch (error) {
      setTrainMessage(error.message || "Training stopped because the update failed.");
    }
  };

  const resetModel = () => {
    setModelState(null);
    setTrainMessage("Model state cleared. Initialize again to reproduce the selected seed.");
    setStage("configure");
  };

  const stageIndex = STAGES.findIndex((item) => item.id === stage);
  const parameterCount = summary?.parameterCount ?? 0;
  const parameterMemory = summary?.parameterMemory?.label ?? "—";
  const transformerFocus = transformerAnalysis?.tokens?.[transformerAnalysis.focusIndex];
  const transformerAttentionRow = transformerAnalysis?.attention?.allWeights?.[
    Math.min(selectedHead, Math.max(0, config.architecture.numHeads - 1))
  ]?.[transformerAnalysis.focusIndex] ?? [];
  const transformerOutput = transformerAnalysis?.blocks?.at(-1)?.output?.[
    transformerAnalysis.focusIndex
  ] ?? [];

  return (
    <main id="main-content" tabIndex={-1} className={"main-content workspace-page studio-page" + (settings.nerdMode ? " studio-nerd" : "")}>
      <div className="page-heading studio-page-heading">
        <div>
          <h1 className="selectable-text">{settings.nerdMode ? <>Model <span>Workbench.</span></> : <>Model Studio<span>.</span></>}</h1>
          {settings.showExplanations && <p>Configure a small model, run supported training, inspect its state, and evaluate outputs.</p>}
        </div>
        <div className="studio-header-status">
          <span className={currentModel ? "is-initialized" : ""}><i /> {currentModel ? "INITIALIZED" : "NOT INITIALIZED"}</span>
          {currentModel && <button type="button" className="studio-reset-model" onClick={resetModel}><RotateCcw size={13} /> Reset model</button>}
        </div>
      </div>

      <nav className="studio-stage-nav" aria-label="Model Studio stages">
        {STAGES.map((item, index) => {
          const Icon = item.icon;
          return (
            <button
              type="button"
              key={item.id}
              className={stage === item.id ? "studio-stage active" : "studio-stage"}
              onClick={() => setStage(item.id)}
              aria-current={stage === item.id ? "step" : undefined}
            >
              <span className="studio-stage-number">{String(index + 1).padStart(2, "0")}</span>
              <Icon size={15} />
              <strong>{item.label}</strong>
              {index < STAGES.length - 1 && <span className="studio-stage-line" />}
            </button>
          );
        })}
      </nav>

      {stage === "configure" && (
        <div className="studio-layout">
          <section className="studio-main-panel">
            <SectionTitle
              eyebrow="01 / CONFIGURE"
              title="Model configuration"
              detail="Select a supported architecture and adjust its dimensions."\n              showDetail={settings.showExplanations}
            />

            <div className="studio-model-type">
              <button
                type="button"
                className={config.modelType === "dense" ? "studio-model-choice active" : "studio-model-choice"}
                onClick={() => changeModelType("dense")}
                aria-pressed={config.modelType === "dense"}
              >
                <Layers3 size={17} /><span><strong>Dense network</strong><small>Feed-forward MLP</small></span>
              </button>
              <button
                type="button"
                className={config.modelType === "transformer" ? "studio-model-choice active" : "studio-model-choice"}
                onClick={() => changeModelType("transformer")}
                aria-pressed={config.modelType === "transformer"}
              >
                <Workflow size={17} /><span><strong>Transformer</strong><small>Decoder-style blocks</small></span>
              </button>
            </div>

            {config.modelType === "dense" ? (
              <div className="studio-config-section">
                <div className="studio-section-subheading">
                  <h3>Network shape</h3>
                  <span>2–5 layers · 1–16 neurons</span>
                </div>
                <div className="studio-form-grid">
                  <NumberField
                    label="Input features"
                    min={1}
                    max={8}
                    value={config.architecture.layerSizes[0]}
                    onChange={(value) => updateDenseArchitecture({
                      layerSizes: [value, ...config.architecture.layerSizes.slice(1)],
                    })}
                  />
                  <SelectField
                    label="Training dataset"
                    value={datasetId}
                    onChange={selectDataset}
                    options={DATASETS.map((item) => ({ value: item.id, label: item.label + " · " + item.inputSize + " inputs" }))}
                    hint="Selecting a dataset aligns the input width and task."
                  />
                  <SelectField
                    label="Hidden layers"
                    value={config.architecture.layerSizes.length - 2}
                    onChange={(value) => {
                      const count = Number(value);
                      const hidden = config.architecture.layerSizes.slice(1, -1);
                      const next = hidden.slice(0, count);
                      while (next.length < count) next.push(4);
                      updateDenseArchitecture({ layerSizes: [config.architecture.layerSizes[0], ...next, 1] });
                    }}
                    options={[0, 1, 2, 3]}
                  />
                  <SelectField
                    label="Hidden activation"
                    value={config.architecture.activation}
                    onChange={(value) => updateDenseArchitecture({ activation: value })}
                    options={["relu", "sigmoid", "tanh"]}
                  />
                </div>
                <div className="studio-hidden-sizes">
                  {config.architecture.layerSizes.slice(1, -1).map((size, index) => (
                    <NumberField
                      key={index}
                      label={"Hidden layer " + (index + 1)}
                      min={1}
                      max={16}
                      value={size}
                      onChange={(value) => {
                        const sizes = [...config.architecture.layerSizes];
                        sizes[index + 1] = value;
                        updateDenseArchitecture({ layerSizes: sizes });
                      }}
                    />
                  ))}
                </div>
                <div className="studio-fixed-output"><span>Output layer</span><strong>1 value</strong><small>Current educational trainer uses one output neuron.</small></div>
              </div>
            ) : (
              <div className="studio-config-section">
                <div className="studio-section-subheading">
                  <h3>Decoder configuration</h3>
                  <span>Versioned transformer schema</span>
                </div>
                <div className="studio-form-grid">
                  <SelectField
                    label="Embedding width"
                    value={config.architecture.embeddingSize}
                    onChange={(value) => updateTransformerArchitecture("embeddingSize", Number(value))}
                    options={EMBEDDING_OPTIONS}
                    hint="Must divide evenly across attention heads."
                  />
                  <SelectField
                    label="Attention heads"
                    value={config.architecture.numHeads}
                    onChange={(value) => updateTransformerArchitecture("numHeads", Number(value))}
                    options={HEAD_OPTIONS.filter((head) => config.architecture.embeddingSize % head === 0)}
                  />
                  <SelectField
                    label="Transformer blocks"
                    value={config.architecture.numBlocks}
                    onChange={(value) => updateTransformerArchitecture("numBlocks", Number(value))}
                    options={Array.from({ length: 12 }, (_, index) => index + 1)}
                  />
                  <SelectField
                    label="Feed-forward width"
                    value={config.architecture.feedForwardSize}
                    onChange={(value) => updateTransformerArchitecture("feedForwardSize", Number(value))}
                    options={FEED_FORWARD_OPTIONS}
                  />
                  <SelectField
                    label="Maximum sequence length"
                    value={config.architecture.maxSequenceLength}
                    onChange={(value) => updateTransformerArchitecture("maxSequenceLength", Number(value))}
                    options={SEQUENCE_OPTIONS}
                  />
                  <SelectField
                    label="Attention mask"
                    value={config.architecture.attentionMode}
                    onChange={(value) => updateTransformerArchitecture("attentionMode", value)}
                    options={[
                      { value: "causal", label: "Causal" },
                      { value: "bidirectional", label: "Bidirectional" },
                    ]}
                  />
                </div>
              </div>
            )}

            <div className="studio-config-section studio-seed-section">
              <div className="studio-section-subheading"><h3>Reproducibility</h3><span>Unsigned 32-bit seed</span></div>
              <NumberField
                label="Initialization seed"
                min={0}
                max={4294967295}
                value={config.seed}
                onChange={(value) => {
                  setConfig((previous) => ({ ...previous, seed: value }));
                  setModelState(null);
                  setTrainMessage("");
                }}
                hint="The same seed and configuration reproduce the same initial parameters."
              />
            </div>

            <ValidationMessages errors={validation.errors} />
            <div className="studio-config-actions">
              <button type="button" className="studio-primary-button" onClick={initializeModel} disabled={!validation.valid}>
                <Cpu size={15} /> Initialize model
              </button>
              {currentModel && <span><Check size={14} /> Current configuration initialized</span>}
            </div>
            {trainMessage && <p className="studio-status-message" role="status">{trainMessage}</p>}
          </section>

          <aside className="studio-side-panel">
            <SectionTitle eyebrow="LIVE SUMMARY" title="Architecture" detail="Updates as you change the configuration." />
            {summary && (
              <>
                <div className="studio-summary-metrics">
                  <Metric label="Parameters" value={parameterCount.toLocaleString()} />
                  <Metric label="Parameter memory" value={parameterMemory} detail="8-byte numeric payload estimate" />
                  {summary.modelType === "dense" ? (
                    <>
                      <Metric label="Layers" value={summary.layerCount} />
                      <Metric label="Connections" value={summary.connectionCount.toLocaleString()} />
                    </>
                  ) : (
                    <>
                      <Metric label="Attention heads" value={summary.numHeads} detail={summary.headSize + " dimensions per head"} />
                      <Metric label="Sequence cap" value={summary.maxSequenceLength} />
                    </>
                  )}
                </div>
                <ArchitectureGraph nodes={graph} />
                {summary.modelType === "transformer" && (
                  <p className="studio-assumption-note">Estimate uses eight bytes per JavaScript number. It includes projection/feed-forward weights, biases, and LayerNorm values, but excludes array/object overhead and activations. Token embeddings are fixed lookup vectors.</p>
                )}
                {settings.nerdMode && (
                  <div className="studio-nerd-readout" role="note">
                    <span>LIVE MODEL SIGNATURE</span>
                    {summary.modelType === "dense" ? (
                      <>
                        <code>n = [{summary.layerSizes.join(", ")}]</code>
                        <code>P = Σ (nᵢ₋₁ · nᵢ + nᵢ) = {summary.parameterCount}</code>
                        <small>{summary.connectionCount} weight edges + {summary.neuronCount - summary.layerSizes[0]} bias terms.</small>
                      </>
                    ) : (
                      <>
                        <code>d={summary.embeddingSize} · h={summary.numHeads} · dₕ={summary.headSize}</code>
                        <code>f={summary.feedForwardSize} · B={summary.numBlocks} · L≤{summary.maxSequenceLength}</code>
                        <code>P = B(4d² + 2df + f + 9d) = {summary.parameterCount}</code>
                        <small>Fixed embedding lookup table excluded from trainable-parameter cardinality.</small>
                      </>
                    )}
                  </div>
                )}
              </>
            )}
          </aside>
        </div>
      )}

      {stage === "train" && (
        <section className="studio-stage-panel">
          <SectionTitle eyebrow="02 / TRAIN" title="Training" detail="Optimization state and progress for the initialized model." showDetail={settings.showExplanations} />
          {!currentModel ? (
            <div className="studio-empty"><Cpu size={22} /><strong>Initialize a model first.</strong><p>Return to Configure and initialize the current architecture.</p><button type="button" onClick={() => setStage("configure")}>Open Configure</button></div>
          ) : currentModel.config.modelType === "transformer" ? (
            <div className="studio-info-state">
              <BrainCircuit size={22} />
              <div><strong>Transformer optimization is not enabled yet.</strong><p>This transformer engine currently initializes and executes deterministic forward passes. Gradient-based transformer training is outside the current trainer.</p></div>
            </div>
          ) : (
            <>
              <div className="studio-training-toolbar">
                <div className="studio-training-field">
                  <label htmlFor="studio-learning-rate">Learning rate</label>
                  <input id="studio-learning-rate" type="number" min="0.0001" max="1" step="0.0001" value={learningRate} onChange={(event) => setLearningRate(event.currentTarget.value)} />
                </div>
                <Metric label="Optimization steps" value={currentModel.epoch} />
                <Metric label="Current loss" value={format(denseMetrics?.loss)} />
                {selectedDataset.task === "classification"
                  ? <Metric label="Accuracy" value={denseMetrics ? (denseMetrics.accuracy * 100).toFixed(1) + "%" : "—"} />
                  : <Metric label="Mean absolute error" value={format(denseMetrics?.meanAbsoluteError)} />}
              </div>
              {!denseDatasetCompatible && <p className="studio-inline-warning">The selected dataset does not match this model's input width and task. Change the dataset in Configure.</p>}
              <div className="studio-training-actions">
                <button type="button" className="studio-primary-button" onClick={() => trainDense(1)} disabled={!denseDatasetCompatible}><Play size={14} /> Step</button>
                <button type="button" className="studio-secondary-button" onClick={() => trainDense(10)} disabled={!denseDatasetCompatible}>Train 10</button>
                <button type="button" className="studio-secondary-button" onClick={() => setStage("configure")}><Settings2 size={14} /> Configure</button>
              </div>
              <div className="studio-loss-history">
                <div className="studio-section-subheading"><h3>Loss history</h3><span>{currentModel.history.length} recorded steps</span></div>
                {currentModel.history.length > 1 ? (
                  <div className="studio-loss-bars" role="img" aria-label="Training loss by optimization step">
                    {currentModel.history.slice(-48).map((entry) => {
                      const maximum = Math.max(...currentModel.history.map((item) => item.loss), 0.000001);
                      return <span key={entry.epoch} title={"Step " + entry.epoch + " · loss " + format(entry.loss)} style={{ height: Math.max(3, entry.loss / maximum * 100) + "%" }} />;
                    })}
                  </div>
                ) : <p className="studio-trace-empty">No optimization steps yet.</p>}
              </div>
              {trainMessage && <p className="studio-status-message" role="status">{trainMessage}</p>}
              <p className="studio-footnote">This uses the existing deterministic full-batch educational trainer. Dataset import and mini-batch controls are not part of this milestone.</p>
            </>
          )}
        </section>
      )}

      {stage === "inspect" && (
        <section className="studio-stage-panel">
          <SectionTitle eyebrow="03 / INSPECT" title="Model inspection" detail="Parameter tensors and architecture derived from the initialized model state." showDetail={settings.showExplanations} />
          {!currentModel ? (
            <div className="studio-empty"><Eye size={22} /><strong>Nothing to inspect yet.</strong><p>Initialize a model to generate its parameter state.</p><button type="button" onClick={() => setStage("configure")}>Open Configure</button></div>
          ) : currentModel.config.modelType === "dense" ? (
            <>
              <div className="studio-inspection-summary">
                <Metric label="Parameters" value={parameterCount.toLocaleString()} />
                <Metric label="Network shape" value={currentModel.config.architecture.layerSizes.join(" → ")} />
                <Metric label="Initialization" value={"Seed " + currentModel.config.seed} />
              </div>
              <ParameterTable parameters={currentModel.parameters} />
            </>
          ) : (
            <>
              <div className="studio-inspection-summary">
                <Metric label="Blocks" value={transformerParameterSummary.length} />
                <Metric label="Parameters" value={parameterCount.toLocaleString()} />
                <Metric label="Embedding width" value={currentModel.config.architecture.embeddingSize} />
              </div>
              {transformerParameterSummary.map((block) => (
                <section className="studio-parameter-layer" key={block.index}>
                  <div className="studio-parameter-heading"><strong>Decoder block {block.index + 1}</strong><span>Actual parameter tensors</span></div>
                  <div className="studio-transformer-parameter-grid">
                    {block.layers.map((layer) => (
                      <div key={layer.name}>
                        <span>{layer.name}</span>
                        <strong>{layer.shape.join(" × ")}</strong>
                        <small>{layer.count.toLocaleString()} values</small>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
              <p className="studio-footnote">Values are deterministic initialized weights, not pretrained or trained language-model parameters.</p>
            </>
          )}
        </section>
      )}

      {stage === "evaluate" && (
        <section className="studio-stage-panel">
          <SectionTitle eyebrow="04 / EVALUATE" title="Evaluation" detail="Run the current initialized or trained parameters through supported examples." showDetail={settings.showExplanations} />
          {!currentModel ? (
            <div className="studio-empty"><BarChart3 size={22} /><strong>No model is ready to evaluate.</strong><p>Initialize a model from Configure first.</p><button type="button" onClick={() => setStage("configure")}>Open Configure</button></div>
          ) : currentModel.config.modelType === "dense" ? (
            <>
              {!denseDatasetCompatible ? (
                <p className="studio-inline-warning">Choose a compatible dataset in Configure to evaluate this dense architecture.</p>
              ) : denseMetrics ? (
                <>
                  <div className="studio-inspection-summary">
                    <Metric label="Samples" value={denseDataset.samples.length} />
                    <Metric label="Loss" value={format(denseMetrics.loss)} />
                    {denseDataset.task === "classification"
                      ? <Metric label="Accuracy" value={(denseMetrics.accuracy * 100).toFixed(1) + "%"} />
                      : <Metric label="Mean absolute error" value={format(denseMetrics.meanAbsoluteError)} />}
                  </div>
                  <div className="studio-evaluation-table-wrap">
                    <table className="studio-evaluation-table">
                      <thead><tr><th>Input</th><th>Target</th><th>Prediction</th></tr></thead>
                      <tbody>
                        {denseDataset.samples.slice(0, 12).map((sample, index) => (
                          <tr key={index}>
                            <td>{sample.inputs.map((value) => format(value, 2)).join(", ")}</td>
                            <td>{format(sample.target, 3)}</td>
                            <td>{format(denseMetrics.outputs[index], 4)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : null}
            </>
          ) : (
            <>
              <label className="studio-field studio-evaluation-input">
                <span>Input sequence</span>
                <textarea value={evaluationText} maxLength={1600} onChange={(event) => { setEvaluationText(event.currentTarget.value); setFocusIndex(0); }} />
                <small>Whitespace-separated tokens · capped at {currentModel.config.architecture.maxSequenceLength} tokens.</small>
              </label>
              {transformerAnalysis?.tokens?.length ? (
                <>
                  <div className="studio-evaluation-token-list">
                    {transformerAnalysis.tokens.map((token, index) => (
                      <button
                        key={index}
                        type="button"
                        className={focusIndex === index ? "active" : ""}
                        onClick={() => setFocusIndex(index)}
                        aria-pressed={focusIndex === index}
                      >
                        <span>{index + 1}</span>{token.text}
                      </button>
                    ))}
                  </div>
                  <div className="studio-transformer-evaluation">
                    <div className="studio-evaluation-controls">
                      <div><span>Selected token</span><strong>{transformerFocus?.text ?? "—"}</strong></div>
                      <SelectField
                        label="Attention head"
                        value={selectedHead + 1}
                        onChange={(value) => setSelectedHead(Number(value) - 1)}
                        options={Array.from({ length: currentModel.config.architecture.numHeads }, (_, index) => index + 1)}
                      />
                    </div>
                    <div className="studio-attention-row">
                      <strong>Attention weights</strong>
                      {transformerAttentionRow.map((weight, index) => (
                        <div key={index}>
                          <span>{transformerAnalysis.tokens[index]?.text ?? index}</span>
                          <i><b style={{ width: (weight * 100) + "%" }} /></i>
                          <code>{format(weight, 3)}</code>
                        </div>
                      ))}
                    </div>
                    <div className="studio-output-vector">
                      <span>Final representation · {transformerOutput.length}D</span>
                      <code>[{transformerOutput.map((value) => format(value, 3)).join(", ")}]</code>
                    </div>
                    <div className="studio-shape-trace">
                      <strong>Execution trace</strong>
                      {transformerAnalysis.shapeTrace.map((item, index) => (
                        <div key={index}>
                          <span>{item.operation}</span>
                          <code>{item.inputShape.join(" × ")} → {item.outputShape.join(" × ")}</code>
                        </div>
                      ))}
                    </div>
                  </div>
                  {transformerAnalysis.omittedCount > 0 && <p className="studio-footnote">{transformerAnalysis.omittedCount} tokens were omitted by the configured sequence cap.</p>}
                </>
              ) : <p className="studio-trace-empty">Enter a sequence to evaluate the transformer forward pass.</p>}
              <p className="studio-footnote">This is a forward-pass inspection of deterministic demonstration weights. It does not generate text or measure language-model quality.</p>
            </>
          )}
        </section>
      )}

      <div className="studio-stage-footer">
        <button type="button" className="studio-secondary-button" onClick={() => setStage(STAGES[Math.max(0, stageIndex - 1)].id)} disabled={stageIndex === 0}>Previous</button>
        <span>STAGE {stageIndex + 1} / 4</span>
        <button type="button" className="studio-secondary-button" onClick={() => setStage(STAGES[Math.min(STAGES.length - 1, stageIndex + 1)].id)} disabled={stageIndex === STAGES.length - 1}>Next <ArrowRight size={14} /></button>
      </div>
    </main>
  );
}
