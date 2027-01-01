import { applyActivation, normalizeActivation } from "./forwardPass.js";

export function calculateNeuron(inputValues, weights, bias, activation = "relu") {
  if (!Array.isArray(inputValues) || !Array.isArray(weights)) {
    throw new TypeError("Inputs and weights must be arrays.");
  }
  if (inputValues.length === 0 || inputValues.length !== weights.length) {
    throw new RangeError("A neuron needs matching, non-empty input and weight arrays.");
  }

  const values = inputValues.map(Number);
  const coefficients = weights.map(Number);
  const offset = Number(bias);

  if (!values.every(Number.isFinite) || !coefficients.every(Number.isFinite) || !Number.isFinite(offset)) {
    throw new TypeError("Inputs, weights, and bias must be finite numbers.");
  }

  const contributions = values.map((value, index) => value * coefficients[index]);
  if (!contributions.every(Number.isFinite)) {
    throw new RangeError("The weighted contributions exceed the supported numeric range.");
  }

  const weightedSum = contributions.reduce((total, contribution) => total + contribution, 0);
  const z = weightedSum + offset;
  if (!Number.isFinite(weightedSum) || !Number.isFinite(z)) {
    throw new RangeError("The neuron calculation exceeded the supported numeric range.");
  }

  const selectedActivation = normalizeActivation(activation);
  return {
    inputValues: values,
    weights: coefficients,
    bias: offset,
    contributions,
    weightedSum,
    z,
    activation: selectedActivation,
    output: applyActivation(z, selectedActivation),
  };
}
