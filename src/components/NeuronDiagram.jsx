import { motion } from "framer-motion";

const inputYPositions = {
  1: [170],
  2: [112, 228],
  3: [70, 170, 270],
  4: [42, 127, 213, 298],
  5: [30, 100, 170, 240, 310],
};

export default function NeuronDiagram({
  neuronCount,
  selectedNeuron,
  onSelectNeuron,
  showLabels = true,
  animationIntensity = "full",
}) {
  const positions = inputYPositions[neuronCount] ?? inputYPositions[2];
  const animated = animationIntensity !== "reduced";
  const signalDuration = animationIntensity === "full" ? 2.2 : 3.8;

  return (
    <div className="diagram-wrap">
      <div className="diagram-legend">
        <span><i className="legend-dot input-dot" /> Input neurons</span>
        <span><i className="legend-dot output-dot" /> Output neuron</span>
        <span><i className="legend-line" /> Connections</span>
      </div>

      <svg className="neuron-diagram" viewBox="0 0 640 360" role="group" aria-label="Interactive neural network diagram">
        <title>Interactive neural network diagram</title>
        <desc>Select an input or output neuron to read about its role. Use the lesson controls to change the number of input neurons.</desc>
        <defs>
          <radialGradient id="inputGlow">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity=".23" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="outputGlow">
            <stop offset="0%" stopColor="var(--accent-2)" stopOpacity=".22" />
            <stop offset="100%" stopColor="var(--accent-2)" stopOpacity="0" />
          </radialGradient>
          <filter id="softGlow" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        <g opacity=".2">
          {Array.from({ length: 11 }).map((_, index) => (
            <line key={index} x1={40 + index * 56} y1="15" x2={40 + index * 56} y2="345" stroke="var(--grid-line)" strokeDasharray="2 9" />
          ))}
        </g>

        <circle cx="104" cy="170" r="105" fill="url(#inputGlow)" />
        <circle cx="516" cy="170" r="105" fill="url(#outputGlow)" />

        {positions.map((y, index) => {
          const isSelected = selectedNeuron === "input-" + (index + 1);
          return (
            <g key={index}>
              <motion.path
                d={"M 132 " + y + " C 235 " + y + ", 350 170, 474 170"}
                fill="none"
                stroke={isSelected ? "var(--accent)" : "var(--connection)"}
                strokeWidth={isSelected ? 3.5 : 2.4}
                initial={false}
                animate={animated ? { opacity: [0.45, 0.9, 0.45] } : { opacity: 0.72 }}
                transition={{ duration: 3, repeat: animated ? Infinity : 0, delay: index * 0.2 }}
              />
              {animated && (
                <motion.circle
                  r="4.5"
                  fill="var(--accent)"
                  filter="url(#softGlow)"
                  animate={{ cx: [132, 474], cy: [y, 170], opacity: [0, 1, 1, 0] }}
                  transition={{
                    duration: signalDuration,
                    repeat: Infinity,
                    ease: "linear",
                    delay: index * 0.42,
                    repeatDelay: 0.1,
                  }}
                />
              )}
              {showLabels && (
                <text x="284" y={Math.max(24, Math.min(330, (y + 170) / 2 - 8))} className="connection-label">
                  w{index + 1}
                </text>
              )}
              <g
                className="neuron-node"
                role="button"
                tabIndex="0"
                aria-label={"Select input neuron " + (index + 1)}
                aria-pressed={isSelected}
                onClick={() => onSelectNeuron("input-" + (index + 1))}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onSelectNeuron("input-" + (index + 1));
                  }
                }}
              >
                <circle cx="104" cy={y} r={isSelected ? 35 : 30} fill="var(--node-input)" stroke={isSelected ? "var(--accent)" : "var(--node-outline)"} strokeWidth={isSelected ? 3 : 2} />
                <circle cx="104" cy={y} r="21" fill="none" stroke="var(--accent)" strokeOpacity=".2" />
                <circle cx="104" cy={y} r="5" fill="var(--accent)" />
                {showLabels && <text x="104" y={y + 46} className="node-label" textAnchor="middle">Neuron {index + 1}</text>}
              </g>
            </g>
          );
        })}

        <g
          className="neuron-node"
          role="button"
          tabIndex="0"
          aria-label="Select output neuron"
          aria-pressed={selectedNeuron === "output"}
          onClick={() => onSelectNeuron("output")}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              onSelectNeuron("output");
            }
          }}
        >
          <circle cx="516" cy="170" r={selectedNeuron === "output" ? 54 : 49} fill="var(--node-output)" stroke="var(--accent-2)" strokeWidth={selectedNeuron === "output" ? 3 : 2.5} filter="url(#softGlow)" />
          <circle cx="516" cy="170" r="38" fill="none" stroke="var(--accent-2)" strokeOpacity=".24" />
          <motion.path
            d="M 516 147 L 516 193 M 493 170 L 539 170"
            stroke="var(--accent-2)"
            strokeWidth="2"
            strokeLinecap="round"
            animate={animated ? { rotate: [0, 90, 180, 270, 360] } : { rotate: 0 }}
            transition={{ duration: 18, repeat: animated ? Infinity : 0, ease: "linear" }}
            style={{ transformOrigin: "516px 170px" }}
          />
          {showLabels && <text x="516" y="238" className="node-label output-label" textAnchor="middle">Output</text>}
        </g>

        {showLabels && (
          <>
            <text x="104" y="349" className="layer-label" textAnchor="middle">INPUT LAYER</text>
            <text x="516" y="349" className="layer-label output-layer-label" textAnchor="middle">OUTPUT LAYER</text>
          </>
        )}
      </svg>

      <div className="diagram-footnote">
        <span className="pulse-indicator" />
        <span>{animated ? "Signals are travelling through the connections" : "Animations are reduced in your settings"}</span>
      </div>
    </div>
  );
}