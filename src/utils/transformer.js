import { createSeededRandom } from "./seededRandom.js";

export const EMBEDDING_SIZE = 4;
export const FEED_FORWARD_SIZE = 6;
export const MAX_TOKENS = 6;
export const LAYER_NORM_EPSILON = 1e-5;

export const DEFAULT_TRANSFORMER_CONFIG = Object.freeze({
  embeddingSize: EMBEDDING_SIZE,
  numBlocks: 1,
  numHeads: 2,
  feedForwardSize: FEED_FORWARD_SIZE,
  maxSequenceLength: MAX_TOKENS,
  attentionMode: "bidirectional",
  seed: 42,
});

const VOCABULARY = Object.freeze({
  the: { id: 1, vector: [0.12, 0.08, 0.31, 0.22] },
  cat: { id: 2, vector: [0.72, 0.18, 0.43, 0.11] },
  sat: { id: 3, vector: [0.14, 0.76, 0.24, 0.32] },
  on: { id: 4, vector: [0.21, 0.42, 0.61, 0.13] },
  mat: { id: 5, vector: [0.63, 0.34, 0.12, 0.81] },
  a: { id: 6, vector: [0.32, 0.14, 0.23, 0.27] },
  dog: { id: 7, vector: [0.82, 0.29, 0.12, 0.51] },
  ran: { id: 8, vector: [0.19, 0.73, 0.41, 0.16] },
  near: { id: 9, vector: [0.34, 0.24, 0.71, 0.43] },
  it: { id: 10, vector: [0.41, 0.22, 0.33, 0.15] },
  hello: { id: 11, vector: [0.51, 0.52, 0.13, 0.24] },
  world: { id: 12, vector: [0.62, 0.13, 0.54, 0.31] },
});

const UNKNOWN_TOKEN = Object.freeze({ id: 0, vector: [0.25, 0.25, 0.25, 0.25] });

function isFiniteVector(vector) {
  return Array.isArray(vector) && vector.length > 0 && vector.every(Number.isFinite);
}

function assertVector(vector, name = "Vector") {
  if (!isFiniteVector(vector)) {
    throw new TypeError(name + " must be a non-empty array of finite numbers.");
  }
}

function assertMatrix(matrix, rows, columns, name) {
  if (
    !Array.isArray(matrix) ||
    matrix.length !== rows ||
    !matrix.every((row) => Array.isArray(row) && row.length === columns && row.every(Number.isFinite))
  ) {
    throw new RangeError(name + " must have shape [" + rows + ", " + columns + "].");
  }
}

function assertFiniteResult(values, name) {
  if (!values.every(Number.isFinite)) {
    throw new RangeError(name + " produced a non-finite value.");
  }
  return values;
}

function inRangeInteger(value, minimum, maximum) {
  return Number.isInteger(value) && value >= minimum && value <= maximum;
}

export function normalizeTransformerConfig(input = {}) {
  const source = input?.architecture && typeof input.architecture === "object"
    ? { ...input.architecture, seed: input.seed ?? input.architecture.seed }
    : input;
  const config = { ...DEFAULT_TRANSFORMER_CONFIG, ...source };

  if (!inRangeInteger(config.embeddingSize, 4, 128)) {
    throw new RangeError("Embedding size must be an integer from 4 to 128.");
  }
  if (!inRangeInteger(config.numBlocks, 1, 12)) {
    throw new RangeError("Transformer blocks must be an integer from 1 to 12.");
  }
  if (!inRangeInteger(config.numHeads, 1, 16)) {
    throw new RangeError("Attention heads must be an integer from 1 to 16.");
  }
  if (config.embeddingSize % config.numHeads !== 0) {
    throw new RangeError("Embedding size must be divisible by the attention head count.");
  }
  if (!inRangeInteger(config.feedForwardSize, 4, 512)) {
    throw new RangeError("Feed-forward width must be an integer from 4 to 512.");
  }
  if (!inRangeInteger(config.maxSequenceLength, 1, 512)) {
    throw new RangeError("Maximum sequence length must be an integer from 1 to 512.");
  }
  if (!["causal", "bidirectional"].includes(config.attentionMode)) {
    throw new RangeError("Attention mode must be causal or bidirectional.");
  }
  if (!inRangeInteger(config.seed, 0, 4294967295)) {
    throw new RangeError("Seed must be an unsigned 32-bit integer.");
  }

  return {
    embeddingSize: config.embeddingSize,
    numBlocks: config.numBlocks,
    numHeads: config.numHeads,
    feedForwardSize: config.feedForwardSize,
    maxSequenceLength: config.maxSequenceLength,
    attentionMode: config.attentionMode,
    seed: config.seed,
  };
}

export function tokenizeText(input, maxTokens = MAX_TOKENS) {
  if (typeof input !== "string") {
    throw new TypeError("Input text must be a string.");
  }
  if (!inRangeInteger(maxTokens, 1, 512)) {
    throw new RangeError("Maximum token count must be an integer from 1 to 512.");
  }
  const allTokens = input.trim() ? input.trim().split(/\s+/u) : [];
  return {
    tokens: allTokens.slice(0, maxTokens),
    omittedCount: Math.max(0, allTokens.length - maxTokens),
  };
}

export function getTokenEmbedding(token, dimensions = EMBEDDING_SIZE) {
  if (typeof token !== "string" || !token.trim()) {
    throw new TypeError("Token must be a non-empty string.");
  }
  if (!inRangeInteger(dimensions, 4, 128)) {
    throw new RangeError("Embedding dimensions must be an integer from 4 to 128.");
  }

  const match = VOCABULARY[token.toLocaleLowerCase()];
  const entry = match || UNKNOWN_TOKEN;
  const vector = Array.from({ length: dimensions }, (_, index) => {
    if (index < EMBEDDING_SIZE) return entry.vector[index];
    return entry.vector[index % EMBEDDING_SIZE] * Math.cos((index + 1) * (entry.id + 1) * 0.17);
  });

  return { id: entry.id, vector, known: Boolean(match) };
}

export function positionalEncoding(position, dimensions = EMBEDDING_SIZE) {
  if (!Number.isInteger(position) || position < 0) {
    throw new RangeError("Position must be a non-negative integer.");
  }
  if (!inRangeInteger(dimensions, 1, 128)) {
    throw new RangeError("Dimensions must be an integer from 1 to 128.");
  }

  return Array.from({ length: dimensions }, (_, index) => {
    const exponent = (2 * Math.floor(index / 2)) / dimensions;
    const angle = position / (10000 ** exponent);
    return index % 2 === 0 ? Math.sin(angle) : Math.cos(angle);
  });
}

export function addVectors(left, right) {
  assertVector(left, "Left vector");
  assertVector(right, "Right vector");
  if (left.length !== right.length) {
    throw new RangeError("Vectors must have the same dimensions.");
  }
  return assertFiniteResult(left.map((value, index) => value + right[index]), "Vector addition");
}

export function dotProduct(left, right) {
  assertVector(left, "Left vector");
  assertVector(right, "Right vector");
  if (left.length !== right.length) {
    throw new RangeError("Vectors must have the same dimensions.");
  }
  const result = left.reduce((sum, value, index) => sum + value * right[index], 0);
  if (!Number.isFinite(result)) throw new RangeError("Dot product produced a non-finite value.");
  return result;
}

export function projectVector(vector, matrix, bias) {
  assertVector(vector);
  if (
    !Array.isArray(matrix) ||
    matrix.length !== vector.length ||
    !matrix.every((row) => isFiniteVector(row)) ||
    !isFiniteVector(bias)
  ) {
    throw new TypeError("Projection matrix or bias is invalid.");
  }
  const outputSize = bias.length;
  assertMatrix(matrix, vector.length, outputSize, "Projection matrix");
  return assertFiniteResult(
    Array.from({ length: outputSize }, (_, column) =>
      vector.reduce((sum, value, row) => sum + value * matrix[row][column], bias[column])
    ),
    "Linear projection"
  );
}

export function softmax(values) {
  assertVector(values);
  const maximum = Math.max(...values);
  const exponentials = values.map((value) => Math.exp(value - maximum));
  const total = exponentials.reduce((sum, value) => sum + value, 0);
  if (!Number.isFinite(total) || total <= 0) {
    throw new RangeError("Softmax normalization failed.");
  }
  return exponentials.map((value) => value / total);
}

export function layerNormalize(
  vector,
  epsilon = LAYER_NORM_EPSILON,
  gamma = Array.isArray(vector) ? Array(vector.length).fill(1) : [],
  beta = Array.isArray(vector) ? Array(vector.length).fill(0) : []
) {
  assertVector(vector);
  if (!Number.isFinite(epsilon) || epsilon <= 0) {
    throw new RangeError("Epsilon must be a positive finite number.");
  }
  if (!isFiniteVector(gamma) || !isFiniteVector(beta) ||
      gamma.length !== vector.length || beta.length !== vector.length) {
    throw new RangeError("LayerNorm scale and shift must match the feature dimensions.");
  }

  const mean = vector.reduce((sum, value) => sum + value, 0) / vector.length;
  const variance = vector.reduce((sum, value) => sum + ((value - mean) ** 2), 0) / vector.length;
  const denominator = Math.sqrt(variance + epsilon);
  return assertFiniteResult(
    vector.map((value, index) => ((value - mean) / denominator) * gamma[index] + beta[index]),
    "Layer normalization"
  );
}

export function createAttentionMask(sequenceLength, attentionMode = "bidirectional") {
  if (!inRangeInteger(sequenceLength, 1, 512)) {
    throw new RangeError("Sequence length must be an integer from 1 to 512.");
  }
  if (!["causal", "bidirectional"].includes(attentionMode)) {
    throw new RangeError("Attention mode must be causal or bidirectional.");
  }

  return Array.from({ length: sequenceLength }, (_, queryIndex) =>
    Array.from({ length: sequenceLength }, (_, keyIndex) =>
      attentionMode === "bidirectional" || keyIndex <= queryIndex
    )
  );
}

function createLinearParameters(inputSize, outputSize, random) {
  const limit = Math.sqrt(6 / (inputSize + outputSize));
  const weights = Array.from({ length: inputSize }, () =>
    Array.from({ length: outputSize }, () => (random() * 2 - 1) * limit)
  );
  return { weights, bias: Array(outputSize).fill(0) };
}

export function createTransformerParameters(inputConfig = {}, seedOverride) {
  const config = normalizeTransformerConfig({
    ...inputConfig,
    seed: seedOverride ?? inputConfig.seed ?? DEFAULT_TRANSFORMER_CONFIG.seed,
  });
  const random = createSeededRandom(config.seed);
  const blocks = Array.from({ length: config.numBlocks }, () => ({
    query: createLinearParameters(config.embeddingSize, config.embeddingSize, random),
    key: createLinearParameters(config.embeddingSize, config.embeddingSize, random),
    value: createLinearParameters(config.embeddingSize, config.embeddingSize, random),
    output: createLinearParameters(config.embeddingSize, config.embeddingSize, random),
    feedForward1: createLinearParameters(config.embeddingSize, config.feedForwardSize, random),
    feedForward2: createLinearParameters(config.feedForwardSize, config.embeddingSize, random),
    norm1: {
      gamma: Array(config.embeddingSize).fill(1),
      beta: Array(config.embeddingSize).fill(0),
    },
    norm2: {
      gamma: Array(config.embeddingSize).fill(1),
      beta: Array(config.embeddingSize).fill(0),
    },
  }));

  return { config, blocks };
}

export function splitHeads(vector, numHeads) {
  assertVector(vector);
  if (!inRangeInteger(numHeads, 1, 16) || vector.length % numHeads !== 0) {
    throw new RangeError("The vector dimensions must divide evenly across attention heads.");
  }
  const headSize = vector.length / numHeads;
  return Array.from({ length: numHeads }, (_, headIndex) =>
    vector.slice(headIndex * headSize, (headIndex + 1) * headSize)
  );
}

function flattenHeads(heads) {
  return heads.flat();
}

function validateInputVectors(inputVectors, embeddingSize) {
  if (!Array.isArray(inputVectors) || inputVectors.length < 1 || inputVectors.length > 512) {
    throw new TypeError("Attention needs between 1 and 512 token vectors.");
  }
  inputVectors.forEach((vector, index) => {
    assertVector(vector, "Input vector " + index);
    if (vector.length !== embeddingSize) {
      throw new RangeError("Every input vector must match the configured embedding size.");
    }
  });
}

function layerNormSequence(vectors, parameters) {
  return vectors.map((vector) =>
    layerNormalize(vector, LAYER_NORM_EPSILON, parameters.gamma, parameters.beta)
  );
}

export function calculateSelfAttention(inputVectors, focusIndex = 0, options = {}) {
  if (!Array.isArray(inputVectors) || inputVectors.length === 0) {
    throw new TypeError("Self-attention needs at least one input vector.");
  }
  const embeddingSize = inputVectors[0]?.length;
  const config = normalizeTransformerConfig({
    embeddingSize,
    numHeads: options.numHeads ?? 1,
    numBlocks: 1,
    feedForwardSize: Math.max(4, options.feedForwardSize ?? 4),
    maxSequenceLength: Math.max(1, inputVectors.length),
    attentionMode: options.attentionMode ?? "bidirectional",
    seed: options.seed ?? 42,
  });
  validateInputVectors(inputVectors, config.embeddingSize);
  if (!Number.isInteger(focusIndex) || focusIndex < 0 || focusIndex >= inputVectors.length) {
    throw new RangeError("Focus index is outside the token sequence.");
  }

  const parameters = options.parameters ?? createTransformerParameters(config).blocks[0];
  const mask = createAttentionMask(inputVectors.length, config.attentionMode);
  const queries = inputVectors.map((vector) => projectVector(vector, parameters.query.weights, parameters.query.bias));
  const keys = inputVectors.map((vector) => projectVector(vector, parameters.key.weights, parameters.key.bias));
  const values = inputVectors.map((vector) => projectVector(vector, parameters.value.weights, parameters.value.bias));
  const splitQueries = queries.map((vector) => splitHeads(vector, config.numHeads));
  const splitKeys = keys.map((vector) => splitHeads(vector, config.numHeads));
  const splitValues = values.map((vector) => splitHeads(vector, config.numHeads));
  const headSize = config.embeddingSize / config.numHeads;

  const headResults = Array.from({ length: config.numHeads }, (_, headIndex) => {
    const scores = [];
    const weights = [];
    const outputs = [];

    for (let queryIndex = 0; queryIndex < inputVectors.length; queryIndex += 1) {
      const rowScores = splitKeys.map((_, keyIndex) =>
        mask[queryIndex][keyIndex]
          ? dotProduct(splitQueries[queryIndex][headIndex], splitKeys[keyIndex][headIndex]) / Math.sqrt(headSize)
          : Number.NEGATIVE_INFINITY
      );
      const allowedIndices = rowScores
        .map((score, index) => Number.isFinite(score) ? index : -1)
        .filter((index) => index >= 0);
      const normalizedAllowed = softmax(allowedIndices.map((index) => rowScores[index]));
      const rowWeights = Array(inputVectors.length).fill(0);
      allowedIndices.forEach((index, weightIndex) => {
        rowWeights[index] = normalizedAllowed[weightIndex];
      });

      scores.push(rowScores.map((score) => Number.isFinite(score) ? score : null));
      weights.push(rowWeights);
      outputs.push(Array.from({ length: headSize }, (_, dimension) =>
        splitValues.reduce((sum, tokenHeads, keyIndex) =>
          sum + tokenHeads[headIndex][dimension] * rowWeights[keyIndex], 0
        )
      ));
    }

    return { scores, weights, outputs };
  });

  const concatenated = inputVectors.map((_, tokenIndex) =>
    flattenHeads(headResults.map((head) => head.outputs[tokenIndex]))
  );
  const projectedOutputs = concatenated.map((vector) =>
    projectVector(vector, parameters.output.weights, parameters.output.bias)
  );
  const selectedHeadIndex = inRangeInteger(options.selectedHead, 0, config.numHeads - 1)
    ? options.selectedHead
    : 0;
  const selectedHead = headResults[selectedHeadIndex];

  return {
    queries,
    keys,
    values,
    splitQueries,
    splitKeys,
    splitValues,
    query: queries[focusIndex],
    scores: selectedHead.scores[focusIndex],
    weights: selectedHead.weights[focusIndex],
    allScores: headResults.map((head) => head.scores),
    allWeights: headResults.map((head) => head.weights),
    headOutputs: headResults.map((head) => head.outputs[focusIndex]),
    concatenated: concatenated[focusIndex],
    output: projectedOutputs[focusIndex],
    outputs: projectedOutputs,
    mask,
    headSize,
    selectedHeadIndex,
    numHeads: config.numHeads,
  };
}

function relu(vector) {
  return vector.map((value) => Math.max(0, value));
}

function addShapeTrace(trace, blockIndex, operation, inputShape, outputShape) {
  trace.push({
    block: blockIndex + 1,
    operation,
    inputShape,
    outputShape,
  });
}

function validateNormOverrides(scale, shift, embeddingSize) {
  if (!Number.isFinite(scale) || scale < -5 || scale > 5) {
    throw new RangeError("LayerNorm scale must be between -5 and 5.");
  }
  if (!Number.isFinite(shift) || shift < -5 || shift > 5) {
    throw new RangeError("LayerNorm shift must be between -5 and 5.");
  }
  return {
    gamma: Array(embeddingSize).fill(scale),
    beta: Array(embeddingSize).fill(shift),
  };
}

export function analyzeTransformer(
  input,
  focusIndex = 0,
  usePositionalEncoding = true,
  configInput = {},
  options = {}
) {
  const config = normalizeTransformerConfig(configInput);
  const { tokens, omittedCount } = tokenizeText(input, config.maxSequenceLength);
  const tokenData = tokens.map((token, position) => {
    const embedding = getTokenEmbedding(token, config.embeddingSize);
    const positionVector = positionalEncoding(position, config.embeddingSize);
    const inputVector = usePositionalEncoding
      ? addVectors(embedding.vector, positionVector)
      : [...embedding.vector];
    return {
      text: token,
      position,
      id: embedding.id,
      known: embedding.known,
      embedding: embedding.vector,
      positional: positionVector,
      input: inputVector,
    };
  });

  if (tokenData.length === 0) {
    return {
      config,
      tokens: [],
      omittedCount,
      focusIndex: 0,
      attention: null,
      block: null,
      blocks: [],
      shapeTrace: [],
      parameters: null,
    };
  }

  const selectedIndex = Math.min(Math.max(0, Math.trunc(focusIndex) || 0), tokenData.length - 1);
  const norm = validateNormOverrides(
    options.normScale ?? 1,
    options.normBias ?? 0,
    config.embeddingSize
  );
  const parameters = options.parameters ?? createTransformerParameters(config);
  if (!Array.isArray(parameters.blocks) || parameters.blocks.length !== config.numBlocks) {
    throw new RangeError("Transformer parameters do not match the configured block count.");
  }

  let hidden = tokenData.map((token) => [...token.input]);
  const blocks = [];
  const shapeTrace = [];
  addShapeTrace(shapeTrace, 0, "Token embeddings + positions", [tokens.length, config.embeddingSize], [tokens.length, config.embeddingSize]);

  parameters.blocks.forEach((blockParameters, blockIndex) => {
    const attention = calculateSelfAttention(hidden, selectedIndex, {
      numHeads: config.numHeads,
      attentionMode: config.attentionMode,
      selectedHead: options.selectedHead ?? 0,
      parameters: blockParameters,
    });
    addShapeTrace(shapeTrace, blockIndex, "Q / K / V projections", [tokens.length, config.embeddingSize], [tokens.length, config.embeddingSize]);
    addShapeTrace(shapeTrace, blockIndex, "Split attention heads", [tokens.length, config.embeddingSize], [config.numHeads, tokens.length, attention.headSize]);
    addShapeTrace(shapeTrace, blockIndex, "Attention scores + mask", [config.numHeads, tokens.length, attention.headSize], [config.numHeads, tokens.length, tokens.length]);
    addShapeTrace(shapeTrace, blockIndex, "Head outputs + concatenate", [config.numHeads, tokens.length, tokens.length], [tokens.length, config.embeddingSize]);
    addShapeTrace(shapeTrace, blockIndex, "Output projection", [tokens.length, config.embeddingSize], [tokens.length, config.embeddingSize]);

    const residualAfterAttention = hidden.map((vector, index) =>
      addVectors(vector, attention.outputs[index])
    );
    const norm1 = {
      gamma: options.parameters ? blockParameters.norm1.gamma : norm.gamma,
      beta: options.parameters ? blockParameters.norm1.beta : norm.beta,
    };
    const normalizedAfterAttention = layerNormSequence(residualAfterAttention, norm1);
    addShapeTrace(shapeTrace, blockIndex, "Attention residual + LayerNorm", [tokens.length, config.embeddingSize], [tokens.length, config.embeddingSize]);

    const feedForwardHidden = normalizedAfterAttention.map((vector) =>
      relu(projectVector(vector, blockParameters.feedForward1.weights, blockParameters.feedForward1.bias))
    );
    const feedForwardOutput = feedForwardHidden.map((vector) =>
      projectVector(vector, blockParameters.feedForward2.weights, blockParameters.feedForward2.bias)
    );
    addShapeTrace(shapeTrace, blockIndex, "Feed-forward expansion + ReLU", [tokens.length, config.embeddingSize], [tokens.length, config.feedForwardSize]);
    addShapeTrace(shapeTrace, blockIndex, "Feed-forward projection", [tokens.length, config.feedForwardSize], [tokens.length, config.embeddingSize]);

    const residualAfterFeedForward = normalizedAfterAttention.map((vector, index) =>
      addVectors(vector, feedForwardOutput[index])
    );
    const norm2 = {
      gamma: options.parameters ? blockParameters.norm2.gamma : norm.gamma,
      beta: options.parameters ? blockParameters.norm2.beta : norm.beta,
    };
    const output = layerNormSequence(residualAfterFeedForward, norm2);
    addShapeTrace(shapeTrace, blockIndex, "Feed-forward residual + LayerNorm", [tokens.length, config.embeddingSize], [tokens.length, config.embeddingSize]);

    blocks.push({
      attention,
      residualAfterAttention,
      normalizedAfterAttention,
      feedForwardHidden,
      feedForwardOutput,
      residualAfterFeedForward,
      output,
      norm1,
      norm2,
    });
    hidden = output;
  });

  const finalBlock = blocks[blocks.length - 1];
  const selectedHead = finalBlock.attention.selectedHeadIndex;

  return {
    config,
    tokens: tokenData,
    omittedCount,
    focusIndex: selectedIndex,
    selectedHead,
    attention: finalBlock.attention,
    block: {
      residualAfterAttention: finalBlock.residualAfterAttention[selectedIndex],
      normalizedAfterAttention: finalBlock.normalizedAfterAttention[selectedIndex],
      feedForwardHidden: finalBlock.feedForwardHidden[selectedIndex],
      feedForwardOutput: finalBlock.feedForwardOutput[selectedIndex],
      residualAfterFeedForward: finalBlock.residualAfterFeedForward[selectedIndex],
      output: finalBlock.output[selectedIndex],
      norm1: finalBlock.norm1,
      norm2: finalBlock.norm2,
    },
    blocks,
    shapeTrace,
    parameters,
  };
}
