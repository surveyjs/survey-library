import { frameworks, url, initSurvey, compareScreenshot, resizeToMobile, baseTest as test, expect } from "../e2e/helper";
import type { Locator, Page } from "@playwright/test";
import { calendarDay, dateTimeQuestion, fixCalendarToday, openCalendar, popupContainer, rangeQuestion, singleDateQuestion, timeButton, timeOption, timeQuestion, timeSectionOption, timeSectionSelectedClass } from "../e2e/datetimepickerHelper";

const title = "datetimepicker Screenshot";

async function shoot(page: Page, target: string | Locator, name: string): Promise<void> {
  await page.mouse.move(0, 0);
  await compareScreenshot(page, target, name, { animations: "disabled" });
}

frameworks.forEach(framework => {
  test.describe(`${framework} ${title}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await page.goto(`${url}${framework}`);
      await fixCalendarToday(page);
    });

    test("Check empty and answered question", async ({ page }) => {
      await initSurvey(page, framework, singleDateQuestion({ placeholder: "Select a date" }));
      await shoot(page, ".sd-question", "datetimepicker-empty.png");

      await page.evaluate(() => {
        (window as any).survey.getQuestionByName("date").value = "2026-11-09";
      });
      await expect(page.locator(".sd-datetimepicker__input")).toHaveValue("11/09/2026");
      await shoot(page, ".sd-question", "datetimepicker-answered.png");
    });

    test("Check mask hint", async ({ page }) => {
      await initSurvey(page, framework, singleDateQuestion());
      const input = page.locator(".sd-datetimepicker__input");
      await input.click();
      await expect(input).toHaveValue("");
      await expect(page.locator(".sd-formbox__mask-hint")).toHaveCount(0);
      await shoot(page, ".sd-question", "datetimepicker-focused-empty.png");

      await page.keyboard.type("1225");
      await expect(input).toHaveValue("12/25/");
      await expect(page.locator(".sd-formbox__mask-hint")).toContainText("yyyy");
      await shoot(page, ".sd-question", "datetimepicker-focused-hint.png");
    });

    test("Check range question", async ({ page }) => {
      await initSurvey(page, framework, rangeQuestion());
      await shoot(page, ".sd-question", "datetimepicker-range-empty.png");

      await page.evaluate(() => {
        (window as any).survey.getQuestionByName("date").value = ["2026-11-09", "2026-11-19"];
      });
      await expect(page.locator(".sd-datetimepicker__input").nth(0)).toHaveValue("11/09/2026");
      await expect(page.locator(".sd-datetimepicker__input").nth(1)).toHaveValue("11/19/2026");
      await shoot(page, ".sd-question", "datetimepicker-range-answered.png");
    });

    test("Check readonly question", async ({ page }) => {
      await initSurvey(page, framework, singleDateQuestion({ readOnly: true, defaultValue: "2026-11-09" }));
      await shoot(page, ".sd-question", "datetimepicker-readonly.png");
    });

    test("Check disabled question", async ({ page }) => {
      await initSurvey(page, framework, singleDateQuestion({ enableIf: "false", defaultValue: "2026-11-09" }));
      await shoot(page, ".sd-question", "datetimepicker-disabled.png");
    });

    test("Check preview question", async ({ page }) => {
      await initSurvey(page, framework, {
        showPreviewBeforeComplete: true,
        previewMode: "answeredQuestions",
        showQuestionNumbers: false,
        elements: [{
          type: "datetimepicker",
          name: "date",
          title: "Date",
          defaultValue: "2026-11-09"
        }]
      });
      await page.evaluate(() => {
        (window as any).survey.showPreview();
      });
      await expect(page.locator(".sd-question")).toBeVisible();
      await shoot(page, ".sd-question", "datetimepicker-preview.png");
    });

    test("Check validation error", async ({ page }) => {
      await initSurvey(page, framework, {
        showQuestionNumbers: false,
        checkErrorsMode: "onValueChanged",
        elements: [{
          type: "datetimepicker",
          name: "date",
          title: "Date",
          min: "2026-11-10",
          max: "2026-11-20",
          minErrorText: "Too early",
          maxErrorText: "Too late"
        }]
      });
      await page.evaluate(() => {
        (window as any).survey.getQuestionByName("date").value = "2026-11-01";
      });
      await expect(page.locator(".sd-error__item").filter({ hasText: "Too early" })).toBeVisible();
      await shoot(page, ".sd-question", "datetimepicker-error.png");
    });

    test("Check time list", async ({ page }) => {
      await initSurvey(page, framework, timeQuestion());
      await page.evaluate(() => {
        (window as any).survey.getQuestionByName("date").value = "10:00";
      });
      await timeButton(page).click();
      await expect(timeOption(page, "10:00")).toHaveClass(/sd-selectlist__item--selected/);
      await shoot(page, popupContainer(page).locator(".sv-popup__content"), "datetimepicker-time-list-selected.png");
    });

    test("Check time columns", async ({ page }) => {
      await initSurvey(page, framework, timeQuestion({ timeView: "multiSection" }));
      await timeButton(page).click();
      await timeSectionOption(page, "hours", "10").click();
      await timeSectionOption(page, "minutes", "00").click();
      await expect(timeSectionOption(page, "hours", "10")).toHaveClass(timeSectionSelectedClass);
      await expect(timeSectionOption(page, "minutes", "00")).toHaveClass(timeSectionSelectedClass);
      await shoot(page, popupContainer(page).locator(".sv-popup__content"), "datetimepicker-time-sections-selected.png");
    });

    test("Check date", async ({ page }) => {
      await initSurvey(page, framework, singleDateQuestion());
      await openCalendar(page);
      await calendarDay(page, "9").click();
      await page.mouse.move(0, 0);
      await expect(calendarDay(page, "9")).toHaveClass(/sv-calendar__day--selected/);
      await shoot(page, popupContainer(page).locator(".sv-popup__content"), "datetimepicker-date-selected.png");
    });

    test("Check date and time", async ({ page }) => {
      await initSurvey(page, framework, dateTimeQuestion());
      await openCalendar(page);
      await calendarDay(page, "9").click();
      await timeOption(page, "10:00").click();
      await page.mouse.move(0, 0);
      await expect(calendarDay(page, "9")).toHaveClass(/sv-calendar__day--selected/);
      await expect(timeOption(page, "10:00")).toHaveClass(/sd-selectlist__item--selected/);
      await shoot(page, popupContainer(page).locator(".sv-popup__content"), "datetimepicker-datetime-selected.png");
    });

    test("Check date and time columns", async ({ page }) => {
      await initSurvey(page, framework, dateTimeQuestion({ timeView: "multiSection" }));
      await openCalendar(page);
      await calendarDay(page, "9").click();
      await timeSectionOption(page, "hours", "10").click();
      await timeSectionOption(page, "minutes", "00").click();
      await page.mouse.move(0, 0);
      await expect(calendarDay(page, "9")).toHaveClass(/sv-calendar__day--selected/);
      await expect(timeSectionOption(page, "hours", "10")).toHaveClass(timeSectionSelectedClass);
      await expect(timeSectionOption(page, "minutes", "00")).toHaveClass(timeSectionSelectedClass);
      await shoot(page, popupContainer(page).locator(".sv-popup__content"), "datetimepicker-datetime-sections-selected.png");
    });

    test("Check mobile time list", async ({ page }) => {
      await initSurvey(page, framework, timeQuestion({ title: "Time", description: "Pick an hour." }));
      await resizeToMobile(page);
      await timeButton(page).click();
      const sheet = page.locator(".sv-popup--sheet");
      await timeOption(page, "10:00").click();
      await expect(timeOption(page, "10:00")).toHaveClass(/sd-selectlist__item--selected/);
      await shoot(page, sheet.locator(".sv-popup__container"), "datetimepicker-time-list-mobile.png");
    });

    test("Check mobile time columns", async ({ page }) => {
      await initSurvey(page, framework, timeQuestion({ timeView: "multiSection", title: "Time", description: "Pick an hour." }));
      await resizeToMobile(page);
      await timeButton(page).click();
      const sheet = page.locator(".sv-popup--sheet");
      await timeSectionOption(page, "hours", "10").click();
      await timeSectionOption(page, "minutes", "00").click();
      await expect(timeSectionOption(page, "hours", "10")).toHaveClass(timeSectionSelectedClass);
      await shoot(page, sheet.locator(".sv-popup__container"), "datetimepicker-time-sections-mobile.png");
    });

    test("Check mobile date", async ({ page }) => {
      await initSurvey(page, framework, singleDateQuestion({ title: "Date", description: "Pick a day." }));
      await resizeToMobile(page);
      await openCalendar(page);
      const sheet = page.locator(".sv-popup--sheet");
      await calendarDay(page, "9").click();
      await page.mouse.move(0, 0);
      await expect(calendarDay(page, "9")).toHaveClass(/sv-calendar__day--selected/);
      await shoot(page, sheet.locator(".sv-popup__container"), "datetimepicker-date-mobile.png");
    });

    test("Check mobile date and time", async ({ page }) => {
      await initSurvey(page, framework, dateTimeQuestion({ title: "Date and time", description: "Pick a day and an hour." }));
      await resizeToMobile(page);
      await openCalendar(page);
      const sheet = page.locator(".sv-popup--sheet");
      await calendarDay(page, "9").click();
      await expect(calendarDay(page, "9")).toHaveClass(/sv-calendar__day--selected/);
      await expect(timeOption(page, "00:00")).toHaveClass(/sd-selectlist__item--selected/);
      await shoot(page, sheet.locator(".sv-popup__container"), "datetimepicker-datetime-mobile.png");
    });

    test("Check mobile date and time columns", async ({ page }) => {
      await initSurvey(page, framework, dateTimeQuestion({ timeView: "multiSection", title: "Date and time", description: "Pick a day and an hour." }));
      await resizeToMobile(page);
      await openCalendar(page);
      const sheet = page.locator(".sv-popup--sheet");
      await calendarDay(page, "9").click();
      await timeSectionOption(page, "hours", "10").click();
      await timeSectionOption(page, "minutes", "00").click();
      await expect(calendarDay(page, "9")).toHaveClass(/sv-calendar__day--selected/);
      await expect(timeSectionOption(page, "hours", "10")).toHaveClass(timeSectionSelectedClass);
      await shoot(page, sheet.locator(".sv-popup__container"), "datetimepicker-datetime-sections-mobile.png");
    });

    test("Check mobile sheet header", async ({ page }) => {
      await initSurvey(page, framework, singleDateQuestion({ title: "Appointment date and time for the visit" }));
      await resizeToMobile(page);
      await openCalendar(page);
      const sheet = page.locator(".sv-popup--sheet");
      const header = sheet.locator(".sv-popup__body-header");
      await expect(sheet.locator(".sv-popup__close-button")).toBeVisible();
      await shoot(page, header, "datetimepicker-mobile-header.png");
    });
  });
});
