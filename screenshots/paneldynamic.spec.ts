import { expect } from "@playwright/test";
import { frameworks, url, initSurvey, compareScreenshot, resetFocusToBody, baseTest as test } from "../e2e/helper";
import { assignDeferredSource, answerReads, stopLoadingSpinners } from "../e2e/remoteSourceHelper";

const title = "Paneldynamic Screenshot";

var json = {
  showQuestionNumbers: false,
  width: "900px",
  elements: [
    {
      type: "paneldynamic",
      name: "applications",
      title: "What application do you use?",
      displayMode: "carousel",
      templateTitle: "{panel.application}",
      templateElements: [
        {
          name: "application",
          type: "dropdown",
          title: "Application",
          defaultValue: "Adobe Photoshop",
          choices: [
            "Adobe Photoshop",
          ],
        },
        {
          name: "often",
          type: "radiogroup",
          title: "How often do you use this applications?",
          choices: ["Rare", "Sometimes", "Always"]
        }
      ],
      panelCount: 2,
      noEntriesText: "You can add as many applications as you want.\nJust click the button below to start.",
      addPanelText: "Add application",
      removePanelText: "Remove application",
      maxWidth: "768px",
      minWidth: "768px",
      width: "768px"
    },
  ]
};

frameworks.forEach(framework => {
  test.describe(`${framework} ${title}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`${url}${framework}`);
    });

    test("Paneldynamic progressTop mode", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, json);
      const paneldynamicRoot = page.locator(".sd-question--paneldynamic");

      await page.evaluate(() => {
        (window as any).survey.getQuestionByName("applications").currentIndex = 2;
      });
      await compareScreenshot(page, paneldynamicRoot, "paneldynamic-progress-top.png");

      await page.evaluate(() => {
        (window as any).survey.getAllQuestions()[0].allowRemovePanel = false;
      });
      await compareScreenshot(page, paneldynamicRoot, "paneldynamic-without-remove-button.png");

      await page.evaluate(() => {
        (window as any).survey.getQuestionByName("applications").panelCount = 0;
      });
      await compareScreenshot(page, paneldynamicRoot, "paneldynamic-empty.png");
    });

    test("Paneldynamic list mode", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1920 });
      await initSurvey(page, framework, json);
      const paneldynamicRoot = page.locator(".sd-question--paneldynamic");

      await resetFocusToBody(page);
      await page.evaluate(() => {
        (window as any).survey.getQuestionByName("applications").displayMode = "list";
      });
      await compareScreenshot(page, paneldynamicRoot, "paneldynamic-list.png");
    });

    // On a phone the Add button under the placeholder keeps its own width instead of stretching like the footer buttons.
    test("Paneldynamic empty, mobile", async ({ page }) => {
      await page.setViewportSize({ width: 420, height: 900 });
      await initSurvey(page, framework, {
        showQuestionNumbers: false,
        elements: [{
          type: "paneldynamic",
          name: "applications",
          title: "What application do you use?",
          panelCount: 0,
          noEntriesText: "You can add as many applications as you want.\nJust click the button below to start.",
          addPanelText: "Add application",
          templateElements: [{ type: "text", name: "application", title: "Application" }]
        }]
      });
      const paneldynamicRoot = page.locator(".sd-question--paneldynamic");
      await expect(page.locator(".sd-question--mobile.sd-question--paneldynamic")).toBeVisible();
      await resetFocusToBody(page);
      await compareScreenshot(page, paneldynamicRoot, "paneldynamic-empty-mobile.png");
    });

    const pagerJson = (panelCount: number): any => ({
      showQuestionNumbers: false,
      elements: [{
        type: "paneldynamic",
        name: "panel",
        title: "Question title",
        pageSize: 1,
        defaultValue: Array.from({ length: panelCount }, (_, i) => ({ name: "Panel " + (i + 1) })),
        templateElements: [{ type: "text", name: "name", title: "Name" }]
      }]
    });
    [{ name: "desktop", width: 1920 }, { name: "mobile", width: 420 }].forEach(viewport => {
      test(`Paneldynamic pager, ${viewport.name}`, async ({ page }) => {
        await page.setViewportSize({ width: viewport.width, height: 1080 });
        const paneldynamicRoot = page.locator(".sd-question--paneldynamic");
        await initSurvey(page, framework, pagerJson(3));
        await resetFocusToBody(page);
        await compareScreenshot(page, paneldynamicRoot, `paneldynamic-pager-3-pages-${viewport.name}.png`);
        // Reload the page: initSurvey can't attach a second shadow root to the same host in survey-js-ui.
        await page.goto(`${url}${framework}`);
        await initSurvey(page, framework, pagerJson(12));
        await resetFocusToBody(page);
        await compareScreenshot(page, paneldynamicRoot, `paneldynamic-pager-12-pages-${viewport.name}.png`);
        // The footer row: the buttons on the left and the pager on the right; on a phone the buttons stack above it.
        await page.evaluate(() => {
          (window as any).survey.getQuestionByName("panel").footerToolbar.addAction({ id: "custom", title: "Custom Action", action: () => { } });
        });
        await compareScreenshot(page, paneldynamicRoot, `paneldynamic-pager-custom-action-${viewport.name}.png`);
        // Without the buttons the pager starts the row.
        await page.evaluate(() => {
          (window as any).survey.getQuestionByName("panel").allowAddPanel = false;
          (window as any).survey.getQuestionByName("panel").footerToolbar.getActionById("custom").visible = false;
        });
        await compareScreenshot(page, paneldynamicRoot, `paneldynamic-pager-no-buttons-${viewport.name}.png`);
      });
    });

    // Right to left: the groups mirror, "of 12" stays next to the page dropdown, and the gaps match LTR.
    test("Paneldynamic pager, rtl", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await page.evaluate(() => {
        document.body.setAttribute("dir", "rtl");
      });
      await initSurvey(page, framework, pagerJson(12));
      await resetFocusToBody(page);
      await compareScreenshot(page, page.locator(".sd-question--paneldynamic"), "paneldynamic-pager-12-pages-rtl.png");
      await page.evaluate(() => {
        document.body.setAttribute("dir", "ltr");
      });
    });

    // On a phone the page list is a sheet: a pick is marked until Apply; from 10 pages it has a filter.
    test("Paneldynamic pager, the page list on a phone", async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      for (const pageCount of [9, 12]) {
        // A fresh page for each survey: initSurvey can't attach a second shadow root to the same host in survey-js-ui.
        await page.goto(`${url}${framework}`);
        await initSurvey(page, framework, pagerJson(pageCount));
        await page.locator(".sd-pager__page").click();
        const sheet = page.locator(".sv-popup--sheet");
        await expect(sheet).toBeVisible();
        await sheet.getByRole("menuitemradio", { name: "2", exact: true }).click();
        await resetFocusToBody(page);
        await compareScreenshot(page, undefined, `paneldynamic-pager-sheet-${pageCount}-pages.png`);
        await sheet.locator(".sv-popup__close-button").click();
        await expect(sheet).toBeHidden();
      }
    });

    test("Paneldynamic pager, an unknown page count", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, {
        showQuestionNumbers: false,
        elements: [{
          type: "paneldynamic",
          name: "panel",
          title: "Question title",
          pageSize: 1,
          templateElements: [{ type: "text", name: "name", title: "Name" }]
        }]
      });
      // A source that pages and answers later, without a total: the count stays unknown.
      await page.evaluate(() => {
        const records = Array.from({ length: 25 }, (_, i) => ({ id: i, name: "Panel " + (i + 1) }));
        (window as any).survey.getQuestionByName("panel").dataSource = {
          capabilities: { paging: true, filtering: true, sorting: true },
          keyField: "id",
          read: (request: any) => new Promise(resolve => setTimeout(() => {
            resolve({ records: records.slice(request.skip, request.skip + request.take) });
          }, 10))
        };
      });
      const paneldynamicRoot = page.locator(".sd-question--paneldynamic");
      await expect(page.locator(".sd-pager__page")).toBeEnabled();
      await expect(paneldynamicRoot.locator("input").first()).toHaveValue("Panel 1");
      await resetFocusToBody(page);
      await compareScreenshot(page, paneldynamicRoot, "paneldynamic-pager-unknown-count.png");
    });

    test("Check paneldynamic with custom actions", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, {});
      await page.evaluate((json) => {
        window["survey"].onGetPanelFooterActions.add((_, opt) => {
          opt.actions.push({
            title: "Duplicate",
            action: () => { }
          });
        });
        window["survey"].fromJSON(json);
      }, json);

      const paneldynamicRoot = page.locator(".sd-question--paneldynamic");

      await resetFocusToBody(page);
      await compareScreenshot(page, paneldynamicRoot, "paneldynamic-with-custom-actions.png");
    });

    test("Two Paneldynamics in one row", async ({ page }) => {
      const json = {
        showQuestionNumbers: true,
        elements: [
          {
            type: "panel",
            title: "Panel",
            elements: [
              {
                type: "paneldynamic",
                name: "nested_paneldynamic",
                title: "Paneldynamic",
                panelCount: 1,
                templateElements: [{
                  name: "q2",
                  title: "Text question",
                  type: "text"
                }]
              },
              {
                type: "paneldynamic",
                name: "nested_paneldynamic2",
                title: "Paneldynamic",
                startWithNewLine: false,
                panelCount: 1,
                templateElements: [{
                  name: "q2",
                  title: "Text question",
                  type: "text"
                }]
              }
            ]
          }
        ]
      };
      await page.setViewportSize({ width: 1920, height: 1920 });
      await initSurvey(page, framework, json);
      await resetFocusToBody(page);
      await compareScreenshot(page, page.locator(".sd-panel").first(), "two-paneldynamic-in-one-row.png");
    });

    test("Navigation panel by tabs", async ({ page }) => {
      const json = {
        showQuestionNumbers: true,
        "logoPosition": "right",
        "pages": [
          {
            "name": "page1",
            "elements": [
              {
                type: "paneldynamic",
                name: "relatives",
                title: "Panel Dynamic",
                displayMode: "tab",
                templateTitle: "Information about: {panel.relativeType}",
                templateElements: [
                  {
                    name: "relativeType",
                    type: "dropdown",
                    title: "Relative",
                    choices: [
                      "father",
                      "mother",
                      "brother",
                      "sister",
                      "son",
                      "daughter"
                    ],
                    isRequired: true
                  },
                  {
                    name: "isalive",
                    type: "radiogroup",
                    title: "Alive?",
                    startWithNewLine: false,
                    isRequired: true,
                    colCount: 0,
                    choices: ["Yes", "No"]
                  },
                  {
                    name: "liveage",
                    type: "dropdown",
                    title: "Age",
                    isRequired: true,
                    startWithNewLine: false,
                    visibleIf: "{panel.isalive} = 'Yes'",
                    choicesMin: 1,
                    choicesMax: 115
                  },
                  {
                    name: "deceasedage",
                    type: "dropdown",
                    title: "Deceased Age",
                    isRequired: true,
                    startWithNewLine: false,
                    visibleIf: "{panel.isalive} = 'No'",
                    choices: [
                      {
                        value: -1,
                        text: "Unknown"
                      }
                    ],
                    choicesMin: 1,
                    choicesMax: 115
                  },
                  {
                    name: "causeofdeathknown",
                    type: "radiogroup",
                    title: "Cause of Death Known?",
                    isRequired: true,
                    colCount: 0,
                    startWithNewLine: false,
                    visibleIf: "{panel.isalive} = 'No'",
                    choices: ["Yes", "No"]
                  },
                  {
                    name: "causeofdeath",
                    type: "text",
                    title: "Cause of Death",
                    isRequired: true,
                    startWithNewLine: false,
                    visibleIf:
                  "{panel.isalive} = 'No' and {panel.causeofdeathknown} = 'Yes'"
                  }
                ],
                panelCount: 2,
                addPanelText: "Add a blood relative",
                removePanelText: "Remove the relative"
              }
            ]
          }
        ]
      };

      await page.setViewportSize({ width: 1280, height: 900 });
      await initSurvey(page, framework, json);
      await resetFocusToBody(page);
      const paneldynamicRoot = page.locator(".sd-question--paneldynamic");
      await compareScreenshot(page, paneldynamicRoot, "paneldynamic-tabs-with-title.png");

      await page.hover("button:has-text('Panel 2')");
      await compareScreenshot(page, paneldynamicRoot, "paneldynamic-tabs-hover-tab.png");

      await page.evaluate(() => {
        (window as any).survey.getQuestionByName("relatives").titleLocation = "hidden";
        (window as any).survey.getQuestionByName("relatives").templateQuestionTitleLocation = "hidden";
      });
      await compareScreenshot(page, paneldynamicRoot, "paneldynamic-tabs-without-title.png");

      await page.evaluate(() => {
        (window as any).survey.getQuestionByName("relatives").panelCount = 15;
      });
      await compareScreenshot(page, paneldynamicRoot, "paneldynamic-tabs-responsiveness.png");

      await page.hover(".sv-dots");
      await compareScreenshot(page, paneldynamicRoot, "paneldynamic-tabs-responsiveness-hover.png");
    });

    test("Paneldynamic without buttons", async ({ page }) => {
      const json = {
        showQuestionNumbers: true,
        "logoPosition": "right",
        "pages": [
          {
            "name": "page1",
            "elements": [
              {
                type: "paneldynamic",
                name: "relatives",
                title: "Panel Dynamic",
                templateTitle: "Information about: {panel.relativeType}",
                templateElements: [
                  {
                    name: "relativeType",
                    type: "dropdown",
                    title: "Relative",
                    choices: [
                      "father",
                      "mother",
                      "brother",
                      "sister",
                      "son",
                      "daughter"
                    ],
                    isRequired: true
                  },
                  {
                    name: "isalive",
                    type: "radiogroup",
                    title: "Alive?",
                    startWithNewLine: false,
                    isRequired: true,
                    colCount: 0,
                    choices: ["Yes", "No"]
                  },
                  {
                    name: "liveage",
                    type: "dropdown",
                    title: "Age",
                    isRequired: true,
                    startWithNewLine: false,
                    visibleIf: "{panel.isalive} = 'Yes'",
                    choicesMin: 1,
                    choicesMax: 115
                  },
                  {
                    name: "deceasedage",
                    type: "dropdown",
                    title: "Deceased Age",
                    isRequired: true,
                    startWithNewLine: false,
                    visibleIf: "{panel.isalive} = 'No'",
                    choices: [
                      {
                        value: -1,
                        text: "Unknown"
                      }
                    ],
                    choicesMin: 1,
                    choicesMax: 115
                  },
                  {
                    name: "causeofdeathknown",
                    type: "radiogroup",
                    title: "Cause of Death Known?",
                    isRequired: true,
                    colCount: 0,
                    startWithNewLine: false,
                    visibleIf: "{panel.isalive} = 'No'",
                    choices: ["Yes", "No"]
                  },
                  {
                    name: "causeofdeath",
                    type: "text",
                    title: "Cause of Death",
                    isRequired: true,
                    startWithNewLine: false,
                    visibleIf:
                  "{panel.isalive} = 'No' and {panel.causeofdeathknown} = 'Yes'"
                  }
                ],
                panelCount: 1,
                maxPanelCount: 1,
                minPanelCount: 1
              }
            ]
          }
        ]
      };

      await page.setViewportSize({ width: 1280, height: 900 });
      await initSurvey(page, framework, json);
      await resetFocusToBody(page);
      const paneldynamicRoot = page.locator(".sd-question--paneldynamic");
      await compareScreenshot(page, paneldynamicRoot, "paneldynamic-without-buttons.png");
    });

    test("Paneldynamic confirm dialog", async ({ page }) => {
      const json = {
        showQuestionNumbers: true,
        "autoFocusFirstQuestion": true,
        "pages": [
          {
            "name": "page1",
            "elements": [{
              "type": "paneldynamic",
              "panelCount": 1,
              "name": "question1",
              "templateElements": [{ "type": "text", "name": "question2" }],
              "confirmDelete": true
            }]
          }
        ]
      };

      await page.setViewportSize({ width: 1280, height: 900 });
      await initSurvey(page, framework, json);

      await page.locator(".sd-formbox.sd-text .sd-formbox__input").first().fill("abc");
      await page.click(".sd-paneldynamic__remove-btn");
      await page.locator(".sv-popup--confirm .sv-popup__body-content").waitFor({ state: "visible" });
      await compareScreenshot(page, page.locator(".sv-popup--confirm .sv-popup__body-content"), "paneldynamic-confirm-dialog.png");

      await page.evaluate(async () => {
        const applyButton = (window as any).survey.rootElement.getRootNode().querySelector(".sv-popup__button--apply");
        const spanText = applyButton?.querySelector("span");
        if (spanText) spanText.innerText = "A very long long long long long text";
      });
      await compareScreenshot(page, page.locator(".sv-popup--confirm .sv-popup__body-content"), "paneldynamic-confirm-dialog--long-button-text.png");
    });

    test("tab focused state for panel dynamic", async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await initSurvey(page, framework, {
        showQuestionNumbers: true,
        "pages": [
          {
            "name": "page1",
            "elements": [
              {
                "type": "paneldynamic",
                "name": "question1",
                "templateElements": [
                  {
                    "type": "text",
                    "name": "question2"
                  }
                ],
                "panelCount": 4,
                "minPanelCount": 4,
                "displayMode": "tab"
              }
            ]
          }
        ]
      });
      await page.getByRole("button", { name: "Panel 1" }).click();
      await page.keyboard.press("Tab");
      const paneldynamicRoot = page.locator(".sd-question--paneldynamic");
      await compareScreenshot(page, paneldynamicRoot, "paneldynamic-focused-tab.png");
    });

    test("Comment bottom padding in dynamic panel", async ({ page }) => {
      await page.setViewportSize({ width: 800, height: 600 });
      const json = {
        "pages": [
          {
            "name": "page1",
            "elements": [
              {
                "type": "paneldynamic",
                "name": "question1",
                "showCommentArea": true,
                "panelCount": 1,
                "templateElements": [
                  {
                    "type": "text",
                    "name": "question2"
                  }
                ]
              }
            ]
          }
        ],
        "showQuestionNumbers": "off"
      };

      await initSurvey(page, framework, json);
      const paneldynamicRoot = page.locator(".sd-question--paneldynamic");
      await compareScreenshot(page, paneldynamicRoot, "panel-dynamic-comment.png");
    });

    // https://github.com/surveyjs/survey-library/issues/11772
    test("Paneldynamic: removePanelButtonLocation=right", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      const json = {
        "pages": [
          {
            "name": "page1",
            "elements": [
              {
                "type": "paneldynamic",
                "name": "paneldynamic",
                "templateElements": [
                  {
                    "type": "text",
                    "name": "q1"
                  },
                  {
                    "type": "text",
                    "name": "q2",
                    "visibleIf": "{panel.q1} = 'test'"
                  }
                ],
                "panelCount": 2,
                "removePanelButtonLocation": "right"
              }
            ]
          }
        ]
      };
      await initSurvey(page, framework, json);

      await page.getByRole("textbox", { name: "q1" }).first().fill("test");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      const paneldynamicRoot = page.locator(".sd-question--paneldynamic");
      await compareScreenshot(page, paneldynamicRoot, "panel-dynamic-removepanelbuttonlocation-right.png");
    });
    test("Paneldynamic: two collapsed panels", async({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, {
        elements: [
          {
            "type": "paneldynamic",
            "panelsState": "collapsed",
            "name": "panel",
            "title": "Panel",
            "templateTitle": "Nested panel",
            "panelCount": 2,
            "templateElements": [
              {
                "type": "text",
                "name": "question"
              }
            ]
          }

        ]
      });
      const paneldynamicRoot = page.locator(".sd-question--paneldynamic");
      await compareScreenshot(page, paneldynamicRoot, "paneldynamic-collapsed-panels.png");
    });
    test("Paneldynamic: singlePage mode", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, {
        "elements": [
          {
            "type": "paneldynamic",
            "name": "panel",
            "title": "Panel",
            "templateElements": [
              {
                "type": "text",
                "name": "question",
                "title": "Question"
              },
            ],
            "panelCount": 1,
          }
        ],
        "questionsOnPageMode": "singlePage"
      });
      const paneldynamicRoot = page.locator(".sd-question--paneldynamic");
      await compareScreenshot(page, paneldynamicRoot, "paneldynamic-single-page-mode.png");
    });
  });
});
frameworks.forEach(framework => {
  test.describe(`${framework} ${title} sort bar`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`${url}${framework}`);
    });
    const sortBarJson = {
      showQuestionNumbers: false,
      elements: [{
        type: "paneldynamic",
        name: "products",
        title: "Products",
        allowSort: true,
        allowAddPanel: false,
        allowRemovePanel: false,
        defaultValue: [
          { product: "Lamp", added: "2024-03-01" },
          { product: "Chair", added: "2024-01-15" }
        ],
        templateElements: [
          { type: "text", name: "product", title: "Product" },
          { type: "text", name: "added", title: "Added", inputType: "date" }
        ]
      }]
    };
    // The bar at the end of the title row on a desktop and under the title on a phone, each with the direction list open.
    for (const size of [{ name: "desktop", width: 1000, height: 700 }, { name: "mobile", width: 420, height: 900 }]) {
      test(`Paneldynamic sort bar, ${size.name}`, async ({ page }) => {
        await page.setViewportSize({ width: size.width, height: size.height });
        await initSurvey(page, framework, sortBarJson);
        await page.getByRole("button", { name: /^Sort field/ }).click();
        await page.locator(".sv-popup__container").filter({ visible: true }).getByRole("menuitemradio", { name: "Added", exact: true }).click();
        await page.getByRole("button", { name: /^Sort order/ }).click();
        await expect(page.locator(".sv-popup__container").filter({ visible: true }).getByRole("menuitemradio", { name: "Oldest first", exact: true })).toBeVisible();
        await page.mouse.move(0, 0);
        await compareScreenshot(page, undefined, `paneldynamic-sort-bar-${size.name}.png`);
      });
    }
    // Two levels on a phone: the row runs past the panel's edge and scrolls sideways; shown scrolled to its start.
    test("Paneldynamic sort bar with two levels, mobile", async ({ page }) => {
      await page.setViewportSize({ width: 420, height: 900 });
      const json = JSON.parse(JSON.stringify(sortBarJson));
      json.elements[0].maxSortLevel = 3;
      json.elements[0].templateElements.push({ type: "text", name: "category", title: "Category" });
      await initSurvey(page, framework, json);
      // Sorted after loading: a sortCriteria in the JSON together with defaultValue shows no panels (a separate bug).
      await page.evaluate(() => { (window as any).survey.getQuestionByName("products").sort([{ field: "product", direction: "asc" }, { field: "added", direction: "desc" }]); });
      const bar = page.locator(".sd-question__header .sd-question__sort-bar");
      await expect(bar).toBeVisible();
      expect(await bar.evaluate((el: HTMLElement) => el.scrollLeft)).toBe(0);
      await page.mouse.move(0, 0);
      await compareScreenshot(page, undefined, "paneldynamic-sort-bar-levels-mobile.png");
    });
  });
});

frameworks.forEach(framework => {
  test.describe(`${framework} ${title} loading overlay`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`${url}${framework}`);
    });
    test("Paneldynamic loading overlay, first read", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, {
        showQuestionNumbers: false,
        elements: [{ type: "paneldynamic", name: "panel", title: "Question title", panelCount: 0, pageSize: 1,
          templateElements: [{ type: "text", name: "col1", title: "Name" }] }]
      });
      await assignDeferredSource(page, "panel", 3);
      await expect(page.locator(".sd-records__loading-overlay")).toBeVisible();
      await stopLoadingSpinners(page);
      await compareScreenshot(page, page.locator(".sd-question--paneldynamic"), "paneldynamic-loading-first.png");
    });
    test("Paneldynamic loading overlay over a nested one", async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await initSurvey(page, framework, {
        showQuestionNumbers: false,
        elements: [{ type: "paneldynamic", name: "outer", title: "Question title", panelCount: 0, pageSize: 1,
          templateElements: [{ type: "matrixdynamic", name: "inner", title: "Inner", rowCount: 0, columns: [{ name: "c", cellType: "text" }] }] }]
      });
      await assignDeferredSource(page, "outer", 3);
      await answerReads(page);
      await page.evaluate(() => {
        const outer = (window as any).survey.getQuestionByName("outer");
        outer.panels[0].getQuestionByName("inner").dataSource = { read: () => new Promise(() => { }) };
      });
      const innerOverlay = page.locator(".sd-records__content .sd-records__content .sd-records__loading-overlay");
      await expect(innerOverlay).toBeVisible();
      // A read without a page move: a move validates the page first, and it waits for the inner read forever.
      await page.evaluate(() => { (window as any).survey.getQuestionByName("outer").refreshDataSource(); });
      await expect(innerOverlay).toBeHidden();
      await stopLoadingSpinners(page);
      await resetFocusToBody(page);
      await compareScreenshot(page, page.locator(".sd-question--paneldynamic").first(), "paneldynamic-loading-nested.png");
    });
  });
});
