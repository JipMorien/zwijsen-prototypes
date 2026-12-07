import { INITIAL_STATE, ITEMS, STORAGE_KEY, STRUCTURES } from "./config";
import type {
  Item,
  Needs,
  PagiState,
  Profile,
  SavedState,
  Score,
  Stage,
  Structure,
} from "./types";

export interface PagiStorage {
  load(): SavedState | null;
  save(state: SavedState): void;
}

const ITEM_IDS: readonly Item[] = ITEMS.map(({ id }) => id);
const STAGES: readonly Stage[] = ["bladje", "boekling"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isNeeds(value: unknown): value is Needs {
  return (
    isRecord(value) &&
    isCount(value.food) &&
    isCount(value.energy) &&
    isCount(value.joy) &&
    isCount(value.curiosity)
  );
}

function isScore(value: unknown): value is Score {
  return isRecord(value) && isCount(value.firstTry) && isCount(value.total);
}

function isListOf<T>(options: readonly T[], value: unknown): value is T[] {
  return (
    Array.isArray(value) &&
    value.every((entry) => options.some((option) => option === entry))
  );
}

function isTextList(value: unknown): value is string[] {
  return (
    Array.isArray(value) && value.every((entry) => typeof entry === "string")
  );
}

function isSkills(value: unknown): value is Record<Structure, number> {
  return (
    isRecord(value) &&
    STRUCTURES.every((structure) => isCount(value[structure]))
  );
}

function isSavedState(value: unknown): value is SavedState {
  return (
    isRecord(value) &&
    isNeeds(value.needs) &&
    isCount(value.wordBites) &&
    isCount(value.stars) &&
    typeof value.sleeping === "boolean" &&
    isTextList(value.words) &&
    isListOf(ITEM_IDS, value.owned) &&
    isListOf(ITEM_IDS, value.worn) &&
    isCount(value.lessonsFinished) &&
    STAGES.some((stage) => stage === value.stage) &&
    isTextList(value.genres) &&
    isSkills(value.skills) &&
    isListOf(STRUCTURES, value.powers) &&
    (value.lastScore === null || isScore(value.lastScore)) &&
    isScore(value.session)
  );
}

export function createLocalStorage(key: string): PagiStorage {
  return {
    load() {
      try {
        const raw = window.localStorage.getItem(key);
        if (raw === null) return null;
        const parsed: unknown = JSON.parse(raw);
        return isSavedState(parsed) ? parsed : null;
      } catch {
        return null;
      }
    },
    save(state) {
      try {
        window.localStorage.setItem(key, JSON.stringify(state));
      } catch {
        // Storage full or blocked: Pagi simply forgets, nothing breaks.
      }
    },
  };
}

export const localStorageAdapter = createLocalStorage(STORAGE_KEY);

export function toSavedState(state: PagiState): SavedState {
  const {
    needs,
    wordBites,
    stars,
    sleeping,
    words,
    owned,
    worn,
    lessonsFinished,
    stage,
    genres,
    skills,
    powers,
    lastScore,
    session,
  } = state;
  return {
    needs,
    wordBites,
    stars,
    sleeping,
    words,
    owned,
    worn,
    lessonsFinished,
    stage,
    genres,
    skills,
    powers,
    lastScore,
    session,
  };
}

export function restoreState(
  saved: SavedState | null,
  profile: Profile = INITIAL_STATE.profile,
): PagiState {
  return { ...INITIAL_STATE, ...saved, profile };
}
