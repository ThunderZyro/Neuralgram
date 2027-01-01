# Neuralgram

**A compact, customizable learning lab for neural networks and language-model foundations.**

Explore neurons, build networks, follow calculations, and experiment with text tokenization.

## v0.8.1 — Five-module refinement

- Added an interactive single-neuron calculator with editable inputs, weights, bias, and activation functions.
- Architecture and Forward Pass now report trainable parameter counts and keep large diagrams navigable.
- Tokenizers preserve complete Unicode grapheme clusters, show decoded text, and report clipboard status.
- Training now makes each loss update's direction explicit and clears stale warnings when a new run starts.


## v0.8.0 — Loss functions and gradient descent

### Training lab

- Train a simple linear model `ŷ = wx + b` against an editable dataset.
- Switch between Mean Squared Error (MSE) and Mean Absolute Error (MAE).
- Inspect predictions, residuals, loss history, gradients, and parameter updates.
- Apply one full-batch gradient step or run 10 / 50 steps at a time.
- Change the learning rate, starting weight and bias, and dataset points; reset at any time.
- Includes linear and noisy presets plus a custom dataset editor.
- This milestone trains a single linear model. Backpropagation through multi-layer networks remains planned for v0.9.

## v0.7.0 — Activation functions

### Activation lab

- Choose ReLU, sigmoid, or tanh for every non-input layer in the Forward Pass simulator.
- Compare the three functions on separate, correctly scaled curves.
- Move the probe value to compare their exact outputs at the same input.
- The calculation panel displays the selected activation and its matching equation.
- ReLU remains the default; the selection recalculates the full network.

## v0.6.1 — Minimal pages and customization

- Simplified all learning pages and removed repeated module/version badges, live labels, footers, and explanations.
- Added a site-wide **Compact / Comfortable** layout setting.
- Added a site-wide toggle for extra explanations.
- Added global animation speed alongside animation intensity.
- Connected the default Visual / Math preference to both the Neuron Explorer and Forward Pass.
- Architecture now supports independent neuron counts for each hidden layer, plus adding/removing hidden layers.
- Kept page-specific controls: neuron input count, network architecture, forward-pass parameters, and tokenizer vocabulary/markers.
- Display preferences continue to persist in the browser.

## Learning modules

1. **Neuron** — select inputs and calculate a neuron's weighted sum, bias, activation, and output.
2. **Architecture** — set every layer's size independently, inspect connection counts, and review trainable parameters.
3. **Forward Pass** — watch weighted contributions accumulate, inspect activation functions, and edit inputs, weights, and biases.
4. **Tokenizers** — compare word, Unicode grapheme, and custom greedy subword tokenization; inspect IDs and decoded text.
5. **Training** — compare loss functions and optimize a simple model with gradient descent.

## Site-wide preferences

Open **Settings** to customize the theme, spacing, font size, animation intensity and speed, diagram labels, extra explanations, and the default Visual / Math view.

The custom subword tokenizer is an educational greedy longest-match demo, not an exact BPE, WordPiece, or Unigram implementation. Character mode uses Unicode grapheme clusters, so joined emoji and combining marks stay together. The Forward Pass simulator supports ReLU, sigmoid, and tanh activation functions. The selected function is applied uniformly to all hidden and output layers; ReLU is the default.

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
    │   ├── forwardPass.test.js
    │   ├── activation.test.js
    │   ├── neuron.test.js
    │   ├── tokenizer.test.js
    │   └── training.test.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── styles.css
        ├── polish.css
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
        │   ├── NeuronPage.jsx
        │   ├── TokenizersPage.jsx
        │   └── TrainingPage.jsx
        ├── themes/
        │   └── themes.js
        └── utils/
            ├── forwardPass.js
            ├── neuron.js
            ├── tokenizer.js
            └── training.js

## Technology

- React 18 and Vite 6
- React Router 6 with HashRouter for GitHub Pages
- Framer Motion
- KaTeX and react-katex
- lucide-react
- CSS custom properties and ten theme definitions
- Node.js built-in test runner

## Roadmap

- v0.9 — Backpropagation visualization.
- v1.0 — Multi-layer training playground with simple datasets.
- v1.1 — Reinforcement learning introduction and agent playground.

## License

No license has been selected yet.
