import { expect, test, type Page } from "@playwright/test";
import { demoText } from "../src/demo/content";
import { FEED_AMOUNT, INITIAL_STATE, MIN_READ_MS } from "../src/pagi/config";
import { copy } from "../src/pagi/copy";
import {
  avatar,
  clickButton,
  lessonById,
  logIn,
  panel,
  READING_MARGIN_MS,
  sentence,
  startLesson,
} from "./helpers";

interface Expected {
  wordBites: number;
  stars: number;
  food: number;
}

async function expectPanelShows(page: Page, expected: Expected) {
  await expect(
    panel(page).getByText(copy.panel.brokjes(expected.wordBites), {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    panel(page).getByText(copy.panel.sterren(expected.stars), { exact: true }),
  ).toBeVisible();
  await expect(
    panel(page).getByRole("progressbar", { name: copy.panel.honger }),
  ).toHaveJSProperty("value", expected.food);
}

async function expectPagi(page: Page, expected: Expected) {
  await avatar(page).click();
  await expectPanelShows(page, expected);
  await page.keyboard.press("Escape");
  await expect(panel(page)).toBeHidden();
}

test("reading, searching, feeding and a toets", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.clock.install();

  const lesson = lessonById("sleutel");
  const start = {
    wordBites: INITIAL_STATE.wordBites,
    stars: INITIAL_STATE.stars,
    food: INITIAL_STATE.needs.food,
  };
  await page.goto("/");
  await logIn(page, "sem");
  await expectPagi(page, start);

  await startLesson(page, lesson.id);
  await clickButton(page, demoText.nextPage);
  await expectPagi(page, start);

  await clickButton(page, demoText.backToLessons);
  await startLesson(page, lesson.id);
  for (let pageNumber = 1; pageNumber <= lesson.pages.length; pageNumber++) {
    await page.clock.runFor(MIN_READ_MS + READING_MARGIN_MS);
    const isLastPage = pageNumber === lesson.pages.length;
    await clickButton(page, isLastPage ? demoText.toSearch : demoText.nextPage);
  }
  const afterReading = {
    ...start,
    wordBites: start.wordBites + lesson.pages.length,
  };
  await expectPagi(page, afterReading);

  const [causeQuestion, ...otherQuestions] = lesson.questions;
  await sentence(page, "s1").click();
  await expect(sentence(page, "s1")).toHaveAttribute("data-state", "missed");
  await expectPagi(page, afterReading);

  await sentence(page, causeQuestion.answer).click();
  await expect(sentence(page, causeQuestion.answer)).toHaveAttribute(
    "data-state",
    "found",
  );
  await expectPagi(page, { ...afterReading, stars: 1 });

  for (const question of otherQuestions) {
    await clickButton(page, demoText.nextQuestion);
    await sentence(page, question.answer).click();
  }
  await clickButton(page, demoText.finishLesson);
  const afterLesson = { ...afterReading, stars: lesson.questions.length + 2 };
  await expectPagi(page, afterLesson);

  await avatar(page).click();
  await panel(page).getByRole("button", { name: copy.panel.feed }).click();
  await expectPanelShows(page, {
    ...afterLesson,
    wordBites: afterLesson.wordBites - 1,
    food: afterLesson.food + FEED_AMOUNT,
  });
  await page.keyboard.press("Escape");

  await clickButton(page, demoText.startToets);
  await expect(avatar(page)).toBeHidden();
  await page.getByRole("radio").first().check();
  await clickButton(page, demoText.submitToets);
  await expect(avatar(page)).toBeVisible();

  expect(pageErrors).toEqual([]);
});
