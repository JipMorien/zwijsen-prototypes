import { expect, test } from "@playwright/test";
import { demoText } from "../src/demo/content";
import { SKILL_AT } from "../src/pagi/config";
import { copy } from "../src/pagi/copy";
import {
  answerAllQuestions,
  avatar,
  clickButton,
  logIn,
  openTab,
  panel,
  readWholeLesson,
  startLesson,
} from "./helpers";

test.beforeEach(async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
});

test("beckons from the lesson it wants to read", async ({ page }) => {
  await logIn(page, "sem");
  const recommended = page.locator('[data-pagi-perch="recommend"]');
  await expect(recommended).toContainText("De oude sleutel");
  await expect(page.getByText(copy.beckon)).toBeVisible();
  const pagiBox = await avatar(page).boundingBox();
  const cardBox = await recommended.boundingBox();
  expect(pagiBox && cardBox && pagiBox.y + pagiBox.height).toBeLessThanOrEqual(
    (cardBox?.y ?? 0) + 20,
  );
});

test("keeps tapped words in the word book", async ({ page }) => {
  await logIn(page, "sem");
  await startLesson(page, "sleutel");
  await page.getByRole("button", { name: "roestig", exact: true }).click();
  await expect(page.getByText(copy.newWord("roestig"))).toBeVisible();
  await avatar(page).click();
  await openTab(page, "Woorden");
  await expect(
    panel(page).getByRole("button", { name: "roestig" }),
  ).toBeVisible();
});

test("earns a reading power, grows and buys a hat", async ({ page }) => {
  test.setTimeout(60_000);
  await logIn(page, "sem");
  for (const lessonId of ["sleutel", "vuurtoren"]) {
    await startLesson(page, lessonId);
    await readWholeLesson(page, lessonId);
    await answerAllQuestions(page, lessonId);
  }
  await expect(page.getByText(/Kijk, ik groei/)).toBeVisible();

  await avatar(page).click();
  await expect(panel(page).getByText("Boekling")).toBeVisible();
  await openTab(page, "Krachten");
  await expect(
    panel(page).getByText(copy.panel.powerUnlocked("oorzaak", "standaard")),
  ).toBeVisible();
  await expect(
    panel(page).getByText(copy.panel.skillProgress(2, SKILL_AT)),
  ).toBeVisible();

  await openTab(page, "Kast");
  await panel(page).getByRole("button", { name: /^Muts/ }).click();
  await expect(
    panel(page).getByRole("button", { name: /^Muts/ }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("gives every pupil their own Pagi on the same device", async ({
  page,
}) => {
  await logIn(page, "sem");
  await startLesson(page, "sleutel");
  await readWholeLesson(page, "sleutel");
  await answerAllQuestions(page, "sleutel");
  await avatar(page).click();
  await expect(panel(page).getByText(copy.panel.sterren(6))).toBeVisible();
  await page.keyboard.press("Escape");

  await clickButton(page, demoText.switchPupil);
  await logIn(page, "mo");
  await avatar(page).click();
  await expect(panel(page).getByText(copy.panel.sterren(0))).toBeVisible();
  await expect(panel(page).getByRole("tab", { name: "Kaarten" })).toBeVisible();
  await page.keyboard.press("Escape");

  await clickButton(page, demoText.switchPupil);
  await logIn(page, "sem");
  await avatar(page).click();
  await expect(panel(page).getByText(copy.panel.sterren(6))).toBeVisible();
});

test("gives a pupil who needs help a tip with the question", async ({
  page,
}) => {
  await logIn(page, "daan");
  await startLesson(page, "sleutel");
  await readWholeLesson(page, "sleutel");
  await expect(page.getByText(/Tip: zoek het woord ‘omdat’/)).toBeVisible();
});
