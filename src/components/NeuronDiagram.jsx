import { motion } from "framer-motion";

const inputYPositions = {
  1: [150],
  2: [104, 196],
  3: [64, 150, 236],
};

export default function NeuronDiagram({ neuronCount }) {
  const positions = inputYPositions[neuronCount] ?? inputYPositions[1];

  return (
    <div className="diagram-wrap" aria-label={"Diagram with " + neuronCount + " input neurons connected to one output neuron"}>
      <div className="diagram-legend">
        <span><i className="legend-dot input-dot" /> Input neurons</span>
        <span><i className="legend-dot output-dot" /> Output neuron</span>
        <span><i className="legend-line" /> Connections</span>
      </div>

      <svg className="neuron-diagram" viewBox="0 0 640 300" role="img" aria-labelledby="diagram-title diagram-desc">
        <title id="diagram-title">Interactive neural network diagram</title>
        <desc id="diagram-desc">Input neurons send signals through connections to an output neuron. The number of input neurons changes with the slider.</desc>
        <defs>
          <radialGradient id="inputGlow">
            <stop offset="0%" stopColor="#56d9ff" stopOpacity=".28" />
            <stop offset="100%" stopColor="#56d9ff" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="outputGlow">
            <stop offset="0%" stopColor="#56e6ae" stopOpacity=".26" />
            <stop offset="100%" stopColor="#56e6ae" stopOpacity="0" />
          </radialGradient>
          <filter id="softGlow" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        <g opacity=".22">
          {Array.from({ length: 11 }).map((_, index) => (
            <line key={index} x1={40 + index * 56} y1="20" x2={40 + index * 56} y2="280" stroke="#45617f" strokeDasharray="2 9" />
          ))}
        </g>

        <circle cx="104" cy="150" r="76" fill="url(#inputGlow)" />
        <circle cx="516" cy="150" r="94" fill="url(#outputGlow)" />

        {positions.map((y, index) => (
          <g key={index}>
            <motion.path
              d={"M 126 " + y + " C 235 " + y + ", 350 150, 474 150"}
              fill="none"
              stroke="#31516f"
              strokeWidth="2.5"
              initial={{ pathLength: 0.86, opacity: 0.4 }}
              animate={{ opacity: [0.35, 0.8, 0.35] }}
              transition={{ duration: 2.8, repeat: Infinity, delay: index * 0.28 }}
            />
            <motion.circle
              r="4.5"
              fill="#76e2ff"
              filter="url(#softGlow)"
              animate={{
                cx: [126, 474],
                cy: [y, 150],
                opacity: [0, 1, 1, 0],
              }}
              transition={{
                duration: 2.4,
                repeat: Infinity,
                ease: "linear",
                delay: index * 0.45,
                repeatDelay: 0.15,
              }}
            />
            <text x="284" y={Math.max(24, Math.min(278, (y + 150) / 2 - 7))} className="connection-label">
              w{index + 1}
            </text>
            <circle cx="104" cy={y} r="31" fill="#102b43" stroke="#52ccef" strokeWidth="2" />
            <circle cx="104" cy={y} r="23" fill="none" stroke="#52ccef" strokeOpacity=".18" />
            <circle cx="104" cy={y} r="5" fill="#75e2ff" />
            <text x="104" y={y + 48} className="node-label" textAnchor="middle">Neuron {index + 1}</text>
          </g>
        ))}

        <circle cx="516" cy="150" r="49" fill="#123a35" stroke="#57e3b1" strokeWidth="2.5" filter="url(#softGlow)" />
        <circle cx="516" cy="150" r="39" fill="none" stroke="#57e3b1" strokeOpacity=".2" />
        <motion.path
          d="M 516 127 L 516 173 M 493 150 L 539 150"
          stroke="#76efc4"
          strokeWidth="2"
          strokeLinecap="round"
          animate={{ rotate: [0, 90, 180, 270, 360] }}
          transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
          style={{ transformOrigin: "516px 150px" }}
        />
        <text x="516" y="218" className="node-label output-label" textAnchor="middle">Output</text>
        <text x="104" y="286" className="layer-label" textAnchor="middle">INPUT LAYER</text>
        <text x="516" y="286" className="layer-label output-layer-label" textAnchor="middle">OUTPUT LAYER</text>
      </svg>

      <div className="diagram-footnote">
        <span className="pulse-indicator" />
        <span>Signals are moving from left to right</span>
      </div>
    </div>
  );
}