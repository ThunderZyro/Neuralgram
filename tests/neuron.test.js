import test from "node:test";
import assert from "node:assert/strict";
import { calculateNeuron } from "../src/utils/neuron.js";

test("calculates weighted contributions, bias, and ReLU output", () => {
  const result = calculateNeuron([1, 0.5, -1], [0.8, -0.4, 0.6], 0.2, "relu");

  assert.deepEqual(result.contributions, [0.8, -0.2, -0.6]);
  assert.ok(Math.abs(result.weightedSum - 0) < 1e-12);
  assert.ok(Math.abs(result.z - 0.2) < 1e-12);
  assert.ok(Math.abs(result.output - 0.2) < 1e-12);
  assert.equal(result.activation, "relu");
});

test("uses the selected sigmoid and tanh activation", () => {
  const sigmoid = calculateNeuron([0], [1], 0, "sigmoid");
  const tanh = calculateNeuron([0], [1], 0.5, "tanh");

  assert.equal(sigmoid.output, 0.5);
  assert.ok(Math.abs(tanh.output - Math.tanh(0.5)) < 1e-12);
});

test("normalizes an unknown activation to ReLU", () => {
  assert.equal(calculateNeuron([-2], [1], 0, "unknown").activation, "relu");
  assert.equal(calculateNeuron([-2], [1], 0, "unknown").output, 0);
});

test("rejects mismatched, empty, or non-finite inputs", () => {
  assert.throws(() => calculateNeuron([], [], 0), RangeError);
  assert.throws(() => calculateNeuron([1], [], 0), RangeError);
  assert.throws(() => calculateNeuron([Infinity], [1], 0), TypeError);
  assert.throws(() => calculateNeuron([1], [NaN], 0), TypeError);
  assert.throws(() => calculateNeuron([1], [1], Infinity), TypeError);
});

test("rejects overflow instead of returning an infinite neuron output", () => {
  assert.throws(() => calculateNeuron([1e308], [1e308], 0), RangeError);
});
