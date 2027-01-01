# Neuralgram

**An interactive visual lab for learning neural networks.**

Explore individual neurons, build network architectures, and experiment with how information moves through a neural network.

## v0.5 — Editable Forward Pass

- Three learning modules: Neuron Explorer, Network Architecture, and Forward Pass.
- Network Architecture passes its current layer sizes into the simulator.
- Edit every input value, connection weight, and neuron bias.
- See calculations and network outputs update immediately after an edit.
- Reset all parameters to the deterministic example values.
- Step through the forward pass one neuron at a time.
- Visual and Math calculation views show weighted inputs, bias, pre-activation, and ReLU output.
- Animated signal paths and live values on the network diagram.
- Play, Pause, Previous, Next, Replay, and Reset controls.
- Ten themes and persistent display preferences.
- Seven automated tests cover architecture normalization, calculations, editable parameters, and step progression.

The simulator currently uses ReLU for every non-input layer. Choosing other activation functions is planned for v0.6. Edited network parameters are kept in the current page session; they are not stored after leaving or refreshing the simulator.

## Live site and preview status

Live site: https://thunderzyro.github.io/Neuralgram/

The v0.4/v0.5 Forward Pass work is in [draft pull request #1](https://github.com/ThunderZyro/Neuralgram/pull/1). It will appear on the production GitHub Pages site after the pull request is merged and the Pages deployment succeeds.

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

1. v0.6 — Activation-function selector and ReLU / sigmoid / tanh comparisons.
2. v0.7 — Loss functions and gradient descent.
3. v0.8 — Backpropagation visualization.
4. v0.9 — Training playground with simple datasets.
5. v1.0 — Reinforcement learning introduction and agent playground.

These are planned milestones, not completed features. See AI_CONTEXT.txt for implementation status and development rules.

## License

No license has been selected yet.
