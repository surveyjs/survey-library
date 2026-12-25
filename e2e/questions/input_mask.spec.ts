import { frameworks, url, initSurvey, getSurveyResult, getData, test, expect, getButtonByText, loadSurveyLocales } from "../helper";

const title = "Input mask";

frameworks.forEach((framework) => {
  test.describe(`${framework} ${title}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`${url}${framework}`);
    });

    test("Save unmasked value", async ({ page }) => {
      await initSurvey(page, framework, {
        autoFocusFirstQuestion: true,
        elements: [
          {
            name: "name",
            type: "text",
            maskType: "pattern",
            maskSettings: {
              pattern: "+99-99"
            }
          }]
      });

      await expect(page.locator(".sd-formbox__input").first()).toBeFocused();
      await page.keyboard.type("1234");
      expect(await page.locator("input").first().inputValue()).toBe("+12-34");
      await getButtonByText(page, "Complete").click();

      const surveyResult = await getSurveyResult(page);
      expect(surveyResult).toEqual({
        name: "1234",
      });
    });

    test("RTL survey: masked value keeps its field order and the caret stays logical", async ({ page }) => {
      await loadSurveyLocales(page, framework);
      await initSurvey(page, framework, {
        locale: "ar",
        autoFocusFirstQuestion: true,
        elements: [
          {
            name: "phone",
            type: "text",
            maskType: "pattern",
            maskSettings: { pattern: "+1 (999) 999-9999" }
          },
          {
            name: "date",
            type: "text",
            maskType: "datetime"
          }]
      });
      const input = page.locator(".sd-formbox__input").first();
      const dateInput = page.locator(".sd-formbox__input").nth(1);
      const hint = page.locator(".sd-formbox__mask").first().locator(".sd-formbox__mask-hint");
      const getCursor = async () => {
        return await page.evaluate(() => {
          return ((window as any).survey.rootElement.getRootNode().activeElement as HTMLInputElement).selectionStart;
        });
      };

      await expect(input).toBeFocused();
      await expect(page.locator("[dir='rtl']").first()).toBeVisible();
      await expect(input).toHaveClass(/sd-formbox__input--mask/);
      await expect(input).toHaveCSS("direction", "ltr");
      // The unfilled tail is a hint beside the filled part, so that part stays left-aligned.
      await expect(input).toHaveCSS("text-align", "left");
      await expect(input).toHaveValue("");
      await expect(hint.locator("span").last()).toHaveText("+1 (___) ___-____");

      await page.keyboard.type("555");
      expect(await input.inputValue()).toBe("+1 (555) ");
      await expect(hint.locator("span").last()).toHaveText("___-____");
      expect(await getCursor()).toBe(9);

      // the input is a left-to-right run now, so ArrowLeft moves the caret back logically as well as visually
      await page.keyboard.press("ArrowLeft");
      expect(await getCursor()).toBe(8);
      await page.keyboard.press("End");
      await page.keyboard.type("1234567");
      expect(await input.inputValue()).toBe("+1 (555) 123-4567");
      await expect(hint).toHaveCount(0);
      await expect(input).toHaveCSS("text-align", "right");

      // the datetime mask keeps the latin placeholder symbols in an rtl locale, so it is a left-to-right run too
      await expect(dateInput).toHaveValue("");
      await expect(dateInput).toHaveCSS("direction", "ltr");

      await getButtonByText(page, "إرسال البيانات").click(); // eslint-disable-line surveyjs/eslint-plugin-i18n/only-english-or-code
      const surveyResult = await getSurveyResult(page);
      expect(surveyResult).toEqual({ phone: "15551234567" });
    });

    test("RTL survey: Arabic-Indic digits are accepted and stored as ASCII", async ({ page }) => {
      await loadSurveyLocales(page, framework);
      await initSurvey(page, framework, {
        locale: "ar",
        autoFocusFirstQuestion: true,
        elements: [
          {
            name: "phone",
            type: "text",
            maskType: "pattern",
            maskSettings: { pattern: "+1 (999) 999-9999" }
          },
          {
            name: "date",
            type: "text",
            maskType: "datetime"
          }]
      });
      const phoneInput = page.locator(".sd-formbox__input").first();
      const dateInput = page.locator(".sd-formbox__input").nth(1);
      const phoneHint = page.locator(".sd-formbox__mask").first().locator(".sd-formbox__mask-hint");
      const getCursor = async () => {
        return await page.evaluate(() => {
          return ((window as any).survey.rootElement.getRootNode().activeElement as HTMLInputElement).selectionStart;
        });
      };

      await expect(phoneInput).toBeFocused();
      await page.keyboard.type("٥٥٥"); // eslint-disable-line surveyjs/eslint-plugin-i18n/only-english-or-code
      expect(await phoneInput.inputValue()).toBe("+1 (555) ");
      await expect(phoneHint.locator("span").last()).toHaveText("___-____");
      expect(await getCursor()).toBe(9);
      await page.keyboard.type("۱۲۳"); // eslint-disable-line surveyjs/eslint-plugin-i18n/only-english-or-code
      expect(await phoneInput.inputValue()).toBe("+1 (555) 123-");
      await expect(phoneHint.locator("span").last()).toHaveText("____");
      expect(await getCursor()).toBe(13);

      // replace a selected digit, then Delete and Backspace in the middle
      await phoneInput.evaluate((el: HTMLInputElement) => el.setSelectionRange(5, 6));
      await page.keyboard.type("٩"); // eslint-disable-line surveyjs/eslint-plugin-i18n/only-english-or-code
      expect(await phoneInput.inputValue()).toBe("+1 (595) 123-");
      expect(await getCursor()).toBe(6);
      await page.keyboard.press("Delete");
      expect(await phoneInput.inputValue()).toBe("+1 (591) 23");
      await expect(phoneHint.locator("span").last()).toHaveText("_-____");
      await page.keyboard.press("Backspace");
      expect(await phoneInput.inputValue()).toBe("+1 (512) 3");
      await expect(phoneHint.locator("span").last()).toHaveText("__-____");
      expect(await getCursor()).toBe(5);
      await page.keyboard.press("End");
      await page.keyboard.type("٤٥٦٧٨٩"); // eslint-disable-line surveyjs/eslint-plugin-i18n/only-english-or-code
      expect(await phoneInput.inputValue()).toBe("+1 (512) 345-6789");

      // the paste / autofill path goes through the change event with the whole element text;
      // the arabic locale preset is day-first
      await dateInput.click();
      await expect(dateInput).toHaveValue("");
      await expect(page.locator(".sd-formbox__mask").nth(1).locator(".sd-formbox__mask-hint span").last()).toHaveText("dd/mm/yyyy");
      await dateInput.evaluate((el: HTMLInputElement) => {
        el.value = "٢٥/١٢/٢٠٠٠"; // eslint-disable-line surveyjs/eslint-plugin-i18n/only-english-or-code
        el.dispatchEvent(new Event("change", { bubbles: true }));
      });
      await expect(dateInput).toHaveValue("25/12/2000");

      await getButtonByText(page, "إرسال البيانات").click(); // eslint-disable-line surveyjs/eslint-plugin-i18n/only-english-or-code
      const surveyResult = await getSurveyResult(page);
      expect(surveyResult).toEqual({ phone: "15123456789", date: "2000-12-25" });
    });

    test("Cursor position on click", async ({ page }) => {
      await initSurvey(page, framework, {
        autoFocusFirstQuestion: true,
        elements: [
          {
            name: "name",
            type: "text",
            maskType: "pattern",
            maskSettings: {
              pattern: "+99-99"
            }
          },
          {
            name: "name1",
            type: "text",
            defaultValue: "1234",
            maskType: "pattern",
            maskSettings: {
              pattern: "+99-99"
            }
          }]
      });

      const getCursor = async () => {
        return await page.evaluate(() => {
          return ((window as any).survey.rootElement.getRootNode().activeElement as HTMLInputElement).selectionStart;
        });
      };

      await expect(page.locator(".sd-formbox__input").first()).toBeFocused();
      expect(await getCursor()).toBe(0);
      await page.locator(".sd-formbox__input").nth(0).click();
      expect(await getCursor()).toBe(0);
      await page.locator(".sd-formbox__input").nth(1).click();
      expect(await getCursor()).toBe(6);
    });

    test("An invalid value is not always cleared", async ({ page }) => {
      await initSurvey(page, framework, {
        autoFocusFirstQuestion: true,
        pages: [
          {
            name: "page1",
            elements: [
              {
                type: "text",
                name: "question1",
                maskType: "pattern",
                maskSettings: {
                  pattern: "99999",
                },
              },
            ],
          },
        ],
      });
      const getQuestionValue = async () => {
        return await page.evaluate(() => {
          return (window as any).survey.getAllQuestions()[0].value;
        });
      };
      const hint = page.locator(".sd-formbox__mask-hint span:last-child");
      await expect(page.locator(".sd-formbox__input").first()).toBeFocused();
      expect(await page.locator("input").first().inputValue()).toBe("");
      await expect(hint).toHaveText("_____");
      expect(await getQuestionValue()).toBeUndefined();

      await page.keyboard.type("123");
      expect(await page.locator("input").first().inputValue()).toBe("123");
      await expect(hint).toHaveText("__");
      expect(await getQuestionValue()).toBeUndefined();

      await page.keyboard.press("Tab");
      expect(await page.locator("input").first().inputValue()).toBe("123");
      await expect(hint).toHaveText("__");
      expect(await getQuestionValue()).toBeUndefined();

      await page.locator("input").first().click();
      await page.keyboard.type("4");
      expect(await page.locator("input").first().inputValue()).toBe("1234");
      expect(await getQuestionValue()).toBeUndefined();

      await page.keyboard.press("Tab");
      expect(await page.locator("input").first().inputValue()).toBe("1234");
      await expect(hint).toHaveText("_");
      expect(await getQuestionValue()).toBeUndefined();

      await page.locator("input").first().click();
      await page.keyboard.type("5");
      expect(await page.locator("input").first().inputValue()).toBe("12345");
      expect(await getQuestionValue()).toBeUndefined();

      await page.keyboard.press("Tab");
      expect(await page.locator("input").first().inputValue()).toBe("12345");
      await expect(page.locator(".sd-formbox__mask-hint")).toHaveCount(0);
      expect(await getQuestionValue()).toBe("12345");
    });

    test("Show placeholder if value is empty", async ({ page }) => {
      await initSurvey(page, framework, {
        elements: [
          {
            name: "question1",
            type: "text",
            maskType: "pattern",
            maskSettings: {
              pattern: "99-99"
            },
            placeholder: "Enter value..."
          }
        ]
      });

      const input = page.locator("input").first();

      const hint = page.locator(".sd-formbox__mask-hint");
      await expect(input).toHaveAttribute("placeholder", "Enter value...");
      await expect(input).toHaveValue("");
      await expect(hint).toHaveCount(0);

      await input.click();
      await expect(input).toBeFocused();
      await expect(input).toHaveValue("");
      await expect(hint).toHaveCount(0);

      await input.blur();
      await expect(input).toHaveValue("");
      await expect(hint).toHaveCount(0);

      await input.click();
      await expect(input).toBeFocused();
      await page.keyboard.type("1");
      await expect(input).toHaveValue("1");
      await expect(hint.locator("span").last()).toHaveText("_-__");
      await page.keyboard.type("234");
      await expect(input).toHaveValue("12-34");
      await expect(hint).toHaveCount(0);

      await input.blur();
      await expect(input).toHaveValue("12-34");

      await input.click();
      await expect(input).toBeFocused();
      await expect(input).toHaveValue("12-34");
    });

    test("The unfilled part of a pattern and a datetime mask is rendered as a hint after the entered text", async ({ page }) => {
      await initSurvey(page, framework, {
        autoFocusFirstQuestion: true,
        elements: [
          { name: "phone", type: "text", maskType: "pattern", maskSettings: { pattern: "+1 (999) 999-9999" } },
          { name: "date", type: "text", maskType: "datetime", maskSettings: { pattern: "mm/dd/yyyy" } }
        ]
      });
      const phoneInput = page.locator(".sd-formbox__input").nth(0);
      const dateInput = page.locator(".sd-formbox__input").nth(1);
      const phoneHint = page.locator(".sd-formbox__mask").nth(0).locator(".sd-formbox__mask-hint");
      const dateHint = page.locator(".sd-formbox__mask").nth(1).locator(".sd-formbox__mask-hint");

      await expect(phoneInput).toBeFocused();
      await expect(phoneInput).toHaveValue("");
      await expect(phoneHint.locator("span").first()).toHaveText("");
      await expect(phoneHint.locator("span").last()).toHaveText("+1 (___) ___-____");

      await page.keyboard.type("555");
      await expect(phoneInput).toHaveValue("+1 (555) ");
      await expect(phoneHint.locator("span").last()).toHaveText("___-____");

      await page.keyboard.type("1234567");
      await expect(phoneInput).toHaveValue("+1 (555) 123-4567");
      await expect(phoneHint).toHaveCount(0);

      await dateInput.click();
      await expect(dateInput).toHaveValue("");
      await expect(dateHint.locator("span").last()).toHaveText("mm/dd/yyyy");
      await page.keyboard.type("1225");
      await expect(dateInput).toHaveValue("12/25/");
      await expect(dateHint.locator("span").last()).toHaveText("yyyy");
      await page.keyboard.type("2000");
      await expect(dateInput).toHaveValue("12/25/2000");
      await expect(dateHint).toHaveCount(0);

      await getButtonByText(page, "Complete").click();
      const surveyResult = await getSurveyResult(page);
      expect(surveyResult).toEqual({ phone: "15551234567", date: "2000-12-25" });
    });

    test("mask and maxlength", async ({ page }) => {
      await initSurvey(page, framework, {
        autoFocusFirstQuestion: true,
        "pages": [
          {
            "name": "page1",
            "elements": [
              {
                "type": "text",
                "name": "question1",
                "maskType": "numeric",
                "maxLength": 2
              }
            ]
          }
        ]
      });

      await expect(page.locator(".sd-formbox__input").first()).toBeFocused();
      expect(await page.locator("input").first().inputValue()).toBe("");

      await page.keyboard.press("1");
      expect(await page.locator("input").first().inputValue()).toBe("1");

      await page.keyboard.press("2");
      expect(await page.locator("input").first().inputValue()).toBe("12");

      await page.keyboard.press("3");
      expect(await page.locator("input").first().inputValue()).toBe("12");
    });

    test("pattern mask and maxlength: the hint ends at maxlength", async ({ page }) => {
      await initSurvey(page, framework, {
        autoFocusFirstQuestion: true,
        elements: [{ type: "text", name: "q1", maskType: "pattern", maskSettings: { pattern: "999-99" }, maxLength: 4 }]
      });
      const input = page.locator(".sd-formbox__input").first();
      const hint = page.locator(".sd-formbox__mask-hint");

      await expect(input).toBeFocused();
      await page.keyboard.type("12");
      await expect(input).toHaveValue("12");
      await expect(hint.locator("span").last()).toHaveText("_-");

      await page.keyboard.type("345");
      await expect(input).toHaveValue("123-");
      await expect(hint).toHaveCount(0);
    });

    test("A Text input allows entering values regardless readOnly: true", async ({ page }) => {
      await initSurvey(page, framework, {
        autoFocusFirstQuestion: true,
        "pages": [
          {
            "name": "page1",
            "elements": [
              {
                "type": "text",
                "name": "q1",
                "readOnly": true,
                "maskType": "numeric"
              }
            ]
          }
        ]
      });

      const inputElement = page.getByRole("textbox", { name: "q1" });
      await expect(inputElement).toBeVisible();
      await page.keyboard.press("Tab");
      expect(await inputElement.inputValue()).toBe("");

      let activeElement = await page.evaluate(() => { return (window as any).survey.rootElement.getRootNode().activeElement?.tagName; });
      expect(activeElement).toBe("INPUT");

      await page.keyboard.type("1234");
      expect(await inputElement.inputValue()).toBe("");
      await getButtonByText(page, "Complete").click();

      const surveyResult = await getSurveyResult(page);
      expect(surveyResult).toEqual({ });
    });

    const twoQuestionsJson = {
      elements: [
        {
          type: "text",
          name: "phone",
          title: "Mobile phone",
          inputType: "tel",
          maskType: "pattern",
          maskSettings: { pattern: "+1 (999) 999-9999" },
        },
        {
          type: "text",
          name: "comment"
        }
      ]
    };
    const twoQuestionsSaveMaskedJson = {
      elements: [
        {
          type: "text",
          name: "phone",
          title: "Mobile phone",
          inputType: "tel",
          maskType: "pattern",
          maskSettings: { pattern: "+1 (999) 999-9999", saveMaskedValue: true },
        },
        {
          type: "text",
          name: "comment"
        }
      ]
    };
    const setDataFromCode = async (page) => {
      await page.evaluate(() => {
        (window as any).survey.data = { phone: "2345678901", comment: "abc" };
      });
    };
    const setMaskedDataFromCode = async (page) => {
      await page.evaluate(() => {
        (window as any).survey.data = { phone: "+1 (234) 567-8901", comment: "abc" };
      });
    };

    test("Set survey.data from code, the focus stays in the masked input", async ({ page }) => {
      await initSurvey(page, framework, twoQuestionsJson);

      const phoneInput = page.locator("input").nth(0);
      const commentInput = page.locator("input").nth(1);

      await phoneInput.click();
      await expect(phoneInput).toBeFocused();

      await setDataFromCode(page);

      await expect(phoneInput).toBeFocused();
      expect(await phoneInput.inputValue()).toBe("+1 (234) 567-8901");
      expect(await commentInput.inputValue()).toBe("abc");
      expect(await getData(page)).toEqual({ phone: "2345678901", comment: "abc" });
    });

    test("Set survey.data from code, the focus stays in the input without mask", async ({ page }) => {
      await initSurvey(page, framework, twoQuestionsJson);

      const phoneInput = page.locator("input").nth(0);
      const commentInput = page.locator("input").nth(1);

      await commentInput.click();
      await expect(commentInput).toBeFocused();

      await setDataFromCode(page);

      await expect(commentInput).toBeFocused();
      expect(await phoneInput.inputValue()).toBe("+1 (234) 567-8901");
      expect(await commentInput.inputValue()).toBe("abc");
      expect(await getData(page)).toEqual({ phone: "2345678901", comment: "abc" });
    });

    test("Set survey.data from code after the empty masked input lost focus", async ({ page }) => {
      await initSurvey(page, framework, twoQuestionsJson);

      const phoneInput = page.locator("input").nth(0);
      const commentInput = page.locator("input").nth(1);

      // focus the masked input, enter nothing and move the focus away
      await phoneInput.click();
      await expect(phoneInput).toBeFocused();
      await commentInput.click();
      await expect(commentInput).toBeFocused();

      await setDataFromCode(page);

      // the question without a mask is re-rendered by the framework, wait for it
      await expect(commentInput).toHaveValue("abc");
      expect(await phoneInput.inputValue()).toBe("+1 (234) 567-8901");
      expect(await getData(page)).toEqual({ phone: "2345678901", comment: "abc" });
    });

    test("Set a value with pattern literals from code, the mask saves the masked value", async ({ page }) => {
      await initSurvey(page, framework, twoQuestionsSaveMaskedJson);

      const phoneInput = page.locator("input").nth(0);
      const commentInput = page.locator("input").nth(1);

      await phoneInput.click();
      await expect(phoneInput).toBeFocused();

      await setMaskedDataFromCode(page);

      await expect(phoneInput).toBeFocused();
      expect(await phoneInput.inputValue()).toBe("+1 (234) 567-8901");
      await expect(commentInput).toHaveValue("abc");
      expect(await getData(page)).toEqual({ phone: "+1 (234) 567-8901", comment: "abc" });
    });

    test("Set a value with pattern literals from code, the mask saves the unmasked value", async ({ page }) => {
      await initSurvey(page, framework, twoQuestionsJson);

      const phoneInput = page.locator("input").nth(0);
      const commentInput = page.locator("input").nth(1);

      await phoneInput.click();
      await expect(phoneInput).toBeFocused();

      await setMaskedDataFromCode(page);

      await expect(phoneInput).toBeFocused();
      expect(await phoneInput.inputValue()).toBe("+1 (234) 567-8901");
      await expect(commentInput).toHaveValue("abc");
      expect(await getData(page)).toEqual({ phone: "12345678901", comment: "abc" });
    });

  });
});

