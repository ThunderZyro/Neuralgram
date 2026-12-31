import { useState } from "react";
import { Activity, ArrowLeft, ArrowRight, CircleDot, GitBranch, Sparkles, Zap } from "lucide-react";
import { BlockMath } from "react-katex";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import NeuronDiagram from "../components/NeuronDiagram.jsx";
import { useThemeSettings } from "../context/ThemeContext.jsx";

function ExplanationMode({ mode, onChange }) {
  return (
    <div className="mode-switch" role="group" aria-label="Explanation mode">
      <button className={mode === "visual" ? "mode-button active" : "mode-button"} onClick={() => onChange("visual")} aria-pressed={mode === "visual"}>
        <Sparkles size={15} /> Visual
      </button>
      <button className={mode === "math" ? "mode-button active" : "mode-button"} onClick={() => onChange("math")} aria-pressed={mode === "math"}>
        <Activity size={15} /> Math
      </button>
    </div>
  );
}

function SelectedNeuronInfo({ selectedNeuron, neuronCount, mode }) {
  const isOutput = selectedNeuron === "output";
  const neuronNumber = isOutput ? null : Number(selectedNeuron.split("-")[1]);
  const title = isOutput ? "Output neuron" : "Input neuron " + neuronNumber;

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={selectedNeuron + "-" + mode}
        className="selected-neuron-info"
        initial={{ opacity: 0, y: 7 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -5 }}
        transition={{ duration: 0.18 }}
      >
        <div className="selected-info-heading">
          <span className={"selected-info-icon " + (isOutput ? "output" : "input")}>
            {isOutput ? <Zap size={18} /> : <CircleDot size={18} />}
          </span>
          <div><span className="panel-label">SELECTED UNIT</span><h3>{title}</h3></div>
        </div>
        {mode === "visual" ? (
          <p>
            {isOutput
              ? "The output neuron receives signals from the input neurons, combines the information, and passes a result onward. It is the result side of this small example network."
              : "An input neuron is one place where information enters this layer. It sends a signal along its connection. The connection's weight affects how strongly this input contributes to the next neuron."}
          </p>
        ) : (
          <div className="selected-math-copy">
            {isOutput ? (
              <>
                <BlockMath math="z = \\sum_{i=1}^{n} x_i w_i + b" />
                <BlockMath math="y = f(z)" />
                <p>The output neuron combines weighted inputs, adds a bias, and applies an activation function.</p>
              </>
            ) : (
              <>
                <BlockMath math={"x_{" + neuronNumber + "} \\cdot w_{" + neuronNumber + "}"} />
                <p>This input contributes to the weighted sum. Here, n = {neuronCount} input {neuronCount === 1 ? "neuron" : "neurons"}.</p>
              </>
            )}
          </div>
        )}
        <div className="info-footnote">{isOutput ? "OUTPUT LAYER" : "INPUT LAYER"} · SELECT ANY CIRCLE TO INSPECT IT</div>
      </motion.div>
    </AnimatePresence>
  );
}

export default function NeuronPage() {
  const { settings } = useThemeSettings();
  const [neuronCount, setNeuronCount] = useState(3);
  const [selectedNeuron, setSelectedNeuron] = useState("input-1");
  const [mode, setMode] = useState(settings.defaultExplanation);

  const safeSelectedNeuron = selectedNeuron === "output" || Number(selectedNeuron.split("-")[1]) <= neuronCount
    ? selectedNeuron
    : "input-1";

  return (
    <main className="main-content lesson-page">
      <div className="breadcrumbs"><Link to="/">Home</Link><span>/</span><span>Foundations</span><span>/</span><strong>Neurons</strong></div>

      <section className="lesson-heading">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> MODULE 01 <span className="eyebrow-muted">/ FOUNDATIONS</span></div>
          <h1>Understanding <span>neurons.</span></h1>
          <p>Explore the circles, follow the signals, and learn what each part does.</p>
        </div>
        <span className="beginner-pill">BEGINNER FRIENDLY</span>
      </section>

      <section className="lesson-workspace">
        <div className="lesson-canvas-card">
          <div className="canvas-header">
            <div><span className="panel-label">INTERACTIVE NEURAL NETWORK</span><h2>Neuron canvas</h2></div>
            <span className="live-pill"><span className="status-dot" /> LIVE</span>
          </div>

          <div className="diagram-stage">
            <NeuronDiagram
              neuronCount={neuronCount}
              selectedNeuron={safeSelectedNeuron}
              onSelectNeuron={setSelectedNeuron}
              showLabels={settings.showDiagramLabels}
              animationIntensity={settings.animationIntensity}
            />
          </div>

          <div className="canvas-controls">
            <div className="control-title">
              <label htmlFor="neuron-count">Input neurons</label>
              <output htmlFor="neuron-count">{neuronCount}</output>
            </div>
            <input
              id="neuron-count"
              className="neuron-slider"
              type="range"
              min="1"
              max="5"
              step="1"
              value={neuronCount}
              onChange={(event) => setNeuronCount(Number(event.target.value))}
            />
            <div className="slider-labels"><span>1 neuron</span><span>3 neurons</span><span>5 neurons</span></div>
            <p className="control-hint">Change the number of input circles. Select a circle to inspect that neuron.</p>
          </div>

          <div className="canvas-status-row">
            <span><i className="legend-dot input-dot" /> {neuronCount} input {neuronCount === 1 ? "neuron" : "neurons"}</span>
            <span><i className="legend-dot output-dot" /> 1 output neuron</span>
            <span><i className="legend-line" /> {neuronCount} connections</span>
          </div>
        </div>

        <aside className="lesson-side-panel">
          <div className="side-panel-heading">
            <div><span className="panel-label">LEARNING PANEL</span><h2>Understand it</h2></div>
          </div>
          <ExplanationMode mode={mode} onChange={setMode} />
          <SelectedNeuronInfo selectedNeuron={safeSelectedNeuron} neuronCount={neuronCount} mode={mode} />

          <div className="concept-mini-list">
            <div><span className="concept-icon blue"><CircleDot size={17} /></span><p><strong>Circle</strong><small>One neuron</small></p></div>
            <div><span className="concept-icon purple"><GitBranch size={17} /></span><p><strong>Line</strong><small>A connection</small></p></div>
            <div><span className="concept-icon green"><Zap size={17} /></span><p><strong>Moving dot</strong><small>A signal travelling</small></p></div>
          </div>
        </aside>
      </section>

      <section className="lesson-bottom-card">
        <div>
          <span className="eyebrow"><span className="eyebrow-line" /> THE BIG IDEA</span>
          <h2>A network is made of connected neurons.</h2>
          <p>Each neuron performs a small calculation. Connections carry its information to other neurons. Many connected neurons can work together to learn patterns.</p>
        </div>
        <Link className="text-link" to="/"><ArrowLeft size={15} /> Back to home</Link>
      </section>

      <footer className="footer">
        <Link className="footer-brand" to="/">NEURALGRAM</Link>
        <span>Lesson 01 · The neuron</span>
        <a href="https://github.com/ThunderZyro/Neuralgram" target="_blank" rel="noreferrer">Open source <ArrowRight size={13} /></a>
      </footer>
    </main>
  );
}