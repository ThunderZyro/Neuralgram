# Neuralgram

A minimal, interactive lab for learning neural networks and language-model foundations.

**Live:** https://thunderzyro.github.io/Neuralgram/  
**Source:** https://github.com/ThunderZyro/Neuralgram  
**Release:** v0.9.3

## Learning modules

| Module | Explore |
| --- | --- |
| **Neuron** | Inputs, weights, bias, and activation functions |
| **Architecture** | Build dense feed-forward network topologies |
| **Forward Pass** | Step through layer-by-layer computations |
| **Tokenizers** | Compare word, character, and custom subword tokenization |
| **Training** | Optimize a single linear model with gradient descent |
| **Backpropagation** | Trace gradients through a fixed multi-layer network |

## Nerd Mode

Switch between the standard learning interface and a technical presentation with advanced terminology, equations, and live mathematical analysis. Nerd Mode changes presentation only; calculations remain the same.

## Preferences

Ten themes, font scaling, compact or comfortable spacing, animation controls, diagram labels, optional explanations, and a default Visual or Math lesson view. Preferences persist in the browser.

## Stack

React 18 · Vite 6 · React Router 6 · Framer Motion · KaTeX · Lucide

## Run locally

```bash
git clone https://github.com/ThunderZyro/Neuralgram.git
cd Neuralgram
npm install
npm run dev
```

Run checks and build:

```bash
npm test
npm run build
npm run preview
```

Tests use Node.js's built-in test runner.

## Scope

The tokenizer's custom subword mode is an educational greedy longest-match demo, not canonical BPE, WordPiece, or Unigram. The Training module currently fits a single linear model. The Backpropagation module demonstrates one sample through a fixed network; it is not a dataset-training playground.

## Roadmap

- **v1.0:** Multi-layer training on small datasets.
- **v1.1:** Reinforcement-learning introduction and an interactive agent.

## Deployment

Merges to `main` run CI and deploy the production site to GitHub Pages.

v0.9.3 passed **53 tests**, the production build, and GitHub Pages deployment. [PR #12](https://github.com/ThunderZyro/Neuralgram/pull/12) · [Main CI](https://github.com/ThunderZyro/Neuralgram/actions/runs/53129418669) · [Deployment](https://github.com/ThunderZyro/Neuralgram/actions/runs/53129418924).

## License

No license has been selected yet.
