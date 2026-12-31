import { motion } from "framer-motion";
import { formatNumber } from "../utils/forwardPass.js";

export default function ForwardPassCanvas({
  model,
  layerValues,
  activeStep,
  showLabels = true,
  animationIntensity = "standard",
}) {
  const width = Math.max(820, (model.layers.length - 1) * 195 + 140);
  const maxCount = Math.max(...model.layers.map((layer) => layer.count));
  const height = Math.max(400, Math.min(560, maxCount * 64 + 150));
  const left = 76;
  const right = width - 76;
  const columnGap = (right - left) / Math.max(1, model.layers.length - 1);
  const animated = animationIntensity !== "reduced";

  const positions = model.layers.map((layer, layerIndex) => {
    const x = left + columnGap * layerIndex;
    const spacing = (height - 130) / (layer.count + 1);
    return Array.from({ length: layer.count }, (_, neuronIndex) => ({
      x,
      y: 65 + spacing * (neuronIndex + 1),
      id: layerIndex + ":" + neuronIndex,
      layerIndex,
      neuronIndex,
    }));
  });

  const edges = [];
  positions.slice(0, -1).forEach((sourceLayer, layerIndex) => {
    sourceLayer.forEach((source) => {
      positions[layerIndex + 1].forEach((target) => {
        edges.push({ key: source.id + "-" + target.id, source, target, layerIndex });
      });
    });
  });

  const activeTarget = activeStep
    ? positions[activeStep.layerIndex]?.[activeStep.neuronIndex]
    : null;
  const incomingEdges = activeTarget
    ? edges.filter((edge) => edge.layerIndex === activeStep.layerIndex - 1 && edge.target.id === activeTarget.id)
    : [];

  return (
    <div className="forward-canvas-scroll">
      <svg
        className="forward-canvas"
        viewBox={"0 0 " + width + " " + height}
        role="img"
        aria-label="Forward propagation network. Computed neurons show their activation values."
      >
        <defs>
          <filter id="forward-glow" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        {edges.map((edge) => {
          const highlighted = Boolean(activeTarget && edge.layerIndex === activeStep.layerIndex - 1 && edge.target.id === activeTarget.id);
          const previous = edge.layerIndex < (activeStep?.layerIndex ?? 0);
          const mid = (edge.source.x + edge.target.x) / 2;
          return (
            <path
              key={edge.key}
              d={"M " + edge.source.x + " " + edge.source.y + " C " + mid + " " + edge.source.y + ", " + mid + " " + edge.target.y + ", " + edge.target.x + " " + edge.target.y}
              fill="none"
              stroke={highlighted ? "var(--accent)" : "var(--connection)"}
              strokeWidth={highlighted ? 2.6 : 1.25}
              opacity={highlighted ? 1 : previous ? 0.62 : 0.28}
            />
          );
        })}

        {animated && incomingEdges.map((edge, index) => {
          const mid = (edge.source.x + edge.target.x) / 2;
          return (
            <motion.circle
              key={"signal-" + activeStep.index + "-" + edge.source.id}
              r="4.5"
              fill="var(--accent)"
              filter="url(#forward-glow)"
              initial={{ cx: edge.source.x, cy: edge.source.y, opacity: 0 }}
              animate={{ cx: [edge.source.x, edge.target.x], cy: [edge.source.y, edge.target.y], opacity: [0, 1, 0] }}
              transition={{
                duration: animationIntensity === "full" ? 0.75 : 1.15,
                delay: index * 0.12,
                ease: "easeInOut",
              }}
            />
          );
        })}

        {model.layers.map((layer, layerIndex) => {
          const x = left + columnGap * layerIndex;
          return (
            <g key={layer.id}>
              <text x={x} y="27" textAnchor="middle" className="forward-layer-title">
                {showLabels ? layer.label.toUpperCase() : layerIndex + 1}
              </text>
              {positions[layerIndex].map((node) => {
                const value = layerValues[layerIndex][node.neuronIndex];
                const computed = value !== null;
                const selected = Boolean(
                  activeStep &&
                  activeStep.layerIndex === layerIndex &&
                  activeStep.neuronIndex === node.neuronIndex
                );
                const color = layer.kind === "input"
                  ? "var(--accent)"
                  : layer.kind === "output"
                    ? "var(--accent-2)"
                    : "var(--hidden-accent)";
                const stroke = selected ? color : computed ? "var(--accent-2)" : "var(--node-outline)";

                return (
                  <g key={node.id}>
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={selected ? 27 : 23}
                      fill="var(--surface-raised)"
                      stroke={stroke}
                      strokeWidth={selected ? 3 : 1.7}
                      opacity={computed || selected ? 1 : 0.62}
                    />
                    <circle cx={node.x} cy={node.y} r="16" fill={color} opacity={selected ? 0.22 : 0.1} />
                    <text
                      x={node.x}
                      y={node.y + 4}
                      textAnchor="middle"
                      className="forward-node-value"
                      fill={computed ? "var(--text)" : "var(--faint)"}
                    >
                      {computed ? formatNumber(value) : "—"}
                    </text>
                    {showLabels && (
                      <text x={node.x} y={node.y + 43} textAnchor="middle" className="forward-node-label">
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
    </div>
  );
}
