export const MODEL_CONFIG_VERSION = 1;

const DENSE_ARCHITECTURE_SCHEMA = Object.freeze({
  type: "object",
  additionalProperties: false,
  required: ["layerSizes", "activation", "task"],
  properties: {
    layerSizes: {
      type: "array",
      minItems: 2,
      maxItems: 5,
      items: { type: "integer", minimum: 1, maximum: 16 },
    },
    activation: { type: "string", enum: ["relu", "sigmoid", "tanh"] },
    task: { type: "string", enum: ["classification", "regression"] },
  },
});

const TRANSFORMER_ARCHITECTURE_SCHEMA = Object.freeze({
  type: "object",
  additionalProperties: false,
  required: [
    "embeddingSize",
    "numBlocks",
    "numHeads",
    "feedForwardSize",
    "maxSequenceLength",
    "attentionMode",
  ],
  properties: {
    embeddingSize: { type: "integer", minimum: 4, maximum: 128 },
    numBlocks: { type: "integer", minimum: 1, maximum: 12 },
    numHeads: { type: "integer", minimum: 1, maximum: 16 },
    feedForwardSize: { type: "integer", minimum: 4, maximum: 512 },
    maxSequenceLength: { type: "integer", minimum: 1, maximum: 512 },
    attentionMode: { type: "string", enum: ["causal", "bidirectional"] },
  },
});

export const MODEL_CONFIG_SCHEMA = Object.freeze({
  $schema: "https://json-schema.org/draft/2020-12/schema",
  title: "Neuralgram Model Configuration",
  type: "object",
  additionalProperties: false,
  required: ["schemaVersion", "modelType", "seed", "architecture"],
  properties: {
    schemaVersion: { const: MODEL_CONFIG_VERSION },
    modelType: { type: "string", enum: ["dense", "transformer"] },
    seed: { type: "integer", minimum: 0, maximum: 4294967295 },
    architecture: {
      oneOf: [DENSE_ARCHITECTURE_SCHEMA, TRANSFORMER_ARCHITECTURE_SCHEMA],
    },
  },
  allOf: [
    {
      if: { properties: { modelType: { const: "dense" } }, required: ["modelType"] },
      then: { properties: { architecture: DENSE_ARCHITECTURE_SCHEMA } },
    },
    {
      if: { properties: { modelType: { const: "transformer" } }, required: ["modelType"] },
      then: { properties: { architecture: TRANSFORMER_ARCHITECTURE_SCHEMA } },
    },
  ],
});

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function checkExactKeys(value, expectedKeys, label, errors) {
  const missing = expectedKeys.filter((key) => !Object.prototype.hasOwnProperty.call(value, key));
  const extra = Object.keys(value).filter((key) => !expectedKeys.includes(key));

  if (missing.length) {
    errors.push(label + " is missing: " + missing.join(", ") + ".");
  }
  if (extra.length) {
    errors.push(label + " contains unsupported keys: " + extra.join(", ") + ".");
  }
}

function isIntegerInRange(value, minimum, maximum) {
  return Number.isInteger(value) && value >= minimum && value <= maximum;
}

export function createDefaultModelConfig(modelType = "dense") {
  if (modelType === "dense") {
    return {
      schemaVersion: MODEL_CONFIG_VERSION,
      modelType: "dense",
      seed: 42,
      architecture: {
        layerSizes: [2, 4, 1],
        activation: "tanh",
        task: "classification",
      },
    };
  }

  if (modelType === "transformer") {
    return {
      schemaVersion: MODEL_CONFIG_VERSION,
      modelType: "transformer",
      seed: 42,
      architecture: {
        embeddingSize: 16,
        numBlocks: 2,
        numHeads: 2,
        feedForwardSize: 32,
        maxSequenceLength: 32,
        attentionMode: "causal",
      },
    };
  }

  throw new RangeError("Choose a supported model type: dense or transformer.");
}

export function validateModelConfig(input) {
  const errors = [];

  if (!isRecord(input)) {
    return { valid: false, errors: ["The model configuration must be an object."] };
  }

  checkExactKeys(
    input,
    ["schemaVersion", "modelType", "seed", "architecture"],
    "The model configuration",
    errors
  );

  if (input.schemaVersion !== MODEL_CONFIG_VERSION) {
    errors.push("schemaVersion must be " + MODEL_CONFIG_VERSION + ".");
  }
  if (!["dense", "transformer"].includes(input.modelType)) {
    errors.push("modelType must be dense or transformer.");
  }
  if (!isIntegerInRange(input.seed, 0, 4294967295)) {
    errors.push("seed must be an unsigned 32-bit integer.");
  }
  if (!isRecord(input.architecture)) {
    errors.push("architecture must be an object.");
    return { valid: false, errors };
  }

  if (input.modelType === "dense") {
    checkExactKeys(
      input.architecture,
      ["layerSizes", "activation", "task"],
      "The dense architecture",
      errors
    );

    const sizes = input.architecture.layerSizes;
    if (!Array.isArray(sizes) || sizes.length < 2 || sizes.length > 5) {
      errors.push("A dense model must have 2 to 5 layer sizes.");
    } else {
      if (!sizes.every((size, index) => Object.prototype.hasOwnProperty.call(sizes, index) && isIntegerInRange(size, 1, 16))) {
        errors.push("Dense layer sizes must be integers from 1 to 16.");
      }
      if (!isIntegerInRange(sizes[0], 1, 8)) {
        errors.push("The dense input layer must contain 1 to 8 values.");
      }
      if (sizes[sizes.length - 1] !== 1) {
        errors.push("The current dense trainer requires exactly one output.");
      }
    }

    if (!["relu", "sigmoid", "tanh"].includes(input.architecture.activation)) {
      errors.push("The dense activation must be relu, sigmoid, or tanh.");
    }
    if (!["classification", "regression"].includes(input.architecture.task)) {
      errors.push("The dense task must be classification or regression.");
    }
  } else if (input.modelType === "transformer") {
    const architecture = input.architecture;
    checkExactKeys(
      architecture,
      [
        "embeddingSize",
        "numBlocks",
        "numHeads",
        "feedForwardSize",
        "maxSequenceLength",
        "attentionMode",
      ],
      "The transformer architecture",
      errors
    );

    if (!isIntegerInRange(architecture.embeddingSize, 4, 128)) {
      errors.push("embeddingSize must be an integer from 4 to 128.");
    }
    if (!isIntegerInRange(architecture.numBlocks, 1, 12)) {
      errors.push("numBlocks must be an integer from 1 to 12.");
    }
    if (!isIntegerInRange(architecture.numHeads, 1, 16)) {
      errors.push("numHeads must be an integer from 1 to 16.");
    }
    if (
      isIntegerInRange(architecture.embeddingSize, 4, 128) &&
      isIntegerInRange(architecture.numHeads, 1, 16) &&
      architecture.embeddingSize % architecture.numHeads !== 0
    ) {
      errors.push("embeddingSize must be divisible by numHeads.");
    }
    if (!isIntegerInRange(architecture.feedForwardSize, 4, 512)) {
      errors.push("feedForwardSize must be an integer from 4 to 512.");
    }
    if (!isIntegerInRange(architecture.maxSequenceLength, 1, 512)) {
      errors.push("maxSequenceLength must be an integer from 1 to 512.");
    }
    if (!["causal", "bidirectional"].includes(architecture.attentionMode)) {
      errors.push("attentionMode must be causal or bidirectional.");
    }
  }

  if (errors.length) return { valid: false, errors };

  return {
    valid: true,
    errors: [],
    config: {
      schemaVersion: input.schemaVersion,
      modelType: input.modelType,
      seed: input.seed,
      architecture: { ...input.architecture },
    },
  };
}

export function serializeModelConfig(config) {
  const result = validateModelConfig(config);
  if (!result.valid) {
    throw new TypeError("Cannot serialize an invalid model configuration: " + result.errors.join(" "));
  }
  return JSON.stringify(result.config, null, 2);
}

export function parseModelConfig(source) {
  if (typeof source !== "string") {
    throw new TypeError("A model configuration file must be a JSON string.");
  }

  let parsed;
  try {
    parsed = JSON.parse(source);
  } catch (error) {
    throw new SyntaxError("The model configuration is not valid JSON: " + error.message);
  }

  const result = validateModelConfig(parsed);
  if (!result.valid) {
    throw new TypeError("Invalid model configuration: " + result.errors.join(" "));
  }
  return result.config;
}
