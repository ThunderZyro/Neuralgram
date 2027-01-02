import test from "node:test";
import assert from "node:assert/strict";
import {
  EMBEDDING_SIZE,
  FEED_FORWARD_SIZE,
  MAX_TOKENS,
  addVectors,
  analyzeTransformer,
  calculateSelfAttention,
  createAttentionMask,
  createTransformerParameters,
  getTokenEmbedding,
  layerNormalize,
  normalizeTransformerConfig,
  positionalEncoding,
  projectVector,
  softmax,
  splitHeads,
  tokenizeText,
} from "../src/utils/transformer.js";

test("tokenizes whitespace-separated text and caps the sequence length", () => {
  const result = tokenizeText("  the   cat sat on mat a dog ran  ");
  assert.deepEqual(result.tokens, ["the", "cat", "sat", "on", "mat", "a"]);
  assert.equal(result.tokens.length, MAX_TOKENS);
  assert.equal(result.omittedCount, 2);
  assert.deepEqual(tokenizeText("   "), { tokens: [], omittedCount: 0 });
  assert.equal(tokenizeText("one two three", 2).omittedCount, 1);
});

test("uses fixed vocabulary embeddings and extends them to configured dimensions", () => {
  const known = getTokenEmbedding("Cat");
  const unknown = getTokenEmbedding("dragon");
  assert.equal(known.id, 2);
  assert.equal(known.known, true);
  assert.equal(known.vector.length, EMBEDDING_SIZE);
  assert.equal(getTokenEmbedding("cat", 16).vector.length, 16);
  assert.equal(unknown.id, 0);
  assert.equal(unknown.known, false);
  assert.deepEqual(getTokenEmbedding("dragon").vector, unknown.vector);
});

test("creates sinusoidal positional vectors with expected position-zero values", () => {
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

test("LayerNorm applies explicit per-feature scale and shift parameters", () => {
  const normalized = layerNormalize([1, 2, 3, 4]);
  const mean = normalized.reduce((sum, value) => sum + value, 0) / normalized.length;
  const variance = normalized.reduce((sum, value) => sum + value ** 2, 0) / normalized.length;
  assert.ok(Math.abs(mean) < 1e-12);
  assert.ok(Math.abs(variance - 1) < 1e-4);
  assert.deepEqual(layerNormalize([1, 2], 1e-5, [2, 2], [1, -1]).map((v) => Number(v.toFixed(5))), [ -0.99999, -3.00001 ]);
  assert.throws(() => layerNormalize([1, 2], 1e-5, [1], [0]), RangeError);
});

test("normalizes transformer configurations and rejects incompatible shapes", () => {
  assert.deepEqual(normalizeTransformerConfig({}).numHeads, 2);
  assert.throws(() => normalizeTransformerConfig({ embeddingSize: 8, numHeads: 3 }), RangeError);
  assert.throws(() => normalizeTransformerConfig({ numBlocks: 0 }), RangeError);
  assert.throws(() => normalizeTransformerConfig({ attentionMode: "unknown" }), RangeError);
});

test("creates deterministic parameters with explicit LayerNorm scale and shift", () => {
  const config = { embeddingSize: 8, numBlocks: 2, numHeads: 2, feedForwardSize: 12 };
  const first = createTransformerParameters(config, 91);
  const second = createTransformerParameters(config, 91);
  assert.deepEqual(first, second);
  assert.equal(first.blocks.length, 2);
  assert.equal(first.blocks[0].query.weights.length, 8);
  assert.equal(first.blocks[0].query.weights[0].length, 8);
  assert.equal(first.blocks[0].feedForward1.weights[0].length, 12);
  assert.deepEqual(first.blocks[0].norm1.gamma, Array(8).fill(1));
  assert.deepEqual(first.blocks[0].norm1.beta, Array(8).fill(0));
});

test("constructs bidirectional and causal masks", () => {
  assert.deepEqual(createAttentionMask(3, "bidirectional"), [
    [true, true, true],
    [true, true, true],
    [true, true, true],
  ]);
  assert.deepEqual(createAttentionMask(3, "causal"), [
    [true, false, false],
    [true, true, false],
    [true, true, true],
  ]);
});

test("splits an embedding into equal attention heads", () => {
  assert.deepEqual(splitHeads([1, 2, 3, 4], 2), [[1, 2], [3, 4]]);
  assert.throws(() => splitHeads([1, 2, 3], 2), RangeError);
});

test("multi-head attention returns normalized weights and masked future positions", () => {
  const vectors = [[1, 0, 1, 0], [0, 1, 0, 1], [1, 1, 0, 0]];
  const params = createTransformerParameters({
    embeddingSize: 4, numBlocks: 1, numHeads: 2, feedForwardSize: 6, attentionMode: "causal",
  });
  const attention = calculateSelfAttention(vectors, 1, {
    numHeads: 2,
    attentionMode: "causal",
    parameters: params.blocks[0],
  });

  assert.equal(attention.allWeights.length, 2);
  assert.equal(attention.allWeights[0].length, 3);
  assert.equal(attention.weights.length, 3);
  assert.equal(attention.weights[2], 0);
  assert.ok(Math.abs(attention.weights.reduce((sum, weight) => sum + weight, 0) - 1) < 1e-12);
  assert.equal(attention.output.length, 4);
  assert.equal(attention.headOutputs.length, 2);
});

test("bidirectional attention can use both earlier and later tokens", () => {
  const vectors = [[1, 0, 0, 1], [0, 1, 1, 0], [1, 1, 0, 0]];
  const params = createTransformerParameters({
    embeddingSize: 4, numBlocks: 1, numHeads: 2, feedForwardSize: 6,
  });
  const attention = calculateSelfAttention(vectors, 0, {
    numHeads: 2, attentionMode: "bidirectional", parameters: params.blocks[0],
  });
  assert.ok(attention.weights[2] > 0);
});

test("runs configurable multi-block transformer and exposes tensor shapes", () => {
  const config = {
    embeddingSize: 8,
    numBlocks: 3,
    numHeads: 2,
    feedForwardSize: 16,
    maxSequenceLength: 8,
    attentionMode: "causal",
    seed: 7,
  };
  const analysis = analyzeTransformer("the cat sat on mat", 2, true, config, {
    selectedHead: 1,
    normScale: 1.2,
    normBias: 0.1,
  });

  assert.equal(analysis.blocks.length, 3);
  assert.equal(analysis.attention.numHeads, 2);
  assert.equal(analysis.selectedHead, 1);
  assert.equal(analysis.tokens[0].input.length, 8);
  assert.equal(analysis.block.output.length, 8);
  assert.deepEqual(analysis.block.norm1.gamma, Array(8).fill(1.2));
  assert.deepEqual(analysis.block.norm2.beta, Array(8).fill(0.1));
  assert.ok(analysis.shapeTrace.length >= 1 + 8 * 3);
  assert.ok(analysis.shapeTrace.every((step) =>
    Array.isArray(step.inputShape) && Array.isArray(step.outputShape)
  ));
  assert.ok(analysis.blocks.flatMap((block) => block.output.flat()).every(Number.isFinite));
});

test("causal masks prevent all future-token probability mass in every block", () => {
  const result = analyzeTransformer("the cat sat on", 0, true, {
    embeddingSize: 4, numBlocks: 2, numHeads: 2, feedForwardSize: 8,
    maxSequenceLength: 6, attentionMode: "causal",
  });
  for (const block of result.blocks) {
    for (const head of block.attention.allWeights) {
      for (let query = 0; query < head.length; query += 1) {
        for (let key = query + 1; key < head[query].length; key += 1) {
          assert.equal(head[query][key], 0);
        }
      }
    }
  }
});

test("changing LayerNorm scale and shift changes the resulting representation", () => {
  const config = { embeddingSize: 4, numBlocks: 1, numHeads: 2, feedForwardSize: 8 };
  const normal = analyzeTransformer("the cat", 0, true, config);
  const changed = analyzeTransformer("the cat", 0, true, config, { normScale: 1.5, normBias: 0.2 });
  assert.notDeepEqual(normal.block.output, changed.block.output);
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
  assert.throws(() => tokenizeText("one", 0), RangeError);
  assert.throws(() => getTokenEmbedding(" "), TypeError);
  assert.throws(() => positionalEncoding(-1), RangeError);
  assert.throws(() => positionalEncoding(0, 129), RangeError);
  assert.throws(() => calculateSelfAttention([], 0), TypeError);
  assert.throws(() => calculateSelfAttention([[1, 2, 3, 4]], 2), RangeError);
  assert.throws(() => softmax([]), TypeError);
});
