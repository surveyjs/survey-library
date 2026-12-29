import type { Locator, Page } from "@playwright/test";
import { frameworks, url, initSurvey, test, expect } from "../helper";

const title = "Bootstrap theme adapter";

const adapterUrl = "../../node_modules/survey-core/themes/adapters/bootstrap-zephyr.css";

const surveyJson = {
  showTitle: false,
  showNavigationButtons: false,
  pages: [
    {
      name: "grid",
      elements: [
        {
          type: "checkbox",
          name: "keep",
          title: "Regular checkbox",
          choices: ["Keep me signed in"],
          defaultValue: ["Keep me signed in"],
        },
        {
          type: "filter",
          name: "recordFilter",
          titleLocation: "hidden",
          targetQuestion: "rows",
          showPresets: false,
          showSearchBar: true,
          showQuickFilters: true,
          showAllFiltersButton: true,
          searchFields: ["name"],
          fields: [{ name: "status" }],
        },
        {
          type: "matrixdropdown",
          name: "rows",
          titleLocation: "hidden",
          cellType: "text",
          readOnly: true,
          readOnlyMode: "view",
          displayMode: "table",
          rows: ["brand", "snacks"],
          columns: [
            { name: "name", title: "Project", cellType: "text" },
            {
              name: "status",
              title: "Status",
              cellType: "dropdown",
              choices: ["Draft", "Completed"],
            },
          ],
        },
      ],
    },
  ],
};

async function loadAdapter(page: Page): Promise<void> {
  await page.addStyleTag({ url: adapterUrl });
  await page.addStyleTag({
    content: `
      :root {
        --bs-primary: #3459e6;
        --bs-body-bg: #fff;
        --bs-body-color: #212529;
        --bs-border-color: #dee2e6;
        --bs-border-width: 1px;
      }
    `,
  });
}

async function checkMarkImage(decorator: Locator): Promise<string> {
  return decorator.evaluate((el) => getComputedStyle(el, "::before").backgroundImage);
}

frameworks.filter(framework => framework === "react").forEach(framework => {
  test.describe(`${framework} ${title}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`${url}${framework}`);
      await page.setViewportSize({ width: 1000, height: 800 });
    });

    test("Quick Filters: a checked item shows the same check mark as a regular checkbox", async ({ page }) => {
      await loadAdapter(page);
      await initSurvey(page, framework, surveyJson);

      const regular = page.locator(".sd-checkbox--checked .sd-checkbox__decorator").first();
      await expect(regular).toBeVisible();
      const regularMark = await checkMarkImage(regular);
      expect(regularMark, "a regular checked checkbox draws the Bootstrap check mark").toContain("svg");

      await page.locator(".sd-filter__chip").filter({ hasText: "Status" }).click();
      const popup = page.locator(".sv-popup__container").filter({ visible: true }).filter({ has: page.locator(".sd-filter-popup") });
      await expect(popup).toBeVisible();
      await popup.locator(".sd-filter-popup__item").filter({ hasText: "Draft" }).click();

      const checked = popup.locator(".sd-filter-popup__check.sd-checkbox--checked .sd-checkbox__decorator");
      await expect(checked).toBeVisible();
      const filterMark = await checkMarkImage(checked);
      expect(filterMark, "a checked Quick Filters item draws the Bootstrap check mark").toContain("svg");
      expect(filterMark).toBe(regularMark);
    });
  });
});
