import test from "node:test";
import assert from "node:assert/strict";
import {
  MODEL_CONFIG_SCHEMA,
  MODEL_CONFIG_VERSION,
  createDefaultModelConfig,
  parseModelConfig,
  serializeModelConfig,
  validateModelConfig,
} from "../src/utils/modelConfig.js";

test("provides valid versioned defaults for dense and transformer models", () => {
  const dense = createDefaultModelConfig("dense");
  const transformer = createDefaultModelConfig("transformer");

  assert.equal(MODEL_CONFIG_VERSION, 1);
  assert.equal(MODEL_CONFIG_SCHEMA.properties.schemaVersion.const, 1);
  assert.equal(MODEL_CONFIG_SCHEMA.allOf.length, 2);
  assert.equal(validateModelConfig(dense).valid, true);
  assert.equal(validateModelConfig(transformer).valid, true);
  assert.deepEqual(dense.architecture.layerSizes, [2, 4, 1]);
  assert.equal(transformer.architecture.embeddingSize % transformer.architecture.numHeads, 0);
  assert.throws(() => createDefaultModelConfig("unknown"), RangeError);
});

test("rejects unsupported schema versions, extra fields, and invalid dense shapes", () => {
  const unsupportedVersion = createDefaultModelConfig();
  unsupportedVersion.schemaVersion = 2;
  assert.equal(validateModelConfig(unsupportedVersion).valid, false);

  const extraField = createDefaultModelConfig();
  extraField.extra = true;
  assert.equal(validateModelConfig(extraField).valid, false);

  const invalidDense = createDefaultModelConfig();
  invalidDense.architecture.layerSizes = [2, 0, 1];
  assert.equal(validateModelConfig(invalidDense).valid, false);

  const sparseLayerSizes = createDefaultModelConfig();
  sparseLayerSizes.architecture.layerSizes = [2, , 1];
  assert.equal(validateModelConfig(sparseLayerSizes).valid, false);
});

test("rejects invalid transformer head dimensions and unsupported configuration keys", () => {
  const invalidHeads = createDefaultModelConfig("transformer");
  invalidHeads.architecture.embeddingSize = 15;
  assert.equal(validateModelConfig(invalidHeads).valid, false);

  const extraArchitectureField = createDefaultModelConfig("transformer");
  extraArchitectureField.architecture.dropout = 0.1;
  assert.equal(validateModelConfig(extraArchitectureField).valid, false);
});

test("serializes and parses a configuration without changing its values", () => {
  const config = createDefaultModelConfig("transformer");
  const serialized = serializeModelConfig(config);
  assert.deepEqual(parseModelConfig(serialized), config);
});

test("rejects invalid JSON and invalid configuration files", () => {
  assert.throws(() => parseModelConfig("{"), SyntaxError);
  assert.throws(() => parseModelConfig(JSON.stringify({ schemaVersion: 99 })), TypeError);
  assert.throws(() => serializeModelConfig({ schemaVersion: 99 }), TypeError);
  assert.throws(() => parseModelConfig({}), TypeError);
});
