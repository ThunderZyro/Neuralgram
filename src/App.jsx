import { useState } from "react";
import { BlockMath } from "react-katex";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity, ArrowDown, ArrowRight, BookOpen, BrainCircuit,
  CircleDot, GitBranch, Layers3, Sparkles, Zap
} from "lucide-react";
import NeuronDiagram from "./components/NeuronDiagram.jsx";

function Header() {
  return (
    <header className="topbar">
      <a className="brand" href="#top" aria-label="Neuralgram home">
        <span className="brand-mark"><BrainCircuit size={21} strokeWidth={1.9} /></span>
        <span>NEURAL<span className="brand-accent">GRAM</span></span>
      </a>
      <div className="topbar-right">
        <span className="topbar-status"><span className="status-dot" /> LEARNING MODE</span>
        <a className="github-link" href="https://github.com/ThunderZyro/Neuralgram" target="_blank" rel="noreferrer">
          <GitBranch size={15} /> Source
        </a>
      </div>
    </header>
  );
}

function ModeSwitch({ mode, setMode }) {
  return (
    <div className="mode-switch" role="group" aria-label="Explanation mode">
      <button className={mode === "visual" ? "mode-button active" : "mode-button"} onClick={() => setMode("visual")} aria-pressed={mode === "visual"}>
        <Sparkles size={15} /> Visual
      </button>
      <button className={mode === "math" ? "mode-button active" : "mode-button"} onClick={() => setMode("math")} aria-pressed={mode === "math"}>
        <Activity size={15} /> Math
      </button>
    </div>
  );
}

function Explanation({ mode, neuronCount }) {
  return (
    <AnimatePresence mode="wait">
      {mode === "visual" ? (
        <motion.div key="visual" className="explanation-content" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} transition={{ duration: 0.2 }}>
          <h3>What are neurons?</h3>
          <p className="explanation-lead">
            Think of a neuron as a tiny processing unit. It receives information, works with it, and passes a result forward.
          </p>
          <div className="concept-list">
            <div className="concept-row">
              <span className="concept-icon blue"><CircleDot size={19} /></span>
              <div><strong>Circle = Neuron</strong><span>One circle represents one neuron. Two circles represent two neurons.</span></div>
            </div>
            <div className="concept-row">
              <span className="concept-icon purple"><GitBranch size={19} /></span>
              <div><strong>Line = Connection</strong><span>A connection carries information from one neuron to another.</span></div>
            </div>
            <div className="concept-row">
              <span className="concept-icon green"><Zap size={19} /></span>
              <div><strong>Signal = Information</strong><span>The animated dot represents a signal travelling along a connection.</span></div>
            </div>
          </div>
          <div className="simple-summary">
            <span className="summary-count">{neuronCount}</span>
            <span><strong>{neuronCount === 1 ? "input neuron" : "input neurons"}</strong><small>shown as {neuronCount} {neuronCount === 1 ? "circle" : "circles"} in the diagram</small></span>
          </div>
        </motion.div>
      ) : (
        <motion.div key="math" className="explanation-content" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} transition={{ duration: 0.2 }}>
          <h3>The mathematical view</h3>
          <p className="explanation-lead">A neuron combines its inputs, then passes the result through an activation function.</p>
          <div className="equation-card">
            <BlockMath math="z = \\sum_{i=1}^{n} x_i w_i + b" />
            <div className="equation-divider" />
            <BlockMath math="y = f(z)" />
          </div>
          <div className="variable-grid">
            <div><b>x</b><span>Input value</span></div>
            <div><b>w</b><span>Weight</span></div>
            <div><b>b</b><span>Bias</span></div>
            <div><b>f</b><span>Activation function</span></div>
          </div>
          <p className="math-note">The weights and bias are adjustable values. Training changes them so the network can produce more useful outputs.</p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function NeuronExplorer() {
  const [neuronCount, setNeuronCount] = useState(2);
  const [mode, setMode] = useState("visual");
  const [expanded, setExpanded] = useState(false);

  return (
    <section className="explorer-card" id="explorer">
      <div className="section-card-heading">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> INTERACTIVE EXPLORER</div>
          <h2>Meet the neuron.</h2>
          <p>Change the network and watch the diagram respond.</p>
        </div>
        <span className="live-pill"><span className="status-dot" /> LIVE DEMO</span>
      </div>

      <div className="explorer-layout">
        <div className="diagram-panel">
          <div className="panel-topline">
            <span className="panel-label">NEURAL NETWORK DIAGRAM</span>
            <span className="panel-index">01 / 01</span>
          </div>
          <NeuronDiagram neuronCount={neuronCount} />
          <div className="control-panel">
            <div className="control-title">
              <label htmlFor="neuron-count">Number of input neurons</label>
              <output htmlFor="neuron-count">{neuronCount}</output>
            </div>
            <input
              id="neuron-count"
              className="neuron-slider"
              type="range"
              min="1"
              max="3"
              step="1"
              value={neuronCount}
              onChange={(event) => setNeuronCount(Number(event.target.value))}
            />
            <div className="slider-labels"><span>1 neuron</span><span>2 neurons</span><span>3 neurons</span></div>
          </div>
          <div className="diagram-takeaway">
            <div className="takeaway-icon"><Layers3 size={18} /></div>
            <p><strong>{neuronCount} {neuronCount === 1 ? "neuron" : "neurons"} = {neuronCount} {neuronCount === 1 ? "circle" : "circles"}</strong><span>Try changing the slider to see the input layer change.</span></p>
          </div>
        </div>

        <div className="explanation-panel">
          <div className="panel-topline">
            <span className="panel-label">UNDERSTAND IT</span>
            <span className="beginner-pill">BEGINNER FRIENDLY</span>
          </div>
          <ModeSwitch mode={mode} setMode={setMode} />
          <Explanation mode={mode} neuronCount={neuronCount} />
          <button className="details-toggle" onClick={() => setExpanded((value) => !value)} aria-expanded={expanded}>
            {expanded ? "Hide the extra detail" : "Show one more detail"} <ArrowDown size={15} className={expanded ? "rotate-arrow" : ""} />
          </button>
          <AnimatePresence>
            {expanded && (
              <motion.div className="extra-detail" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
                <strong>Why do we need more than one neuron?</strong>
                <p>A network can combine many small processing units. Earlier layers can detect simpler patterns, while later layers can combine information into more complex patterns.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

function App() {
  return (
    <div className="app-shell" id="top">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <Header />
      <main className="main-content">
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-line" /> MODULE 01 <span className="eyebrow-muted">/ FOUNDATIONS</span></div>
            <h1>Neural networks,<br /><span>made visible.</span></h1>
            <p className="hero-description">Explore the tiny building blocks behind machine learning. Start with circles and connections, then discover the mathematics when you're ready.</p>
            <a className="primary-link" href="#explorer">Explore the neuron <ArrowRight size={16} /></a>
          </div>
          <div className="hero-visual" aria-hidden="true">
            <div className="hero-orbit orbit-one" />
            <div className="hero-orbit orbit-two" />
            <div className="hero-core"><BrainCircuit size={54} strokeWidth={1.25} /></div>
            <span className="orbit-node node-a" />
            <span className="orbit-node node-b" />
            <span className="orbit-node node-c" />
            <span className="orbit-node node-d" />
            <span className="hero-coordinate coordinate-a">w₁</span>
            <span className="hero-coordinate coordinate-b">x₂</span>
            <span className="hero-coordinate coordinate-c">Σ</span>
          </div>
        </section>

        <div className="module-strip">
          <div className="module-strip-icon"><BookOpen size={17} /></div>
          <div><strong>Start simple. Go deeper when you're ready.</strong><span>Every concept will have a visual explanation and an optional math view.</span></div>
          <span className="module-counter">01 <i>/</i> 08</span>
        </div>

        <NeuronExplorer />

        <footer className="footer">
          <a className="footer-brand" href="#top"><BrainCircuit size={16} /> NEURALGRAM</a>
          <span>Built for curiosity, one neuron at a time.</span>
          <a href="https://github.com/ThunderZyro/Neuralgram" target="_blank" rel="noreferrer">Open source <ArrowRight size={13} /></a>
        </footer>
      </main>
    </div>
  );
}

export default App;