import { useState } from "react";
import { Activity, ArrowLeft, CircleDot, Zap } from "lucide-react";
import { BlockMath } from "react-katex";
import { Link } from "react-router-dom";
import NeuronDiagram from "../components/NeuronDiagram.jsx";
import { useThemeSettings } from "../context/ThemeContext.jsx";

function ExplanationMode({ mode, onChange }) {
  return (
    <div className="mode-switch" role="group" aria-label="Explanation mode">
      <button className={mode === "visual" ? "mode-button active" : "mode-button"} onClick={() => onChange("visual")} aria-pressed={mode === "visual"}>Visual</button>
      <button className={mode === "math" ? "mode-button active" : "mode-button"} onClick={() => onChange("math")} aria-pressed={mode === "math"}><Activity size={14} /> Math</button>
    </div>
  );
}

export default function NeuronPage() {
  const { settings } = useThemeSettings();
  const [neuronCount, setNeuronCount] = useState(3);
  const [selectedNeuron, setSelectedNeuron] = useState("input-1");
  const [mode, setMode] = useState(settings.defaultExplanation);
  const isOutput = selectedNeuron === "output";
  const neuronNumber = isOutput ? null : Number(selectedNeuron.split("-")[1]);
  const title = isOutput ? "Output neuron" : "Input neuron " + neuronNumber;

  return (
    <main className="main-content workspace-page">
      <div className="page-heading">
        <div><span className="eyebrow"><span className="eyebrow-line" /> MODULE 01</span><h1>The <span>Neuron.</span></h1><p>Inspect the inputs and follow their connections.</p></div>
        <span className="version-chip">FOUNDATIONS</span>
      </div>

      <section className="neuron-layout">
        <div className="canvas-card neuron-canvas-card">
          <div className="card-heading"><div><span className="panel-label">INTERACTIVE DIAGRAM</span><h2>Single neuron model</h2></div><span className="live-mark"><i /> LIVE</span></div>
          <div className="diagram-stage">
            <NeuronDiagram
              neuronCount={neuronCount}
              selectedNeuron={selectedNeuron}
              onSelectNeuron={setSelectedNeuron}
              showLabels={settings.showDiagramLabels}
              animationIntensity={settings.animationIntensity}
            />
          </div>
          <div className="neuron-count-control">
            <div><label htmlFor="neuron-count">Input neurons</label><output>{neuronCount}</output></div>
            <input id="neuron-count" type="range" min="1" max="5" value={neuronCount} onChange={(event) => {
              const next = Number(event.target.value);
              setNeuronCount(next);
              if (!isOutput && neuronNumber > next) setSelectedNeuron("input-1");
            }} />
            <div className="range-hints"><span>1</span><span>5</span></div>
          </div>
        </div>

        <aside className="neuron-side">
          <div className="inspector-card">
            <span className="panel-label">SELECTED NEURON</span>
            <div className="selected-title"><span className={isOutput ? "selected-icon output" : "selected-icon"}>{isOutput ? <Zap size={18} /> : <CircleDot size={18} />}</span><h2>{title}</h2></div>
            <ExplanationMode mode={mode} onChange={setMode} />
            {mode === "visual" ? (
              <p>{isOutput ? "Combines incoming signals and passes a result onward." : "Represents one input value. Its connection weight changes how strongly it contributes to the next neuron."}</p>
            ) : (
              <div className="neuron-math">
                {isOutput ? <><BlockMath math="z = \\sum_{i=1}^{n} x_i w_i + b" /><BlockMath math="y = f(z)" /></> : <BlockMath math={"x_{" + neuronNumber + "} \\cdot w_{" + neuronNumber + "}"} />}
              </div>
            )}
          </div>
          <div className="quick-key">
            <span><i className="key-dot input-key" /> Neuron</span>
            <span><i className="key-line" /> Connection</span>
            <span><i className="key-dot signal-key" /> Signal</span>
          </div>
          <Link className="back-link" to="/"><ArrowLeft size={14} /> All modules</Link>
        </aside>
      </section>
      <footer className="footer"><span className="footer-brand">NEURALGRAM / NEURON</span><span>{neuronCount} inputs · 1 output</span><span>01 / 02</span></footer>
    </main>
  );
}