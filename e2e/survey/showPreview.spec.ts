import { frameworks, initSurvey, url, getSurveyResult, test, expect, getButtonByText } from "../helper";
const title = "ShowPreview";

const json = {
  pages: [
    { elements: [{ type: "text", name: "q1" }] },
    {
      elements: [
        { type: "text", name: "q2", defaultValue: "2" },
        { type: "text", name: "q3" },
      ],
    },
    { elements: [{ type: "text", name: "q4", defaultValue: "4" }] },
    { elements: [{ type: "text", name: "q5" }] },
  ],
};

frameworks.forEach((framework) => {
  test.describe(`${framework} ${title}`, () => {
    test("showPreview = showAllQuestions", async ({ page }) => {
      await page.goto(`${url}${framework}`);
      await initSurvey(page, framework, json);

      await page.evaluate(() => {
        window["survey"].showPreviewBeforeComplete = true;
        window["survey"].currentPageNo = window["survey"].visiblePageCount - 1;
      });

      await getButtonByText(page, "Preview").click();
      const editButtons = await getButtonByText(page, "Edit").count();
      await expect(editButtons).toBe(4);

      await getButtonByText(page, "Edit").nth(1).click();
      await page.locator("input[type=text]").nth(1).fill("val3");

      await getButtonByText(page, "Next").click();
      await getButtonByText(page, "Next").click();
      await getButtonByText(page, "Preview").click();
      await getButtonByText(page, "Complete").click();

      const surveyResult = await getSurveyResult(page);
      expect(surveyResult).toEqual({
        q2: "2",
        q3: "val3",
        q4: "4",
      });
    });

    test("showPreview = showAnsweredQuestions", async ({ page }) => {
      await page.goto(`${url}${framework}`);
      await initSurvey(page, framework, json);

      await page.evaluate(() => {
        window["survey"].showPreviewBeforeComplete = true;
        window["survey"].previewMode = "answeredQuestions";
        window["survey"].currentPageNo = window["survey"].visiblePageCount - 1;
      });

      await getButtonByText(page, "Preview").click();
      const editButtons = await getButtonByText(page, "Edit").count();
      await expect(editButtons).toBe(2);

      await getButtonByText(page, "Edit").nth(0).click();
      await page.locator("input[type=text]").nth(1).fill("val3");

      await getButtonByText(page, "Next").click();
      await getButtonByText(page, "Next").click();
      await getButtonByText(page, "Preview").click();
      await getButtonByText(page, "Complete").click();

      const surveyResult = await getSurveyResult(page);
      expect(surveyResult).toEqual({
        q2: "2",
        q3: "val3",
        q4: "4",
      });
    });

    test("showPreview and page descriptions", async ({ page }) => {
      await page.goto(`${url}${framework}`);
      await initSurvey(page, framework, {
        pages: [
          {
            name: "page1",
            description: "p1description",
            elements: [
              {
                type: "text",
                name: "question1",
              }
            ],
          },
        ],
        showPreviewBeforeComplete: true
      });
      await getButtonByText(page, "Preview").click();
      const editButtons = await getButtonByText(page, "Edit").count();
      expect(editButtons).toBe(1);
      await getButtonByText(page, "Edit").click();
      await page.locator("input[type=text]").fill("val");
      await getButtonByText(page, "Preview").click();
      await getButtonByText(page, "Complete").click();
      const surveyResult = await getSurveyResult(page);
      expect(surveyResult).toEqual({
        question1: "val"
      });
    });

    ["singlePage", "questionPerPage"].forEach((mode) => {
      test(`Complete from the preview, questionsOnPageMode: ${mode}`, async ({ page }) => {
        await page.goto(`${url}${framework}`);
        await initSurvey(page, framework, {
          questionsOnPageMode: mode,
          showPreviewBeforeComplete: "showAllQuestions",
          completedHtml: "<h3>Survey is completed</h3>",
          pages: [
            {
              name: "page1",
              elements: [
                { type: "text", name: "first" },
                { type: "text", name: "second" }
              ]
            },
            {
              name: "page2",
              elements: [{ type: "text", name: "third" }]
            }
          ]
        });
        const values = ["1", "2", "3"];
        for (let i = 0; i < values.length; i++) {
          if (mode === "singlePage") {
            await page.locator("input[type=text]").nth(i).fill(values[i]);
          } else {
            await page.locator("input[type=text]").fill(values[i]);
            if (i < values.length - 1) {
              await getButtonByText(page, "Next").click();
            }
          }
        }
        await getButtonByText(page, "Preview").click();
        await expect(getButtonByText(page, "Complete")).toBeVisible();
        await getButtonByText(page, "Complete").click();
        await expect(page.locator(".sd-completedpage h3", { hasText: "Survey is completed" })).toBeVisible();
        const surveyResult = await getSurveyResult(page);
        expect(surveyResult).toEqual({ first: "1", second: "2", third: "3" });
      });
    });

    const previewInNavigationJson = {
      showPreviewBeforeComplete: true,
      showPreviewInNavigation: true,
      previewNavigationTitle: "Summary",
      pages: [
        { name: "page1", elements: [{ type: "text", name: "q1", isRequired: true }] },
        { name: "page2", elements: [{ type: "text", name: "q2" }] }
      ]
    };

    test("showPreviewInNavigation: open preview from TOC, return with Previous and a TOC page item", async ({ page }) => {
      await page.goto(`${url}${framework}`);
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, { ...previewInNavigationJson, showTOC: true });

      const tocItem = (text: string) => page.locator(".sv_progress-toc .sv-list__item").filter({ hasText: text });
      await expect(tocItem("Summary")).toBeVisible();

      await tocItem("Summary").click();
      await expect(page.locator(".sd-question__erbox").filter({ hasText: "Response required." })).toBeVisible();
      await expect(getButtonByText(page, "Complete")).toHaveCount(0);

      await page.locator("input[type=text]").fill("a");
      await tocItem("Summary").click();
      await expect(getButtonByText(page, "Complete")).toBeVisible();
      await expect(tocItem("Summary")).toHaveClass(/sv-list__item--selected/);

      await getButtonByText(page, "Previous").click();
      await expect(getButtonByText(page, "Complete")).toHaveCount(0);
      await expect(page.locator("input[type=text]")).toHaveCount(1);
      await expect(tocItem("page2")).toHaveClass(/sv-list__item--selected/);

      await tocItem("Summary").click();
      await expect(getButtonByText(page, "Complete")).toBeVisible();
      await tocItem("page1").click();
      await expect(getButtonByText(page, "Complete")).toHaveCount(0);
      await expect(page.locator("input[type=text]")).toHaveValue("a");
      await expect(tocItem("page1")).toHaveClass(/sv-list__item--selected/);
    });

    test("showPreviewInNavigation, singlePage: a TOC page item leaves preview and focuses that page", async ({ page }) => {
      await page.goto(`${url}${framework}`);
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, { ...previewInNavigationJson, questionsOnPageMode: "singlePage", showTOC: true, showProgressBar: true, progressBarType: "pages" });

      const tocItem = (text: string) => page.locator(".sv_progress-toc .sv-list__item").filter({ hasText: text });
      await expect(page.locator(".sd-progress-buttons__list")).toHaveCount(0);
      await page.locator("input[type=text]").first().fill("a");
      await tocItem("Summary").click();
      await expect(getButtonByText(page, "Complete")).toBeVisible();
      await expect(tocItem("Summary")).toHaveClass(/sv-list__item--selected/);
      await expect(page.locator(".sd-progress-buttons__list")).toHaveCount(0);

      await tocItem("page2").click();
      await expect(getButtonByText(page, "Complete")).toHaveCount(0);
      await expect(page.locator("input[type=text]")).toHaveCount(2);
      await expect(page.locator("input[type=text]").nth(1)).toBeFocused();
      await expect(tocItem("page2")).toHaveClass(/sv-list__item--selected/);
    });

    test("showPreviewInNavigation: the preview step in the pages progress bar", async ({ page }) => {
      await page.goto(`${url}${framework}`);
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, { ...previewInNavigationJson, showProgressBar: true, progressBarType: "pages", progressBarLocation: "top" });

      const steps = page.locator(".sd-progress-buttons__list > li");
      await expect(steps).toHaveCount(3);

      await page.locator("input[type=text]").fill("a");
      await page.getByRole("tab", { name: "Summary" }).click();
      await expect(getButtonByText(page, "Complete")).toBeVisible();
      await expect(steps).toHaveCount(3);
      await expect(steps.nth(2)).toHaveClass(/sd-progress-buttons__list-element--current/);

      await page.getByRole("tab", { name: "page2" }).click();
      await expect(getButtonByText(page, "Complete")).toHaveCount(0);
      await expect(steps.nth(1)).toHaveClass(/sd-progress-buttons__list-element--current/);

      await page.getByRole("tab", { name: "Summary" }).click();
      await getButtonByText(page, "Complete").click();
      expect(await getSurveyResult(page)).toEqual({ q1: "a" });
    });
  });
});