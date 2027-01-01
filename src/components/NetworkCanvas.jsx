import { motion } from "framer-motion";

function curvePath(source, target) {
  const mid = (source.x + target.x) / 2;
  return "M " + source.x + " " + source.y +
    " C " + mid + " " + source.y + ", " + mid + " " + target.y +
    ", " + target.x + " " + target.y;
}

export default function NetworkCanvas({
  layers,
  selectedNode,
  onSelectNode,
  showLabels = true,
  animationIntensity = "standard",
  animationSpeed = "normal",
}) {
  const width = Math.max(760, (layers.length - 1) * 190 + 120);
  const maxCount = Math.max(...layers.map((layer) => layer.count));
  const height = Math.max(420, maxCount * 52 + 140);
  const left = 70;
  const right = width - 70;
  const columnGap = (right - left) / Math.max(1, layers.length - 1);
  const radius = maxCount > 32 ? 14 : maxCount > 16 ? 18 : 22;
  const speed = animationSpeed === "fast" ? 0.65 : animationSpeed === "slow" ? 1.55 : 1;

  const positions = layers.map((layer, layerIndex) => {
    const x = left + columnGap * layerIndex;
    const spacing = (height - 140) / (layer.count + 1);
    return Array.from({ length: layer.count }, (_, index) => ({
      x,
      y: 65 + ((index + 1) * spacing),
      id: layerIndex + ":" + index,
      layerIndex,
      neuronIndex: index,
    }));
  });

  const basePaths = [];
  const selectedPaths = [];
  positions.slice(0, -1).forEach((sourceLayer, layerIndex) => {
    const targetLayer = positions[layerIndex + 1];
    sourceLayer.forEach((source) => {
      targetLayer.forEach((target) => {
        const path = curvePath(source, target);
        if (selectedNode === source.id || selectedNode === target.id) selectedPaths.push(path);
        else basePaths.push(path);
      });
    });
  });

  const animated = animationIntensity !== "reduced";
  const signals = positions.slice(0, -1).map((sourceLayer, index) => ({
    source: sourceLayer[Math.floor(sourceLayer.length / 2)],
    target: positions[index + 1][Math.floor(positions[index + 1].length / 2)],
    index,
  }));

  return (
    <div className="network-canvas-scroll">
      <svg className="network-canvas" viewBox={"0 0 " + width + " " + height} role="group" aria-label="Interactive neural network architecture">
        <defs>
          <filter id="network-glow" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        <path d={basePaths.join(" ")} fill="none" stroke="var(--connection)" strokeWidth="1.1" opacity=".36" />
        {selectedPaths.length > 0 && <path d={selectedPaths.join(" ")} fill="none" stroke="var(--accent)" strokeWidth="2.1" opacity=".95" />}

        {animated && signals.map((signal) => signal.source && signal.target && (
          <motion.circle
            key={"signal-" + signal.index}
            r="4"
            fill="var(--accent)"
            filter="url(#network-glow)"
            initial={{ cx: signal.source.x, cy: signal.source.y, opacity: 0 }}
            animate={{ cx: [signal.source.x, signal.target.x], cy: [signal.source.y, signal.target.y], opacity: [0, 1, 0] }}
            transition={{ duration: (animationIntensity === "full" ? 2.4 : 4) * speed, repeat: Infinity, ease: "linear", delay: signal.index * 0.35 }}
          />
        ))}

        {layers.map((layer, layerIndex) => {
          const x = left + columnGap * layerIndex;
          return (
            <g key={layer.id}>
              <text x={x} y="26" textAnchor="middle" className="network-layer-title">{showLabels ? layer.label.toUpperCase() : layerIndex + 1}</text>
              {positions[layerIndex].map((node) => {
                const selected = selectedNode === node.id;
                const color = layer.kind === "input" ? "var(--accent)" : layer.kind === "output" ? "var(--accent-2)" : "var(--hidden-accent)";
                return (
                  <g
                    key={node.id}
                    className="network-node"
                    role="button"
                    tabIndex="0"
                    aria-label={"Select " + layer.label + " neuron " + (node.neuronIndex + 1)}
                    aria-pressed={selected}
                    onClick={() => onSelectNode(node.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        onSelectNode(node.id);
                      }
                    }}
                  >
                    <circle cx={node.x} cy={node.y} r={selected ? radius + 3 : radius} fill="var(--surface-raised)" stroke={selected ? color : "var(--node-outline)"} strokeWidth={selected ? 3 : 1.6} />
                    <circle cx={node.x} cy={node.y} r={Math.max(4, radius - 8)} fill={color} opacity=".18" />
                    <text
                      x={node.x}
                      y={node.y + radius + (maxCount > 32 ? 11 : 17)}
                      textAnchor="middle"
                      className="network-node-label"
                      fontSize={maxCount > 32 ? 8 : 10}
                    >
                      {showLabels ? "N" + (node.neuronIndex + 1) : node.neuronIndex + 1}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })}
        <text x={left} y={height - 10} textAnchor="middle" className="network-footer-label">{layers[0].count} UNITS</text>
        <text x={right} y={height - 10} textAnchor="middle" className="network-footer-label">{layers[layers.length - 1].count} UNITS</text>
      </svg>
    </div>
  );
}
