# Neuralgram

**A compact, interactive learning lab for neural networks and language-model foundations.**

Neuralgram lets you inspect a neuron, design a network, follow forward calculations, experiment with tokenization, train a simple model, and trace gradients through a multi-layer network. It is built as a visual learning tool: controls update the calculations immediately, while optional explanations keep each page focused.

- **Current release:** 1.0.0
- **Live site:** https://thunderzyro.github.io/Neuralgram/
- **Repository:** https://github.com/ThunderZyro/Neuralgram
- **Stack:** React 18, Vite 6, React Router 6

## Learning modules

The app has six modules, in the same order as the home page.

### 1. Neuron Explorer

- Explore a diagram with 1–5 inputs connected to one output neuron.
- Select an input or the output to inspect its role and connection.
- Edit input values, connection weights, and bias in the single-neuron calculator.
- Compare ReLU, sigmoid, and tanh.
- Inspect each weighted contribution, the weighted sum, pre-activation value z, and final output.

### 2. Network Architecture

- Build a feed-forward network with 1–50 neurons in each layer.
- Configure the input layer, output layer, and 1–4 independently sized hidden layers.
- Add or remove hidden layers and select individual neurons.
- Inspect the selected neuron's incoming and outgoing connection counts.
- Review total neurons, connections, and trainable parameters (weights plus biases).
- Send the selected architecture directly to the Forward Pass simulator.

### 3. Forward Pass

- Follow calculations one neuron at a time, from input to output.
- Inspect weighted contributions, running totals, bias, pre-activation, and activation output.
- Play, pause, step through, or reset the calculation.
- Edit input values, weights, and biases; randomize or reset parameters.
- Select ReLU, sigmoid, or tanh and compare their curves in the activation lab.
- View total neurons, connections, and trainable parameters.
- Large network diagrams can be scrolled in both directions.

### 4. Tokenizers

- Compare word, character, and custom subword modes.
- Inspect token pieces, token IDs, vocabulary statistics, and reconstructed text.
- Character mode groups Unicode grapheme clusters when Intl.Segmenter is available.
- Customize the subword vocabulary, greedy longest-match behavior, unknown-token fallback, starting ID, and BOS/EOS markers.
- Copy the generated token ID sequence.

The custom subword mode is an educational greedy longest-match demonstration. It is **not** an exact implementation of BPE, WordPiece, or Unigram tokenization.

### 5. Training

- Train a dense multi-layer network on XOR, circle-classification, or linear-regression data.
- Configure 0–3 hidden layers with 1–16 neurons each.
- Choose ReLU, sigmoid, or tanh hidden activations.
- Inspect predictions, loss, accuracy or mean absolute error, and loss history.
- Run one epoch, 10 epochs, or 100 epochs using full-batch gradient descent.
- The output layer uses sigmoid for classification and a linear output for regression.
- All weight and bias gradients are calculated by reverse-mode backpropagation and tested against finite differences.

### 6. Backpropagation Explorer

- Explore a fixed 2 → 3 → 2 → 1 fully connected network with one input-target example.
- Choose ReLU, sigmoid, or tanh and edit both inputs, the target, neuron biases, and incoming weights.
- Step through the complete forward pass and reverse-mode backward pass, layer by layer.
- Inspect pre-activation values, activations, activation derivatives, output error, and the mean squared error.
- Select any neuron to inspect its chain-rule error signal (δ), bias gradient, and every incoming weight gradient.
- Apply one gradient-descent update with an adjustable learning rate and compare the loss before and after.

The calculations are numerical and are tested against central finite differences. This lesson visualizes one sample through a fixed network; it is not yet a multi-layer dataset-training playground.

## Shared settings

The Settings panel provides:

- 10 visual themes.
- Font scaling from 90% to 120%.
- Compact or Comfortable layout density.
- Reduced, Standard, or Full animation intensity.
- Slow, Normal, or Fast animation speed.
- Diagram-label and extra-explanation toggles.
- Visual or Math as the default lesson view.

Preferences are saved in the browser's local storage. The upper-right **Nerd Mode** toggle reveals advanced mathematical notation, derivations, and technical terminology across all six learning modules; it is off by default.

## Nerd Mode

Use the upper-right **Nerd Mode** toggle to reveal an advanced technical appendix on each learning module. It adds matrix and tensor dimensions, affine transformations, Jacobian notation, tokenizer algorithm semantics, empirical-risk equations, and reverse-mode differentiation terminology. The setting persists with the other browser preferences and does not change the underlying calculations.

## Limitations and scope

- The subword tokenizer is an educational greedy longest-match demonstration, not production BPE, WordPiece, or Unigram.
- Network Training uses small, fixed educational datasets and full-batch gradient descent; it is not a general-purpose ML framework.
- The Backpropagation Explorer remains a separate step-by-step lesson for one sample.
- There are no user accounts, cloud synchronization, or server-side saved presets.
- No project license has been selected yet.

## Development

### Requirements

- Node.js
- npm

### Run locally

    git clone https://github.com/ThunderZyro/Neuralgram.git
    cd Neuralgram
    npm install
    npm run dev

### Tests and production build

    npm test
    npm run build
    npm run preview

The test suite uses Node.js's built-in test runner. The v1.0 release verification is recorded in GitHub Actions after the release merge.

## Project structure

    Neuralgram/
    ├── AI_CONTEXT.txt
    ├── README.md
    ├── package.json
    ├── vite.config.js
    ├── .github/
    │   └── workflows/
    │       ├── ci.yml
    │       └── deploy.yml
    ├── tests/
    │   ├── activation.test.js
    │   ├── backpropagation.test.js
    │   ├── forwardPass.test.js
    │   ├── neuron.test.js
    │   ├── tokenizer.test.js
    │   └── training.test.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── styles.css
        ├── polish.css
        ├── backprop.css
        ├── nerd-mode.css
        ├── components/
        │   ├── ActivationLab.jsx
        │   ├── CalculationPanel.jsx
        │   ├── ForwardPassCanvas.jsx
        │   ├── Header.jsx
        │   ├── NerdModePanel.jsx
        │   ├── NetworkCanvas.jsx
        │   ├── NeuronDiagram.jsx
        │   ├── ParameterEditor.jsx
        │   ├── PlaybackControls.jsx
        │   └── SettingsPanel.jsx
        ├── context/
        │   └── ThemeContext.jsx
        ├── network-training.css\n        ├── pages/
        │   ├── ArchitecturePage.jsx
        │   ├── BackpropagationPage.jsx
        │   ├── ForwardPassPage.jsx
        │   ├── HomePage.jsx
        │   ├── NeuronPage.jsx
        │   ├── TokenizersPage.jsx
        │   └── TrainingPage.jsx
        ├── themes/
        │   └── themes.js
        └── utils/
            ├── backpropagation.js
            ├── forwardPass.js
            ├── neuron.js
            ├── tokenizer.js
            └── training.js

## Roadmap

1. **v1.1 — Reinforcement learning:** introduce the agent/environment loop and a small interactive agent playground.

## Deployment

The production branch is main. GitHub Actions runs the test suite and production build, then deploys the site to GitHub Pages when changes are merged to main.

## License

No license has been selected yet.
