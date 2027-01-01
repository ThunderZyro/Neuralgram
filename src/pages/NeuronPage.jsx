import { useEffect, useState } from "react";
import { Activity, CircleDot, Zap } from "lucide-react";
import { BlockMath } from "react-katex";
import NeuronDiagram from "../components/NeuronDiagram.jsx";
import { useThemeSettings } from "../context/ThemeContext.jsx";

function ExplanationMode({ mode, onChange }) {
  return (
    <div className="mode-switch" role="group" aria-label="Explanation mode">
      <button type="button" className={mode === "visual" ? "mode-button active" : "mode-button"} onClick={() => onChange("visual")} aria-pressed={mode === "visual"}>Visual</button>
      <button type="button" className={mode === "math" ? "mode-button active" : "mode-button"} onClick={() => onChange("math")} aria-pressed={mode === "math"}><Activity size={14} /> Math</button>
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

  useEffect(() => {
    setMode(settings.defaultExplanation);
  }, [settings.defaultExplanation]);

  const changeNeuronCount = (value) => {
    const next = Number(value);
    setNeuronCount(next);
    if (!isOutput && neuronNumber > next) setSelectedNeuron("input-1");
  };

  return (
    <main className="main-content workspace-page">
      <div className="page-heading">
        <div>
          <h1>Neuron <span>Explorer.</span></h1>
          {settings.showExplanations && <p>Select a node to inspect its role and connection.</p>}
        </div>
      </div>

      <section className="neuron-layout">
        <div className="canvas-card neuron-canvas-card">
          <NeuronDiagram
            neuronCount={neuronCount}
            selectedNeuron={selectedNeuron}
            onSelectNeuron={setSelectedNeuron}
            showLabels={settings.showDiagramLabels}
            animationIntensity={settings.animationIntensity}
            animationSpeed={settings.animationSpeed}
          />
          <div className="neuron-count-control">
            <div><label htmlFor="neuron-count">Input neurons</label><output>{neuronCount}</output></div>
            <input id="neuron-count" type="range" min="1" max="5" value={neuronCount} onChange={(event) => changeNeuronCount(event.currentTarget.value)} />
            <div className="range-hints"><span>1</span><span>5</span></div>
          </div>
        </div>

        <aside className="neuron-side">
          <div className="inspector-card">
            <div className="selected-title">
              <span className={isOutput ? "selected-icon output" : "selected-icon"}>{isOutput ? <Zap size={18} /> : <CircleDot size={18} />}</span>
              <h2>{title}</h2>
            </div>
            <ExplanationMode mode={mode} onChange={setMode} />
            {settings.showExplanations && (
              mode === "visual"
                ? <p>{isOutput ? "Combines incoming signals into a result." : "Represents one input. Its connection weight controls how strongly it contributes."}</p>
                : <div className="neuron-math">
                    {isOutput
                      ? <><BlockMath math="z = \\sum_{i=1}^{n} x_i w_i + b" /><BlockMath math="y = f(z)" /></>
                      : <BlockMath math={"x_{" + neuronNumber + "} \\cdot w_{" + neuronNumber + "}"} />}
                  </div>
            )}
            {!settings.showExplanations && mode === "math" && (
              <div className="neuron-math">
                {isOutput
                  ? <BlockMath math="z = \\sum_{i=1}^{n} x_i w_i + b" />
                  : <BlockMath math={"x_{" + neuronNumber + "} \\cdot w_{" + neuronNumber + "}"} />}
              </div>
            )}
          </div>
          <div className="neuron-selection-summary">
            <span>{neuronCount} INPUTS</span>
            <span>1 OUTPUT</span>
          </div>
        </aside>
      </section>
    </main>
  );
}
