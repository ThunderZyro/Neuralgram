import { Pause, Play, RotateCcw, StepBack, StepForward } from "lucide-react";

export default function PlaybackControls({
  stepIndex,
  totalSteps,
  completedSteps,
  isPlaying,
  onPrevious,
  onNext,
  onTogglePlay,
  onReset,
}) {
  const progress = totalSteps ? (completedSteps / totalSteps) * 100 : 0;
  const complete = completedSteps === totalSteps;

  return (
    <section className="playback-card" aria-label="Simulation playback controls">
      <div className="playback-topline">
        <span className="panel-label">SIMULATION CONTROLS</span>
        <span className="playback-step">STEP {Math.max(0, stepIndex + 1)} / {totalSteps}</span>
      </div>
      <div className="playback-progress" role="progressbar" aria-label="Forward pass progress" aria-valuemin="0" aria-valuemax={totalSteps} aria-valuenow={completedSteps}>
        <span style={{ width: progress + "%" }} />
      </div>
      <div className="playback-actions">
        <button type="button" className="transport-button" onClick={onPrevious} disabled={stepIndex < 0 || isPlaying} aria-label="Previous step" title="Previous step"><StepBack size={17} /></button>
        <button type="button" className="transport-button transport-primary" onClick={onTogglePlay} aria-label={isPlaying ? "Pause simulation" : complete ? "Replay simulation" : "Play simulation"}>
          {isPlaying ? <Pause size={17} /> : <Play size={17} />}
          <span>{isPlaying ? "Pause" : complete ? "Replay" : "Play"}</span>
        </button>
        <button type="button" className="transport-button" onClick={onNext} disabled={stepIndex >= totalSteps - 1 || isPlaying} aria-label="Next step" title="Next step"><StepForward size={17} /></button>
        <button type="button" className="transport-button transport-reset" onClick={onReset} disabled={stepIndex < 0 && !isPlaying} aria-label="Reset simulation" title="Reset simulation"><RotateCcw size={16} /></button>
      </div>
      <div className="playback-caption">
        {complete ? "Forward pass finished" : isPlaying ? "Signals are moving through the network" : "Step through the network or play automatically"}
      </div>
    </section>
  );
}
