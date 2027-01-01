# Neuralgram

A minimal, interactive lab for neural networks, language-model foundations, and reinforcement learning.

**Live:** https://thunderzyro.github.io/Neuralgram/  
**Source:** https://github.com/ThunderZyro/Neuralgram  
**Release:** v1.2.0

## Learning modules

| Module | Explore |
| --- | --- |
| **Neuron** | Inputs, weights, bias, and activation functions |
| **Architecture** | Build dense feed-forward network topologies |
| **Forward Pass** | Step through layer-by-layer computations |
| **Tokenizers** | Compare word, character, and custom subword tokenization |
| **Training** | Train a multi-layer network on XOR, circle, and linear datasets |
| **Backpropagation** | Trace gradients through a fixed network, one sample at a time |
| **Reinforcement Learning** | Teach an agent to navigate a grid with Q-learning |
| **Transformers & Attention** | Inspect embeddings, positional encoding, self-attention, and a transformer block |

## About and feedback

The About page summarizes the project and links to all eight modules. The Feedback page hosts a shared GitHub-backed comment thread for bug reports and improvement ideas. Comments are public and posting requires a GitHub account.

## Reinforcement Learning

Explore the agent/environment loop in a 5×5 grid world. Move the agent manually, train it for 10, 100, or 500 episodes, inspect its action values, and see its best learned route. The playground uses tabular Q-learning with an ε-greedy exploration policy.

## Transformers & Attention

Explore token embeddings, sinusoidal positional encoding, scaled dot-product self-attention, and a simplified residual transformer block. Edit the input sentence, select a token, inspect Query/Key/Value projections, and see attention weights and intermediate vectors update live. The demonstration uses one bidirectional attention head and fixed teaching weights.

## Nerd Mode

Switch between the standard learning interface and a technical presentation with advanced terminology, equations, and live mathematical analysis. Nerd Mode changes presentation only; calculations remain the same.

## Preferences

Ten themes, font scaling, compact or comfortable spacing, animation controls, diagram labels, optional explanations, and a default Visual or Math lesson view. Preferences persist in the browser.

## v8.0.0 Model Studio foundation

The first foundation milestone adds reusable tensor shape validation, deterministic seeded random generation, matrix operations, LayerNorm with explicit scale/shift parameters, and versioned dense/transformer model configuration validation. This foundation is under validation on the `feature/v8-foundation` branch; it is not yet part of the production release.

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

The transformer playground uses a small fixed vocabulary, four-dimensional demo embeddings, fixed projection weights, and one bidirectional attention head; it does not train a language model or implement a production transformer. The reinforcement-learning playground demonstrates tabular Q-learning in one fixed grid world; it is not a general-purpose RL framework. Network Training uses three small educational datasets and full-batch gradient descent. The Backpropagation module remains a separate single-sample gradient lesson. Custom subword tokenization is an educational greedy longest-match demo, not canonical BPE, WordPiece, or Unigram.

## Deployment

Merges to `main` run CI and deploy the production site to GitHub Pages.

v1.2.0 passed **70 tests**, the production build, and GitHub Pages deployment. [PR #16](https://github.com/ThunderZyro/Neuralgram/pull/16) · [Main CI](https://github.com/ThunderZyro/Neuralgram/actions/runs/53137046562) · [Deployment](https://github.com/ThunderZyro/Neuralgram/actions/runs/53137046685).

## License

No license has been selected yet.
