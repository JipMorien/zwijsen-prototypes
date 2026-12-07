import { useCallback, useEffect, useReducer, useRef } from "react";
import type { KeyboardEvent } from "react";
import { listenForPagiEvents } from "../bus";
import { copy } from "../copy";
import { moodOf, reducer, wantsToBeckon } from "../reducer";
import { restoreState, toSavedState, type PagiStorage } from "../storage";
import type {
  Animation,
  PagiAction,
  PagiState,
  PanelAction,
  Profile,
} from "../types";
import { Avatar } from "./Avatar";
import { Bubble } from "./Bubble";
import { Panel } from "./Panel";
import { usePlacement, type Perch } from "./usePlacement";

interface Screen {
  state: PagiState;
  say?: string;
  sayId: number;
  animation?: Animation;
  animationId: number;
  actionCount: number;
}

interface TimedAction {
  action: PagiAction;
  now: number;
}

interface PagiProps {
  storage: PagiStorage;
  profile: Profile;
}

function advance(screen: Screen, { action, now }: TimedAction): Screen {
  const result = reducer(screen.state, action, now);
  return {
    state: result.state,
    say: result.say ?? screen.say,
    sayId: result.say ? screen.sayId + 1 : screen.sayId,
    animation: result.animation ?? screen.animation,
    animationId: result.animation ? screen.animationId + 1 : screen.animationId,
    actionCount: screen.actionCount + 1,
  };
}

function openScreen({ storage, profile }: PagiProps): Screen {
  return {
    state: restoreState(storage.load(), profile),
    sayId: 0,
    animationId: 0,
    actionCount: 0,
  };
}

function perchFor(state: PagiState): Perch | null {
  if (state.panelOpen) return null;
  if (state.view === "reading") return "reading";
  if (wantsToBeckon(state)) return "recommend";
  return null;
}

export function Pagi({ storage, profile }: PagiProps) {
  const [screen, dispatch] = useReducer(
    advance,
    { storage, profile },
    openScreen,
  );
  const { state } = screen;
  const avatarButton = useRef<HTMLButtonElement>(null);
  const placement = usePlacement(perchFor(state), screen.actionCount);

  const send = useCallback(
    (action: PagiAction) => dispatch({ action, now: Date.now() }),
    [],
  );

  useEffect(() => listenForPagiEvents(send), [send]);

  useEffect(() => storage.save(toSavedState(state)), [storage, state]);

  const closePanel = () => {
    send({ type: "panel_changed", open: false });
    avatarButton.current?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape" && state.panelOpen) closePanel();
  };

  return (
    <div
      className="pagi"
      data-placement={placement ? "sitting" : "docked"}
      style={placement ?? undefined}
      hidden={state.quiet}
      onKeyDown={handleKeyDown}
    >
      <Bubble message={screen.say} messageId={screen.sayId} />
      {state.panelOpen && (
        <Panel
          state={state}
          send={(action: PanelAction) => send(action)}
          onClose={closePanel}
        />
      )}
      <button
        ref={avatarButton}
        type="button"
        className="pagi-avatar"
        aria-label={copy.panel.open}
        aria-expanded={state.panelOpen}
        onClick={() => send({ type: "panel_changed", open: !state.panelOpen })}
      >
        <span
          key={screen.animationId}
          className="pagi-jump"
          data-animation={screen.animation}
        >
          <Avatar
            mood={moodOf(state)}
            lookingDown={placement !== null && state.view === "reading"}
            stage={state.stage}
            worn={state.worn}
            powers={state.powers}
          />
        </span>
      </button>
    </div>
  );
}
