import { frameworks, url, initSurvey, compareScreenshot, baseTest as test } from "../e2e/helper";
import { expect } from "@playwright/test";

const title = "TOC Screenshot";

frameworks.forEach((framework) => {
  test.describe(title + " - " + framework, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`${url}${framework}`);
    });
    test("Check TOC on the first page after start", async ({ page }) => {
      await page.setViewportSize({ width: 1000, height: 800 });
      await initSurvey(page, framework, {
        "title": "Survey",
        "pages": [
          { name: "page1", elements: [{ name: "q1", type: "html" }] },
          { name: "page2", elements: [{ name: "q2", type: "text" }] },
        ],
        "showTOC": true,
        "firstPageIsStartPage": true,
        "headerView": "advanced",
        "widthMode": "static",
      });
      const start = page.locator(".sd-navigation__start-btn");
      await start.click();
      const toc = page.locator(".sv_progress-toc");
      const tocBox = await toc.boundingBox();
      await expect(tocBox?.height).toBeGreaterThan(300);
      await compareScreenshot(page, ".sv_progress-toc", "toc-first-page-after-start.png");
    });
    test("Check TOC with the preview item", async ({ page }) => {
      await page.setViewportSize({ width: 1200, height: 900 });
      await initSurvey(page, framework, {
        "title": "Survey",
        "pages": [
          { name: "page1", elements: [{ name: "q1", type: "text", defaultValue: "Answer 1" }] },
          { name: "page2", elements: [{ name: "q2", type: "text", defaultValue: "Answer 2" }] },
        ],
        "showTOC": true,
        "showPreviewBeforeComplete": true,
        "showPreviewInNavigation": true,
      });
      await page.locator(".sv_progress-toc .sv-list__item").filter({ hasText: "Preview" }).click();
      await expect(page.locator(".sv_progress-toc .sv-list__item--selected")).toContainText("Preview");
      await compareScreenshot(page, ".sv_progress-toc", "toc-preview.png");
    });
  });
});