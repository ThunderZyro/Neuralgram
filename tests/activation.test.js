import test from "node:test";
import assert from "node:assert/strict";
import {
  applyActivation,
  createDefaultParameters,
  createForwardPass,
  normalizeActivation,
} from "../src/utils/forwardPass.js";

test("ReLU keeps positive values and zeroes negative values", () => {
  assert.equal(applyActivation(-3), 0);
  assert.equal(applyActivation(0), 0);
  assert.equal(applyActivation(2.5), 2.5);
});

test("sigmoid maps values into the open interval from zero to one", () => {
  assert.ok(Math.abs(applyActivation(0, "sigmoid") - 0.5) < 1e-12);
  assert.ok(applyActivation(-4, "sigmoid") > 0);
  assert.ok(applyActivation(4, "sigmoid") < 1);
  assert.ok(applyActivation(-4, "sigmoid") < 0.02);
  assert.ok(applyActivation(4, "sigmoid") > 0.98);
});

test("sigmoid remains finite for extreme positive and negative inputs", () => {
  assert.equal(applyActivation(10000, "sigmoid"), 1);
  assert.equal(applyActivation(-10000, "sigmoid"), 0);
  assert.ok(Number.isFinite(applyActivation(-10000, "sigmoid")));
});

test("tanh is zero-centered and bounded between minus one and one", () => {
  assert.equal(applyActivation(0, "tanh"), 0);
  assert.ok(Math.abs(applyActivation(2, "tanh") + applyActivation(-2, "tanh")) < 1e-12);
  assert.ok(applyActivation(-5, "tanh") >= -1);
  assert.ok(applyActivation(5, "tanh") <= 1);
});

test("unknown activation names safely fall back to ReLU", () => {
  assert.equal(normalizeActivation("softmax"), "relu");
  assert.equal(applyActivation(-2, "unknown"), 0);
  assert.equal(applyActivation(2, "unknown"), 2);
});

test("the selected activation is applied to every non-input layer", () => {
  const architecture = { inputCount: 1, hiddenSizes: [1], outputCount: 1 };
  const parameters = createDefaultParameters(architecture, () => 0.5);
  parameters.inputValues = [1];
  parameters.weights[0][0] = [-2];
  parameters.biases[0][0] = [0];
  parameters.weights[1][0] = [1];
  parameters.biases[1][0] = [0];

  const sigmoid = createForwardPass(architecture, parameters, "sigmoid");
  assert.equal(sigmoid.activation, "sigmoid");
  assert.equal(sigmoid.steps[0].activationName, "Sigmoid");
  assert.ok(Math.abs(sigmoid.steps[0].activation - 0.1192) < 0.0001);
  assert.ok(Math.abs(sigmoid.outputs[0] - 0.5298) < 0.0001);

  const tanh = createForwardPass(architecture, parameters, "tanh");
  assert.equal(tanh.steps[0].activationId, "tanh");
  assert.ok(tanh.outputs[0] > 0 && tanh.outputs[0] < 1);
});
