const MAX_TENSOR_ELEMENTS = 1_000_000;

function inspectTensor(value, path) {
  if (!Array.isArray(value)) {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new TypeError(path + " must contain only finite numbers.");
    }
    return [];
  }

  if (value.length === 0) return [0];

  const childShape = inspectTensor(value[0], path + "[0]");
  for (let index = 1; index < value.length; index += 1) {
    const nextShape = inspectTensor(value[index], path + "[" + index + "]");
    if (
      nextShape.length !== childShape.length ||
      nextShape.some((dimension, axis) => dimension !== childShape[axis])
    ) {
      throw new RangeError(path + " must be a rectangular tensor.");
    }
  }

  return [value.length, ...childShape];
}

export function getTensorShape(tensor) {
  if (!Array.isArray(tensor)) {
    throw new TypeError("A tensor must be represented by nested arrays.");
  }
  return inspectTensor(tensor, "tensor");
}

export function assertTensorShape(tensor, expectedShape, name = "tensor") {
  if (
    !Array.isArray(expectedShape) ||
    expectedShape.length === 0 ||
    !Array.from({ length: expectedShape.length }, (_, index) =>
      Number.isInteger(expectedShape[index]) && expectedShape[index] >= 0
    ).every(Boolean)
  ) {
    throw new TypeError("The expected shape must contain non-negative integers.");
  }

  const actualShape = getTensorShape(tensor);
  if (
    actualShape.length !== expectedShape.length ||
    actualShape.some((dimension, axis) => dimension !== expectedShape[axis])
  ) {
    throw new RangeError(
      name + " has shape [" + actualShape.join(", ") +
      "]; expected [" + expectedShape.join(", ") + "]."
    );
  }

  return actualShape;
}

export function createTensor(shape, fillValue = 0) {
  if (
    !Array.isArray(shape) ||
    shape.length === 0 ||
    !Array.from({ length: shape.length }, (_, index) =>
      Number.isInteger(shape[index]) && shape[index] > 0
    ).every(Boolean)
  ) {
    throw new TypeError("Tensor dimensions must be positive integers.");
  }
  if (typeof fillValue !== "number" || !Number.isFinite(fillValue)) {
    throw new TypeError("The tensor fill value must be finite.");
  }

  let elementCount = 1;
  for (const dimension of shape) {
    if (elementCount > MAX_TENSOR_ELEMENTS / dimension) {
      throw new RangeError("The requested tensor exceeds the element limit.");
    }
    elementCount *= dimension;
  }

  function build(axis) {
    if (axis === shape.length) return fillValue;
    return Array.from({ length: shape[axis] }, () => build(axis + 1));
  }

  return build(0);
}

export function zeros(shape) {
  return createTensor(shape, 0);
}

export function ones(shape) {
  return createTensor(shape, 1);
}

export function mapTensor(tensor, mapper) {
  if (typeof mapper !== "function") {
    throw new TypeError("A tensor mapper must be a function.");
  }
  getTensorShape(tensor);

  function mapNode(node, indices) {
    if (Array.isArray(node)) {
      return node.map((value, index) => mapNode(value, [...indices, index]));
    }

    const mapped = mapper(node, indices);
    if (typeof mapped !== "number" || !Number.isFinite(mapped)) {
      throw new RangeError("A tensor mapping must return finite numbers.");
    }
    return mapped;
  }

  return mapNode(tensor, []);
}

function zipTensors(left, right, operation, label) {
  const leftShape = getTensorShape(left);
  const rightShape = getTensorShape(right);
  if (
    leftShape.length !== rightShape.length ||
    leftShape.some((dimension, axis) => dimension !== rightShape[axis])
  ) {
    throw new RangeError(label + " requires tensors with identical shapes.");
  }

  function combine(leftNode, rightNode) {
    if (Array.isArray(leftNode)) {
      return leftNode.map((value, index) => combine(value, rightNode[index]));
    }
    const result = operation(leftNode, rightNode);
    if (!Number.isFinite(result)) {
      throw new RangeError(label + " produced a non-finite value.");
    }
    return result;
  }

  return combine(left, right);
}

export function addTensors(left, right) {
  return zipTensors(left, right, (a, b) => a + b, "Tensor addition");
}

export function subtractTensors(left, right) {
  return zipTensors(left, right, (a, b) => a - b, "Tensor subtraction");
}

export function multiplyTensors(left, right) {
  return zipTensors(left, right, (a, b) => a * b, "Element-wise tensor multiplication");
}

export function scaleTensor(tensor, scalar) {
  if (typeof scalar !== "number" || !Number.isFinite(scalar)) {
    throw new TypeError("The scale factor must be a finite number.");
  }
  return mapTensor(tensor, (value) => value * scalar);
}

export function sumTensor(tensor) {
  getTensorShape(tensor);
  let total = 0;

  function accumulate(node) {
    if (Array.isArray(node)) {
      node.forEach(accumulate);
      return;
    }
    total += node;
    if (!Number.isFinite(total)) {
      throw new RangeError("Tensor reduction produced a non-finite value.");
    }
  }

  accumulate(tensor);
  return total;
}

export function transposeMatrix(matrix) {
  const shape = getTensorShape(matrix);
  if (shape.length !== 2 || shape[0] < 1 || shape[1] < 1) {
    throw new RangeError("Matrix transpose requires a non-empty two-dimensional matrix.");
  }

  const [rows, columns] = shape;
  return Array.from(
    { length: columns },
    (_, column) => Array.from({ length: rows }, (_, row) => matrix[row][column])
  );
}

export function multiplyMatrices(left, right) {
  const leftShape = getTensorShape(left);
  const rightShape = getTensorShape(right);

  if (
    leftShape.length !== 2 ||
    rightShape.length !== 2 ||
    leftShape.some((dimension) => dimension < 1) ||
    rightShape.some((dimension) => dimension < 1)
  ) {
    throw new RangeError("Matrix multiplication requires non-empty two-dimensional matrices.");
  }
  if (leftShape[1] !== rightShape[0]) {
    throw new RangeError(
      "Matrix dimensions do not align: [" + leftShape.join(", ") +
      "] cannot multiply [" + rightShape.join(", ") + "]."
    );
  }

  const [rows, sharedDimension] = leftShape;
  const columns = rightShape[1];

  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: columns }, (_, column) => {
      let total = 0;
      for (let index = 0; index < sharedDimension; index += 1) {
        total += left[row][index] * right[index][column];
        if (!Number.isFinite(total)) {
          throw new RangeError("Matrix multiplication produced a non-finite value.");
        }
      }
      return total;
    })
  );
}
