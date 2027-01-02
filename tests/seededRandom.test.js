import test from "node:test";
import assert from "node:assert/strict";
import { createSeededRandom } from "../src/utils/seededRandom.js";

test("identical seeds produce identical sequences", () => {
  const first = createSeededRandom(1234);
  const second = createSeededRandom(1234);

  assert.deepEqual(
    Array.from({ length: 20 }, () => first()),
    Array.from({ length: 20 }, () => second())
  );
});

test("different seeds produce different sequences", () => {
  const first = createSeededRandom(1);
  const second = createSeededRandom(2);

  assert.notDeepEqual(
    Array.from({ length: 8 }, () => first()),
    Array.from({ length: 8 }, () => second())
  );
});

test("random values are in the half-open unit interval", () => {
  const random = createSeededRandom(42);
  const values = Array.from({ length: 1000 }, () => random());

  assert.ok(values.every((value) => value >= 0 && value < 1));
});

test("seed must be a safe integer", () => {
  assert.throws(() => createSeededRandom("42"), TypeError);
  assert.throws(() => createSeededRandom(1.5), TypeError);
  assert.throws(() => createSeededRandom(Number.NaN), TypeError);
});
