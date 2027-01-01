import { useMemo, useState } from "react";
import { BrainCircuit, ChevronDown, Sparkles, Workflow } from "lucide-react";
import { useThemeSettings } from "../context/ThemeContext.jsx";
import NerdModePanel from "../components/NerdModePanel.jsx";
import { analyzeTransformer } from "../utils/transformer.js";
import "../transformer.css";

const format = (value) => Number.isFinite(value) ? value.toFixed(3) : "—";

function VectorReadout({ label, values, accent = false }) {
  return (
    <div className={"transformer-vector" + (accent ? " is-accent" : "")}>
      <span>{label}</span>
      <div className="transformer-vector-values">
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

export default function TransformerPage() {
  const { settings } = useThemeSettings();
  const [sentence, setSentence] = useState("the cat sat on mat");
  const [focusIndex, setFocusIndex] = useState(1);
  const [usePositions, setUsePositions] = useState(true);
  const analysis = useMemo(
    () => analyzeTransformer(sentence, focusIndex, usePositions),
    [sentence, focusIndex, usePositions]
  );
  const active = analysis.tokens[analysis.focusIndex];

  return (
    <main id="main-content" tabIndex={-1} className="main-content workspace-page transformer-page">
      <div className="page-heading transformer-page-heading">
        <div>
          <h1 className="selectable-text">
            {settings.nerdMode ? <>Attention <span>Mechanism.</span></> : <>Transformer <span>Explorer.</span></>}
          </h1>
          {settings.showExplanations && !settings.nerdMode && (
            <p>Follow tokens from embeddings through attention and a simplified transformer block.</p>
          )}
        </div>
        <span className="transformer-shape-chip"><Workflow size={13} /> SINGLE HEAD · 4D</span>
      </div>

      <section className="transformer-controls">
        <label className="transformer-text-control">
          <span>Input text</span>
          <input
            value={sentence}
            onChange={(event) => setSentence(event.currentTarget.value)}
            placeholder="Type a short sentence"
            maxLength={180}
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

      {analysis.omittedCount > 0 && (
        <p className="transformer-limit-note" role="status">
          Showing the first 6 tokens. {analysis.omittedCount} extra token{analysis.omittedCount === 1 ? "" : "s"} omitted.
        </p>
      )}

      <section className="transformer-token-section">
        <div className="transformer-section-top">
          <span className="panel-label">INPUT SEQUENCE</span>
          <span className="transformer-count">{analysis.tokens.length} / 6 TOKENS</span>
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
              <StageHeading number="01" title="Embeddings" detail="Token → vector" />
              <div className="transformer-token-meta">
                <strong>{active.text}</strong>
                <span>{active.known ? "VOCAB ID " + active.id : "UNKNOWN · ID 0"}</span>
              </div>
              <VectorReadout label="Embedding" values={active.embedding} />
              <VectorReadout label="Position" values={active.positional} />
              <VectorReadout label={usePositions ? "Combined input" : "Input (position off)"} values={active.input} accent />
              {settings.showExplanations && (
                <p className="transformer-card-note">Each known word uses a small fixed demo vector. Unknown words share the [UNK] vector.</p>
              )}
            </article>

            <article className="transformer-card transformer-attention-card">
              <StageHeading number="02" title="Self-attention" detail="Which tokens matter?" />
              <div className="transformer-qkv-grid">
                <VectorReadout label="Query (Q)" values={analysis.attention.query} />
                <VectorReadout label="Key (K)" values={active ? analysis.attention.keys[analysis.focusIndex] : []} />
                <VectorReadout label="Value (V)" values={active ? analysis.attention.values[analysis.focusIndex] : []} />
              </div>
              <div className="transformer-attention-list">
                <div className="transformer-attention-title"><span>Attention weights</span><small>SUM = 1.000</small></div>
                {analysis.tokens.map((token, index) => (
                  <div className="transformer-attention-row" key={index}>
                    <span className="transformer-attention-token">{token.text}</span>
                    <div className="transformer-attention-track"><i style={{ width: (analysis.attention.weights[index] * 100) + "%" }} /></div>
                    <strong>{(analysis.attention.weights[index] * 100).toFixed(1)}%</strong>
                  </div>
                ))}
              </div>
              <VectorReadout label="Weighted value sum" values={analysis.attention.output} accent />
              {settings.showExplanations && (
                <p className="transformer-card-note">The selected token compares its Query with every Key. Softmax turns the scores into weights for a weighted sum of Values.</p>
              )}
            </article>

            <article className="transformer-card">
              <StageHeading number="03" title="Transformer block" detail="Residual + feed-forward" />
              <div className="transformer-block-flow">
                <div><span>Residual add</span><strong>Input + attention</strong></div>
                <ChevronDown size={14} />
                <div><span>Layer norm</span><strong>Normalize features</strong></div>
                <ChevronDown size={14} />
                <div><span>Feed-forward</span><strong>4 → 6 → 4 · ReLU</strong></div>
                <ChevronDown size={14} />
                <div><span>Residual + norm</span><strong>Final representation</strong></div>
              </div>
              <VectorReadout label="After attention norm" values={analysis.block.normalizedAfterAttention} />
              <VectorReadout label="Feed-forward hidden" values={analysis.block.feedForwardHidden} />
              <VectorReadout label="Block output" values={analysis.block.output} accent />
              {settings.showExplanations && (
                <p className="transformer-card-note">The block adds the attention result, normalizes it, applies a small ReLU network, then adds and normalizes again.</p>
              )}
            </article>
          </section>

          <section className="transformer-summary">
            <div className="transformer-summary-heading">
              <BrainCircuit size={16} />
              <div><strong>Selected token: {active.text}</strong><span>Position {active.position} · {active.known ? "Known vocabulary" : "Unknown token"}</span></div>
            </div>
            <div className="transformer-metrics">
              <Metric label="Tokens" value={analysis.tokens.length} />
              <Metric label="Embedding size" value={4} />
              <Metric label="Attention heads" value={1} />
              <Metric label="Feed-forward" value="4 → 6 → 4" />
            </div>
          </section>
        </>
      )}

      {settings.nerdMode && active && (
        <NerdModePanel
          title="Scaled dot-product self-attention and residual sublayer composition"
          description="For the selected token, the query is compared with every key. A stable softmax produces attention coefficients, which form a weighted sum of the corresponding value vectors."
        >
          <div className="nerd-equation-grid">
            <div className="nerd-equation-block">
              <span>Position encoding</span>
              <code>PE(pos, 2i) = sin(pos / 10000^(2i/d))</code>
              <p>Odd dimensions use cosine. The positional vector is added to the token embedding before projection.</p>
            </div>
            <div className="nerd-equation-block">
              <span>Attention score</span>
              <code>softmax(QKᵀ / √dₖ)</code>
              <p>Selected token attention weights: {analysis.attention.weights.map((weight) => weight.toFixed(3)).join(", ")}.</p>
            </div>
            <div className="nerd-equation-block">
              <span>Residual attention</span>
              <code>LN(X + Attention(X))</code>
              <p>Current normalized vector: {analysis.block.normalizedAfterAttention.map(format).join(", ")}.</p>
            </div>
            <div className="nerd-equation-block">
              <span>Feed-forward sublayer</span>
              <code>LN(H + W₂ ReLU(W₁H + b₁) + b₂)</code>
              <p>Hidden dimension: {FEED_FORWARD_SIZE_LABEL}.</p>
            </div>
          </div>
          <p className="nerd-panel-footnote">Educational simplification: one bidirectional attention head, fixed demonstration weights, no causal mask, dropout, training, learned normalization scale/shift, or multi-head concatenation.</p>
        </NerdModePanel>
      )}

      <p className="transformer-disclaimer">
        Simplified educational model · fixed demo weights · one bidirectional attention head
      </p>
    </main>
  );
}

const FEED_FORWARD_SIZE_LABEL = "6";
