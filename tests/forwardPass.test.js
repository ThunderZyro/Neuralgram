import test from "node:test";
import assert from "node:assert/strict";
import {
  createForwardPass,
  getVisibleLayerValues,
  normalizeArchitecture,
} from "../src/utils/forwardPass.js";

test("normalizes architecture sizes to the supported limits", () => {
  const architecture = normalizeArchitecture({
    inputCount: 0,
    hiddenSizes: [0, 10],
    outputCount: 10,
  });

  assert.deepEqual(architecture, {
    inputCount: 1,
    hiddenSizes: [1, 6],
    outputCount: 4,
  });
});

test("creates a forward pass for the supplied architecture", () => {
  const model = createForwardPass({
    inputCount: 2,
    hiddenSizes: [2],
    outputCount: 1,
  });

  assert.deepEqual(model.layers.map((layer) => layer.count), [2, 2, 1]);
  assert.equal(model.steps.length, 3);
  assert.equal(model.totalNeurons, 5);
  assert.equal(model.connectionCount, 6);
  assert.equal(model.outputs.length, 1);
  assert.ok(model.outputs.every((value) => value >= 0));
});

test("produces deterministic values for the same architecture", () => {
  const architecture = { inputCount: 3, hiddenSizes: [3, 2], outputCount: 2 };
  const first = createForwardPass(architecture);
  const second = createForwardPass(architecture);

  assert.deepEqual(first.steps, second.steps);
  assert.deepEqual(first.outputs, second.outputs);
});

test("reveals neuron values only after their calculation step", () => {
  const model = createForwardPass({
    inputCount: 2,
    hiddenSizes: [2],
    outputCount: 1,
  });

  const before = getVisibleLayerValues(model, 0);
  assert.deepEqual(before[0], model.inputValues);
  assert.deepEqual(before[1], [null, null]);
  assert.deepEqual(before[2], [null]);

  const afterOneStep = getVisibleLayerValues(model, 1);
  assert.equal(afterOneStep[1][0], model.steps[0].activation);
  assert.equal(afterOneStep[1][1], null);
  assert.equal(afterOneStep[2][0], null);

  const finished = getVisibleLayerValues(model, model.steps.length);
  assert.deepEqual(finished[2], model.outputs);
});
