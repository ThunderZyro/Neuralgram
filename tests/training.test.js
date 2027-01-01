import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateTrainingMetrics,
  DEFAULT_TRAINING_POINTS,
  gradientDescentStep,
  normalizeLossType,
  normalizeTrainingPoints,
} from "../src/utils/training.js";

test("calculates mean squared error and its analytical gradients", () => {
  const result = calculateTrainingMetrics(
    [{ x: 0, y: 1 }, { x: 1, y: 3 }],
    { weight: 0, bias: 0 },
    "mse"
  );

  assert.equal(result.loss, 5);
  assert.equal(result.meanSquaredError, 5);
  assert.equal(result.meanAbsoluteError, 2);
  assert.equal(result.gradientWeight, -3);
  assert.equal(result.gradientBias, -4);
});

test("calculates mean absolute error and its subgradients", () => {
  const result = calculateTrainingMetrics(
    [{ x: 0, y: 1 }, { x: 1, y: 3 }],
    { weight: 0, bias: 0 },
    "mae"
  );

  assert.equal(result.loss, 2);
  assert.equal(result.gradientWeight, -0.5);
  assert.equal(result.gradientBias, -1);
});

test("uses zero as a valid MAE subgradient at an exact prediction", () => {
  const result = calculateTrainingMetrics(
    [{ x: 0, y: 0 }, { x: 1, y: 1 }],
    { weight: 1, bias: 0 },
    "mae"
  );

  assert.equal(result.loss, 0);
  assert.equal(result.gradientWeight, 0);
  assert.equal(result.gradientBias, 0);
});

test("one full-batch gradient step reduces loss for the default linear dataset", () => {
  const before = calculateTrainingMetrics(DEFAULT_TRAINING_POINTS, { weight: 0, bias: 0 }, "mse");
  const update = gradientDescentStep(DEFAULT_TRAINING_POINTS, { weight: 0, bias: 0 }, 0.05, "mse");

  assert.ok(update.lossAfter < before.loss);
  assert.equal(update.parameters.weight, 0.4);
  assert.equal(update.parameters.bias, 0.1);
  assert.equal(update.lossBefore, before.loss);
});

test("gradient descent returns updated parameters and the gradients used", () => {
  const update = gradientDescentStep(
    [{ x: 0, y: 1 }, { x: 1, y: 3 }],
    { weight: 0, bias: 0 },
    0.1,
    "mse"
  );

  assert.deepEqual(update.parameters, { weight: 0.3, bias: 0.4 });
  assert.equal(update.gradientWeight, -3);
  assert.equal(update.gradientBias, -4);
});

test("normalizes unsupported loss names to MSE", () => {
  assert.equal(normalizeLossType("unknown"), "mse");
});

test("clamps training data to the supported editable range", () => {
  assert.deepEqual(
    normalizeTrainingPoints([{ x: -99, y: 99 }, { x: 3, y: -3 }]),
    [{ x: -10, y: 10 }, { x: 3, y: -3 }]
  );
});

test("rejects invalid datasets, parameters, and learning rates", () => {
  assert.throws(() => normalizeTrainingPoints([{ x: 1, y: 2 }]), RangeError);
  assert.throws(() => calculateTrainingMetrics([{ x: 1, y: 2 }, { x: NaN, y: 3 }], { weight: 0, bias: 0 }), TypeError);
  assert.throws(() => calculateTrainingMetrics(DEFAULT_TRAINING_POINTS, { weight: Infinity, bias: 0 }), TypeError);
  assert.throws(() => gradientDescentStep(DEFAULT_TRAINING_POINTS, { weight: 0, bias: 0 }, 0), RangeError);
  assert.throws(() => gradientDescentStep(DEFAULT_TRAINING_POINTS, { weight: 0, bias: 0 }, 1.1), RangeError);
});
