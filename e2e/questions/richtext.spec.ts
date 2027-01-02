import type { Locator, Page } from "@playwright/test";
import { frameworks, url, initSurvey, getSurveyData, test, expect } from "../helper";

const title = "rich text";
const area = ".sd-rich-text__area";
const linkPopup = ".sv-popup.sd-rich-text__link-popup > .sv-popup__container";
const linkPreview = ".sd-rich-text__link-preview";

frameworks.forEach((framework) => {
  test.describe(`${framework} ${title}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`${url}${framework}`);
    });

    test("toolbar and shortcuts store bold, italic and strikethrough", async ({ page }) => {
      await initSurvey(page, framework, { elements: [{ type: "richtext", name: "q" }] });
      const editor = page.locator(area);
      await editor.click();
      await page.keyboard.type("hello");
      await selectText(editor, "hello", "hello");
      await tool(page, "Bold").click();
      await commit(page);
      expect(await questionValue(page)).toBe("<strong>hello</strong>");

      await selectText(editor, "hello", "hello");
      await editor.press("Control+B");
      await commit(page);
      expect(await questionValue(page)).toBe("hello");

      await selectText(editor, "hello", "hello");
      await editor.press("Control+I");
      await commit(page);
      expect(await questionValue(page)).toBe("<em>hello</em>");

      await selectText(editor, "hello", "hello");
      await tool(page, "Underline").click();
      await commit(page);
      expect(await questionValue(page)).toBe("<em><u>hello</u></em>");

      await selectText(editor, "hello", "hello");
      await tool(page, "Strikethrough").click();
      await commit(page);
      expect(await questionValue(page)).toBe("<em><u><s>hello</s></u></em>");
    });

    test("text without formatting is stored as typed", async ({ page }) => {
      await initSurvey(page, framework, { elements: [{ type: "richtext", name: "q" }] });
      const editor = page.locator(area);
      await editor.click();
      await page.keyboard.type("Tom & Jerry");
      await commit(page);
      expect(await questionValue(page)).toBe("Tom & Jerry");

      await editor.click();
      await page.keyboard.press("Control+A");
      await page.keyboard.type("a < b");
      await commit(page);
      expect(await questionValue(page)).toBe("a < b");
    });

    test("bold on a mixed selection follows the worked example", async ({ page }) => {
      await initSurvey(page, framework, { elements: [{ type: "richtext", name: "q" }] });
      await setEditorHtml(page, "Please <strong>read</strong> the <em>terms</em> carefully");
      const editor = page.locator(area);
      await expect(editor).toContainText("carefully");
      await selectText(editor, "ead the ter", "ead the ter");
      await tool(page, "Bold").click();
      await commit(page);
      expect(await questionValue(page)).toBe("Please <strong>read the </strong><em><strong>ter</strong>ms</em> carefully");

      await selectText(editor, "ead the ter", "ead the ter");
      await tool(page, "Bold").click();
      await commit(page);
      expect(await questionValue(page)).toBe("Please <strong>r</strong>ead the <em>terms</em> carefully");
    });

    test("a list of three lines toggles off, splits in the middle, and changes type", async ({ page }) => {
      await initSurvey(page, framework, { elements: [{ type: "richtext", name: "q" }] });
      const editor = page.locator(area);
      await editor.click();
      await page.keyboard.type("one");
      await page.keyboard.press("Enter");
      await page.keyboard.type("two");
      await page.keyboard.press("Enter");
      await page.keyboard.type("three");
      await page.keyboard.press("Control+A");
      await tool(page, "Bulleted list").click();
      await expect(tool(page, "Bulleted list")).toHaveAttribute("aria-pressed", "true");
      await commit(page);
      expect(await questionValue(page)).toBe("<ul><li>one</li><li>two</li><li>three</li></ul>");

      await editor.click();
      await page.keyboard.press("Control+Z");
      await commit(page);
      expect(await questionValue(page)).toBe("<p>one</p><p>two</p><p>three</p>");

      await editor.click();
      await page.keyboard.press("Control+A");
      await tool(page, "Bulleted list").click();
      await tool(page, "Bulleted list").click();
      await commit(page);
      expect(await questionValue(page)).toBe("<p>one</p><p>two</p><p>three</p>");

      await editor.click();
      await page.keyboard.press("Control+A");
      await tool(page, "Bulleted list").click();
      await selectText(editor, "two", "two");
      await tool(page, "Bulleted list").click();
      await commit(page);
      expect(await questionValue(page)).toBe("<ul><li>one</li></ul><p>two</p><ul><li>three</li></ul>");

      await editor.click();
      await page.keyboard.press("Control+A");
      await tool(page, "Numbered list").click();
      await commit(page);
      expect(await questionValue(page)).toBe("<ol><li>one</li><li>two</li><li>three</li></ol>");
    });

    test("Enter and Shift+Enter inside a list", async ({ page }) => {
      await initSurvey(page, framework, { elements: [{ type: "richtext", name: "q" }] });
      await setEditorHtml(page, "<ul><li><strong>abcd</strong></li></ul>");
      const editor = page.locator(area);
      await expect(editor).toContainText("abcd");
      await placeCaret(editor, "ab");
      await page.keyboard.press("Enter");
      await expect(editor.locator("li")).toHaveCount(2);
      expect(await editor.innerHTML()).toContain("<strong>ab</strong>");
      expect(await editor.innerHTML()).toContain("<strong>cd</strong>");
      await page.keyboard.press("Control+Z");
      await expect(editor.locator("li")).toHaveCount(1);

      await selectText(editor, "bc", "bc");
      await page.keyboard.press("Enter");
      expect((await editor.innerText()).replace(/\s/g, "")).toBe("ad");

      await setEditorHtml(page, "<ul><li>ab</li></ul>");
      await expect(editor).toContainText("ab");
      await placeCaret(editor, "ab");
      await editor.press("Enter");
      await expect(editor.locator("li")).toHaveCount(2);
      await editor.press("Enter");
      await expect(editor.locator("li")).toHaveCount(1);
      await expect(editor.locator("p")).toHaveCount(1);

      await setEditorHtml(page, "<p>ab</p>");
      await expect(editor).toContainText("ab");
      await placeCaret(editor, "a");
      await pressEnter(editor, true);
      await commit(page);
      expect(await questionValue(page)).toBe("a<br>b");
    });

    test("hovering a link copies the address, edits it and removes it", async ({ page }) => {
      await initSurvey(page, framework, { elements: [{ type: "richtext", name: "q" }] });
      await setEditorHtml(page, "see <a href=\"https://surveyjs.io/form-library\" target=\"_blank\" rel=\"noopener noreferrer\">docs</a> today");
      const editor = page.locator(area);
      const link = editor.locator("a");
      await expect(link).toBeVisible();
      await link.hover();
      const preview = page.locator(".sd-rich-text__link-preview");
      await expect(preview).toBeVisible();
      await expect(preview).toContainText("https://surveyjs.io/form-library");
      await preview.getByRole("button", { name: "Copy link", exact: true }).click();
      await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe("https://surveyjs.io/form-library");

      await preview.getByRole("button", { name: "Edit link", exact: true }).click();
      const dialog = page.locator(linkPopup).filter({ visible: true });
      const urlInput = dialog.locator("input").nth(0);
      const textInput = dialog.locator("input").nth(1);
      await expect(urlInput).toHaveValue("https://surveyjs.io/form-library");
      await expect(textInput).toHaveValue("docs");
      await urlInput.fill("https://surveyjs.io");
      await textInput.fill("site");
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await commit(page);
      expect(await questionValue(page)).toBe("see <a href=\"https://surveyjs.io\" target=\"_blank\" rel=\"noopener noreferrer\">site</a> today");

      await editor.locator("a").hover();
      await expect(preview.getByRole("button", { name: "https://surveyjs.io", exact: true })).toBeVisible();
      await preview.getByRole("button", { name: "Remove link", exact: true }).click();
      await expect(editor.locator("a")).toHaveCount(0);
      await commit(page);
      expect(await questionValue(page)).toBe("see site today");
    });

    test("the mouse works in the link popup opened from the hover preview", async ({ page }) => {
      await initSurvey(page, framework, { elements: [{ type: "richtext", name: "q" }] });
      await setEditorHtml(page, "See <a href=\"https://example.com/en\">policy</a>");
      const { dialog, urlInput, textInput } = await openLinkPopupFromPreview(page);

      await expect(urlInput).toHaveJSProperty("selectionStart", 22);
      await urlInput.click({ position: { x: 20, y: 10 } });
      await expect.poll(() => urlInput.evaluate((el: HTMLInputElement) => el.selectionStart)).toBeLessThan(10);
      await urlInput.dblclick({ position: { x: 20, y: 10 } });
      await expect.poll(() => urlInput.evaluate((el: HTMLInputElement) => el.selectionEnd! - el.selectionStart!)).toBeGreaterThan(0);

      await textInput.click();
      await expect(textInput).toBeFocused();
      await page.keyboard.press("End");
      await page.keyboard.type(" page");
      await dialog.getByText("URL", { exact: true }).click();
      await expect(dialog).toBeVisible();
      await urlInput.click();
      await expect(urlInput).toBeFocused();
      await page.keyboard.press("End");
      await page.keyboard.type("/new");
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await commit(page);
      expect(await questionValue(page)).toBe("See <a href=\"https://example.com/en/new\" target=\"_blank\" rel=\"noopener noreferrer\">policy page</a>");
    });

    test("a click on the padding of the link popup keeps it open and Remove link removes the link", async ({ page }) => {
      await initSurvey(page, framework, { elements: [{ type: "richtext", name: "q" }] });
      await setEditorHtml(page, "See <a href=\"https://example.com/en\">policy</a>");
      const { dialog } = await openLinkPopupFromPreview(page);

      await dialog.click({ position: { x: 4, y: 40 } });
      await expect(dialog).toBeVisible();
      await dialog.getByRole("button", { name: "Remove link" }).click();
      await expect(dialog).toBeHidden();
      await commit(page);
      expect(await questionValue(page)).toBe("See policy");
    });

    test("a press on the link preview keeps the focus and the selection of the editor", async ({ page }) => {
      await initSurvey(page, framework, { elements: [{ type: "richtext", name: "q" }] });
      await setEditorHtml(page, "See <a href=\"https://example.com/en\">policy</a>");
      const editor = page.locator(area);
      await selectText(editor, "See", "See");
      await editor.locator("a").hover();
      const preview = page.locator(".sd-rich-text__link-preview");
      await expect(preview).toBeVisible();
      const box = (await preview.boundingBox())!;
      // The buttons cancel the press themselves. The padding above them does not.
      await preview.click({ position: { x: box.width / 2, y: 2 } });
      await expect(editor).toBeFocused();
      expect(await page.evaluate(() => document.getSelection()!.toString())).toBe("See");
    });

    test("a container that clips its content does not cut off the link preview", async ({ page }) => {
      await openClippedEditor(page, framework);
      await page.locator(area).locator("a").hover();
      await expect.poll(() => reachablePreviewButtons(page)).toBe(4);
    });

    test("the link popup opened from the preview works in a container that clips its content", async ({ page }) => {
      await openClippedEditor(page, framework);
      await page.locator(area).locator("a").hover();
      await expect.poll(() => reachablePreviewButtons(page)).toBe(4);
      const edit = (await page.locator(linkPreview).getByRole("button", { name: "Edit link", exact: true }).boundingBox())!;
      // click() scrolls a clipped button into view. The user can not do that.
      await page.mouse.click(edit.x + edit.width / 2, edit.y + edit.height - 2);
      const dialog = page.locator(linkPopup).filter({ visible: true });
      const urlInput = dialog.locator("input").nth(0);
      await expect(urlInput).toBeFocused();
      const input = (await urlInput.boundingBox())!;
      await page.mouse.click(input.x + 20, input.y + input.height / 2);
      await expect.poll(() => urlInput.evaluate((el: HTMLInputElement) => el.selectionStart)).toBeLessThan(10);
      await page.keyboard.press("End");
      await page.keyboard.type("/new");
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await commit(page);
      expect(await questionValue(page)).toBe("See <a href=\"https://example.com/en/new\" target=\"_blank\" rel=\"noopener noreferrer\">policy</a>");
    });

    test("Escape closes the link preview and hovering the link opens it again", async ({ page }) => {
      await initSurvey(page, framework, { elements: [{ type: "richtext", name: "q" }] });
      await setEditorHtml(page, "See <a href=\"https://example.com/en\">policy</a>");
      const link = page.locator(area).locator("a");
      const preview = page.locator(linkPreview);
      await link.hover();
      // The preview does not take the focus itself.
      await preview.getByRole("button", { name: "Copy link", exact: true }).focus();
      await page.keyboard.press("Escape");
      await expect(preview).toBeHidden();
      await page.mouse.move(0, 0);
      await link.hover();
      await expect(preview).toBeVisible();
    });

    test("the link preview stays in the window when the link is at its right edge", async ({ page }) => {
      await page.setViewportSize({ width: 500, height: 700 });
      await initSurvey(page, framework, { elements: [{ type: "richtext", name: "q" }] });
      await setEditorHtml(page, "A line that ends near the right edge <a href=\"https://example.com/en\">policy</a>");
      await page.locator(area).locator("a").hover();
      await expect.poll(() => reachablePreviewButtons(page)).toBe(4);
      // The closed preview does not make the page wider when the window gets narrower.
      await page.mouse.move(0, 0);
      await expect(page.locator(linkPreview)).toBeHidden();
      await page.setViewportSize({ width: 360, height: 700 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    });

    test("the link preview follows the link when the text scrolls and does not cover it", async ({ page }) => {
      await initSurvey(page, framework, { elements: [{ type: "richtext", name: "q", autoGrow: false }] });
      await setEditorHtml(page, "<p>1</p><p>2</p><p>See <a href=\"https://example.com/en\">policy</a></p><p>4</p><p>5</p><p>6</p><p>7</p>");
      const editor = page.locator(area);
      await editor.locator("a").hover();
      await expect.poll(() => previewGap(page)).toBe(4);
      await editor.evaluate(el => { el.scrollTop = 5; });
      await expect.poll(async () => await editor.evaluate(el => el.scrollTop) === 5 && await previewGap(page) === 4).toBeTruthy();
    });

    test("the link preview moves to another link", async ({ page }) => {
      await initSurvey(page, framework, { elements: [{ type: "richtext", name: "q" }] });
      await setEditorHtml(page, "<p><a href=\"https://example.com/1\">one</a></p><p>2</p><p>3</p><p>4 <a href=\"https://example.com/2\">two</a></p>");
      const links = page.locator(area).locator("a");
      await links.nth(1).hover();
      await expect.poll(() => previewGap(page, 1)).toBe(4);
      await links.nth(0).hover();
      await expect(page.locator(linkPreview)).toContainText("https://example.com/1");
      await expect.poll(() => previewGap(page, 0)).toBe(4);
    });

    test("the link popup adds, edits and removes a link", async ({ page }) => {
      await initSurvey(page, framework, { elements: [{ type: "richtext", name: "q" }] });
      const editor = page.locator(area);
      await editor.click();
      await page.keyboard.type("surveyjs");
      await page.keyboard.press("Control+A");
      await tool(page, "Link").click();
      const dialog = page.locator(linkPopup).filter({ visible: true });
      const urlInput = dialog.locator("input").nth(0);
      const textInput = dialog.locator("input").nth(1);
      await expect(editor.locator("input")).toHaveCount(0);
      await expect(textInput).toHaveValue("surveyjs");
      await expect(dialog.getByText("URL", { exact: true })).toBeVisible();
      await expect(dialog.getByText("Link title", { exact: true })).toBeVisible();
      await urlInput.fill("javascript:alert(1)");
      await page.keyboard.press("Escape");
      await expect(dialog).toBeVisible();
      await expect(dialog).toContainText("Enter a link that starts with http://, https://, or mailto:");

      await urlInput.fill("https://surveyjs.io");
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await commit(page);
      expect(await questionValue(page)).toBe("<a href=\"https://surveyjs.io\" target=\"_blank\" rel=\"noopener noreferrer\">surveyjs</a>");

      await selectText(editor, "surveyjs", "surveyjs");
      await tool(page, "Link").click();
      await expect(urlInput).toHaveValue("https://surveyjs.io");
      await expect(textInput).toHaveValue("surveyjs");
      await urlInput.fill("https://surveyjs.io/form-library");
      await textInput.fill("library");
      await page.keyboard.press("Escape");
      await commit(page);
      expect(await questionValue(page)).toBe("<a href=\"https://surveyjs.io/form-library\" target=\"_blank\" rel=\"noopener noreferrer\">library</a>");

      await selectText(editor, "library", "library");
      await tool(page, "Link").click();
      await dialog.getByRole("button", { name: "Remove link" }).click();
      await expect(dialog).toBeHidden();
      await commit(page);
      expect(await questionValue(page)).toBe("library");
    });

    test("the link popup shows a URL placeholder and adds a missing https://", async ({ page }) => {
      await initSurvey(page, framework, { elements: [{ type: "richtext", name: "q", defaultValue: "docs" }] });
      const editor = page.locator(area);
      await editor.click();
      await page.keyboard.press("Control+A");
      await tool(page, "Link").click();
      const dialog = page.locator(linkPopup).filter({ visible: true });
      const urlInput = dialog.locator("input").nth(0);
      await expect(urlInput).toHaveAttribute("placeholder", "https://example.com");
      await expect(urlInput).toHaveValue("");
      await urlInput.click();
      await page.keyboard.type("surveyjs.io");
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await commit(page);
      expect(await questionValue(page)).toBe("<a href=\"https://surveyjs.io\" target=\"_blank\" rel=\"noopener noreferrer\">docs</a>");
    });

    test("the link popups do not repeat element ids and their inputs have own accessible names, Bug#12700", async ({ page }) => {
      await initSurvey(page, framework, {
        elements: [
          { type: "text", name: "question1", title: "First name" },
          { type: "richtext", name: "question2", title: "Notes", defaultValue: "<p>Some text</p>" },
          { type: "richtext", name: "question3", title: "Comments", defaultValue: "<p>Some text</p>" }
        ]
      });
      const dialog = page.locator(linkPopup).filter({ visible: true });
      // The closed popup of the first question stays on the page while the second one is open.
      for (const name of ["question2", "question3"]) {
        const question = page.locator(`[data-name='${name}']`);
        await question.locator(area).click();
        await page.keyboard.press("Control+A");
        await question.getByRole("button", { name: "Link", exact: true }).click();
        await expect(dialog.locator("input").nth(0)).toBeFocused();
        await expect(dialog.locator("input").nth(0)).toHaveAccessibleName("URL");
        await expect(dialog.locator("input").nth(1)).toHaveAccessibleName("Link title");
        const ids = await getIds(page.locator("[id]"));
        const popupIds = await getIds(page.locator(".sd-rich-text__link-popup [id]"));
        expect(popupIds.length).toBeGreaterThan(0);
        expect(popupIds.filter(id => ids.indexOf(id) !== ids.lastIndexOf(id))).toEqual([]);
        await page.keyboard.press("Escape");
        await expect(dialog).toBeHidden();
      }
    });

    test("a link keeps paragraphs, marks and the space at the edge, and undo reverts it", async ({ page }) => {
      await initSurvey(page, framework, { elements: [{ type: "richtext", name: "q" }] });
      await setEditorHtml(page, "<p>one <strong>two</strong></p><p>three four</p>");
      const editor = page.locator(area);
      await expect(editor).toContainText("four");
      await selectText(editor, "one", "three ");
      await tool(page, "Link").click();
      const dialog = page.locator(linkPopup).filter({ visible: true });
      await dialog.locator("input").nth(0).fill("https://surveyjs.io");
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(editor.locator("a")).toHaveText(["one two", "three"]);
      await commit(page);
      const start = "<a href=\"https://surveyjs.io\" target=\"_blank\" rel=\"noopener noreferrer\">";
      expect(await questionValue(page)).toBe("<p>" + start + "one <strong>two</strong></a></p><p>" + start + "three</a> four</p>");

      await editor.focus();
      await page.keyboard.press("Control+Z");
      await expect(editor.locator("a")).toHaveCount(0);
      await expect(editor.locator("strong")).toHaveText("two");
    });

    test("a click on another question closes the link dialog and keeps the focus there", async ({ page }) => {
      await initSurvey(page, framework, {
        elements: [{ type: "richtext", name: "q" }, { type: "text", name: "other", startWithNewLine: false }]
      });
      const editor = page.locator(area);
      await editor.click();
      await page.keyboard.type("surveyjs");
      const dialog = page.locator(linkPopup).filter({ visible: true });
      const other = page.locator("[data-name='other'] input");
      const openDialog = async (): Promise<void> => {
        await selectText(editor, "surveyjs", "surveyjs");
        await tool(page, "Link").click();
        await expect(dialog.locator("input").nth(0)).toBeFocused();
      };
      await openDialog();
      await other.click();
      await expect(dialog).toBeHidden();
      await expect(other).toBeFocused();
      await page.keyboard.type("a");
      await expect(other).toHaveValue("a");
      await expect(editor).toHaveText("surveyjs");

      await openDialog();
      await dialog.locator("input").nth(0).fill("https://surveyjs.io");
      await other.click();
      await expect(dialog).toBeHidden();
      await expect(other).toBeFocused();
      await page.keyboard.type("b");
      await expect(other).toHaveValue("ab");
      expect(await questionValue(page)).toBe("<a href=\"https://surveyjs.io\" target=\"_blank\" rel=\"noopener noreferrer\">surveyjs</a>");
    });

    test("a mark without a selection applies to the next typed text", async ({ page }) => {
      await initSurvey(page, framework, { elements: [{ type: "richtext", name: "q" }] });
      const editor = page.locator(area);
      await editor.click();
      await page.keyboard.type("a ");
      await page.keyboard.press("Control+B");
      await tool(page, "Italic").click();
      await expect(tool(page, "Bold")).toHaveAttribute("aria-pressed", "true");
      await expect(tool(page, "Italic")).toHaveAttribute("aria-pressed", "true");
      await page.keyboard.type("b");
      await expect(tool(page, "Bold")).toHaveAttribute("aria-pressed", "true");
      await page.keyboard.press("Control+B");
      await page.keyboard.press("Control+I");
      await expect(tool(page, "Bold")).toHaveAttribute("aria-pressed", "false");
      await page.keyboard.type("c");
      await commit(page);
      expect(await questionValue(page)).toBe("a <strong><em>b</em></strong>c");
    });

    test("pasted plain text keeps its characters and line breaks", async ({ page }) => {
      await initSurvey(page, framework, { elements: [{ type: "richtext", name: "q" }] });
      const editor = page.locator(area);
      await editor.click();
      await editor.evaluate((element) => {
        const data = new DataTransfer();
        data.setData("text/plain", "R&D and a<b");
        element.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: data }));
      });
      await expect(editor).toHaveText("R&D and a<b");
    });

    test("typed text is stored when the page changes without a blur", async ({ page }) => {
      await initSurvey(page, framework, {
        pages: [{ elements: [{ type: "richtext", name: "q" }] }, { elements: [{ type: "text", name: "other" }] }]
      });
      await page.locator(area).click();
      await page.keyboard.type("typed");
      await page.evaluate(() => { (window as any).survey.currentPageNo = 1; });
      await expect(page.locator(area)).toHaveCount(0);
      expect(await questionValue(page)).toBe("typed");
    });

    test("pasted HTML keeps the text and drops styles and tables", async ({ page }) => {
      await initSurvey(page, framework, { elements: [{ type: "richtext", name: "q" }] });
      const editor = page.locator(area);
      await editor.click();
      await editor.evaluate((element) => {
        const data = new DataTransfer();
        data.setData("text/html", "<p style=\"color:red\">Hi</p><table><tr><td>Cell</td></tr></table>");
        data.setData("text/plain", "Hi Cell");
        element.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: data }));
      });
      await commit(page);
      const value = String(await questionValue(page));
      expect(value).not.toContain("<table");
      expect(value).not.toContain("style=");
      expect(value).toContain("Hi");
      expect(value).toContain("Cell");
    });

    test("onBlur commits on blur and onTyping commits while focused", async ({ page }) => {
      await initSurvey(page, framework, { elements: [{ type: "richtext", name: "q", textUpdateMode: "onBlur" }] });
      const editor = page.locator(area);
      await editor.click();
      await page.keyboard.type("later");
      expect(await questionValue(page)).toBeFalsy();
      await commit(page);
      expect(await questionValue(page)).toBe("later");

      await initSurvey(page, framework, { elements: [{ type: "richtext", name: "q", textUpdateMode: "onTyping" }] });
      await page.locator(area).click();
      await page.keyboard.type("now");
      await expect.poll(() => questionValue(page)).toBe("now");
    });

    test("focus and blur do not rewrite a legacy value with line breaks", async ({ page }) => {
      await initSurvey(page, framework, { elements: [{ type: "richtext", name: "q" }] });
      await page.evaluate(() => { (window as any).survey.setValue("q", "a\nb"); });
      const editor = page.locator(area);
      await expect(editor).toContainText("a");
      await expect(editor).toContainText("b");
      await editor.focus();
      await commit(page);
      expect(await questionValue(page)).toBe("a\nb");
    });

    test("an external value updates the editor and waits while it is focused", async ({ page }) => {
      await initSurvey(page, framework, { elements: [{ type: "richtext", name: "q", value: "first" }] });
      const editor = page.locator(area);
      await page.evaluate(() => { (window as any).survey.setValue("q", "<strong>next</strong>"); });
      await expect(editor.locator("strong")).toHaveText("next");

      await editor.click();
      await page.evaluate(() => { (window as any).survey.setValue("q", "<em>later</em>"); });
      await expect(editor.locator("strong")).toHaveText("next");
      await commit(page);
      await expect(editor.locator("em")).toHaveText("later");
    });

    test("display and read-only render HTML and do not run scripts", async ({ page }) => {
      await initSurvey(page, framework, {
        elements: [{ type: "richtext", name: "q" }]
      }, false, { mode: "display" });
      await page.evaluate(() => {
        (window as any).survey.setValue("q", "see <a href=\"https://surveyjs.io\">site</a><img src=\"x\" onerror=\"window.__xss=1\"><script>window.__xss=1</script>");
      });
      const content = page.locator(".sd-rich-text__content");
      await expect(content.locator("a")).toHaveAttribute("target", "_blank");
      await expect(content.locator("a")).toHaveAttribute("rel", "noopener noreferrer");
      await expect(content).toContainText("site");
      await expect(content.locator("script")).toHaveCount(0);
      await expect(content.locator("img")).toHaveCount(0);
      expect(await page.evaluate(() => (window as any).__xss)).toBeFalsy();

      await initSurvey(page, framework, { elements: [{ type: "richtext", name: "q", readOnly: true }] });
      await page.evaluate(() => { (window as any).survey.setValue("q", "<strong>locked</strong>"); });
      await expect(page.locator(area)).toHaveCount(0);
      await expect(page.locator(".sd-rich-text__content strong")).toHaveText("locked");
    });

    test("disallowed HTML opens in the editor as sanitized content", async ({ page }) => {
      await initSurvey(page, framework, { elements: [{ type: "richtext", name: "q" }] });
      await setEditorHtml(page, "<table><tr><td>Hi</td></tr></table>");
      await expect(page.locator(".sd-rich-text__notice")).toHaveCount(0);
      await expect(page.locator(".sd-rich-text__edit-anyway")).toHaveCount(0);
      await expect(page.locator(area)).toContainText("Hi");
      await expect(page.locator(area).locator("table")).toHaveCount(0);
    });

    test("maxLength blocks typing and formatting does not change the count", async ({ page }) => {
      await initSurvey(page, framework, { elements: [{ type: "richtext", name: "q", maxLength: 5 }] });
      const editor = page.locator(area);
      const counter = page.locator(".sd-formbox__character-counter");
      await editor.click();
      await page.keyboard.type("123456");
      await expect(counter).toHaveText("5/5");
      expect((await editor.innerText()).replace(/\n/g, "")).toBe("12345");
      await page.keyboard.press("Control+A");
      await tool(page, "Bold").click();
      await expect(counter).toHaveText("5/5");
      await commit(page);
      expect(await questionValue(page)).toBe("<strong>12345</strong>");
    });

    test("inline mode inserts line breaks and hides list buttons", async ({ page }) => {
      await initSurvey(page, framework, {
        elements: [{ type: "richtext", name: "q", acceptCarriageReturn: false }]
      });
      await expect(tool(page, "Bulleted list")).toHaveCount(0);
      await expect(tool(page, "Numbered list")).toHaveCount(0);
      const editor = page.locator(area);
      await editor.click();
      await page.keyboard.type("abc");
      await placeCaret(editor, "ab");
      await pressEnter(editor, false);
      await commit(page);
      expect(await questionValue(page)).toBe("ab<br>c");
    });

    test("a matrix cell is a rich editor and the grip resizes vertically", async ({ page }) => {
      await initSurvey(page, framework, {
        elements: [
          { type: "richtext", name: "q", value: "one" },
          {
            type: "matrixdropdown",
            name: "m",
            rows: ["r1"],
            columns: [{ name: "note", cellType: "richtext" }]
          }
        ]
      });
      await page.evaluate(() => { (window as any).survey.allowResizeComment = true; });
      const grip = page.locator(".sd-question").first().locator(".sd-rich-text__grip");
      await expect(grip).toBeVisible();
      const editor = page.locator(".sd-question").first().locator(area);
      const before = await editor.boundingBox();
      const handle = await grip.boundingBox();
      await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
      await page.mouse.down();
      await page.mouse.move(handle.x + handle.width / 2, handle.y + 60);
      await page.mouse.up();
      const after = await editor.boundingBox();
      expect(after.height).toBeGreaterThan(before.height + 20);
      expect(Math.abs(after.width - before.width)).toBeLessThan(2);
      expect(await page.evaluate(() => (window as any).survey.getQuestionByName("q").resizeStyle)).toBe("vertical");

      const cell = page.locator(".sd-question").nth(1).locator(area);
      await cell.click();
      await page.keyboard.type("cell");
      await cell.evaluate(el => (el as HTMLElement).blur());
      const data = await getSurveyData(page);
      expect(data.m.r1.note).toBe("cell");
    });

    test("clicking an always-visible toolbar button focuses the editor", async ({ page }) => {
      await initSurvey(page, framework, { elements: [{ type: "richtext", name: "q" }] });
      const editor = page.locator(area);
      await expect(tool(page, "Bold")).toBeVisible();
      await expect(editor).not.toBeFocused();
      await tool(page, "Bold").click();
      await expect(editor).toBeFocused();
      await page.keyboard.type("hi");
      await commit(page);
      expect(await questionValue(page)).toBe("<strong>hi</strong>");

      await page.locator("body").click({ position: { x: 2, y: 2 } });
      await expect(editor).not.toBeFocused();
      await tool(page, "Italic").click();
      await expect(editor).toBeFocused();
    });

    test("a toolbar click restores the caret after the editor loses focus", async ({ page }) => {
      await initSurvey(page, framework, {
        elements: [
          { type: "richtext", name: "q", defaultValue: "Rich Text" },
          { type: "text", name: "other" }
        ]
      });
      const editor = page.locator(area);
      const other = page.locator("[data-name='other'] input");
      await expect(editor).toContainText("Rich Text");
      await placeCaret(editor, "Ri");
      await other.click();
      await expect(editor).not.toBeFocused();
      await expect(other).toBeFocused();
      await tool(page, "Bold").click();
      await expect(editor).toBeFocused();
      expect(await caretOffset(editor)).toBe(2);
    });

    test("toolbar modes show and hide the formatting buttons", async ({ page }) => {
      await initSurvey(page, framework, { elements: [{ type: "richtext", name: "q" }] });
      const editor = page.locator(area);
      const bold = tool(page, "Bold");
      await expect(bold).toBeVisible();
      const editorBox = await editor.boundingBox();
      const boldBox = await bold.boundingBox();
      expect(boldBox.y).toBeGreaterThan(editorBox.y);

      await initSurvey(page, framework, {
        elements: [{ type: "richtext", name: "q", toolbarVisibility: "never" }]
      });
      await expect(tool(page, "Bold")).toHaveCount(0);
      const plain = page.locator(area);
      await plain.click();
      await page.keyboard.type("ab");
      await selectText(plain, "ab", "ab");
      await plain.press("Control+B");
      await commit(page);
      expect(await questionValue(page)).toBe("<strong>ab</strong>");

      await initSurvey(page, framework, {
        elements: [{ type: "richtext", name: "q", toolbarVisibility: "onFocus" }]
      });
      const focusedBar = page.locator(".sd-rich-text__toolbar-popup .sv-popup__container");
      await expect(focusedBar).toBeHidden();
      await page.locator(area).click();
      await expect(focusedBar).toBeVisible();

      await initSurvey(page, framework, {
        elements: [{ type: "richtext", name: "q", toolbarVisibility: "onTextSelection" }]
      });
      await setEditorHtml(page, "select me");
      const floating = page.locator(".sd-rich-text__toolbar-popup .sv-popup__container");
      const selectionEditor = page.locator(area);
      await expect(selectionEditor).toContainText("select me");
      await selectionEditor.click();
      await expect(floating).toBeHidden();
      await selectText(selectionEditor, "select", "select");
      await expect(floating).toBeVisible();
      await selectionEditor.click();
      await expect(floating).toBeHidden();
      await selectText(selectionEditor, "select", "select");
      await expect(floating).toBeVisible();
    });

    test("html and inlinehtml properties render without a markdown handler", async ({ page }) => {
      await page.evaluate(() => {
        const serializer = (window as any).Survey.Serializer;
        serializer.findProperty("survey", "description").type = "html";
        serializer.findProperty("question", "title").type = "inlinehtml";
      });
      await initSurvey(page, framework, {
        title: "Tom & Jerry",
        description: "<em>Italic description</em>",
        elements: [{ type: "richtext", name: "q", title: "<strong>Bold title</strong>" }]
      });
      await expect(page.locator(".sd-description em")).toHaveText("Italic description");
      await expect(page.locator(".sd-question__title strong")).toHaveText("Bold title");
      await expect(page.locator(".sd-title").first()).toContainText("Tom & Jerry");
      await expect(page.locator(".sd-title").first().locator("strong")).toHaveCount(0);
    });

    test("Tab reaches the editing area and then the toolbar", async ({ page }) => {
      await initSurvey(page, framework, { elements: [{ type: "richtext", name: "q" }] });
      await page.locator("body").click({ position: { x: 2, y: 2 } });
      const editor = page.locator(area);
      await page.keyboard.press("Tab");
      await expect(editor).toBeFocused();
      await page.keyboard.type("go");
      await page.keyboard.press("Tab");
      await expect(tool(page, "Bold")).toBeFocused();
    });
  });
});

function getIds(elements: Locator): Promise<Array<string>> {
  return elements.evaluateAll(items => items.map(item => item.id));
}

function tool(page: Page, name: string): Locator {
  return page.locator(".sd-question").first().getByRole("button", { name: name, exact: true });
}

async function openLinkPopupFromPreview(page: Page): Promise<{ dialog: Locator, urlInput: Locator, textInput: Locator }> {
  await page.locator(area).locator("a").hover();
  await page.locator(".sd-rich-text__link-preview").getByRole("button", { name: "Edit link", exact: true }).click();
  const dialog = page.locator(linkPopup).filter({ visible: true });
  const urlInput = dialog.locator("input").nth(0);
  // The popup focuses its first input with a delay. An earlier click would lose the focus to it.
  await expect(urlInput).toBeFocused();
  return { dialog, urlInput, textInput: dialog.locator("input").nth(1) };
}

// A one-line editor in a container of the same height. The preview does not fit in it.
async function openClippedEditor(page: Page, framework: string): Promise<void> {
  await initSurvey(page, framework, { elements: [{ type: "richtext", name: "q", rows: 1, toolbarVisibility: "never" }] });
  await setEditorHtml(page, "See <a href=\"https://example.com/en\">policy</a>");
  await page.locator(".sd-question__content").evaluate(el => { (el as HTMLElement).style.overflow = "hidden"; });
}

// Copy, the address, edit and delete: the ones the mouse reaches near their bottom edge.
async function reachablePreviewButtons(page: Page): Promise<number> {
  return page.locator(linkPreview).evaluateAll(previews => previews.length !== 1 ? 0 :
    Array.from(previews[0].querySelectorAll("button")).filter((button) => {
      const rect = button.getBoundingClientRect();
      const root = button.getRootNode() as Document | ShadowRoot;
      return button.contains(root.elementFromPoint(rect.left + rect.width / 2, rect.bottom - 2));
    }).length);
}

// The space between a link and the top edge of the preview's sheet.
async function previewGap(page: Page, linkIndex = 0): Promise<number> {
  const link = await page.locator(area).locator("a").nth(linkIndex).evaluate(el => el.getBoundingClientRect().bottom);
  return page.locator(linkPreview).evaluate((preview, bottom) => {
    const sheet = preview.closest(".sv-popup__container") || preview;
    return Math.round(sheet.getBoundingClientRect().top - bottom);
  }, link);
}

async function questionValue(page: Page): Promise<unknown> {
  return page.evaluate(() => (window as any).survey.getQuestionByName("q").value);
}

async function pressEnter(editor: Locator, shift: boolean): Promise<void> {
  await editor.evaluate((element, withShift) => {
    const event = new KeyboardEvent("keydown", { key: "Enter", shiftKey: withShift, bubbles: true, cancelable: true });
    element.dispatchEvent(event);
  }, shift);
}

async function commit(page: Page): Promise<void> {
  await page.locator(area).first().evaluate(el => (el as HTMLElement).blur());
}

async function selectText(editor: Locator, start: string, end: string): Promise<void> {
  await editor.evaluate((element, marks) => {
    const root = element as HTMLElement;
    root.focus();
    const full = collectText(root);
    setRange(root, full.indexOf(marks.start), full.indexOf(marks.end) + marks.end.length);

    function collectText(node: HTMLElement): string {
      const parts: string[] = [];
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      let current = walker.nextNode();
      while(current) {
        parts.push(current.textContent || "");
        current = walker.nextNode();
      }
      return parts.join("");
    }
    function setRange(node: HTMLElement, startAt: number, endAt: number): void {
      const texts: Text[] = [];
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      let current = walker.nextNode();
      while(current) {
        texts.push(current as Text);
        current = walker.nextNode();
      }
      const at = (index: number): { item: Text, offset: number } => {
        let cursor = 0;
        for (let i = 0; i < texts.length; i++) {
          const text = texts[i].textContent || "";
          if (cursor + text.length >= index) return { item: texts[i], offset: index - cursor };
          cursor += text.length;
        }
        const last = texts[texts.length - 1];
        return { item: last, offset: (last.textContent || "").length };
      };
      const from = at(startAt);
      const to = at(endAt);
      const range = document.createRange();
      range.setStart(from.item, from.offset);
      range.setEnd(to.item, to.offset);
      const root = node.getRootNode() as any;
      const selection = typeof root.getSelection === "function" ? root.getSelection() : document.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      root.dispatchEvent(new Event("selectionchange"));
    }
  }, { start, end });
}

async function caretOffset(editor: Locator): Promise<number> {
  return editor.evaluate((element) => {
    const root = element as HTMLElement;
    const owner = root.getRootNode() as any;
    const selection = typeof owner.getSelection === "function" ? owner.getSelection() : document.getSelection();
    if (!selection || selection.rangeCount === 0) return -1;
    const range = selection.getRangeAt(0);
    const probe = range.cloneRange();
    probe.selectNodeContents(root);
    probe.setEnd(range.startContainer, range.startOffset);
    return probe.toString().length;
  });
}

async function placeCaret(editor: Locator, before: string): Promise<void> {
  await selectText(editor, before, before);
  await editor.evaluate((element) => {
    const root = element as HTMLElement;
    const owner = root.getRootNode() as any;
    const selection = typeof owner.getSelection === "function" ? owner.getSelection() : document.getSelection();
    const range = selection.getRangeAt(0);
    range.collapse(false);
    selection.removeAllRanges();
    selection.addRange(range);
    root.focus();
    owner.dispatchEvent(new Event("selectionchange"));
  });
}

async function setEditorHtml(page: Page, html: string): Promise<void> {
  await page.locator(area).first().evaluate(el => (el as HTMLElement).blur());
  await page.evaluate((value) => {
    (window as any).survey.setValue("q", value);
  }, html);
}

