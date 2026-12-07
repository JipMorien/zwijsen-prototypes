import { LESSONS_TO_GROW, POWERS_TO_GROW } from "../config";
import { copy } from "../copy";
import type { PagiState } from "../types";

export function GrowthTab({ state }: { state: PagiState }) {
  if (state.stage === "boekling") {
    return (
      <>
        <div className="pagi-row">
          <span>{copy.panel.stage(state.stage)}</span>
          <span>{copy.panel.nextStage}</span>
        </div>
        <progress
          className="pagi-bar"
          data-kind="progress"
          aria-label={copy.panel.nextStage}
          value={0}
          max={1}
        />
        <p className="pagi-muted">{copy.panel.grown}</p>
      </>
    );
  }
  const done = Math.min(state.lessonsFinished, LESSONS_TO_GROW);
  return (
    <>
      <div className="pagi-row">
        <span>{copy.panel.growthGoal}</span>
        <span>{copy.panel.growthCount(done, LESSONS_TO_GROW)}</span>
      </div>
      <progress
        className="pagi-bar"
        data-kind="progress"
        aria-label={copy.panel.growthGoal}
        value={done}
        max={LESSONS_TO_GROW}
      />
      <p className="pagi-muted">
        {copy.panel.growthHelp(LESSONS_TO_GROW, POWERS_TO_GROW)}
      </p>
    </>
  );
}
