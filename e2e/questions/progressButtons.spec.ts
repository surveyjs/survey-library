import type { Page } from "@playwright/test";
import { frameworks, url, initSurvey, test, expect, getButtonByText } from "../helper";

const title = "progressButtons";

function createNarrowScreenJson(props?: any): any {
  const pages: any[] = [];
  for (let i = 1; i <= 8; i++) {
    pages.push({
      name: "page" + i,
      elements: [{ type: "text", name: "q" + i }]
    });
  }
  return { showProgressBar: true, progressBarLocation: "top", progressBarType: "pages", pages: pages, ...props };
}

async function expectCurrentProgressStepInView(page: Page, stepIndex: number): Promise<void> {
  // Wait for the render: the previous step can be in view while the new one is not current yet
  await expect(page.locator(".sd-progress-buttons [data-page-index='" + stepIndex + "']").first()).toHaveAttribute("aria-selected", "true");
  const container = page.locator(".sd-progress-buttons__list-container").first();
  const current = page.locator(".sd-progress-buttons__list-element--current").first();
  await expect(current).toBeVisible();
  await expect.poll(async () => {
    const containerBox = await container.boundingBox();
    const currentBox = await current.boundingBox();
    if (!containerBox || !currentBox) return false;
    return currentBox.x >= containerBox.x - 1 &&
      currentBox.x + currentBox.width <= containerBox.x + containerBox.width + 1;
  }).toBe(true);
}

frameworks.forEach((framework) => {
  test.describe(`${framework} ${title}`, () => {
    test("check progress buttons", async ({ page }) => {
      await page.goto(`${url}${framework}`);
      const json = {
        pages: [
          {
            name: "page1",
            elements: [{ type: "text", name: "question1" }] },
          {
            name: "page2",
            elements: [{ type: "text", name: "question2" }]
          },
          {
            name: "page3",
            elements: [{ type: "text", name: "question3" }]
          }
        ],
        showProgressBar: true,
        progressBarLocation: "top",
        progressBarType: "pages",
        progressBarShowNavigationText: true
      };
      await initSurvey(page, framework, json);
      await page.locator("[data-name='question1']").hover();
      await page.locator("[title='page3']").click();
      await page.locator("[data-name='question3']").hover();
      await page.locator("[title='page2']").click();
      await page.locator("[data-name='question2']").hover();
    });

    test("current progress step is scrolled into view on a narrow screen", async ({ page }) => {
      await page.goto(`${url}${framework}`);
      await page.setViewportSize({ width: 320, height: 800 });
      await initSurvey(page, framework, createNarrowScreenJson());

      const container = page.locator(".sd-progress-buttons__list-container").first();
      await expect.poll(async () => {
        return await container.evaluate((el: HTMLElement) => el.scrollWidth > el.clientWidth);
      }).toBe(true);

      await expectCurrentProgressStepInView(page, 0);

      for (let i = 2; i <= 8; i++) {
        await getButtonByText(page, "Next").click();
        await expect(page.locator("[data-name='q" + i + "']")).toBeVisible();
        await expectCurrentProgressStepInView(page, i - 1);
      }

      await getButtonByText(page, "Previous").click();
      await expect(page.locator("[data-name='q7']")).toBeVisible();
      await expectCurrentProgressStepInView(page, 6);
    });

    test("current progress step is scrolled into view when the page is changed in code", async ({ page }) => {
      await page.goto(`${url}${framework}`);
      await page.setViewportSize({ width: 320, height: 800 });
      await initSurvey(page, framework, createNarrowScreenJson());
      await expectCurrentProgressStepInView(page, 0);

      for (const pageNo of [7, 0, 6, 1]) {
        await page.evaluate((no) => { (window as any).survey.currentPageNo = no; }, pageNo);
        await expectCurrentProgressStepInView(page, pageNo);
      }
    });

    test("preview progress step is scrolled into view on a narrow screen", async ({ page }) => {
      await page.goto(`${url}${framework}`);
      await page.setViewportSize({ width: 320, height: 800 });
      await initSurvey(page, framework, createNarrowScreenJson({ showPreviewBeforeComplete: true, showPreviewInNavigation: true }));
      await expectCurrentProgressStepInView(page, 0);

      await page.evaluate(() => { (window as any).survey.currentPageNo = 7; });
      await expectCurrentProgressStepInView(page, 7);
      await getButtonByText(page, "Preview").click();
      await expectCurrentProgressStepInView(page, 8);
    });
  });
});
