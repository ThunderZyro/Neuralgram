const UINT32_RANGE = 4294967296;

/**
 * Create a reproducible pseudo-random source using the Mulberry32 generator.
 * The seed is normalized to an unsigned 32-bit integer.
 */
export function createSeededRandom(seed = 42) {
  if (!Number.isSafeInteger(seed)) {
    throw new TypeError("The random seed must be a safe integer.");
  }

  let state = seed >>> 0;

  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / UINT32_RANGE;
  };
}
