import { ITEMS } from "../config";
import { copy } from "../copy";
import type { PagiState, PanelAction } from "../types";

interface WardrobeTabProps {
  state: PagiState;
  send: (action: PanelAction) => void;
}

export function WardrobeTab({ state, send }: WardrobeTabProps) {
  return (
    <>
      <div className="pagi-items">
        {ITEMS.map(({ id, price }) => {
          const owned = state.owned.includes(id);
          const worn = state.worn.includes(id);
          return (
            <button
              key={id}
              type="button"
              className="pagi-item"
              aria-pressed={worn}
              onClick={() => send({ type: "item_chosen", item: id })}
            >
              <span>{copy.panel.item(id)}</span>
              <small>{copy.panel.itemState(worn, owned, price)}</small>
            </button>
          );
        })}
      </div>
      <p className="pagi-muted">{copy.panel.wardrobeHelp}</p>
    </>
  );
}
