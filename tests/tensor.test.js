import test from "node:test";
import assert from "node:assert/strict";
import {
  addTensors,
  assertTensorShape,
  createTensor,
  getTensorShape,
  mapTensor,
  multiplyMatrices,
  multiplyTensors,
  ones,
  scaleTensor,
  subtractTensors,
  sumTensor,
  transposeMatrix,
  zeros,
} from "../src/utils/tensor.js";

test("inspects rectangular tensor shapes and rejects ragged or non-finite data", () => {
  assert.deepEqual(getTensorShape([1, 2, 3]), [3]);
  assert.deepEqual(getTensorShape([[1, 2], [3, 4]]), [2, 2]);
  assert.deepEqual(getTensorShape([[[1], [2]], [[3], [4]]]), [2, 2, 1]);
  assert.throws(() => getTensorShape([[1, 2], [3]]), RangeError);
  assert.throws(() => getTensorShape([1, Number.NaN]), TypeError);
  assert.throws(() => getTensorShape(4), TypeError);
});

test("asserts exact shapes and returns the verified shape", () => {
  assert.deepEqual(assertTensorShape([[1, 2], [3, 4]], [2, 2], "weights"), [2, 2]);
  assert.throws(() => assertTensorShape([[1, 2]], [2, 1]), RangeError);
  assert.throws(() => assertTensorShape([[1]], [-1, 1]), TypeError);
  const sparseExpectedShape = [2];
  sparseExpectedShape.length = 2;
  assert.throws(() => assertTensorShape([[1]], sparseExpectedShape), TypeError);
});

test("creates zero and one tensors with bounded dimensions", () => {
  assert.deepEqual(zeros([2, 2]), [[0, 0], [0, 0]]);
  assert.deepEqual(ones([2, 1]), [[1], [1]]);
  assert.deepEqual(createTensor([2, 1], -3), [[-3], [-3]]);
  assert.throws(() => createTensor([2, 0]), TypeError);
  const sparseShape = [2];
  sparseShape.length = 2;
  assert.throws(() => createTensor(sparseShape), TypeError);
  assert.throws(() => createTensor([1001, 1000]), RangeError);
  assert.throws(() => createTensor([2], Number.POSITIVE_INFINITY), TypeError);
});

test("maps tensors without mutating the source and supplies indices", () => {
  const source = [[1, 2], [3, 4]];
  const mapped = mapTensor(source, (value, indices) => value + indices[0] + indices[1]);

  assert.deepEqual(mapped, [[1, 3], [4, 6]]);
  assert.deepEqual(source, [[1, 2], [3, 4]]);
  assert.throws(() => mapTensor(source, () => Number.NaN), RangeError);
});

test("supports element-wise arithmetic and scalar multiplication", () => {
  const left = [[1, 2], [3, 4]];
  const right = [[4, 3], [2, 1]];

  assert.deepEqual(addTensors(left, right), [[5, 5], [5, 5]]);
  assert.deepEqual(subtractTensors(left, right), [[-3, -1], [1, 3]]);
  assert.deepEqual(multiplyTensors(left, right), [[4, 6], [6, 4]]);
  assert.deepEqual(scaleTensor(left, 2), [[2, 4], [6, 8]]);
  assert.throws(() => addTensors(left, [[1, 2, 3]]), RangeError);
  assert.throws(() => scaleTensor(left, Number.NaN), TypeError);
});

test("transposes matrices and multiplies compatible matrix shapes", () => {
  assert.deepEqual(transposeMatrix([[1, 2, 3], [4, 5, 6]]), [
    [1, 4],
    [2, 5],
    [3, 6],
  ]);
  assert.deepEqual(
    multiplyMatrices([[1, 2, 3], [4, 5, 6]], [[7, 8], [9, 10], [11, 12]]),
    [[58, 64], [139, 154]]
  );
  assert.throws(() => multiplyMatrices([[1, 2]], [[1, 2]]), RangeError);
  assert.throws(() => transposeMatrix([[1], [2, 3]]), RangeError);
});

test("reduces all tensor elements to a finite scalar", () => {
  assert.equal(sumTensor([[1, 2], [3, 4]]), 10);
  assert.equal(sumTensor([1, -1, 0]), 0);
  assert.throws(() => sumTensor([Number.MAX_VALUE, Number.MAX_VALUE]), RangeError);
});
