import { Fragment, useMemo, useState } from "react";
import { BrainCircuit, ChevronDown, Workflow } from "lucide-react";
import { useThemeSettings } from "../context/ThemeContext.jsx";
import NerdModePanel from "../components/NerdModePanel.jsx";
import {
  analyzeTransformer,
  DEFAULT_TRANSFORMER_CONFIG,
} from "../utils/transformer.js";
import "../transformer.css";

const format = (value) => Number.isFinite(value) ? value.toFixed(3) : "—";
const HEAD_OPTIONS = [1, 2, 4];

function VectorReadout({ label, values, accent = false }) {
  return (
    <div className={"transformer-vector" + (accent ? " is-accent" : "")}>
      <span>{label} <small>{values.length}D</small></span>
      <div className="transformer-vector-values" style={{ "--vector-size": values.length }}>
        {values.map((value, index) => <code key={index}>{format(value)}</code>)}
      </div>
    </div>
  );
}

function StageHeading({ number, title, detail }) {
  return (
    <div className="transformer-stage-heading">
      <span>{number}</span>
      <div><h2>{title}</h2><p>{detail}</p></div>
    </div>
  );
}

function Metric({ label, value }) {
  return <div className="transformer-metric"><span>{label}</span><strong>{value}</strong></div>;
}

function ConfigSelect({ label, value, onChange, options }) {
  return (
    <label className="transformer-config-field">
      <span>{label}</span>
      <select value={String(value)} onChange={(event) => onChange(Number(event.currentTarget.value))}>
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
    </label>
  );
}

function AttentionHeatmap({ analysis, tokens, headIndex }) {
  const rows = analysis.attention.allWeights[headIndex] || [];
  return (
    <div className="transformer-heatmap-wrap">
      <div className="transformer-heatmap-heading">
        <span>Attention matrix</span>
        <small>HEAD {headIndex + 1} · QUERY × KEY</small>
      </div>
      <div className="transformer-heatmap" style={{ "--heatmap-columns": tokens.length }}>
        <span className="transformer-heatmap-corner">Q/K</span>
        {tokens.map((token, index) => (
          <span className="transformer-heatmap-label" key={"key-" + index}>{token.text}</span>
        ))}
        {rows.map((row, queryIndex) => (
          <Fragment key={"row-" + queryIndex}>
            <span className="transformer-heatmap-label" key={"query-" + queryIndex}>{tokens[queryIndex].text}</span>
            {row.map((weight, keyIndex) => (
              <span
                className={"transformer-heatmap-cell" + (queryIndex === analysis.focusIndex ? " is-selected" : "")}
                key={queryIndex + "-" + keyIndex}
                title={tokens[queryIndex].text + " → " + tokens[keyIndex].text + ": " + format(weight)}
                aria-label={tokens[queryIndex].text + " attends to " + tokens[keyIndex].text + ": " + format(weight)}
                style={{ "--weight": weight, "--weight-level": (weight * 100) + "%" }}
              >
                {weight.toFixed(2)}
              </span>
            ))}
          </Fragment>
        ))}
      </div>
      <div className="transformer-heatmap-legend">
        {analysis.config.attentionMode === "causal"
          ? "Causal mask: future-token weights are zero."
          : "Bidirectional: every token can attend to every token."}
      </div>
    </div>
  );
}

export default function TransformerPage() {
  const { settings } = useThemeSettings();
  const [sentence, setSentence] = useState("the cat sat on mat");
  const [focusIndex, setFocusIndex] = useState(1);
  const [selectedHead, setSelectedHead] = useState(0);
  const [usePositions, setUsePositions] = useState(true);
  const [normScale, setNormScale] = useState(1);
  const [normBias, setNormBias] = useState(0);
  const [config, setConfig] = useState({ ...DEFAULT_TRANSFORMER_CONFIG });

  const analysis = useMemo(
    () => analyzeTransformer(sentence, focusIndex, usePositions, config, {
      selectedHead,
      normScale,
      normBias,
    }),
    [sentence, focusIndex, usePositions, config, selectedHead, normScale, normBias]
  );
  const active = analysis.tokens[analysis.focusIndex];
  const head = analysis.selectedHead;
  const selectedHeadQuery = analysis.attention?.splitQueries[analysis.focusIndex]?.[head] || [];
  const selectedHeadKey = analysis.attention?.splitKeys[analysis.focusIndex]?.[head] || [];
  const selectedHeadValue = analysis.attention?.splitValues[analysis.focusIndex]?.[head] || [];

  function updateConfig(key, value) {
    setConfig((current) => {
      const next = { ...current, [key]: value };
      if (key === "embeddingSize" && next.embeddingSize % next.numHeads !== 0) {
        next.numHeads = HEAD_OPTIONS.find((count) => count <= next.embeddingSize && next.embeddingSize % count === 0) || 1;
        setSelectedHead(0);
      }
      if (key === "numHeads") setSelectedHead((currentHead) => Math.min(currentHead, value - 1));
      return next;
    });
  }

  return (
    <main id="main-content" tabIndex={-1} className="main-content workspace-page transformer-page">
      <div className="page-heading transformer-page-heading">
        <div>
          <h1 className="selectable-text">
            {settings.nerdMode ? <>Multi-head <span>Attention.</span></> : <>Transformer <span>Explorer.</span></>}
          </h1>
          {settings.showExplanations && !settings.nerdMode && (
            <p>Configure attention heads and transformer blocks, then inspect the tensors.</p>
          )}
        </div>
        <span className="transformer-shape-chip"><Workflow size={13} /> {config.numHeads} HEADS · {config.embeddingSize}D</span>
      </div>

      <section className="transformer-controls">
        <label className="transformer-text-control">
          <span>Input text</span>
          <input
            value={sentence}
            onChange={(event) => setSentence(event.currentTarget.value)}
            placeholder="Type a short sentence"
            maxLength={420}
            aria-label="Input text for the transformer"
          />
        </label>
        <label className="transformer-select-control">
          <span>Inspect token</span>
          <select
            value={analysis.tokens.length ? String(analysis.focusIndex) : ""}
            onChange={(event) => setFocusIndex(Number(event.currentTarget.value))}
            disabled={!analysis.tokens.length}
            aria-label="Choose token to inspect"
          >
            {analysis.tokens.map((token, index) => (
              <option value={index} key={index}>{index + 1}. {token.text}</option>
            ))}
          </select>
        </label>
        <label className="transformer-toggle">
          <input type="checkbox" checked={usePositions} onChange={(event) => setUsePositions(event.currentTarget.checked)} />
          <span>Add position</span>
        </label>
      </section>

      <section className="transformer-config-controls" aria-label="Transformer configuration">
        <ConfigSelect label="Embedding" value={config.embeddingSize} onChange={(value) => updateConfig("embeddingSize", value)} options={[4, 8, 16]} />
        <ConfigSelect label="Blocks" value={config.numBlocks} onChange={(value) => updateConfig("numBlocks", value)} options={[1, 2, 3]} />
        <ConfigSelect label="Heads" value={config.numHeads} onChange={(value) => updateConfig("numHeads", value)} options={HEAD_OPTIONS.filter((count) => config.embeddingSize % count === 0)} />
        <ConfigSelect label="Feed-forward" value={config.feedForwardSize} onChange={(value) => updateConfig("feedForwardSize", value)} options={[8, 16, 32]} />
        <ConfigSelect label="Max tokens" value={config.maxSequenceLength} onChange={(value) => updateConfig("maxSequenceLength", value)} options={[6, 8, 12]} />
        <label className="transformer-config-field">
          <span>Attention mask</span>
          <select value={config.attentionMode} onChange={(event) => updateConfig("attentionMode", event.currentTarget.value)}>
            <option value="bidirectional">Bidirectional</option>
            <option value="causal">Causal</option>
          </select>
        </label>
        <label className="transformer-config-field">
          <span>Inspect head</span>
          <select value={head} onChange={(event) => setSelectedHead(Number(event.currentTarget.value))}>
            {Array.from({ length: config.numHeads }, (_, index) => <option value={index} key={index}>Head {index + 1}</option>)}
          </select>
        </label>
        <label className="transformer-config-field">
          <span>LayerNorm scale (γ)</span>
          <input type="number" min="-5" max="5" step="0.1" value={normScale} onChange={(event) => setNormScale(Math.min(5, Math.max(-5, Number(event.currentTarget.value) || 0)))} />
        </label>
        <label className="transformer-config-field">
          <span>LayerNorm shift (β)</span>
          <input type="number" min="-5" max="5" step="0.1" value={normBias} onChange={(event) => setNormBias(Math.min(5, Math.max(-5, Number(event.currentTarget.value) || 0)))} />
        </label>
      </section>

      {analysis.omittedCount > 0 && (
        <p className="transformer-limit-note" role="status">
          Showing the first {config.maxSequenceLength} tokens. {analysis.omittedCount} extra token{analysis.omittedCount === 1 ? "" : "s"} omitted.
        </p>
      )}

      <section className="transformer-token-section">
        <div className="transformer-section-top">
          <span className="panel-label">INPUT SEQUENCE</span>
          <span className="transformer-count">{analysis.tokens.length} / {config.maxSequenceLength} TOKENS</span>
        </div>
        {analysis.tokens.length ? (
          <div className="transformer-token-list">
            {analysis.tokens.map((token, index) => (
              <button
                type="button"
                key={index}
                className={"transformer-token" + (analysis.focusIndex === index ? " selected" : "")}
                onClick={() => setFocusIndex(index)}
                aria-pressed={analysis.focusIndex === index}
              >
                <span>{token.text}</span>
                <small>POS {index}</small>
              </button>
            ))}
          </div>
        ) : (
          <p className="transformer-empty">Enter a few words to inspect the transformer pipeline.</p>
        )}
      </section>

      {active && (
        <>
          <section className="transformer-stage-grid">
            <article className="transformer-card">
              <StageHeading number="01" title="Embeddings" detail="Token → representation" />
              <div className="transformer-token-meta">
                <strong>{active.text}</strong>
                <span>{active.known ? "VOCAB ID " + active.id : "UNKNOWN · ID 0"}</span>
              </div>
              <VectorReadout label="Token embedding" values={active.embedding} />
              <VectorReadout label="Position encoding" values={active.positional} />
              <VectorReadout label={usePositions ? "Combined input" : "Input (position off)"} values={active.input} accent />
              {settings.showExplanations && (
                <p className="transformer-card-note">The fixed teaching vocabulary expands into the selected embedding width. Positional encoding is added before projection.</p>
              )}
            </article>

            <article className="transformer-card transformer-attention-card">
              <StageHeading number="02" title="Multi-head attention" detail={"Head " + (head + 1) + " · scaled dot-product"} />
              <div className="transformer-qkv-grid">
                <VectorReadout label="Query head" values={selectedHeadQuery} />
                <VectorReadout label="Key head" values={selectedHeadKey} />
                <VectorReadout label="Value head" values={selectedHeadValue} />
              </div>
              <div className="transformer-attention-list">
                <div className="transformer-attention-title"><span>Selected token weights</span><small>SUM = 1.000</small></div>
                {analysis.tokens.map((token, index) => (
                  <div className="transformer-attention-row" key={index}>
                    <span className="transformer-attention-token">{token.text}</span>
                    <div className="transformer-attention-track"><i style={{ width: (analysis.attention.weights[index] * 100) + "%" }} /></div>
                    <strong>{(analysis.attention.weights[index] * 100).toFixed(1)}%</strong>
                  </div>
                ))}
              </div>
              <VectorReadout label="Head output" values={analysis.attention.headOutputs[head]} accent />
              <VectorReadout label="Concatenated + output projection" values={analysis.attention.output} accent />
              {settings.showExplanations && (
                <p className="transformer-card-note">Each head attends in a smaller feature space. Head outputs are concatenated and projected back to the embedding width.</p>
              )}
            </article>

            <article className="transformer-card">
              <StageHeading number="03" title="Transformer block" detail="Residual + normalization + FFN" />
              <div className="transformer-block-flow">
                <div><span>Multi-head attention</span><strong>{config.numHeads} × {config.embeddingSize / config.numHeads}D</strong></div>
                <ChevronDown size={14} />
                <div><span>Residual + LayerNorm</span><strong>γ / β per feature</strong></div>
                <ChevronDown size={14} />
                <div><span>Feed-forward</span><strong>{config.embeddingSize} → {config.feedForwardSize} → {config.embeddingSize}</strong></div>
                <ChevronDown size={14} />
                <div><span>Residual + LayerNorm</span><strong>Block output</strong></div>
              </div>
              <VectorReadout label="After attention norm" values={analysis.block.normalizedAfterAttention} />
              <VectorReadout label="Feed-forward hidden" values={analysis.block.feedForwardHidden} />
              <VectorReadout label="Block output" values={analysis.block.output} accent />
              {settings.showExplanations && (
                <p className="transformer-card-note">The configured block applies two residual connections. Each LayerNorm has explicit, editable scale and shift values.</p>
              )}
            </article>
          </section>

          <section className="transformer-inspector-grid">
            <article className="transformer-card">
              <StageHeading number="04" title="Attention map" detail="Query positions × key positions" />
              <AttentionHeatmap analysis={analysis} tokens={analysis.tokens} headIndex={head} />
            </article>
            <article className="transformer-card">
              <StageHeading number="05" title="Block stack" detail="Output of each configured block" />
              <div className="transformer-block-list">
                {analysis.blocks.map((block, index) => (
                  <div className="transformer-block-item" key={index}>
                    <span>BLOCK {index + 1}</span>
                    <VectorReadout label="Selected token output" values={block.output[analysis.focusIndex]} accent />
                  </div>
                ))}
              </div>
            </article>
          </section>

          <section className="transformer-shape-section">
            <div className="transformer-section-top">
              <span className="panel-label">TENSOR SHAPE INSPECTOR</span>
              <span className="transformer-count">{analysis.shapeTrace.length} OPERATIONS</span>
            </div>
            <div className="transformer-shape-table-wrap">
              <table className="transformer-shape-table">
                <thead><tr><th>Block</th><th>Operation</th><th>Input shape</th><th>Output shape</th></tr></thead>
                <tbody>
                  {analysis.shapeTrace.map((step, index) => (
                    <tr key={index}>
                      <td>{step.block}</td>
                      <td>{step.operation}</td>
                      <td><code>[{step.inputShape.join(", ")}]</code></td>
                      <td><code>[{step.outputShape.join(", ")}]</code></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="transformer-summary">
            <div className="transformer-summary-heading">
              <BrainCircuit size={16} />
              <div><strong>Selected token: {active.text}</strong><span>Position {active.position} · {active.known ? "Known vocabulary" : "Unknown token"}</span></div>
            </div>
            <div className="transformer-metrics">
              <Metric label="Tokens" value={analysis.tokens.length} />
              <Metric label="Embedding" value={config.embeddingSize + "D"} />
              <Metric label="Heads" value={config.numHeads} />
              <Metric label="Blocks" value={config.numBlocks} />
            </div>
          </section>
        </>
      )}

      {settings.nerdMode && active && (
        <NerdModePanel
          title="Multi-head scaled dot-product attention and residual block composition"
          description="Q, K, and V are projected, split across heads, masked, and normalized independently. Head outputs are concatenated, projected, and passed through residual LayerNorm and a feed-forward sublayer."
        >
          <div className="nerd-equation-grid">
            <div className="nerd-equation-block">
              <span>Attention</span>
              <code>softmax((QKᵀ / √dₖ) + M)V</code>
              <p>{config.numHeads} heads · head dimension {config.embeddingSize / config.numHeads} · {config.attentionMode} mask.</p>
            </div>
            <div className="nerd-equation-block">
              <span>Head composition</span>
              <code>Concat(head₁, …, headₕ)Wᴼ</code>
              <p>Selected head weights: {analysis.attention.weights.map((weight) => weight.toFixed(3)).join(", ")}.</p>
            </div>
            <div className="nerd-equation-block">
              <span>Layer normalization</span>
              <code>γ ⊙ ((x − μ) / √(σ² + ε)) + β</code>
              <p>γ = {normScale.toFixed(2)} · β = {normBias.toFixed(2)} · ε = 1e−5.</p>
            </div>
            <div className="nerd-equation-block">
              <span>Feed-forward sublayer</span>
              <code>LN(H + W₂ ReLU(W₁H + b₁) + b₂)</code>
              <p>{config.embeddingSize} → {config.feedForwardSize} → {config.embeddingSize}; {config.numBlocks} blocks.</p>
            </div>
          </div>
          <p className="nerd-panel-footnote">Fixed educational vocabulary and deterministic seeded demonstration weights. The core implements attention and block execution, not language-model training or pretrained model compatibility.</p>
        </NerdModePanel>
      )}

      <p className="transformer-disclaimer">
        Educational transformer core · seeded demo weights · local execution only
      </p>
    </main>
  );
}
