import { describe, expect, it } from "vitest";
import {
  BECKON_PAUSE_MS,
  INITIAL_STATE,
  ITEMS,
  LESSON_STARS,
  MIN_READ_MS,
  NEED_MAX,
  NEW_GENRE_CURIOSITY,
  PLAY_ENERGY,
  PLAY_JOY,
  READ_ENERGY,
  SKILL_AT,
} from "./config";
import { copy } from "./copy";
import { moodOf, reducer, wantsToBeckon } from "./reducer";
import type { PagiAction, PagiState, Structure } from "./types";

const START = 1_000_000;

function run(actions: PagiAction[], state = INITIAL_STATE): PagiState {
  return actions.reduce(
    (current, action) => reducer(current, action, START).state,
    state,
  );
}

function repeat(action: PagiAction, times: number): PagiAction[] {
  return Array.from({ length: times }, () => action);
}

function readPageAfter(state: PagiState, readingMs: number): PagiState {
  const opened = reducer(state, { type: "page_opened" }, START).state;
  return reducer(opened, { type: "page_read" }, START + readingMs).state;
}

function asleepState(): PagiState {
  return run(repeat({ type: "demo_day" }, 4));
}

function question(structure: Structure): PagiAction {
  return {
    type: "structure_question",
    question: "Waarom?",
    signal: "omdat",
    structure,
  };
}

function found(structure: Structure): PagiAction {
  return { type: "evidence_found", signal: "omdat", structure };
}

function missed(structure: Structure): PagiAction {
  return { type: "evidence_missed", signal: "omdat", structure };
}

describe("reading", () => {
  it("gives nothing for a page read too early", () => {
    const state = readPageAfter(INITIAL_STATE, MIN_READ_MS - 1);
    expect(state.wordBites).toBe(INITIAL_STATE.wordBites);
    expect(state.needs).toEqual(INITIAL_STATE.needs);
  });

  it("gives one word bite and energy for a page read in time", () => {
    const state = readPageAfter(INITIAL_STATE, MIN_READ_MS);
    expect(state.wordBites).toBe(INITIAL_STATE.wordBites + 1);
    expect(state.needs.energy).toBe(INITIAL_STATE.needs.energy + READ_ENERGY);
  });

  it("makes Pagi curious about a new kind of text, once", () => {
    const state = run(
      repeat({ type: "lesson_started", genre: "informatief" }, 2),
    );
    expect(state.genres).toContain("informatief");
    expect(state.needs.curiosity).toBe(
      INITIAL_STATE.needs.curiosity + NEW_GENRE_CURIOSITY,
    );
  });

  it("keeps each tapped word once", () => {
    const state = run(repeat({ type: "word_tapped", word: "roestig" }, 2));
    expect(state.words).toEqual(["roestig"]);
  });
});

describe("speurtocht", () => {
  it("gives one star and counts the structure for found evidence", () => {
    const state = run([question("oorzaak"), found("oorzaak")]);
    expect(state.stars).toBe(INITIAL_STATE.stars + 1);
    expect(state.skills.oorzaak).toBe(1);
    expect(state.session).toEqual({ firstTry: 1, total: 1 });
  });

  it("takes nothing away for missed evidence, but it no longer counts as first try", () => {
    const afterMiss = run([question("tijd"), missed("tijd")]);
    expect(afterMiss.stars).toBe(INITIAL_STATE.stars);
    expect(afterMiss.needs).toEqual(INITIAL_STATE.needs);
    const afterFind = run([found("tijd")], afterMiss);
    expect(afterFind.session).toEqual({ firstTry: 0, total: 1 });
  });

  it("gives a tip in the question for a pupil who gets extra help", () => {
    const helped = { ...INITIAL_STATE, profile: "hulp" as const };
    const result = reducer(helped, question("oorzaak"), START);
    expect(result.say).toContain("Tip:");
  });

  it("unlocks a reading power after finding a structure often enough", () => {
    const actions = repeat(found("oorzaak"), SKILL_AT);
    const state = run(actions);
    expect(state.powers).toEqual(["oorzaak"]);
    const last = reducer(run(actions.slice(1)), found("oorzaak"), START);
    expect(last.animation).toBe("groei");
  });
});

describe("after a lesson", () => {
  it("compares the pupil only with their own previous lesson", () => {
    const firstLesson = run([
      question("oorzaak"),
      missed("oorzaak"),
      found("oorzaak"),
      { type: "lesson_finished" },
    ]);
    expect(firstLesson.lastScore).toEqual({ firstTry: 0, total: 1 });

    const second = reducer(
      run([question("tijd"), found("tijd")], firstLesson),
      { type: "lesson_finished" },
      START,
    );
    expect(second.say).toContain("Je wordt beter!");
    expect(second.state.lastScore).toEqual({ firstTry: 1, total: 1 });
    expect(second.state.session).toEqual({ firstTry: 0, total: 0 });
  });

  it("gives bonus stars for a finished lesson", () => {
    const state = run([{ type: "lesson_finished" }]);
    expect(state.stars).toBe(INITIAL_STATE.stars + LESSON_STARS);
  });

  it("grows after three lessons", () => {
    const twoLessons = run(repeat({ type: "lesson_finished" }, 2));
    expect(twoLessons.stage).toBe("bladje");
    expect(run([{ type: "lesson_finished" }], twoLessons).stage).toBe(
      "boekling",
    );
  });

  it("grows sooner when the pupil earns a reading power", () => {
    const state = run([
      ...repeat(found("oorzaak"), SKILL_AT),
      { type: "lesson_finished" },
    ]);
    expect(state.stage).toBe("boekling");
  });
});

describe("beckoning", () => {
  it("beckons from the overview when hungry, but not again right away", () => {
    const hungry = { ...INITIAL_STATE, view: "reading" as const };
    const first = reducer(
      hungry,
      { type: "view_changed", view: "overview" },
      START,
    );
    expect(first.say).toBe(copy.beckon);
    expect(wantsToBeckon(first.state)).toBe(true);

    const soon = reducer(
      first.state,
      { type: "view_changed", view: "overview" },
      START + BECKON_PAUSE_MS - 1,
    );
    expect(soon.say).toBeUndefined();
  });

  it("does not beckon when fed or asleep", () => {
    const fed = {
      ...INITIAL_STATE,
      needs: { ...INITIAL_STATE.needs, food: 80 },
    };
    expect(wantsToBeckon(fed)).toBe(false);
    expect(wantsToBeckon({ ...asleepState(), view: "overview" })).toBe(false);
  });
});

describe("care", () => {
  it("changes nothing when feeding without word bites", () => {
    const withoutBites = { ...INITIAL_STATE, wordBites: 0 };
    expect(run([{ type: "feed" }], withoutBites)).toEqual(withoutBites);
  });

  it("plays a word game that costs energy and gives joy", () => {
    const state = run([{ type: "play" }]);
    expect(state.needs.energy).toBe(INITIAL_STATE.needs.energy - PLAY_ENERGY);
    expect(state.needs.joy).toBe(INITIAL_STATE.needs.joy + PLAY_JOY);
  });

  it("does not play when Pagi is too tired", () => {
    const tired = {
      ...INITIAL_STATE,
      needs: { ...INITIAL_STATE.needs, energy: 5 },
    };
    expect(run([{ type: "play" }], tired)).toEqual(tired);
  });

  it("puts Pagi to sleep after a few school days", () => {
    const state = asleepState();
    expect(state.sleeping).toBe(true);
    expect(moodOf(state)).toBe("slaapt");
  });

  it("wakes Pagi when a page is read", () => {
    const state = readPageAfter(asleepState(), MIN_READ_MS);
    expect(state.sleeping).toBe(false);
  });

  it("changes nothing when feeding while asleep", () => {
    const asleep = asleepState();
    expect(run([{ type: "feed" }], asleep)).toEqual(asleep);
  });

  it("keeps every need between 0 and 100", () => {
    const pampered = run(
      [...repeat({ type: "feed" }, 10), ...repeat({ type: "pet" }, 20)],
      { ...INITIAL_STATE, wordBites: 10 },
    );
    expect(pampered.needs.food).toBe(NEED_MAX);
    expect(pampered.needs.joy).toBe(NEED_MAX);

    const neglected = run(repeat({ type: "demo_day" }, 10));
    expect(Object.values(neglected.needs)).toEqual([0, 0, 0, 0]);
  });
});

describe("wardrobe", () => {
  const muts = ITEMS.find(({ id }) => id === "muts");

  it("does not sell an item the pupil cannot pay for", () => {
    expect(run([{ type: "item_chosen", item: "muts" }])).toEqual(INITIAL_STATE);
  });

  it("buys an item with stars and puts it on", () => {
    const rich = { ...INITIAL_STATE, stars: 10 };
    const state = run([{ type: "item_chosen", item: "muts" }], rich);
    expect(state.stars).toBe(10 - (muts?.price ?? 0));
    expect(state.owned).toContain("muts");
    expect(state.worn).toContain("muts");
  });

  it("takes an owned item off and on again for free", () => {
    const off = run([{ type: "item_chosen", item: "strik" }]);
    expect(off.worn).not.toContain("strik");
    const on = run([{ type: "item_chosen", item: "strik" }], off);
    expect(on.worn).toContain("strik");
    expect(on.stars).toBe(INITIAL_STATE.stars);
  });
});

describe("TellTale", () => {
  it("greets the reader by name when a story starts, and changes nothing", () => {
    const result = reducer(
      INITIAL_STATE,
      { type: "story_started", name: "Jip" },
      START,
    );
    expect(result.say).toContain("Jip");
    expect(result.state).toEqual(INITIAL_STATE);
  });

  it("only encourages after a detour: nothing is lost", () => {
    const result = reducer(INITIAL_STATE, { type: "story_detour" }, START);
    expect(result.say).toBeDefined();
    expect(result.state).toEqual(INITIAL_STATE);
  });

  it("cheers for a solved puzzle without giving a star", () => {
    const result = reducer(INITIAL_STATE, { type: "puzzle_solved" }, START);
    expect(result.animation).toBe("juich");
    expect(result.state.stars).toBe(INITIAL_STATE.stars);
  });

  it("gives a star for the secret ending", () => {
    expect(run([{ type: "secret_ending" }]).stars).toBe(
      INITIAL_STATE.stars + 1,
    );
  });

  it("counts a missed proof without an open question in the lesson score", () => {
    const state = run([
      { type: "evidence_missed", signal: "", structure: "tijd" },
      { type: "evidence_found", signal: "", structure: "oorzaak" },
    ]);
    expect(state.session).toEqual({ firstTry: 1, total: 2 });
  });
});
