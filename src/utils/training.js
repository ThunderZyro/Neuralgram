export const LOSS_FUNCTIONS = Object.freeze({
  mse: {
    label: "Mean Squared Error",
    shortLabel: "MSE",
    formula: "(1 / n) Σ (prediction − target)²",
  },
  mae: {
    label: "Mean Absolute Error",
    shortLabel: "MAE",
    formula: "(1 / n) Σ |prediction − target|",
  },
});

export const DEFAULT_TRAINING_POINTS = Object.freeze([
  { x: -2, y: -3 },
  { x: -1, y: -1 },
  { x: 0, y: 1 },
  { x: 1, y: 3 },
  { x: 2, y: 5 },
]);

export const NOISY_TRAINING_POINTS = Object.freeze([
  { x: -2, y: -2.6 },
  { x: -1, y: -1.2 },
  { x: 0, y: 1.4 },
  { x: 1, y: 2.7 },
  { x: 2, y: 5.5 },
]);

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const clean = (value) => Math.round(value * 1e8) / 1e8;

export function normalizeLossType(lossType = "mse") {
  return lossType === "mae" ? "mae" : "mse";
}

export function normalizeTrainingPoints(points) {
  if (!Array.isArray(points) || points.length < 2 || points.length > 12) {
    throw new RangeError("Training data must contain between 2 and 12 points.");
  }

  return points.map((point, index) => {
    const x = Number(point?.x);
    const y = Number(point?.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new TypeError("Training point " + (index + 1) + " must contain finite x and y values.");
    }
    return { x: clean(clamp(x, -10, 10)), y: clean(clamp(y, -10, 10)) };
  });
}

export function calculateTrainingMetrics(points, parameters, lossType = "mse") {
  const samples = normalizeTrainingPoints(points);
  const weight = Number(parameters?.weight);
  const bias = Number(parameters?.bias);
  if (!Number.isFinite(weight) || !Number.isFinite(bias)) {
    throw new TypeError("Weight and bias must be finite numbers.");
  }

  const selectedLoss = normalizeLossType(lossType);
  const count = samples.length;
  let squaredErrorTotal = 0;
  let absoluteErrorTotal = 0;
  let gradientWeightTotal = 0;
  let gradientBiasTotal = 0;

  const predictions = samples.map(({ x, y }) => {
    const prediction = weight * x + bias;
    const error = prediction - y;
    squaredErrorTotal += error * error;
    absoluteErrorTotal += Math.abs(error);

    if (selectedLoss === "mse") {
      gradientWeightTotal += 2 * error * x;
      gradientBiasTotal += 2 * error;
    } else {
      // At exactly zero error, zero is a valid MAE subgradient.
      const sign = error === 0 ? 0 : error > 0 ? 1 : -1;
      gradientWeightTotal += sign * x;
      gradientBiasTotal += sign;
    }

    return { x, target: y, prediction, error };
  });

  const meanSquaredError = squaredErrorTotal / count;
  const meanAbsoluteError = absoluteErrorTotal / count;

  return {
    lossType: selectedLoss,
    loss: selectedLoss === "mse" ? meanSquaredError : meanAbsoluteError,
    meanSquaredError,
    meanAbsoluteError,
    gradientWeight: gradientWeightTotal / count,
    gradientBias: gradientBiasTotal / count,
    predictions,
  };
}

export function gradientDescentStep(points, parameters, learningRate, lossType = "mse") {
  const rate = Number(learningRate);
  if (!Number.isFinite(rate) || rate <= 0 || rate > 1) {
    throw new RangeError("Learning rate must be greater than 0 and no more than 1.");
  }

  const before = calculateTrainingMetrics(points, parameters, lossType);
  const weight = Number(parameters.weight) - rate * before.gradientWeight;
  const bias = Number(parameters.bias) - rate * before.gradientBias;

  if (!Number.isFinite(weight) || !Number.isFinite(bias) || Math.abs(weight) > 1e6 || Math.abs(bias) > 1e6) {
    throw new RangeError("This update became unstable. Reduce the learning rate and reset the model.");
  }

  const nextParameters = { weight: clean(weight), bias: clean(bias) };
  const after = calculateTrainingMetrics(points, nextParameters, lossType);

  return {
    parameters: nextParameters,
    learningRate: rate,
    lossType: before.lossType,
    lossBefore: before.loss,
    lossAfter: after.loss,
    gradientWeight: before.gradientWeight,
    gradientBias: before.gradientBias,
    weightChange: nextParameters.weight - Number(parameters.weight),
    biasChange: nextParameters.bias - Number(parameters.bias),
  };
}
