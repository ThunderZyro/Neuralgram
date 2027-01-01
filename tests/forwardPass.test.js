import test from "node:test";
import assert from "node:assert/strict";
import {
  createDefaultParameters,
  createForwardPass,
  getVisibleLayerValues,
  normalizeArchitecture,
} from "../src/utils/forwardPass.js";

test("normalizes architecture sizes within the supported limits", () => {
  const architecture = normalizeArchitecture({
    inputCount: 0,
    hiddenSizes: [0, 10],
    outputCount: 10,
  });

  assert.deepEqual(architecture, {
    inputCount: 1,
    hiddenSizes: [1, 10],
    outputCount: 10,
  });
});

test("supports up to 50 neurons in every layer", () => {
  const architecture = normalizeArchitecture({
    inputCount: 80,
    hiddenSizes: [50, 72],
    outputCount: 50,
  });

  assert.deepEqual(architecture, {
    inputCount: 50,
    hiddenSizes: [50, 50],
    outputCount: 50,
  });

  const model = createForwardPass(architecture);
  assert.deepEqual(model.layers.map((layer) => layer.count), [50, 50, 50, 50]);
  assert.equal(model.totalNeurons, 200);
  assert.equal(model.connectionCount, 7500);
  assert.equal(model.steps.length, 150);
});

test("creates randomized parameters with a controllable random source", () => {
  const samples = [0, 0.25, 0.5, 0.75, 1];
  let cursor = 0;
  const random = () => samples[cursor++ % samples.length];
  const architecture = { inputCount: 2, hiddenSizes: [3], outputCount: 1 };
  const parameters = createDefaultParameters(architecture, random);

  assert.deepEqual(parameters.inputValues, [0, 0.25]);
  assert.equal(parameters.weights[0].length, 3);
  assert.equal(parameters.weights[0][0].length, 2);
  assert.ok(parameters.weights.flat(2).every((weight) => Number.isFinite(weight) && Math.abs(weight) <= 2));
  assert.ok(parameters.biases.flat().every((bias) => bias >= -0.1 && bias <= 0.1));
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

test("records a running total after every incoming contribution", () => {
  const architecture = { inputCount: 2, hiddenSizes: [1], outputCount: 1 };
  const parameters = createDefaultParameters(architecture, () => 0.5);
  parameters.inputValues = [1, 1];
  parameters.weights[0][0] = [0.4, 0.6];
  parameters.biases[0][0] = 0;

  const model = createForwardPass(architecture, parameters);
  assert.deepEqual(
    model.steps[0].weightedInputs.map((term) => term.runningTotal),
    [0.4, 1]
  );
  assert.deepEqual(
    model.steps[0].weightedInputs.map((term) => term.previousTotal),
    [0, 0.4]
  );
  assert.equal(model.steps[0].weightedSum, 1);
  assert.equal(model.steps[0].activation, 1);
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

test("changing an input, connection weight, or bias changes calculations", () => {
  const architecture = { inputCount: 2, hiddenSizes: [2], outputCount: 1 };
  const defaults = createDefaultParameters(architecture, () => 0.6);
  const original = createForwardPass(architecture, defaults);

  const editedParameters = {
    inputValues: [1.5, 0.4],
    weights: defaults.weights.map((layer) => layer.map((neuron) => [...neuron])),
    biases: defaults.biases.map((layer) => [...layer]),
  };
  editedParameters.weights[0][0][0] = 1.7;
  editedParameters.biases[0][0] = 0.9;

  const updated = createForwardPass(architecture, editedParameters);
  assert.notEqual(updated.steps[0].activation, original.steps[0].activation);
  assert.notDeepEqual(updated.outputs, original.outputs);
});

test("recalculates later layers from the edited previous-layer activations", () => {
  const architecture = { inputCount: 2, hiddenSizes: [1], outputCount: 1 };
  const parameters = createDefaultParameters(architecture, () => 0.5);
  parameters.inputValues = [1, 1];
  parameters.weights[0][0] = [1, 1];
  parameters.biases[0][0] = 0;
  parameters.weights[1][0] = [2];
  parameters.biases[1][0] = 0;

  const model = createForwardPass(architecture, parameters);
  assert.equal(model.steps[0].activation, 2);
  assert.equal(model.steps[1].weightedInputs[0].inputValue, 2);
  assert.equal(model.outputs[0], 4);
});

test("parameter normalization fills missing values and clamps extremes", () => {
  const architecture = { inputCount: 1, hiddenSizes: [1], outputCount: 1 };
  const defaults = createDefaultParameters(architecture, () => 0.5);
  const normalized = createForwardPass(architecture, {
    inputValues: [20],
    weights: [[[-20]], [[1]]],
    biases: [[-12], [12]],
  }).parameters;

  assert.equal(normalized.inputValues[0], 10);
  assert.equal(normalized.weights[0][0][0], -10);
  assert.equal(normalized.biases[0][0], -10);
  assert.equal(normalized.biases[1][0], 10);
  assert.equal(defaults.inputValues.length, 1);
});

test("counts trainable weights and biases for the complete network", () => {
  const model = createForwardPass({
    inputCount: 2,
    hiddenSizes: [3],
    outputCount: 2,
  });

  assert.equal(model.connectionCount, 12);
  assert.equal(model.trainableParameterCount, 17);
});
