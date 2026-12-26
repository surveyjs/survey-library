import { Page, Locator, expect } from "@playwright/test";
import { frameworks, url, initSurvey, compareScreenshot, getButtonByText, resizeToMobile, baseTest as test } from "../e2e/helper";

const title = "Survey Progress Screenshot";

const testedPages = [{
  name: "page1",
  title: "Test",
  elements: [
    {
      name: "q1",
      type: "text"
    }
  ]
}];

const json = {
  showQuestionNumbers: true,
  autoFocusFirstQuestion: true,
  "title": "Minimum data reporting form - for suspected and probable cases of COVID-19",
  "pages": [{
    "name": "page1",
    "navigationTitle": "Sign In",
    "navigationDescription": "... to continue purchasing.",
    "elements": [
      {
        "name": "q1",
        type: "text"
      }
    ]
  }, {
    "name": "page2",
    "navigationTitle": "Shipping information",
    "title": "Shipping",
    "navigationDescription": "Enter shipping information.",
    "elements": [
      {
        "type": "radiogroup",
        "name": "q1",
        "title": "Select a shipping method.",
        "choices": ["FedEx", "DHL", "USP", "In-Store Pickup"]
      },
    ]
  }, {
    "name": "page3",
    "navigationTitle": "Payment method",
    "navigationDescription": "Select a payment method.",
    "elements": [
      {
        "name": "q1",
        type: "text"
      }
    ]
  }, {
    "name": "page4",
    "navigationTitle": "Gift Options",
    "navigationDescription": "Choose your gift.",
    "elements": [
      {
        "name": "q1",
        type: "text"
      }
    ]
  }, {
    "name": "page5",
    "navigationTitle": "Place Order",
    "navigationDescription": "Finish your purchasing.",
    "elements": [{
      "name": "q1",
      type: "text"
    }]
  }],
  "showProgressBar": true
};
const applyHeaderAccentBackgroundColor = async (page: Page) => {
  await page.evaluate(() => {
    (window as any).survey.applyTheme({
      "header": { "inheritWidthFrom": "container" },
      "cssVariables": { "--sjs-header-backcolor": "var(--sjs2-color-bg-brand-primary)", "--sjs2-color-component-survey-header-default-title": "var(--sjs2-color-fg-brand-on-primary)", "--sjs2-color-component-survey-header-default-description": "var(--sjs2-color-fg-brand-on-primary)" }
    });
  });
};

// Inline navigation text is always title-only (no descriptions).
const inlineTitlesJson = {
  showProgressBar: true,
  progressBarType: "pages",
  pages: [
    { name: "page1", navigationTitle: "Overall satisfaction", elements: [{ type: "text", name: "q1" }] },
    { name: "page2", navigationTitle: "Pricing", elements: [{ type: "text", name: "q2" }] },
    { name: "page3", navigationTitle: "Contacts", elements: [{ type: "text", name: "q3" }] },
    { name: "page4", navigationTitle: "Delivery", elements: [{ type: "text", name: "q4" }] },
    { name: "page5", navigationTitle: "Payment", elements: [{ type: "text", name: "q5" }] },
    { name: "page6", navigationTitle: "Review", elements: [{ type: "text", name: "q6" }] }
  ]
};

// Enough steps (with titles and descriptions) that the row overflows and scrolls on a narrow, non-mobile screen.
const topNarrowJson = {
  showProgressBar: true,
  progressBarType: "pages",
  pages: [
    { name: "page1", navigationTitle: "Overall satisfaction", navigationDescription: "Your impression", elements: [{ type: "text", name: "q1" }] },
    { name: "page2", navigationTitle: "Pricing", navigationDescription: "Plans and cost", elements: [{ type: "text", name: "q2" }] },
    { name: "page3", navigationTitle: "Contacts", navigationDescription: "How to reach you", elements: [{ type: "text", name: "q3" }] },
    { name: "page4", navigationTitle: "Delivery", navigationDescription: "Shipping details", elements: [{ type: "text", name: "q4" }] },
    { name: "page5", navigationTitle: "Payment", navigationDescription: "Billing details", elements: [{ type: "text", name: "q5" }] },
    { name: "page6", navigationTitle: "Review", navigationDescription: "Check your answers", elements: [{ type: "text", name: "q6" }] },
    { name: "page7", navigationTitle: "Confirmation", navigationDescription: "Finish the survey", elements: [{ type: "text", name: "q7" }] },
    { name: "page8", navigationTitle: "Thank you", navigationDescription: "See your results", elements: [{ type: "text", name: "q8" }] }
  ]
};

const compareMaskedScreenshot = async (page: Page, elementSelector: string | Locator | undefined, screenshotName: string) => {
  await compareScreenshot(page, elementSelector, screenshotName, { mask: [page.locator(".sd-body")] });
};

frameworks.forEach(framework => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`${url}${framework}`);
  });

  test.describe(`${framework} ${title}`, () => {
    test("Check survey with progress top", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      const newJSON = { ...json };

      await initSurvey(page, framework, newJSON);
      await applyHeaderAccentBackgroundColor(page);
      await page.evaluate(() => {
        (<any>window).survey.currentPageNo = 1;
      });

      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-top.png");
    });

    test("Check survey with progress bottom", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, json);
      await applyHeaderAccentBackgroundColor(page);
      await page.evaluate(() => {
        (<any>window).survey.currentPageNo = 1;
        (<any>window).survey.progressBarLocation = "bottom";
      });

      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-bottom.png");
    });

    test("Check survey with questions progress top and bottom", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, {
        showProgressBar: true,
        progressBarLocation: "topbottom",
        progressBarType: "questions",
        pages: [{ name: "page1", elements: [{ type: "text", name: "q1" }] }, { name: "page2", elements: [{ type: "text", name: "q2" }] }]
      });
      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-questions-topbottom.png");

      await page.getByRole("textbox", { name: "q1" }).fill("test");
      await getButtonByText(page, "Next").click();
      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-questions-topbottom-filled.png");
    });

    test("Check survey with progress bottom with brand info and fit to container", async ({ page }) => {
      await page.setViewportSize({ width: 1800, height: 1000 });
      const newJSON = { ...json };
      newJSON["showBrandInfo"] = true;
      newJSON["fitToContainer"] = true;
      newJSON["progressBarLocation"] = "bottom";

      await initSurvey(page, framework, newJSON);
      await applyHeaderAccentBackgroundColor(page);
      await page.evaluate(() => {
        // eslint-disable-next-line surveyjs/eslint-plugin-i18n/allowed-in-shadow-dom
        let container = document.querySelector("#surveyElement");
        if (!!container?.shadowRoot) {
          container = container.shadowRoot?.querySelector("div");
        }

        if (container) {
          container.style.position = "fixed";
          container.style.top = "0";
          container.style.bottom = "0";
          container.style.left = "0";
          container.style.right = "0";
        }
        (<any>window).survey.currentPageNo = 1;
      });
      await page.waitForLoadState("networkidle");

      await compareMaskedScreenshot(page, page.locator(".sd-root-modern").locator(".."), "survey-progress-bar-bottom-brand.png");
    });

    test("Check survey with progress top buttons", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      const newJSON = { ...json };
      newJSON["progressBarShowNavigationText"] = true;

      await initSurvey(page, framework, newJSON);
      await applyHeaderAccentBackgroundColor(page);

      await page.click("li:nth-child(2)");
      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-top-buttons.png");

      await resizeToMobile(page);
      await page.setViewportSize({ width: 500, height: 1080 });
      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-top-buttons-mobile.png");
    });

    test("Check survey with progress top buttons with numbers", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, json);
      await applyHeaderAccentBackgroundColor(page);
      await page.evaluate(() => {
        (<any>window).survey.progressBarShowPageNumbers = true;
        (<any>window).survey.progressBarShowNavigationText = true;
      });

      await page.click("li:nth-child(2)");
      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-top-numbered-buttons.png");

      await resizeToMobile(page);
      await page.setViewportSize({ width: 500, height: 1080 });
      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-top-numbered-buttons-mobile.png");
    });

    test("Check survey with progress top and bottom buttons", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, json);
      await applyHeaderAccentBackgroundColor(page);
      await page.evaluate(() => {
        (<any>window).survey.progressBarLocation = "topBottom";
        (<any>window).survey.progressBarShowNavigationText = true;
      });

      await page.click("li:nth-child(2)");
      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-top-bottom-buttons.png");

      await resizeToMobile(page);
      await page.setViewportSize({ width: 500, height: 1080 });
      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-top-bottom-buttons-mobile.png");
    });

    test("Check survey with progress top buttons on a 320px mobile screen", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, {
        showProgressBar: true,
        pages: [
          { name: "page1", title: "Your situation", elements: [{ type: "text", name: "q1" }] },
          { name: "page2", title: "Ratings", elements: [{ type: "text", name: "q2" }] },
          { name: "page3", title: "Details", elements: [{ type: "text", name: "q3" }] },
          { name: "page4", title: "Final", elements: [{ type: "text", name: "q4" }] }
        ]
      });
      await applyHeaderAccentBackgroundColor(page);

      await resizeToMobile(page, 320, 900);
      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-top-buttons-mobile-320.png");
    });

    test("Check survey with progress top and TOC", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      const newJSON = { ...json };
      newJSON["showTOC"] = true;

      await initSurvey(page, framework, newJSON);
      await applyHeaderAccentBackgroundColor(page);
      await page.evaluate(() => {
        (<any>window).survey.currentPageNo = 1;
      });

      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-top-and-toc.png");
    });

    test("Check survey without title and with progress", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, {
        showQuestionNumbers: true,
        autoFocusFirstQuestion: true,
        pages: testedPages,
        showProgressBar: true
      });
      await applyHeaderAccentBackgroundColor(page);

      await compareScreenshot(page, ".sd-container-modern", "survey-without-title-and-with-progress.png");
    });

    test("Check survey without title and progress", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, {
        showQuestionNumbers: true,
        autoFocusFirstQuestion: true,
        pages: testedPages
      });
      await applyHeaderAccentBackgroundColor(page);

      await compareScreenshot(page, ".sd-container-modern", "survey-without-title-and-progress.png");
    });

    test("Check survey with title and without progress", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, {
        showQuestionNumbers: true,
        autoFocusFirstQuestion: true,
        title: "Test",
        pages: testedPages
      });
      await applyHeaderAccentBackgroundColor(page);

      await compareScreenshot(page, ".sd-container-modern", "survey-with-title-and-without-progress.png");
    });

    test("Check survey progress bar freezes on top", async ({ page }) => {
      // if (["knockout", "react", "angular"].includes(framework)) { // TODO: reanimate Vue after Vue3 supported
      const json = {
        "title": "American History",
        "showProgressBar": true,
        showQuestionNumbers: true,
        "pages": [
          {
            "elements": [
              {
                "type": "radiogroup",
                "name": "civilwar",
                "title": "When was the American Civil War?",
                "choices": [
                  "1796-1803",
                  "1810-1814",
                  "1861-1865",
                  "1939-1945"
                ],
                "correctAnswer": "1861-1865"
              },
              {
                "type": "radiogroup",
                "name": "libertyordeath",
                "title": "Whose quote is this: \"Give me liberty, or give me death\"?",
                "choices": [
                  "John Hancock",
                  "James Madison",
                  "Patrick Henry",
                  "Samuel Adams"
                ],
                "correctAnswer": "Patrick Henry"
              },
              {
                "type": "radiogroup",
                "name": "magnacarta",
                "title": "What is Magna Carta?",
                "choices": [
                  "The foundation of the British parliamentary system",
                  "The Great Seal of the monarchs of England",
                  "The French Declaration of the Rights of Man",
                  "The charter signed by the Pilgrims on the Mayflower"
                ],
                "correctAnswer": "The foundation of the British parliamentary system"
              }
            ]
          }
        ]
      };
      await page.setViewportSize({ width: 1500, height: 720 });
      await initSurvey(page, framework, json);
      await applyHeaderAccentBackgroundColor(page);
      await page.evaluate(() => {
        // eslint-disable-next-line surveyjs/eslint-plugin-i18n/allowed-in-shadow-dom
        let surveyElement:any = document.querySelector("#surveyElement");
        if (surveyElement) {
          if (!!surveyElement.shadowRoot) {
            surveyElement = surveyElement.shadowRoot.querySelector("div");
          }
          if (!surveyElement) return;
          surveyElement.style.height = "90vh";
          surveyElement.style.overflowY = "auto";
          (window as any).survey.rootElement.getRootNode().querySelector("[data-name='libertyordeath']")?.scrollIntoView(true);
        }
      });

      await compareScreenshot(page, "body", "survey-progress-top-freeze.png");
      // }
    });

    test("Check survey with custom navigation", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      const newJSON = { ...json };

      await initSurvey(page, framework, newJSON);
      await applyHeaderAccentBackgroundColor(page);
      await page.evaluate(() => {
        (<any>window).survey.currentPageNo = 1;
        (<any>window).survey.addNavigationItem({
          title: "Save",
          action: () => { }
        });
      });

      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-custom-navigation.png");
    });

    test("Check survey with progress top pages - hover", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      const newJSON = { ...json };

      await initSurvey(page, framework, newJSON);
      await applyHeaderAccentBackgroundColor(page);
      await page.evaluate(() => {
        (<any>window).survey.currentPageNo = 1;
      });

      await page.hover(".sd-progress-buttons__list li:nth-child(1)");
      await compareMaskedScreenshot(page, ".sd-progress-buttons", "survey-progress-bar-hover-visited.png");

      await page.hover(".sd-progress-buttons__list li:nth-child(2)");
      await compareMaskedScreenshot(page, ".sd-progress-buttons", "survey-progress-bar-hover-current.png");

      await page.hover(".sd-progress-buttons__list li:nth-child(3)");
      await compareMaskedScreenshot(page, ".sd-progress-buttons", "survey-progress-bar-hover-next.png");
    });

    test("Check survey with progress top buttons - hover", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, json);
      await applyHeaderAccentBackgroundColor(page);
      await page.evaluate(() => {
        (<any>window).survey.currentPageNo = 1;
        (<any>window).survey.progressBarShowNavigationText = true;
        (<any>window).survey.progressBarShowPageNumbers = true;
      });

      await page.hover(".sd-progress-buttons__list li:nth-child(1)");
      await compareMaskedScreenshot(page, ".sd-progress-buttons", "survey-progress-bar-buttons-hover-visited.png");

      await page.hover(".sd-progress-buttons__list li:nth-child(2)");
      await compareMaskedScreenshot(page, ".sd-progress-buttons", "survey-progress-bar-buttons-hover-current.png");

      await page.hover(".sd-progress-buttons__list li:nth-child(3)");
      await compareMaskedScreenshot(page, ".sd-progress-buttons", "survey-progress-bar-buttons-hover-next.png");
    });

    test("Check survey with progress top - progressBarInheritWidthFrom modes", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });

      const newJSON = { ...json };
      newJSON["progressBarInheritWidthFrom"] = "survey";
      newJSON["widthMode"] = "static";

      await initSurvey(page, framework, newJSON);
      await applyHeaderAccentBackgroundColor(page);
      await page.evaluate(() => {
        (<any>window).survey.currentPageNo = 1;
      });

      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-top-survey-width-static.png");

      await page.evaluate(() => {
        window["survey"].width = "1400px";
      });

      await page.setViewportSize({ width: 1900, height: 1000 });
      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-top-survey-width-static-1400.png");
    });

    test("Check survey with progress top - RTL", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      const newJSON = { ...json };

      await page.evaluate(() => {
        document.body.setAttribute("dir", "rtl");
      });
      await initSurvey(page, framework, newJSON);
      await applyHeaderAccentBackgroundColor(page);
      await page.evaluate(() => {
        (<any>window).survey.currentPageNo = 1;
      });

      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-top-rtl.png");
    });

    test("Check survey with progress and bootstrap/tailwind", async ({ page }) => {
      await page.evaluate(() => {
        document.head.insertAdjacentHTML("beforeend", "<style>* { box-sizing: border-box; }</style>");
      });
      await page.setViewportSize({ width: 800, height: 1080 });
      const newJSON = { ...json };

      await initSurvey(page, framework, newJSON);
      await applyHeaderAccentBackgroundColor(page);
      await page.evaluate(() => {
        (<any>window).survey.currentPageNo = 1;
      });

      await compareMaskedScreenshot(page, ".sd-progress-buttons__list", "survey-progress-bar-bootstrap.png");

      await page.evaluate(() => {
        window["survey"].progressBarShowPageNumbers = true;
      });
      await compareMaskedScreenshot(page, ".sd-progress-buttons__list", "survey-progress-bar-bootstrap-numbers.png");
    });

    test("Check survey with progress top pages - sticky", async ({ page }) => {
      const surveyJson = {
        showQuestionNumbers: true,
        title: "Survey Title",
        showProgressBar: true,
        pages: [
          {
            name: "p1",
            elements: [
              { type: "text", name: "q1" }, { type: "text", name: "q1" }, { type: "text", name: "q1" },
              { type: "text", name: "q1" }, { type: "text", name: "q1" },
            ]
          },
          {
            name: "p2",
            elements: [
              { type: "text", name: "q1" }, { type: "text", name: "q1" }, { type: "text", name: "q1" },
              { type: "text", name: "q1" }, { type: "text", name: "q1" },
            ]
          }
        ]
      };

      await initSurvey(page, framework, surveyJson);
      await applyHeaderAccentBackgroundColor(page);
      await page.evaluate(() => {
        // eslint-disable-next-line surveyjs/eslint-plugin-i18n/allowed-in-shadow-dom
        const element = document.querySelector("#surveyElement") as HTMLElement;

        if (element.shadowRoot) {
            element.shadowRoot.querySelector("div")!.style.height = "calc(100vh - 32px)";
        } else {
          element.style.height = "calc(100vh - 32px)";
        }
        window["survey"].currentPageNo = 1;
      });
      // Page 2 is rendered. The survey scrolls it to the top on a 1 ms timer after the render, which the resize below outlasts.
      await expect(page.locator(".sd-element__num").getByText("6.", { exact: true })).toBeVisible();
      await page.setViewportSize({ width: 800, height: 600 });
      const scroller = page.locator(".sd-root-modern--full-container > .sv-scroll__wrapper > .sv-scroll__scroller");
      await scroller.evaluate((el) => el.scrollTo(0, 500));
      await compareScreenshot(page, "#surveyElement", "survey-progress-bar-top-pages-sticky.png");
    });

    test("Check survey progress scrolls away without fit to container", async ({ page }) => {
      await page.setViewportSize({ width: 800, height: 600 });
      const rows = Array.from({ length: 40 }, (_, index) => `<div>Row ${index + 1}</div>`).join("");
      await initSurvey(page, framework, {
        showQuestionNumbers: true,
        title: "Survey Title",
        showProgressBar: true,
        fitToContainer: false,
        pages: [
          {
            name: "p1",
            elements: [
              {
                type: "html",
                name: "html",
                titleLocation: "hidden",
                html: rows
              }
            ]
          },
          {
            name: "p2",
            elements: [{ type: "text", name: "q2" }]
          }
        ]
      });
      await applyHeaderAccentBackgroundColor(page);
      const progressBar = page.locator(".sd-progress-buttons");
      await expect(progressBar).toBeVisible();
      // The page scrolls. An element screenshot would scroll the progress bar back into view.
      await page.evaluate(() => {
        const root = (window as any).survey.rootElement.getRootNode() as Document | ShadowRoot;
        const row = Array.from(root.querySelectorAll(".sd-question--html div")).find((el) => el.textContent === "Row 16") as HTMLElement;
        window.scrollTo(0, row.getBoundingClientRect().top + window.scrollY);
      });
      await expect(progressBar).not.toBeInViewport();
      await compareScreenshot(page, undefined, "survey-progress-bar-not-sticky.png");
    });

    test("Check survey with progress top questions - sticky", async ({ page }) => {
      const surveyJson = {
        showQuestionNumbers: true,
        title: "Survey Title",
        showProgressBar: true,
        progressBarType: "questions",
        pages: [
          {
            name: "p1",
            elements: [
              { type: "text", name: "q1" }, { type: "text", name: "q1" }, { type: "text", name: "q1" },
              { type: "text", name: "q1" }, { type: "text", name: "q1" },
            ]
          },
          {
            name: "p2",
            elements: [
              { type: "text", name: "q2" }, { type: "text", name: "q2" }, { type: "text", name: "q2" },
              { type: "text", name: "q2" }, { type: "text", name: "q2" },
            ]
          }
        ]
      };

      await initSurvey(page, framework, surveyJson);
      await applyHeaderAccentBackgroundColor(page);
      await page.evaluate(() => {
        // eslint-disable-next-line surveyjs/eslint-plugin-i18n/allowed-in-shadow-dom
        const element = document.querySelector("#surveyElement") as HTMLElement;
        if (element.shadowRoot) {
            element.shadowRoot.querySelector("div")!.style.height = "calc(100vh - 32px)";
        } else {
          element.style.height = "calc(100vh - 32px)";
        }
        (<any>window).survey.data = { q1: "answer" };
        (<any>window).survey.currentPageNo = 1;
      });
      await page.setViewportSize({ width: 800, height: 600 });
      const scroller = page.locator(".sd-root-modern--full-container > .sv-scroll__wrapper > .sv-scroll__scroller");
      await scroller.evaluate((el) => el.scrollTo(0, 500));

      await compareScreenshot(page, "#surveyElement", "survey-progress-bar-top-questions-sticky.png");
    });

    test("Check progress top buttons sticky has background", async ({ page }) => {
      await page.setViewportSize({ width: 1400, height: 800 });
      const surveyJson = {
        showQuestionNumbers: true,
        title: "Sample Survey",
        logoPosition: "right",
        pages: [
          {
            name: "page1",
            elements: [
              {
                type: "boolean",
                name: "question1",
                title: "Show Page 2?",
                defaultValue: "true"
              },
              {
                type: "radiogroup",
                name: "question4",
                choices: [
                  "Item 1", "Item 2", "Item 3", "Item 4", "Item 5", "Item 6", "Item 7"
                ]
              },
              {
                type: "matrixdropdown",
                name: "question5",
                columns: [
                  { name: "Column 1" },
                  { name: "Column 2" },
                  { name: "Column 3" }
                ],
                choices: [1, 2, 3, 4, 5],
                rows: [
                  "Row 1", "Row 2", "Row 3", "Row 4", "Row 5",
                  "Row 6", "Row 7", "Row 8", "Row 9", "Row 10"
                ]
              }
            ],
            title: "Page 1"
          },
          {
            name: "page2",
            elements: [
              {
                type: "boolean",
                name: "question2",
                title: "Show Page 3?",
                defaultValue: "true"
              }
            ],
            visibleIf: "{question1} = true",
            title: "Page 2"
          },
          {
            name: "page3",
            elements: [
              {
                type: "text",
                name: "question3"
              }
            ],
            visibleIf: "{question2} = true",
            title: "Page 3"
          }
        ],
        showProgressBar: true,
        progressBarLocation: "belowheader",
        progressBarShowNavigationText: true,
        widthMode: "static",
        width: "800px"
      };
      await initSurvey(page, framework, surveyJson);
      await applyHeaderAccentBackgroundColor(page);
      await page.evaluate(() => {
        // eslint-disable-next-line surveyjs/eslint-plugin-i18n/allowed-in-shadow-dom
        const element = document.querySelector("#surveyElement") as HTMLElement;
        if (element.shadowRoot) {
            element.shadowRoot.querySelector("div")!.style.height = "calc(100vh - 32px)";
        } else {
          element.style.height = "calc(100vh - 32px)";
        }
      });

      const scroller = page.locator(".sd-root-modern--full-container > .sv-scroll__wrapper > .sv-scroll__scroller");
      await scroller.evaluate((el) => el.scrollTo(0, 300));

      await compareScreenshot(page, ".sd-progress-buttons", "survey-progress-bar-top-buttons-sticky-background.png");
    });

    test("Check survey with progress top buttons with numbers and background", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, json);
      //await applyHeaderAccentBackgroundColor(page);
      await page.evaluate(() => {
        (<any>window).survey.progressBarShowNavigationText = true;
        (<any>window).survey.progressBarShowPageNumbers = true;
      });
      await page.evaluate(() => {
        (window as any).survey.applyTheme({
          "themeName": "doubleborder",
          "colorPalette": "light",
          "isPanelless": false,
          "backgroundImage": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAgEAeAB4AAD//gASTEVBRFRPT0xTIHYyMC4wAP/bAIQABQUFCAUIDAcHDAwJCQkMDQwMDAwNDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQEFCAgKBwoMBwcMDQwKDA0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0N/8QBogAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoLAQADAQEBAQEBAQEBAAAAAAAAAQIDBAUGBwgJCgsQAAIBAwMCBAMFBQQEAAABfQECAwAEEQUSITFBBhNRYQcicRQygZGhCCNCscEVUtHwJDNicoIJChYXGBkaJSYnKCkqNDU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6g4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2drh4uPk5ebn6Onq8fLz9PX29/j5+hEAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/8AAEQgClAJfAwERAAIRAQMRAf/aAAwDAQACEQMRAD8Aq18af0qFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFABQAUAFAH/9k=",
          "backgroundOpacity": 1,
          "backgroundImageAttachment": "scroll",
          "backgroundImageFit": "cover",
          "cssVariables": {
            "--sjs-corner-radius": "4px",
            "--sjs-base-unit": "8px",
            "--sjs-shadow-small": "0px 0px 0px 2px rgba(0, 0, 0, 0.07)",
            "--sjs-shadow-inner": "0px 0px 0px 2px rgba(0, 0, 0, 0.1)",
            "--sjs-border-default": "rgba(0, 0, 0, 0.1)",
            "--sjs-border-light": "rgba(0, 0, 0, 0.1)",
            "--sjs-general-backcolor": "rgba(255, 255, 255, 1)",
            "--sjs-general-backcolor-dark": "rgba(239, 239, 239, 1)",
            "--sjs-general-backcolor-dim-light": "rgba(255, 255, 255, 1)",
            "--sjs-general-backcolor-dim-dark": "rgba(237, 237, 237, 1)",
            "--sjs-general-forecolor": "rgba(0, 0, 0, 0.91)",
            "--sjs-general-forecolor-light": "rgba(0, 0, 0, 0.45)",
            "--sjs-general-dim-forecolor": "rgba(0, 0, 0, 0.91)",
            "--sjs-general-dim-forecolor-light": "rgba(0, 0, 0, 0.45)",
            "--sjs-secondary-backcolor": "rgba(255, 152, 20, 1)",
            "--sjs-secondary-backcolor-light": "rgba(255, 152, 20, 0.1)",
            "--sjs-secondary-backcolor-semi-light": "rgba(255, 152, 20, 0.25)",
            "--sjs-secondary-forecolor": "rgba(255, 255, 255, 1)",
            "--sjs-secondary-forecolor-light": "rgba(255, 255, 255, 0.25)",
            "--sjs-shadow-small-reset": "0px 0px 0px 0px rgba(0, 0, 0, 0.07)",
            "--sjs-shadow-medium": "0px 0px 0px 2px rgba(0, 0, 0, 0.08),0px 2px 6px 0px rgba(0, 0, 0, 0.04)",
            "--sjs-shadow-large": "0px 8px 16px 0px rgba(0, 0, 0, 0.08)",
            "--sjs-shadow-inner-reset": "0px 0px 0px 0px rgba(0, 0, 0, 0.1)",
            "--sjs-border-inside": "rgba(0, 0, 0, 0.16)",
            "--sjs-special-red-forecolor": "rgba(255, 255, 255, 1)",
            "--sjs-special-green": "rgba(25, 179, 148, 1)",
            "--sjs-special-green-light": "rgba(25, 179, 148, 0.1)",
            "--sjs-special-green-forecolor": "rgba(255, 255, 255, 1)",
            "--sjs-special-blue": "rgba(67, 127, 217, 1)",
            "--sjs-special-blue-light": "rgba(67, 127, 217, 0.1)",
            "--sjs-special-blue-forecolor": "rgba(255, 255, 255, 1)",
            "--sjs-special-yellow": "rgba(255, 152, 20, 1)",
            "--sjs-special-yellow-light": "rgba(255, 152, 20, 0.1)",
            "--sjs-special-yellow-forecolor": "rgba(255, 255, 255, 1)",
            "--sjs-article-font-xx-large-textDecoration": "none",
            "--sjs-article-font-xx-large-fontWeight": "700",
            "--sjs-article-font-xx-large-fontStyle": "normal",
            "--sjs-article-font-xx-large-fontStretch": "normal",
            "--sjs-article-font-xx-large-letterSpacing": "0",
            "--sjs-article-font-xx-large-lineHeight": "64px",
            "--sjs-article-font-xx-large-paragraphIndent": "0px",
            "--sjs-article-font-xx-large-textCase": "none",
            "--sjs-article-font-x-large-textDecoration": "none",
            "--sjs-article-font-x-large-fontWeight": "700",
            "--sjs-article-font-x-large-fontStyle": "normal",
            "--sjs-article-font-x-large-fontStretch": "normal",
            "--sjs-article-font-x-large-letterSpacing": "0",
            "--sjs-article-font-x-large-lineHeight": "56px",
            "--sjs-article-font-x-large-paragraphIndent": "0px",
            "--sjs-article-font-x-large-textCase": "none",
            "--sjs-article-font-large-textDecoration": "none",
            "--sjs-article-font-large-fontWeight": "700",
            "--sjs-article-font-large-fontStyle": "normal",
            "--sjs-article-font-large-fontStretch": "normal",
            "--sjs-article-font-large-letterSpacing": "0",
            "--sjs-article-font-large-lineHeight": "40px",
            "--sjs-article-font-large-paragraphIndent": "0px",
            "--sjs-article-font-large-textCase": "none",
            "--sjs-article-font-medium-textDecoration": "none",
            "--sjs-article-font-medium-fontWeight": "700",
            "--sjs-article-font-medium-fontStyle": "normal",
            "--sjs-article-font-medium-fontStretch": "normal",
            "--sjs-article-font-medium-letterSpacing": "0",
            "--sjs-article-font-medium-lineHeight": "32px",
            "--sjs-article-font-medium-paragraphIndent": "0px",
            "--sjs-article-font-medium-textCase": "none",
            "--sjs-article-font-default-textDecoration": "none",
            "--sjs-article-font-default-fontWeight": "400",
            "--sjs-article-font-default-fontStyle": "normal",
            "--sjs-article-font-default-fontStretch": "normal",
            "--sjs-article-font-default-letterSpacing": "0",
            "--sjs-article-font-default-lineHeight": "28px",
            "--sjs-article-font-default-paragraphIndent": "0px",
            "--sjs-article-font-default-textCase": "none",
            "--sjs-general-backcolor-dim": "rgba(245, 245, 245, 1)",
            "--sjs-primary-backcolor": "rgba(76, 100, 137, 1)",
            "--sjs-primary-backcolor-dark": "rgba(62, 83, 115, 1)",
            "--sjs-primary-backcolor-light": "rgba(76, 100, 137, 0.1)",
            "--sjs-primary-forecolor": "rgba(255, 255, 255, 1)",
            "--sjs-primary-forecolor-light": "rgba(255, 255, 255, 0.25)",
            "--sjs-special-red": "rgba(229, 10, 62, 1)",
            "--sjs-special-red-light": "rgba(229, 10, 62, 0.1)",
            "--sjs-font-headertitle-color": "rgba(76, 100, 137, 1)",
            "--sjs-header-backcolor": "transparent"
          },
          "header": {
            "height": 200,
            "textAreaWidth": 550,
            "logoPositionY": "middle",
            "titlePositionY": "middle"
          },
          "headerView": "basic"
        });
      });

      await page.locator("li").nth(1).click();

      // Desktop screenshot
      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-top-numbered-buttons-background.png");

      await resizeToMobile(page);
      await page.setViewportSize({ width: 500, height: 1080 });

      // Mobile screenshot
      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-top-numbered-buttons-mobile-background.png");
    });

    test("Resize progress buttons when number of pages changes", async ({ page }) => {

      await page.setViewportSize({ width: 720, height: 600 });
      await initSurvey(page, framework, {
        "pages": [
          {
            "name": "page1",
            "elements": [{ "type": "boolean", "name": "q1" }]
          },
          {
            "name": "page2",
            "visibleIf": "{q1} = true",
            "elements": [{ "type": "text", "name": "q2" }]
          },
          {
            "name": "page3",
            "elements": [{ "type": "text", "name": "q3" }]
          },
          {
            "name": "page4",
            "elements": [{ "type": "text", "name": "q4" }]
          },
          {
            "name": "page5",
            "elements": [{ "type": "text", "name": "q5" }]
          },
          {
            "name": "page6",
            "elements": [{ "type": "text", "name": "q6" }]
          },
          {
            "name": "page7",
            "elements": [{ "type": "text", "name": "q7" }]
          },
          {
            "name": "page8",
            "elements": [{ "type": "text", "name": "q8" }]
          },
          {
            "name": "page9",
            "elements": [{ "type": "text", "name": "q9" }]
          },
          {
            "name": "page10",
            "elements": [{ "type": "text", "name": "q10" }]
          }
        ],
        "showProgressBar": true,
        "progressBarLocation": "top",
        "progressBarShowNavigationText": true,
      });
      await page.locator(".sv-string-viewer").filter({ hasText: "Yes" }).click();

      await compareMaskedScreenshot(page, ".sd-progress-buttons", "survey-progress-bar-top-page-count-change.png");
    });

    test("Check survey with progress top buttons - progressBarType questions", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, json);
      await applyHeaderAccentBackgroundColor(page);
      await page.evaluate(() => {
        (<any>window).survey.progressBarType = "questions";
        (<any>window).survey.currentPageNo = 1;
      });

      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-top-buttons-type-questions.png");
    });

    test("Check survey with progress top buttons - numbered with titles and descriptions", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, json);
      await applyHeaderAccentBackgroundColor(page);
      await page.evaluate(() => {
        (<any>window).survey.progressBarShowPageNumbers = true;
        (<any>window).survey.progressBarShowNavigationText = true;
        (<any>window).survey.currentPageNo = 1;
      });

      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-top-numbered-with-descriptions.png");
    });

    test("Check survey with progress top buttons - numbered without titles", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, json);
      await applyHeaderAccentBackgroundColor(page);
      await page.evaluate(() => {
        (<any>window).survey.progressBarShowPageNumbers = true;
        (<any>window).survey.progressBarShowNavigationText = false;
        (<any>window).survey.currentPageNo = 1;
      });

      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-top-numbered-without-titles.png");
    });

    test("Check survey with progress top buttons - preview step", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, {
        ...json,
        showPreviewBeforeComplete: true,
        showPreviewInNavigation: true,
        progressBarShowPageNumbers: true,
        progressBarShowNavigationText: true
      });
      await applyHeaderAccentBackgroundColor(page);
      await page.evaluate(() => {
        (<any>window).survey.currentPageNo = 1;
      });
      await compareScreenshot(page, ".sd-progress-buttons", "survey-progress-bar-top-preview-step.png");

      await page.getByRole("tab", { name: "Preview" }).click();
      await expect(page.locator(".sd-progress-buttons__list-element--current")).toContainText("Preview");
      await compareScreenshot(page, ".sd-progress-buttons", "survey-progress-bar-top-preview-step-current.png");
    });

    test("Check survey with progress top buttons - unnumbered with titles and descriptions", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, json);
      await applyHeaderAccentBackgroundColor(page);
      await page.evaluate(() => {
        (<any>window).survey.progressBarShowPageNumbers = false;
        (<any>window).survey.progressBarShowNavigationText = true;
        (<any>window).survey.currentPageNo = 1;
      });

      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-top-unnumbered-with-descriptions.png");
    });

    test("Check survey with progress top buttons - unnumbered without titles", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, json);
      await applyHeaderAccentBackgroundColor(page);
      await page.evaluate(() => {
        (<any>window).survey.progressBarShowPageNumbers = false;
        (<any>window).survey.progressBarShowNavigationText = false;
        (<any>window).survey.currentPageNo = 1;
      });

      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-top-unnumbered-without-titles.png");
    });

    test("progressBarNavigationTextLocation", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, json);
      await applyHeaderAccentBackgroundColor(page);
      await page.evaluate(() => {
        (<any>window).survey.progressBarType = "pages";
        (<any>window).survey.progressBarShowPageNumbers = false;
        (<any>window).survey.progressBarShowNavigationText = true;
        (<any>window).survey.currentPageNo = 1;
      });

      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-page-title-location-top-default.png");

      await page.evaluate(() => {
        (<any>window).survey.progressBarNavigationTextLocation = "bottom";
      });

      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-page-title-location-bottom.png");
    });

    test("Check survey with progress buttons - inline navigation text", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      // inline navigation text is always title-only (no descriptions)
      await initSurvey(page, framework, inlineTitlesJson);
      await applyHeaderAccentBackgroundColor(page);
      await page.evaluate(() => {
        (<any>window).survey.progressBarType = "pages";
        (<any>window).survey.progressBarShowPageNumbers = false;
        (<any>window).survey.progressBarShowNavigationText = true;
        (<any>window).survey.progressBarNavigationTextLocation = "inline";
        // a middle page so passed / current / upcoming steps are all visible
        (<any>window).survey.currentPageNo = 2;
      });

      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-inline-navigation-text.png");

      await page.evaluate(() => {
        (<any>window).survey.progressBarShowPageNumbers = true;
      });

      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-inline-navigation-text-numbered.png");
    });

    test("Check survey with progress buttons - inline navigation text with descriptions", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      // with descriptions the inline label stacks the title over the description next to the marker
      await initSurvey(page, framework, json);
      await applyHeaderAccentBackgroundColor(page);
      await page.evaluate(() => {
        (<any>window).survey.progressBarType = "pages";
        (<any>window).survey.progressBarShowNavigationText = true;
        (<any>window).survey.progressBarNavigationTextLocation = "inline";
        (<any>window).survey.currentPageNo = 2;
      });

      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-inline-navigation-text-with-descriptions.png");
    });

    test("Check survey with progress buttons - inline navigation text centers titles of steps without descriptions", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      // steps with a description stack the title over it; steps without one center the title against the marker
      const mixedJson = {
        ...inlineTitlesJson,
        pages: inlineTitlesJson.pages.map((p, index) => index % 2 === 1 ? { ...p, navigationDescription: "Step details" } : p)
      };
      await initSurvey(page, framework, mixedJson);
      await applyHeaderAccentBackgroundColor(page);
      await page.evaluate(() => {
        (<any>window).survey.progressBarType = "pages";
        (<any>window).survey.progressBarShowNavigationText = true;
        (<any>window).survey.progressBarNavigationTextLocation = "inline";
        (<any>window).survey.currentPageNo = 2;
      });

      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-inline-navigation-text-mixed-descriptions.png");
    });

    test("Check survey with progress buttons - inline navigation text on a narrow screen shows a horizontal scroll", async ({ page }) => {
      // keep the survey above the 600px mobile breakpoint (below it navigation titles are hidden)
      await page.setViewportSize({ width: 720, height: 900 });
      await initSurvey(page, framework, inlineTitlesJson);
      await applyHeaderAccentBackgroundColor(page);
      await page.evaluate(() => {
        (<any>window).survey.progressBarType = "pages";
        (<any>window).survey.progressBarShowNavigationText = true;
        (<any>window).survey.progressBarNavigationTextLocation = "inline";
        (<any>window).survey.currentPageNo = 1;
      });

      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-inline-navigation-text-narrow-scroll.png");
    });

    test("Check survey with progress top buttons on a narrow screen shows a horizontal scroll", async ({ page }) => {
      // keep the survey above the 600px mobile breakpoint (below it navigation titles are hidden)
      await page.setViewportSize({ width: 720, height: 900 });
      await initSurvey(page, framework, topNarrowJson);
      await applyHeaderAccentBackgroundColor(page);
      await page.evaluate(() => {
        (<any>window).survey.progressBarType = "pages";
        (<any>window).survey.progressBarShowNavigationText = true;
        (<any>window).survey.currentPageNo = 1;
      });

      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-top-navigation-text-narrow-scroll.png");
    });

    test("Check survey with progress top buttons - skipped pages stay gray", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, json);
      await applyHeaderAccentBackgroundColor(page);
      await page.evaluate(() => {
        (<any>window).survey.progressBarShowNavigationText = true;
        (<any>window).survey.currentPageNo = 3;
      });

      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-top-buttons-skipped-pages.png");
    });

    test("Check survey with progress top buttons - advanced header", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, json);
      await page.evaluate(() => {
        (<any>window).survey.progressBarShowNavigationText = true;
        (<any>window).survey.headerView = "advanced";
        (<any>window).survey.currentPageNo = 1;
      });

      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-top-buttons-advanced-header.png");
    });

    test("Check survey with progress bottom buttons", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, json);
      await applyHeaderAccentBackgroundColor(page);
      await page.evaluate(() => {
        (<any>window).survey.progressBarShowNavigationText = true;
        (<any>window).survey.progressBarLocation = "bottom";
        (<any>window).survey.currentPageNo = 1;
      });

      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-bottom-buttons.png");
    });

    test("Check survey with progress buttons - pre-filled data marks pages as passed", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, {
        pages: [
          {
            name: "page1",
            elements: [
              { type: "text", name: "question1" },
              { type: "text", name: "question5" }
            ]
          },
          {
            name: "page2",
            elements: [
              { type: "text", name: "question2", isRequired: true },
              { type: "radiogroup", name: "question8", isRequired: true, choices: ["Item 1", "Item 2", "Item 3"] }
            ]
          },
          {
            name: "page3",
            elements: [{ type: "text", name: "question3" }]
          },
          {
            name: "page4",
            elements: [{ type: "text", name: "question4" }]
          },
          {
            name: "page5",
            elements: [{ type: "text", name: "question6" }]
          },
          {
            name: "page6",
            elements: [{ type: "text", name: "question7" }]
          }
        ],
        showProgressBar: true,
        progressBarLocation: "aboveheader",
        progressBarShowNavigationText: true,
        progressBarShowPageNumbers: true
      });
      await page.evaluate(() => {
        (<any>window).survey.data = {
          "question1": "1",
          "question5": "1",
          "question2": "2",
          "question3": "333",
          "question4": "444"
        };
        (<any>window).survey.currentPageNo = 3;
      });

      await compareMaskedScreenshot(page, ".sd-container-modern", "survey-progress-bar-prefilled-data-passed.png");
    });
  });
});