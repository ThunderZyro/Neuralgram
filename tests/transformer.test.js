import test from "node:test";
import assert from "node:assert/strict";
import {
  EMBEDDING_SIZE,
  FEED_FORWARD_SIZE,
  MAX_TOKENS,
  addVectors,
  analyzeTransformer,
  calculateSelfAttention,
  getTokenEmbedding,
  layerNormalize,
  positionalEncoding,
  projectVector,
  softmax,
  tokenizeText,
} from "../src/utils/transformer.js";

test("tokenizes whitespace-separated text and caps the sequence length", () => {
  const result = tokenizeText("  the   cat sat on mat a dog ran  ");
  assert.deepEqual(result.tokens, ["the", "cat", "sat", "on", "mat", "a"]);
  assert.equal(result.tokens.length, MAX_TOKENS);
  assert.equal(result.omittedCount, 2);
  assert.deepEqual(tokenizeText("   "), { tokens: [], omittedCount: 0 });
});

test("uses fixed vocabulary embeddings and a defined unknown-token vector", () => {
  const known = getTokenEmbedding("Cat");
  const unknown = getTokenEmbedding("dragon");
  assert.equal(known.id, 2);
  assert.equal(known.known, true);
  assert.equal(known.vector.length, EMBEDDING_SIZE);
  assert.equal(unknown.id, 0);
  assert.equal(unknown.known, false);
  assert.deepEqual(getTokenEmbedding("dragon").vector, unknown.vector);
});

test("creates sinusoidal positional vectors with the expected position-zero values", () => {
  assert.deepEqual(positionalEncoding(0), [0, 1, 0, 1]);
  const first = positionalEncoding(1);
  assert.ok(Math.abs(first[0] - Math.sin(1)) < 1e-12);
  assert.ok(Math.abs(first[1] - Math.cos(1)) < 1e-12);
  assert.ok(Math.abs(first[2] - Math.sin(0.01)) < 1e-12);
  assert.ok(Math.abs(first[3] - Math.cos(0.01)) < 1e-12);
  assert.notDeepEqual(positionalEncoding(1), positionalEncoding(2));
});

test("vector addition and projection preserve the expected dimensions", () => {
  assert.deepEqual(addVectors([1, 2], [3, 4]), [4, 6]);
  assert.deepEqual(projectVector([1, 2], [[1, 2], [3, 4]], [0, 1]), [7, 11]);
  assert.throws(() => addVectors([1], [1, 2]), RangeError);
  assert.throws(() => projectVector([1, 2], [[1]], [0]), TypeError);
});

test("softmax is numerically stable and sums to one", () => {
  const weights = softmax([1000, 1001, 999]);
  assert.ok(weights.every(Number.isFinite));
  assert.ok(Math.abs(weights.reduce((sum, value) => sum + value, 0) - 1) < 1e-12);
  assert.ok(weights[1] > weights[0] && weights[0] > weights[2]);
});

test("layer normalization centers values and produces unit variance", () => {
  const normalized = layerNormalize([1, 2, 3, 4]);
  const mean = normalized.reduce((sum, value) => sum + value, 0) / normalized.length;
  const variance = normalized.reduce((sum, value) => sum + value ** 2, 0) / normalized.length;
  assert.ok(Math.abs(mean) < 1e-12);
  assert.ok(Math.abs(variance - 1) < 1e-4);
});

test("self-attention creates query, key, value vectors and a probability distribution", () => {
  const analysis = analyzeTransformer("the cat sat on mat", 1);
  assert.equal(analysis.attention.queries.length, 5);
  assert.equal(analysis.attention.keys.length, 5);
  assert.equal(analysis.attention.values.length, 5);
  assert.equal(analysis.attention.query.length, EMBEDDING_SIZE);
  assert.equal(analysis.attention.output.length, EMBEDDING_SIZE);
  assert.ok(analysis.attention.weights.every((value) => value >= 0 && value <= 1));
  assert.ok(Math.abs(analysis.attention.weights.reduce((sum, value) => sum + value, 0) - 1) < 1e-12);
});

test("the simplified transformer block returns residual, normalized, and feed-forward stages", () => {
  const analysis = analyzeTransformer("the cat sat", 1);
  assert.equal(analysis.block.feedForwardHidden.length, FEED_FORWARD_SIZE);
  assert.equal(analysis.block.feedForwardOutput.length, EMBEDDING_SIZE);
  assert.equal(analysis.block.output.length, EMBEDDING_SIZE);
  for (const vector of Object.values(analysis.block)) {
    assert.ok(vector.every(Number.isFinite));
  }
  const mean = analysis.block.output.reduce((sum, value) => sum + value, 0) / EMBEDDING_SIZE;
  assert.ok(Math.abs(mean) < 1e-10);
});

test("positional encoding can be disabled for a direct comparison", () => {
  const withPosition = analyzeTransformer("the cat sat", 1, true);
  const withoutPosition = analyzeTransformer("the cat sat", 1, false);
  assert.deepEqual(withoutPosition.tokens[1].input, withoutPosition.tokens[1].embedding);
  assert.notDeepEqual(withPosition.tokens[1].input, withoutPosition.tokens[1].input);
  assert.notDeepEqual(withPosition.attention.weights, withoutPosition.attention.weights);
});

test("selects the requested token and clamps an out-of-range focus safely", () => {
  assert.equal(analyzeTransformer("the cat sat", 2).focusIndex, 2);
  assert.equal(analyzeTransformer("the cat sat", 99).focusIndex, 2);
  assert.equal(analyzeTransformer("the cat sat", -5).focusIndex, 0);
});

test("empty input produces an empty analysis and no invalid math", () => {
  const result = analyzeTransformer("   ");
  assert.deepEqual(result.tokens, []);
  assert.equal(result.attention, null);
  assert.equal(result.block, null);
});

test("rejects invalid dimensions, positions, and malformed input vectors", () => {
  assert.throws(() => tokenizeText(42), TypeError);
  assert.throws(() => getTokenEmbedding(" "), TypeError);
  assert.throws(() => positionalEncoding(-1), RangeError);
  assert.throws(() => positionalEncoding(0, 100), RangeError);
  assert.throws(() => calculateSelfAttention([], 0), TypeError);
  assert.throws(() => calculateSelfAttention([[1, 2, 3, 4]], 2), RangeError);
  assert.throws(() => softmax([]), TypeError);
});
