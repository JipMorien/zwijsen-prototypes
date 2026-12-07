import {
  Check,
  Clock,
  Scale,
  Search,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { SKILL_AT, STRUCTURES } from "../config";
import { copy } from "../copy";
import type { PagiState, Structure } from "../types";

const POWER_ICONS: Record<Structure, LucideIcon> = {
  oorzaak: Search,
  tijd: Clock,
  vergelijk: Scale,
  probleem: Wrench,
};

function PowerCard({
  structure,
  state,
}: {
  structure: Structure;
  state: PagiState;
}) {
  const found = Math.min(state.skills[structure], SKILL_AT);
  const unlocked = state.powers.includes(structure);
  const Icon = POWER_ICONS[structure];
  return (
    <li className="pagi-power-card" data-unlocked={unlocked || undefined}>
      <span className="pagi-power-icon" aria-hidden="true">
        <Icon />
      </span>
      <div className="pagi-power-text">
        <div className="pagi-row">
          <span>{copy.panel.structure(structure)}</span>
          <span>
            {unlocked ? (
              <Check
                role="img"
                aria-label={copy.panel.done}
                className="pagi-check"
              />
            ) : (
              `${found}/${SKILL_AT}`
            )}
          </span>
        </div>
        <progress
          className="pagi-bar"
          data-kind="progress"
          aria-label={copy.panel.structure(structure)}
          value={found}
          max={SKILL_AT}
        />
        <small>
          {unlocked
            ? copy.panel.powerUnlocked(structure, state.profile)
            : copy.panel.skillProgress(found, SKILL_AT)}
        </small>
      </div>
    </li>
  );
}

export function PowersTab({ state }: { state: PagiState }) {
  return (
    <>
      {state.profile === "verzamelaar" && (
        <p className="pagi-note">
          {copy.panel.collection(state.powers.length, STRUCTURES.length)}
        </p>
      )}
      <ul className="pagi-powers">
        {STRUCTURES.map((structure) => (
          <PowerCard key={structure} structure={structure} state={state} />
        ))}
      </ul>
      {(state.lastScore || state.session.total > 0) && (
        <p className="pagi-muted">
          {copy.panel.scores(state.lastScore, state.session)}
        </p>
      )}
    </>
  );
}
