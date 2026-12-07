import { STRUCTURES } from "./config";
import type { PagiApi, PagiEvent, Profile, Structure, View } from "./types";

const EVENT_NAME = "pagi";
const VIEWS: readonly View[] = ["overview", "reading", "toets"];
const PROFILES: readonly Profile[] = [
  "standaard",
  "hulp",
  "uitdaging",
  "verzamelaar",
];

declare global {
  interface Window {
    Pagi?: PagiApi;
  }
}

export const emitPagiEvent: PagiApi["emit"] = (type, payload) => {
  const detail = JSON.stringify({ type, ...payload });
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail }));
};

function readDetail(detail: unknown): unknown {
  if (typeof detail !== "string") return detail;
  try {
    return JSON.parse(detail);
  } catch {
    return null;
  }
}

function isOneOf<T>(options: readonly T[], value: unknown): value is T {
  return options.some((option) => option === value);
}

function textField(value: object, key: string): string | null {
  const field: unknown = key in value ? Reflect.get(value, key) : undefined;
  return typeof field === "string" && field.trim() !== "" ? field : null;
}

function structureField(value: object): Structure | null {
  const field: unknown = "structure" in value ? value.structure : undefined;
  return isOneOf(STRUCTURES, field) ? field : null;
}

function parsePagiEvent(detail: unknown): PagiEvent | null {
  const value = readDetail(detail);
  if (typeof value !== "object" || value === null || !("type" in value)) {
    return null;
  }
  const signal = textField(value, "signal");
  const structure = structureField(value);
  switch (value.type) {
    case "view_changed":
      return "view" in value && isOneOf(VIEWS, value.view)
        ? { type: "view_changed", view: value.view }
        : null;
    case "lesson_started": {
      const genre = textField(value, "genre");
      return genre ? { type: "lesson_started", genre } : null;
    }
    case "page_opened":
    case "page_read":
    case "lesson_finished":
    case "demo_day":
    case "demo_reset":
      return { type: value.type };
    case "word_tapped": {
      const word = textField(value, "word");
      return word ? { type: "word_tapped", word } : null;
    }
    case "structure_question": {
      const question = textField(value, "question");
      return question && signal && structure
        ? { type: "structure_question", question, signal, structure }
        : null;
    }
    // TellTale proves with a whole sentence, so it sends no signal word: an empty signal is fine.
    case "evidence_found":
    case "evidence_missed":
      return structure
        ? { type: value.type, signal: signal ?? "", structure }
        : null;
    case "story_started": {
      const name = textField(value, "name");
      return name ? { type: "story_started", name } : null;
    }
    case "story_detour":
    case "puzzle_solved":
    case "secret_ending":
      return { type: value.type };
    case "profile_set":
      return "profile" in value && isOneOf(PROFILES, value.profile)
        ? { type: "profile_set", profile: value.profile }
        : null;
    case "quiet":
      return "on" in value && typeof value.on === "boolean"
        ? { type: "quiet", on: value.on }
        : null;
    default:
      return null;
  }
}

export function listenForPagiEvents(
  onEvent: (event: PagiEvent) => void,
): () => void {
  const handleEvent = (event: Event) => {
    if (!(event instanceof CustomEvent)) return;
    const pagiEvent = parsePagiEvent(event.detail);
    if (pagiEvent) onEvent(pagiEvent);
  };
  window.addEventListener(EVENT_NAME, handleEvent);
  return () => window.removeEventListener(EVENT_NAME, handleEvent);
}
