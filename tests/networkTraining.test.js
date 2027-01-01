import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateNetworkGradients,
  calculateNetworkMetrics,
  createNetworkParameters,
  forwardNetwork,
  getNetworkDataset,
  trainNetworkStep,
} from "../src/utils/networkTraining.js";

const closeTo = (actual, expected, tolerance = 1e-5) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, actual + " is not within " + tolerance + " of " + expected);

test("creates deterministic dense network parameters with the requested shape", () => {
  const first = createNetworkParameters([2, 4, 3, 1], 7);
  const second = createNetworkParameters([2, 4, 3, 1], 7);
  assert.deepEqual(first, second);
  assert.deepEqual(first.weights.map((layer) => layer.length), [4, 3, 1]);
  assert.deepEqual(first.weights.map((layer) => layer[0].length), [2, 4, 3]);
  assert.deepEqual(first.biases.map((layer) => layer.length), [4, 3, 1]);
});

test("runs classification and regression forward passes", () => {
  const classifier = createNetworkParameters([2, 3, 1], 4);
  const classification = forwardNetwork([0.2, -0.5], classifier, "tanh", "classification");
  assert.ok(classification.output >= 0 && classification.output <= 1);
  assert.deepEqual(classification.layerSizes, [2, 3, 1]);

  const regressor = createNetworkParameters([1, 2, 1], 4);
  const regression = forwardNetwork([0.5], regressor, "relu", "regression");
  assert.ok(Number.isFinite(regression.output));
});

test("calculates dataset loss, accuracy, and parameter count", () => {
  const dataset = getNetworkDataset("xor");
  const parameters = createNetworkParameters([2, 4, 1], 9);
  const metrics = calculateNetworkMetrics(dataset, parameters, "tanh");
  assert.ok(metrics.loss > 0);
  assert.ok(metrics.accuracy >= 0 && metrics.accuracy <= 1);
  assert.equal(metrics.outputs.length, dataset.samples.length);
  assert.equal(metrics.parameterCount, 17);
});

test("analytical batch gradients match central finite differences", () => {
  const full = getNetworkDataset("xor");
  const dataset = { ...full, samples: full.samples.slice(0, 8) };
  const parameters = createNetworkParameters([2, 3, 1], 11);
  const gradients = calculateNetworkGradients(dataset, parameters, "tanh");
  const epsilon = 1e-5;

  parameters.weights.forEach((layer, layerIndex) => {
    layer.forEach((row, neuronIndex) => {
      row.forEach((weight, sourceIndex) => {
        const plus = structuredClone(parameters);
        const minus = structuredClone(parameters);
        plus.weights[layerIndex][neuronIndex][sourceIndex] += epsilon;
        minus.weights[layerIndex][neuronIndex][sourceIndex] -= epsilon;
        const numeric = (
          calculateNetworkMetrics(dataset, plus, "tanh").loss -
          calculateNetworkMetrics(dataset, minus, "tanh").loss
        ) / (2 * epsilon);
        closeTo(gradients.weights[layerIndex][neuronIndex][sourceIndex], numeric);
      });
      const plusBias = structuredClone(parameters);
      const minusBias = structuredClone(parameters);
      plusBias.biases[layerIndex][neuronIndex] += epsilon;
      minusBias.biases[layerIndex][neuronIndex] -= epsilon;
      const numericBias = (
        calculateNetworkMetrics(dataset, plusBias, "tanh").loss -
        calculateNetworkMetrics(dataset, minusBias, "tanh").loss
      ) / (2 * epsilon);
      closeTo(gradients.biases[layerIndex][neuronIndex], numericBias);
    });
  });
});

test("full-batch gradient descent learns the linear dataset", () => {
  const dataset = getNetworkDataset("line");
  let parameters = createNetworkParameters([1, 1], 3);
  const initialLoss = calculateNetworkMetrics(dataset, parameters).loss;
  for (let epoch = 0; epoch < 300; epoch += 1) {
    parameters = trainNetworkStep(dataset, parameters, 0.1, "tanh").parameters;
  }
  const finalMetrics = calculateNetworkMetrics(dataset, parameters);
  assert.ok(finalMetrics.loss < initialLoss * 0.01);
  assert.ok(finalMetrics.meanAbsoluteError < 0.02);
});

test("one batch update lowers loss on the XOR dataset", () => {
  const dataset = getNetworkDataset("xor");
  const parameters = createNetworkParameters([2, 6, 4, 1], 42);
  const update = trainNetworkStep(dataset, parameters, 0.05, "tanh");
  assert.ok(update.lossAfter < update.lossBefore);
  assert.notDeepEqual(update.parameters.weights, parameters.weights);
  assert.notDeepEqual(update.parameters.biases, parameters.biases);
});

test("rejects invalid architectures, inputs, datasets, and learning rates", () => {
  assert.throws(() => createNetworkParameters([2, 0, 1]), RangeError);
  assert.throws(() => createNetworkParameters([2, 2, 2, 2, 2, 1]), RangeError);
  assert.throws(() => forwardNetwork([1], createNetworkParameters([2, 1]), "tanh"), TypeError);
  assert.throws(() => trainNetworkStep(getNetworkDataset("line"), createNetworkParameters([1, 1]), 0), RangeError);
  assert.throws(() => getNetworkDataset("unknown"), RangeError);
});
