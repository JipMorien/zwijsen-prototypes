import { demoMode } from "../demo/demoMode";
import type { Item, Needs, PagiState, Structure } from "./types";

// In TellTale's demo mode every page counts, however fast the presenter clicks.
export const MIN_READ_MS = demoMode ? 0 : 4000;
export const HUNGRY_AT = 50;
export const SLEEP_AVG = 8;
export const BUBBLE_MS = 8000;
export const DAY_DECAY: Needs = {
  food: 25,
  energy: 30,
  joy: 15,
  curiosity: 15,
};
export const FEED_AMOUNT = 20;
export const PET_AMOUNT = 3;
export const READ_ENERGY = 10;
export const FOUND_JOY = 10;
export const PLAY_ENERGY = 10;
export const PLAY_JOY = 15;
export const NEW_GENRE_CURIOSITY = 25;
export const LESSON_STARS = 2;
export const SKILL_AT = 3;
export const LESSONS_TO_GROW = 3;
export const POWERS_TO_GROW = 1;
export const BECKON_PAUSE_MS = 15_000;
export const NEED_MAX = 100;

export const STRUCTURES: readonly Structure[] = [
  "oorzaak",
  "tijd",
  "vergelijk",
  "probleem",
];

export const ITEMS: readonly { id: Item; price: number }[] = [
  { id: "strik", price: 0 },
  { id: "muts", price: 5 },
  { id: "bril", price: 8 },
];

export const SITTING_SIZE = { width: 84, height: 111 };
export const PERCH_OVERLAP = 10;
export const PERCH_INSET = 20;

export const STORAGE_KEY = "pagi-state-v2";

export const INITIAL_STATE: PagiState = {
  needs: { food: 45, energy: 55, joy: 70, curiosity: 30 },
  wordBites: 2,
  stars: 0,
  sleeping: false,
  words: [],
  owned: ["strik"],
  worn: ["strik"],
  lessonsFinished: 0,
  stage: "bladje",
  genres: ["verhaal"],
  skills: { oorzaak: 0, tijd: 0, vergelijk: 0, probleem: 0 },
  powers: [],
  lastScore: null,
  session: { firstTry: 0, total: 0 },
  profile: "standaard",
  panelOpen: false,
  tab: "zorg",
  view: "overview",
  quiet: false,
  pageOpenedAt: null,
  question: null,
  lastBeckonAt: null,
};
