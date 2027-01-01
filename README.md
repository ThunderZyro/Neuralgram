# Neuralgram

A minimal, interactive lab for neural networks and language-model foundations.

**Live:** https://thunderzyro.github.io/Neuralgram/  
**Source:** https://github.com/ThunderZyro/Neuralgram  
**Release:** v1.0.0

## Learning modules

| Module | Explore |
| --- | --- |
| **Neuron** | Inputs, weights, bias, and activation functions |
| **Architecture** | Build dense feed-forward network topologies |
| **Forward Pass** | Step through layer-by-layer computations |
| **Tokenizers** | Compare word, character, and custom subword tokenization |
| **Training** | Train a multi-layer network on XOR, circle, and linear datasets |
| **Backpropagation** | Trace gradients through a fixed network, one sample at a time |

## Nerd Mode

Switch between the standard learning interface and a technical presentation with advanced terminology, equations, and live mathematical analysis. Nerd Mode changes presentation only; calculations remain the same.

## Preferences

Ten themes, font scaling, compact or comfortable spacing, animation controls, diagram labels, optional explanations, and a default Visual or Math lesson view. Preferences persist in the browser.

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

Network Training uses three small educational datasets and full-batch gradient descent; it is not a general-purpose ML framework. The Backpropagation module remains a separate single-sample gradient lesson. Custom subword tokenization is an educational greedy longest-match demo, not canonical BPE, WordPiece, or Unigram.

## Roadmap

- **v1.1:** Reinforcement-learning introduction and an interactive agent.

## Deployment

Merges to `main` run CI and deploy the production site to GitHub Pages.

v1.0.0 passed **50 tests**, the production build, and GitHub Pages deployment. [PR #10](https://github.com/ThunderZyro/Neuralgram/pull/10) · [Main CI](https://github.com/ThunderZyro/Neuralgram/actions/runs/53130761645) · [Deployment](https://github.com/ThunderZyro/Neuralgram/actions/runs/53130761665).

## License

No license has been selected yet.
