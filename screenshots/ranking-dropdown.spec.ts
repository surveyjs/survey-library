import type { Page } from "@playwright/test";
import { frameworks, url, initSurvey, compareScreenshot, resetFocusToBody, baseTest as test } from "../e2e/helper";

const title = "Ranking Rank Dropdown Screenshot";

const choices = ["Orange soda", "Ginger ale", "Lemon-lime soda", "Cola", "Cherry soda"];

const rankButton = (page: Page, text: string) => page.getByRole("button", { name: `Rank for ${text}`, exact: true });
const rankListItem = (page: Page, rank: string) =>
  page.locator(".sv-popup__container").filter({ visible: true }).getByRole("menuitemradio", { name: rank, exact: true });

frameworks.forEach(framework => {
  test.describe(`${framework} ${title}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`${url}${framework}`);
    });

    test("Check ranking rank dropdown", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, {
        showQuestionNumbers: false,
        elements: [{ type: "ranking", name: "q1", title: "Rank these soft drinks", rankDropdownEnabled: true, choices }]
      });
      await compareScreenshot(page, ".sd-question", "question-ranking-rank-dropdown-empty.png");

      await rankButton(page, "Cola").click();
      await rankListItem(page, "1").waitFor({ state: "visible" });
      await compareScreenshot(page, ".sv-popup__container", "question-ranking-rank-dropdown-list.png");

      await rankListItem(page, "1").click();
      await rankListItem(page, "1").waitFor({ state: "hidden" });
      // The pointer stays over an item after the pick: move it away, so no item shows the hover fill
      await page.mouse.move(0, 0);
      await resetFocusToBody(page);
      await compareScreenshot(page, ".sd-question", "question-ranking-rank-dropdown-answered.png");

      // Keyboard focus on an item: the focus ring on its rank button and the arrows icon in place of the handle
      await page.locator(".sv-ranking-item", { hasText: "Ginger ale" }).focus();
      await page.keyboard.press("Shift");
      await compareScreenshot(page, ".sd-question", "question-ranking-rank-dropdown-focused.png");
    });

    test("Check ranking rank dropdown narrow and readonly", async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 800 });
      await initSurvey(page, framework, {
        showQuestionNumbers: false,
        elements: [{ type: "ranking", name: "q1", title: "Rank these soft drinks", rankDropdownEnabled: true, choices, defaultValue: choices }]
      });
      await compareScreenshot(page, ".sd-question", "question-ranking-rank-dropdown-narrow.png");

      await page.evaluate(() => { (window as any).survey.getQuestionByName("q1").readOnly = true; });
      await compareScreenshot(page, ".sd-question", "question-ranking-rank-dropdown-readonly.png");
    });

    test("Check ranking rank dropdown error", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, {
        showQuestionNumbers: false,
        elements: [{ type: "ranking", name: "q1", title: "Rank these soft drinks", rankDropdownEnabled: true, isRequired: true, choices }]
      });
      await page.evaluate(() => { (window as any).survey.validate(true); });
      await resetFocusToBody(page);
      await compareScreenshot(page, ".sd-question", "question-ranking-rank-dropdown-error.png");
    });

    test("Check ranking rank dropdown selectToRankEnabled", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, {
        showQuestionNumbers: false,
        elements: [{ type: "ranking", name: "q1", rankDropdownEnabled: true, selectToRankEnabled: true, choices, defaultValue: ["Cola", "Ginger ale"] }]
      });
      await compareScreenshot(page, ".sd-question", "question-ranking-rank-dropdown-select-to-rank.png");

      // The selection limit is reached: the "+" of the unranked items is blocked
      await page.evaluate(() => { (window as any).survey.getQuestionByName("q1").maxSelectedChoices = 2; });
      await compareScreenshot(page, ".sd-question", "question-ranking-rank-dropdown-select-to-rank-limit.png");
    });
  });
});
