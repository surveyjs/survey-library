import { frameworks, url, initSurvey, compareScreenshot, resizeToMobile, baseTest as test, expect } from "../e2e/helper";
import type { Locator, Page } from "@playwright/test";
import { calendarDay, dateTimeQuestion, fixCalendarToday, openCalendar, popupContainer, rangeQuestion, singleDateQuestion, timeButton, timeOption, timeQuestion, timeSectionOption, timeSectionSelectedClass, todayMonthKey, waitForMonthList } from "../e2e/datetimepickerHelper";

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
      await initSurvey(page, framework, timeQuestion({ timeView: "columns" }));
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
      await initSurvey(page, framework, dateTimeQuestion({ timeView: "columns" }));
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
      await expect(sheet.locator(".sv-popup__container")).not.toBeVisible();
      await timeButton(page).click();
      await expect(timeOption(page, "10:00")).toHaveClass(/sd-selectlist__item--selected/);
      await shoot(page, sheet.locator(".sv-popup__container"), "datetimepicker-time-list-mobile.png");
    });

    test("Check mobile time columns", async ({ page }) => {
      await initSurvey(page, framework, timeQuestion({ timeView: "columns", title: "Time", description: "Pick an hour." }));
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
      await shoot(page, sheet.locator(".sv-popup__container"), "datetimepicker-datetime-mobile.png");
    });

    test("Check mobile date and time columns", async ({ page }) => {
      await initSurvey(page, framework, dateTimeQuestion({ timeView: "columns", title: "Date and time", description: "Pick a day and an hour." }));
      await resizeToMobile(page);
      await openCalendar(page);
      const sheet = page.locator(".sv-popup--sheet");
      await calendarDay(page, "9").click();
      await sheet.getByRole("tab").nth(1).click();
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

    test("Check range with hidden captions", async ({ page }) => {
      await initSurvey(page, framework, rangeQuestion({ showRangeLabels: false, title: "Stay" }));
      await expect(page.locator(".sd-datetimepicker")).toHaveClass(/sd-datetimepicker--labels-hidden/);
      await shoot(page, ".sd-question", "datetimepicker-range-captions-hidden.png");
    });

    test("Check stacked range", async ({ page }) => {
      await initSurvey(page, framework, rangeQuestion());
      await resizeToMobile(page, 400);
      await expect(page.locator(".sd-datetimepicker__fields")).toHaveCSS("flex-direction", "column");
      await expect(page.locator(".sd-datetimepicker__separator")).toBeHidden();
      await shoot(page, ".sd-question", "datetimepicker-range-stacked.png");

      await initSurvey(page, framework, rangeQuestion({ showRangeLabels: false, title: "Stay" }));
      await resizeToMobile(page, 400);
      await expect(page.locator(".sd-datetimepicker__fields")).toHaveCSS("flex-direction", "column");
      await expect(page.locator(".sd-datetimepicker__separator")).toBeVisible();
      await shoot(page, ".sd-question", "datetimepicker-range-stacked-captions-hidden.png");
    });

    test("Check time range and date-time range", async ({ page }) => {
      await initSurvey(page, framework, timeQuestion({ selectionMode: "range", title: "Hours" }));
      await shoot(page, ".sd-question", "datetimepicker-time-range.png");

      await initSurvey(page, framework, dateTimeQuestion({
        selectionMode: "range",
        title: "Trip",
        defaultValue: ["2026-11-09T10:00", "2026-11-19T18:00"]
      }));
      await expect(page.locator(".sd-datetimepicker__input").nth(0)).toHaveValue("11/09/2026 10:00");
      await shoot(page, ".sd-question", "datetimepicker-datetime-range.png");
    });

    test("Check mobile date and time Time tab", async ({ page }) => {
      await initSurvey(page, framework, dateTimeQuestion({ title: "Date and time", description: "Pick a day and an hour." }));
      await resizeToMobile(page);
      await openCalendar(page);
      const sheet = page.locator(".sv-popup--sheet");
      await calendarDay(page, "9").click();
      await sheet.getByRole("tab").nth(1).click();
      await timeOption(page, "10:00").click();
      await expect(sheet.getByRole("tab").nth(1)).toHaveAttribute("aria-selected", "true");
      await expect(timeOption(page, "10:00")).toHaveClass(/sd-selectlist__item--selected/);
      await shoot(page, sheet.locator(".sv-popup__container"), "datetimepicker-datetime-time-tab-mobile.png");
    });

    test("Check mobile date range sheet header", async ({ page }) => {
      await initSurvey(page, framework, rangeQuestion({
        rangeStartLabel: "Check-in",
        rangeEndLabel: "Check-out",
        description: "Choose the start and the end."
      }));
      await resizeToMobile(page);
      await openCalendar(page);
      await waitForMonthList(page, todayMonthKey);
      const sheet = page.locator(".sv-popup--sheet");
      await expect(sheet.locator(".sv-popup__body-header-title")).toHaveText("Check-in \u2013 Check-out");
      await shoot(page, sheet.locator(".sv-popup__container"), "datetimepicker-range-mobile.png");

      await calendarDay(page, "9", undefined, todayMonthKey).click();
      await expect(sheet.locator(".sv-popup__body-header-title")).toHaveText("11/09/2026 \u2013 Check-out");
      await shoot(page, sheet.locator(".sv-popup__container"), "datetimepicker-range-mobile-start.png");
    });
  });
});
