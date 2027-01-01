import { motion } from "framer-motion";
import { formatNumber } from "../utils/forwardPass.js";

function curvePath(source, target) {
  const mid = (source.x + target.x) / 2;
  return "M " + source.x + " " + source.y +
    " C " + mid + " " + source.y + ", " + mid + " " + target.y +
    ", " + target.x + " " + target.y;
}

export default function ForwardPassCanvas({
  model,
  layerValues,
  activeStep,
  showLabels = true,
  animationIntensity = "standard",
}) {
  const width = Math.max(820, (model.layers.length - 1) * 205 + 150);
  const maxCount = Math.max(...model.layers.map((layer) => layer.count));
  const height = Math.max(420, maxCount * 50 + 150);
  const left = 76;
  const right = width - 76;
  const columnGap = (right - left) / Math.max(1, model.layers.length - 1);
  const radius = maxCount > 32 ? 15 : maxCount > 16 ? 18 : 23;
  const valueDigits = maxCount > 32 ? 1 : 2;
  const animated = animationIntensity !== "reduced";

  const positions = model.layers.map((layer, layerIndex) => {
    const x = left + columnGap * layerIndex;
    const spacing = (height - 150) / (layer.count + 1);
    return Array.from({ length: layer.count }, (_, neuronIndex) => ({
      x,
      y: 70 + spacing * (neuronIndex + 1),
      id: layerIndex + ":" + neuronIndex,
      layerIndex,
      neuronIndex,
    }));
  });

  const allEdgePaths = [];
  positions.slice(0, -1).forEach((sourceLayer, layerIndex) => {
    sourceLayer.forEach((source) => {
      positions[layerIndex + 1].forEach((target) => {
        allEdgePaths.push(curvePath(source, target));
      });
    });
  });

  const activeTarget = activeStep
    ? positions[activeStep.layerIndex]?.[activeStep.neuronIndex]
    : null;
  const incomingEdges = activeTarget
    ? positions[activeStep.layerIndex - 1].map((source, index) => ({
        source,
        target: activeTarget,
        term: activeStep.weightedInputs[index],
      }))
    : [];
  const activeEdgePath = incomingEdges
    .map((edge) => curvePath(edge.source, edge.target))
    .join(" ");

  return (
    <div className="forward-canvas-scroll">
      <svg
        className="forward-canvas"
        viewBox={"0 0 " + width + " " + height}
        role="img"
        aria-label="Forward propagation network showing input and calculated neuron values."
      >
        <defs>
          <filter id="forward-glow" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        <path
          d={allEdgePaths.join(" ")}
          fill="none"
          stroke="var(--connection)"
          strokeWidth="1.1"
          opacity=".34"
        />
        {activeEdgePath && (
          <path
            d={activeEdgePath}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.2"
            opacity=".95"
          />
        )}

        {animated && incomingEdges.map((edge, index) => {
          const midX = (edge.source.x + edge.target.x) / 2;
          const midY = (edge.source.y + edge.target.y) / 2;
          return (
            <motion.circle
              key={"signal-" + activeStep.index + "-" + edge.source.id}
              r="4.2"
              fill="var(--accent)"
              filter="url(#forward-glow)"
              initial={{ cx: edge.source.x, cy: edge.source.y, opacity: 0 }}
              animate={{
                cx: [edge.source.x, midX, edge.target.x],
                cy: [edge.source.y, midY, edge.target.y],
                opacity: [0, 1, 0],
              }}
              transition={{
                duration: animationIntensity === "full" ? 0.72 : 1.05,
                delay: index * (incomingEdges.length > 14 ? 0.008 : 0.045),
                ease: "easeInOut",
              }}
            />
          );
        })}

        {animated && incomingEdges.length <= 14 && incomingEdges.map((edge, index) => {
          const midX = (edge.source.x + edge.target.x) / 2;
          const midY = (edge.source.y + edge.target.y) / 2;
          return (
            <motion.text
              key={"signal-value-" + activeStep.index + "-" + edge.source.id}
              className="forward-signal-value"
              textAnchor="middle"
              initial={{ x: edge.source.x, y: edge.source.y, opacity: 0 }}
              animate={{
                x: [edge.source.x, midX, edge.target.x],
                y: [edge.source.y, midY, edge.target.y],
                opacity: [0, 1, 0],
              }}
              transition={{
                duration: animationIntensity === "full" ? 0.72 : 1.05,
                delay: index * 0.045,
                ease: "easeInOut",
              }}
            >
              {edge.term.contribution >= 0 ? "+" : ""}{formatNumber(edge.term.contribution)}
            </motion.text>
          );
        })}

        {model.layers.map((layer, layerIndex) => {
          const x = left + columnGap * layerIndex;
          return (
            <g key={layer.id}>
              <text x={x} y="28" textAnchor="middle" className="forward-layer-title">
                {showLabels ? layer.label.toUpperCase() : layerIndex + 1}
              </text>
              {positions[layerIndex].map((node) => {
                const value = layerValues[layerIndex][node.neuronIndex];
                const computed = value !== null;
                const selected = Boolean(activeStep && activeStep.layerIndex === layerIndex && activeStep.neuronIndex === node.neuronIndex);
                const color = layer.kind === "input"
                  ? "var(--accent)"
                  : layer.kind === "output"
                    ? "var(--accent-2)"
                    : "var(--hidden-accent)";
                const stroke = selected ? "var(--accent)" : computed ? "var(--accent-2)" : "var(--node-outline)";

                return (
                  <g key={node.id}>
                    <title>
                      {layer.label} neuron {node.neuronIndex + 1}: {computed ? formatNumber(value, valueDigits) : "not calculated"}
                    </title>
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={selected ? radius + 3 : radius}
                      fill="var(--surface-raised)"
                      stroke={stroke}
                      strokeWidth={selected ? 3 : 1.7}
                      opacity={computed || selected ? 1 : 0.62}
                    />
                    <circle cx={node.x} cy={node.y} r={Math.max(5, radius - 7)} fill={color} opacity={selected ? 0.22 : 0.1} />
                    <text
                      x={node.x}
                      y={node.y + (maxCount > 32 ? 3 : 4)}
                      textAnchor="middle"
                      className="forward-node-value"
                      fontSize={maxCount > 32 ? 8 : 10}
                    >
                      {computed ? formatNumber(value, valueDigits) : "—"}
                    </text>
                    {showLabels && (
                      <text x={node.x} y={node.y + radius + 14} textAnchor="middle" className="forward-node-label">
                        N{node.neuronIndex + 1}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}

        <text x={left} y={height - 13} textAnchor="middle" className="forward-footer-label">
          {model.inputValues.length} INPUTS
        </text>
        <text x={right} y={height - 13} textAnchor="middle" className="forward-footer-label">
          {model.outputs.length} OUTPUTS
        </text>
      </svg>
      {activeStep && (
        <div className="forward-signal-summary">
          <span>{activeStep.layerLabel.toUpperCase()} / N{activeStep.neuronIndex + 1}</span>
          <strong>Σ {formatNumber(activeStep.weightedSum)}</strong>
          <span>+ bias {formatNumber(activeStep.bias)}</span>
          <strong>z = {formatNumber(activeStep.z)}</strong>
          <span>ReLU → {formatNumber(activeStep.activation)}</span>
        </div>
      )}
    </div>
  );
}
