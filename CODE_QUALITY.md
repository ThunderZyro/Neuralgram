# Neuralgram code maturity audit

Audit baseline: main at the start of the `audit/alpha-beta-hardening` branch.

## Alpha/Beta maturity mapping

| Grade | Meaning | Release interpretation |
|---|---|---|
| **A — Stable** | Input contracts are explicit, numerical behavior is tested, and edge cases are covered. | Suitable for the current educational release, subject to normal regression testing. |
| **B — Beta** | Core behavior works and has tests, but known limitations or incomplete hardening remain. | Usable; changes should be treated as compatibility-sensitive. |
| **C — Alpha** | Experimental, simplified, or insufficiently validated. | Do not treat as a general-purpose or production implementation. |

This is a code-maturity grade, not a score of developer ability. It is scoped to inspected code and does not imply a formal security audit.

## Component mapping

| Area | Grade | Evidence / limitation |
|---|---:|---|
| Neuron and forward-pass calculations | A | Finite-number checks, bounded architecture, deterministic calculation paths, and unit coverage. |
| Backpropagation | A | Gradient calculations are checked against central finite differences. |
| Dense-network training | B | Batch gradients and finite-difference tests exist. Training is deliberately small-scale and full-batch; it is not a general training framework. |
| Reinforcement-learning engine | B → A after this audit patch | Q-learning is deterministic and tested. The previous state validator checked only the Q-table, allowing missing counters/history to produce invalid results or runtime errors. Full state invariants are now checked by training, manual movement, and reset. |
| Educational tokenizer | B | Unicode grapheme handling and lossless decoding are tested. Its custom subword mode is greedy vocabulary matching, not BPE or WordPiece. |
| Transformer explorer | C | Fixed vocabulary, hand-authored projection matrices, one attention head, one simplified block, and no learned parameters. This is a deterministic teaching model, not a trained transformer. |
| React pages and visual components | B | Existing application is componentized and routed. This pass did not exhaustively test every interactive browser state or perform a cross-device accessibility audit. |
| Theme and preference persistence | B | Invalid stored JSON is handled and preferences are normalized. Browser storage and visual behavior still require browser-level testing. |
| CI and deployment workflow | B | Automated Node tests and production build run on GitHub Actions. Dependency installation uses `npm install` without a committed lockfile, so dependency resolution is not fully reproducible. |

## Defect fixed in this audit

**RL-STATE-001 — Incomplete agent-state validation**

Before the patch, `trainAgent` validated the Q-table but assumed `episodes`, `successes`, `rngState`, and `bestPath` were valid. A structurally incomplete state could therefore produce `NaN` counters or fail during path copying. Manual movement and reset also accepted malformed state.

**Correction:** one shared state-invariant validator now checks Q-table dimensions and finite values, counters, current position, RNG range, exploration rate, action/reward history, best path, and the latest episode record. Training, movement, and reset all use it.

**Regression coverage:** added tests for incomplete counters, invalid RNG, invalid positions/history, and valid immutable state transitions.

## Remaining hardening priorities

1. Add browser-level tests for navigation, settings persistence, Nerd Mode toggling, and responsive layouts.
2. Add property-based or fuzz-style tests for public numerical utility inputs.
3. Introduce a committed lockfile and use `npm ci` in CI and deployment.
4. Keep simplified educational implementations clearly labeled; do not imply production model compatibility.
5. Re-run the full test suite and production build for every merge.

## Verification boundary

The audit is based on source inspection and automated checks. It is not a penetration test, formal proof, or exhaustive accessibility review. Grades should be revisited when the relevant implementation changes.
