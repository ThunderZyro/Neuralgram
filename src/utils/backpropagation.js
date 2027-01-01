export const BACKPROP_ACTIVATIONS = Object.freeze({
  relu: { label: "ReLU", formula: "max(0, z)" },
  sigmoid: { label: "Sigmoid", formula: "1 / (1 + e^(-z))" },
  tanh: { label: "Tanh", formula: "tanh(z)" },
});

export const DEFAULT_BACKPROP_PARAMETERS = Object.freeze({
  inputs: [0.8, -0.4],
  targets: [0.7],
  weights: [
    [[0.5, -0.3], [0.8, 0.2], [-0.4, 0.6]],
    [[0.4, -0.5, 0.3], [-0.2, 0.7, 0.5]],
    [[0.6, -0.4]],
  ],
  biases: [
    [0.1, -0.2, 0.05],
    [0.05, -0.1],
    [0.1],
  ],
});

const round = (value) => Math.round((value + Number.EPSILON) * 1e10) / 1e10;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function normalizeBackpropActivation(activation = "tanh") {
  return Object.prototype.hasOwnProperty.call(BACKPROP_ACTIVATIONS, activation)
    ? activation
    : "tanh";
}

export function activate(value, activation = "tanh") {
  const z = Number(value);
  if (!Number.isFinite(z)) throw new TypeError("Pre-activation values must be finite numbers.");

  switch (normalizeBackpropActivation(activation)) {
    case "relu":
      return Math.max(0, z);
    case "sigmoid":
      if (z >= 0) return 1 / (1 + Math.exp(-z));
      {
        const exponential = Math.exp(z);
        return exponential / (1 + exponential);
      }
    case "tanh":
    default:
      return Math.tanh(z);
  }
}

export function activationDerivative(value, activation = "tanh", activatedValue) {
  const z = Number(value);
  if (!Number.isFinite(z)) throw new TypeError("Pre-activation values must be finite numbers.");

  const selected = normalizeBackpropActivation(activation);
  const output = Number.isFinite(activatedValue) ? activatedValue : activate(z, selected);

  switch (selected) {
    case "relu":
      return z > 0 ? 1 : 0;
    case "sigmoid":
      return output * (1 - output);
    case "tanh":
    default:
      return 1 - output * output;
  }
}

export function createDefaultBackpropParameters() {
  return {
    inputs: [...DEFAULT_BACKPROP_PARAMETERS.inputs],
    targets: [...DEFAULT_BACKPROP_PARAMETERS.targets],
    weights: DEFAULT_BACKPROP_PARAMETERS.weights.map((layer) =>
      layer.map((neuron) => [...neuron])
    ),
    biases: DEFAULT_BACKPROP_PARAMETERS.biases.map((layer) => [...layer]),
  };
}

function finiteBounded(value, fallback, minimum = -5, maximum = 5) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return round(clamp(number, minimum, maximum));
}

export function normalizeBackpropParameters(parameters = {}) {
  const defaults = createDefaultBackpropParameters();
  const inputs = defaults.inputs.map((fallback, index) =>
    finiteBounded(parameters.inputs?.[index], fallback, -3, 3)
  );
  const targets = defaults.targets.map((fallback, index) =>
    finiteBounded(parameters.targets?.[index], fallback, -5, 5)
  );
  const weights = defaults.weights.map((layer, layerIndex) =>
    layer.map((neuron, neuronIndex) =>
      neuron.map((fallback, sourceIndex) =>
        finiteBounded(
          parameters.weights?.[layerIndex]?.[neuronIndex]?.[sourceIndex],
          fallback
        )
      )
    )
  );
  const biases = defaults.biases.map((layer, layerIndex) =>
    layer.map((fallback, neuronIndex) =>
      finiteBounded(parameters.biases?.[layerIndex]?.[neuronIndex], fallback)
    )
  );

  return { inputs, targets, weights, biases };
}

/**
 * Runs one forward pass and its exact reverse-mode derivatives for one sample.
 * Loss is the mean squared error across output neurons.
 */
export function calculateBackpropagation(inputParameters, activation = "tanh") {
  const parameters = normalizeBackpropParameters(inputParameters);
  const selectedActivation = normalizeBackpropActivation(activation);
  const activations = [[...parameters.inputs]];
  const layers = [];

  for (let layerIndex = 0; layerIndex < parameters.weights.length; layerIndex += 1) {
    const previousActivations = activations[layerIndex];
    const neuronResults = parameters.weights[layerIndex].map((incomingWeights, neuronIndex) => {
      const weightedInputs = incomingWeights.map((weight, sourceIndex) => ({
        sourceIndex,
        inputValue: previousActivations[sourceIndex],
        weight,
        contribution: previousActivations[sourceIndex] * weight,
      }));
      const z = weightedInputs.reduce((sum, item) => sum + item.contribution, parameters.biases[layerIndex][neuronIndex]);
      const output = activate(z, selectedActivation);

      return {
        neuronIndex,
        weightedInputs,
        weightedSum: weightedInputs.reduce((sum, item) => sum + item.contribution, 0),
        bias: parameters.biases[layerIndex][neuronIndex],
        z,
        activation: output,
        derivative: activationDerivative(z, selectedActivation, output),
      };
    });

    const layerActivations = neuronResults.map((neuron) => neuron.activation);
    activations.push(layerActivations);
    layers.push({
      index: layerIndex,
      label: layerIndex === parameters.weights.length - 1
        ? "Output"
        : "Hidden " + (layerIndex + 1),
      kind: layerIndex === parameters.weights.length - 1 ? "output" : "hidden",
      neurons: neuronResults,
    });
  }

  const output = [...activations[activations.length - 1]];
  const outputErrors = output.map((value, index) => value - parameters.targets[index]);
  const loss = outputErrors.reduce((sum, error) => sum + error * error, 0) / outputErrors.length;

  const deltas = Array(layers.length);
  const inputGradients = Array(parameters.inputs.length).fill(0);

  for (let layerIndex = layers.length - 1; layerIndex >= 0; layerIndex -= 1) {
    const layer = layers[layerIndex];
    const nextLayerWeights = parameters.weights[layerIndex + 1];
    const nextDeltas = deltas[layerIndex + 1];

    layer.neurons.forEach((neuron, neuronIndex) => {
      let gradientActivation;
      if (layerIndex === layers.length - 1) {
        gradientActivation = (2 * outputErrors[neuronIndex]) / output.length;
      } else {
        gradientActivation = nextDeltas.reduce(
          (sum, nextDelta, nextNeuronIndex) =>
            sum + nextDelta * nextLayerWeights[nextNeuronIndex][neuronIndex],
          0
        );
      }

      neuron.gradientActivation = gradientActivation;
      neuron.delta = gradientActivation * neuron.derivative;
      neuron.biasGradient = neuron.delta;
    });

    deltas[layerIndex] = layer.neurons.map((neuron) => neuron.delta);
    const previousActivations = activations[layerIndex];

    layer.neurons.forEach((neuron) => {
      neuron.weightGradients = previousActivations.map(
        (previousActivation) => neuron.delta * previousActivation
      );
    });
  }

  inputGradients.forEach((_, inputIndex) => {
    inputGradients[inputIndex] = deltas[0].reduce(
      (sum, delta, neuronIndex) => sum + delta * parameters.weights[0][neuronIndex][inputIndex],
      0
    );
  });

  return {
    activation: selectedActivation,
    parameters,
    activations,
    layers,
    output,
    outputErrors,
    loss,
    deltas,
    inputGradients,
  };
}

export function applyBackpropagationStep(parameters, analysis, learningRate) {
  const rate = Number(learningRate);
  if (!Number.isFinite(rate) || rate <= 0 || rate > 1) {
    throw new RangeError("Learning rate must be greater than 0 and no more than 1.");
  }

  const next = normalizeBackpropParameters(parameters);
  analysis.layers.forEach((layer, layerIndex) => {
    layer.neurons.forEach((neuron, neuronIndex) => {
      next.biases[layerIndex][neuronIndex] -= rate * neuron.biasGradient;
      neuron.weightGradients.forEach((gradient, sourceIndex) => {
        next.weights[layerIndex][neuronIndex][sourceIndex] -= rate * gradient;
      });
    });
  });

  return normalizeBackpropParameters(next);
}
