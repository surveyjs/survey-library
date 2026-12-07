import { frameworks, url, initSurvey, getQuestionValue, test, expect } from "../helper";

const title = "ranking rank dropdown";

const json = {
  elements: [
    {
      type: "ranking",
      name: "drinks",
      rankDropdownEnabled: true,
      choices: ["Orange soda", "Ginger ale", "Lemon-lime soda", "Cola", "Cherry soda"]
    }
  ]
};

frameworks.forEach((framework) => {
  test.describe(`${framework} ${title}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`${url}${framework}`);
      await initSurvey(page, framework, json);
    });

    test("selecting a rank moves the item and sets the value", async ({ page }) => {
      const dropdowns = page.getByRole("combobox");
      await expect(dropdowns).toHaveCount(5);
      await expect(dropdowns.nth(3)).toHaveAccessibleName("Rank for Cola");

      await dropdowns.nth(3).focus();
      await dropdowns.nth(3).selectOption("1");
      expect(await getQuestionValue(page)).toEqual(["Cola", "Orange soda", "Ginger ale", "Lemon-lime soda", "Cherry soda"]);
      await expect(page.getByRole("combobox", { name: "Rank for Cola" })).toHaveValue("1");
      await expect(page.getByRole("combobox", { name: "Rank for Cola" })).toBeFocused();

      await page.keyboard.press("Tab");
      await expect(page.getByRole("combobox", { name: "Rank for Orange soda" })).toBeFocused();
    });
  });
});
