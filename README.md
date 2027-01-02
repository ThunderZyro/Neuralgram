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
| **Tokenizers** | Compare word, character, custom subword, BPE, and WordPiece tokenization |
| **Training** | Train a multi-layer network on XOR, circle, and linear datasets |
| **Backpropagation** | Trace gradients through a fixed network, one sample at a time |
| **Reinforcement Learning** | Teach an agent to navigate a grid with Q-learning |
| **Transformers & Attention** | Configure multi-head attention, causal masks, transformer blocks, and tensor shapes |

## About and feedback

The About page summarizes the project and links to all eight modules. The Feedback page hosts a shared GitHub-backed comment thread for bug reports and improvement ideas. Comments are public and posting requires a GitHub account.

## Reinforcement Learning

Explore the agent/environment loop in a 5×5 grid world. Move the agent manually, train it for 10, 100, or 500 episodes, inspect its action values, and see its best learned route. The playground uses tabular Q-learning with an ε-greedy exploration policy.

## Transformers & Attention

Configure embedding width, attention heads, transformer block count, feed-forward width, sequence cap, and causal or bidirectional masking. Inspect per-head Q/K/V, attention heatmaps, residual blocks, LayerNorm scale/shift, block outputs, and operation-level tensor shapes. Parameters are initialized deterministically for this local educational demo.

## Tokenizer Workbench

The Tokenizers module keeps word, Unicode grapheme, and custom greedy modes, and adds two separate learned-subword demonstrations:

- **BPE:** trains from an editable local corpus, counts adjacent symbol pairs, records deterministic ranked merges, and applies those merges in rank order.
- **WordPiece:** builds a corpus-scored vocabulary with initial and `##` continuation pieces, then greedily selects the longest valid match. A word that cannot be fully segmented becomes one unknown token.

Both modes expose pre-tokenization, vocabulary editing, training traces, token IDs, BOS/EOS markers, unknown-token behavior, and decoded text. Training and encoding run locally in the browser. Unicode grapheme segmentation is used when `Intl.Segmenter` is available. The implementations are educational and do not claim compatibility with Hugging Face, OpenAI, or any external model tokenizer.

## Nerd Mode

Switch between the standard learning interface and a technical presentation with advanced terminology, equations, and live mathematical analysis. Nerd Mode changes presentation only; calculations remain the same.

## Preferences

Ten themes, font scaling, compact/comfortable spacing, standard/wide content width, high-contrast mode, and Visual/Math defaults. Motion controls include Reduced/Standard/Full intensity, speed, Fade/Slide/Scale/Spring page transitions, hover effects, and ambient animations. Page motion respects the operating-system reduced-motion preference. Settings persist locally and older saved preferences migrate automatically.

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

The transformer playground uses a small fixed vocabulary expanded to configured dimensions and deterministic seeded demonstration weights. It executes configurable multi-head attention and stacked residual blocks, but does not train a language model or implement dropout, learned positional embeddings, gradient-based transformer training, or pretrained model compatibility. The reinforcement-learning playground demonstrates tabular Q-learning in one fixed grid world; it is not a general-purpose RL framework. Network Training uses three small educational datasets and full-batch gradient descent. The Backpropagation module remains a separate single-sample gradient lesson. The tokenizer workbench includes educational character-level BPE training and merge-ranked encoding, plus corpus-scored WordPiece vocabulary training and greedy ## continuation matching. These are not guaranteed to match external model tokenizers or their training pipelines.

## v8.0.0 foundation (in progress)

The first major-release foundation adds reusable tensor operations, a seeded pseudo-random source, and a versioned model-configuration format for dense and transformer experiments. The application release remains **v1.2.0** while the 8.0.0 roadmap is implemented in stages.

## v8.0.0 Transformer Core

Implemented the second major-release milestone: configurable multi-head attention, causal/bidirectional masks, stacked transformer blocks, LayerNorm scale/shift, and a live tensor-shape inspector. The Model Studio and full v8.0.0 release remain in progress.

## Deployment

Merges to `main` run CI and deploy the production site to GitHub Pages.

v1.2.0 passed **70 tests**, the production build, and GitHub Pages deployment. [PR #16](https://github.com/ThunderZyro/Neuralgram/pull/16) · [Main CI](https://github.com/ThunderZyro/Neuralgram/actions/runs/53137046562) · [Deployment](https://github.com/ThunderZyro/Neuralgram/actions/runs/53137046685).

## License

No license has been selected yet.
