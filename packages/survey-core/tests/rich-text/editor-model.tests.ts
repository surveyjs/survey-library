import { afterEach, describe, expect, test, vi } from "vitest";
import { Serializer } from "../../src/jsonobject";
import { SurveyModel } from "../../src/survey";
import { RichTextEditorModel } from "../../src/rich-text/editor-model";
import { RichText } from "../../src/rich-text/api";
import { QuestionRichTextModel } from "../../src/question_richtext";
import { surveyLocalization } from "../../src/surveyStrings";
import { germanSurveyStrings } from "../../src/localization/german";
import "../../src/localization/french";
import "../../src/rich-text/index";

function mount(question: QuestionRichTextModel, mode?: "inline" | "block"): { element: HTMLDivElement, model: RichTextEditorModel } {
  const element = document.createElement("div");
  document.body.appendChild(element);
  const model = new RichTextEditorModel(question, mode ? { mode: mode } : undefined);
  model.attach(element);
  return { element, model };
}

function linkPopup(model: RichTextEditorModel): any {
  return model.toolbar.actions.filter(action => action.id === "rich-text-link")[0].popupModel;
}

// The box as the wrappers render it, at (100, 100), with two links on lines of 10px.
function mountInBox(): { box: HTMLElement, wrapper: HTMLElement, element: HTMLElement, model: RichTextEditorModel, links: HTMLAnchorElement[] } {
  const question = new QuestionRichTextModel("c");
  question.value = "<p><a href=\"https://example.com/1\">one</a></p><p><a href=\"https://example.com/2\">two</a></p>";
  const box = document.createElement("div");
  box.className = "sd-rich-text";
  box.innerHTML = "<div></div><div class=\"sd-rich-text__link-preview-anchor\"></div>";
  document.body.appendChild(box);
  const element = box.children[0] as HTMLElement;
  const model = new RichTextEditorModel(question);
  model.attach(element);
  const links = Array.from(element.querySelectorAll("a"));
  setRect(box, 100, 100, 600, 200);
  setRect(links[0], 120, 130, 40, 10);
  setRect(links[1], 120, 150, 40, 10);
  return { box, wrapper: box.children[1] as HTMLElement, element, model, links };
}

function setRect(element: HTMLElement, left: number, top: number, width: number, height: number): void {
  element.getBoundingClientRect = () => ({ left, top, width, height, x: left, y: top, right: left + width, bottom: top + height } as DOMRect);
}

function hover(link: Element): void {
  link.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
}

function selectText(element: HTMLElement, model: { syncSelection(): void }, start: string, end: string): void {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  let node = walker.nextNode();
  while(node) {
    nodes.push(node as Text);
    node = walker.nextNode();
  }
  const full = nodes.map(item => item.textContent || "").join("");
  const startAt = full.indexOf(start);
  const endAt = full.indexOf(end) + end.length;
  let cursor = 0;
  let startNode = nodes[0];
  let startOffset = 0;
  let endNode = nodes[0];
  let endOffset = 0;
  for (let i = 0; i < nodes.length; i++) {
    const text = nodes[i].textContent || "";
    const next = cursor + text.length;
    if (cursor <= startAt && startAt <= next) {
      startNode = nodes[i];
      startOffset = startAt - cursor;
    }
    if (cursor <= endAt && endAt <= next) {
      endNode = nodes[i];
      endOffset = endAt - cursor;
    }
    cursor = next;
  }
  const range = document.createRange();
  range.setStart(startNode, startOffset);
  range.setEnd(endNode, endOffset);
  const selection = document.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
  model.syncSelection();
}

function placeCaret(element: HTMLElement, model: { syncSelection(): void }, atEnd: boolean): void {
  element.focus();
  const range = document.createRange();
  range.selectNodeContents(element);
  range.collapse(!atEnd);
  const selection = document.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
  model.syncSelection();
}

function typeText(element: HTMLElement, model: { syncSelection(): void }, text: string): void {
  const selection = document.getSelection();
  const range = selection.getRangeAt(0);
  if (range.collapsed && range.startContainer.nodeType === 3) {
    const node = range.startContainer as Text;
    const offset = range.startOffset;
    node.insertData(offset, text);
    range.setStart(node, offset + text.length);
    range.collapse(true);
  } else {
    const node = document.createTextNode(text);
    range.insertNode(node);
    range.setStart(node, node.length);
    range.collapse(true);
  }
  selection.removeAllRanges();
  selection.addRange(range);
  element.dispatchEvent(new Event("input", { bubbles: true }));
  model.syncSelection();
}

function pasteText(element: HTMLElement, plain: string, html?: string): void {
  const event = new Event("paste", { cancelable: true });
  Object.defineProperty(event, "clipboardData", {
    value: {
      getData: (type: string): string => type === "text/html" ? (html || "") : type === "text/plain" ? plain : ""
    }
  });
  element.dispatchEvent(event);
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("rich text editor model", () => {
  test("importing the plugin registers the richtext question and its renderer", () => {
    expect(Serializer.findProperty("comment", "toolbarVisibility")).toBeFalsy();
    const question = new QuestionRichTextModel("c");
    expect(question.getType()).toBe("richtext");
    expect(question.getComponentName()).toBe("sv-rich-text");
    expect(question.toolbarVisibility).toBe("always");
  });

  test("toolbar labels come from localization strings", () => {
    const survey = new SurveyModel({
      locale: "de",
      elements: [{ type: "richtext", name: "q" }]
    });
    const question = <QuestionRichTextModel>survey.getQuestionByName("q");
    const german = surveyLocalization.getLocaleStrings("de");
    const previousBold = german.richTextBold;
    const previousToolbar = german.richTextToolbar;
    german.richTextBold = "Bold localized";
    german.richTextToolbar = "Formatting localized";
    try {
      const { model } = mount(question);
      const bold = model.toolbar.actions.filter(action => action.id === "rich-text-bold")[0];
      expect(bold.title).toBe("Bold localized");
      expect(model.toolbarLabel).toBe("Formatting localized");
      german.richTextToolbar = "Format";
      expect(model.toolbarLabel).toBe("Format");
    } finally {
      if (previousBold === undefined) delete german.richTextBold;
      else german.richTextBold = previousBold;
      if (previousToolbar === undefined) delete german.richTextToolbar;
      else german.richTextToolbar = previousToolbar;
    }
  });

  test("toggle state is all, none, or mixed from the selection", () => {
    const question = new QuestionRichTextModel("c");
    const { element, model } = mount(question);
    element.innerHTML = "<strong>ab</strong>cd<em>ef</em>";
    selectText(element, model, "ab", "ab");
    expect(model.toggleState("bold")).toBe("all");
    selectText(element, model, "cd", "cd");
    expect(model.toggleState("bold")).toBe("none");
    selectText(element, model, "bc", "bc");
    expect(model.toggleState("bold")).toBe("mixed");
  });

  test("the link button is pressed when the selection is a link", () => {
    const question = new QuestionRichTextModel("c");
    const { element, model } = mount(question);
    element.innerHTML = "see <a href=\"https://surveyjs.io\" target=\"_blank\" rel=\"noopener noreferrer\">docs</a> today";
    const link = model.toolbar.actions.filter(action => action.id === "rich-text-link")[0];
    selectText(element, model, "docs", "docs");
    expect(link.ariaPressed).toBe(true);
    expect(link.active).toBe(true);
    selectText(element, model, "see", "see");
    expect(link.ariaPressed).toBe(false);
    expect(link.active).toBe(false);
    selectText(element, model, "see", "docs");
    expect(link.ariaPressed).toBe(false);
    expect(link.active).toBe(false);
  });

  test("formatting a selection keeps that selection", () => {
    const question = new QuestionRichTextModel("c");
    question.toolbarVisibility = "onTextSelection";
    const { element, model } = mount(question);
    element.innerHTML = "Please read the terms";
    selectText(element, model, "read", "read");
    expect(model.toolbarOpen).toBe(true);

    model.run("bold");
    expect(document.getSelection().toString()).toBe("read");
    expect(model.toggleState("bold")).toBe("all");
    expect(model.toolbarOpen).toBe(true);
    expect(element.innerHTML.toLowerCase()).toBe("please <strong>read</strong> the terms");

    model.run("italic");
    model.run("underline");
    model.run("strikeThrough");
    expect(document.getSelection().toString()).toBe("read");
    expect(model.toggleState("bold")).toBe("all");
    expect(model.toggleState("italic")).toBe("all");
    expect(model.toggleState("underline")).toBe("all");
    expect(model.toggleState("strikeThrough")).toBe("all");
    expect(element.innerHTML.toLowerCase()).toBe("please <strong><em><u><s>read</s></u></em></strong> the terms");
    expect(model.toolbarOpen).toBe(true);

    model.run("removeFormat");
    expect(document.getSelection().toString()).toBe("read");
    expect(model.toggleState("bold")).toBe("none");
    expect(model.toggleState("italic")).toBe("none");
    expect(model.toggleState("underline")).toBe("none");
    expect(model.toggleState("strikeThrough")).toBe("none");
    expect(element.textContent).toBe("Please read the terms");
  });

  test("style tags stay independent when the selection fills another mark", () => {
    const question = new QuestionRichTextModel("c");
    const { element, model } = mount(question);
    const doc = element.ownerDocument as any;
    const previous = doc.execCommand;
    // Blink deletes an inline element when the selection fills it, then inserts only the new HTML.
    doc.execCommand = (command: string, _ui?: boolean, value?: string): boolean => {
      if (command !== "insertHTML") return false;
      const selection = document.getSelection();
      const target = expandToCoveredInline(element, selection.getRangeAt(0));
      target.deleteContents();
      const holder = document.createElement("div");
      holder.innerHTML = value || "";
      const frag = document.createDocumentFragment();
      while(holder.firstChild) frag.appendChild(holder.firstChild);
      target.insertNode(frag);
      return true;
    };
    try {
      element.innerHTML = "<em>hello</em>";
      selectText(element, model, "ell", "ell");
      model.run("bold");
      expect(element.innerHTML.toLowerCase()).toBe("<em>h<strong>ell</strong>o</em>");

      element.innerHTML = "<em>hello</em>";
      selectText(element, model, "hello", "hello");
      model.run("bold");
      model.run("underline");
      model.run("strikeThrough");
      expect(element.innerHTML.toLowerCase()).toBe("<em><strong><u><s>hello</s></u></strong></em>");
      model.run("underline");
      expect(element.innerHTML.toLowerCase()).toBe("<em><strong><s>hello</s></strong></em>");

      element.innerHTML = "<a href=\"https://surveyjs.io\" target=\"_blank\" rel=\"noopener noreferrer\">hello</a>";
      selectText(element, model, "hello", "hello");
      model.run("italic");
      expect(element.innerHTML.toLowerCase()).toBe("<a href=\"https://surveyjs.io\" target=\"_blank\" rel=\"noopener noreferrer\"><em>hello</em></a>");
    } finally {
      doc.execCommand = previous;
    }
  });

  test("Ctrl+Z after bold restores the selected text", () => {
    const question = new QuestionRichTextModel("c");
    const { element, model } = mount(question);
    const doc = element.ownerDocument as any;
    const previous = doc.execCommand;
    const undoStack: Array<() => void> = [];
    doc.execCommand = (command: string, _ui?: boolean, value?: string): boolean => {
      if (command !== "insertHTML") return false;
      const selection = document.getSelection();
      const range = selection.getRangeAt(0);
      const snapshot = range.cloneContents();
      range.deleteContents();
      const holder = document.createElement("div");
      holder.innerHTML = value || "";
      const frag = document.createDocumentFragment();
      const inserted: Node[] = [];
      while(holder.firstChild) {
        inserted.push(holder.firstChild);
        frag.appendChild(holder.firstChild);
      }
      if (inserted.length) range.insertNode(frag);
      undoStack.push(() => {
        if (!inserted.length || !inserted[0].parentNode) return;
        const restore = document.createRange();
        restore.setStartBefore(inserted[0]);
        restore.setEndAfter(inserted[inserted.length - 1]);
        restore.deleteContents();
        restore.insertNode(snapshot);
      });
      return true;
    };
    try {
      element.innerHTML = "Please read the terms";
      selectText(element, model, "read", "read");
      model.run("bold");
      expect(undoStack.length).toBe(1);
      expect(element.innerHTML.toLowerCase()).toBe("please <strong>read</strong> the terms");
      undoStack.pop()();
      expect(element.textContent).toBe("Please read the terms");
      expect(element.innerHTML.toLowerCase()).not.toContain("strong");
    } finally {
      doc.execCommand = previous;
    }
  });

  test("bold on a mixed selection stores the worked example", () => {
    const survey = new SurveyModel({ elements: [{ type: "richtext", name: "c" }] });
    const question = survey.getQuestionByName("c") as QuestionRichTextModel;
    question.value = "Please <strong>read</strong> the <em>terms</em> carefully";
    const { element, model } = mount(question);
    selectText(element, model, "ead the ter", "ead the ter");
    model.run("bold");
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe("Please <strong>read the </strong><em><strong>ter</strong>ms</em> carefully");
    selectText(element, model, "ead the ter", "ead the ter");
    model.run("bold");
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe("Please <strong>r</strong>ead the <em>terms</em> carefully");
  });

  test("shortcuts dispatch the same commands", () => {
    const calls: string[] = [];
    const question = new QuestionRichTextModel("c");
    const element = document.createElement("div");
    document.body.appendChild(element);
    const model = new RichTextEditorModel(question, {
      commands: { exec: (command: string) => { calls.push(command); } }
    });
    model.attach(element);
    element.innerHTML = "ab";
    selectText(element, model, "ab", "ab");
    element.dispatchEvent(new KeyboardEvent("keydown", { key: "b", ctrlKey: true }));
    element.dispatchEvent(new KeyboardEvent("keydown", { key: "i", ctrlKey: true }));
    element.dispatchEvent(new KeyboardEvent("keydown", { key: "u", ctrlKey: true }));
    expect(calls).toEqual(["bold", "italic", "underline"]);
    model.detach();
  });

  test("blur commits sanitized html and focus without input does not", () => {
    const survey = new SurveyModel({ elements: [{ type: "richtext", name: "c" }] });
    const question = survey.getQuestionByName("c") as QuestionRichTextModel;
    question.value = "Tom & Jerry";
    const { element } = mount(question);
    element.dispatchEvent(new FocusEvent("focus"));
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe("Tom & Jerry");
    element.innerHTML = "<b>x</b>";
    element.dispatchEvent(new Event("input"));
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe("<strong>x</strong>");
  });

  test("onTyping commits after the debounce and a legacy value is not rewritten", () => {
    vi.useFakeTimers();
    const survey = new SurveyModel({ elements: [{ type: "richtext", name: "c", textUpdateMode: "onTyping" }] });
    const question = survey.getQuestionByName("c") as QuestionRichTextModel;
    question.value = "a\nb";
    const { element } = mount(question);
    element.dispatchEvent(new FocusEvent("focus"));
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe("a\nb");
    element.innerHTML = "typed";
    element.dispatchEvent(new Event("input"));
    expect(question.value).toBe("a\nb");
    vi.advanceTimersByTime(200);
    expect(question.value).toBe("typed");
    vi.useRealTimers();
  });

  test("an external value updates the editor and waits while it is focused", () => {
    const survey = new SurveyModel({ elements: [{ type: "richtext", name: "c" }] });
    const question = survey.getQuestionByName("c") as QuestionRichTextModel;
    const { element, model } = mount(question);
    question.value = "<strong>now</strong>";
    expect(element.innerHTML).toBe("<strong>now</strong>");
    element.dispatchEvent(new FocusEvent("focus"));
    (model as any).focused = true;
    question.value = "<em>later</em>";
    expect(element.innerHTML).toBe("<strong>now</strong>");
    element.dispatchEvent(new FocusEvent("blur"));
    expect(element.innerHTML).toBe("<em>later</em>");
  });

  test("inline mode hides list buttons and Enter inserts a break", () => {
    const survey = new SurveyModel({ elements: [{ type: "richtext", name: "c", acceptCarriageReturn: false }] });
    const question = survey.getQuestionByName("c") as QuestionRichTextModel;
    const { element, model } = mount(question);
    expect(model.mode).toBe("inline");
    const lists = model.toolbar.actions.filter(action => action.id.indexOf("list") >= 0);
    expect(lists.every(action => action.visible === false)).toBe(true);
    element.innerHTML = "ab";
    selectText(element, model, "a", "a");
    const caret = document.getSelection().getRangeAt(0);
    caret.collapse(false);
    document.getSelection().removeAllRanges();
    document.getSelection().addRange(caret);
    model.syncSelection();
    const event = new KeyboardEvent("keydown", { key: "Enter", cancelable: true });
    element.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(element.querySelector("p")).toBeNull();
    expect(element.querySelector("br")).not.toBeNull();
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe("a<br>b");
  });

  test("Enter at the end of an inline line moves the caret onto each new line", () => {
    const survey = new SurveyModel({ elements: [{ type: "richtext", name: "c", acceptCarriageReturn: false }] });
    const question = survey.getQuestionByName("c") as QuestionRichTextModel;
    const { element, model } = mount(question);
    element.innerHTML = "ab";
    placeCaretAtEnd(element, model);
    element.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", cancelable: true }));
    // The caret sits after one real break. Chromium does not paint a break that ends the host,
    // so one extra break stays after the caret and is not part of the text.
    expect(htmlBeforeCaret(element)).toBe("ab<br>");
    expect(realBreaks(element)).toBe(1);
    if (navigator.userAgent.indexOf("AppleWebKit") >= 0) {
      expect(element.querySelectorAll("br").length).toBe(2);
      expect(nodeAfterCaret(element).getAttribute("data-rt-pad")).toBe("");
    }
    element.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", cancelable: true }));
    expect(htmlBeforeCaret(element)).toBe("ab<br><br>");
    expect(realBreaks(element)).toBe(2);
    if (navigator.userAgent.indexOf("AppleWebKit") >= 0) {
      expect(element.querySelectorAll("br").length).toBe(3);
      expect(element.querySelectorAll("[data-rt-pad]").length).toBe(1);
      expect(nodeAfterCaret(element).getAttribute("data-rt-pad")).toBe("");
    }
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe("ab<br><br>");
  });

  test("Enter in inline mode does not pass maxLength", () => {
    const survey = new SurveyModel({ elements: [{ type: "richtext", name: "c", acceptCarriageReturn: false, maxLength: 2 }] });
    const question = survey.getQuestionByName("c") as QuestionRichTextModel;
    const { element, model } = mount(question);
    element.innerHTML = "ab";
    const caret = document.createRange();
    caret.selectNodeContents(element);
    caret.collapse(false);
    document.getSelection().removeAllRanges();
    document.getSelection().addRange(caret);
    model.syncSelection();
    element.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", cancelable: true }));
    expect(element.querySelector("br")).toBeNull();
    expect(question.value).toBeUndefined();
  });

  test("Enter in block mode splits a paragraph and Shift+Enter inserts a break", () => {
    const survey = new SurveyModel({ elements: [{ type: "richtext", name: "c" }] });
    const question = survey.getQuestionByName("c") as QuestionRichTextModel;
    const { element, model } = mount(question);
    element.innerHTML = "ab";
    selectText(element, model, "a", "a");
    const caret = document.getSelection().getRangeAt(0);
    caret.collapse(false);
    document.getSelection().removeAllRanges();
    document.getSelection().addRange(caret);
    element.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", cancelable: true }));
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe("<p>a</p><p>b</p>");
  });

  test("Shift+Enter at the end of a block line moves the caret onto the new line", () => {
    const survey = new SurveyModel({ elements: [{ type: "richtext", name: "c" }] });
    const question = survey.getQuestionByName("c") as QuestionRichTextModel;
    const { element, model } = mount(question);
    const agent = Object.getOwnPropertyDescriptor(window.navigator, "userAgent");
    Object.defineProperty(window.navigator, "userAgent", { configurable: true, get: () => "Mozilla/5.0 AppleWebKit/537.36" });
    try {
      element.innerHTML = "ab";
      placeCaretAtEnd(element, model);
      element.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", shiftKey: true, cancelable: true }));
      // The caret sits after one real break. Chromium does not paint a break that ends the line,
      // so one extra break stays after the caret and is not part of the text.
      expect(htmlBeforeCaret(element)).toBe("ab<br>");
      expect(realBreaks(element)).toBe(1);
      expect(nodeAfterCaret(element).getAttribute("data-rt-pad")).toBe("");
      element.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", shiftKey: true, cancelable: true }));
      expect(htmlBeforeCaret(element)).toBe("ab<br><br>");
      expect(realBreaks(element)).toBe(2);
      expect(element.querySelectorAll("[data-rt-pad]").length).toBe(1);
      expect(nodeAfterCaret(element).getAttribute("data-rt-pad")).toBe("");
    } finally {
      if (agent) Object.defineProperty(window.navigator, "userAgent", agent);
    }
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe("ab");
  });

  test("Enter at the end of a line keeps the line and moves the caret below it", () => {
    const survey = new SurveyModel({ elements: [{ type: "richtext", name: "c" }] });
    const question = survey.getQuestionByName("c") as QuestionRichTextModel;
    const { element, model } = mount(question);
    element.innerHTML = "ab";
    const caret = document.createRange();
    caret.selectNodeContents(element);
    caret.collapse(false);
    document.getSelection().removeAllRanges();
    document.getSelection().addRange(caret);
    model.syncSelection();
    element.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", cancelable: true }));
    const blocks = element.children;
    expect(blocks.length).toBe(2);
    expect(blocks[0].textContent).toBe("ab");
    expect(blocks[1].innerHTML.toLowerCase()).toBe("<br>");
    const selection = document.getSelection().getRangeAt(0);
    expect(blocks[1] === selection.startContainer || blocks[1].contains(selection.startContainer)).toBe(true);
  });

  test("content-agnostic attachEditor does not write a value", () => {
    const element = document.createElement("div");
    document.body.appendChild(element);
    element.innerHTML = "keep";
    const handle = RichText.attachEditor(element, { mode: "inline" });
    expect(handle.toolbar.actions.length).toBeGreaterThan(0);
    expect(new RichTextEditorModel(undefined, { mode: "inline", contentAgnostic: true }).toolbarVisibility).toBe("onTextSelection");
    element.dispatchEvent(new Event("input"));
    element.dispatchEvent(new FocusEvent("blur"));
    expect(element.innerHTML).toBe("keep");
    handle.detach();
  });

  test("content-agnostic attachEditor opens the toolbar only for a selection", async () => {
    const element = document.createElement("div");
    document.body.appendChild(element);
    element.innerHTML = "abcdef";
    let updates = 0;
    const handle = RichText.attachEditor(element, { mode: "inline", onState: () => { updates += 1; } });
    expect(handle.toolbarOpen).toBe(false);

    const text = element.firstChild;
    const range = document.createRange();
    range.setStart(text, 0);
    range.setEnd(text, 3);
    const selection = document.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    document.dispatchEvent(new Event("selectionchange"));
    expect(handle.toolbarOpen).toBe(true);

    range.collapse(false);
    selection.removeAllRanges();
    selection.addRange(range);
    document.dispatchEvent(new Event("selectionchange"));
    expect(handle.toolbarOpen).toBe(false);

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(updates).toBe(2);
    handle.detach();
    document.dispatchEvent(new Event("selectionchange"));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(updates).toBe(2);
  });

  test("unsupported html opens in the editor as sanitized content, and a plain blur does not rewrite it", () => {
    const survey = new SurveyModel({ elements: [{ type: "richtext", name: "c" }] });
    const question = survey.getQuestionByName("c") as QuestionRichTextModel;
    question.value = "<p style=\"color:red\">Red</p><table><tr><td>cell</td></tr></table>";
    const { element, model } = mount(question);
    expect(element.querySelector("table")).toBeNull();
    expect(element.textContent).toContain("Red");
    expect(element.textContent).toContain("cell");
    element.dispatchEvent(new FocusEvent("focus"));
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe("<p style=\"color:red\">Red</p><table><tr><td>cell</td></tr></table>");
    model.detach();
  });

  test("paste drops unsupported formatting and keeps the text", () => {
    const survey = new SurveyModel({ elements: [{ type: "richtext", name: "c" }] });
    const question = survey.getQuestionByName("c") as QuestionRichTextModel;
    const { element, model } = mount(question);
    element.focus();
    const range = document.createRange();
    range.selectNodeContents(element);
    range.collapse(true);
    document.getSelection().removeAllRanges();
    document.getSelection().addRange(range);
    model.syncSelection();
    const event = new Event("paste", { cancelable: true });
    Object.defineProperty(event, "clipboardData", {
      value: {
        getData: (type: string): string => type === "text/html"
          ? "<p style=\"color:red\">Hi</p><table><tr><td>cell</td></tr></table>"
          : "Hi cell"
      }
    });
    element.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(element.innerHTML.toLowerCase()).not.toContain("table");
    expect(element.innerHTML.toLowerCase()).not.toContain("color");
    expect(element.textContent).toContain("Hi");
    expect(element.textContent).toContain("cell");
  });

  test("the counter uses visible characters and typing stops at the limit", () => {
    const survey = new SurveyModel({ elements: [{ type: "richtext", name: "c", maxLength: 3 }] });
    const question = survey.getQuestionByName("c") as QuestionRichTextModel;
    const { element, model } = mount(question);
    element.innerHTML = "<strong>ab</strong>";
    element.dispatchEvent(new Event("input"));
    expect(question.characterCounter.remainingCharacterCounter).toBe("2/3");
    selectText(element, model, "ab", "ab");
    model.run("bold");
    expect(question.characterCounter.remainingCharacterCounter).toBe("2/3");
    const caret = document.createRange();
    caret.selectNodeContents(element);
    caret.collapse(false);
    document.getSelection().removeAllRanges();
    document.getSelection().addRange(caret);
    model.syncSelection();
    const blocked = new Event("beforeinput", { cancelable: true });
    Object.defineProperty(blocked, "inputType", { value: "insertText" });
    Object.defineProperty(blocked, "data", { value: "cd" });
    element.dispatchEvent(blocked);
    expect(blocked.defaultPrevented).toBe(true);
  });

  test("clear formatting turns list items into paragraphs", () => {
    const survey = new SurveyModel({ elements: [{ type: "richtext", name: "c" }] });
    const question = survey.getQuestionByName("c") as QuestionRichTextModel;
    question.value = "<ul><li>one</li><li>two</li></ul>";
    const { element, model } = mount(question);
    selectText(element, model, "one", "two");
    model.run("removeFormat");
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe("<p>one</p><p>two</p>");
  });

  test("a matrix cell defaults to onTextSelection; an explicit mode is kept", () => {
    const survey = new SurveyModel({
      elements: [{
        type: "matrixdropdown",
        name: "m",
        columns: [
          { name: "notes", cellType: "richtext" },
          { name: "fixed", cellType: "richtext", toolbarVisibility: "always" },
          { name: "focus", cellType: "richtext", toolbarVisibility: "onFocus" },
          { name: "hidden", cellType: "richtext", toolbarVisibility: "never" }
        ],
        rows: ["Row 1"]
      }]
    });
    const matrix = survey.getQuestionByName("m") as any;
    const cell = (name: string): QuestionRichTextModel => {
      const index = matrix.columns.map((column: any) => column.name).indexOf(name);
      return matrix.visibleRows[0].cells[index].question;
    };
    const notes = cell("notes");
    expect(notes.inMatrixMode).toBe(true);
    expect(notes.toolbarVisibility).toBe("onTextSelection");
    expect(new RichTextEditorModel(notes).toolbarVisibility).toBe("onTextSelection");
    expect(cell("fixed").toolbarVisibility).toBe("always");
    expect(new RichTextEditorModel(cell("fixed")).toolbarVisibility).toBe("always");
    expect(cell("focus").toolbarVisibility).toBe("onFocus");
    expect(new RichTextEditorModel(cell("focus")).toolbarVisibility).toBe("onFocus");
    expect(cell("hidden").toolbarVisibility).toBe("never");
    expect(new RichTextEditorModel(cell("hidden")).toolbarVisibility).toBe("never");

    const columns = survey.toJSON().pages[0].elements[0].columns;
    const jsonOf = (name: string) => columns.filter((column: any) => column.name === name)[0];
    expect(jsonOf("notes").toolbarVisibility).toBeUndefined();
    expect(jsonOf("fixed").toolbarVisibility).toBe("always");
    expect(jsonOf("focus").toolbarVisibility).toBe("onFocus");
    expect(jsonOf("hidden").toolbarVisibility).toBe("never");
  });

  test("a floating toolbar is the same fixed popup as the link dialog", () => {
    const question = new QuestionRichTextModel("c");
    question.toolbarVisibility = "onFocus";
    const element = document.createElement("div");
    document.body.appendChild(element);
    const model = new RichTextEditorModel(question);
    try {
      model.attach(element);
      expect(model.toolbarPopup.positionMode).toBe("fixed");
      expect(model.toolbarPopup.horizontalPosition).toBe("center");
      expect(model.toolbarPopup.displayMode).toBe("popup");
      expect(model.toolbarPopup.contentComponentName).toBe("sv-action-bar");
      expect(model.toolbarPopup.isVisible).toBe(false);
      element.dispatchEvent(new FocusEvent("focus"));
      expect(model.toolbarPopup.isVisible).toBe(true);
      element.dispatchEvent(new FocusEvent("blur"));
      expect(model.toolbarPopup.isVisible).toBe(false);

      const always = new QuestionRichTextModel("a");
      const plain = document.createElement("div");
      document.body.appendChild(plain);
      const footer = new RichTextEditorModel(always);
      footer.attach(plain);
      plain.dispatchEvent(new FocusEvent("focus"));
      expect(footer.toolbarPopup.isVisible).toBe(false);
      footer.detach();
    } finally {
      model.detach();
    }
  });

  test("focusing an onFocus editor notifies the renderer so the floating toolbar can appear", async () => {
    const question = new QuestionRichTextModel("c");
    question.toolbarVisibility = "onFocus";
    const element = document.createElement("div");
    document.body.appendChild(element);
    const model = new RichTextEditorModel(question);
    let updates = 0;
    model.onState = () => { updates += 1; };
    try {
      model.attach(element);
      element.dispatchEvent(new FocusEvent("focus"));
      expect(model.toolbarPopup.isVisible).toBe(true);
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(updates).toBeGreaterThan(0);
      const afterFocus = updates;
      element.dispatchEvent(new FocusEvent("blur"));
      expect(model.toolbarPopup.isVisible).toBe(false);
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(updates).toBeGreaterThan(afterFocus);
    } finally {
      model.detach();
    }
  });

  test("a toolbar button focuses the always-visible editor", () => {
    const question = new QuestionRichTextModel("c");
    const { element, model } = mount(question);
    element.tabIndex = 0;
    const other = document.createElement("input");
    document.body.appendChild(other);
    other.focus();
    expect(document.activeElement).toBe(other);

    const bold = model.toolbar.actions.filter(action => action.id === "rich-text-bold")[0];
    const event = { preventDefault: vi.fn() };
    bold.doMouseDown(event);
    expect(event.preventDefault).toHaveBeenCalled();
    bold.action();
    expect(document.activeElement).toBe(element);

    other.focus();
    bold.action();
    expect(document.activeElement).toBe(element);

    element.innerHTML = "Rich Text";
    const text = element.firstChild as Text;
    const caret = document.createRange();
    caret.setStart(text, 2);
    caret.collapse(true);
    document.getSelection().removeAllRanges();
    document.getSelection().addRange(caret);
    model.syncSelection();
    other.focus();
    element.dispatchEvent(new FocusEvent("blur", { relatedTarget: other }));
    const focus = element.focus.bind(element);
    element.focus = (): void => {
      focus();
      const start = document.createRange();
      start.selectNodeContents(element);
      start.collapse(true);
      document.getSelection().removeAllRanges();
      document.getSelection().addRange(start);
      element.dispatchEvent(new FocusEvent("focus"));
      document.dispatchEvent(new Event("selectionchange"));
    };
    bold.action();
    expect(document.activeElement).toBe(element);
    expect(document.getSelection().anchorNode).toBe(text);
    expect(document.getSelection().anchorOffset).toBe(2);
    model.detach();
  });

  test("always is the default; never hides the toolbar and still runs shortcuts", () => {
    const question = new QuestionRichTextModel("c");
    expect(question.toolbarVisibility).toBe("always");
    const calls: string[] = [];
    const element = document.createElement("div");
    document.body.appendChild(element);
    const model = new RichTextEditorModel(question, {
      commands: { exec: (command: string) => { calls.push(command); } }
    });
    model.attach(element);
    expect(model.toolbarVisibility).toBe("always");
    expect(model.hasToolbar).toBe(true);
    expect(model.toolbarOpen).toBe(false);
    question.toolbarVisibility = "never";
    expect(model.toolbarVisibility).toBe("never");
    expect(model.hasToolbar).toBe(false);
    element.innerHTML = "ab";
    selectText(element, model, "ab", "ab");
    element.dispatchEvent(new KeyboardEvent("keydown", { key: "b", ctrlKey: true }));
    expect(calls).toEqual(["bold"]);
    expect(model.toolbarOpen).toBe(false);
    model.detach();
  });

  test("the toolbar uses x-small actions and 16px icons", () => {
    const floating = new QuestionRichTextModel("floating");
    floating.toolbarVisibility = "onFocus";
    const floatingModel = new RichTextEditorModel(floating);
    const floatingBold = floatingModel.toolbar.actions.filter(action => action.id === "rich-text-bold")[0];
    expect(floatingBold.iconSize).toBe(16);
    expect(floatingBold.iconName).toBe("icon-rich-text-bold-16x16");
    expect(floatingBold.getActionBarItemCss().split(" ")).toContain("sd-action--x-small");
    expect(floatingBold.getActionBarItemCss().split(" ")).toContain("sd-action--tertiary");

    const question = new QuestionRichTextModel("c");
    const element = document.createElement("div");
    document.body.appendChild(element);
    const model = new RichTextEditorModel(question);
    model.attach(element);
    const bold = model.toolbar.actions.filter(action => action.id === "rich-text-bold")[0];
    expect(model.toolbarVisibility).toBe("always");
    expect(bold.iconSize).toBe(16);
    expect(bold.iconName).toBe("icon-rich-text-bold-16x16");
    expect(bold.getActionBarItemCss().split(" ")).toContain("sd-action--x-small");
    expect(model.toolbar.sizeMode).toBe("small");

    question.toolbarVisibility = "onFocus";
    expect(bold.iconSize).toBe(16);
    expect(bold.iconName).toBe("icon-rich-text-bold-16x16");
    expect(bold.getActionBarItemCss().split(" ")).toContain("sd-action--x-small");
    model.detach();
  });

  test("onTextSelection opens the toolbar for a selection and keeps it for the toolbar and the link popup", () => {
    const question = new QuestionRichTextModel("c");
    question.toolbarVisibility = "onTextSelection";
    const box = document.createElement("div");
    box.className = "sd-rich-text sd-rich-text--toolbar-on-selection";
    const element = document.createElement("div");
    const button = document.createElement("button");
    box.appendChild(element);
    box.appendChild(button);
    document.body.appendChild(box);
    const model = new RichTextEditorModel(question);
    try {
      model.attach(element);
      element.innerHTML = "abcdef";
      expect(model.toolbarVisibility).toBe("onTextSelection");
      expect(model.toolbarOpen).toBe(false);

      selectText(element, model, "abc", "abc");
      expect(model.toolbarOpen).toBe(true);
      const caret = document.getSelection().getRangeAt(0);
      caret.collapse(false);
      document.getSelection().removeAllRanges();
      document.getSelection().addRange(caret);
      model.syncSelection();
      expect(model.toolbarOpen).toBe(false);

      selectText(element, model, "abc", "abc");
      element.dispatchEvent(new FocusEvent("blur", { relatedTarget: button }));
      document.getSelection().removeAllRanges();
      model.syncSelection();
      expect(model.toolbarOpen).toBe(true);
      box.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
      expect(model.toolbarOpen).toBe(false);

      selectText(element, model, "abc", "abc");
      model.run("createLink");
      document.getSelection().removeAllRanges();
      model.syncSelection();
      expect(model.toolbarOpen).toBe(true);
      element.focus();
      linkPopup(model).hide();
      expect(model.toolbarOpen).toBe(false);
    } finally {
      model.detach();
    }
  });

  test("attach restores the link popup after dispose", () => {
    const survey = new SurveyModel({ elements: [{ type: "richtext", name: "c" }] });
    const question = survey.getQuestionByName("c") as QuestionRichTextModel;
    question.value = "read this";
    const { element, model } = mount(question);
    model.dispose();
    model.attach(element);
    selectText(element, model, "this", "this");
    model.run("createLink");
    const popup = linkPopup(model);
    expect(popup.isDisposed).toBe(false);
    expect(popup.isVisible).toBe(true);
    expect(popup.contentComponentData.survey.getQuestionByName("url").title).toBe("URL");
    popup.hide();
  });

  test("the link popup does not repeat element ids of the survey and of other link popups, Bug#12700", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "question1", title: "First name" },
        { type: "richtext", name: "question2", title: "Notes" },
        { type: "richtext", name: "question3", title: "Comments" }
      ]
    });
    const getIds = (item: SurveyModel): string[] => {
      const res = [item.currentPage.renderedId];
      item.getAllQuestions().forEach(q => res.push(q.renderedId, q.inputId, q.ariaTitleId));
      item.navigationBar.actions.forEach(action => res.push(action.renderedId));
      return res;
    };
    const ids = getIds(survey);
    // A closed popup stays on the page, so the popups of two questions are compared too. The last editor has no question.
    const models = [
      new RichTextEditorModel(survey.getQuestionByName("question2") as QuestionRichTextModel),
      new RichTextEditorModel(survey.getQuestionByName("question3") as QuestionRichTextModel),
      new RichTextEditorModel()
    ];
    models.forEach(model => {
      const linkSurvey = linkPopup(model).contentComponentData.survey;
      expect(linkSurvey.needRenderIcons, "a second icon sprite repeats the ids of the icons").toBe(false);
      ["url", "text"].forEach(name => {
        const question = linkSurvey.getQuestionByName(name);
        expect(question.a11y_input_ariaLabelledBy, name).toBe(question.ariaTitleId);
      });
      ids.push(...getIds(linkSurvey));
    });
    expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
    models.forEach(model => model.dispose());
  });

  test("the link popup validates the url and stores a safe link", async () => {
    const survey = new SurveyModel({ elements: [{ type: "richtext", name: "c" }] });
    const question = survey.getQuestionByName("c") as QuestionRichTextModel;
    question.value = "read this";
    const { element, model } = mount(question);
    const action = model.toolbar.actions.filter(item => item.id === "rich-text-link")[0];
    expect(action.visible).toBe(true);
    expect(action.component).toBe("sv-action-bar-item-dropdown");
    const popup = action.popupModel;
    expect(popup.isModal).toBe(false);
    expect(popup.contentComponentName).toBe("survey");
    selectText(element, model, "this", "this");
    model.run("createLink");
    const linkSurvey = popup.contentComponentData.survey;
    expect(linkSurvey.themeVariables["--sd-mobile-width"]).toBe("0px");
    expect(linkSurvey.isMobile).toBe(false);
    expect(linkSurvey.currentPage.cssRoot).toContain("sd-rich-text__link-page");
    expect(linkSurvey.currentPage.cssRoot).not.toContain("sd-page");
    const url = linkSurvey.getQuestionByName("url");
    const text = linkSurvey.getQuestionByName("text");
    expect(url.getRootClass()).toContain("sd-rich-text__link-field");
    expect(url.getRootClass()).not.toContain("sd-formbox");
    expect(url.getControlClass()).toContain("sd-rich-text__link-input");
    expect(url.getControlClass()).not.toContain("sd-formbox__input");
    expect(url.title).toBe("URL");
    expect(text.title).toBe("Link title");
    expect(text.value).toBe("this");
    url.value = "javascript:alert(1)";
    popup.hide();
    await Promise.resolve();
    expect(popup.isVisible).toBe(true);
    expect(url.errors.length).toBeGreaterThan(0);
    url.value = "https://surveyjs.io";
    popup.hide();
    expect(popup.isVisible).toBe(false);
    expect(document.getSelection().toString()).toBe("this");
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe("read <a href=\"https://surveyjs.io\" target=\"_blank\" rel=\"noopener noreferrer\">this</a>");
  });

  test("the link popup edits the link text and removes the link", () => {
    const survey = new SurveyModel({ elements: [{ type: "richtext", name: "c" }] });
    const question = survey.getQuestionByName("c") as QuestionRichTextModel;
    question.value = "<a href=\"https://surveyjs.io\" target=\"_blank\" rel=\"noopener noreferrer\">surveyjs</a>";
    const { element, model } = mount(question);
    selectText(element, model, "surveyjs", "surveyjs");
    model.run("createLink");
    const popup = linkPopup(model);
    const linkSurvey = popup.contentComponentData.survey;
    const url = linkSurvey.getQuestionByName("url");
    const text = linkSurvey.getQuestionByName("text");
    expect(url.value).toBe("https://surveyjs.io");
    expect(text.value).toBe("surveyjs");
    text.value = "docs";
    popup.hide();
    expect(popup.isVisible).toBe(false);
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe("<a href=\"https://surveyjs.io\" target=\"_blank\" rel=\"noopener noreferrer\">docs</a>");

    selectText(element, model, "docs", "docs");
    model.run("createLink");
    const remove = linkSurvey.navigationBar.getActionById("rich-text-remove-link");
    expect(remove.title).toBe("Remove link");
    expect(remove.iconName).toBe("icon-delete-16x16");
    expect(remove.appearance).toEqual({ style: "neutral", mode: "secondary", size: "x-small", showBorder: false });
    expect(remove.getActionBarItemCss()).toContain("sd-action--x-small");
    expect(linkSurvey.navigationBar.getActionById("sv-nav-complete").isVisible).toBe(false);
    remove.action();
    expect(popup.isVisible).toBe(false);
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe("docs");
  });

  test("hovering a link shows copy, the address, edit and delete", async () => {
    const survey = new SurveyModel({ elements: [{ type: "richtext", name: "c" }] });
    const question = survey.getQuestionByName("c") as QuestionRichTextModel;
    question.value = "see <a href=\"https://surveyjs.io/form-library\" target=\"_blank\" rel=\"noopener noreferrer\">docs</a> today";
    const { element, model } = mount(question);
    const anchor = element.querySelector("a") as HTMLAnchorElement;
    const toolbarLink = model.toolbar.actions.filter(item => item.id === "rich-text-link")[0];
    const popup = toolbarLink.popupModel;
    anchor.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
    expect(model.linkPreviewOpen).toBe(true);
    const ids = model.linkPreview.actions.map(item => item.id);
    expect(ids).toEqual(["rich-text-link-copy", "rich-text-link-preview-url", "rich-text-link-edit", "rich-text-link-delete"]);
    const copy = model.linkPreview.actions[0];
    const url = model.linkPreview.actions[1];
    const edit = model.linkPreview.actions[2];
    const remove = model.linkPreview.actions[3];
    expect(copy.iconName).toBe("icon-copy-16x16");
    expect(copy.showTitle).toBe(false);
    expect(url.title).toBe("https://surveyjs.io/form-library");
    expect(url.showTitle).toBe(true);
    expect(url.iconName).toBeFalsy();
    expect(edit.iconName).toBe("icon-edit-16x16");
    expect(edit.component).toBe("sv-action-bar-item-dropdown");
    expect(edit.popupModel).toBe(popup);
    expect(toolbarLink.popupModel).toBeFalsy();
    expect(remove.iconName).toBe("icon-delete-16x16");
    expect([copy, edit, remove].map(item => item.getActionBarItemCss()).join(" ")).toContain("sd-action--x-small");

    const writeText = vi.fn(() => Promise.resolve());
    (navigator as any).clipboard = { writeText: writeText };
    copy.action();
    expect(writeText).toHaveBeenCalledWith("https://surveyjs.io/form-library");

    const button = document.createElement("button");
    document.body.appendChild(button);
    edit.setInputElement(button);
    edit.action();
    expect(popup.isVisible).toBe(true);
    expect(popup.getTargetCallback(document.createElement("div"))).toBe(button);
    const linkSurvey = popup.contentComponentData.survey;
    expect(linkSurvey.getQuestionByName("url").value).toBe("https://surveyjs.io/form-library");
    expect(linkSurvey.getQuestionByName("text").value).toBe("docs");
    popup.hide();
    await Promise.resolve();

    anchor.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
    remove.action();
    expect(element.querySelector("a")).toBeNull();
    expect(element.textContent).toBe("see docs today");
    expect(model.linkPreviewOpen).toBe(false);
    expect(toolbarLink.component).toBe("sv-action-bar-item-dropdown");
    expect(toolbarLink.popupModel.isVisible).toBe(false);
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe("see docs today");
    button.remove();
    element.remove();
  });

  test("a mouse press is cancelled on the link preview and is not cancelled in the link popup inside it", () => {
    const { element, model } = mount(new QuestionRichTextModel("c"));
    const preview = document.createElement("div");
    preview.className = "sd-rich-text__link-preview";
    preview.innerHTML = "<button>Edit link</button><div class=\"sv-popup sd-rich-text__link-popup\"><input></div>";
    preview.addEventListener("mousedown", model.keepSelection);
    document.body.appendChild(preview);
    const isCancelled = (target: Element): boolean =>
      !target.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
    expect(isCancelled(preview), "the padding of the preview").toBe(true);
    expect(isCancelled(preview.querySelector("button") as Element), "a button of the preview").toBe(true);
    expect(isCancelled(preview.querySelector("input") as Element), "an input of the popup").toBe(false);
    expect(isCancelled(preview.querySelector(".sd-rich-text__link-popup") as Element), "the popup").toBe(false);
    preview.remove();
    element.remove();
  });

  test("the link preview stays under the pointer and closes after it leaves", () => {
    vi.useFakeTimers();
    try {
      const question = new QuestionRichTextModel("c");
      question.value = "<a href=\"https://surveyjs.io\">docs</a>";
      const { element, model } = mount(question);
      const anchor = element.querySelector("a") as HTMLAnchorElement;
      anchor.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
      expect(model.linkPreviewOpen).toBe(true);
      element.dispatchEvent(new MouseEvent("mouseout", { bubbles: true, relatedTarget: document.body }));
      expect(model.linkPreviewOpen).toBe(true);
      model.holdLinkPreview();
      vi.advanceTimersByTime(300);
      expect(model.linkPreviewOpen).toBe(true);
      model.releaseLinkPreview();
      vi.advanceTimersByTime(300);
      expect(model.linkPreviewOpen).toBe(false);
      const toolbarLink = model.toolbar.actions.filter(item => item.id === "rich-text-link")[0];
      expect(toolbarLink.popupModel).toBeTruthy();
      element.remove();
    } finally {
      vi.useRealTimers();
    }
  });

  test("the link preview is a popup under the hovered link", () => {
    const { box, wrapper, model, links } = mountInBox();
    const popup = model.linkPreviewPopup;
    expect(popup.isVisible).toBe(false);
    expect(popup.contentComponentName).toBe("sv-action-bar");
    expect(popup.contentComponentData.model).toBe(model.linkPreview);
    expect([popup.isFocusedContent, popup.isFocusedContainer], "the focus stays in the editor").toEqual([false, false]);

    hover(links[0]);
    expect(popup.isVisible).toBe(true);
    expect(popup.getTargetCallback(document.createElement("div"))).toBe(wrapper);
    expect([wrapper.style.top, wrapper.style.left, wrapper.style.height]).toEqual(["30px", "20px", "10px"]);

    const recalculate = vi.spyOn(popup, "recalculatePosition");
    hover(links[1]);
    expect(popup.isVisible).toBe(true);
    expect(wrapper.style.top, "it moves to another link").toBe("50px");
    expect(recalculate).toHaveBeenCalledTimes(1);
    model.dispose();
    box.remove();
  });

  test("the closed link preview leaves no position on the page", () => {
    vi.useFakeTimers();
    try {
      const { box, wrapper, model, links } = mountInBox();
      hover(links[0]);
      model.releaseLinkPreview();
      vi.advanceTimersByTime(300);
      expect(model.linkPreviewPopup.isVisible).toBe(false);
      expect([wrapper.style.top, wrapper.style.left, wrapper.style.height]).toEqual(["", "", ""]);
      model.dispose();
      box.remove();
    } finally {
      vi.useRealTimers();
    }
  });

  test("the link preview opens again after its popup hides itself", () => {
    const { box, model, links } = mountInBox();
    hover(links[0]);
    expect(linkPopup(model)).toBeFalsy();
    model.linkPreviewPopup.hide();
    expect(model.linkPreviewOpen).toBe(false);
    expect(linkPopup(model), "the toolbar button owns the link popup again").toBeTruthy();
    hover(links[0]);
    expect(model.linkPreviewOpen).toBe(true);
    expect(model.linkPreviewPopup.isVisible).toBe(true);
    model.dispose();
    box.remove();
  });

  test("the link preview stays while the link popup in it has an invalid address", async () => {
    const { box, model, links } = mountInBox();
    hover(links[0]);
    const edit = model.linkPreview.actions[2];
    edit.action();
    const dialog = edit.popupModel;
    dialog.contentComponentData.survey.getQuestionByName("url").value = "javascript:alert(1)";
    dialog.hide();
    model.linkPreviewPopup.hide();
    await Promise.resolve();
    expect(dialog.isVisible).toBe(true);
    expect(model.linkPreviewPopup.isVisible).toBe(true);
    model.dispose();
    box.remove();
  });

  test("detach hides the link preview, and it works after attach", () => {
    const { box, element, model } = mountInBox();
    const popup = model.linkPreviewPopup;
    hover(element.querySelector("a"));
    model.detach();
    expect(popup.isVisible).toBe(false);
    model.attach(element);
    expect(model.linkPreviewPopup).toBe(popup);
    hover(element.querySelector("a"));
    expect(popup.isVisible).toBe(true);
    model.dispose();
    expect(popup.isDisposed).toBe(true);
    box.remove();
  });

  test("attach after dispose creates the link preview popup again and tells the renderer", () => {
    vi.useFakeTimers();
    try {
      const { box, element, model } = mountInBox();
      const popup = model.linkPreviewPopup;
      model.dispose();
      const onState = vi.fn();
      model.onState = onState;
      model.attach(element);
      expect(model.linkPreviewPopup).not.toBe(popup);
      expect(model.linkPreviewPopup.contentComponentData.model).toBe(model.linkPreview);
      vi.advanceTimersByTime(1);
      expect(onState).toHaveBeenCalled();
      hover(element.querySelector("a"));
      expect(model.linkPreviewPopup.isVisible).toBe(true);
      model.dispose();
      box.remove();
    } finally {
      vi.useRealTimers();
    }
  });

  test("a typed or pasted link becomes an anchor", () => {
    const survey = new SurveyModel({ elements: [{ type: "richtext", name: "c" }] });
    const question = survey.getQuestionByName("c") as QuestionRichTextModel;
    const { element, model } = mount(question);
    placeCaret(element, model, true);
    typeText(element, model, "see https://surveyjs.io");
    expect(element.querySelector("a")).toBeNull();
    typeText(element, model, " please");
    expect(element.querySelector("a").getAttribute("href")).toBe("https://surveyjs.io");
    expect(element.querySelector("a").textContent).toBe("https://surveyjs.io");
    expect(element.textContent).toBe("see https://surveyjs.io please");
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe("see <a href=\"https://surveyjs.io\" target=\"_blank\" rel=\"noopener noreferrer\">https://surveyjs.io</a> please");

    element.focus();
    placeCaret(element, model, true);
    typeText(element, model, " mailto:user@example.com");
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toContain("<a href=\"mailto:user@example.com\" target=\"_blank\" rel=\"noopener noreferrer\">mailto:user@example.com</a>");

    const plain = new SurveyModel({ elements: [{ type: "richtext", name: "p" }] });
    const plainQuestion = plain.getQuestionByName("p") as QuestionRichTextModel;
    const pasted = mount(plainQuestion);
    placeCaret(pasted.element, pasted.model, true);
    pasteText(pasted.element, "Read https://surveyjs.io today.");
    expect(pasted.element.querySelector("a").getAttribute("href")).toBe("https://surveyjs.io");
    expect(pasted.element.textContent).toBe("Read https://surveyjs.io today.");

    const skipped = mount(new QuestionRichTextModel("skip"));
    placeCaret(skipped.element, skipped.model, true);
    pasteText(skipped.element, "javascript:alert(1)");
    expect(skipped.element.querySelector("a")).toBeNull();
    expect(skipped.element.textContent).toBe("javascript:alert(1)");
  });

  test("pasting a link over a selection keeps the selected text", () => {
    const survey = new SurveyModel({ elements: [{ type: "richtext", name: "c" }] });
    const question = survey.getQuestionByName("c") as QuestionRichTextModel;
    question.value = "read this";
    const { element, model } = mount(question);
    selectText(element, model, "this", "this");
    pasteText(element, "https://surveyjs.io");
    expect(element.textContent).toBe("read this");
    expect(element.querySelector("a").getAttribute("href")).toBe("https://surveyjs.io");
    expect(element.querySelector("a").textContent).toBe("this");
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe("read <a href=\"https://surveyjs.io\" target=\"_blank\" rel=\"noopener noreferrer\">this</a>");
  });

  test("blur does not select inside the editor", () => {
    const survey = new SurveyModel({ elements: [{ type: "richtext", name: "c" }] });
    const question = survey.getQuestionByName("c") as QuestionRichTextModel;
    const { element, model } = mount(question);
    placeCaret(element, model, true);
    typeText(element, model, "ab");
    const selection = document.getSelection();
    const added = vi.spyOn(selection, "addRange");
    element.dispatchEvent(new FocusEvent("blur"));
    expect(added).not.toHaveBeenCalled();
    added.mockRestore();
    expect(question.value).toBe("ab");
  });

  test("an external value replaces unsaved edits when the field blurs", () => {
    const survey = new SurveyModel({ elements: [{ type: "richtext", name: "c" }] });
    const question = survey.getQuestionByName("c") as QuestionRichTextModel;
    const { element, model } = mount(question);
    question.value = "<ul><li><strong>abcd</strong></li></ul>";
    placeCaret(element, model, true);
    element.innerHTML = "<ul><li><strong>a</strong></li><li><strong>d</strong></li></ul>";
    element.dispatchEvent(new Event("input"));
    (model as any).focused = true;
    question.value = "<ul><li>ab</li></ul>";
    expect(element.textContent).toBe("ad");
    element.dispatchEvent(new FocusEvent("blur"));
    expect(element.textContent).toBe("ab");
    expect(question.value).toBe("<ul><li>ab</li></ul>");
  });

  test("leaving the field converts a trailing link", () => {
    const survey = new SurveyModel({ elements: [{ type: "richtext", name: "c" }] });
    const question = survey.getQuestionByName("c") as QuestionRichTextModel;
    const { element, model } = mount(question);
    placeCaret(element, model, true);
    typeText(element, model, "https://surveyjs.io");
    expect(element.querySelector("a")).toBeNull();
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe("<a href=\"https://surveyjs.io\" target=\"_blank\" rel=\"noopener noreferrer\">https://surveyjs.io</a>");
  });

  test("Enter converts a trailing link before the line splits", () => {
    const question = new QuestionRichTextModel("c");
    const { element, model } = mount(question);
    placeCaret(element, model, true);
    typeText(element, model, "https://surveyjs.io");
    element.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    expect(element.querySelector("a").getAttribute("href")).toBe("https://surveyjs.io");
    expect(element.querySelector("a").textContent).toBe("https://surveyjs.io");
  });

  test("list buttons follow the selected lines and are never both pressed", () => {
    const question = new QuestionRichTextModel("c");
    const { element, model } = mount(question);
    loadMarked(element, model, "<ul><li>[a</li><li>b]</li></ul>");
    expect(model.toggleState("insertUnorderedList")).toBe("all");
    expect(model.toggleState("insertOrderedList")).toBe("none");
    const pressed = (id: string): boolean => model.toolbar.actions.filter(action => action.id === id)[0].ariaPressed === true;
    expect(pressed("rich-text-list-bulleted")).toBe(true);
    expect(pressed("rich-text-list-numbered")).toBe(false);
    loadMarked(element, model, "<ul><li>[a</li></ul><p>b]</p>");
    expect(model.toggleState("insertUnorderedList")).toBe("mixed");
    expect(model.toggleState("insertOrderedList")).toBe("none");
    expect(pressed("rich-text-list-bulleted")).toBe(false);
    loadMarked(element, model, "<ul><li>[a</li></ul><ol><li>b]</li></ol>");
    expect(model.toggleState("insertUnorderedList")).toBe("mixed");
    expect(model.toggleState("insertOrderedList")).toBe("mixed");
    expect(pressed("rich-text-list-bulleted")).toBe(false);
    expect(pressed("rich-text-list-numbered")).toBe(false);
  });

  test("list commands match the specification examples", () => {
    const cases: Array<[string, "insertUnorderedList" | "insertOrderedList", string]> = [
      ["<ul><li>[a</li><li>b]</li></ul>", "insertUnorderedList", "<p>a</p><p>b</p>"],
      ["<ul><li>[a]</li></ul>", "insertUnorderedList", "a"],
      ["<ul><li>a</li><li>[b]</li><li>c</li></ul>", "insertUnorderedList", "<ul><li>a</li></ul><p>b</p><ul><li>c</li></ul>"],
      ["<ol><li>a</li><li>[b]</li><li>c</li></ol>", "insertOrderedList", "<ol><li>a</li></ol><p>b</p><ol><li>c</li></ol>"],
      ["<ul><li>[a<br>b]</li></ul>", "insertUnorderedList", "a<br>b"],
      ["<p>[a</p><p>b]</p>", "insertUnorderedList", "<ul><li>a</li><li>b</li></ul>"],
      ["[a<br>b]", "insertOrderedList", "<ol><li>a</li><li>b</li></ol>"],
      ["o[ne<br>tw]o", "insertUnorderedList", "<ul><li>one</li><li>two</li></ul>"],
      ["<p>a</p><p>b|</p>", "insertUnorderedList", "<p>a</p><ul><li>b</li></ul>"],
      ["<p>[<strong>a</strong></p><p>b]</p>", "insertUnorderedList", "<ul><li><strong>a</strong></li><li>b</li></ul>"],
      ["<ol><li>[a</li><li>b]</li></ol>", "insertUnorderedList", "<ul><li>a</li><li>b</li></ul>"],
      ["<ol><li>a</li><li>b|</li></ol>", "insertUnorderedList", "<ul><li>a</li><li>b</li></ul>"],
      ["<ul><li>a</li></ul><p>[b]</p>", "insertUnorderedList", "<ul><li>a</li><li>b</li></ul>"],
      ["<ul><li>[a</li></ul><p>b]</p>", "insertUnorderedList", "<ul><li>a</li><li>b</li></ul>"],
      ["<ul><li>[a</li></ul><ol><li>b]</li></ol>", "insertOrderedList", "<ol><li>a</li><li>b</li></ol>"],
      ["<ul><li>a</li></ul><p>[b]</p>", "insertOrderedList", "<ul><li>a</li></ul><ol><li>b</li></ol>"]
    ];
    for (let i = 0; i < cases.length; i++) {
      const marked = cases[i][0];
      const command = cases[i][1];
      const expected = cases[i][2];
      const survey = new SurveyModel({ elements: [{ type: "richtext", name: "c" + i }] });
      const question = survey.getQuestionByName("c" + i) as QuestionRichTextModel;
      const { element, model } = mount(question);
      loadMarked(element, model, marked);
      model.run(command);
      element.dispatchEvent(new FocusEvent("blur"));
      expect(question.value, marked).toBe(expected);
    }
  });

  test("toggling a list on the last two of three rows restores the paragraphs", () => {
    const survey = new SurveyModel({ elements: [{ type: "richtext", name: "c" }] });
    const question = survey.getQuestionByName("c") as QuestionRichTextModel;
    const { element, model } = mount(question);
    element.focus();
    const selection = document.getSelection();
    const start = document.createRange();
    start.selectNodeContents(element);
    start.collapse(true);
    selection.removeAllRanges();
    selection.addRange(start);
    model.syncSelection();
    const type = (text: string): void => {
      const range = selection.getRangeAt(0);
      const node = document.createTextNode(text);
      range.insertNode(node);
      range.setStartAfter(node);
      range.collapse(true);
      selection.removeAllRanges();
      selection.addRange(range);
      element.dispatchEvent(new Event("input", { bubbles: true }));
      model.syncSelection();
    };
    const enter = (): void => {
      element.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    };
    type("one");
    enter();
    type("two");
    enter();
    type("three");
    const paragraphs = element.querySelectorAll("p");
    const range = document.createRange();
    range.setStart(paragraphs[1], 0);
    range.setEnd(paragraphs[2], paragraphs[2].childNodes.length);
    selection.removeAllRanges();
    selection.addRange(range);
    model.syncSelection();
    model.run("insertUnorderedList");
    expect(element.innerHTML.toLowerCase()).toBe("<p>one</p><ul><li>two</li><li>three</li></ul>");
    expect(model.toggleState("insertUnorderedList")).toBe("all");
    expect(document.getSelection().toString().replace(/\n/g, "")).toBe("twothree");
    model.run("insertUnorderedList");
    expect(element.innerHTML.toLowerCase()).toBe("<p>one</p><p>two</p><p>three</p>");
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe("<p>one</p><p>two</p><p>three</p>");
  });

  test("toggling a list on all three rows restores the paragraphs", () => {
    const survey = new SurveyModel({ elements: [{ type: "richtext", name: "c" }] });
    const question = survey.getQuestionByName("c") as QuestionRichTextModel;
    const { element, model } = mount(question);
    element.focus();
    const selection = document.getSelection();
    const start = document.createRange();
    start.selectNodeContents(element);
    start.collapse(true);
    selection.removeAllRanges();
    selection.addRange(start);
    model.syncSelection();
    const type = (text: string): void => {
      const range = selection.getRangeAt(0);
      const node = document.createTextNode(text);
      range.insertNode(node);
      range.setStartAfter(node);
      range.collapse(true);
      selection.removeAllRanges();
      selection.addRange(range);
      element.dispatchEvent(new Event("input", { bubbles: true }));
      model.syncSelection();
    };
    const enter = (): void => {
      element.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    };
    type("one");
    enter();
    type("two");
    enter();
    type("three");
    const all = document.createRange();
    all.selectNodeContents(element);
    selection.removeAllRanges();
    selection.addRange(all);
    model.syncSelection();
    model.run("insertUnorderedList");
    expect(element.innerHTML.toLowerCase()).toBe("<ul><li>one</li><li>two</li><li>three</li></ul>");
    expect(model.toggleState("insertUnorderedList")).toBe("all");
    model.run("insertUnorderedList");
    expect(element.innerHTML.toLowerCase()).toBe("<p>one</p><p>two</p><p>three</p>");
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe("<p>one</p><p>two</p><p>three</p>");
  });

  test("a list command keeps the selected text and skips empty lines", () => {
    const survey = new SurveyModel({ elements: [{ type: "richtext", name: "c" }] });
    const question = survey.getQuestionByName("c") as QuestionRichTextModel;
    const { element, model } = mount(question);
    loadMarked(element, model, "o[ne<br>tw]o");
    model.run("insertUnorderedList");
    expect(document.getSelection().toString().replace(/\n/g, "")).toBe("netw");
    loadMarked(element, model, "<p>[a</p><p><br></p><p>b]</p>");
    model.run("insertUnorderedList");
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe("<ul><li>a</li><li>b</li></ul>");
  });

  test("a collapsed caret on an empty line creates one empty item", () => {
    const question = new QuestionRichTextModel("c");
    const { element, model } = mount(question);
    loadMarked(element, model, "|");
    model.run("insertUnorderedList");
    expect(element.querySelectorAll("li").length).toBe(1);
    expect(element.querySelector("li").textContent).toBe("");
    expect(normalizeMarked(htmlWithCaret(element))).toBe("<ul><li>|</li></ul>");
    loadMarked(element, model, "<p>a</p><p>|</p>");
    model.run("insertOrderedList");
    expect(normalizeMarked(htmlWithCaret(element))).toBe("<p>a</p><ol><li>|</li></ol>");
  });

  test("a list command and Enter are each one undo step", () => {
    const question = new QuestionRichTextModel("c");
    const { element, model } = mount(question);
    const calls: string[] = [];
    const doc = element.ownerDocument as any;
    const previous = doc.execCommand;
    doc.execCommand = (command: string): boolean => {
      calls.push(command);
      return false;
    };
    try {
      loadMarked(element, model, "<p>[a</p><p>b]</p>");
      model.run("insertUnorderedList");
      expect(calls.filter(command => command === "insertHTML").length).toBe(1);
      calls.length = 0;
      loadMarked(element, model, "<ul><li>ab|cd</li></ul>");
      element.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", cancelable: true }));
      expect(calls.filter(command => command === "insertHTML").length).toBe(1);
    } finally {
      doc.execCommand = previous;
    }
  });

  test("Enter inside a list item matches the specification examples", () => {
    const cases: Array<[string, string, boolean]> = [
      ["<ul><li>ab|cd</li></ul>", "<ul><li>ab</li><li>|cd</li></ul>", false],
      ["<ul><li>ab|</li></ul>", "<ul><li>ab</li><li>|</li></ul>", false],
      ["<ul><li>|ab</li></ul>", "<ul><li></li><li>|ab</li></ul>", false],
      ["<ul><li>a[bc]d</li></ul>", "<ul><li>a</li><li>|d</li></ul>", false],
      ["<ul><li><strong>ab|cd</strong></li></ul>", "<ul><li><strong>ab</strong></li><li><strong>|cd</strong></li></ul>", false],
      ["<ol><li>ab|cd</li></ol>", "<ol><li>ab</li><li>|cd</li></ol>", false],
      ["<ul><li>ab|cd</li></ul>", "<ul><li>ab<br>|cd</li></ul>", true],
      ["<ul><li>a</li><li>|</li></ul>", "<ul><li>a</li></ul><p>|</p>", false],
      ["<ul><li>a</li><li>|</li><li>b</li></ul>", "<ul><li>a</li></ul><p>|</p><ul><li>b</li></ul>", false]
    ];
    for (let i = 0; i < cases.length; i++) {
      const question = new QuestionRichTextModel("c");
      const { element, model } = mount(question);
      loadMarked(element, model, cases[i][0]);
      element.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", shiftKey: cases[i][2], cancelable: true }));
      expect(normalizeMarked(htmlWithCaret(element)), cases[i][0]).toBe(cases[i][1]);
    }
  });

  test("Backspace and Delete at the edge of a list item", () => {
    const question = new QuestionRichTextModel("c");
    const { element, model } = mount(question);
    loadMarked(element, model, "<ul><li>|a</li><li>b</li></ul>");
    element.dispatchEvent(new KeyboardEvent("keydown", { key: "Backspace", cancelable: true }));
    expect(normalizeMarked(htmlWithCaret(element))).toBe("<p>|a</p><ul><li>b</li></ul>");
    loadMarked(element, model, "<ul><li>a</li><li>|b</li></ul>");
    element.dispatchEvent(new KeyboardEvent("keydown", { key: "Backspace", cancelable: true }));
    expect(normalizeMarked(htmlWithCaret(element))).toBe("<ul><li>a|b</li></ul>");
    loadMarked(element, model, "<ul><li>ab|</li></ul><p>cd</p>");
    element.dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", cancelable: true }));
    expect(normalizeMarked(htmlWithCaret(element))).toBe("<ul><li>ab|cd</li></ul>");
    loadMarked(element, model, "<ul><li>a[bc]d</li><li>e</li></ul>");
    element.dispatchEvent(new KeyboardEvent("keydown", { key: "Backspace", cancelable: true }));
    expect(element.innerHTML.toLowerCase()).toBe("<ul><li>ad</li><li>e</li></ul>");
  });
});

describe("rich text editor keeps the answer", () => {
  const anchor = (text: string, url = "https://surveyjs.io"): string => "<a href=\"" + url + "\" target=\"_blank\" rel=\"noopener noreferrer\">" + text + "</a>";
  function create(json: any = {}, surveyJson: any = {}): { survey: SurveyModel, question: QuestionRichTextModel, element: HTMLDivElement, model: RichTextEditorModel } {
    const survey = new SurveyModel({ ...surveyJson, elements: [{ type: "richtext", name: "c", ...json }] });
    const question = survey.getQuestionByName("c") as QuestionRichTextModel;
    const { element, model } = mount(question);
    element.tabIndex = 0;
    return { survey, question, element, model };
  }
  function edit(element: HTMLElement, html: string): void {
    element.innerHTML = html;
    element.dispatchEvent(new Event("input"));
  }
  function press(element: HTMLElement, init: KeyboardEventInit): KeyboardEvent {
    const event = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init });
    element.dispatchEvent(event);
    return event;
  }
  function openLink(element: HTMLElement, model: RichTextEditorModel, start: string, end: string): { popup: any, url: any, text: any } {
    selectText(element, model, start, end);
    model.run("createLink");
    const popup = linkPopup(model);
    const linkSurvey = popup.contentComponentData.survey;
    return { popup: popup, url: linkSurvey.getQuestionByName("url"), text: linkSurvey.getQuestionByName("text") };
  }

  test("text typed before the editor is unmounted is stored", () => {
    const { question, element, model } = create();
    edit(element, "typed");
    model.dispose();
    expect(question.value).toBe("typed");
  });

  test("unmounting does not replace a newer external value", () => {
    const { question, element, model } = create();
    element.dispatchEvent(new FocusEvent("focus"));
    edit(element, "typed");
    question.value = "external";
    model.dispose();
    expect(question.value).toBe("external");
  });

  test("unmounting does not bring back an answer that hiding the question cleared", () => {
    const { survey, question, element, model } = create({}, { clearInvisibleValues: "onHidden" });
    question.value = "first";
    edit(element, "typed");
    question.visible = false;
    expect(question.isEmpty()).toBe(true);
    model.dispose();
    expect(survey.data).toEqual({});
  });

  test("pasted plain text goes to insertText as typed", () => {
    const { element, model } = create();
    const doc = document as any;
    const previous = doc.execCommand;
    const inserted: string[] = [];
    doc.execCommand = (command: string, _ui: boolean, value: string): boolean => {
      if (command === "insertText") inserted.push(value);
      return true;
    };
    try {
      placeCaret(element, model, true);
      pasteText(element, "R&D and a<b\r\nnext &amp; line");
    } finally {
      doc.execCommand = previous;
    }
    expect(inserted).toEqual(["R&D and a<b\nnext &amp; line"]);
  });

  test("pasted Windows line breaks are not doubled next to a link", () => {
    const { question, element, model } = create();
    placeCaret(element, model, true);
    pasteText(element, "a\r\nhttps://surveyjs.io\r\nb");
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe("a<br>" + anchor("https://surveyjs.io") + "<br>b");
  });

  test("a link over two paragraphs keeps the paragraphs", () => {
    const { question, element, model } = create({ defaultValue: "<p>one</p><p>two</p>" });
    selectText(element, model, "one", "two");
    pasteText(element, "https://surveyjs.io");
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe("<p>" + anchor("one") + "</p><p>" + anchor("two") + "</p>");
  });

  test("a link keeps the formatting of the selected text", () => {
    const { question, element, model } = create({ defaultValue: "a <strong>b</strong> c" });
    const { popup, url } = openLink(element, model, "a ", " c");
    url.value = "https://surveyjs.io";
    popup.hide();
    expect(element.querySelectorAll("a").length).toBe(1);
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe(anchor("a <strong>b</strong> c"));
  });

  test("a link over a part of a mark leaves no empty marks", () => {
    const { question, element, model } = create({ defaultValue: "x <strong>one two</strong> y" });
    selectText(element, model, "two", "y");
    pasteText(element, "https://surveyjs.io");
    expect(element.querySelectorAll("a").length).toBe(1);
    expect(element.textContent).toBe("x one two y");
    expect(Array.from(element.querySelectorAll("strong")).map(item => item.textContent)).toEqual(["one ", "two"]);
    expect(element.querySelector("a").textContent).toBe("two y");
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toContain("<strong>two</strong> y</a>");
  });

  test("a link keeps the space at the edge of the selection outside the link", () => {
    const { question, element, model } = create({ defaultValue: "hello world foo" });
    const { popup, url } = openLink(element, model, "world ", "world ");
    url.value = "https://surveyjs.io";
    popup.hide();
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe("hello " + anchor("world") + " foo");
  });

  test("a new link title replaces the selected text and keeps the space around it", () => {
    const { question, element, model } = create({ defaultValue: "<p>hello world foo</p><p>next</p>" });
    const { popup, url, text } = openLink(element, model, "world ", "world ");
    url.value = "https://surveyjs.io";
    text.value = "docs";
    popup.hide();
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe("<p>hello " + anchor("docs") + " foo</p><p>next</p>");
  });

  test("a new link title for several paragraphs leaves one link and no empty paragraph", () => {
    const { element, model } = create({ defaultValue: "<p>one</p><p>two</p><p>three</p>" });
    const { popup, url, text } = openLink(element, model, "one", "two");
    url.value = "https://surveyjs.io";
    text.value = "docs";
    popup.hide();
    expect(element.innerHTML).toBe("<p>" + anchor("docs") + "</p><p>three</p>");
  });

  test("pasting a link over a part of a link changes the address and keeps the text", () => {
    const { question, element, model } = create({ defaultValue: anchor("read the docs") });
    selectText(element, model, "docs", "docs");
    pasteText(element, "https://surveyjs.io/docs");
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe(anchor("read the docs", "https://surveyjs.io/docs"));
  });

  test("the URL of the link popup has a placeholder, and an empty URL creates no link", async () => {
    const { question, element, model } = create({ defaultValue: "read this" });
    const { popup, url, text } = openLink(element, model, "this", "this");
    expect(url.renderedPlaceholder).toBe("https://example.com");
    expect(text.renderedPlaceholder).toBeFalsy();
    expect(url.isEmpty()).toBe(true);
    popup.hide();
    await Promise.resolve();
    expect(popup.isVisible).toBe(false);
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe("read this");
  });

  test("the URL placeholder is the same in a translated survey and follows the locale", () => {
    const { survey, element, model } = create({ defaultValue: "read this" }, { locale: "de" });
    const { popup, url } = openLink(element, model, "this", "this");
    expect(url.title).toBe(germanSurveyStrings.richTextLinkUrl);
    expect(url.renderedPlaceholder).toBe("https://example.com");
    popup.hide();
    const french = surveyLocalization.getLocaleStrings("fr");
    const previous = french.richTextLinkPlaceholder;
    french.richTextLinkPlaceholder = "https://exemple.fr";
    try {
      survey.locale = "fr";
      openLink(element, model, "this", "this");
      expect(url.renderedPlaceholder).toBe("https://exemple.fr");
      popup.hide();
    } finally {
      if (previous === undefined) delete french.richTextLinkPlaceholder;
      else french.richTextLinkPlaceholder = previous;
    }
  });

  test("the link popup completes a URL without a scheme", async () => {
    const urls = [
      ["example.com", "https://example.com"],
      ["  example.com ", "https://example.com"],
      ["www.example.com/a?b=1#c", "https://www.example.com/a?b=1#c"],
      ["пример.рф", "https://пример.рф"], // eslint-disable-line surveyjs/eslint-plugin-i18n/only-english-or-code
      ["example.com:8080/x", "https://example.com:8080/x"],
      ["example.com/a:b", "https://example.com/a:b"],
      ["example.com?u=http://x.com", "https://example.com?u=http://x.com"],
      ["medium.com/@user", "https://medium.com/@user"],
      ["user@example.com", "mailto:user@example.com"],
      ["http://example.com", "http://example.com"],
      ["HTTPS://Example.com", "HTTPS://Example.com"],
      ["mailto:a@b.co", "mailto:a@b.co"],
      ["https://intranet", "https://intranet"]
    ];
    for (const [typed, stored] of urls) {
      const { question, element, model } = create({ defaultValue: "read this" });
      const { popup, url } = openLink(element, model, "this", "this");
      url.value = typed;
      popup.hide();
      await Promise.resolve();
      expect(popup.isVisible, typed).toBe(false);
      element.dispatchEvent(new FocusEvent("blur"));
      expect(question.value, typed).toBe("read " + anchor("this", stored));
    }
  });

  test("the link popup keeps the error for a URL that it can not complete", async () => {
    const urls = ["policy", "localhost:8080", "example com.org", "/page", "#top", "?a=1", "./p.html", "//example.com",
      "javascript:alert(1)", "javascript:alert(1.2)", "data:text/html,a.b", "tel:5551234", "ftp://example.com",
      "\\\\server\\share\\file.txt", "docs\\file.txt", "user@docs\\file.txt"];
    for (const typed of urls) {
      const { question, element, model } = create({ defaultValue: "read this" });
      const { popup, url } = openLink(element, model, "this", "this");
      url.value = typed;
      popup.hide();
      await Promise.resolve();
      expect(popup.isVisible, typed).toBe(true);
      expect(url.errors.length, typed).toBe(1);
      expect(url.value, typed).toBe(typed);
      expect(question.value, typed).toBe("read this");
      expect(element.querySelector("a"), typed).toBe(null);
      url.value = "";
      popup.hide();
    }
  });

  test("a new link without a title shows the completed URL", () => {
    const { question, element, model } = create({ defaultValue: "read this" });
    const { popup, url, text } = openLink(element, model, "this", "this");
    url.value = "example.com";
    text.value = "";
    popup.hide();
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe("read " + anchor("https://example.com", "https://example.com"));
  });

  test("the same address without its scheme does not change the link", async () => {
    // Writing the link again would add target and rel.
    const before = "<a href=\"https://example.com\">docs</a>";
    const { question, element, model } = create({ defaultValue: before });
    const { popup, url } = openLink(element, model, "docs", "docs");
    expect(url.value).toBe("https://example.com");
    url.value = "example.com";
    popup.hide();
    await Promise.resolve();
    expect(popup.isVisible).toBe(false);
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe(before);
  });

  test("Enter that confirms an IME composition does not split the line", () => {
    const { element, model } = create({ defaultValue: "abc" });
    placeCaretAtEnd(element, model);
    expect(press(element, { key: "Enter", isComposing: true }).defaultPrevented).toBe(false);
    expect(press(element, { key: "Enter", keyCode: 229 }).defaultPrevented).toBe(false);
    expect(element.innerHTML).toBe("abc");
  });

  test("text typed after an external value stays on blur in onTyping mode", () => {
    vi.useFakeTimers();
    try {
      const { question, element } = create({ textUpdateMode: "onTyping" });
      element.dispatchEvent(new FocusEvent("focus"));
      question.value = "external";
      edit(element, "typed");
      vi.advanceTimersByTime(200);
      expect(question.value).toBe("typed");
      element.dispatchEvent(new FocusEvent("blur"));
      expect(question.value).toBe("typed");
      expect(element.innerHTML).toBe("typed");
    } finally {
      vi.useRealTimers();
    }
  });

  test("an external value that is taken back is not shown on blur", () => {
    const { question, element } = create({ defaultValue: "first" });
    element.dispatchEvent(new FocusEvent("focus"));
    question.value = "second";
    question.value = "first";
    element.dispatchEvent(new FocusEvent("blur"));
    expect(element.innerHTML).toBe("first");
  });

  test("Enter with auto-advance stores the typed text before it advances", () => {
    const survey = new SurveyModel({
      autoAdvanceEnabled: true,
      pages: [
        { elements: [{ type: "richtext", name: "c", acceptCarriageReturn: false }] },
        { elements: [{ type: "text", name: "next" }] }
      ]
    });
    const { element, model } = mount(survey.getQuestionByName("c") as QuestionRichTextModel);
    placeCaret(element, model, true);
    typeText(element, model, "typed");
    vi.useFakeTimers();
    try {
      press(element, { key: "Enter" });
      vi.advanceTimersByTime(1000);
    } finally {
      vi.useRealTimers();
    }
    expect(survey.data).toEqual({ c: "typed" });
    expect(survey.currentPageNo).toBe(1);
    expect(element.querySelector("br")).toBeNull();
  });

  test("Enter with auto-advance moves on from a multi-line editor the same way as Comment", () => {
    const survey = new SurveyModel({
      autoAdvanceEnabled: true,
      pages: [
        { elements: [{ type: "richtext", name: "c" }] },
        { elements: [{ type: "text", name: "next" }] }
      ]
    });
    const { element, model } = mount(survey.getQuestionByName("c") as QuestionRichTextModel);
    placeCaret(element, model, true);
    typeText(element, model, "typed");
    vi.useFakeTimers();
    try {
      const enter = press(element, { key: "Enter" });
      expect(enter.defaultPrevented).toBe(true);
      vi.advanceTimersByTime(1000);
    } finally {
      vi.useRealTimers();
    }
    expect(survey.data).toEqual({ c: "typed" });
    expect(survey.currentPageNo).toBe(1);
    expect(element.querySelectorAll("p").length).toBe(0);
  });

  test("Enter in a multi-line editor starts a new paragraph when the page cannot advance", () => {
    const survey = new SurveyModel({
      autoAdvanceEnabled: true,
      pages: [
        { elements: [
          { type: "richtext", name: "c" },
          { type: "text", name: "requiredNext", isRequired: true }
        ] },
        { elements: [{ type: "text", name: "next" }] }
      ]
    });
    const { element, model } = mount(survey.getQuestionByName("c") as QuestionRichTextModel);
    placeCaret(element, model, true);
    typeText(element, model, "typed");
    press(element, { key: "Enter" });
    expect(survey.currentPageNo).toBe(0);
    expect(survey.data).toEqual({ c: "typed" });
    expect(element.querySelectorAll("p").length).toBeGreaterThan(0);
  });

  test("Shift+Enter in a multi-line editor does not auto-advance", () => {
    const survey = new SurveyModel({
      autoAdvanceEnabled: true,
      pages: [
        { elements: [{ type: "richtext", name: "c" }] },
        { elements: [{ type: "text", name: "next" }] }
      ]
    });
    const { element, model } = mount(survey.getQuestionByName("c") as QuestionRichTextModel);
    placeCaret(element, model, true);
    typeText(element, model, "typed");
    press(element, { key: "Enter", shiftKey: true });
    expect(survey.currentPageNo).toBe(0);
    expect(element.querySelector("br")).not.toBeNull();
  });
});

describe("rich text editor follows the question", () => {
  function create(json: any = {}, surveyJson: any = {}): { question: QuestionRichTextModel, element: HTMLDivElement, model: RichTextEditorModel } {
    const survey = new SurveyModel({ ...surveyJson, elements: [{ type: "richtext", name: "c", ...json }] });
    const question = survey.getQuestionByName("c") as QuestionRichTextModel;
    const { element, model } = mount(question);
    element.tabIndex = 0;
    return { question, element, model };
  }
  function enter(element: HTMLElement, shift = false): void {
    element.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", shiftKey: shift, bubbles: true, cancelable: true }));
  }
  const counter = (question: QuestionRichTextModel): string => question.characterCounter.remainingCharacterCounter;

  test("a mark without a selection becomes the style of the next typed text", () => {
    const { element, model } = create({ defaultValue: "abc" });
    const doc = document as any;
    const previous = doc.execCommand;
    const calls: string[] = [];
    doc.execCommand = (command: string): boolean => { calls.push(command); return true; };
    const button = model.toolbar.actions.filter(action => action.id === "rich-text-bold")[0];
    try {
      placeCaretAtEnd(element, model);
      model.run("bold");
      expect(calls.filter(command => command === "bold").length).toBe(1);
      expect(model.toggleState("bold")).toBe("all");
      expect(button.ariaPressed).toBe(true);
      const added = vi.spyOn(document.getSelection(), "addRange");
      model.run("italic");
      expect(model.toggleState("bold")).toBe("all");
      expect(model.toggleState("italic")).toBe("all");
      // Selecting the same caret again would drop the typing style in the browser.
      expect(added).not.toHaveBeenCalled();
      added.mockRestore();
      model.run("bold");
      expect(model.toggleState("bold")).toBe("none");
      expect(element.innerHTML).toBe("abc");

      placeCaret(element, model, false);
      expect(model.toggleState("italic")).toBe("none");
    } finally {
      doc.execCommand = previous;
    }
  });

  test("a mark that the browser writes as a style stays a mark", () => {
    const { question, element, model } = create();
    element.innerHTML = "a <i style=\"font-weight: bold;\">b</i>c<b style=\"text-decoration-line: underline line-through;\">d</b>";
    placeCaretAtEnd(element, model);
    element.dispatchEvent(new Event("input"));
    expect(element.querySelector("[style]")).toBeNull();
    expect(document.getSelection().getRangeAt(0).startContainer.textContent).toBe("d");
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe("a <strong><em>b</em></strong>c<strong><u><s>d</s></u></strong>");
  });

  test("typing does not remove the other styles of HTML that the editor does not own", () => {
    const element = document.createElement("div");
    document.body.appendChild(element);
    element.innerHTML = "<span style=\"color: red;\">a</span><i style=\"color: red; font-weight: bold;\">b</i>";
    const handle = RichText.attachEditor(element, { mode: "inline" });
    element.dispatchEvent(new Event("input"));
    expect(element.innerHTML).toBe("<span style=\"color: red;\">a</span><i style=\"color: red;\"><strong>b</strong></i>");
    handle.detach();
  });

  test("a mark without a selection does not add empty tags when the browser has no editing commands", () => {
    const { element, model } = create({ defaultValue: "abc" });
    placeCaretAtEnd(element, model);
    model.run("bold");
    expect(element.innerHTML).toBe("abc");
    expect(model.toggleState("bold")).toBe("none");
  });

  test("Enter and Shift+Enter in block mode do not pass maxLength", () => {
    const { question, element, model } = create({ defaultValue: "abc", maxLength: 3 });
    placeCaretAtEnd(element, model);
    enter(element);
    expect(element.innerHTML).toBe("abc");
    enter(element, true);
    expect(element.innerHTML).toBe("abc");
    expect(counter(question)).toBe("3/3");
  });

  test("a new paragraph counts as one character before and after typing in it", () => {
    const { question, element, model } = create({ defaultValue: "abc", maxLength: 5 });
    placeCaretAtEnd(element, model);
    enter(element);
    expect(counter(question)).toBe("4/5");
    element.innerHTML = "<p>abc</p><p>d</p>";
    element.dispatchEvent(new Event("input"));
    expect(counter(question)).toBe("5/5");
  });

  test("Enter leaves an empty list item at maxLength", () => {
    const { element, model } = create({ maxLength: 2 });
    element.innerHTML = "<ul><li>a</li><li><br></li></ul>";
    const caret = document.createRange();
    caret.setStart(element.querySelectorAll("li")[1], 0);
    document.getSelection().removeAllRanges();
    document.getSelection().addRange(caret);
    model.syncSelection();
    enter(element);
    expect(element.querySelectorAll("li").length).toBe(1);
    expect(element.querySelectorAll("p").length).toBe(1);
  });

  test("the counter ignores tags when the value or maxLength changes in code", () => {
    const { question } = create({ maxLength: 20 });
    question.value = "<strong>abc</strong>";
    expect(counter(question)).toBe("3/20");
    question.maxLength = 30;
    expect(counter(question)).toBe("3/30");
    question.value = "a &amp; b";
    expect(counter(question)).toBe("5/30");
    question.clearValue();
    expect(counter(question)).toBe("0/30");
  });

  test("validateVisitedEmptyFields reports a required question that was left empty", () => {
    const surveyJson = { checkErrorsMode: "onValueChanged", validateVisitedEmptyFields: true };
    const visited = create({ isRequired: true }, surveyJson);
    visited.element.dispatchEvent(new FocusEvent("focus"));
    expect(visited.question.errors.length).toBe(0);
    visited.element.dispatchEvent(new FocusEvent("blur"));
    expect(visited.question.errors.length).toBe(1);

    const filled = create({ isRequired: true }, surveyJson);
    filled.element.dispatchEvent(new FocusEvent("focus"));
    filled.element.innerHTML = "typed";
    filled.element.dispatchEvent(new Event("input"));
    filled.element.dispatchEvent(new FocusEvent("blur"));
    expect(filled.question.value).toBe("typed");
    expect(filled.question.errors.length).toBe(0);
  });

  test("closing the link dialog leaves the focus where it went", () => {
    const { question, element, model } = create({ defaultValue: "read this" });
    const other = document.createElement("input");
    document.body.appendChild(other);
    const open = (): any => {
      element.focus();
      selectText(element, model, "this", "this");
      model.run("createLink");
      return linkPopup(model);
    };
    const popup = open();
    other.focus();
    popup.hide();
    expect(document.activeElement).toBe(other);
    expect(element.innerHTML).toBe("read this");

    open();
    popup.contentComponentData.survey.getQuestionByName("url").value = "https://surveyjs.io";
    other.focus();
    popup.hide();
    expect(document.activeElement).toBe(other);
    expect(element.querySelector("a").textContent).toBe("this");
    expect(question.value).toContain("https://surveyjs.io");

    // The browser hides the popup while the focus is on its way: nothing has it yet.
    open();
    const input = document.createElement("input");
    document.body.appendChild(input);
    element.blur();
    input.focus();
    input.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: other }));
    input.blur();
    popup.hide();
    expect(document.activeElement).not.toBe(element);
  });

  test("closing the link dialog without a link returns the focus to the editor", () => {
    const { element, model } = create({ defaultValue: "read this" });
    element.focus();
    selectText(element, model, "this", "this");
    model.run("createLink");
    const dialog = document.createElement("div");
    dialog.className = "sd-rich-text__link-popup";
    const input = document.createElement("input");
    dialog.appendChild(input);
    document.body.appendChild(dialog);
    input.focus();
    linkPopup(model).hide();
    expect(document.activeElement).toBe(element);
    expect(element.innerHTML).toBe("read this");
  });

  test("keyboard hints promise Enter only when Enter advances", () => {
    const hints = (acceptCarriageReturn: boolean, autoAdvanceEnabled = true): Array<{ text: string, keys: string }> => {
      const { question } = create({ acceptCarriageReturn: acceptCarriageReturn }, { autoAdvanceEnabled: autoAdvanceEnabled, showKeyboardHints: true });
      return (question as any).getKeyboardHintsCore().map((hint: any) => ({ text: hint.text, keys: hint.keyLabels.join("+") }));
    };
    expect(hints(true, false)).toEqual([
      { text: "for bold", keys: "Ctrl+B" },
      { text: "for italics", keys: "Ctrl+I" },
      { text: "for underline", keys: "Ctrl+U" },
      { text: "for a new line", keys: "Enter" }
    ]);
    expect(hints(true).map(hint => hint.keys)).toEqual(["Ctrl+B", "Ctrl+I", "Ctrl+U", "Shift+Enter", "Enter"]);
    expect(hints(false).map(hint => hint.keys)).toEqual(["Ctrl+B", "Ctrl+I", "Ctrl+U", "Enter"]);
  });
});

function loadMarked(element: HTMLElement, model: { syncSelection(): void }, marked: string): void {
  let html = "";
  let inTag = false;
  for (let i = 0; i < marked.length; i++) {
    const ch = marked[i];
    if (ch === "<") inTag = true;
    if (!inTag && (ch === "|" || ch === "[")) html += "\uE000";
    else if (!inTag && ch === "]") html += "\uE001";
    else html += ch;
    if (ch === ">") inTag = false;
  }
  element.innerHTML = html;
  const marks: Array<{ node: Text, offset: number, kind: "start" | "end" }> = [];
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode() as Text;
  while(node) {
    const text = node.textContent || "";
    for (let i = 0; i < text.length; i++) {
      if (text[i] === "\uE000") marks.push({ node: node, offset: i, kind: "start" });
      if (text[i] === "\uE001") marks.push({ node: node, offset: i, kind: "end" });
    }
    node = walker.nextNode() as Text;
  }
  let start: { node: Node, offset: number } = { node: element, offset: 0 };
  let end: { node: Node, offset: number } = { node: element, offset: 0 };
  let hasEnd = false;
  for (let i = marks.length - 1; i >= 0; i--) {
    const mark = marks[i];
    mark.node.deleteData(mark.offset, 1);
    let point: { node: Node, offset: number };
    if (!mark.node.textContent && mark.node.parentNode) {
      const parent = mark.node.parentNode;
      let index = 0;
      for (let j = 0; j < parent.childNodes.length; j++) if (parent.childNodes[j] === mark.node) index = j;
      parent.removeChild(mark.node);
      point = { node: parent, offset: index };
    } else point = { node: mark.node, offset: mark.offset };
    if (mark.kind === "start") {
      if (hasEnd && end.node === mark.node && end.offset > mark.offset) end.offset -= 1;
      start = point;
    } else {
      hasEnd = true;
      end = point;
    }
  }
  if (!hasEnd) end = start;
  const range = document.createRange();
  range.setStart(start.node, start.offset);
  range.setEnd(end.node, end.offset);
  const selection = document.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
  model.syncSelection();
}

function placeCaretAtEnd(element: HTMLElement, model: { syncSelection(): void }): void {
  const caret = document.createRange();
  caret.selectNodeContents(element);
  caret.collapse(false);
  document.getSelection().removeAllRanges();
  document.getSelection().addRange(caret);
  model.syncSelection();
}

function htmlBeforeCaret(element: HTMLElement): string {
  const range = document.getSelection().getRangeAt(0);
  const probe = range.cloneRange();
  probe.selectNodeContents(element);
  probe.setEnd(range.startContainer, range.startOffset);
  const holder = document.createElement("div");
  holder.appendChild(probe.cloneContents());
  return holder.innerHTML.toLowerCase().replace(/ data-rt-pad=""/g, "");
}

function nodeAfterCaret(element: HTMLElement): HTMLElement {
  const range = document.getSelection().getRangeAt(0);
  const container = range.startContainer;
  if (container === element) return element.childNodes[range.startOffset] as HTMLElement;
  return container.nextSibling as HTMLElement;
}

function realBreaks(element: HTMLElement): number {
  const breaks = element.querySelectorAll("br");
  let count = 0;
  for (let i = 0; i < breaks.length; i++) if (!breaks[i].hasAttribute("data-rt-pad")) count += 1;
  return count;
}

function htmlWithCaret(element: HTMLElement): string {
  const range = document.getSelection().getRangeAt(0).cloneRange();
  range.collapse(true);
  const marker = document.createTextNode("|");
  range.insertNode(marker);
  const html = element.innerHTML;
  if (marker.parentNode) marker.parentNode.removeChild(marker);
  return html;
}

const COVERED_INLINE = ["strong", "b", "em", "i", "u", "s", "strike", "del", "a"];

function expandToCoveredInline(root: HTMLElement, range: Range): Range {
  let node: Node | null = range.startContainer;
  if (node.nodeType === 3) node = node.parentNode;
  else if (range.startContainer === range.endContainer && range.endOffset === range.startOffset + 1) {
    const selected = range.startContainer.childNodes[range.startOffset];
    if (selected) node = selected;
  }
  let outermost: HTMLElement | undefined;
  while(node && node !== root && node.nodeType === 1) {
    const element = node as HTMLElement;
    if (COVERED_INLINE.indexOf(element.tagName.toLowerCase()) < 0) break;
    if (!rangeCoversElement(range, element)) break;
    outermost = element;
    node = element.parentNode;
  }
  if (!outermost) return range;
  const next = document.createRange();
  next.selectNode(outermost);
  return next;
}

function rangeCoversElement(range: Range, element: HTMLElement): boolean {
  const inner = document.createRange();
  inner.selectNodeContents(element);
  return range.compareBoundaryPoints(Range.START_TO_START, inner) <= 0
    && range.compareBoundaryPoints(Range.END_TO_END, inner) >= 0;
}

function normalizeMarked(html: string): string {
  return html.toLowerCase().replace(/<([a-z0-9]+)>(\|)?<br\s*\/?><\/\1>/g, "<$1>$2</$1>");
}
