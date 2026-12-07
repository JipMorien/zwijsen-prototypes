import { useEffect, useRef, useState } from "react";
import {
  createLocalStorage,
  mountPagi,
  type PagiApi,
  type View,
} from "../pagi";
import { demoText, questionText, type Lesson, type Pupil } from "./content";
import { DevBar, type LoggedEvent } from "./DevBar";
import { Login } from "./Login";
import { Overview } from "./Overview";
import { Reader } from "./Reader";
import { Search } from "./Search";
import { Toets } from "./Toets";

type Screen = "overview" | "reading" | "search" | "toets";

const PAGI_VIEW: Record<Screen, View> = {
  overview: "overview",
  reading: "reading",
  search: "reading",
  toets: "toets",
};

const EVENT_LOG_LENGTH = 6;

const storageKey = (pupil: Pupil) => `pagi-demo-${pupil.id}`;

export function App() {
  const [pupil, setPupil] = useState<Pupil | null>(null);
  const [screen, setScreen] = useState<Screen>("overview");
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [finished, setFinished] = useState<Record<string, string[]>>({});
  const [eventLog, setEventLog] = useState<LoggedEvent[]>([]);
  const nextLogId = useRef(0);

  const send: PagiApi["emit"] = (type, payload) => {
    window.Pagi?.emit(type, payload);
    const entry = {
      id: nextLogId.current++,
      type,
      payload: payload && JSON.stringify(payload),
    };
    setEventLog((log) => [entry, ...log].slice(0, EVENT_LOG_LENGTH));
  };

  useEffect(() => {
    if (!pupil) return;
    let unmount: (() => void) | null = null;
    const timer = window.setTimeout(() => {
      unmount = mountPagi({
        storage: createLocalStorage(storageKey(pupil)),
        profile: pupil.profile,
      });
      window.Pagi?.emit("view_changed", { view: "overview" });
    });
    return () => {
      window.clearTimeout(timer);
      unmount?.();
    };
  }, [pupil]);

  const show = (next: Screen) => {
    setScreen(next);
    send("view_changed", { view: PAGI_VIEW[next] });
  };

  const login = (chosen: Pupil) => {
    setScreen("overview");
    setPupil(chosen);
  };

  const logout = () => {
    setPupil(null);
    setLesson(null);
    setScreen("overview");
  };

  if (!pupil) {
    return (
      <>
        <Header />
        <main className="app-main">
          <Login onChoose={login} />
        </main>
      </>
    );
  }

  const openLesson = (chosen: Lesson) => {
    setLesson(chosen);
    show("reading");
    send("lesson_started", { genre: chosen.genre });
    send("page_opened");
  };

  const startSearch = () => {
    if (!lesson) return;
    show("search");
    const [firstQuestion] = lesson.questions;
    send("structure_question", {
      question: questionText(firstQuestion, pupil.profile),
      signal: firstQuestion.signal,
      structure: firstQuestion.structure,
    });
  };

  const finishLesson = () => {
    if (!lesson) return;
    const done = finished[pupil.id] ?? [];
    if (!done.includes(lesson.id)) {
      setFinished({ ...finished, [pupil.id]: [...done, lesson.id] });
    }
    send("lesson_finished");
    show("overview");
  };

  const openToets = () => {
    show("toets");
    send("quiet", { on: true });
  };

  const submitToets = () => {
    show("overview");
    send("quiet", { on: false });
  };

  const reset = () => {
    setFinished({ ...finished, [pupil.id]: [] });
    send("demo_reset");
    show("overview");
  };

  return (
    <>
      <DevBar send={send} onReset={reset} eventLog={eventLog} />
      <Header pupil={pupil} onSwitch={logout} />
      <main className="app-main">
        {screen === "overview" && (
          <Overview
            pupil={pupil}
            finished={finished[pupil.id] ?? []}
            onStartLesson={openLesson}
            onStartToets={openToets}
          />
        )}
        {screen === "reading" && lesson && (
          <Reader
            key={lesson.id}
            lesson={lesson}
            send={send}
            onExit={() => show("overview")}
            onFinished={startSearch}
          />
        )}
        {screen === "search" && lesson && (
          <Search
            key={lesson.id}
            lesson={lesson}
            profile={pupil.profile}
            send={send}
            onDone={finishLesson}
          />
        )}
        {screen === "toets" && <Toets onSubmit={submitToets} />}
      </main>
    </>
  );
}

function Header({ pupil, onSwitch }: { pupil?: Pupil; onSwitch?: () => void }) {
  return (
    <header className="app-header">
      <p className="brand">
        <strong>{demoText.brand}</strong>
        <span>{demoText.brandNote}</span>
      </p>
      <nav className="nav">
        {demoText.nav.map((item, index) => (
          <span key={item} data-current={index === 0 || undefined}>
            {item}
          </span>
        ))}
      </nav>
      {pupil && onSwitch && (
        <p className="pupil">
          <span>{demoText.pupil(pupil)}</span>
          <button type="button" className="link" onClick={onSwitch}>
            {demoText.switchPupil}
          </button>
        </p>
      )}
    </header>
  );
}
