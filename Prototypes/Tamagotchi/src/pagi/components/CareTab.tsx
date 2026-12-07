import { NEED_MAX } from "../config";
import { copy } from "../copy";
import type { Needs, PagiState, PanelAction } from "../types";

interface CareTabProps {
  state: PagiState;
  send: (action: PanelAction) => void;
}

const NEED_LABELS: Record<keyof Needs, string> = {
  food: copy.panel.honger,
  energy: copy.panel.energie,
  joy: copy.panel.blij,
  curiosity: copy.panel.nieuwsgierig,
};

const NEED_ORDER: (keyof Needs)[] = ["food", "energy", "joy", "curiosity"];

function NeedBar({ need, value }: { need: keyof Needs; value: number }) {
  const percentage = Math.round((value / NEED_MAX) * 100);
  return (
    <div className="pagi-need" data-need={need}>
      <div className="pagi-need-label">
        <span>{NEED_LABELS[need]}</span>
        <span>{percentage}%</span>
      </div>
      <progress
        className="pagi-bar"
        aria-label={NEED_LABELS[need]}
        value={value}
        max={NEED_MAX}
      />
    </div>
  );
}

export function CareTab({ state, send }: CareTabProps) {
  return (
    <>
      {NEED_ORDER.map((need) => (
        <NeedBar key={need} need={need} value={state.needs[need]} />
      ))}
      <div className="pagi-actions">
        <button
          type="button"
          className="pagi-action"
          data-primary="true"
          onClick={() => send({ type: "feed" })}
        >
          {copy.panel.feed}
        </button>
        <button
          type="button"
          className="pagi-action"
          onClick={() => send({ type: "pet" })}
        >
          {copy.panel.pet}
        </button>
        <button
          type="button"
          className="pagi-action"
          onClick={() => send({ type: "play" })}
        >
          {copy.panel.play}
        </button>
      </div>
    </>
  );
}
