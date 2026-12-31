const DEFAULT_ARCHITECTURE = {
  inputCount: 3,
  hiddenSizes: [3, 3],
  outputCount: 2,
};

const DEFAULT_INPUTS = [0.8, 0.4, 0.6, 0.7, 0.3, 0.9];
const round = (value) => Math.round((value + Number.EPSILON) * 10000) / 10000;

function boundedInteger(value, fallback, min, max) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, Math.round(number)));
}

function boundedParameter(value, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return round(Math.min(10, Math.max(-10, number)));
}

export function normalizeArchitecture(architecture = {}) {
  const rawHiddenSizes = Array.isArray(architecture.hiddenSizes)
    ? architecture.hiddenSizes
    : DEFAULT_ARCHITECTURE.hiddenSizes;

  const hiddenSizes = rawHiddenSizes.slice(0, 4).map((count, index) =>
    boundedInteger(count, DEFAULT_ARCHITECTURE.hiddenSizes[index] ?? 3, 1, 6)
  );

  return {
    inputCount: boundedInteger(architecture.inputCount, DEFAULT_ARCHITECTURE.inputCount, 1, 6),
    hiddenSizes: hiddenSizes.length ? hiddenSizes : [...DEFAULT_ARCHITECTURE.hiddenSizes],
    outputCount: boundedInteger(architecture.outputCount, DEFAULT_ARCHITECTURE.outputCount, 1, 4),
  };
}

function getWeight(layerIndex, sourceIndex, targetIndex) {
  const pattern = (sourceIndex * 3 + targetIndex * 5 + layerIndex * 2) % 7;
  return round(0.2 + pattern * 0.1);
}

function getBias(layerIndex, neuronIndex) {
  return round(0.1 + ((layerIndex + neuronIndex) % 4) * 0.05);
}

export function formatNumber(value, digits = 2) {
  if (!Number.isFinite(value)) return "—";
  return Number(value).toFixed(digits);
}

export function createDefaultParameters(inputArchitecture = DEFAULT_ARCHITECTURE) {
  const architecture = normalizeArchitecture(inputArchitecture);
  const layerSizes = [
    architecture.inputCount,
    ...architecture.hiddenSizes,
    architecture.outputCount,
  ];

  const weights = layerSizes.slice(1).map((targetCount, offset) => {
    const layerIndex = offset + 1;
    const sourceCount = layerSizes[offset];
    return Array.from({ length: targetCount }, (_, targetIndex) =>
      Array.from({ length: sourceCount }, (_, sourceIndex) =>
        getWeight(layerIndex, sourceIndex, targetIndex)
      )
    );
  });

  const biases = layerSizes.slice(1).map((targetCount, offset) =>
    Array.from({ length: targetCount }, (_, neuronIndex) =>
      getBias(offset + 1, neuronIndex)
    )
  );

  return {
    inputValues: Array.from(
      { length: architecture.inputCount },
      (_, index) => DEFAULT_INPUTS[index] ?? 0.5
    ),
    weights,
    biases,
  };
}

export function normalizeParameters(inputArchitecture, inputParameters = {}) {
  const architecture = normalizeArchitecture(inputArchitecture);
  const defaults = createDefaultParameters(architecture);
  const layerSizes = [
    architecture.inputCount,
    ...architecture.hiddenSizes,
    architecture.outputCount,
  ];

  const inputValues = Array.from({ length: architecture.inputCount }, (_, index) =>
    boundedParameter(inputParameters.inputValues?.[index], defaults.inputValues[index])
  );

  const weights = layerSizes.slice(1).map((targetCount, offset) =>
    Array.from({ length: targetCount }, (_, targetIndex) =>
      Array.from({ length: layerSizes[offset] }, (_, sourceIndex) =>
        boundedParameter(
          inputParameters.weights?.[offset]?.[targetIndex]?.[sourceIndex],
          defaults.weights[offset][targetIndex][sourceIndex]
        )
      )
    )
  );

  const biases = layerSizes.slice(1).map((targetCount, offset) =>
    Array.from({ length: targetCount }, (_, neuronIndex) =>
      boundedParameter(
        inputParameters.biases?.[offset]?.[neuronIndex],
        defaults.biases[offset][neuronIndex]
      )
    )
  );

  return { inputValues, weights, biases };
}

export function createForwardPass(inputArchitecture = DEFAULT_ARCHITECTURE, inputParameters) {
  const architecture = normalizeArchitecture(inputArchitecture);
  const parameters = normalizeParameters(architecture, inputParameters);
  const inputValues = [...parameters.inputValues];
  const layerDefinitions = [
    { id: "input", label: "Input", kind: "input", count: architecture.inputCount },
    ...architecture.hiddenSizes.map((count, index) => ({
      id: "hidden-" + (index + 1),
      label: "Hidden " + (index + 1),
      kind: "hidden",
      count,
    })),
    { id: "output", label: "Output", kind: "output", count: architecture.outputCount },
  ];

  const layerValues = [inputValues];
  const steps = [];

  for (let layerIndex = 1; layerIndex < layerDefinitions.length; layerIndex += 1) {
    const previousValues = layerValues[layerIndex - 1];
    const nextValues = [];
    const parameterLayerIndex = layerIndex - 1;

    for (let neuronIndex = 0; neuronIndex < layerDefinitions[layerIndex].count; neuronIndex += 1) {
      const bias = parameters.biases[parameterLayerIndex][neuronIndex];
      const weightedInputs = previousValues.map((inputValue, sourceIndex) => {
        const weight = parameters.weights[parameterLayerIndex][neuronIndex][sourceIndex];
        return {
          sourceIndex,
          inputValue,
          weight,
          contribution: round(inputValue * weight),
        };
      });
      const weightedSum = round(weightedInputs.reduce((total, item) => total + item.contribution, 0));
      const z = round(weightedSum + bias);
      const activation = round(Math.max(0, z));

      steps.push({
        index: steps.length,
        layerIndex,
        layerLabel: layerDefinitions[layerIndex].label,
        layerKind: layerDefinitions[layerIndex].kind,
        sourceLayerLabel: layerDefinitions[layerIndex - 1].label,
        neuronIndex,
        neuronLabel: layerDefinitions[layerIndex].label + " neuron " + (neuronIndex + 1),
        weightedInputs,
        weightedSum,
        bias,
        z,
        activation,
        activationName: "ReLU",
      });
      nextValues.push(activation);
    }

    layerValues.push(nextValues);
  }

  return {
    architecture,
    parameters,
    layers: layerDefinitions,
    inputValues,
    steps,
    outputs: layerValues[layerValues.length - 1],
    totalNeurons: layerDefinitions.reduce((total, layer) => total + layer.count, 0),
    connectionCount: layerDefinitions.slice(0, -1).reduce(
      (total, layer, index) => total + layer.count * layerDefinitions[index + 1].count,
      0
    ),
  };
}

export function getVisibleLayerValues(model, completedSteps) {
  const values = model.layers.map((layer) => Array(layer.count).fill(null));
  values[0] = [...model.inputValues];

  model.steps.slice(0, completedSteps).forEach((step) => {
    values[step.layerIndex][step.neuronIndex] = step.activation;
  });

  return values;
}
