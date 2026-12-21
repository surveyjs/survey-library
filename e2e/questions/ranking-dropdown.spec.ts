import type { Page } from "@playwright/test";
import { frameworks, url, initSurvey, getQuestionValue, test, expect } from "../helper";

const title = "ranking rank dropdown";

const choices = ["Orange soda", "Ginger ale", "Lemon-lime soda", "Cola", "Cherry soda"];

const json = {
  elements: [{ type: "ranking", name: "drinks", rankDropdownEnabled: true, choices }]
};

// The rank button of a ranking item, found by its aria-label
const rankButton = (page: Page, text: string) => page.getByRole("button", { name: `Rank for ${text}`, exact: true });
// The rank shown on the button (the chevron icon has its own title, so the button text is not used)
const rankTitle = (page: Page, text: string) => rankButton(page, text).locator(".sd-action__title");
// A ranking item: the tab stop that the arrows move and Enter opens
const rankingItem = (page: Page, text: string) => page.locator(".sv-ranking-item", { hasText: text });
// A rank in the open rank list
const rankListItem = (page: Page, rank: string) =>
  page.locator(".sv-popup__container").filter({ visible: true }).getByRole("menuitemradio", { name: rank, exact: true });

frameworks.forEach((framework) => {
  test.describe(`${framework} ${title}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`${url}${framework}`);
    });

    test("click the rank button and pick a rank: the item moves and the value is set", async ({ page }) => {
      await initSurvey(page, framework, json);
      await expect(rankTitle(page, "Cola")).toHaveText("\u2013");

      await rankButton(page, "Cola").click();
      await expect(rankListItem(page, "1")).toBeVisible();
      await expect(page.locator(".sv-popup__container").filter({ visible: true }).getByRole("menuitemradio")).toHaveCount(5);
      await rankListItem(page, "1").click();

      await expect(rankListItem(page, "1")).toBeHidden();
      expect(await getQuestionValue(page)).toEqual(["Cola", "Orange soda", "Ginger ale", "Lemon-lime soda", "Cherry soda"]);
      await expect(rankTitle(page, "Cola")).toHaveText("1");
      await expect(rankTitle(page, "Orange soda")).toHaveText("2");
    });

    test("keyboard: the item is the tab stop, Enter opens the list on the current rank, arrows pick a rank", async ({ page }) => {
      await initSurvey(page, framework, {
        elements: [{ type: "ranking", name: "drinks", rankDropdownEnabled: true, choices, defaultValue: choices }]
      });
      // The rank button is not a tab stop: the item is
      await expect(rankButton(page, "Cola")).toHaveAttribute("tabindex", "-1");

      await rankingItem(page, "Cola").focus();
      await page.keyboard.press("Enter");
      await expect(rankListItem(page, "4")).toBeFocused();

      await page.keyboard.press("ArrowUp");
      await page.keyboard.press("ArrowUp");
      await page.keyboard.press("Enter");

      await expect(rankListItem(page, "2")).toBeHidden();
      expect(await getQuestionValue(page)).toEqual(["Orange soda", "Cola", "Ginger ale", "Lemon-lime soda", "Cherry soda"]);
      await expect(rankTitle(page, "Cola")).toHaveText("2");
      await expect(rankingItem(page, "Cola")).toBeFocused();
    });

    test("keyboard: Esc closes the list without changes, arrows still move the item", async ({ page }) => {
      await initSurvey(page, framework, {
        elements: [{ type: "ranking", name: "drinks", rankDropdownEnabled: true, choices, defaultValue: choices }]
      });

      await rankingItem(page, "Cola").focus();
      await page.keyboard.press("Enter");
      await expect(rankListItem(page, "4")).toBeFocused();
      await page.keyboard.press("Escape");

      await expect(rankListItem(page, "4")).toBeHidden();
      await expect(rankingItem(page, "Cola")).toBeFocused();
      expect(await getQuestionValue(page)).toEqual(choices);

      await page.keyboard.press("ArrowUp");
      expect(await getQuestionValue(page)).toEqual(["Orange soda", "Ginger ale", "Cola", "Lemon-lime soda", "Cherry soda"]);
      await expect(rankTitle(page, "Cola")).toHaveText("3");
    });

    test("select to rank: only ranked items have a rank button, and using it keeps the item ranked", async ({ page }) => {
      await initSurvey(page, framework, {
        elements: [{ type: "ranking", name: "drinks", rankDropdownEnabled: true, selectToRankEnabled: true, choices, defaultValue: ["Cola", "Ginger ale"] }]
      });
      await expect(rankButton(page, "Cola")).toBeVisible();
      await expect(rankButton(page, "Ginger ale")).toBeVisible();
      await expect(rankButton(page, "Orange soda")).toHaveCount(0);

      await rankButton(page, "Ginger ale").click();
      await expect(page.locator(".sv-popup__container").filter({ visible: true }).getByRole("menuitemradio")).toHaveCount(2);
      await rankListItem(page, "1").click();

      expect(await getQuestionValue(page)).toEqual(["Ginger ale", "Cola"]);
    });

    test("read-only: the rank button doesn't open the list", async ({ page }) => {
      await initSurvey(page, framework, {
        elements: [{ type: "ranking", name: "drinks", rankDropdownEnabled: true, readOnly: true, choices, defaultValue: choices }]
      });
      await expect(rankButton(page, "Cola")).toBeDisabled();
      await rankButton(page, "Cola").click({ force: true });
      await expect(page.locator(".sv-popup__container").filter({ visible: true }).getByRole("menuitemradio")).toHaveCount(0);
      expect(await getQuestionValue(page)).toEqual(choices);
    });
  });
});
