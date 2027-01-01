# Neuralgram

**An interactive visual lab for learning neural networks.**

Explore individual neurons, build larger network architectures, and watch how information is calculated and passed through each layer.

## v0.5.1 — Simulator and architecture improvements

- Forward-pass diagrams now show incoming contribution values travelling to the active neuron.
- Each incoming contribution displays its running total, so you can see the sum build before bias and activation.
- Previous neurons keep their calculated activation values visible as the pass advances through hidden and output layers.
- New networks receive randomized inputs, weights, and biases using scaled random weight initialization.
- Use **Randomize values** to generate another example, or **Reset** to restore the initial example for the current page session.
- Network Architecture supports up to 50 input neurons, 50 neurons in each hidden layer, and 50 output neurons.
- The existing limit of four hidden layers remains.
- Large network diagrams use scrollable canvases and batched SVG connection paths.
- The parameter editor lets you select a target layer and neuron, then edit only that neuron's incoming weights and bias.
- Updated automated tests cover random initialization, accumulation, and 50-neuron architectures.

## Learning modules

1. **Neuron Explorer** — inspect an individual neuron and its weighted inputs.
2. **Network Architecture** — create and inspect multi-layer networks.
3. **Forward Pass** — edit parameters and step through the calculations neuron by neuron.

The simulator currently uses ReLU in every non-input layer. Other activation functions remain planned for a later milestone. Parameter edits are session-only and are not saved after leaving or refreshing the simulator.

## Live site

https://thunderzyro.github.io/Neuralgram/

## Run locally

Requires Node.js and npm.

    git clone https://github.com/ThunderZyro/Neuralgram.git
    cd Neuralgram
    npm install
    npm run dev

## Tests and production build

    npm test
    npm run build
    npm run preview

## Project structure

    Neuralgram/
    ├── AI_CONTEXT.txt
    ├── README.md
    ├── package.json
    ├── vite.config.js
    ├── .github/workflows/
    │   ├── deploy.yml
    │   └── ci.yml
    ├── tests/
    │   └── forwardPass.test.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── styles.css
        ├── components/
        │   ├── CalculationPanel.jsx
        │   ├── ForwardPassCanvas.jsx
        │   ├── Header.jsx
        │   ├── NetworkCanvas.jsx
        │   ├── NeuronDiagram.jsx
        │   ├── ParameterEditor.jsx
        │   ├── PlaybackControls.jsx
        │   └── SettingsPanel.jsx
        ├── context/
        │   └── ThemeContext.jsx
        ├── pages/
        │   ├── ArchitecturePage.jsx
        │   ├── ForwardPassPage.jsx
        │   ├── HomePage.jsx
        │   └── NeuronPage.jsx
        ├── themes/
        │   └── themes.js
        └── utils/
            └── forwardPass.js

## Technology

- React 18 and Vite 6
- React Router 6 with HashRouter for GitHub Pages compatibility
- Framer Motion for signal animation
- KaTeX for mathematical notation
- lucide-react for icons
- CSS custom properties for the ten-theme system
- Node.js built-in test runner

## Roadmap

- v0.6 — Activation-function selector and ReLU / sigmoid / tanh comparisons.
- v0.7 — Loss functions and gradient descent.
- v0.8 — Backpropagation visualization.
- v0.9 — Training playground with simple datasets.
- v1.0 — Reinforcement learning introduction and agent playground.

The project owner has also planned a separate full new section after these simulator fixes. Its scope has not been specified yet; do not invent or implement it until the owner provides its requirements. See AI_CONTEXT.txt for current implementation status and development rules.

## License

No license has been selected yet.
