import test from "node:test";
import assert from "node:assert/strict";
import {
  countDenseParameters,
  countTransformerParameters,
  createModelGraph,
  estimateParameterMemory,
  getModelStudioSummary,
  summarizeTransformerParameters,
} from "../src/utils/modelStudio.js";
import { createDefaultModelConfig } from "../src/utils/modelConfig.js";
import { createTransformerParameters } from "../src/utils/transformer.js";

test("counts dense weights and biases exactly", () => {
  assert.equal(countDenseParameters([2, 4, 1]), 17);
  assert.equal(countDenseParameters([1, 4, 4, 1]), 33);
  assert.throws(() => countDenseParameters([2]), RangeError);
  assert.throws(() => countDenseParameters([2, 0, 1]), RangeError);
});

test("counts transformer projections, feed-forward layers, and normalization values", () => {
  const config = createDefaultModelConfig("transformer");
  const { embeddingSize: d, numBlocks: blocks, feedForwardSize: f } = config.architecture;
  assert.equal(
    countTransformerParameters(config.architecture),
    blocks * (4 * d * d + 2 * d * f + f + 9 * d)
  );
  assert.throws(() => countTransformerParameters({ ...config.architecture, numHeads: 3 }), RangeError);
});

test("estimates JavaScript numeric parameter payload with explicit byte units", () => {
  assert.deepEqual(estimateParameterMemory(256), {
    bytes: 2048,
    kilobytes: 2,
    megabytes: 2 / 1024,
    label: "2.0 KB",
  });
  assert.equal(estimateParameterMemory(0).label, "0 B");
  assert.throws(() => estimateParameterMemory(-1), RangeError);
});

test("builds a dense architecture graph and a live model summary", () => {
  const config = createDefaultModelConfig("dense");
  const summary = getModelStudioSummary(config);
  const graph = createModelGraph(config);

  assert.deepEqual(graph.map((node) => node.size), [2, 4, 1]);
  assert.equal(summary.layerCount, 3);
  assert.equal(summary.neuronCount, 7);
  assert.equal(summary.parameterCount, 17);
  assert.equal(summary.connectionCount, 12);
  assert.equal(summary.task, "classification");
});

test("builds a transformer block graph and reports fixed lookup embeddings separately", () => {
  const config = createDefaultModelConfig("transformer");
  const summary = getModelStudioSummary(config);
  const graph = createModelGraph(config);

  assert.equal(graph.length, config.architecture.numBlocks + 2);
  assert.equal(graph[0].label, "Token input");
  assert.equal(graph.at(-1).label, "Sequence output");
  assert.equal(summary.headSize, 8);
  assert.equal(summary.parameterMemory.bytes, summary.parameterCount * 8);
});

test("summarizes actual seeded transformer parameter tensors", () => {
  const config = createDefaultModelConfig("transformer");
  const parameters = createTransformerParameters(config.architecture, config.seed);
  const blocks = summarizeTransformerParameters(parameters);

  assert.equal(blocks.length, config.architecture.numBlocks);
  assert.deepEqual(blocks[0].layers[0].shape, [16, 16]);
  assert.equal(
    blocks[0].layers.reduce((sum, layer) => sum + layer.count, 0),
    countTransformerParameters(config.architecture) / config.architecture.numBlocks
  );
  assert.deepEqual(
    createTransformerParameters(config.architecture, config.seed),
    createTransformerParameters(config.architecture, config.seed)
  );
});
