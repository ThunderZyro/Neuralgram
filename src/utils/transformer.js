export const EMBEDDING_SIZE = 4;
export const FEED_FORWARD_SIZE = 6;
export const MAX_TOKENS = 6;
export const LAYER_NORM_EPSILON = 1e-5;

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

const QUERY_WEIGHTS = [
  [0.70, 0.10, 0.00, 0.10],
  [0.20, 0.80, 0.10, 0.00],
  [0.00, 0.20, 0.70, 0.10],
  [0.10, 0.00, 0.20, 0.80],
];
const KEY_WEIGHTS = [
  [0.60, 0.20, 0.10, 0.00],
  [0.10, 0.70, 0.00, 0.20],
  [0.20, 0.00, 0.80, 0.10],
  [0.00, 0.10, 0.20, 0.70],
];
const VALUE_WEIGHTS = [
  [0.80, 0.10, 0.00, 0.10],
  [0.00, 0.70, 0.20, 0.10],
  [0.10, 0.00, 0.70, 0.20],
  [0.20, 0.10, 0.00, 0.80],
];
const QUERY_BIAS = [0.01, -0.02, 0, 0.015];
const KEY_BIAS = [-0.01, 0.01, 0.02, 0];
const VALUE_BIAS = [0, 0.01, -0.01, 0.02];

const FEED_FORWARD_W1 = [
  [0.35, -0.20, 0.15, 0.40, -0.10, 0.25],
  [-0.15, 0.30, 0.45, -0.25, 0.20, 0.10],
  [0.25, 0.10, -0.30, 0.20, 0.35, -0.15],
  [0.10, 0.25, 0.20, 0.15, -0.20, 0.40],
];
const FEED_FORWARD_B1 = [0.02, 0, 0.01, -0.02, 0.03, 0];
const FEED_FORWARD_W2 = [
  [0.30, -0.10, 0.20, 0.15],
  [-0.20, 0.35, 0.10, 0.25],
  [0.15, 0.20, -0.10, 0.30],
  [0.25, -0.15, 0.35, 0.10],
  [-0.10, 0.25, 0.15, -0.20],
  [0.20, 0.10, 0.25, 0.35],
];
const FEED_FORWARD_B2 = [0.01, -0.01, 0.02, 0];

function isFiniteVector(vector) {
  return Array.isArray(vector) && vector.length > 0 && vector.every(Number.isFinite);
}

function assertVector(vector, name = "Vector") {
  if (!isFiniteVector(vector)) {
    throw new TypeError(name + " must be a non-empty array of finite numbers.");
  }
}

export function tokenizeText(input) {
  if (typeof input !== "string") {
    throw new TypeError("Input text must be a string.");
  }
  const allTokens = input.trim() ? input.trim().split(/\s+/u) : [];
  return {
    tokens: allTokens.slice(0, MAX_TOKENS),
    omittedCount: Math.max(0, allTokens.length - MAX_TOKENS),
  };
}

export function getTokenEmbedding(token) {
  if (typeof token !== "string" || !token.trim()) {
    throw new TypeError("Token must be a non-empty string.");
  }
  const match = VOCABULARY[token.toLocaleLowerCase()];
  const entry = match || UNKNOWN_TOKEN;
  return {
    id: entry.id,
    vector: [...entry.vector],
    known: Boolean(match),
  };
}

export function positionalEncoding(position, dimensions = EMBEDDING_SIZE) {
  if (!Number.isInteger(position) || position < 0) {
    throw new RangeError("Position must be a non-negative integer.");
  }
  if (!Number.isInteger(dimensions) || dimensions < 1 || dimensions > 64) {
    throw new RangeError("Dimensions must be an integer from 1 to 64.");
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
  return left.map((value, index) => value + right[index]);
}

export function dotProduct(left, right) {
  assertVector(left, "Left vector");
  assertVector(right, "Right vector");
  if (left.length !== right.length) {
    throw new RangeError("Vectors must have the same dimensions.");
  }
  return left.reduce((sum, value, index) => sum + value * right[index], 0);
}

export function projectVector(vector, matrix, bias) {
  assertVector(vector);
  if (!Array.isArray(matrix) || matrix.length !== vector.length ||
      !matrix.every((row) => isFiniteVector(row)) ||
      !Array.isArray(bias) || bias.length === 0 || !bias.every(Number.isFinite)) {
    throw new TypeError("Projection matrix or bias is invalid.");
  }
  const outputSize = bias.length;
  if (!matrix.every((row) => row.length === outputSize)) {
    throw new RangeError("Projection matrix rows must match the bias dimensions.");
  }
  return Array.from({ length: outputSize }, (_, column) =>
    vector.reduce((sum, value, row) => sum + value * matrix[row][column], bias[column])
  );
}

export function softmax(values) {
  assertVector(values);
  const maximum = Math.max(...values);
  const exponentials = values.map((value) => Math.exp(value - maximum));
  const total = exponentials.reduce((sum, value) => sum + value, 0);
  return exponentials.map((value) => value / total);
}

export function layerNormalize(vector, epsilon = LAYER_NORM_EPSILON) {
  assertVector(vector);
  if (!Number.isFinite(epsilon) || epsilon <= 0) {
    throw new RangeError("Epsilon must be a positive finite number.");
  }
  const mean = vector.reduce((sum, value) => sum + value, 0) / vector.length;
  const variance = vector.reduce((sum, value) => sum + ((value - mean) ** 2), 0) / vector.length;
  const denominator = Math.sqrt(variance + epsilon);
  return vector.map((value) => (value - mean) / denominator);
}

function relu(vector) {
  return vector.map((value) => Math.max(0, value));
}

function meanWeightedVectors(vectors, weights) {
  return vectors[0].map((_, dimension) =>
    vectors.reduce((sum, vector, index) => sum + vector[dimension] * weights[index], 0)
  );
}

export function calculateSelfAttention(inputVectors, focusIndex = 0) {
  if (!Array.isArray(inputVectors) || inputVectors.length === 0 ||
      !inputVectors.every((vector) => isFiniteVector(vector) && vector.length === EMBEDDING_SIZE)) {
    throw new TypeError("Self-attention needs at least one valid input vector.");
  }
  if (!Number.isInteger(focusIndex) || focusIndex < 0 || focusIndex >= inputVectors.length) {
    throw new RangeError("Focus index is outside the token sequence.");
  }

  const queries = inputVectors.map((vector) => projectVector(vector, QUERY_WEIGHTS, QUERY_BIAS));
  const keys = inputVectors.map((vector) => projectVector(vector, KEY_WEIGHTS, KEY_BIAS));
  const values = inputVectors.map((vector) => projectVector(vector, VALUE_WEIGHTS, VALUE_BIAS));
  const query = queries[focusIndex];
  const scores = keys.map((key) => dotProduct(query, key) / Math.sqrt(EMBEDDING_SIZE));
  const weights = softmax(scores);
  const output = meanWeightedVectors(values, weights);

  return { queries, keys, values, query, scores, weights, output };
}

export function analyzeTransformer(input, focusIndex = 0, usePositionalEncoding = true) {
  const { tokens, omittedCount } = tokenizeText(input);
  const tokenData = tokens.map((token, position) => {
    const embedding = getTokenEmbedding(token);
    const positionVector = positionalEncoding(position);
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
    return { tokens: [], omittedCount, focusIndex: 0, attention: null, block: null };
  }

  const selectedIndex = Math.min(Math.max(0, Math.trunc(focusIndex) || 0), tokenData.length - 1);
  const attention = calculateSelfAttention(tokenData.map((token) => token.input), selectedIndex);
  const selectedInput = tokenData[selectedIndex].input;
  const residualAfterAttention = addVectors(selectedInput, attention.output);
  const normalizedAfterAttention = layerNormalize(residualAfterAttention);
  const feedForwardHidden = relu(projectVector(
    normalizedAfterAttention,
    FEED_FORWARD_W1,
    FEED_FORWARD_B1
  ));
  const feedForwardOutput = projectVector(
    feedForwardHidden,
    FEED_FORWARD_W2,
    FEED_FORWARD_B2
  );
  const residualAfterFeedForward = addVectors(normalizedAfterAttention, feedForwardOutput);
  const blockOutput = layerNormalize(residualAfterFeedForward);

  return {
    tokens: tokenData,
    omittedCount,
    focusIndex: selectedIndex,
    attention,
    block: {
      residualAfterAttention,
      normalizedAfterAttention,
      feedForwardHidden,
      feedForwardOutput,
      residualAfterFeedForward,
      output: blockOutput,
    },
  };
}
