import { validateModelConfig } from "./modelConfig.js";

const PARAMETER_BYTES = 8;

function requireValidConfig(config) {
  const result = validateModelConfig(config);
  if (!result.valid) {
    throw new TypeError("Invalid model configuration: " + result.errors.join(" "));
  }
  return result.config;
}

export function countDenseParameters(layerSizes) {
  if (!Array.isArray(layerSizes) || layerSizes.length < 2 || layerSizes.length > 5 ||
      !layerSizes.every((size) => Number.isInteger(size) && size > 0 && size <= 16)) {
    throw new RangeError("Dense layer sizes must contain 2 to 5 layers with 1 to 16 units each.");
  }
  return layerSizes.slice(1).reduce((total, size, index) =>
    total + layerSizes[index] * size + size, 0
  );
}

export function countTransformerParameters(architecture) {
  const { embeddingSize, numBlocks, numHeads, feedForwardSize } = architecture ?? {};
  if (!Number.isInteger(embeddingSize) || embeddingSize < 4 || embeddingSize > 128 ||
      !Number.isInteger(numBlocks) || numBlocks < 1 || numBlocks > 12 ||
      !Number.isInteger(numHeads) || numHeads < 1 || numHeads > 16 ||
      embeddingSize % numHeads !== 0 ||
      !Number.isInteger(feedForwardSize) || feedForwardSize < 4 || feedForwardSize > 512) {
    throw new RangeError("The transformer architecture is invalid.");
  }

  // Four D→D projections, two D↔F feed-forward projections, their biases,
  // and two LayerNorm gamma/beta pairs per block. Token embeddings are fixed
  // lookup vectors in this educational engine and are not trainable parameters.
  const d = embeddingSize;
  const f = feedForwardSize;
  const parametersPerBlock = 4 * d * d + 2 * d * f + f + 9 * d;
  return parametersPerBlock * numBlocks;
}

export function estimateParameterMemory(parameterCount) {
  if (!Number.isSafeInteger(parameterCount) || parameterCount < 0) {
    throw new RangeError("Parameter count must be a non-negative safe integer.");
  }
  const bytes = parameterCount * PARAMETER_BYTES;
  return {
    bytes,
    kilobytes: bytes / 1024,
    megabytes: bytes / (1024 * 1024),
    label: bytes >= 1024 * 1024
      ? (bytes / (1024 * 1024)).toFixed(2) + " MB"
      : bytes >= 1024
        ? (bytes / 1024).toFixed(1) + " KB"
        : bytes + " B",
  };
}

export function getModelStudioSummary(input) {
  const config = requireValidConfig(input);
  if (config.modelType === "dense") {
    const layerSizes = config.architecture.layerSizes;
    const connections = layerSizes.slice(1).reduce(
      (total, size, index) => total + layerSizes[index] * size,
      0
    );
    const parameterCount = countDenseParameters(layerSizes);
    return {
      modelType: "dense",
      layerSizes: [...layerSizes],
      layerCount: layerSizes.length,
      neuronCount: layerSizes.reduce((sum, size) => sum + size, 0),
      connectionCount: connections,
      parameterCount,
      parameterMemory: estimateParameterMemory(parameterCount),
      activation: config.architecture.activation,
      task: config.architecture.task,
    };
  }

  const architecture = config.architecture;
  const parameterCount = countTransformerParameters(architecture);
  const parameterMemory = estimateParameterMemory(parameterCount);
  return {
    modelType: "transformer",
    embeddingSize: architecture.embeddingSize,
    numBlocks: architecture.numBlocks,
    numHeads: architecture.numHeads,
    headSize: architecture.embeddingSize / architecture.numHeads,
    feedForwardSize: architecture.feedForwardSize,
    maxSequenceLength: architecture.maxSequenceLength,
    attentionMode: architecture.attentionMode,
    parameterCount,
    parameterMemory,
  };
}

export function createModelGraph(config) {
  const summary = getModelStudioSummary(config);
  if (summary.modelType === "dense") {
    return [
      { id: "input", label: "Input", detail: summary.layerSizes[0] + " features", size: summary.layerSizes[0] },
      ...summary.layerSizes.slice(1, -1).map((size, index) => ({
        id: "hidden-" + index,
        label: "Hidden " + (index + 1),
        detail: size + " neurons",
        size,
      })),
      { id: "output", label: "Output", detail: summary.layerSizes.at(-1) + " value", size: summary.layerSizes.at(-1) },
    ];
  }

  return [
    {
      id: "embedding",
      label: "Token input",
      detail: summary.maxSequenceLength + " × " + summary.embeddingSize,
      size: summary.embeddingSize,
    },
    ...Array.from({ length: summary.numBlocks }, (_, index) => ({
      id: "block-" + index,
      label: "Decoder block " + (index + 1),
      detail: summary.numHeads + " heads · FF " + summary.feedForwardSize,
      size: summary.embeddingSize,
    })),
    {
      id: "output",
      label: "Sequence output",
      detail: summary.maxSequenceLength + " × " + summary.embeddingSize,
      size: summary.embeddingSize,
    },
  ];
}

export function countParameterValues(value) {
  if (typeof value === "number") return Number.isFinite(value) ? 1 : 0;
  if (Array.isArray(value)) {
    return value.reduce((total, item) => total + countParameterValues(item), 0);
  }
  if (value && typeof value === "object") {
    return Object.values(value).reduce((total, item) => total + countParameterValues(item), 0);
  }
  return 0;
}

export function summarizeTransformerParameters(parameters) {
  if (!parameters || !Array.isArray(parameters.blocks)) {
    throw new TypeError("Transformer parameter state is missing its blocks.");
  }
  return parameters.blocks.map((block, index) => ({
    index,
    layers: [
      { name: "Query", shape: [block.query.weights.length, block.query.weights[0]?.length ?? 0], count: countParameterValues(block.query) },
      { name: "Key", shape: [block.key.weights.length, block.key.weights[0]?.length ?? 0], count: countParameterValues(block.key) },
      { name: "Value", shape: [block.value.weights.length, block.value.weights[0]?.length ?? 0], count: countParameterValues(block.value) },
      { name: "Output projection", shape: [block.output.weights.length, block.output.weights[0]?.length ?? 0], count: countParameterValues(block.output) },
      { name: "Feed-forward 1", shape: [block.feedForward1.weights.length, block.feedForward1.weights[0]?.length ?? 0], count: countParameterValues(block.feedForward1) },
      { name: "Feed-forward 2", shape: [block.feedForward2.weights.length, block.feedForward2.weights[0]?.length ?? 0], count: countParameterValues(block.feedForward2) },
      { name: "LayerNorm 1", shape: [block.norm1.gamma.length], count: countParameterValues(block.norm1) },
      { name: "LayerNorm 2", shape: [block.norm2.gamma.length], count: countParameterValues(block.norm2) },
    ],
  }));
}

export { PARAMETER_BYTES };
