import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Minus, Play, Plus, RotateCcw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import NetworkCanvas from "../components/NetworkCanvas.jsx";
import NerdModePanel from "../components/NerdModePanel.jsx";
import { useThemeSettings } from "../context/ThemeContext.jsx";

function CountControl({ label, value, min = 1, max = 50, onChange }) {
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
  const [hiddenSizes, setHiddenSizes] = useState([3, 3]);
  const [outputCount, setOutputCount] = useState(2);
  const [selectedNode, setSelectedNode] = useState("0:0");

  const layers = useMemo(() => [
    { id: "input", label: "Input", kind: "input", count: inputCount },
    ...hiddenSizes.map((count, index) => ({
      id: "hidden-" + (index + 1), label: "Hidden " + (index + 1), kind: "hidden", count,
    })),
    { id: "output", label: "Output", kind: "output", count: outputCount },
  ], [inputCount, hiddenSizes, outputCount]);

  useEffect(() => {
    const [layerIndex, neuronIndex] = selectedNode.split(":").map(Number);
    const selectedLayer = layers[layerIndex];
    if (!selectedLayer || neuronIndex >= selectedLayer.count) setSelectedNode("0:0");
  }, [layers, selectedNode]);

  const [selectedLayerIndex, selectedNeuronIndex] = selectedNode.split(":").map(Number);
  const selectedLayer = layers[selectedLayerIndex] || layers[0];
  const selectedTitle = selectedLayer.label + " / N" + (selectedNeuronIndex + 1);
  const totalNeurons = layers.reduce((total, layer) => total + layer.count, 0);
  const connections = layers.slice(0, -1).reduce(
    (total, layer, index) => total + layer.count * layers[index + 1].count,
    0
  );
  const trainableParameters = connections + layers.slice(1).reduce((total, layer) => total + layer.count, 0);
  const layerSizes = layers.map((layer) => layer.count);
  const incomingConnections = selectedLayerIndex > 0 ? layers[selectedLayerIndex - 1].count : 0;
  const outgoingConnections = selectedLayerIndex < layers.length - 1 ? layers[selectedLayerIndex + 1].count : 0;

  const updateHiddenSize = (index, value) => {
    setHiddenSizes((current) => current.map((size, itemIndex) => itemIndex === index ? value : size));
  };
  const addHiddenLayer = () => setHiddenSizes((current) => current.length < 4 ? [...current, 3] : current);
  const removeHiddenLayer = () => setHiddenSizes((current) => current.length > 1 ? current.slice(0, -1) : current);

  const reset = () => {
    setInputCount(3);
    setHiddenSizes([3, 3]);
    setOutputCount(2);
    setSelectedNode("0:0");
  };

  const runForwardPass = () => {
    navigate("/learn/forward-pass", {
      state: {
        architecture: {
          inputCount,
          hiddenSizes: [...hiddenSizes],
          outputCount,
        },
      },
    });
  };

  return (
    <main id="main-content" tabIndex={-1} className="main-content workspace-page">
      <div className="page-heading">
        <div>
          <h1 className="selectable-text">{settings.nerdMode ? <>Feedforward <span>Topology.</span></> : <>Network <span>Architecture.</span></>}</h1>
          {settings.showExplanations && <p>Set each layer independently, inspect individual neurons, and review the network's size.</p>}
        </div>
        <button type="button" className="run-forward-button" onClick={runForwardPass}><Play size={14} fill="currentColor" /> Run pass <ArrowRight size={15} /></button>
      </div>

      <section className="architecture-layout">
        <div className="canvas-card architecture-card">
          <NetworkCanvas
            layers={layers}
            selectedNode={selectedNode}
            onSelectNode={setSelectedNode}
            showLabels={settings.showDiagramLabels}
            animationIntensity={settings.animationIntensity}
            animationSpeed={settings.animationSpeed}
          />
          <div className="architecture-summary">
            <span>{layers.map((layer) => layer.count).join(" → ")}</span>
            <span>{totalNeurons} neurons</span>
            <span>{connections.toLocaleString()} connections</span>
            <span>{trainableParameters.toLocaleString()} parameters</span>
          </div>
        </div>

        <aside className="architecture-side">
          <div className="inspector-card architecture-inspector">
            <span className={"layer-tag " + selectedLayer.kind}>{selectedLayer.label.toUpperCase()}</span>
            <h2>{selectedTitle}</h2>
            {settings.showExplanations && (
              <p>{selectedLayer.kind === "input"
                ? "Receives one input value and sends it to every neuron in the next layer."
                : selectedLayer.kind === "output"
                  ? "Receives signals from the previous layer and produces a final network value."
                  : "Receives the previous layer's signals, combines them, and passes a value onward."}</p>
            )}
            <div className="architecture-node-flow" aria-label="Selected neuron's connections">
              <div><span>Incoming connections</span><strong>{incomingConnections || "—"}</strong></div>
              <div><span>Outgoing connections</span><strong>{outgoingConnections || "—"}</strong></div>
            </div>
          </div>

          <div className="controls-card">
            <div className="card-heading compact-heading">
              <h2>{settings.nerdMode ? "Layer Tensor Dimensions" : "Layers"}</h2>
              <button type="button" className="reset-button" onClick={reset} title="Reset architecture" aria-label="Reset architecture"><RotateCcw size={15} /></button>
            </div>
            <CountControl label="Input" value={inputCount} onChange={setInputCount} />
            <div className="hidden-layer-controls">
              {hiddenSizes.map((count, index) => (
                <CountControl
                  key={index}
                  label={"Hidden " + (index + 1)}
                  value={count}
                  onChange={(value) => updateHiddenSize(index, value)}
                />
              ))}
            </div>
            <div className="layer-action-row">
              <button type="button" className="layer-action-button" onClick={addHiddenLayer} disabled={hiddenSizes.length >= 4}><Plus size={13} /> Add layer</button>
              <button type="button" className="layer-action-button" onClick={removeHiddenLayer} disabled={hiddenSizes.length <= 1}><Minus size={13} /> Remove last</button>
            </div>
            <CountControl label="Output" value={outputCount} onChange={setOutputCount} />
            {settings.showExplanations && <p className="architecture-limit-note">Up to 50 neurons per layer and 4 hidden layers. Each non-input neuron has one bias parameter.</p>}
          </div>
        </aside>
      </section>
      {settings.nerdMode && (
        <NerdModePanel
          title="Layer-wise tensor topology and parameter cardinality"
          description="The architecture is a composition of fully connected affine transformations interleaved with element-wise nonlinearities. Each layer is characterized by a source dimension, a target dimension, and an associated parameter block."
        >
          <div className="nerd-equation-grid">
            <div className="nerd-equation-block">
              <span>Layer-shape signature</span>
              <code>n = [{layerSizes.join(", ")}]</code>
              <p>The ordered tuple specifies the dimensionality of the input representation and every successive hidden or output representation.</p>
            </div>
            <div className="nerd-equation-block">
              <span>Weight tensor dimensions</span>
              <code>W⁽ˡ⁾ ∈ ℝ^(nₗ × nₗ₋₁)</code>
              <p>For each transition, the matrix has one row per destination neuron and one column per source neuron.</p>
            </div>
            <div className="nerd-equation-block">
              <span>Trainable parameter cardinality</span>
              <code>P = Σₗ₌₁ᴸ nₗ(nₗ₋₁ + 1)</code>
              <p>Current parameter count: {trainableParameters.toLocaleString()} = {connections.toLocaleString()} connection coefficients + {trainableParameters - connections} bias terms.</p>
            </div>
            <div className="nerd-equation-block">
              <span>Connectivity cardinality</span>
              <code>|E| = Σₗ₌₁ᴸ nₗ₋₁nₗ</code>
              <p>The dense inter-layer connectivity induces {connections.toLocaleString()} directed weighted edges across {layers.length - 1} layer transitions.</p>
            </div>
          </div>
          <p className="nerd-panel-footnote">The network's trainable state is the direct product of all layer-specific weight spaces and bias vectors. The input layer contributes no trainable bias vector.</p>
        </NerdModePanel>
      )}
    </main>
  );
}
