import { frameworks, url, initSurvey, getSurveyResult, getSurveyData, getQuestionValue, getQuestionJson, test, expect, getButtonByText } from "../helper";

const title = "text";

const json = {
  elements: [
    {
      name: "name",
      type: "text",
      state: "expanded",
      title: "Please enter your name:",
    },
    {
      name: "birthdate",
      type: "text",
      inputType: "date",
      title: "Your birthdate:",
    },
    {
      name: "color",
      type: "text",
      inputType: "color",
      title: "Your favorite color:",
    },
    {
      name: "email",
      type: "text",
      inputType: "email",
      title: "Your e-mail:",
      isRequired: true,
      validators: [{ type: "email" }],
    },
    {
      name: "datetime",
      type: "text",
      inputType: "datetime",
      title: "Your lunch time:",
    },
    {
      name: "datetime-local",
      type: "text",
      inputType: "datetime-local",
      title: "Your supper time:",
    },
    {
      name: "month",
      type: "text",
      inputType: "month",
      title: "Your favorite month:",
    },
    {
      name: "password",
      type: "text",
      inputType: "password",
      title: "Please enter password:",
    },
    {
      name: "range",
      type: "text",
      inputType: "range",
      title: "Please set price range:",
    },
    {
      name: "tel",
      type: "text",
      inputType: "tel",
      title: "Enter your phone number",
    },
    {
      name: "time",
      type: "text",
      inputType: "time",
      title: "When do you watch TV?",
    },
    {
      name: "url",
      type: "text",
      inputType: "url",
      title: "Add link to your site please",
    },
    {
      name: "week",
      type: "text",
      inputType: "week",
      title: "Mark any week which you want",
    },
  ],
};

frameworks.forEach((framework) => {
  test.describe(`${framework} ${title}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`${url}${framework}`);
    });

    test.skip("fill text field", async ({ page }) => {
      await initSurvey(page, framework, json);
      let surveyResult;

      await page.locator("input[type=email]").fill("stub@gmail.com");
      await getButtonByText(page, "Complete").click();

      surveyResult = await getSurveyResult(page);
      expect(surveyResult).toEqual({
        email: "stub@gmail.com",
      });
    });

    // it isn't working for bootstrap and custom design (standard)
    // if (framework.indexOf("bootstrap") === -1) {
    //   test(`change size`, async ({ page }) => {
    //     await page.goto(`${url}${framework}`);
    //     const getWidth = async () => {
    //       return await page.evaluate(() => (window as any).survey.rootElement.getRootNode().querySelector("input[type=email]").clientWidth);
    //     };
    //     let oldWidth;
    //     let newWidth;

    //     oldWidth = await getWidth();

    //     await setOptions(page, "email", { size: 10 });

    //     newWidth = await getWidth();

    //     assert(oldWidth > newWidth);
    //   });
    // }

    test("check input types", async ({ page }) => {
      await initSurvey(page, framework, json);
      const types = [
        "color",
        "date",
        "datetime-local",
        "email",
        "month",
        "password",
        "range",
        "tel",
        "text",
        "time",
        "url",
        "week",
      ];

      for (let i = 0; i < types.length; i++) {
        await page.locator(`input[type=${types[i]}]`).first().hover();
      }
    });

    test("expand collapse title", async ({ page }) => {
      await initSurvey(page, framework, json);
      const title = "Please enter your name:";
      const questionTitle = page.locator("div[id$='ariaTitle']").filter({ hasText: title });
      const contentItem = page.locator("input[type='text']");

      await expect(contentItem).toBeVisible();
      await questionTitle.click();
      await expect(contentItem).not.toBeVisible();
    });

    test("click on question title state editable", async ({ page }) => {
      await initSurvey(page, framework, json, true);
      var newTitle = "MyText";
      var questionJson = JSON.parse(await getQuestionJson(page));
      var questionValue = await getQuestionValue(page);
      expect(questionValue).toBe(undefined);

      var outerSelector = ".sd-question__title";
      var innerSelector = ".sv-string-editor";
      await page.locator(outerSelector).first().click();
      await page.locator(outerSelector + " " + innerSelector).first().fill(newTitle);
      await page.locator("body").click({ position: { x: 0, y: 0 } });

      questionValue = await getQuestionValue(page);
      expect(questionValue).toBe(undefined);
      questionJson = JSON.parse(await getQuestionJson(page));
      expect(questionJson.title).toBe(newTitle);
    });

    test("Remaining character counter", async ({ page }) => {
      const characterCounter = page.locator(".sd-formbox__character-counter");

      await initSurvey(page, framework, {
        autoFocusFirstQuestion: true,
        elements: [
          {
            name: "name",
            type: "text",
            maxLength: 10,
          }]
      });

      await expect(page.locator(".sd-formbox .sd-formbox__input").first()).toBeFocused();
      expect(await characterCounter.textContent()).toBe("0/10");

      await page.keyboard.press("A");
      expect(await characterCounter.textContent()).toBe("1/10");

      await page.keyboard.type("bcd");
      expect(await characterCounter.textContent()).toBe("4/10");

      await page.keyboard.press("Backspace");
      await page.keyboard.press("Backspace");
      expect(await characterCounter.textContent()).toBe("2/10");

      await page.keyboard.press("Backspace");
      await page.keyboard.press("Backspace");
      expect(await characterCounter.textContent()).toBe("0/10");
    });

    test("Allow Space As Answer", async ({ page }) => {
      await initSurvey(page, framework, {
        autoFocusFirstQuestion: true,
        elements: [
          {
            name: "name",
            type: "text",
            maxLength: 10,
          }]
      });
      await page.evaluate(() => {
        window["survey"].getQuestionByName("name").allowSpaceAsAnswer = true;
      });

      await expect(page.locator(".sd-formbox .sd-formbox__input").first()).toBeFocused();
      await page.keyboard.press("Space");
      await getButtonByText(page, "Complete").click();

      const surveyResult = await getSurveyResult(page);
      expect(surveyResult).toEqual({
        name: " ",
      });
    });

    test("Date validation", async ({ page }) => {
      await initSurvey(page, framework, {
        elements: [
          {
            type: "text",
            name: "date1",
            defaultValue: "2020-05-04",
            inputType: "date",
            maxValueExpression: "getDate('2020-05-05')",
            maxErrorText: "Max error"
          },
          {
            type: "text",
            name: "date2",
            defaultValue: "2020-05-04",
            inputType: "date",
            validators: [
              {
                type: "expression",
                text: "Validator error",
                expression: "{date2} < getDate('2020-05-05')"
              }
            ]
          }
        ],
        checkErrorsMode: "onValueChanged",
        autoFocusFirstQuestion: true
      });

      await expect(page.locator(".sd-formbox .sd-formbox__input").first()).toBeFocused();
      await page.keyboard.press("Tab");
      await page.keyboard.press("ArrowUp");
      await page.keyboard.press("ArrowUp");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      await expect(page.locator(".sd-error__item").filter({ hasText: "Max error" })).toBeVisible();
      await page.keyboard.press("Tab");
      await page.keyboard.press("ArrowUp");
      await page.keyboard.press("ArrowUp");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      await expect(page.locator(".sd-error__item").filter({ hasText: "Validator error" })).toBeVisible();
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Shift+Tab");
      await expect(page.locator(".sd-error__item").filter({ hasText: "Validator error" })).not.toBeVisible();
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      await expect(page.locator(".sd-error__item").filter({ hasText: "Max error" })).not.toBeVisible();
    });

    test("focus but not enter value in readonly text question", async ({ page }) => {
      const json = {
        "pages": [
          {
            "name": "page1",
            "elements": [
              {
                "type": "text",
                "name": "question1",
              },
              {
                "type": "text",
                "name": "question2",
                "inputType": "color"
              },
              {
                "type": "text",
                "name": "question3",
                "inputType": "range"
              },
              {
                "type": "radiogroup",
                "name": "question4",
                "defaultValue": "Item 2",
                "choices": [
                  "Item 1",
                  "Item 2",
                  "Item 3"
                ]
              }
            ]
          }
        ],
        "readOnly": true,
        "mode": "display"
      };
      await initSurvey(page, framework, json);

      let exceptionsCount = 0;
      const colorInput = await page.locator('input[type="color"]');
      expect(await colorInput.inputValue()).toBe("#000000");
      await colorInput.click({ force: true });
      await expect(colorInput).not.toBeFocused();
      await expect(colorInput).toHaveAttribute("readonly");
      // await colorInput.evaluate(function(element) { element.value = "#ff0000"; });
      // await colorInput.press("Enter");
      await colorInput.fill("#ff0000", { timeout: 1 }).catch(() => { exceptionsCount++; });
      await colorInput.press("Tab");

      const rangeInput = await page.locator('input[type="range"]');
      expect(await rangeInput.inputValue()).toBe("50");
      await rangeInput.click({ force: true });
      await expect(rangeInput).not.toBeFocused();
      await expect(rangeInput).toHaveAttribute("readonly");
      // await rangeInput.evaluate(function(element) { element.value = 10; });
      // await rangeInput.press("Enter");
      await rangeInput.fill("10", { timeout: 1 }).catch(() => { exceptionsCount++; });
      await rangeInput.press("Tab");

      expect(exceptionsCount).toBe(2);

      const surveyResult = await getSurveyData(page);
      expect(surveyResult.question2).toEqual(undefined);
      expect(surveyResult.question3).toEqual(undefined);
    });

    test("numeric input validation - prevent 'e' character", async ({ page }) => {
      await initSurvey(page, framework, {
        autoFocusFirstQuestion: true,
        elements: [
          {
            name: "numericQ",
            type: "text",
            inputType: "number",
          }]
      });

      const input = await page.locator('input[type="number"]');
      await expect(input).toBeFocused();

      // Try to type 'e' character
      await page.keyboard.press("e");
      expect(await input.inputValue()).toBe("");

      // Try to type 'E' character
      await page.keyboard.press("E");
      expect(await input.inputValue()).toBe("");

      // Type valid number
      await page.keyboard.type("123");
      expect(await input.inputValue()).toBe("123");

      // Try to add 'e' in the middle
      await page.keyboard.press("e");
      expect(await input.inputValue()).toBe("123");
    });

    test("numeric input validation - allow exponential notation with settings.allowExponentialNotation", async ({ page }) => {
      await initSurvey(page, framework, {
        autoFocusFirstQuestion: true,
        elements: [
          {
            name: "numericQ",
            type: "text",
            inputType: "number",
          }]
      });
      await page.evaluate(() => {
        window["Survey"].settings.allowExponentialNotation = true;
      });

      const input = await page.locator('input[type="number"]');
      await expect(input).toBeFocused();

      await page.keyboard.type("1e5");
      expect(await input.inputValue()).toBe("1e5");
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => window["survey"].getQuestionByName("numericQ").value)).toBe(100000);

      await input.focus();
      await page.keyboard.press("Control+A");
      await page.keyboard.press("Delete");
      await page.keyboard.type("2.5E+2");
      expect(await input.inputValue()).toBe("2.5E+2");
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => window["survey"].getQuestionByName("numericQ").value)).toBe(250);

      await input.focus();
      await page.keyboard.press("Control+A");
      await page.keyboard.press("Delete");
      await page.keyboard.type("2.5E-3");
      expect(await input.inputValue()).toBe("2.5E-3");
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => window["survey"].getQuestionByName("numericQ").value)).toBe(0.0025);
    });

    test("numeric input validation - incomplete exponential notation shows an error with settings.allowExponentialNotation", async ({ page }) => {
      await initSurvey(page, framework, {
        autoFocusFirstQuestion: true,
        elements: [
          {
            name: "numericQ",
            type: "text",
            inputType: "number",
          }]
      });
      await page.evaluate(() => {
        window["Survey"].settings.allowExponentialNotation = true;
      });

      const input = await page.locator('input[type="number"]');
      await expect(input).toBeFocused();

      await page.keyboard.type("1e");
      let result = await page.evaluate(() => window["survey"].getQuestionByName("numericQ").validate());
      expect(result).toBe(false);

      await page.keyboard.type("3");
      result = await page.evaluate(() => window["survey"].getQuestionByName("numericQ").validate());
      expect(result).toBe(true);
    });

    test("numeric input validation after paste", async ({ page }) => {
      await initSurvey(page, framework, {
        autoFocusFirstQuestion: true,
        elements: [
          {
            name: "q1",
            type: "text",
            inputType: "number",
          }
        ]
      });

      const input = await page.locator('input[type="number"]');
      await expect(input).toBeFocused();
      await page.evaluate(() => navigator.clipboard.writeText("e123"));
      await page.keyboard.press("Control+V");
      expect(await input.inputValue()).toBe("");

      let result = await page.evaluate(() => window["survey"].getQuestionByName("q1").validate());
      expect(result).toBe(false);

      await page.evaluate(() => navigator.clipboard.writeText("123"));
      await page.keyboard.press("Control+A");
      await page.keyboard.press("Delete");
      await page.keyboard.press("Control+V");
      expect(await input.inputValue()).toBe("123");
      result = await page.evaluate(() => window["survey"].getQuestionByName("q1").validate());
      expect(result).toBe(true);
    });

    test("numeric input validation - prevent '+' character", async ({ page }) => {
      await initSurvey(page, framework, {
        autoFocusFirstQuestion: true,
        elements: [
          {
            name: "numericQ",
            type: "text",
            inputType: "number",
          }]
      });

      const input = await page.locator('input[type="number"]');
      await expect(input).toBeFocused();

      // Try to type '+' character
      await page.keyboard.press("+");
      expect(await input.inputValue()).toBe("");

      // Type valid number
      await page.keyboard.type("123");
      expect(await input.inputValue()).toBe("123");
    });

    test("numeric input validation - prevent '-' at non-first position", async ({ page }) => {
      await initSurvey(page, framework, {
        autoFocusFirstQuestion: true,
        elements: [
          {
            name: "numericQ",
            type: "text",
            inputType: "number",
          }]
      });

      const input = await page.locator('input[type="number"]');
      await expect(input).toBeFocused();

      // Type valid negative number
      await page.keyboard.type("-123");
      expect(await input.inputValue()).toBe("-123");

      // Clear and try to add '-' in the middle
      await page.keyboard.press("Control+A");
      await page.keyboard.press("Backspace");
      expect(await input.inputValue()).toBe("");
      await page.keyboard.type("123");
      expect(await input.inputValue()).toBe("123");
      await page.keyboard.press("Home");
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("-");
      expect(await input.inputValue()).toBe("123");
    });

    test("numeric input validation - prevent '-' when min >= 0", async ({ page }) => {
      await initSurvey(page, framework, {
        autoFocusFirstQuestion: true,
        elements: [
          {
            name: "numericQ",
            type: "text",
            inputType: "number",
            min: 0
          }]
      });

      const input = await page.locator('input[type="number"]');
      await expect(input).toBeFocused();

      // Try to type '-' character
      await page.keyboard.press("-");
      expect(await input.inputValue()).toBe("");

      // Type valid positive number
      await page.keyboard.type("123");
      expect(await input.inputValue()).toBe("123");
    });

    test("numeric input validation - allow '-' when min < 0", async ({ page }) => {
      await initSurvey(page, framework, {
        autoFocusFirstQuestion: true,
        elements: [
          {
            name: "numericQ",
            type: "text",
            inputType: "number",
            min: -10
          }]
      });

      const input = await page.locator('input[type="number"]');
      await expect(input).toBeFocused();

      // Type negative number
      await page.keyboard.type("-5");
      expect(await input.inputValue()).toBe("-5");
    });

    test("numeric input validation - allow control keys", async ({ page }) => {
      await initSurvey(page, framework, {
        autoFocusFirstQuestion: true,
        elements: [
          {
            name: "numericQ",
            type: "text",
            inputType: "number",
          }]
      });

      const input = await page.locator('input[type="number"]');
      await expect(input).toBeFocused();

      // Type a number
      await page.keyboard.type("123");
      expect(await input.inputValue()).toBe("123");

      // Use backspace
      await page.keyboard.press("Backspace");
      expect(await input.inputValue()).toBe("12");

      // Use arrow keys
      await page.keyboard.press("Home");
      await page.keyboard.press("Delete");
      expect(await input.inputValue()).toBe("2");

      // Use Ctrl+A and Delete
      await page.keyboard.press("Control+A");
      await page.keyboard.press("Delete");
      expect(await input.inputValue()).toBe("");
    });

    test("left titles stay centered on the text input when they wrap, Bug#12651", async ({ page }) => {
      await initSurvey(page, framework, {
        showQuestionNumbers: "off",
        elements: [{
          type: "panel",
          name: "details",
          questionTitleLocation: "left",
          questionTitleWidth: "150px",
          elements: [
            { type: "text", name: "city", title: "City" },
            { type: "text", name: "hours", inputType: "number", title: "Contracted hours of employment" },
            { type: "text", name: "number", title: "Assignment number", description: "Enter eight digits", descriptionLocation: "underInput" }
          ]
        }]
      });

      const questions = page.locator(".sd-question");
      await expect(questions).toHaveCount(3);
      const heights = [];
      for (const question of await questions.all()) {
        const title = (await question.locator(".sd-question__title").boundingBox())!;
        const input = (await question.locator(".sd-text").boundingBox())!;
        heights.push(title.height);
        expect(title.y + title.height / 2).toBeCloseTo(input.y + input.height / 2, 0);
      }
      expect(heights[1]).toBeGreaterThan(heights[0]);
      expect(heights[2]).toBeGreaterThan(heights[0]);
    });

    test("readOnlyMode view: a long value without spaces wraps inside the question, Bug#12465", async ({ page }) => {
      await page.setViewportSize({ width: 600, height: 600 });
      const longValue = "a".repeat(300);
      await initSurvey(page, framework, {
        readOnlyMode: "view",
        showNavigationButtons: false,
        elements: [
          { type: "text", name: "hash", readOnly: true, defaultValue: longValue },
          { type: "text", name: "words", readOnly: true, defaultValue: "short words " + longValue + " end" },
          { type: "text", name: "left", titleLocation: "left", readOnly: true, defaultValue: longValue },
          { type: "text", name: "row1", readOnly: true, defaultValue: longValue },
          { type: "text", name: "row2", startWithNewLine: false, readOnly: true, defaultValue: longValue }
        ]
      });

      const views = page.locator(".sd-view");
      await expect(views).toHaveCount(5);
      for (let i = 0; i < 5; i++) {
        const view = views.nth(i);
        const size = await view.evaluate((el: HTMLElement) => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, height: el.offsetHeight }));
        expect(size.scrollWidth).toBeLessThanOrEqual(size.clientWidth);
        expect(size.clientWidth).toBeLessThanOrEqual(600);
        expect(size.height).toBeGreaterThan(40);
      }
      await expect(views.nth(1)).toContainText("short words");
    });
  });
});
