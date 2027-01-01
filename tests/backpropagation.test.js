import test from "node:test";
import assert from "node:assert/strict";
import {
  activationDerivative,
  activate,
  applyBackpropagationStep,
  calculateBackpropagation,
  createDefaultBackpropParameters,
  normalizeBackpropActivation,
  normalizeBackpropParameters,
} from "../src/utils/backpropagation.js";

const closeTo = (actual, expected, tolerance = 1e-6) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, actual + " is not within " + tolerance + " of " + expected);

test("supports ReLU, sigmoid, and tanh with stable values", () => {
  assert.equal(activate(-2, "relu"), 0);
  assert.equal(activate(2, "relu"), 2);
  closeTo(activate(0, "sigmoid"), 0.5);
  closeTo(activate(-1000, "sigmoid"), 0);
  closeTo(activate(1000, "sigmoid"), 1);
  closeTo(activate(0, "tanh"), 0);
});

test("calculates each activation derivative", () => {
  assert.equal(activationDerivative(-1, "relu"), 0);
  assert.equal(activationDerivative(1, "relu"), 1);
  closeTo(activationDerivative(0, "sigmoid"), 0.25);
  closeTo(activationDerivative(0, "tanh"), 1);
});

test("normalizes unsupported activation names to tanh", () => {
  assert.equal(normalizeBackpropActivation("unknown"), "tanh");
});

test("runs a forward pass through the complete 2-3-2-1 network", () => {
  const model = calculateBackpropagation(createDefaultBackpropParameters(), "tanh");
  assert.deepEqual(model.activations.map((layer) => layer.length), [2, 3, 2, 1]);
  assert.equal(model.layers.length, 3);
  assert.equal(model.layers[0].label, "Hidden 1");
  assert.equal(model.layers[2].label, "Output");
  assert.equal(model.output.length, 1);
  assert.ok(Number.isFinite(model.loss));
  assert.ok(model.layers.flatMap((layer) => layer.neurons).every((neuron) =>
    Number.isFinite(neuron.z) && Number.isFinite(neuron.activation)
  ));
});

test("computes output error, MSE, and its output activation gradient", () => {
  const model = calculateBackpropagation(createDefaultBackpropParameters(), "tanh");
  const error = model.output[0] - model.parameters.targets[0];
  const outputNeuron = model.layers[2].neurons[0];

  closeTo(model.outputErrors[0], error);
  closeTo(model.loss, error * error);
  closeTo(outputNeuron.gradientActivation, 2 * error);
  closeTo(outputNeuron.delta, outputNeuron.gradientActivation * outputNeuron.derivative);
});

test("propagates hidden-layer gradients using the next layer weights and deltas", () => {
  const model = calculateBackpropagation(createDefaultBackpropParameters(), "tanh");
  const hiddenNeuron = model.layers[1].neurons[0];
  const nextLayer = model.layers[2];
  const expected = nextLayer.neurons.reduce(
    (sum, neuron, index) => sum + neuron.delta * model.parameters.weights[2][index][0],
    0
  );

  closeTo(hiddenNeuron.gradientActivation, expected);
  closeTo(hiddenNeuron.delta, expected * hiddenNeuron.derivative);
});

test("computes one weight gradient per incoming connection and a bias gradient", () => {
  const model = calculateBackpropagation(createDefaultBackpropParameters(), "tanh");
  model.layers.forEach((layer, layerIndex) => {
    layer.neurons.forEach((neuron) => {
      assert.equal(neuron.weightGradients.length, model.activations[layerIndex].length);
      neuron.weightGradients.forEach((gradient, sourceIndex) => {
        closeTo(gradient, neuron.delta * model.activations[layerIndex][sourceIndex]);
      });
      closeTo(neuron.biasGradient, neuron.delta);
    });
  });
});

test("analytical weight and bias gradients match central finite differences", () => {
  const base = createDefaultBackpropParameters();
  const model = calculateBackpropagation(base, "tanh");
  const epsilon = 1e-5;

  model.layers.forEach((layer, layerIndex) => {
    layer.neurons.forEach((neuron, neuronIndex) => {
      const plusBias = normalizeBackpropParameters(base);
      const minusBias = normalizeBackpropParameters(base);
      plusBias.biases[layerIndex][neuronIndex] += epsilon;
      minusBias.biases[layerIndex][neuronIndex] -= epsilon;
      const numericBiasGradient = (
        calculateBackpropagation(plusBias, "tanh").loss -
        calculateBackpropagation(minusBias, "tanh").loss
      ) / (2 * epsilon);
      closeTo(neuron.biasGradient, numericBiasGradient, 1e-5);

      neuron.weightGradients.forEach((gradient, sourceIndex) => {
        const plusWeight = normalizeBackpropParameters(base);
        const minusWeight = normalizeBackpropParameters(base);
        plusWeight.weights[layerIndex][neuronIndex][sourceIndex] += epsilon;
        minusWeight.weights[layerIndex][neuronIndex][sourceIndex] -= epsilon;
        const numericWeightGradient = (
          calculateBackpropagation(plusWeight, "tanh").loss -
          calculateBackpropagation(minusWeight, "tanh").loss
        ) / (2 * epsilon);
        closeTo(gradient, numericWeightGradient, 1e-5);
      });
    });
  });
});

test("computes gradients with ReLU and sigmoid activations", () => {
  for (const activation of ["relu", "sigmoid"]) {
    const model = calculateBackpropagation(createDefaultBackpropParameters(), activation);
    assert.ok(model.layers.flatMap((layer) => layer.neurons).every((neuron) =>
      Number.isFinite(neuron.delta) && Number.isFinite(neuron.biasGradient)
    ));
  }
});

test("a small gradient-descent update lowers the default tanh network loss", () => {
  const parameters = createDefaultBackpropParameters();
  const before = calculateBackpropagation(parameters, "tanh");
  const updatedParameters = applyBackpropagationStep(parameters, before, 0.1);
  const after = calculateBackpropagation(updatedParameters, "tanh");

  assert.ok(after.loss < before.loss);
  assert.notDeepEqual(updatedParameters.weights, parameters.weights);
  assert.notDeepEqual(updatedParameters.biases, parameters.biases);
});

test("rejects invalid learning rates and bounds edited parameters", () => {
  const parameters = createDefaultBackpropParameters();
  const model = calculateBackpropagation(parameters);
  assert.throws(() => applyBackpropagationStep(parameters, model, 0), RangeError);
  assert.throws(() => applyBackpropagationStep(parameters, model, 1.1), RangeError);

  const normalized = normalizeBackpropParameters({
    inputs: [99, -99],
    targets: [20],
    weights: [[ [99, -99] ]],
    biases: [[99]],
  });
  assert.deepEqual(normalized.inputs, [3, -3]);
  assert.deepEqual(normalized.targets, [5]);
  assert.equal(normalized.weights[0][0][0], 5);
  assert.equal(normalized.weights[0][0][1], -5);
  assert.equal(normalized.biases[0][0], 5);
});
