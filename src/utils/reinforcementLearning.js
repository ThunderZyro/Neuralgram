export const GRID_WIDTH = 5;
export const GRID_HEIGHT = 5;
export const START_STATE = 0;
export const GOAL_STATE = GRID_WIDTH * GRID_HEIGHT - 1;
export const WALL_STATES = Object.freeze([6, 7, 12, 17]);
export const ACTIONS = Object.freeze([
  { id: "up", label: "Up", dx: 0, dy: -1 },
  { id: "right", label: "Right", dx: 1, dy: 0 },
  { id: "down", label: "Down", dx: 0, dy: 1 },
  { id: "left", label: "Left", dx: -1, dy: 0 },
]);
export const LEARNING_RATE = 0.25;
export const DISCOUNT_FACTOR = 0.92;
export const START_EXPLORATION = 0.28;
export const MIN_EXPLORATION = 0.03;
export const STEP_REWARD = -0.04;
export const BLOCKED_REWARD = -0.08;
export const GOAL_REWARD = 1;

const MAX_EPISODE_STEPS = 100;
const round = (value) => Math.round(value * 1e8) / 1e8;

function nextRandom(seed) {
  const next = (1664525 * (seed >>> 0) + 1013904223) >>> 0;
  return { value: next / 4294967296, seed: next };
}

function randomIndex(length, seed) {
  const random = nextRandom(seed);
  return { index: Math.floor(random.value * length), seed: random.seed };
}

export function getExplorationRate(episodes) {
  const count = Math.max(0, Number(episodes) || 0);
  return Math.max(MIN_EXPLORATION, START_EXPLORATION * (0.992 ** count));
}

export function createAgentState(seed = 23) {
  const normalizedSeed = (Number(seed) >>> 0) || 23;
  return {
    qTable: Array.from({ length: GRID_WIDTH * GRID_HEIGHT }, () => ACTIONS.map(() => 0)),
    episodes: 0,
    successes: 0,
    currentState: START_STATE,
    rngState: normalizedSeed,
    explorationRate: START_EXPLORATION,
    lastAction: null,
    lastReward: null,
    manualMoves: 0,
    bestPath: [],
    lastEpisode: null,
  };
}

function assertAgentState(state) {
  const validQTable = Array.isArray(state?.qTable) &&
    state.qTable.length === GRID_WIDTH * GRID_HEIGHT &&
    state.qTable.every((row) =>
      Array.isArray(row) && row.length === ACTIONS.length &&
      row.every((value) => Number.isFinite(value))
    );
  const validCounter = (value) => Number.isInteger(value) && value >= 0;
  const validPath = Array.isArray(state?.bestPath) &&
    state.bestPath.every((cell) => Number.isInteger(cell) && cell >= 0 && cell <= GOAL_STATE);

  if (!validQTable) throw new TypeError("The agent Q-table is invalid.");
  if (!validCounter(state.episodes) || !validCounter(state.successes) ||
      state.successes > state.episodes || !validCounter(state.manualMoves)) {
    throw new TypeError("The agent counters are invalid.");
  }
  if (!Number.isInteger(state.currentState) || state.currentState < 0 || state.currentState > GOAL_STATE) {
    throw new TypeError("The agent position is invalid.");
  }
  if (!Number.isInteger(state.rngState) || state.rngState < 0 || state.rngState > 0xffffffff) {
    throw new TypeError("The agent random state is invalid.");
  }
  if (!Number.isFinite(state.explorationRate) || state.explorationRate < 0 || state.explorationRate > 1) {
    throw new TypeError("The agent exploration rate is invalid.");
  }
  if (!(state.lastAction === null || ACTIONS.some((action) => action.id === state.lastAction)) ||
      !(state.lastReward === null || Number.isFinite(state.lastReward)) || !validPath) {
    throw new TypeError("The agent interaction history is invalid.");
  }
  if (!(state.lastEpisode === null || (
    Number.isInteger(state.lastEpisode?.steps) && state.lastEpisode.steps >= 0 &&
    Number.isFinite(state.lastEpisode?.reward) &&
    typeof state.lastEpisode?.success === "boolean" &&
    Array.isArray(state.lastEpisode?.path) &&
    state.lastEpisode.path.every((cell) => Number.isInteger(cell) && cell >= 0 && cell <= GOAL_STATE)
  ))) {
    throw new TypeError("The latest episode record is invalid.");
  }
}

export function transition(state, actionIndex) {
  if (!Number.isInteger(state) || state < 0 || state > GOAL_STATE) {
    throw new RangeError("State is outside the grid.");
  }
  if (!Number.isInteger(actionIndex) || actionIndex < 0 || actionIndex >= ACTIONS.length) {
    throw new RangeError("Choose a valid movement action.");
  }
  if (state === GOAL_STATE) {
    return { nextState: GOAL_STATE, reward: 0, done: true, blocked: false };
  }

  const action = ACTIONS[actionIndex];
  const x = state % GRID_WIDTH;
  const y = Math.floor(state / GRID_WIDTH);
  const nextX = x + action.dx;
  const nextY = y + action.dy;
  if (nextX < 0 || nextX >= GRID_WIDTH || nextY < 0 || nextY >= GRID_HEIGHT) {
    return { nextState: state, reward: BLOCKED_REWARD, done: false, blocked: true };
  }

  const nextState = nextY * GRID_WIDTH + nextX;
  if (WALL_STATES.includes(nextState)) {
    return { nextState: state, reward: BLOCKED_REWARD, done: false, blocked: true };
  }
  if (nextState === GOAL_STATE) {
    return { nextState, reward: GOAL_REWARD, done: true, blocked: false };
  }
  return { nextState, reward: STEP_REWARD, done: false, blocked: false };
}

function chooseGreedyAction(qValues, seed) {
  const maximum = Math.max(...qValues);
  const choices = qValues.reduce((indices, value, index) => {
    if (Math.abs(value - maximum) < 1e-12) indices.push(index);
    return indices;
  }, []);
  const selected = randomIndex(choices.length, seed);
  return { action: choices[selected.index], seed: selected.seed };
}

function runEpisode(qTable, seed, epsilon) {
  let currentState = START_STATE;
  let rngState = seed;
  let totalReward = 0;
  const path = [START_STATE];
  let success = false;

  for (let step = 0; step < MAX_EPISODE_STEPS; step += 1) {
    const roll = nextRandom(rngState);
    rngState = roll.seed;
    let actionIndex;
    if (roll.value < epsilon) {
      const randomAction = randomIndex(ACTIONS.length, rngState);
      actionIndex = randomAction.index;
      rngState = randomAction.seed;
    } else {
      const selected = chooseGreedyAction(qTable[currentState], rngState);
      actionIndex = selected.action;
      rngState = selected.seed;
    }

    const result = transition(currentState, actionIndex);
    const oldValue = qTable[currentState][actionIndex];
    const futureValue = result.done ? 0 : Math.max(...qTable[result.nextState]);
    const target = result.reward + DISCOUNT_FACTOR * futureValue;
    qTable[currentState][actionIndex] = round(
      oldValue + LEARNING_RATE * (target - oldValue)
    );

    totalReward += result.reward;
    currentState = result.nextState;
    path.push(currentState);
    if (result.done) {
      success = currentState === GOAL_STATE;
      break;
    }
  }

  return { path, totalReward: round(totalReward), success, rngState };
}

export function trainAgent(state, episodeCount = 25) {
  assertAgentState(state);
  const count = Number(episodeCount);
  if (!Number.isInteger(count) || count < 1 || count > 1000) {
    throw new RangeError("Train between 1 and 1,000 episodes at a time.");
  }

  const qTable = state.qTable.map((row) => [...row]);
  let rngState = state.rngState >>> 0;
  let successes = state.successes;
  let bestPath = [...state.bestPath];
  let lastEpisode = null;

  for (let index = 0; index < count; index += 1) {
    const epsilon = getExplorationRate(state.episodes + index);
    lastEpisode = runEpisode(qTable, rngState, epsilon);
    rngState = lastEpisode.rngState;
    if (lastEpisode.success) {
      successes += 1;
      if (!bestPath.length || lastEpisode.path.length < bestPath.length) {
        bestPath = [...lastEpisode.path];
      }
    }
  }

  const episodes = state.episodes + count;
  return {
    ...state,
    qTable,
    episodes,
    successes,
    currentState: START_STATE,
    rngState,
    explorationRate: getExplorationRate(episodes),
    lastAction: null,
    lastReward: null,
    manualMoves: 0,
    bestPath,
    lastEpisode: lastEpisode && {
      steps: lastEpisode.path.length - 1,
      reward: lastEpisode.totalReward,
      success: lastEpisode.success,
      path: [...lastEpisode.path],
    },
  };
}

export function takeAgentAction(state, actionIndex) {
  assertAgentState(state);
  const result = transition(state.currentState, actionIndex);
  return {
    ...state,
    currentState: result.nextState,
    lastAction: ACTIONS[actionIndex].id,
    lastReward: result.reward,
    manualMoves: state.manualMoves + 1,
  };
}

export function resetAgentPosition(state) {
  assertAgentState(state);
  return {
    ...state,
    currentState: START_STATE,
    lastAction: null,
    lastReward: null,
    manualMoves: 0,
  };
}
