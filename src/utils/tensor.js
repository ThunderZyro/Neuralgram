export function assertVector(vector, name = "Vector") {
  if (!Array.isArray(vector) || vector.length === 0 || !vector.every(Number.isFinite)) {
    throw new TypeError(name + " must be a non-empty array of finite numbers.");
  }
  return vector.length;
}

export function assertMatrix(matrix, name = "Matrix") {
  if (!Array.isArray(matrix) || matrix.length === 0 || !Array.isArray(matrix[0]) || matrix[0].length === 0) {
    throw new TypeError(name + " must be a non-empty rectangular matrix.");
  }
  const columns = matrix[0].length;
  if (!matrix.every((row) => Array.isArray(row) && row.length === columns && row.every(Number.isFinite))) {
    throw new TypeError(name + " must be rectangular and contain only finite numbers.");
  }
  return { rows: matrix.length, columns };
}

export function createSeededRandom(seed = 42) {
  if (!Number.isSafeInteger(seed)) throw new TypeError("Seed must be a safe integer.");
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function transpose(matrix) {
  const { rows, columns } = assertMatrix(matrix);
  return Array.from({ length: columns }, (_, column) =>
    Array.from({ length: rows }, (_, row) => matrix[row][column])
  );
}

export function matrixMultiply(left, right) {
  const a = assertMatrix(left, "Left matrix");
  const b = assertMatrix(right, "Right matrix");
  if (a.columns !== b.rows) throw new RangeError("Matrix dimensions are incompatible for multiplication.");
  return Array.from({ length: a.rows }, (_, row) =>
    Array.from({ length: b.columns }, (_, column) => {
      let sum = 0;
      for (let index = 0; index < a.columns; index += 1) sum += left[row][index] * right[index][column];
      return sum;
    })
  );
}

export function addVectors(left, right) {
  assertVector(left, "Left vector");
  assertVector(right, "Right vector");
  if (left.length !== right.length) throw new RangeError("Vector dimensions must match.");
  return left.map((value, index) => value + right[index]);
}

export function layerNormalize(vector, gamma = null, beta = null, epsilon = 1e-5) {
  assertVector(vector);
  if (!Number.isFinite(epsilon) || epsilon <= 0) throw new RangeError("Epsilon must be positive and finite.");
  const scale = gamma ?? Array(vector.length).fill(1);
  const shift = beta ?? Array(vector.length).fill(0);
  assertVector(scale, "LayerNorm scale");
  assertVector(shift, "LayerNorm shift");
  if (scale.length !== vector.length || shift.length !== vector.length) {
    throw new RangeError("LayerNorm scale and shift must match the input dimensions.");
  }
  const mean = vector.reduce((sum, value) => sum + value, 0) / vector.length;
  const variance = vector.reduce((sum, value) => sum + (value - mean) ** 2, 0) / vector.length;
  const inverseStd = 1 / Math.sqrt(variance + epsilon);
  return vector.map((value, index) => ((value - mean) * inverseStd) * scale[index] + shift[index]);
}
