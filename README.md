# Neuralgram

**An interactive visual lab for learning neural networks.**

Explore individual neurons, build network architectures, and watch information move through a neural network.

## v0.4 — Forward Pass Simulator

- Minimal module launcher with three learning modules.
- Neuron Explorer with adjustable inputs and Visual / Math explanations.
- Network Architecture Explorer with editable input, hidden, and output layers.
- Forward Pass Simulator with deterministic demonstration inputs, weights, and biases.
- Step-by-step neuron calculations using ReLU activation.
- Animated signals, computed activation values, and pending nodes on the network diagram.
- Playback controls: Play, Pause, Previous, Next, Replay, and Reset.
- Architecture Explorer passes the current network structure into the Forward Pass Simulator.
- Calculation panel with Visual and Math modes.
- Automated tests for architecture normalization and forward-pass calculations.
- Ten themes and persistent display preferences.
- Responsive desktop and mobile layouts.

The v0.4 simulator uses preset values. Editing inputs, weights, and biases is planned for v0.5.

## Live site

https://thunderzyro.github.io/Neuralgram/

- Neuron Explorer: https://thunderzyro.github.io/Neuralgram/#/learn/neuron
- Network Architecture: https://thunderzyro.github.io/Neuralgram/#/learn/architecture
- Forward Pass: https://thunderzyro.github.io/Neuralgram/#/learn/forward-pass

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

## Roadmap

1. v0.5 — Editable input values, weights, and biases.
2. v0.6 — Activation-function explorer.
3. v0.7 — Loss and gradient descent.
4. v0.8 — Backpropagation animation.
5. v0.9 — Training playground.
6. v1.0 — Reinforcement learning introduction and agent playground.

These are planned milestones, not completed features. See AI_CONTEXT.txt for project status and development rules.

## License

No license has been selected yet.
