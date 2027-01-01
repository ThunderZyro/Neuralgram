import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Minus, Play, Plus, RotateCcw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import NetworkCanvas from "../components/NetworkCanvas.jsx";
import { useThemeSettings } from "../context/ThemeContext.jsx";

function CountControl({ label, value, min, max, onChange }) {
  return (
    <div className="architecture-control">
      <div><strong>{label}</strong><span>{value}</span></div>
      <div className="stepper">
        <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={"Decrease " + label}><Minus size={14} /></button>
        <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={"Increase " + label}><Plus size={14} /></button>
      </div>
    </div>
  );
}

export default function ArchitecturePage() {
  const { settings } = useThemeSettings();
  const navigate = useNavigate();
  const [inputCount, setInputCount] = useState(3);
  const [hiddenLayerCount, setHiddenLayerCount] = useState(2);
  const [hiddenNeuronCount, setHiddenNeuronCount] = useState(3);
  const [outputCount, setOutputCount] = useState(2);
  const [selectedNode, setSelectedNode] = useState("0:0");

  const layers = useMemo(() => [
    { id: "input", label: "Input", kind: "input", count: inputCount },
    ...Array.from({ length: hiddenLayerCount }, (_, index) => ({
      id: "hidden-" + (index + 1), label: "Hidden " + (index + 1), kind: "hidden", count: hiddenNeuronCount,
    })),
    { id: "output", label: "Output", kind: "output", count: outputCount },
  ], [inputCount, hiddenLayerCount, hiddenNeuronCount, outputCount]);

  useEffect(() => {
    const parts = selectedNode.split(":").map(Number);
    const layer = layers[parts[0]];
    if (!layer || parts[1] >= layer.count) setSelectedNode("0:0");
  }, [layers, selectedNode]);

  const selectedParts = selectedNode.split(":").map(Number);
  const selectedLayer = layers[selectedParts[0]] || layers[0];
  const selectedTitle = selectedLayer.label + " neuron " + (selectedParts[1] + 1);
  const totalNeurons = layers.reduce((total, layer) => total + layer.count, 0);
  const connections = layers.slice(0, -1).reduce((total, layer, index) => total + layer.count * layers[index + 1].count, 0);

  const reset = () => {
    setInputCount(3);
    setHiddenLayerCount(2);
    setHiddenNeuronCount(3);
    setOutputCount(2);
    setSelectedNode("0:0");
  };

  const runForwardPass = () => {
    navigate("/learn/forward-pass", {
      state: {
        architecture: {
          inputCount,
          hiddenSizes: Array.from({ length: hiddenLayerCount }, () => hiddenNeuronCount),
          outputCount,
        },
      },
    });
  };

  return (
    <main className="main-content workspace-page">
      <div className="page-heading">
        <div><span className="eyebrow"><span className="eyebrow-line" /> MODULE 02</span><h1>Network <span>Architecture.</span></h1><p>Build larger networks and inspect any neuron.</p></div>
        <div className="architecture-heading-actions">
          <button type="button" className="run-forward-button" onClick={runForwardPass}><Play size={14} fill="currentColor" /> Run forward pass <ArrowRight size={15} /></button>
          <span className="version-chip">V0.5.1</span>
        </div>
      </div>

      <section className="architecture-layout">
        <div className="canvas-card architecture-card">
          <div className="card-heading"><div><span className="panel-label">LIVE NETWORK</span><h2>Architecture canvas</h2></div><span className="live-mark"><i /> LIVE</span></div>
          <NetworkCanvas
            layers={layers}
            selectedNode={selectedNode}
            onSelectNode={setSelectedNode}
            showLabels={settings.showDiagramLabels}
            animationIntensity={settings.animationIntensity}
          />
          <div className="architecture-summary">
            <span>{layers.map((layer) => layer.count).join(" → ")}</span>
            <span>{totalNeurons} neurons</span>
            <span>{connections.toLocaleString()} connections</span>
          </div>
        </div>

        <aside className="architecture-side">
          <div className="inspector-card">
            <span className="panel-label">SELECTED NEURON</span>
            <h2>{selectedTitle}</h2>
            <p>{selectedLayer.kind === "input" ? "Receives one piece of information at the start of the network." : selectedLayer.kind === "output" ? "Produces a final value from the information passed through the network." : "Receives signals from the previous layer and passes its result to the next layer."}</p>
            <span className={"layer-tag " + selectedLayer.kind}>{selectedLayer.label.toUpperCase()}</span>
          </div>

          <div className="controls-card">
            <div className="card-heading compact-heading"><div><span className="panel-label">CUSTOMIZE</span><h2>Network controls</h2></div><button className="reset-button" onClick={reset} title="Reset architecture" aria-label="Reset architecture"><RotateCcw size={15} /></button></div>
            <CountControl label="Input neurons" value={inputCount} min={1} max={50} onChange={setInputCount} />
            <CountControl label="Hidden layers" value={hiddenLayerCount} min={1} max={4} onChange={setHiddenLayerCount} />
            <CountControl label="Neurons per hidden layer" value={hiddenNeuronCount} min={1} max={50} onChange={setHiddenNeuronCount} />
            <CountControl label="Output neurons" value={outputCount} min={1} max={50} onChange={setOutputCount} />
            <p className="architecture-limit-note">Up to 50 neurons per layer · 4 hidden layers maximum.</p>
          </div>
        </aside>
      </section>
      <footer className="footer"><span className="footer-brand">NEURALGRAM / ARCHITECTURE</span><span>Next: Forward propagation</span><span>{totalNeurons} nodes · {connections.toLocaleString()} links</span></footer>
    </main>
  );
}
