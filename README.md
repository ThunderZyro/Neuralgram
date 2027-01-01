# Neuralgram

**An interactive visual lab for learning neural networks and language-model foundations.**

Explore individual neurons, build networks, follow forward propagation, and learn how text is converted into tokens.

## v0.6.0 — Tokenizers

- Added a dedicated Tokenizers learning section at `/learn/tokenizers`.
- Learn the difference between text, tokens, and token IDs.
- Compare word, character, and custom subword tokenization.
- Edit the custom vocabulary; longer matching entries are chosen first.
- Configure unknown-token fallback, beginning and ending markers, and starting token ID.
- View token pieces, token IDs, vocabulary size, and a live token ID sequence.
- Copy the generated token ID sequence.
- Includes an explanation of why subword tokenization is useful and why token IDs are not meanings.
- The custom subword mode uses greedy longest-match for teaching; it is not an implementation of production BPE or Unigram tokenizers.

## Simulator and architecture (v0.5.1)

- Forward-pass diagrams animate incoming weighted contributions.
- The calculation panel displays each contribution and the running total before bias and activation.
- Completed neuron values remain visible as the pass advances.
- Randomized inputs, scaled weights, and biases, with a Randomize Values action.
- Up to 50 input neurons, 50 neurons per hidden layer, and 50 output neurons; up to four hidden layers.
- Scrollable network diagrams and batched connection paths.
- Edit parameters for one selected target neuron at a time.
- Nine forward-pass tests cover calculations, random initialization, accumulation, and larger architectures.

## Learning modules

1. **Neuron Explorer** — inspect a neuron and its inputs.
2. **Network Architecture** — build and inspect connected layers.
3. **Forward Pass** — follow the calculations from input to output.
4. **Tokenizers** — experiment with how text becomes tokens and IDs.

The simulator currently uses ReLU for every non-input layer. Other activation functions remain planned. Parameter edits are session-only and are not stored after leaving or refreshing the simulator.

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
    │   └── tokenizer.test.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── styles.css
        ├── components/
        ├── pages/
        │   ├── ArchitecturePage.jsx
        │   ├── ForwardPassPage.jsx
        │   ├── HomePage.jsx
        │   ├── NeuronPage.jsx
        │   └── TokenizersPage.jsx
        ├── themes/
        └── utils/
            ├── forwardPass.js
            └── tokenizer.js

## Technology

- React 18 and Vite 6
- React Router 6 with HashRouter for GitHub Pages
- Framer Motion for neural signal animation
- KaTeX for mathematical notation
- lucide-react for icons
- CSS custom properties for the ten-theme system
- Node.js built-in test runner

## Roadmap

- v0.7 — Activation-function selector and ReLU / sigmoid / tanh comparisons.
- v0.8 — Loss functions and gradient descent.
- v0.9 — Backpropagation visualization.
- v1.0 — Training playground with simple datasets.
- v1.1 — Reinforcement learning introduction and agent playground.

## License

No license has been selected yet.
