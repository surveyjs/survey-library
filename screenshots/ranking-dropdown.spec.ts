import { frameworks, url, initSurvey, compareScreenshot, baseTest as test } from "../e2e/helper";

const title = "Ranking Rank Dropdown Screenshot";

const choices = ["Orange soda", "Ginger ale", "Lemon-lime soda", "Cola", "Cherry soda"];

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

      await page.getByRole("combobox", { name: "Rank for Cola" }).selectOption("1");
      await compareScreenshot(page, ".sd-question", "question-ranking-rank-dropdown-answered.png");

      await page.getByRole("combobox", { name: "Rank for Cola" }).focus();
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

    test("Check ranking rank dropdown selectToRankEnabled", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, {
        showQuestionNumbers: false,
        elements: [{ type: "ranking", name: "q1", rankDropdownEnabled: true, selectToRankEnabled: true, choices, defaultValue: ["Cola", "Ginger ale"] }]
      });
      await compareScreenshot(page, ".sd-question", "question-ranking-rank-dropdown-select-to-rank.png");
    });
  });
});
