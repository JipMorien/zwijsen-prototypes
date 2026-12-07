import { X } from "lucide-react";
import { useRef, type KeyboardEvent } from "react";
import { copy } from "../copy";
import type { PagiState, PanelAction, Tab } from "../types";
import { CareTab } from "./CareTab";
import { GrowthTab } from "./GrowthTab";
import { PowersTab } from "./PowersTab";
import { WardrobeTab } from "./WardrobeTab";
import { WordsTab } from "./WordsTab";

interface PanelProps {
  state: PagiState;
  send: (action: PanelAction) => void;
  onClose: () => void;
}

const TABS: readonly Tab[] = ["zorg", "krachten", "kast", "woorden", "groei"];

const tabId = (tab: Tab) => `pagi-tab-${tab}`;
const tabPanelId = (tab: Tab) => `pagi-tabpanel-${tab}`;

function TabContent({ state, send }: Omit<PanelProps, "onClose">) {
  switch (state.tab) {
    case "zorg":
      return <CareTab state={state} send={send} />;
    case "krachten":
      return <PowersTab state={state} />;
    case "kast":
      return <WardrobeTab state={state} send={send} />;
    case "woorden":
      return <WordsTab words={state.words} send={send} />;
    case "groei":
      return <GrowthTab state={state} />;
  }
}

export function Panel({ state, send, onClose }: PanelProps) {
  const tabButtons = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});

  const selectTab = (tab: Tab) => {
    send({ type: "tab_changed", tab });
    tabButtons.current[tab]?.focus();
  };

  const handleTabKey = (event: KeyboardEvent) => {
    const index = TABS.indexOf(state.tab);
    const moves: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: TABS.length - 1,
    };
    const next = moves[event.key];
    if (next === undefined) return;
    event.preventDefault();
    selectTab(TABS[(next + TABS.length) % TABS.length]);
  };

  return (
    <section className="pagi-panel" aria-label={copy.panel.title}>
      <header className="pagi-panel-header">
        <div>
          <h2 className="pagi-name">{copy.panel.title}</h2>
          <p className="pagi-stage">{copy.panel.stage(state.stage)}</p>
        </div>
        <button
          type="button"
          className="pagi-close"
          aria-label={copy.panel.close}
          onClick={onClose}
        >
          <X aria-hidden="true" />
        </button>
      </header>
      <div className="pagi-stats">
        <p className="pagi-chip" data-kind="brokjes">
          {copy.panel.brokjes(state.wordBites)}
        </p>
        <p className="pagi-chip" data-kind="sterren">
          {copy.panel.sterren(state.stars)}
        </p>
      </div>
      {state.sleeping && <p className="pagi-note">{copy.panel.sleepNote}</p>}
      <div
        className="pagi-tabs"
        role="tablist"
        aria-label={copy.panel.tabs}
        onKeyDown={handleTabKey}
      >
        {TABS.map((tab) => (
          <button
            key={tab}
            ref={(button) => {
              tabButtons.current[tab] = button;
            }}
            id={tabId(tab)}
            type="button"
            role="tab"
            className="pagi-tab"
            aria-selected={state.tab === tab}
            aria-controls={tabPanelId(tab)}
            tabIndex={state.tab === tab ? 0 : -1}
            onClick={() => selectTab(tab)}
          >
            {copy.panel.tab(tab, state.profile)}
          </button>
        ))}
      </div>
      <div
        id={tabPanelId(state.tab)}
        className="pagi-tabpanel"
        role="tabpanel"
        aria-labelledby={tabId(state.tab)}
      >
        <TabContent state={state} send={send} />
      </div>
    </section>
  );
}
