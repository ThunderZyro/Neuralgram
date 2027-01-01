import test from "node:test";
import assert from "node:assert/strict";
import {
  ACTIONS,
  BLOCKED_REWARD,
  GOAL_REWARD,
  GOAL_STATE,
  MIN_EXPLORATION,
  START_EXPLORATION,
  START_STATE,
  WALL_STATES,
  createAgentState,
  getExplorationRate,
  resetAgentPosition,
  takeAgentAction,
  trainAgent,
  transition,
} from "../src/utils/reinforcementLearning.js";

test("creates an empty deterministic Q-learning agent", () => {
  const first = createAgentState(9);
  const second = createAgentState(9);
  assert.deepEqual(first, second);
  assert.equal(first.qTable.length, 25);
  assert.ok(first.qTable.every((row) => row.length === ACTIONS.length && row.every((value) => value === 0)));
  assert.equal(first.currentState, START_STATE);
});

test("environment blocks walls and grid boundaries with a penalty", () => {
  const boundary = transition(START_STATE, 0);
  assert.equal(boundary.nextState, START_STATE);
  assert.equal(boundary.blocked, true);
  assert.equal(boundary.reward, BLOCKED_REWARD);

  const wallMove = transition(5, 1);
  assert.ok(WALL_STATES.includes(6));
  assert.equal(wallMove.nextState, 5);
  assert.equal(wallMove.blocked, true);
});

test("entering the goal is terminal and returns its reward", () => {
  const result = transition(GOAL_STATE - 1, 1);
  assert.equal(result.nextState, GOAL_STATE);
  assert.equal(result.reward, GOAL_REWARD);
  assert.equal(result.done, true);
});

test("manual actions move the agent without changing learned Q values", () => {
  const initial = createAgentState();
  const moved = takeAgentAction(initial, 1);
  assert.equal(moved.currentState, 1);
  assert.equal(moved.manualMoves, 1);
  assert.equal(moved.lastAction, "right");
  assert.deepEqual(moved.qTable, initial.qTable);
  const reset = resetAgentPosition(moved);
  assert.equal(reset.currentState, START_STATE);
  assert.equal(reset.manualMoves, 0);
});

test("exploration decays to a non-zero minimum", () => {
  assert.equal(getExplorationRate(0), START_EXPLORATION);
  assert.ok(getExplorationRate(100) < START_EXPLORATION);
  assert.equal(getExplorationRate(10000), MIN_EXPLORATION);
});

test("training is deterministic and learns a successful route", () => {
  const first = trainAgent(createAgentState(23), 700);
  const second = trainAgent(createAgentState(23), 700);
  assert.deepEqual(first, second);
  assert.equal(first.episodes, 700);
  assert.ok(first.successes > 0);
  assert.equal(first.bestPath[0], START_STATE);
  assert.equal(first.bestPath[first.bestPath.length - 1], GOAL_STATE);
  assert.ok(first.bestPath.length <= 14);
  assert.ok(first.qTable.some((row) => row.some((value) => value > 0)));
});

test("training does not mutate the input state and supports consecutive batches", () => {
  const initial = createAgentState(5);
  const first = trainAgent(initial, 25);
  assert.equal(initial.episodes, 0);
  assert.equal(first.episodes, 25);
  const second = trainAgent(first, 25);
  assert.equal(second.episodes, 50);
  assert.ok(second.successes >= first.successes);
});

test("rejects invalid episode counts, actions, and agent states", () => {
  assert.throws(() => trainAgent(createAgentState(), 0), RangeError);
  assert.throws(() => trainAgent(createAgentState(), 1001), RangeError);
  assert.throws(() => transition(0, 9), RangeError);
  assert.throws(() => transition(99, 0), RangeError);
  assert.throws(() => trainAgent({ qTable: [] }, 1), TypeError);
});

test("rejects incomplete or internally inconsistent agent state before training or movement", () => {
  const valid = createAgentState();
  assert.throws(() => trainAgent({ ...valid, episodes: undefined }, 1), TypeError);
  assert.throws(() => trainAgent({ ...valid, successes: 1 }, 1), TypeError);
  assert.throws(() => trainAgent({ ...valid, rngState: -1 }, 1), TypeError);
  assert.throws(() => takeAgentAction({ ...valid, currentState: 99 }, 1), TypeError);
  assert.throws(() => resetAgentPosition({ ...valid, bestPath: [99] }), TypeError);
});

test("valid agent state remains immutable across training, movement, and reset", () => {
  const initial = createAgentState(17);
  const trained = trainAgent(initial, 5);
  const moved = takeAgentAction(trained, 1);
  const reset = resetAgentPosition(moved);
  assert.equal(initial.episodes, 0);
  assert.equal(trained.episodes, 5);
  assert.equal(moved.manualMoves, 1);
  assert.equal(reset.currentState, START_STATE);
  assert.equal(reset.manualMoves, 0);
});
