import { activate, activationDerivative, normalizeBackpropActivation } from "./backpropagation.js";

const round = (value) => Math.round((value + Number.EPSILON) * 1e10) / 1e10;
const clamp = (value, minimum, maximum) => Math.min(maximum, Math.max(minimum, value));

function makeGridSamples(rule) {
  const samples = [];
  for (let row = 0; row <= 10; row += 1) {
    for (let column = 0; column <= 10; column += 1) {
      const x = round(-1 + column * 0.2);
      const y = round(-1 + row * 0.2);
      samples.push({ inputs: [x, y], target: rule(x, y) ? 1 : 0 });
    }
  }
  return samples;
}

const DATASETS = {
  xor: {
    id: "xor",
    label: "XOR",
    task: "classification",
    inputSize: 2,
    samples: makeGridSamples((x, y) => (x >= 0) !== (y >= 0)),
  },
  circle: {
    id: "circle",
    label: "Circle",
    task: "classification",
    inputSize: 2,
    samples: makeGridSamples((x, y) => x * x + y * y <= 0.52),
  },
  line: {
    id: "line",
    label: "Linear",
    task: "regression",
    inputSize: 1,
    samples: Array.from({ length: 21 }, (_, index) => {
      const x = round(-1 + index * 0.1);
      return { inputs: [x], target: round(2 * x + 1) };
    }),
  },
};

export const NETWORK_DATASET_OPTIONS = Object.freeze([
  { value: "xor", label: "XOR" },
  { value: "circle", label: "Circle" },
  { value: "line", label: "Linear" },
]);

export const NETWORK_DEFAULT_HIDDEN_SIZES = Object.freeze({
  xor: [6, 4],
  circle: [8, 6],
  line: [4],
});

export function getNetworkDataset(id = "xor") {
  const source = DATASETS[id];
  if (!source) throw new RangeError("Choose a supported training dataset.");
  return {
    ...source,
    samples: source.samples.map((sample) => ({
      inputs: [...sample.inputs],
      target: sample.target,
    })),
  };
}

function validateDataset(dataset) {
  if (!dataset || !Array.isArray(dataset.samples) || dataset.samples.length < 2 || dataset.samples.length > 512) {
    throw new RangeError("A training dataset must contain 2 to 512 samples.");
  }
  if (!Number.isInteger(dataset.inputSize) || dataset.inputSize < 1 || dataset.inputSize > 8) {
    throw new RangeError("The input dimension must be between 1 and 8.");
  }
  if (!["classification", "regression"].includes(dataset.task)) {
    throw new RangeError("The dataset task must be classification or regression.");
  }
  dataset.samples.forEach((sample) => {
    if (!Array.isArray(sample.inputs) || sample.inputs.length !== dataset.inputSize ||
        !sample.inputs.every(Number.isFinite) || !Number.isFinite(sample.target)) {
      throw new TypeError("Every sample must contain finite inputs and one finite target.");
    }
    if (dataset.task === "classification" && (sample.target < 0 || sample.target > 1)) {
      throw new RangeError("Classification targets must be between zero and one.");
    }
  });
}

function validateLayerSizes(layerSizes) {
  if (!Array.isArray(layerSizes) || layerSizes.length < 2 || layerSizes.length > 5) {
    throw new RangeError("A network must contain an input layer, zero to three hidden layers, and an output layer.");
  }
  if (!layerSizes.every((size) => Number.isInteger(size) && size >= 1 && size <= 16)) {
    throw new RangeError("Each layer must contain between 1 and 16 neurons.");
  }
  if (layerSizes[layerSizes.length - 1] !== 1) {
    throw new RangeError("The training playground uses one output neuron.");
  }
  return layerSizes;
}

export function createNetworkParameters(layerSizes, seed = 42) {
  validateLayerSizes(layerSizes);
  let state = Number(seed) >>> 0;
  const random = () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };

  const weights = [];
  const biases = [];
  for (let layerIndex = 1; layerIndex < layerSizes.length; layerIndex += 1) {
    const fanIn = layerSizes[layerIndex - 1];
    const fanOut = layerSizes[layerIndex];
    const limit = Math.sqrt(6 / (fanIn + fanOut));
    weights.push(Array.from({ length: fanOut }, () =>
      Array.from({ length: fanIn }, () => round((random() * 2 - 1) * limit))
    ));
    biases.push(Array(fanOut).fill(0));
  }
  return { weights, biases };
}

function inspectParameters(parameters) {
  if (!parameters || !Array.isArray(parameters.weights) || !Array.isArray(parameters.biases) ||
      parameters.weights.length < 1 || parameters.weights.length > 4 ||
      parameters.weights.length !== parameters.biases.length) {
    throw new TypeError("Network parameters have an invalid layer structure.");
  }

  const layerSizes = [];
  let previousSize = null;
  parameters.weights.forEach((layer, layerIndex) => {
    const bias = parameters.biases[layerIndex];
    if (!Array.isArray(layer) || layer.length < 1 || layer.length > 16 ||
        !Array.isArray(bias) || bias.length !== layer.length) {
      throw new TypeError("Each network layer must have matching weights and biases.");
    }
    const inputSize = layer[0]?.length;
    if (!Number.isInteger(inputSize) || inputSize < 1 || inputSize > 16 ||
        (previousSize !== null && inputSize !== previousSize)) {
      throw new TypeError("Network layer dimensions do not match.");
    }
    if (!layer.every((row) => Array.isArray(row) && row.length === inputSize && row.every(Number.isFinite)) ||
        !bias.every(Number.isFinite)) {
      throw new TypeError("Network parameters must be finite numbers.");
    }
    if (layerIndex === 0) layerSizes.push(inputSize);
    layerSizes.push(layer.length);
    previousSize = layer.length;
  });
  validateLayerSizes(layerSizes);
  return layerSizes;
}

function sigmoid(value) {
  if (value >= 0) return 1 / (1 + Math.exp(-value));
  const exponential = Math.exp(value);
  return exponential / (1 + exponential);
}

export function forwardNetwork(inputs, parameters, activation = "tanh", task = "classification") {
  const layerSizes = inspectParameters(parameters);
  if (!Array.isArray(inputs) || inputs.length !== layerSizes[0] || !inputs.every(Number.isFinite)) {
    throw new TypeError("Input values must match the network input layer.");
  }
  if (!["classification", "regression"].includes(task)) {
    throw new RangeError("Choose classification or regression.");
  }

  const selectedActivation = normalizeBackpropActivation(activation);
  const activations = [[...inputs]];
  const preActivations = [];

  for (let layerIndex = 0; layerIndex < parameters.weights.length; layerIndex += 1) {
    const previous = activations[layerIndex];
    const zValues = parameters.weights[layerIndex].map((weights, neuronIndex) =>
      weights.reduce((sum, weight, sourceIndex) => sum + weight * previous[sourceIndex], parameters.biases[layerIndex][neuronIndex])
    );
    const isOutput = layerIndex === parameters.weights.length - 1;
    const outputs = zValues.map((z) => {
      if (isOutput) return task === "classification" ? sigmoid(z) : z;
      return activate(z, selectedActivation);
    });
    preActivations.push(zValues);
    activations.push(outputs);
  }

  return {
    output: activations[activations.length - 1][0],
    activations,
    preActivations,
    layerSizes,
  };
}

export function calculateNetworkMetrics(dataset, parameters, activation = "tanh") {
  validateDataset(dataset);
  const layerSizes = inspectParameters(parameters);
  if (layerSizes[0] !== dataset.inputSize) {
    throw new RangeError("The network input layer does not match the selected dataset.");
  }

  let totalLoss = 0;
  let totalAbsoluteError = 0;
  let correct = 0;
  const outputs = dataset.samples.map((sample) => {
    const prediction = forwardNetwork(sample.inputs, parameters, activation, dataset.task).output;
    const error = prediction - sample.target;
    totalAbsoluteError += Math.abs(error);
    if (dataset.task === "classification") {
      const bounded = clamp(prediction, 1e-7, 1 - 1e-7);
      totalLoss += -(sample.target * Math.log(bounded) + (1 - sample.target) * Math.log(1 - bounded));
      if ((prediction >= 0.5 ? 1 : 0) === sample.target) correct += 1;
    } else {
      totalLoss += error * error;
    }
    return prediction;
  });

  const parameterCount = parameters.weights.reduce(
    (sum, layer) => sum + layer.reduce((layerSum, row) => layerSum + row.length, 0),
    0
  ) + parameters.biases.reduce((sum, layer) => sum + layer.length, 0);

  return {
    loss: totalLoss / dataset.samples.length,
    meanAbsoluteError: totalAbsoluteError / dataset.samples.length,
    accuracy: dataset.task === "classification" ? correct / dataset.samples.length : null,
    outputs,
    parameterCount,
    layerSizes,
  };
}

export function calculateNetworkGradients(dataset, parameters, activation = "tanh") {
  validateDataset(dataset);
  const layerSizes = inspectParameters(parameters);
  if (layerSizes[0] !== dataset.inputSize) {
    throw new RangeError("The network input layer does not match the selected dataset.");
  }
  const selectedActivation = normalizeBackpropActivation(activation);
  const weightGradients = parameters.weights.map((layer) =>
    layer.map((row) => Array(row.length).fill(0))
  );
  const biasGradients = parameters.biases.map((layer) => Array(layer.length).fill(0));

  dataset.samples.forEach((sample) => {
    const forward = forwardNetwork(sample.inputs, parameters, selectedActivation, dataset.task);
    const deltas = Array(parameters.weights.length);
    const outputError = forward.output - sample.target;
    deltas[deltas.length - 1] = [dataset.task === "classification" ? outputError : 2 * outputError];

    for (let layerIndex = parameters.weights.length - 1; layerIndex >= 0; layerIndex -= 1) {
      const currentDeltas = deltas[layerIndex];
      currentDeltas.forEach((delta, neuronIndex) => {
        biasGradients[layerIndex][neuronIndex] += delta;
        parameters.weights[layerIndex][neuronIndex].forEach((_, sourceIndex) => {
          weightGradients[layerIndex][neuronIndex][sourceIndex] += delta * forward.activations[layerIndex][sourceIndex];
        });
      });

      if (layerIndex > 0) {
        const nextWeights = parameters.weights[layerIndex];
        const previousDeltas = parameters.weights[layerIndex - 1].map((_, neuronIndex) => {
          const gradient = currentDeltas.reduce(
            (sum, delta, nextNeuronIndex) => sum + delta * nextWeights[nextNeuronIndex][neuronIndex],
            0
          );
          const z = forward.preActivations[layerIndex - 1][neuronIndex];
          const output = forward.activations[layerIndex][neuronIndex];
          return gradient * activationDerivative(z, selectedActivation, output);
        });
        deltas[layerIndex - 1] = previousDeltas;
      }
    }
  });

  const sampleCount = dataset.samples.length;
  return {
    weights: weightGradients.map((layer) => layer.map((row) => row.map((value) => value / sampleCount))),
    biases: biasGradients.map((layer) => layer.map((value) => value / sampleCount)),
  };
}

export function trainNetworkStep(dataset, parameters, learningRate, activation = "tanh") {
  const rate = Number(learningRate);
  if (!Number.isFinite(rate) || rate < 0.0001 || rate > 1) {
    throw new RangeError("Learning rate must be between 0.0001 and 1.");
  }
  const before = calculateNetworkMetrics(dataset, parameters, activation);
  const gradients = calculateNetworkGradients(dataset, parameters, activation);
  const next = {
    weights: parameters.weights.map((layer, layerIndex) => layer.map((row, neuronIndex) =>
      row.map((weight, sourceIndex) =>
        weight - rate * clamp(gradients.weights[layerIndex][neuronIndex][sourceIndex], -10, 10)
      )
    )),
    biases: parameters.biases.map((layer, layerIndex) => layer.map((bias, neuronIndex) =>
      bias - rate * clamp(gradients.biases[layerIndex][neuronIndex], -10, 10)
    )),
  };
  const after = calculateNetworkMetrics(dataset, next, activation);
  if (!Number.isFinite(after.loss) || !next.weights.flat(2).every(Number.isFinite) ||
      !next.biases.flat().every(Number.isFinite)) {
    throw new RangeError("Training became numerically unstable. Reduce the learning rate.");
  }
  return {
    parameters: next,
    gradients,
    lossBefore: before.loss,
    lossAfter: after.loss,
    accuracyBefore: before.accuracy,
    accuracyAfter: after.accuracy,
  };
}
