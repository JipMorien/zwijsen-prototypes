import { expect, type Page } from "@playwright/test";
import { demoText, lessons, plainText, pupils } from "../src/demo/content";
import { MIN_READ_MS } from "../src/pagi/config";
import { copy } from "../src/pagi/copy";

export const READING_MARGIN_MS = 300;

export function avatar(page: Page) {
  return page.getByRole("button", { name: copy.panel.open });
}

export function panel(page: Page) {
  return page.getByRole("region", { name: copy.panel.title });
}

export function lessonById(id: string) {
  const lesson = lessons.find((candidate) => candidate.id === id);
  if (!lesson) throw new Error(`No lesson with id ${id}`);
  return lesson;
}

export function sentence(page: Page, id: string) {
  const match = lessons
    .flatMap((lesson) => lesson.pages.flat())
    .find(([sentenceId]) => sentenceId === id);
  if (!match) throw new Error(`No sentence with id ${id} in the lessons`);
  return page.getByRole("button", { name: plainText(match[1]), exact: true });
}

export async function clickButton(page: Page, name: string) {
  await page.getByRole("button", { name, exact: true }).click();
}

export async function logIn(page: Page, pupilId: string) {
  const pupil = pupils.find((candidate) => candidate.id === pupilId);
  if (!pupil) throw new Error(`No pupil with id ${pupilId}`);
  await page
    .getByRole("button", { name: new RegExp(`^${pupil.name} `) })
    .click();
  await expect(avatar(page)).toBeVisible();
}

export async function startLesson(page: Page, lessonId: string) {
  const lesson = lessonById(lessonId);
  await page
    .getByRole("button", { name: `${demoText.startLesson}: ${lesson.title}` })
    .click();
}

export async function readWholeLesson(page: Page, lessonId: string) {
  const lesson = lessonById(lessonId);
  for (let pageNumber = 1; pageNumber <= lesson.pages.length; pageNumber++) {
    await page.clock.runFor(MIN_READ_MS + READING_MARGIN_MS);
    const isLastPage = pageNumber === lesson.pages.length;
    await clickButton(page, isLastPage ? demoText.toSearch : demoText.nextPage);
  }
}

export async function answerAllQuestions(page: Page, lessonId: string) {
  const lesson = lessonById(lessonId);
  for (const [index, question] of lesson.questions.entries()) {
    await sentence(page, question.answer).click();
    const isLast = index === lesson.questions.length - 1;
    await clickButton(
      page,
      isLast ? demoText.finishLesson : demoText.nextQuestion,
    );
  }
}

export async function openTab(page: Page, name: string) {
  await panel(page).getByRole("tab", { name }).click();
}
