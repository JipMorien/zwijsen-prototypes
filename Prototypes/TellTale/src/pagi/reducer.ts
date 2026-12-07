import {
  BECKON_PAUSE_MS,
  DAY_DECAY,
  FEED_AMOUNT,
  FOUND_JOY,
  HUNGRY_AT,
  INITIAL_STATE,
  ITEMS,
  LESSON_STARS,
  LESSONS_TO_GROW,
  MIN_READ_MS,
  NEED_MAX,
  NEW_GENRE_CURIOSITY,
  PET_AMOUNT,
  PLAY_ENERGY,
  PLAY_JOY,
  POWERS_TO_GROW,
  READ_ENERGY,
  SKILL_AT,
  SLEEP_AVG,
} from "./config";
import { copy } from "./copy";
import type {
  Item,
  Mood,
  Needs,
  PagiAction,
  PagiResult,
  PagiState,
  Structure,
} from "./types";

function clampNeed(value: number): number {
  return Math.min(NEED_MAX, Math.max(0, value));
}

function averageNeed(needs: Needs): number {
  const values = Object.values(needs);
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function changeNeed(
  state: PagiState,
  need: keyof Needs,
  amount: number,
): Needs {
  return { ...state.needs, [need]: clampNeed(state.needs[need] + amount) };
}

export function moodOf(state: PagiState): Mood {
  if (state.sleeping) return "slaapt";
  if (state.needs.food < HUNGRY_AT) return "honger";
  return "blij";
}

export function wantsToBeckon(state: PagiState): boolean {
  return (
    state.view === "overview" &&
    !state.sleeping &&
    !state.panelOpen &&
    state.needs.food < HUNGRY_AT
  );
}

function changeView(
  state: PagiState,
  view: PagiState["view"],
  now: number,
): PagiResult {
  const next = { ...state, view };
  const pausedEnough =
    state.lastBeckonAt === null || now - state.lastBeckonAt >= BECKON_PAUSE_MS;
  if (!wantsToBeckon(next) || !pausedEnough) return { state: next };
  return { state: { ...next, lastBeckonAt: now }, say: copy.beckon };
}

function startLesson(state: PagiState, genre: string): PagiResult {
  if (!state.genres.includes(genre)) {
    return {
      state: {
        ...state,
        genres: [...state.genres, genre],
        needs: changeNeed(state, "curiosity", NEW_GENRE_CURIOSITY),
      },
      say: copy.newGenre,
    };
  }
  return { state, say: state.sleeping ? undefined : copy.readAlong };
}

function readPage(state: PagiState, now: number): PagiResult {
  const readLongEnough =
    state.pageOpenedAt !== null && now - state.pageOpenedAt >= MIN_READ_MS;
  if (!readLongEnough) return { state, say: copy.tooFast };

  return {
    state: {
      ...state,
      wordBites: state.wordBites + 1,
      needs: changeNeed(state, "energy", READ_ENERGY),
      sleeping: false,
      pageOpenedAt: null,
    },
    say: state.sleeping ? copy.woke : copy.pageRead,
  };
}

function tapWord(state: PagiState, word: string): PagiResult {
  if (state.words.includes(word)) return { state, say: copy.knownWord(word) };
  return {
    state: { ...state, words: [...state.words, word] },
    say: copy.newWord(word),
  };
}

function askQuestion(
  state: PagiState,
  question: string,
  signal: string,
  structure: Structure,
): PagiResult {
  return {
    state: { ...state, question: { structure, missed: false } },
    say: copy.question(question, signal, state.profile),
  };
}

function missEvidence(
  state: PagiState,
  signal: string,
  structure: Structure,
): PagiResult {
  // TellTale asks no question first and gives one try: a miss without an open question still counts.
  const counted: PagiState = state.question
    ? { ...state, question: { ...state.question, missed: true } }
    : {
        ...state,
        session: { ...state.session, total: state.session.total + 1 },
      };
  return { state: counted, say: copy.missed(signal, structure) };
}

function findEvidence(
  state: PagiState,
  signal: string,
  structure: Structure,
): PagiResult {
  const firstTry = !state.question?.missed;
  const found = state.skills[structure] + 1;
  const unlocksPower = found >= SKILL_AT && !state.powers.includes(structure);
  const next: PagiState = {
    ...state,
    stars: state.stars + 1,
    needs: changeNeed(state, "joy", FOUND_JOY),
    skills: { ...state.skills, [structure]: found },
    powers: unlocksPower ? [...state.powers, structure] : state.powers,
    session: {
      firstTry: state.session.firstTry + (firstTry ? 1 : 0),
      total: state.session.total + 1,
    },
    question: null,
  };
  return unlocksPower
    ? {
        state: next,
        say: copy.power(structure, state.profile),
        animation: "groei",
      }
    : { state: next, say: copy.found(signal, structure), animation: "juich" };
}

function finishLesson(state: PagiState, now: number): PagiResult {
  const lessonsFinished = state.lessonsFinished + 1;
  const grows =
    state.stage === "bladje" &&
    (lessonsFinished >= LESSONS_TO_GROW ||
      state.powers.length >= POWERS_TO_GROW);
  const hadQuestions = state.session.total > 0;
  return {
    state: {
      ...state,
      lessonsFinished,
      stars: state.stars + LESSON_STARS,
      stage: grows ? "boekling" : state.stage,
      lastScore: hadQuestions ? state.session : state.lastScore,
      session: { firstTry: 0, total: 0 },
      question: null,
      lastBeckonAt: now,
    },
    say: copy.lessonDone(state.lastScore, state.session, grows),
    animation: grows ? "groei" : undefined,
  };
}

function passSchoolDay(state: PagiState): PagiResult {
  const needsAfterDay: Needs = {
    food: clampNeed(state.needs.food - DAY_DECAY.food),
    energy: clampNeed(state.needs.energy - DAY_DECAY.energy),
    joy: clampNeed(state.needs.joy - DAY_DECAY.joy),
    curiosity: clampNeed(state.needs.curiosity - DAY_DECAY.curiosity),
  };
  if (state.sleeping) {
    return { state: { ...state, needs: needsAfterDay } };
  }
  const fallsAsleep = averageNeed(needsAfterDay) < SLEEP_AVG;
  return {
    state: { ...state, needs: needsAfterDay, sleeping: fallsAsleep },
    say: fallsAsleep ? copy.fellAsleep : copy.dayPassed,
  };
}

function feed(state: PagiState): PagiResult {
  if (state.sleeping) return { state, say: copy.asleep };
  if (state.wordBites === 0) return { state, say: copy.noBrokjes };
  const needs = changeNeed(state, "food", FEED_AMOUNT);
  return {
    state: { ...state, wordBites: state.wordBites - 1, needs },
    say: needs.food === NEED_MAX ? copy.full : copy.fed,
  };
}

function pet(state: PagiState): PagiResult {
  if (state.sleeping) return { state, say: copy.asleep };
  return {
    state: { ...state, needs: changeNeed(state, "joy", PET_AMOUNT) },
    say: copy.pet,
  };
}

function play(state: PagiState, now: number): PagiResult {
  if (state.sleeping) return { state, say: copy.asleep };
  if (state.needs.energy < PLAY_ENERGY) return { state, say: copy.tooTired };
  const word =
    state.words.length > 0 ? state.words[now % state.words.length] : null;
  return {
    state: {
      ...state,
      needs: {
        ...state.needs,
        energy: clampNeed(state.needs.energy - PLAY_ENERGY),
        joy: clampNeed(state.needs.joy + PLAY_JOY),
      },
    },
    say: copy.play(word),
  };
}

function chooseItem(state: PagiState, item: Item): PagiResult {
  const price = ITEMS.find(({ id }) => id === item)?.price ?? 0;
  if (!state.owned.includes(item)) {
    if (state.stars < price) {
      return { state, say: copy.tooExpensive(item, price) };
    }
    return {
      state: {
        ...state,
        stars: state.stars - price,
        owned: [...state.owned, item],
        worn: [...state.worn, item],
      },
      say: copy.bought(item),
    };
  }
  const wearing = state.worn.includes(item);
  return {
    state: {
      ...state,
      worn: wearing
        ? state.worn.filter((wornItem) => wornItem !== item)
        : [...state.worn, item],
    },
    say: wearing ? copy.notWearing : copy.wearing,
  };
}

export function reducer(
  state: PagiState,
  action: PagiAction,
  now: number,
): PagiResult {
  switch (action.type) {
    case "view_changed":
      return changeView(state, action.view, now);
    case "lesson_started":
      return startLesson(state, action.genre);
    case "page_opened":
      return { state: { ...state, pageOpenedAt: now } };
    case "page_read":
      return readPage(state, now);
    case "word_tapped":
      return tapWord(state, action.word);
    case "structure_question":
      return askQuestion(
        state,
        action.question,
        action.signal,
        action.structure,
      );
    case "evidence_found":
      return findEvidence(state, action.signal, action.structure);
    case "evidence_missed":
      return missEvidence(state, action.signal, action.structure);
    case "lesson_finished":
      return finishLesson(state, now);
    case "profile_set":
      return {
        state: { ...state, profile: action.profile },
        say: copy.profile[action.profile],
      };
    case "story_started":
      return {
        state,
        say: state.sleeping ? copy.asleep : copy.storyStarted(action.name),
      };
    case "story_detour":
      return { state, say: copy.detour };
    case "puzzle_solved":
      return {
        state: { ...state, needs: changeNeed(state, "joy", FOUND_JOY) },
        say: copy.puzzleSolved,
        animation: "juich",
      };
    case "secret_ending":
      // Only reachable by reading well: worth an extra star, like found evidence.
      return {
        state: {
          ...state,
          stars: state.stars + 1,
          needs: changeNeed(state, "joy", FOUND_JOY),
        },
        say: copy.secretEnding,
        animation: "juich",
      };
    case "quiet":
      return {
        state: { ...state, quiet: action.on },
        say: action.on ? undefined : copy.quietOff,
      };
    case "demo_day":
      return passSchoolDay(state);
    case "demo_reset":
      return {
        state: {
          ...INITIAL_STATE,
          profile: state.profile,
          view: state.view,
          quiet: state.quiet,
        },
        say: copy.hello,
      };
    case "feed":
      return feed(state);
    case "pet":
      return pet(state);
    case "play":
      return play(state, now);
    case "word_chosen":
      return { state, say: copy.favouriteWord(action.word) };
    case "item_chosen":
      return chooseItem(state, action.item);
    case "tab_changed":
      return { state: { ...state, tab: action.tab } };
    case "panel_changed":
      return { state: { ...state, panelOpen: action.open } };
  }
}
