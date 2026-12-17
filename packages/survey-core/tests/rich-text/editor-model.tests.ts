import { afterEach, describe, expect, test, vi } from "vitest";
import { Serializer } from "../../src/jsonobject";
import { SurveyModel } from "../../src/survey";
import { RichTextEditorModel } from "../../src/rich-text/editor-model";
import { RichText } from "../../src/rich-text/api";
import { QuestionRichTextModel } from "../../src/question_richtext";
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
    expect(Serializer.findProperty("comment", "allowRichText")).toBeFalsy();
    expect(Serializer.findProperty("comment", "toolbarVisibility")).toBeFalsy();
    const question = new QuestionRichTextModel("c");
    expect(question.getType()).toBe("richtext");
    expect(question.getComponentName()).toBe("sv-rich-text");
    expect(question.toolbarVisibility).toBe("always");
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

  test("unsupported html stays in source mode until edit anyway, and a plain blur does not rewrite it", () => {
    const survey = new SurveyModel({ elements: [{ type: "richtext", name: "c" }] });
    const question = survey.getQuestionByName("c") as QuestionRichTextModel;
    question.value = "<p style=\"color:red\">Red</p><table><tr><td>cell</td></tr></table>";
    const model = new RichTextEditorModel(question);
    expect(model.sourceMode).toBe(true);
    model.editAnyway();
    expect(model.sourceMode).toBe(false);
    const element = document.createElement("div");
    document.body.appendChild(element);
    model.attach(element);
    element.dispatchEvent(new FocusEvent("focus"));
    element.dispatchEvent(new FocusEvent("blur"));
    expect(question.value).toBe("<p style=\"color:red\">Red</p><table><tr><td>cell</td></tr></table>");
    expect(model.sourceMode).toBe(true);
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
    const url = linkSurvey.getQuestionByName("url");
    const text = linkSurvey.getQuestionByName("text");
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
