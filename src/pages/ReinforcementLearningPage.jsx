import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bot,
  Flag,
  Mountain,
  Play,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { useThemeSettings } from "../context/ThemeContext.jsx";
import NerdModePanel from "../components/NerdModePanel.jsx";
import {
  ACTIONS,
  BLOCKED_REWARD,
  DISCOUNT_FACTOR,
  GOAL_STATE,
  GRID_HEIGHT,
  GRID_WIDTH,
  LEARNING_RATE,
  START_STATE,
  STEP_REWARD,
  WALL_STATES,
  createAgentState,
  resetAgentPosition,
  takeAgentAction,
  trainAgent,
} from "../utils/reinforcementLearning.js";
import "../reinforcement-learning.css";

const actionIcons = [ArrowUp, ArrowRight, ArrowDown, ArrowLeft];
const format = (value) => Number.isFinite(value) ? value.toFixed(3) : "—";
const coordinates = (state) => ({
  x: state % GRID_WIDTH,
  y: Math.floor(state / GRID_WIDTH),
});

function Metric({ label, value, detail }) {
  return (
    <article className="rl-metric">
      <span>{label}</span>
      <strong>{value}</strong>
      {detail && <small>{detail}</small>}
    </article>
  );
}

export default function ReinforcementLearningPage() {
  const { settings } = useThemeSettings();
  const [agent, setAgent] = useState(() => createAgentState());
  const currentCoordinates = coordinates(agent.currentState);
  const currentValues = agent.qTable[agent.currentState];
  const successRate = agent.episodes ? (agent.successes / agent.episodes) * 100 : 0;
  const bestPath = useMemo(() => new Set(agent.bestPath), [agent.bestPath]);
  const agentAtGoal = agent.currentState === GOAL_STATE;

  const train = (count) => {
    setAgent((current) => trainAgent(current, count));
  };
  const move = (actionIndex) => {
    setAgent((current) => takeAgentAction(current, actionIndex));
  };
  const resetPosition = () => setAgent((current) => resetAgentPosition(current));
  const resetLearning = () => setAgent(createAgentState());

  return (
    <main id="main-content" tabIndex={-1} className="main-content workspace-page reinforcement-page">
      <div className="page-heading">
        <div>
          <h1 className="selectable-text">
            {settings.nerdMode
              ? <>Policy <span>Optimization.</span></>
              : <>Reinforcement <span>Learning.</span></>}
          </h1>
          {settings.showExplanations && !settings.nerdMode && (
            <p>Teach an agent to reach the goal by interacting with its environment.</p>
          )}
        </div>
        <span className="rl-shape-chip"><Bot size={13} /> {GRID_WIDTH} × {GRID_HEIGHT} GRID</span>
      </div>

      <section className="rl-metrics">
        <Metric label="Episodes" value={agent.episodes.toLocaleString()} detail="Training runs" />
        <Metric label="Success rate" value={agent.episodes ? successRate.toFixed(1) + "%" : "—"} detail="Reached the goal" />
        <Metric label="Exploration ε" value={agent.explorationRate.toFixed(3)} detail="Random action probability" />
        <Metric label="Best route" value={agent.bestPath.length ? (agent.bestPath.length - 1) + " steps" : "—"} detail="Shortest successful episode" />
      </section>

      <section className="rl-layout">
        <article className="rl-card rl-world-card">
          <div className="rl-card-heading">
            <div>
              <span className="panel-label">AGENT / ENVIRONMENT</span>
              <h2>{settings.nerdMode ? "Discrete state-space" : "Grid world"}</h2>
            </div>
            <span className="rl-position">({currentCoordinates.x}, {currentCoordinates.y})</span>
          </div>

          <div className="rl-world" role="img" aria-label="Five by five grid world. The agent starts at the upper left, the goal is at the lower right, and four cells are blocked.">
            {Array.from({ length: GRID_WIDTH * GRID_HEIGHT }, (_, cell) => {
              const wall = WALL_STATES.includes(cell);
              const isAgent = agent.currentState === cell;
              const isGoal = cell === GOAL_STATE;
              const isStart = cell === START_STATE;
              const onBestPath = bestPath.has(cell);
              return (
                <div
                  className={[
                    "rl-cell",
                    wall ? "is-wall" : "",
                    isStart ? "is-start" : "",
                    isGoal ? "is-goal" : "",
                    isAgent ? "is-agent" : "",
                    onBestPath ? "on-best-path" : "",
                  ].filter(Boolean).join(" ")}
                  key={cell}
                >
                  {isAgent ? <Bot size={21} /> : wall ? <Mountain size={17} /> : isGoal ? <Flag size={19} /> : isStart ? <span className="rl-cell-letter">S</span> : onBestPath ? <span className="rl-path-dot" /> : null}
                  <small>{Math.floor(cell / GRID_WIDTH)},{cell % GRID_WIDTH}</small>
                </div>
              );
            })}
          </div>

          <div className="rl-legend">
            <span><i className="agent-dot"><Bot size={11} /></i> Agent</span>
            <span><i className="goal-dot"><Flag size={10} /></i> Goal</span>
            <span><i className="wall-dot" /> Wall</span>
            <span><i className="path-dot" /> Learned route</span>
          </div>

          <div className="rl-world-footer">
            <div>
              <span className="panel-label">LAST INTERACTION</span>
              <strong>
                {agent.lastAction
                  ? ACTIONS.find((action) => action.id === agent.lastAction)?.label + " · " + (agent.lastReward > 0 ? "+" : "") + format(agent.lastReward)
                  : agentAtGoal ? "Goal reached" : "Ready"}
              </strong>
            </div>
            <span>{agent.manualMoves} manual moves</span>
          </div>
        </article>

        <aside className="rl-side">
          <article className="rl-card">
            <div className="rl-card-heading">
              <div>
                <span className="panel-label">TRAINING</span>
                <h2>{settings.nerdMode ? "Policy iteration" : "Teach the agent"}</h2>
              </div>
              <Sparkles size={16} className="rl-heading-icon" />
            </div>
            <p className="rl-muted">Train episodes let the agent explore, collect rewards, and improve its action values.</p>
            <div className="rl-training-actions">
              <button type="button" className="training-button" onClick={() => train(10)}>Train 10</button>
              <button type="button" className="training-button" onClick={() => train(100)}>Train 100</button>
              <button type="button" className="training-button primary" onClick={() => train(500)}><Play size={13} /> Train 500</button>
            </div>
            <div className="rl-manual-heading">
              <span className="panel-label">MANUAL CONTROL</span>
              <span>Move one step</span>
            </div>
            <div className="rl-direction-pad">
              <span />
              <button type="button" onClick={() => move(0)} disabled={agentAtGoal} aria-label="Move up"><ArrowUp size={17} /></button>
              <span />
              <button type="button" onClick={() => move(3)} disabled={agentAtGoal} aria-label="Move left"><ArrowLeft size={17} /></button>
              <button type="button" onClick={() => move(2)} disabled={agentAtGoal} aria-label="Move down"><ArrowDown size={17} /></button>
              <button type="button" onClick={() => move(1)} disabled={agentAtGoal} aria-label="Move right"><ArrowRight size={17} /></button>
            </div>
            {agentAtGoal && <p className="rl-success-note" role="status">Goal reached. Reset the agent to try another route.</p>}
            <div className="rl-reset-actions">
              <button type="button" className="rl-text-button" onClick={resetPosition}><RotateCcw size={13} /> Reset agent</button>
              <button type="button" className="rl-text-button" onClick={resetLearning}>Reset learning</button>
            </div>
          </article>

          <article className="rl-card rl-q-card">
            <div className="rl-card-heading">
              <div>
                <span className="panel-label">ACTION VALUES</span>
                <h2>Current state Q-values</h2>
              </div>
            </div>
            <div className="rl-q-values">
              {ACTIONS.map((action, index) => {
                const Icon = actionIcons[index];
                return (
                  <div className="rl-q-value" key={action.id}>
                    <span><Icon size={13} /> {action.label}</span>
                    <strong>{format(currentValues[index])}</strong>
                  </div>
                );
              })}
            </div>
            <div className="rl-reward-note">
              <span>Step {STEP_REWARD}</span>
              <span>Blocked {BLOCKED_REWARD}</span>
              <span>Goal +1.000</span>
            </div>
          </article>
        </aside>
      </section>

      <section className="rl-bottom-grid">
        <article className="rl-card">
          <span className="panel-label">LEARNING LOOP</span>
          <h2>{settings.nerdMode ? "Agent–environment interaction" : "How learning works"}</h2>
          <div className="rl-loop">
            <span>Agent</span><b>→</b><span>Action</span><b>→</b><span>Environment</span><b>→</b><span>Reward + state</span>
          </div>
          {settings.showExplanations && (
            <p className="rl-muted">The agent observes a state, chooses an action, receives a reward, and updates its knowledge before the next action.</p>
          )}
        </article>
        <article className="rl-card rl-episode-card">
          <span className="panel-label">LATEST EPISODE</span>
          <h2>{agent.lastEpisode ? (agent.lastEpisode.success ? "Goal reached" : "Episode ended") : "No training yet"}</h2>
          <div className="rl-episode-summary">
            <div><span>Steps</span><strong>{agent.lastEpisode?.steps ?? "—"}</strong></div>
            <div><span>Total reward</span><strong>{agent.lastEpisode ? format(agent.lastEpisode.reward) : "—"}</strong></div>
            <div><span>Result</span><strong>{agent.lastEpisode ? (agent.lastEpisode.success ? "Success" : "Incomplete") : "—"}</strong></div>
          </div>
        </article>
      </section>

      {settings.nerdMode && (
        <NerdModePanel
          title="Tabular off-policy temporal-difference control"
          description="The agent estimates an action-value function over a finite Markov decision process. An ε-greedy behavior policy balances exploration with exploitation while Q-learning applies a bootstrapped Bellman target."
        >
          <div className="nerd-equation-grid">
            <div className="nerd-equation-block">
              <span>Action-value update</span>
              <code>Q(s,a) ← Q(s,a) + α[r + γ maxₐ′Q(s′,a′) − Q(s,a)]</code>
              <p>Current learning rate α = {LEARNING_RATE}; discount factor γ = {DISCOUNT_FACTOR}.</p>
            </div>
            <div className="nerd-equation-block">
              <span>Exploration schedule</span>
              <code>εₜ = max(0.03, 0.28 × 0.992ᵗ)</code>
              <p>Current ε = {agent.explorationRate.toFixed(4)} after {agent.episodes} training episodes.</p>
            </div>
            <div className="nerd-equation-block">
              <span>State-action domain</span>
              <code>|S| = {GRID_WIDTH * GRID_HEIGHT}; |A| = {ACTIONS.length}; Q ∈ ℝ⁽²⁵ˣ⁴⁾</code>
              <p>The state space is a discrete grid with terminal goal state {GOAL_STATE}.</p>
            </div>
            <div className="nerd-equation-block">
              <span>Empirical performance</span>
              <code>Success rate = {agent.episodes ? agent.successes + " / " + agent.episodes : "0 / 0"}</code>
              <p>Best successful trajectory: {agent.bestPath.length ? agent.bestPath.length - 1 : "not yet found"} transitions.</p>
            </div>
          </div>
          <p className="nerd-panel-footnote">Manual controls execute environment transitions without modifying Q. Only automated training episodes update the action-value table.</p>
        </NerdModePanel>
      )}
    </main>
  );
}
