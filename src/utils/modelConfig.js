export const MODEL_CONFIG_VERSION = 1;
export const MODEL_TYPES = Object.freeze(["dense", "transformer"]);

function requireInteger(value, label, minimum, maximum) {
  if (!Number.isInteger(value) || value < minimum || value > maximum) {
    throw new RangeError(label + " must be an integer from " + minimum + " to " + maximum + ".");
  }
}

export function validateModelConfig(config) {
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    throw new TypeError("Model configuration must be an object.");
  }
  if (config.formatVersion !== MODEL_CONFIG_VERSION) {
    throw new RangeError("Unsupported model configuration format version.");
  }
  if (!MODEL_TYPES.includes(config.modelType)) {
    throw new RangeError("Unsupported model type.");
  }
  if (!Number.isSafeInteger(config.seed)) throw new RangeError("Seed must be a safe integer.");

  if (config.modelType === "dense") {
    const sizes = config.layerSizes;
    if (!Array.isArray(sizes) || sizes.length < 2 || sizes.length > 8) {
      throw new RangeError("Dense models require 2 to 8 layers.");
    }
    sizes.forEach((size, index) => requireInteger(size, "Layer " + index + " width", 1, 256));
    return { formatVersion: MODEL_CONFIG_VERSION, modelType: "dense", seed: config.seed, layerSizes: [...sizes] };
  }

  const { embeddingSize, blockCount, attentionHeads, feedForwardSize, maxSequenceLength, causal } = config;
  requireInteger(embeddingSize, "Embedding size", 4, 256);
  requireInteger(blockCount, "Block count", 1, 24);
  requireInteger(attentionHeads, "Attention heads", 1, 16);
  requireInteger(feedForwardSize, "Feed-forward size", 4, 1024);
  requireInteger(maxSequenceLength, "Maximum sequence length", 1, 2048);
  if (embeddingSize % attentionHeads !== 0) {
    throw new RangeError("Embedding size must be divisible by the attention-head count.");
  }
  if (typeof causal !== "boolean") throw new TypeError("Causal attention must be a boolean.");
  return {
    formatVersion: MODEL_CONFIG_VERSION,
    modelType: "transformer",
    seed: config.seed,
    embeddingSize,
    blockCount,
    attentionHeads,
    feedForwardSize,
    maxSequenceLength,
    causal,
  };
}

export function createModelConfig(modelType, options = {}) {
  const defaults = modelType === "dense"
    ? { formatVersion: MODEL_CONFIG_VERSION, modelType, seed: 42, layerSizes: [2, 4, 1] }
    : { formatVersion: MODEL_CONFIG_VERSION, modelType, seed: 42, embeddingSize: 32, blockCount: 2,
        attentionHeads: 4, feedForwardSize: 64, maxSequenceLength: 128, causal: true };
  return validateModelConfig({ ...defaults, ...options, modelType, formatVersion: MODEL_CONFIG_VERSION });
}
