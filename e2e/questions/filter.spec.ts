import { frameworks, url, initSurvey, test, expect, getVisibleListItemByText } from "../helper";
import type { Locator, Page } from "@playwright/test";
import { assignDeferredSource, getReadRequests } from "../remoteSourceHelper";

const title = "Filter";

/* The Filter Control (#11890) over a dynamic matrix, the same in every framework (the mockup's
   "filters v2"): a chip's popup filters the rows and its cross clears them, the Preset chip turns a
   preset on and off, Save as... adds one, Show More cuts the chips to one row, and the Filters dialog
   searches among the filters and opens New Preset and Edit Preset. */
const columns = [
  { name: "country", title: "Country", cellType: "dropdown",
    choices: [{ value: "de", text: "Germany" }, { value: "fr", text: "France" }, { value: "it", text: "Italy" }] },
  { name: "age", title: "Age", cellType: "text", inputType: "number" }
];
const json = (extraColumns: Array<any> = [], filterProps: any = {}): any => ({
  elements: [
    Object.assign({ type: "filter", name: "f1", targetQuestion: "m", presets: [{ name: "adults", title: "Adults", expression: "{age} > 18" }] }, filterProps),
    { type: "matrixdynamic", name: "m", columns: columns.concat(extraColumns),
      defaultValue: [{ country: "de", age: 30, name: "Ann" }, { country: "fr", age: 12, name: "Bob" }, { country: "it", age: 45, name: "Dan" }] }
  ]
});
const nameColumn = { name: "name", title: "Name", cellType: "text" };
// The respondent's permissions on presets are off by default: a scenario that adds, edits or deletes one
// turns them on.
const editable = { allowAddPresets: true, allowEditPresets: true, allowDeletePresets: true };
const twoPresets = { presets: [{ name: "adults", title: "Adults", expression: "{age} > 18" },
  { name: "kids", title: "Kids", expression: "{age} < 18" }] };
const longColumns = (): Array<any> => {
  const res: Array<any> = [];
  for (let i = 1; i <= 10; i++) {
    // Every column gets a chip of its own in the quick filters row: ten long titles do not fit in one.
    res.push({ name: "col" + i, title: "Long column title " + i, cellType: "dropdown", choices: ["a", "b"] });
  }
  return res;
};

async function getVisibleRowCount(page: Page): Promise<number> {
  return await page.evaluate(() => (window as any).survey.getQuestionByName("m").visibleRows.length);
}
// The presets the control shows: the authored ones not deleted, then the respondent's own.
async function getItemTitles(page: Page): Promise<Array<string>> {
  return await page.evaluate(() => (window as any).survey.getQuestionByName("f1").visiblePresets.map((item: any) => item.title));
}
// js-ui draws the survey in a shadow root: there document.activeElement is its host.
async function hasFocus(container: Locator): Promise<boolean> {
  return await container.evaluate((el: HTMLElement) => {
    let active: Element | null = document.activeElement;
    while(!!active && !!active.shadowRoot && !!active.shadowRoot.activeElement) active = active.shadowRoot.activeElement;
    return el.contains(active);
  });
}
function popupWith(page: Page, selector: string): Locator {
  return page.locator(".sv-popup__container").filter({ visible: true }).filter({ has: page.locator(selector) });
}
function chip(page: Page, text: string): Locator {
  return page.locator(".sd-filter__chip").filter({ hasText: text });
}
async function openFilters(page: Page): Promise<Locator> {
  await page.locator(".sd-filter button[title='All Filters']").click();
  const dialog = popupWith(page, ".sd-filter-modal__content");
  await expect(dialog).toBeVisible();
  return dialog;
}
// The room between a chip and its menu: under the chip, or over it.
async function gapTo(chipLocator: Locator, popup: Locator, isOver: boolean): Promise<number> {
  const chipBox = await chipLocator.boundingBox();
  const popupBox = await popup.boundingBox();
  return isOver ? chipBox.y - (popupBox.y + popupBox.height) : popupBox.y - (chipBox.y + chipBox.height);
}
// Picks a value in a chip's popup and applies it.
async function pick(page: Page, field: string, text: string): Promise<void> {
  await chip(page, field).click();
  const popup = popupWith(page, ".sd-filter-popup");
  await popup.locator(".sd-filter-popup__item").filter({ hasText: text }).click();
  await popup.getByRole("button", { name: "Apply" }).click();
  await expect(popup).toBeHidden();
}
// A phone's screen: the control in its phone layout, where a chip's popup is a sheet at the bottom.
async function initPhone(page: Page, framework: string, surveyJson: any = json()): Promise<void> {
  await page.setViewportSize({ width: 375, height: 667 });
  await initSurvey(page, framework, surveyJson);
  await page.evaluate(() => { (window as any).survey.setIsMobile(true); });
  await expect(page.locator(".sd-filter--mobile")).toBeVisible();
}
// On a phone the chips row scrolls sideways, and a click scrolls a chip out of sight into it first. The
// row's scroll event comes a frame later and would close the popup the click has just opened: a dropdown
// hides on a scroll where the device has no touch (PopupDropdownViewModel). The row is scrolled before
// the click, and its event let pass.
async function clickChipOnPhone(page: Page, text: string): Promise<void> {
  await chip(page, text).scrollIntoViewIfNeeded();
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await chip(page, text).click();
}
// fill() fires "input" only. The Angular and Vue text inputs pass a typed value on keyup (or on
// change, at blur): a key sends it on, as typing would.
async function type(input: Locator, text: string): Promise<void> {
  await input.fill(text);
  await input.press("End");
}

frameworks.forEach((framework) => {
  test.describe(`${framework} ${title}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`${url}${framework}`);
      await page.setViewportSize({ width: 1000, height: 800 });
    });

    test("the editors of a chip's popup have readable accessible names, issue #12678", async ({ page }) => {
      await initSurvey(page, framework, json());
      await page.locator(".sd-filter__chip").filter({ hasText: "Age" }).click();
      const popup = popupWith(page, ".sd-filter-popup");
      const group = popup.getByRole("group", { name: "Age", exact: true });
      await expect(group.getByRole("combobox", { name: "Condition for Age", exact: true })).toBeVisible();
      await expect(group.getByRole("spinbutton", { name: "Age", exact: true })).toBeVisible();
      await expect(popup.locator(".sd-panel__title"), "the chip names the field: no title is drawn").toHaveCount(0);
    });
    test("a chip filters the rows", async ({ page }) => {
      await initSurvey(page, framework, json());
      expect(await getVisibleRowCount(page)).toBe(3);
      const chip = page.locator(".sd-filter__chip").filter({ hasText: "Country" });
      await chip.click();
      const popup = page.locator(".sv-popup__container").filter({ visible: true }).filter({ has: page.locator(".sd-filter-popup") });
      await expect(popup).toBeVisible();
      const chipBox = await chip.boundingBox();
      const popupBox = await popup.boundingBox();
      expect(popupBox.y, "the popup opens under its chip").toBeGreaterThanOrEqual(chipBox.y + chipBox.height - 1);
      expect(popupBox.y, "the popup opens next to its chip").toBeLessThanOrEqual(chipBox.y + chipBox.height + 50);
      await popup.locator(".sd-filter-popup__item").filter({ hasText: "Germany" }).click();
      await popup.getByRole("button", { name: "Apply" }).click();
      await expect(popup).toBeHidden();
      expect(await getVisibleRowCount(page)).toBe(1);
    });

    // As the mockup's select drop: 8px between a chip and its menu, under the chip, or over it when
    // there is no room below.
    test("a chip's menu stands 8px off the chip, under it or over it", async ({ page }) => {
      await initSurvey(page, framework, json());
      const country = chip(page, "Country");
      const popup = popupWith(page, ".sd-filter-popup");
      await country.click();
      await expect.poll(() => gapTo(country, popup, false), "#1: under the chip").toBeGreaterThan(7);
      expect(await gapTo(country, popup, false), "#2").toBeLessThan(9);
      // Escape reaches a menu that has the focus: it takes it 100 ms after it shows.
      await expect.poll(() => hasFocus(popup)).toBe(true);
      await page.keyboard.press("Escape");
      await expect(popup).toBeHidden();

      const preset = page.locator(".sd-filter__chip--preset");
      const list = popupWith(page, ".sv-list");
      await preset.click();
      await expect.poll(() => gapTo(preset, list, false), "#3: the presets' list").toBeGreaterThan(7);
      expect(await gapTo(preset, list, false), "#4").toBeLessThan(9);
      await expect.poll(() => hasFocus(list)).toBe(true);
      await page.keyboard.press("Escape");
      await expect(list).toBeHidden();

      // The chips row near the bottom of the screen: the menu has no room under it.
      await page.locator(".sd-filter").evaluate((el: HTMLElement) => { el.style.marginTop = "560px"; });
      await country.click();
      await expect.poll(() => gapTo(country, popup, true), "#5: over the chip").toBeGreaterThan(7);
      expect(await gapTo(country, popup, true), "#6").toBeLessThan(9);
    });

    // As a dropdown's list: a chip's menu covers nothing but itself and hides as the focus leaves it,
    // so one click outside it both closes it and works.
    test("one click outside a chip's menu closes it and reaches what it clicked", async ({ page }) => {
      await initSurvey(page, framework, json([], Object.assign({ showSearchBar: true }, twoPresets)));
      const popup = popupWith(page, ".sd-filter-popup");
      const list = popupWith(page, ".sv-list");
      await chip(page, "Country").click();
      await expect(popup).toContainText("Germany");
      await expect.poll(() => hasFocus(popup), { message: "#1: the focus is in the menu" }).toBe(true);
      await popup.click({ position: { x: 4, y: 4 } });
      await expect(popup, "#2: a click on the menu's empty space keeps it").toContainText("Germany");
      await chip(page, "Age").click();
      await expect(popup, "#3: one menu - the Age chip's").toHaveCount(1);
      await expect(popup, "#4").not.toContainText("Germany");
      await chip(page, "Filter Presets").click();
      await expect(list.getByRole("menuitemradio"), "#5: the presets' list").toHaveText(["Adults", "Kids"]);
      await expect(popup, "#6").toHaveCount(0);
      const search = page.locator(".sd-filter__search input");
      await search.click();
      await expect(list, "#7: the list is closed").toBeHidden();
      expect(await hasFocus(search), "#8: the search box keeps the focus").toBe(true);
      // At once, before the menu took the focus: it hides as it would take it.
      await chip(page, "Country").click();
      await expect(popup).toContainText("Germany");
      await page.mouse.click(5, 795);
      await expect(popup, "#9: a click on the page's empty space").toBeHidden();
      await chip(page, "Country").click();
      await expect.poll(() => hasFocus(popup), { message: "#10: the focus is in the menu" }).toBe(true);
      await page.mouse.click(5, 795);
      await expect(popup, "#11: the same with the focus in the menu").toBeHidden();
    });

    // A dropdown in a chip's menu - the operator - lets the focus leaving it reach the menu: one click
    // outside closes the menu whatever had the focus in it.
    test("a chip's menu closes on a click outside it after its operator was changed", async ({ page }) => {
      await initSurvey(page, framework, json());
      const popup = popupWith(page, ".sd-filter-popup");
      const changeAgeOperator = async (): Promise<void> => {
        await chip(page, "Age").click();
        await expect.poll(() => hasFocus(popup), { message: "the focus is in the menu" }).toBe(true);
        await popup.locator(".sd-dropdown").click();
        await getVisibleListItemByText(page, "Less than").click();
        await expect(popup.locator(".sd-dropdown")).toContainText("Less than");
      };
      await changeAgeOperator();
      await chip(page, "Country").click();
      await expect(popup, "#1: one menu - the Country chip's").toHaveCount(1);
      await expect(popup, "#2").toContainText("Germany");
      await page.mouse.click(5, 795);
      await expect(popup).toHaveCount(0);
      await changeAgeOperator();
      await page.mouse.click(5, 795);
      await expect(popup, "#3: a click on the page's empty space").toHaveCount(0);
    });

    // On a phone a chip's popup is a sheet, whose list paints a selected row under the pointer or the
    // focus in the brand color (sv-popup--menu-phone). A checkbox list shows its state with the
    // checkbox: a checked row keeps the text color of the others.
    test("on a phone a checked row of a chip's sheet keeps the text color of the others", async ({ page }) => {
      await initPhone(page, framework);
      await clickChipOnPhone(page, "Country");
      const popup = popupWith(page, ".sd-filter-popup");
      const text = (value: string): Locator => popup.getByText(value, { exact: true });
      const color = (value: string): Promise<string> => text(value).evaluate((el: HTMLElement) => getComputedStyle(el).color);
      await text("France").click();
      await text("France").hover();
      expect(await color("France")).toBe(await color("Germany"));
    });

    // On a phone the chips row scrolls sideways, and iOS Safari keeps a fixed element inside such a row:
    // a sheet drawn inside a chip was cut to the row, so a tap on a chip seemed to do nothing. The test
    // makes the row keep its fixed elements as Safari does; the sheets are drawn outside the row.
    test("on a phone a chip's sheet covers the screen's bottom even where the chips row keeps fixed elements", async ({ page }) => {
      await initPhone(page, framework);
      const row = page.locator(".sd-filter__chips-row");
      await row.evaluate((el: HTMLElement) => { el.style.transform = "translateZ(0)"; });
      const rowBox = await row.boundingBox();
      const sheet = page.locator(".sv-popup--sheet .sv-popup__container").filter({ visible: true });
      for (const name of ["Country", "Filter Presets"]) {
        await clickChipOnPhone(page, name);
        await expect(sheet, name).toBeVisible();
        const box = await sheet.boundingBox();
        expect(box.width, name + ": wider than the row").toBeGreaterThan(rowBox.width);
        expect(Math.abs(box.y + box.height - 667), name + ": at the screen's bottom").toBeLessThanOrEqual(1);
        const isHit = await sheet.evaluate((el: HTMLElement) => {
          const r = el.getBoundingClientRect();
          const hit = (el.getRootNode() as Document | ShadowRoot).elementFromPoint(r.x + r.width / 2, r.y + 10);
          return el.contains(hit);
        });
        expect(isHit, name + ": a tap reaches the sheet").toBe(true);
        // A tap on the dimmed page closes it.
        await page.mouse.click(5, 5);
        await expect(sheet, name).toBeHidden();
      }
    });

    // As the mockup: Save as... and Clear All stand at the chips row's end, 16px after the chips.
    test("Save as... and Clear All stand 16px after the chips", async ({ page }) => {
      await initSurvey(page, framework, json([], editable));
      await page.evaluate(() => { (window as any).survey.getQuestionByName("f1").setFieldCondition("age", "greater", 18); });
      const saveAs = page.locator(".sd-filter__save-as");
      await expect(saveAs).toBeVisible();
      const chipsBox = await page.locator(".sd-filter__chips").boundingBox();
      expect(Math.round((await saveAs.boundingBox()).x - (chipsBox.x + chipsBox.width))).toBe(16);
    });

    // As the mockup's phone: the chips, Save as... and Clear All are one row that scrolls sideways, the
    // buttons 16px after the last chip; the chips have the whole width.
    test("on a phone Save as... and Clear All follow the last chip in the row that scrolls sideways", async ({ page }) => {
      await initPhone(page, framework, json(longColumns(), editable));
      await page.evaluate(() => { (window as any).survey.getQuestionByName("f1").setFieldCondition("age", "greater", 18); });
      const row = page.locator(".sd-filter__chips-row");
      const lastChip = page.locator(".sd-filter__chips .sd-filter__chip").last();
      const saveAs = page.locator(".sd-filter__save-as");
      const clearAll = page.locator(".sd-filter__clear");
      await expect(saveAs).toBeVisible();
      const rowBox = await row.boundingBox();
      expect((await page.locator(".sd-filter__chips").boundingBox()).width, "#1: the chips have the whole width")
        .toBeGreaterThanOrEqual(rowBox.width);
      const chipBox = await lastChip.boundingBox();
      expect(Math.round((await saveAs.boundingBox()).x - (chipBox.x + chipBox.width)), "#2: 16px after the last chip").toBe(16);
      await row.evaluate((el: HTMLElement) => { el.scrollLeft = el.scrollWidth; });
      // Clear All's border is a 1px shadow outside its box: the row that scrolls keeps it in sight.
      const clearBox = await clearAll.boundingBox();
      const visible = await row.boundingBox();
      expect(clearBox.x + clearBox.width + 1, "#3: Clear All's border at the row's end").toBeLessThanOrEqual(visible.x + visible.width);
      expect(clearBox.x - 1, "#4").toBeGreaterThanOrEqual(visible.x);
      expect(clearBox.y - 1, "#5: its top border").toBeGreaterThanOrEqual(visible.y);
      expect(clearBox.y + clearBox.height + 1, "#6: its bottom border").toBeLessThanOrEqual(visible.y + visible.height);
    });

    test("a chip's cross clears its condition", async ({ page }) => {
      await initSurvey(page, framework, json());
      await pick(page, "Country", "Germany");
      expect(await getVisibleRowCount(page)).toBe(1);
      const clear = page.locator(".sd-filter").getByRole("button", { name: "Clear Country" });
      await expect(clear).toBeVisible();
      await clear.click();
      await expect(clear).toBeHidden();
      await expect.poll(() => getVisibleRowCount(page)).toBe(3);
      await expect(chip(page, "Country")).not.toContainText("Germany");
    });

    test("the Preset chip turns a preset on from its list, and its cross turns it off", async ({ page }) => {
      await initSurvey(page, framework, json([], twoPresets));
      await chip(page, "Filter Presets").click();
      const list = popupWith(page, ".sv-list");
      await expect(list.getByRole("menuitemradio")).toHaveText(["Adults", "Kids"]);
      await list.getByRole("menuitemradio", { name: "Adults" }).click();
      await expect(list).toBeHidden();
      await expect.poll(() => getVisibleRowCount(page), { message: "Ann and Dan" }).toBe(2);
      await expect(chip(page, "Adults"), "the chip shows the preset that is on").toBeVisible();
      await page.locator(".sd-filter").getByRole("button", { name: "Clear Adults" }).click();
      await expect.poll(() => getVisibleRowCount(page)).toBe(3);
      await expect(chip(page, "Filter Presets")).toBeVisible();
    });

    // The list moves the focus to its first preset as it opens. As in the mockup, a click paints no
    // preset that is not on; a keyboard's focus is painted.
    test("the presets' list paints the focused preset only when a keyboard opened it", async ({ page }) => {
      await initSurvey(page, framework, json([], twoPresets));
      const list = popupWith(page, ".sv-list");
      const fill = (index: number): Promise<string> => list.locator(".sv-list__item-body").nth(index)
        .evaluate((el: HTMLElement) => getComputedStyle(el).backgroundColor);
      const isFocused = (): Promise<boolean> => list.locator(".sv-list__item").first().evaluate((el: HTMLElement) => el.matches(":focus"));
      await chip(page, "Filter Presets").click();
      await expect.poll(isFocused, { message: "the first preset has the focus" }).toBe(true);
      expect(await fill(0), "a click paints it as any other").toBe(await fill(1));
      await page.keyboard.press("Escape");
      await expect(list).toBeHidden();
      await chip(page, "Filter Presets").focus();
      await page.keyboard.press("Enter");
      await expect.poll(isFocused).toBe(true);
      expect(await fill(0), "a keyboard paints it").not.toBe(await fill(1));
    });

    // A focused preset and a hovered one look the same: the input that came last picks the one painted.
    test("the presets' list paints one preset, the one the pointer or a key chose last", async ({ page }) => {
      await initSurvey(page, framework, json([], twoPresets));
      const list = popupWith(page, ".sv-list");
      const items = list.locator(".sv-list__item");
      const focused = (): Promise<number> => items.evaluateAll((els: Array<Element>) => els.findIndex((el: Element) => el.matches(":focus")));
      const painted = (): Promise<Array<boolean>> => list.locator(".sv-list__item-body")
        .evaluateAll((els: Array<Element>) => els.map((el: Element) => getComputedStyle(el).backgroundColor !== "rgba(0, 0, 0, 0)"));
      await chip(page, "Filter Presets").focus();
      await page.keyboard.press("Enter");
      await expect.poll(focused, { message: "a keyboard opened the list" }).toBe(0);
      await expect.poll(painted).toEqual([true, false]);
      await items.nth(1).hover();
      await expect.poll(focused, { message: "the pointer took the focus" }).toBe(1);
      await expect.poll(painted).toEqual([false, true]);
      await page.keyboard.press("ArrowUp");
      await expect.poll(focused, { message: "a key took it back" }).toBe(0);
      await expect.poll(painted, { message: "the pointer still rests on the second preset" }).toEqual([true, false]);
    });

    test("Save as... adds the chips' conditions as a preset and turns it on", async ({ page }) => {
      await initSurvey(page, framework, json([], editable));
      const saveAs = page.locator(".sd-filter").getByRole("button", { name: "Save as..." });
      await expect(saveAs, "nothing to save").toBeHidden();
      await pick(page, "Country", "Germany");
      await saveAs.click();
      const popup = popupWith(page, ".sd-filter-popup");
      await type(popup.locator("input").first(), "Germans");
      await popup.getByRole("button", { name: "Save" }).click();
      await expect(popup).toBeHidden();
      expect(await getItemTitles(page)).toEqual(["Adults", "Germans"]);
      await expect(chip(page, "Germans")).toBeVisible();
      await expect(saveAs, "the preset that is on is saved").toBeHidden();
      expect(await getVisibleRowCount(page)).toBe(1);
    });

    test("Show More cuts the chips to one row", async ({ page }) => {
      await initSurvey(page, framework, json(longColumns()));
      const showMore = page.locator(".sd-filter").getByRole("button", { name: "Show More" });
      await expect(showMore).toBeVisible();
      expect(await page.locator(".sd-filter .sd-filter__chip--overflow").count()).toBeGreaterThan(0);
      await showMore.click();
      await expect(page.locator(".sd-filter .sd-filter__chip--overflow")).toHaveCount(0);
      await expect(page.locator(".sd-filter").getByRole("button", { name: "Show Less" })).toBeVisible();
    });

    test("the Filters dialog shows presets and fields", async ({ page }) => {
      await initSurvey(page, framework, json());
      await page.locator(".sd-filter button[title='All Filters']").click();
      const dialog = page.locator(".sd-filter-modal__content").filter({ visible: true });
      await expect(dialog).toBeVisible();
      await expect(dialog.locator(".sd-filter-modal__section-title")).toHaveText("Filter Presets");
      await expect(dialog).toContainText("Adults");
      await expect(dialog.locator(".sd-filter-modal__editor")).toBeVisible();
    });

    test("Search in Filters finds the fields, their values and the presets; its cross clears it", async ({ page }) => {
      await initSurvey(page, framework, json([nameColumn]));
      const dialog = await openFilters(page);
      const search = dialog.getByRole("textbox", { name: "Search in filters and presets" });
      const editor = dialog.locator(".sd-filter-modal__editor");
      await search.fill("germ");
      await expect(editor, "a value found shows its field").toContainText("Germany");
      await expect(editor, "with the values found only").not.toContainText("France");
      await expect(editor).not.toContainText("Name");
      await expect(dialog.getByRole("checkbox", { name: "Adults" })).toHaveCount(0);
      await search.fill("adu");
      await expect(dialog.getByRole("checkbox", { name: "Adults" })).toBeVisible();
      await search.fill("zzz");
      await expect(dialog.locator(".sd-filter-modal__nothing-found")).toHaveText("Nothing found, try different keywords");
      await dialog.locator(".sd-filter__search-clear").click();
      await expect(search).toHaveValue("");
      await expect(dialog.locator(".sd-filter-modal__nothing-found")).toHaveCount(0);
      await expect(editor).toContainText("Name");
      await expect(dialog.getByRole("checkbox", { name: "Adults" })).toBeVisible();
    });

    test("Add New... opens New Filter Preset", async ({ page }) => {
      await initSurvey(page, framework, json([], editable));
      const dialog = await openFilters(page);
      await dialog.getByRole("button", { name: "Add New..." }).click();
      const presetDialog = popupWith(page, ".sd-filter-preset-dialog__form");
      await expect(presetDialog).toContainText("New Filter Preset");
      await expect(presetDialog.locator(".sd-filter-preset-dialog__form input").first()).toBeVisible();
    });

    test("a preset is saved from the Filters dialog", async ({ page }) => {
      await initSurvey(page, framework, json([], editable));
      // The chip's condition is what the new preset contains.
      await chip(page, "Country").click();
      const popup = popupWith(page, ".sd-filter-popup");
      await popup.locator(".sd-filter-popup__item").filter({ hasText: "Germany" }).click();
      await popup.getByRole("button", { name: "Apply" }).click();
      await expect(popup).toBeHidden();
      const dialog = await openFilters(page);
      await dialog.getByRole("button", { name: "Add New..." }).click();
      const presetDialog = popupWith(page, ".sd-filter-preset-dialog__form");
      await expect(presetDialog.locator(".sd-filter-preset-dialog__form .sd-tagbox"), "it contains the chip's field").toContainText("Country");
      await type(presetDialog.locator(".sd-filter-preset-dialog__form input").first(), "Germans");
      await presetDialog.getByRole("button", { name: "Save", exact: true }).click();
      await expect(presetDialog).toBeHidden();
      await expect(dialog.getByRole("checkbox", { name: "Germans" }), "the Filters dialog lists the new preset").toBeVisible();
      await dialog.getByRole("button", { name: /^Show/ }).click();
      await expect(dialog).toBeHidden();
      expect(await getItemTitles(page)).toEqual(["Adults", "Germans"]);
      expect(await getVisibleRowCount(page)).toBe(1);
    });

    test("Edit Preset: Save renames the preset picked, Delete takes it away", async ({ page }) => {
      await initSurvey(page, framework, json([], Object.assign({}, twoPresets, editable)));
      const dialog = await openFilters(page);
      const editSelected = dialog.getByRole("button", { name: "Edit Selected..." });
      await expect(editSelected, "no preset picked").toBeHidden();
      // A preset's pill is a toggle: a checkbox.
      await dialog.getByRole("checkbox", { name: "Adults" }).click();
      await editSelected.click();
      let editDialog = popupWith(page, ".sd-filter-preset-dialog__form");
      const presetName = editDialog.locator(".sd-filter-preset-dialog__form input").first();
      await expect(presetName).toHaveValue("Adults");
      await type(presetName, "Grown-ups");
      await editDialog.getByRole("button", { name: "Save", exact: true }).click();
      await expect(editDialog).toBeHidden();
      await expect(dialog.getByRole("checkbox", { name: "Grown-ups" })).toBeVisible();
      await dialog.getByRole("checkbox", { name: "Kids" }).click();
      await editSelected.click();
      editDialog = popupWith(page, ".sd-filter-preset-dialog__form");
      await editDialog.getByRole("button", { name: "Delete" }).click();
      await expect(editDialog, "Delete closes the dialog").toBeHidden();
      await expect(dialog.getByRole("checkbox", { name: "Kids" })).toHaveCount(0);
      expect(await getItemTitles(page)).toEqual(["Grown-ups"]);
      await dialog.getByRole("button", { name: /^Show/ }).click();
      await expect(dialog).toBeHidden();
      await chip(page, "Filter Presets").click();
      await expect(popupWith(page, ".sv-list").getByRole("menuitemradio")).toHaveText(["Grown-ups"]);
    });

    // With the presets hidden defaultPreset is only the filter the control starts with: a chip's edit
    // turns the preset off and keeps its conditions, nothing saves into it, and Clear All clears it all.
    test("with the presets hidden a chip's edit keeps the default preset's conditions, and Clear All clears them", async ({ page }) => {
      await initSurvey(page, framework, json([], { showPresets: false,
        presets: [{ name: "germans", title: "Germans", expression: "{country} anyof ['de']" }], defaultPreset: "germans" }));
      expect(await getVisibleRowCount(page)).toBe(1);
      const clear = page.locator(".sd-filter .sd-filter__clear");
      await pick(page, "Country", "France");
      expect(await getVisibleRowCount(page), "Germany and France").toBe(2);
      await expect(page.locator(".sd-filter").getByRole("button", { name: "Save", exact: true }), "no Save").toHaveCount(0);
      await expect(clear).toBeVisible();
      await clear.click();
      await expect(clear).toBeHidden();
      expect(await getVisibleRowCount(page), "nothing brings the hidden preset back").toBe(3);
    });

    test("the search box filters the matrix", async ({ page }) => {
      // Only the names: "an" is also in "Germany".
      await initSurvey(page, framework, json([nameColumn], { showSearchBar: true, searchFields: ["name"] }));
      const input = page.locator(".sd-filter .sd-filter__search input");
      await expect(input).toBeVisible();
      await input.fill("an");
      await expect.poll(() => getVisibleRowCount(page), { message: "Ann and Dan" }).toBe(2);
      await input.fill("bob");
      await expect.poll(() => getVisibleRowCount(page)).toBe(1);
      await input.fill("");
      await expect.poll(() => getVisibleRowCount(page)).toBe(3);
    });

    test("a search that finds nothing shows Nothing found and announces it", async ({ page }) => {
      await initSurvey(page, framework, json([nameColumn], { showSearchBar: true, searchFields: ["name"] }));
      const input = page.locator(".sd-filter .sd-filter__search input");
      const status = page.locator(".sd-records__loading-status");
      await expect(status, "the region is there before the text").toHaveText("");
      await type(input, "zzz");
      await expect.poll(() => getVisibleRowCount(page)).toBe(0);
      await expect(page.locator(".sd-records__nothing-found")).toHaveText("Nothing found, try different filters or keywords");
      await expect(status).toHaveText("Nothing found, try different filters or keywords");
      await expect(page.locator(".sd-table thead"), "the headers stay").toBeVisible();
      await page.locator(".sd-filter__search-clear").click();
      await expect.poll(() => getVisibleRowCount(page)).toBe(3);
      await expect(page.locator(".sd-records__nothing-found")).toHaveCount(0);
      await expect(status).toHaveText("");
    });
    // A row that comes or goes under the filter without a rebuild of the table (onAddedRow, onRemovedRow)
    // repaints the message and the status region.
    test("a row added under Nothing found takes the message away", async ({ page }) => {
      await initSurvey(page, framework, json([nameColumn], { showSearchBar: true, searchFields: ["name"] }));
      const status = page.locator(".sd-records__loading-status");
      await type(page.locator(".sd-filter .sd-filter__search input"), "zzz");
      await expect(page.locator(".sd-records__nothing-found")).toBeVisible();
      await page.getByRole("button", { name: "Add Row" }).click();
      await expect.poll(() => getVisibleRowCount(page)).toBe(1);
      await expect(page.locator(".sd-records__nothing-found")).toHaveCount(0);
      await expect(status).toHaveText("");
    });
    test("removing the last row the search shows brings Nothing found", async ({ page }) => {
      await initSurvey(page, framework, json([nameColumn], { showSearchBar: true, searchFields: ["name"] }));
      const status = page.locator(".sd-records__loading-status");
      await type(page.locator(".sd-filter .sd-filter__search input"), "Ann");
      await expect.poll(() => getVisibleRowCount(page)).toBe(1);
      await page.getByRole("button", { name: "Remove" }).click();
      await expect.poll(() => getVisibleRowCount(page)).toBe(0);
      await expect(page.locator(".sd-records__nothing-found")).toHaveText("Nothing found, try different filters or keywords");
      await expect(status).toHaveText("Nothing found, try different filters or keywords");
    });

    test("a custom value is added in a chip's popup", async ({ page }) => {
      await initSurvey(page, framework, json([{ name: "city", title: "City", cellType: "dropdown", allowCustomChoices: true,
        choices: ["Berlin", "Paris"] }]));
      await chip(page, "City").click();
      const popup = popupWith(page, ".sd-filter-popup");
      await popup.locator(".sd-filter-popup__search-input").fill("Rome");
      const add = popup.locator(".sd-filter-popup__item").filter({ hasText: "Add \"Rome\"" });
      await expect(add).toBeVisible();
      await add.click();
      await expect(popup.locator(".sd-filter-popup__item").filter({ hasText: /^Rome/ })).toBeVisible();
      await popup.getByRole("button", { name: "Apply" }).click();
      await expect(popup).toBeHidden();
      await expect(chip(page, "City")).toContainText("Rome");
      expect(await getVisibleRowCount(page), "no row is in Rome").toBe(0);
    });

    // A typed value has no Remove button (a button inside a list option is nested interactive
    // content): unchecked, it is not in the condition, so the next open does not list it.
    test("a custom value is unchecked in a chip's popup and gone at the next open", async ({ page }) => {
      await initSurvey(page, framework, json([{ name: "city", title: "City", cellType: "dropdown", allowCustomChoices: true,
        choices: ["Berlin", "Paris"] }]));
      await chip(page, "City").click();
      let popup = popupWith(page, ".sd-filter-popup");
      await popup.locator(".sd-filter-popup__search-input").fill("Rome");
      await popup.locator(".sd-filter-popup__item").filter({ hasText: "Add \"Rome\"" }).click();
      const rome = popup.locator(".sd-filter-popup__item").filter({ hasText: /^Rome/ });
      await expect(rome).toBeVisible();
      await expect(rome.locator("button"), "no button inside the option").toHaveCount(0);
      await rome.click();
      await popup.getByRole("button", { name: "Apply" }).click();
      await expect(popup).toBeHidden();
      await expect(chip(page, "City")).not.toContainText("Rome");
      expect(await getVisibleRowCount(page)).toBe(3);
      await chip(page, "City").click();
      popup = popupWith(page, ".sd-filter-popup");
      await expect(popup.locator(".sd-filter-popup__item").filter({ hasText: "Berlin" })).toBeVisible();
      await expect(popup.locator(".sd-filter-popup__item").filter({ hasText: /^Rome/ })).toHaveCount(0);
    });

    test("the keyboard: Tab, Enter and Escape in a chip's popup and in the Filters dialog", async ({ page }) => {
      await initSurvey(page, framework, json());
      const country = chip(page, "Country");
      await country.focus();
      await page.keyboard.press("Enter");
      const popup = popupWith(page, ".sd-filter-popup");
      await expect(popup).toBeVisible();
      await expect.poll(() => hasFocus(popup), { message: "Enter moves the focus into the popup" }).toBe(true);
      await page.keyboard.press("Tab");
      expect(await hasFocus(popup), "Tab stays in the popup").toBe(true);
      await page.keyboard.press("Escape");
      await expect(popup).toBeHidden();
      await expect(country, "Escape gives the focus back to the chip").toBeFocused();

      const filters = page.locator(".sd-filter button[title='All Filters']");
      await filters.focus();
      await page.keyboard.press("Enter");
      const dialog = popupWith(page, ".sd-filter-modal__content");
      await expect(dialog).toBeVisible();
      await expect.poll(() => hasFocus(dialog), { message: "Enter moves the focus into the dialog" }).toBe(true);
      for (let i = 0; i < 12; i++) {
        await page.keyboard.press("Tab");
        expect(await hasFocus(dialog), "Tab " + (i + 1) + " stays in the dialog").toBe(true);
      }
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(filters, "Escape gives the focus back to the Filters chip").toBeFocused();
    });
  });
});

frameworks.forEach((framework) => {
  test.describe(`${framework} ${title} loading overlay`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`${url}${framework}`);
      await page.setViewportSize({ width: 1000, height: 800 });
    });
    test("typing into the search while the matrix loads is not interrupted, and the search is read once", async ({ page }) => {
      await initSurvey(page, framework, { elements: [
        { type: "filter", name: "f1", targetQuestion: "m", showSearchBar: true, searchFields: ["col1"] },
        { type: "matrixdynamic", name: "m", rowCount: 0, pageSize: 5, columns: [{ name: "col1", cellType: "text" }] }
      ] });
      await assignDeferredSource(page, "m", 12);
      // The first read stays unanswered: the matrix loads while the respondent types.
      await expect(page.locator(".sd-records__loading-overlay")).toBeVisible();
      const input = page.locator(".sd-filter .sd-filter__search input");
      await input.pressSequentially("v1", { delay: 30 });
      await expect(input).toHaveValue("v1");
      await expect(input).toBeFocused();
      await expect.poll(async () => { const r = await getReadRequests(page); return r[r.length - 1].filter; },
        { message: "the search reached the source" }).toContain("v1");
      expect((await getReadRequests(page)).length, "the first read and one read for the whole search").toBe(2);
    });
  });
});
