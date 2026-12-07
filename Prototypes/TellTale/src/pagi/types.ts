export type View = "overview" | "reading" | "toets";

export interface Needs {
  food: number;
  energy: number;
  joy: number;
  curiosity: number;
}

export type Mood = "blij" | "honger" | "slaapt";

export type Animation = "juich" | "groei";

export type Structure = "oorzaak" | "tijd" | "vergelijk" | "probleem";

export type Item = "strik" | "muts" | "bril";

export type Stage = "bladje" | "boekling";

export type Profile = "standaard" | "hulp" | "uitdaging" | "verzamelaar";

export type Tab = "zorg" | "krachten" | "kast" | "woorden" | "groei";

export interface Score {
  firstTry: number;
  total: number;
}

export interface OpenQuestion {
  structure: Structure;
  missed: boolean;
}

export interface PagiState {
  needs: Needs;
  wordBites: number;
  stars: number;
  sleeping: boolean;
  words: string[];
  owned: Item[];
  worn: Item[];
  lessonsFinished: number;
  stage: Stage;
  genres: string[];
  skills: Record<Structure, number>;
  powers: Structure[];
  lastScore: Score | null;
  session: Score;
  profile: Profile;
  panelOpen: boolean;
  tab: Tab;
  view: View;
  quiet: boolean;
  pageOpenedAt: number | null;
  question: OpenQuestion | null;
  lastBeckonAt: number | null;
}

export type SavedState = Pick<
  PagiState,
  | "needs"
  | "wordBites"
  | "stars"
  | "sleeping"
  | "words"
  | "owned"
  | "worn"
  | "lessonsFinished"
  | "stage"
  | "genres"
  | "skills"
  | "powers"
  | "lastScore"
  | "session"
>;

export type PagiEvent =
  | { type: "view_changed"; view: View }
  | { type: "lesson_started"; genre: string }
  | { type: "page_opened" }
  | { type: "page_read" }
  | { type: "word_tapped"; word: string }
  | {
      type: "structure_question";
      question: string;
      signal: string;
      structure: Structure;
    }
  | { type: "evidence_found"; signal: string; structure: Structure }
  | { type: "evidence_missed"; signal: string; structure: Structure }
  | { type: "lesson_finished" }
  | { type: "profile_set"; profile: Profile }
  | { type: "quiet"; on: boolean }
  // Story moments, sent by TellTale.
  | { type: "story_started"; name: string }
  | { type: "story_detour" }
  | { type: "puzzle_solved" }
  | { type: "secret_ending" }
  | { type: "demo_day" }
  | { type: "demo_reset" };

export type PanelAction =
  | { type: "feed" }
  | { type: "pet" }
  | { type: "play" }
  | { type: "word_chosen"; word: string }
  | { type: "item_chosen"; item: Item }
  | { type: "tab_changed"; tab: Tab }
  | { type: "panel_changed"; open: boolean };

export type PagiAction = PagiEvent | PanelAction;

export type PagiEventPayload<T extends PagiEvent["type"]> = Omit<
  Extract<PagiEvent, { type: T }>,
  "type"
>;

export interface PagiApi {
  emit<T extends PagiEvent["type"]>(
    type: T,
    payload?: PagiEventPayload<T>,
  ): void;
}

export interface PagiResult {
  state: PagiState;
  say?: string;
  animation?: Animation;
}
