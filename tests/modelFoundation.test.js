import test from "node:test";
import assert from "node:assert/strict";
import { assertMatrix, assertVector, createSeededRandom, transpose, matrixMultiply, addVectors, layerNormalize } from "../src/utils/tensor.js";
import { MODEL_CONFIG_VERSION, createModelConfig, validateModelConfig } from "../src/utils/modelConfig.js";

test("validates vector and matrix shapes", () => {
  assert.equal(assertVector([1, 2]), 2);
  assert.deepEqual(assertMatrix([[1, 2], [3, 4]]), { rows: 2, columns: 2 });
  assert.throws(() => assertVector([1, NaN]), TypeError);
  assert.throws(() => assertMatrix([[1], [2, 3]]), TypeError);
});

test("seeded random streams are reproducible and independent", () => {
  const first = createSeededRandom(17);
  const second = createSeededRandom(17);
  assert.deepEqual(Array.from({ length: 8 }, first), Array.from({ length: 8 }, second));
  assert.notEqual(createSeededRandom(17)(), createSeededRandom(18)());
  assert.throws(() => createSeededRandom(1.5), TypeError);
});

test("matrix operations preserve dimensions and calculate expected values", () => {
  assert.deepEqual(transpose([[1, 2, 3], [4, 5, 6]]), [[1, 4], [2, 5], [3, 6]]);
  assert.deepEqual(matrixMultiply([[1, 2], [3, 4]], [[5], [6]]), [[17], [39]]);
  assert.deepEqual(addVectors([1, 2], [3, 4]), [4, 6]);
  assert.throws(() => matrixMultiply([[1, 2]], [[1, 2]]), RangeError);
  assert.throws(() => addVectors([1], [1, 2]), RangeError);
});

test("LayerNorm supports explicit trainable scale and shift", () => {
  const result = layerNormalize([1, 2, 3], [2, 2, 2], [1, 0, -1]);
  assert.ok(Math.abs(result[0] - (1 - Math.sqrt(3)) ) < 0.001);
  assert.ok(Math.abs(result[1]) < 0.001);
  assert.ok(Math.abs(result[2] - (-1 + Math.sqrt(3))) < 0.001);
  assert.throws(() => layerNormalize([1, 2], [1]), RangeError);
});

test("dense and transformer configurations validate and round-trip", () => {
  const dense = createModelConfig("dense", { layerSizes: [3, 8, 2], seed: 9 });
  assert.deepEqual(validateModelConfig(dense), dense);
  const transformer = createModelConfig("transformer", { embeddingSize: 48, attentionHeads: 6 });
  assert.equal(transformer.formatVersion, MODEL_CONFIG_VERSION);
  assert.deepEqual(validateModelConfig(transformer), transformer);
});

test("rejects unsupported versions, invalid shapes, and incompatible attention dimensions", () => {
  assert.throws(() => validateModelConfig({ formatVersion: 2, modelType: "dense", seed: 1, layerSizes: [2, 1] }), RangeError);
  assert.throws(() => createModelConfig("dense", { layerSizes: [2, 0, 1] }), RangeError);
  assert.throws(() => createModelConfig("transformer", { embeddingSize: 30, attentionHeads: 8 }), RangeError);
  assert.throws(() => createModelConfig("unknown"), RangeError);
});
