import type { IActionAppearance } from "../actions/action";
import type { ActionContainer } from "../actions/container";
import { getActionDropdownButtonTarget } from "../actions/dropdown-action";
import { DomDocumentHelper, DomWindowHelper } from "../global_variables_utils";
import { PopupModel } from "../popup";
import { SurveyModel } from "../survey";
import { richTextCss, richTextLinkSurveyCss } from "./defaultCss";
import { QuestionRichTextModel } from "../question_richtext";
import type { RichTextToolbarVisibility } from "../question_richtext";
import DefaultLightPanelless from "../themes/default-light-panelless";
import { getLocaleString } from "../surveyStrings";
import { escapeHref, escapeText } from "./runs";
import { hrefScheme, sanitizeHtml, schemeAllowed } from "./sanitizer";
import { applyRichTextToolbarChrome, createRichTextLinkPreview, createRichTextToolbar, RichTextCommand } from "./toolbar";
import { visibleText } from "./visible-text";

export type ToggleState = "all" | "none" | "mixed";

export interface IRichTextCommandAdapter {
  exec(command: string, value?: string): void;
}

export interface IRichTextEditorOptions {
  mode?: "inline" | "block";
  contentAgnostic?: boolean;
  onInput?: () => void;
  commands?: IRichTextCommandAdapter;
}

const MARKS: { [command: string]: string[] } = {
  bold: ["strong", "b"],
  italic: ["em", "i"],
  underline: ["u"],
  strikeThrough: ["s", "strike", "del"]
};

// Bold, italic, underline and strikethrough are independent. A link is kept the same way.
const INLINE_MARKS = ["strong", "b", "em", "i", "u", "s", "strike", "del", "a"];
// Long enough for the pointer to cross the gap between the link and the bar under it.
const LINK_PREVIEW_HIDE_MS = 200;
const LINK_POPUP_CLASS = "sd-rich-text__link-popup";

export class RichTextEditorModel {
  public toolbar: ActionContainer;
  public linkPreview: ActionContainer;
  public readonly mode: "inline" | "block";
  private readonly question?: QuestionRichTextModel;
  private readonly contentAgnostic: boolean;
  private readonly onInputCallback?: () => void;
  private readonly commands?: IRichTextCommandAdapter;
  private element: HTMLElement | undefined;
  private saved: Range | undefined;
  private dirty = false;
  private focused = false;
  private writing = false;
  private lastCommitted: string | undefined;
  private deferred: string | undefined;
  private timer: any;
  private normalizing = false;
  private selectionOpen = false;
  private toolbarHeld = false;
  private linkDialogOpen = false;
  // Where the focus went when it left the link dialog: null is nowhere, undefined is that it did not leave.
  private dialogFocusTarget: HTMLElement | null | undefined;
  private dialogFocusRoot: (Document | ShadowRoot) | undefined;
  // The marks switched at a caret with no selection. The browser applies them to the next typed text.
  private typingStyle: { node: Node, offset: number, marks: { [tag: string]: boolean } } | undefined;
  private linkPopup: PopupModel | undefined;
  private linkSurvey: SurveyModel | undefined;
  private linkGeneration = 0;
  private linkFilledGeneration = -1;
  private linkPopupOwner: any;
  private linkPopupTarget: HTMLElement | undefined;
  private hoveredLink: HTMLAnchorElement | undefined;
  private previewHeld = false;
  private previewHideTimer: any;
  private toolbarOpenState = false;
  private box: HTMLElement | undefined;
  public toolbarPopup: PopupModel;
  public linkPreviewPopup: PopupModel;
  private selectionRoots: EventTarget[] = [];
  public onState?: () => void;
  private onSelectionChange = (): void => this.rememberSelection();
  private onProperty = (sender: any, options: { name: string }): void => {
    if (options.name === "value")this.onExternalValue();
    if (options.name === "toolbarVisibility")this.onToolbarVisibility();
  };
  private onBoxFocusOut = (event: FocusEvent): void => {
    const next = event.relatedTarget as Node | null;
    if (this.box && next && this.box.contains(next)) return;
    if (this.linkDialogOpen || !this.toolbarHeld) return;
    this.finishBlur();
  };
  private previousDesignMode: (() => void) | undefined;
  private designModeHandler: (() => void) | undefined;

  public constructor(question?: QuestionRichTextModel, options?: IRichTextEditorOptions) {
    this.question = question;
    this.contentAgnostic = !question || !!options?.contentAgnostic;
    this.mode = options?.mode || (question && question.acceptCarriageReturn === false ? "inline" : "block");
    this.onInputCallback = options?.onInput;
    this.commands = options?.commands;
    this.toolbar = createRichTextToolbar(this, this.mode, this.getLocale(), question?.getElementIdOwner());
    this.ensureLinkPreview();
    const linkButton = this.linkAction();
    if (linkButton) linkButton.onMouseDown = (event: any) => this.aimLinkPopup(event);
    this.applyToolbarChrome();
    this.setupToolbarPopup();
    this.setupLinkPreviewPopup();
    this.setupLinkPopup();
    this.watchDesignMode();
  }

  public get isAttached(): boolean {
    return !!this.element;
  }

  public get isEditing(): boolean {
    if (this.contentAgnostic) return true;
    return !!this.question && !this.question.isInputReadOnly;
  }

  public get displayHtml(): string {
    const value = this.question ? this.question.value : "";
    if (!value) return "";
    return sanitizeHtml(String(value), { inline: this.inline });
  }

  public get toolbarLabel(): string {
    return this.getString("richTextToolbar");
  }

  private getLocale(): string {
    return this.question ? this.question.getLocale() : "";
  }

  private getString(key: string): string {
    return getLocaleString(key, this.getLocale());
  }

  public get toolbarVisibility(): RichTextToolbarVisibility {
    const mode = this.question ? this.question.toolbarVisibility : undefined;
    if (mode === "always" || mode === "onFocus" || mode === "onTextSelection" || mode === "never") return mode;
    // A question with no value uses the richtext default. The string editor has no question:
    // its toolbar appears when text is selected.
    return this.question ? "always" : "onTextSelection";
  }

  public get hasToolbar(): boolean {
    return this.toolbarVisibility !== "never";
  }

  // True while the on-text-selection toolbar should stay open: a non-collapsed selection
  // in the editor, focus in the toolbar, or the link popup.
  public get toolbarOpen(): boolean {
    return this.toolbarOpenState;
  }

  public get linkPreviewOpen(): boolean {
    return this.linkPreviewPopup.isVisible;
  }

  public get placeholder(): string {
    return this.question && this.question.renderedPlaceholder ? this.question.renderedPlaceholder : "";
  }

  public get areaStyle(): { minHeight: string, height?: string, overflow?: string } {
    const rows = this.question && this.question.rows ? this.question.rows : 4;
    const minHeight = "calc(" + rows + " * 1lh)";
    const style: { minHeight: string, height?: string, overflow?: string } = { minHeight: minHeight };
    const grow = !!this.question && this.question.renderedAutoGrow;
    if (!grow) {
      style.height = minHeight;
      style.overflow = "auto";
    }
    return style;
  }

  public attach(element: HTMLElement): void {
    this.detach();
    this.element = element;
    element.addEventListener("keydown", this.onKeyDown);
    element.addEventListener("beforeinput", this.onBeforeInput as any);
    element.addEventListener("input", this.onInput);
    element.addEventListener("paste", this.onPaste as any);
    element.addEventListener("focus", this.onFocus);
    element.addEventListener("blur", this.onBlur);
    element.addEventListener("mouseover", this.onAreaMouseOver);
    element.addEventListener("mouseout", this.onAreaMouseOut);
    element.addEventListener("scroll", this.onAreaScroll);
    this.bindSelection();
    this.bindBox();
    if (this.question && !this.contentAgnostic) {
      const value = this.question.value;
      this.lastCommitted = value === undefined || value === null ? undefined : String(value);
      element.innerHTML = this.displayHtml;
      if (this.inline) anchorTrailingBreak(element);
      this.question.onPropertyChanged.add(this.onProperty);
      this.syncEmpty();
      this.updateCounter();
    }
    // Strict Mode unmounts this editor and mounts it again. dispose() drops the link
    // popup and the hover bar; attaching has to build them again.
    this.watchDesignMode();
    this.ensureLinkPreview();
    if (!this.toolbarPopup || this.toolbarPopup.isDisposed)this.setupToolbarPopup();
    if (this.linkPreviewPopup.isDisposed) {
      this.setupLinkPreviewPopup();
      // The renderer still holds the disposed popups.
      this.notify();
    }
    if (!this.linkPopup || this.linkPopup.isDisposed)this.setupLinkPopup();
    this.refreshLink();
  }

  public detach(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = undefined;
    this.commitOnDetach();
    if (this.element) {
      this.element.removeEventListener("keydown", this.onKeyDown);
      this.element.removeEventListener("beforeinput", this.onBeforeInput as any);
      this.element.removeEventListener("input", this.onInput);
      this.element.removeEventListener("paste", this.onPaste as any);
      this.element.removeEventListener("focus", this.onFocus);
      this.element.removeEventListener("blur", this.onBlur);
      this.element.removeEventListener("mouseover", this.onAreaMouseOver);
      this.element.removeEventListener("mouseout", this.onAreaMouseOut);
      this.element.removeEventListener("scroll", this.onAreaScroll);
    }
    this.closeLinkPreview();
    this.linkPopupTarget = undefined;
    this.unwatchDialogFocus();
    this.unbindSelection();
    this.unbindBox();
    if (this.toolbarPopup && !this.toolbarPopup.isDisposed)this.toolbarPopup.hide();
    if (this.question)this.question.onPropertyChanged.remove(this.onProperty);
    this.element = undefined;
    this.saved = undefined;
    this.typingStyle = undefined;
    this.focused = false;
    this.dirty = false;
    this.deferred = undefined;
  }

  // The page can change with no blur: a timer, nextPage() in code, an expression that hides the question.
  // An external value wins over the unsaved text, as it does on blur, and a value cleared by hiding stays cleared.
  private commitOnDetach(): void {
    const question = this.question as any;
    if (!this.dirty || this.deferred !== undefined || !question || question.isDisposed) return;
    if (question.isClearValueOnHidden && !question.isVisibleInSurvey) return;
    // The new value can render the question again, and that can detach this editor again.
    this.dirty = false;
    this.commit();
  }

  public dispose(): void {
    this.detach();
    this.unwatchDesignMode();
    if (this.linkPopup && !this.linkPopup.isDisposed) {
      this.linkPopup.onVisibilityChanged.remove(this.onLinkPopupVisibility);
      this.linkPopup.dispose();
    }
    this.linkPopup = undefined;
    if (this.toolbarPopup && !this.toolbarPopup.isDisposed)this.toolbarPopup.dispose();
    if (!this.linkPreviewPopup.isDisposed)this.linkPreviewPopup.dispose();
    if (this.linkSurvey && !this.linkSurvey.isDisposed)this.linkSurvey.dispose();
    this.linkSurvey = undefined;
    this.linkPopupOwner = undefined;
    if (this.linkPreview)this.linkPreview.dispose();
  }

  public run(command: RichTextCommand): void {
    if (!this.element) return;
    const action = this.toolbar.actions.filter(item => item.id && item.id.indexOf(commandId(command)) >= 0)[0];
    if (action && action.visible === false) return;
    if (command === "createLink") {
      this.openLinkDialog(false);
      return;
    }
    this.restoreSelection();
    if (this.commands) {
      this.commands.exec(command);
    } else if (this.saved && this.saved.collapsed && !!MARKS[command]) {
      this.switchTypingStyle(command);
      return;
    } else {
      this.apply(command);
    }
    this.afterEdit();
  }

  public toggleState(command: "bold" | "italic" | "underline" | "strikeThrough" | "insertUnorderedList" | "insertOrderedList"): ToggleState {
    if (!this.element || !this.saved) return "none";
    if (command === "insertUnorderedList" || command === "insertOrderedList") {
      const tag = command === "insertUnorderedList" ? "ul" : "ol";
      return listToggleState(this.element, this.saved, tag);
    }
    return this.markState(this.saved, MARKS[command]);
  }

  public syncSelection(): void {
    this.rememberSelection();
  }

  // The preview bar contains the link popup when its edit button opens it. The popup's inputs need the mouse press.
  public keepSelection = (event: any): void => {
    if (event && event.preventDefault && !this.isNodeInside(event.target, LINK_POPUP_CLASS)) event.preventDefault();
  };

  private get inline(): boolean {
    return this.mode === "inline";
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    // The key belongs to an input method: Enter accepts its text and does not split the line.
    if (event.isComposing || event.keyCode === 229) return;
    const meta = event.ctrlKey || event.metaKey;
    const key = (event.key || "").toLowerCase();
    if (meta && key === "b") {
      event.preventDefault();
      this.run("bold");
      return;
    }
    if (meta && key === "i") {
      event.preventDefault();
      this.run("italic");
      return;
    }
    if (meta && key === "u") {
      event.preventDefault();
      this.run("underline");
      return;
    }
    if (key === "tab") return;
    if ((key === "backspace" || key === "delete") && !meta && !event.altKey && this.mode !== "inline" && this.element) {
      this.rememberSelection();
      if (this.saved && editListKey(this.element, this.saved, key)) {
        event.preventDefault();
        this.afterEdit();
        return;
      }
    }
    if (key !== "enter" || !this.element) return;
    // Enter finishes a link the same way a space does, before the line splits.
    linkifyAroundCaret(this.element, true);
    // Comment uses Enter to confirm the answer. A new line is kept only when the survey stays.
    if (this.tryAdvanceOnEnter(event)) return;
    if (this.mode === "inline") {
      event.preventDefault();
      this.rememberSelection();
      if (!this.saved || !this.hasRoomForBreak()) return;
      editEnter(this.element, this.saved, true, true);
      this.afterEdit();
      return;
    }
    event.preventDefault();
    // The caret is already in the editor. Restoring an older range would split somewhere else.
    this.rememberSelection();
    if (!this.saved || !this.leavesList(event) && !this.hasRoomForBreak()) return;
    // Shift+Enter inserts a <br>. Pad it, or Chromium leaves the caret on the same line
    // until a second break gives the first one something to paint.
    editEnter(this.element, this.saved, !!event.shiftKey, !!event.shiftKey);
    this.afterEdit();
  };

  private tryAdvanceOnEnter(event: KeyboardEvent): boolean {
    const question = this.question as any;
    if (!question || typeof question.isAutoAdvanceEnter !== "function" || !question.isAutoAdvanceEnter(event)) return false;
    if (this.dirty)this.commit();
    if (question.isEmpty() || typeof question.requestAutoAdvance !== "function" || !question.requestAutoAdvance()) return false;
    event.preventDefault();
    return true;
  }

  // Enter in an empty list item replaces the item with a paragraph. The text does not grow.
  private leavesList(event: KeyboardEvent): boolean {
    const item = !event.shiftKey && this.element && this.saved ? closest(this.saved.startContainer, this.element, ["li"]) : undefined;
    return !!item && !(item.textContent || "").trim();
  }

  private onBeforeInput = (event: any): void => {
    const max = this.limit();
    if (!max || !this.element) return;
    const type = event.inputType || "";
    if (type.indexOf("insert") !== 0) return;
    const current = this.currentVisible();
    const selected = this.saved ? Math.min(rangeVisibleLength(this.saved), current.length) : 0;
    const room = max - (current.length - selected);
    const data = event.data || "";
    if (room <= 0 || data && data.length > room) {
      if (event.preventDefault) event.preventDefault();
    }
  };

  private onPaste = (event: any): void => {
    if (!this.element) return;
    const data = event.clipboardData;
    if (!data || !data.getData) return;
    if (event.preventDefault) event.preventDefault();
    this.restoreSelection();
    // A paste can arrive before the caret selection is reported, which is common in a shadow root.
    if (!this.saved || !this.element.contains(this.saved.commonAncestorContainer))this.placeCaretAtEnd();
    const html = data.getData("text/html");
    const text = data.getData("text/plain") || "";
    // A link pasted over a selection becomes that selection's address. The words stay.
    const pastedLink = soleEditorLink(text);
    if (pastedLink && this.saved && !this.saved.collapsed) {
      this.applyLink(pastedLink);
      return;
    }
    const doc = this.element.ownerDocument;
    if (!html && !hasEditorLink(text)) {
      this.insertPlain(this.clip(escapePlain(text)));
    } else {
      const source = html ? sanitizeHtml(html, { inline: this.inline, paste: true }) : escapePlain(text);
      const linked = doc ? linkifyFragment(this.clip(source), doc) : this.clip(source);
      this.insertHtml(linked);
    }
    this.afterEdit();
  };

  private onInput = (): void => {
    if (this.normalizing) return;
    if (this.element) {
      this.normalizing = true;
      stripEdgeMarkers(this.element);
      stylesToMarks(this.element);
      linkifyAroundCaret(this.element, false);
      this.normalizing = false;
    }
    this.afterEdit();
  };

  private onFocus = (event?: FocusEvent): void => {
    // The focus that comes back from the toolbar continues the same visit.
    if (!this.focused && this.question)this.question.onFocus(event);
    this.focused = true;
    this.toolbarHeld = false;
    this.refreshLink();
    this.syncEmpty();
    this.rememberSelection();
    this.refreshToolbarOpen();
  };

  private onBlur = (event: FocusEvent): void => {
    const next = event.relatedTarget as Node | null;
    if (next && this.element && dialogRoot(this.element).contains(next)) {
      this.toolbarHeld = true;
      this.refreshToolbarOpen();
      return;
    }
    this.finishBlur(event);
  };

  private finishBlur(event?: FocusEvent): void {
    const wasFocused = this.focused;
    this.focused = false;
    this.toolbarHeld = false;
    this.selectionOpen = false;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = undefined;
    }
    // Selecting the saved caret focuses the editor, and Chrome then keeps the blur from sticking.
    // A later value stays deferred while the field still shows the old text.
    if (this.dirty && this.element && this.saved && this.saved.collapsed && this.element.contains(this.saved.startContainer)) {
      linkifyAroundCaret(this.element, true, this.saved);
    }
    // An external value arrived while the field was focused. It wins over the unsaved text.
    if (this.deferred !== undefined) {
      const next = this.deferred;
      this.deferred = undefined;
      this.dirty = false;
      this.renderValue(next);
    } else if (this.dirty) {
      this.commit();
      this.dirty = false;
    }
    if (wasFocused && this.question)this.question.onBlur(event);
    this.refreshToolbarOpen();
  }

  private scheduleCommit(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = undefined;
      if (this.dirty)this.commit();
    }, 200);
  }

  private commit(): void {
    if (!this.element || !this.question || this.contentAgnostic) return;
    stripEdgeMarkers(this.element);
    const html = sanitizeHtml(this.element.innerHTML, { inline: this.inline });
    // The text on the screen is newer than the external value that waits for the blur.
    this.deferred = undefined;
    const current = this.question.value === undefined || this.question.value === null ? "" : String(this.question.value);
    if (html === current || html === this.lastCommitted && current === html) return;
    if (html === current) return;
    this.lastCommitted = html;
    this.writing = true;
    this.question.value = html;
    this.writing = false;
    this.updateCounter();
  }

  private onExternalValue(): void {
    if (this.writing || !this.question) return;
    const next = this.currentValue();
    if (next === this.lastCommitted) {
      this.deferred = undefined;
      return;
    }
    if (this.focused) {
      this.deferred = next;
      return;
    }
    this.renderValue(next);
    this.notify();
  }

  private renderValue(value: string): void {
    if (!this.element) return;
    this.lastCommitted = value;
    this.element.innerHTML = value ? sanitizeHtml(value, { inline: this.inline }) : "";
    if (this.inline) anchorTrailingBreak(this.element);
    this.dirty = false;
    this.syncEmpty();
    this.updateCounter();
  }

  // selectionchange for an editor inside a shadow root is fired on the document, while the
  // range itself is only on that root's selection. window.getSelection() is the light-DOM one.
  private bindSelection(): void {
    this.unbindSelection();
    const targets: EventTarget[] = [];
    const doc = DomDocumentHelper.getDocument();
    if (doc) targets.push(doc);
    const root = this.element ? selectionRootOf(this.element) : undefined;
    if (root && targets.indexOf(root) < 0) targets.push(root);
    this.selectionRoots = targets;
    for (let i = 0; i < targets.length; i++) {
      targets[i].addEventListener("selectionchange", this.onSelectionChange as any);
    }
  }

  private unbindSelection(): void {
    const targets = this.selectionRoots;
    for (let i = 0; i < targets.length; i++) {
      targets[i].removeEventListener("selectionchange", this.onSelectionChange as any);
    }
    this.selectionRoots = [];
  }

  private rememberSelection(): void {
    if (this.linkDialogOpen) return;
    if (!this.element || !DomWindowHelper.isAvailable()) return;
    const selection = selectionFor(this.element);
    if (!selection || selection.rangeCount === 0) {
      this.selectionOpen = false;
      this.refreshToolbarOpen();
      return;
    }
    const range = selection.getRangeAt(0);
    if (!this.element.contains(range.commonAncestorContainer)) {
      this.selectionOpen = false;
      this.refreshToolbarOpen();
      return;
    }
    this.saved = range.cloneRange();
    if (this.typingStyle && !this.isTypingCaret(range))this.typingStyle = undefined;
    this.updatePressed();
    this.selectionOpen = !range.collapsed;
    this.refreshToolbarOpen();
  }

  private restoreSelection(): void {
    if (!this.element) return;
    // Focusing a blurred editor lets the browser put the caret at the start.
    // Keep the range from before that focus, then put it back.
    const range = this.saved && this.element.contains(this.saved.commonAncestorContainer)
      ? this.saved.cloneRange()
      : undefined;
    const keepTypingStyle = this.focused && !!range && !!this.typingStyle && this.isTypingCaret(range);
    this.element.focus();
    if (!range) {
      this.placeCaretAtEnd();
      return;
    }
    this.saved = range;
    // Selecting the same caret again drops the browser's typing style.
    if (keepTypingStyle) return;
    selectRange(range);
  }

  private isTypingCaret(range: Range): boolean {
    const style = this.typingStyle;
    return !!style && range.collapsed && range.startContainer === style.node && range.startOffset === style.offset;
  }

  // With no selection a mark is the style of the text typed next. The browser keeps that style itself:
  // an empty tag would leave the caret outside it, and a caret can not be put after the end of a mark.
  private switchTypingStyle(command: RichTextCommand): void {
    const range = this.saved;
    if (!range) return;
    const tags = MARKS[command];
    const on = this.markState(range, tags) === "all";
    const doc = range.startContainer.ownerDocument as any;
    if (!doc || typeof doc.execCommand !== "function") return;
    doc.execCommand("styleWithCSS", false, "false");
    if (!doc.execCommand(command)) return;
    const marks = this.isTypingCaret(range) ? this.typingStyle.marks : {};
    marks[tags[0]] = !on;
    this.typingStyle = { node: range.startContainer, offset: range.startOffset, marks: marks };
    this.updatePressed();
  }

  private placeCaretAtEnd(): void {
    if (!this.element) return;
    const doc = this.element.ownerDocument;
    if (!doc) return;
    const range = doc.createRange();
    range.selectNodeContents(this.element);
    range.collapse(false);
    this.saved = range;
    selectRange(range);
  }

  private updatePressed(): void {
    const commands: Array<"bold" | "italic" | "underline" | "strikeThrough" | "insertUnorderedList" | "insertOrderedList"> = [
      "bold", "italic", "underline", "strikeThrough", "insertUnorderedList", "insertOrderedList"
    ];
    for (let i = 0; i < this.toolbar.actions.length; i++) {
      const action = this.toolbar.actions[i];
      if (action.id === commandId("createLink")) {
        const pressed = !!this.element && !!this.saved && this.markState(this.saved, ["a"]) === "all";
        action.ariaPressed = pressed;
        action.active = pressed;
        continue;
      }
      const command = commands.filter(item => action.id === commandId(item))[0];
      if (!command) continue;
      const pressed = this.toggleState(command) === "all";
      action.ariaPressed = pressed;
      action.active = pressed;
    }
  }

  private apply(command: RichTextCommand): void {
    if (!this.element || !this.saved) return;
    const range = this.saved;
    const start = textOffset(this.element, range.startContainer, range.startOffset);
    const end = textOffset(this.element, range.endContainer, range.endOffset);
    if (command === "bold" || command === "italic" || command === "underline" || command === "strikeThrough") {
      const tags = MARKS[command];
      if (this.markState(range, tags) === "all") clearMarks(this.element, range, tags);
      else insertMark(this.element, range, tags[0]);
      this.keepTextSelection(start, end);
    } else if (command === "insertUnorderedList" || command === "insertOrderedList") {
      if (this.mode === "inline") return;
      const tag = command === "insertUnorderedList" ? "ul" : "ol";
      applyListCommand(this.element, range, tag);
    } else if (command === "removeFormat") {
      const items = listItemsOverlapping(this.element, range);
      if (items.length) convertItemsToParagraphs(items);
      else clearMarks(this.element, range, ["strong", "b", "em", "i", "u", "s", "strike", "del", "a"]);
      this.keepTextSelection(start, end);
    }
    this.rememberSelection();
  }

  private markState(range: Range, tags: string[]): ToggleState {
    if (!this.element) return "none";
    if (range.collapsed) {
      const typed = this.isTypingCaret(range) ? this.typingStyle.marks[tags[0]] : undefined;
      const on = typed !== undefined ? typed : !!closest(range.startContainer, this.element, tags);
      return on ? "all" : "none";
    }
    const nodes = textNodes(this.element, range);
    if (nodes.length === 0) return "none";
    let all = true;
    let none = true;
    for (let i = 0; i < nodes.length; i++) {
      if (closest(nodes[i], this.element, tags)) none = false;
      else all = false;
    }
    if (all) return "all";
    if (none) return "none";
    return "mixed";
  }

  // Replacing the range collapses the caret. A non-collapsed selection goes back on the same characters.
  private keepTextSelection(start: number, end: number): void {
    if (!this.element || end <= start) return;
    selectOffsets(this.element, start, end);
  }

  private afterEdit(): void {
    this.dirty = true;
    this.syncEmpty();
    this.updateCounter();
    this.rememberSelection();
    if (this.onInputCallback)this.onInputCallback();
    if (this.question && this.question.isInputTextUpdate)this.scheduleCommit();
  }

  private refreshLink(): void {
    const action = this.linkAction();
    if (action) action.visible = true;
  }

  // The link button is an action-bar dropdown. Its popup is the URL survey: the address,
  // the link title, and Remove link. Closing the popup writes the link; an invalid address stays open.
  private setupLinkPopup(): void {
    const action = this.linkAction();
    if (!action) return;
    const survey = new SurveyModel({
      showQuestionNumbers: "off",
      questionErrorLocation: "bottom",
      showTitle: false,
      showPageTitles: false,
      showCompleteButton: false,
      showPrevButton: false,
      focusFirstQuestionAutomatic: false,
      widthMode: "responsive",
      elements: [
        { type: "text", name: "url", title: this.getString("richTextLinkUrl"), placeholder: this.getString("richTextLinkPlaceholder"), titleLocation: "top", textUpdateMode: "onTyping" },
        { type: "text", name: "text", title: this.getString("richTextLinkText"), titleLocation: "top", textUpdateMode: "onTyping" }
      ]
    });
    // This survey numbers its ids from 0, as the outer one does. The prefix is unique for every editor,
    // because a closed popup stays on the page beside the popups of other editors.
    survey.elementIdPrefix = "sv-rich-text-link-" + survey.uniqueId + "-";
    // The outer survey, or Creator, already renders the icons.
    survey.needRenderIcons = false;
    // A 320px sheet is under the mobile breakpoint. Width 0 means this survey never switches to mobile.
    survey.applyTheme({ cssVariables: { "--sd-mobile-width": "0px" } }, DefaultLightPanelless);
    // Creator restyles .sd-page, .sd-formbox and the other survey classes. These names stay outside those rules.
    survey.css = richTextLinkSurveyCss;
    survey.showCompleteButton = false;
    survey.showPrevButton = false;
    const removeAppearance: IActionAppearance = { style: "neutral", mode: "secondary", size: "x-small", showBorder: false };
    const remove = survey.addNavigationItem({
      id: "rich-text-remove-link",
      title: this.getString("richTextRemoveLink"),
      iconName: "icon-delete-16x16",
      iconSize: 16,
      visibleIndex: 0,
      appearance: removeAppearance,
      action: (): void => { this.removeLink(); }
    });
    // The navigation bar's own appearance is a large bordered button. The link sheet uses the small secondary one.
    remove.setPredefinedAppearance(removeAppearance);
    ["sv-nav-start", "sv-nav-prev", "sv-nav-next", "sv-nav-preview", "sv-nav-complete"].forEach((id) => {
      const item = survey.navigationBar.getActionById(id);
      if (item) item.visible = false;
    });
    const popup = new PopupModel("survey", { model: survey, survey: survey }, {
      showPointer: false,
      isModal: false,
      displayMode: "popup",
      verticalPosition: "bottom",
      horizontalPosition: "center",
      canShrink: false,
      cssClass: LINK_POPUP_CLASS,
      getTargetCallback: (container: HTMLElement) => this.resolveLinkPopupTarget(container)
    });
    // "flex" lets the sheet move left when the button sits near the window edge.
    popup.positionMode = "flex";
    popup.hideOnFocusOut = true;
    popup.isFocusedContent = true;
    popup.onVisibilityChanged.add(this.onLinkPopupVisibility);
    this.linkSurvey = survey;
    this.linkPopup = popup;
    this.linkPopupOwner = undefined;
    this.bindLinkPopup(action);
    action.visible = true;
  }

  private linkAction(): any {
    return this.toolbar.actions.filter(item => item.id === "rich-text-link")[0];
  }

  private ensureLinkPreview(): void {
    if (this.linkPreview && !this.linkPreview.isDisposed && this.linkPreview.actions.length > 0) return;
    this.linkPreview = createRichTextLinkPreview({
      copyLink: () => this.copyHoveredLink(),
      editLink: () => this.editHoveredLink(),
      deleteLink: () => this.deleteHoveredLink(),
      keepSelection: (event: any) => this.keepSelection(event),
      aimLinkPopup: (event: any) => this.aimLinkPopup(event)
    }, this.getLocale(), this.question?.getElementIdOwner());
    this.linkPreview.containerCss = richTextCss.linkPreview;
    applyRichTextToolbarChrome(this.linkPreview, "floating");
  }

  private previewAction(id: string): any {
    return this.linkPreview.actions.filter(item => item.id === id)[0];
  }

  // The popup is rendered beside whichever button owns it, so it can sit under that button.
  // The toolbar owns it until a link is hovered; then the edit button does, because a hidden toolbar
  // would hide the popup with it.
  private bindLinkPopup(action: any): void {
    if (!action || !this.linkPopup || this.linkPopup.isDisposed) return;
    if (this.linkPopupOwner === action) return;
    if (this.linkPopupOwner) {
      // Drop the dropdown before the model. A render in between would mount Popup with no model.
      this.linkPopupOwner.component = undefined;
      this.linkPopupOwner.popupModel = undefined;
    }
    action.popupModel = this.linkPopup;
    action.component = "sv-action-bar-item-dropdown";
    this.linkPopupOwner = action;
  }

  private resolveLinkPopupTarget(container: HTMLElement): HTMLElement {
    const target = this.linkPopupTarget;
    if (target && target.isConnected) return target;
    return getActionDropdownButtonTarget(container);
  }

  public aimLinkPopup(event: any): void {
    this.keepSelection(event);
    const node = event && (event.currentTarget || event.target);
    const button = node && node.closest ? (node.closest("button") || node) : node;
    if (button && button.tagName === "BUTTON")this.linkPopupTarget = button;
  }

  public holdLinkPreview(): void {
    this.previewHeld = true;
    this.clearPreviewTimer();
  }

  public releaseLinkPreview(): void {
    this.previewHeld = false;
    this.schedulePreviewHide();
  }

  private onAreaMouseOver = (event: MouseEvent): void => {
    const anchor = this.anchorFromNode(event.target as Node);
    if (!anchor) return;
    this.holdLinkPreview();
    this.showLinkPreview(anchor);
  };

  private onAreaMouseOut = (event: MouseEvent): void => {
    if (!this.hoveredLink) return;
    const next = event.relatedTarget as Node | null;
    if (this.nodeInLink(next) || this.nodeInPreview(next)) return;
    this.releaseLinkPreview();
  };

  private onAreaScroll = (): void => {
    if (!this.linkPreviewOpen || !this.hoveredLink || !this.element || !this.element.contains(this.hoveredLink)) return;
    this.positionLinkPreview(this.hoveredLink);
    this.linkPreviewPopup.recalculatePosition(false);
  };

  private showLinkPreview(anchor: HTMLAnchorElement): void {
    if (this.linkDialogOpen || !this.element || !this.element.contains(anchor)) return;
    const href = anchor.getAttribute("href") || "";
    const url = this.previewAction("rich-text-link-preview-url");
    if (url) {
      url.title = href;
      url.tooltip = href;
    }
    if (this.hoveredLink === anchor && this.linkPreviewOpen) return;
    this.hoveredLink = anchor;
    this.previewHeld = true;
    this.refreshPreviewLabels();
    this.positionLinkPreview(anchor);
    this.bindLinkPopup(this.previewAction("rich-text-link-edit"));
    this.showBarPopup(this.linkPreviewPopup);
  }

  private hideLinkPreview(): void {
    this.clearPreviewTimer();
    if (!this.linkDialogOpen)this.closeLinkPreview();
  }

  private closeLinkPreview(): void {
    this.clearPreviewTimer();
    this.hoveredLink = undefined;
    this.previewHeld = false;
    this.bindLinkPopup(this.linkAction());
    if (!this.linkPreviewPopup.isDisposed)this.linkPreviewPopup.hide();
    this.setPreviewAnchorPosition("", "", "");
  }

  // The popup can hide itself: Escape in the bar, or a scroll that takes the bar out of view.
  private onLinkPreviewVisibility = (_sender: PopupModel, options: { isVisible: boolean }): void => {
    if (options.isVisible || !this.hoveredLink) return;
    if (!this.linkDialogOpen) {
      this.closeLinkPreview();
      return;
    }
    // The link popup is drawn inside the bar. While it is open the bar stays.
    queueMicrotask(() => {
      if (this.linkDialogOpen && !this.linkPreviewPopup.isDisposed)this.showBarPopup(this.linkPreviewPopup);
    });
  };

  private schedulePreviewHide(): void {
    this.clearPreviewTimer();
    this.previewHideTimer = setTimeout(() => {
      this.previewHideTimer = undefined;
      if (!this.previewHeld)this.hideLinkPreview();
    }, LINK_PREVIEW_HIDE_MS);
  }

  private clearPreviewTimer(): void {
    if (!this.previewHideTimer) return;
    clearTimeout(this.previewHideTimer);
    this.previewHideTimer = undefined;
  }

  private refreshPreviewLabels(): void {
    this.retitlePreview("rich-text-link-copy", this.getString("richTextCopyLink"));
    this.retitlePreview("rich-text-link-edit", this.getString("richTextEditLink"));
    this.retitlePreview("rich-text-link-delete", this.getString("richTextRemoveLink"));
  }

  private retitlePreview(id: string, title: string): void {
    const action = this.previewAction(id);
    if (!action) return;
    action.title = title;
    action.ariaLabel = title;
  }

  private copyHoveredLink(): void {
    const href = this.hoveredLink && this.element && this.element.contains(this.hoveredLink) ? (this.hoveredLink.getAttribute("href") || "") : "";
    if (!href) return;
    const clipboard = (DomWindowHelper.getWindow() as any)?.navigator?.clipboard;
    const pending = clipboard && clipboard.writeText ? clipboard.writeText(href) : undefined;
    if (pending && pending.catch) pending.catch(() => { });
  }

  private editHoveredLink(): void {
    if (!this.captureHoveredLink()) return;
    const button = this.previewAction("rich-text-link-edit")?.getInputElement();
    if (button && button.isConnected)this.linkPopupTarget = button;
    this.openLinkDialog(true);
  }

  private deleteHoveredLink(): void {
    if (!this.captureHoveredLink()) return;
    this.applyLink("");
    this.previewHeld = false;
    this.hideLinkPreview();
  }

  private captureHoveredLink(): boolean {
    const link = this.hoveredLink;
    if (!this.element || !link || !this.element.contains(link)) return false;
    const doc = link.ownerDocument;
    if (!doc) return false;
    const range = doc.createRange();
    range.selectNodeContents(link);
    this.saved = range.cloneRange();
    return true;
  }

  private get previewAnchor(): HTMLElement | undefined {
    return this.box && this.box.querySelector("." + richTextCss.linkPreviewAnchor) as HTMLElement || undefined;
  }

  private setPreviewAnchorPosition(top: string, left: string, height: string): void {
    const anchor = this.previewAnchor;
    if (!anchor) return;
    anchor.style.top = top;
    anchor.style.left = left;
    anchor.style.height = height;
  }

  // The popup is placed under an element of the box that covers the link's line. The link itself is not
  // the target: it is inside the scrolling editing area, and a scroll would fit the popup into that area.
  private positionLinkPreview(anchor: HTMLAnchorElement): void {
    const box = this.box || this.element;
    if (!box) return;
    const linkRect = anchor.getBoundingClientRect();
    const boxRect = box.getBoundingClientRect();
    const style = DomDocumentHelper.getComputedStyle(box);
    const parsed = style ? parseFloat(style.getPropertyValue("--sjs2-base-unit-size")) : 0;
    const unit = parsed > 0 ? parsed : 8;
    // Figma 7036:13278 is 290px, 36.25 of the 8px unit.
    const width = Math.min(36.25 * unit, boxRect.width || 36.25 * unit);
    let left = linkRect.left - boxRect.left;
    const maxLeft = Math.max(0, boxRect.width - width);
    if (left > maxLeft) left = maxLeft;
    if (left < 0) left = 0;
    this.setPreviewAnchorPosition((linkRect.top - boxRect.top) + "px", left + "px", linkRect.height + "px");
  }

  private anchorFromNode(node: Node | null): HTMLAnchorElement | undefined {
    if (!node || !this.element) return undefined;
    const element = node.nodeType === 1 ? node as HTMLElement : node.parentElement;
    if (!element || !element.closest) return undefined;
    const anchor = element.closest("a");
    if (!anchor || !this.element.contains(anchor)) return undefined;
    return anchor as HTMLAnchorElement;
  }

  private nodeInLink(node: Node | null): boolean {
    return !!node && !!this.hoveredLink && (node === this.hoveredLink || this.hoveredLink.contains(node));
  }

  private nodeInPreview(node: Node | null): boolean {
    return this.isNodeInside(node, richTextCss.linkPreview) || this.isNodeInside(node, LINK_POPUP_CLASS);
  }

  private isNodeInside(node: Node | null, className: string): boolean {
    const element = !node ? undefined : node.nodeType === 1 ? node as HTMLElement : node.parentElement;
    return !!element && !!element.closest && !!element.closest("." + className);
  }

  private onLinkPopupVisibility = (_sender: PopupModel, options: { isVisible: boolean }): void => {
    if (options.isVisible) {
      this.onLinkPopupShown();
      return;
    }
    if (!this.commitLinkPopup()) {
      queueMicrotask(() => {
        if (!this.linkPopup || this.linkPopup.isDisposed) return;
        this.linkPopup.isVisible = true;
        this.linkPopup.recalculatePosition(true);
      });
      return;
    }
    this.onLinkPopupHidden();
  };

  private openLinkDialog(keepRange: boolean): void {
    if (!this.element || !this.linkPopup) return;
    if (!keepRange)this.rememberSelection();
    if (this.linkPopup.isVisible) {
      this.linkPopup.hide();
      return;
    }
    this.linkGeneration += 1;
    this.linkPopup.show();
  }

  private onLinkPopupShown(): void {
    this.linkDialogOpen = true;
    this.watchDialogFocus();
    if (this.linkFilledGeneration !== this.linkGeneration) {
      this.linkFilledGeneration = this.linkGeneration;
      this.fillLinkPopup();
    }
    this.refreshToolbarOpen();
  }

  private fillLinkPopup(): void {
    const survey = this.linkSurvey;
    if (!survey) return;
    const urlQuestion = survey.getQuestionByName("url");
    const textQuestion = survey.getQuestionByName("text");
    const remove = survey.navigationBar.getActionById("rich-text-remove-link");
    urlQuestion.title = this.getString("richTextLinkUrl");
    urlQuestion.placeholder = this.getString("richTextLinkPlaceholder");
    textQuestion.title = this.getString("richTextLinkText");
    if (remove) remove.title = this.getString("richTextRemoveLink");
    urlQuestion.clearErrors();
    const range = this.saved;
    const existing = range && this.element ? linkContaining(range, this.element) : undefined;
    if (existing) {
      urlQuestion.value = existing.getAttribute("href") || "";
      textQuestion.value = existing.textContent || "";
    } else {
      urlQuestion.value = "";
      textQuestion.value = range && !range.collapsed ? range.toString() : "";
    }
  }

  private commitLinkPopup(): boolean {
    const survey = this.linkSurvey;
    if (!survey) return true;
    const urlQuestion = survey.getQuestionByName("url");
    const textQuestion = survey.getQuestionByName("text");
    const url = completeLinkUrl(String(urlQuestion.value || "").trim());
    urlQuestion.clearErrors();
    if (url && !schemeAllowed(hrefScheme(url))) {
      urlQuestion.addError(this.getString("richTextLinkInvalid"));
      return false;
    }
    const target = this.getDialogFocusTarget();
    const label = String(textQuestion.value || "");
    if (this.changesLink(url, label)) {
      this.applyLink(url, label);
      // Writing the link selects text in the editor and takes the focus. Give it back.
      if (target) target.focus({ preventScroll: true });
      else if (target === null && this.element)this.element.blur();
    } else if (target === undefined) {
      this.restoreSelection();
    }
    return true;
  }

  private changesLink(url: string, label: string): boolean {
    const link = this.element && this.saved ? linkContaining(this.saved, this.element) : undefined;
    if (!link) return !!url;
    return link.getAttribute("href") !== url || label.trim() !== (link.textContent || "").trim();
  }

  // The popup hides when the focus leaves it, and the document has no active element at that moment.
  // Only the event knows where the focus goes.
  private onDialogFocusOut = (event: FocusEvent): void => {
    const next = event.relatedTarget as HTMLElement | null;
    this.dialogFocusTarget = this.isDialogFocus(next) ? undefined : next;
  };

  private isDialogFocus(node: Node | null): boolean {
    return !!node && (this.nodeInPreview(node) || !!this.element && this.element.contains(node));
  }

  private watchDialogFocus(): void {
    this.unwatchDialogFocus();
    this.dialogFocusRoot = this.element ? selectionRootOf(this.element) : undefined;
    if (this.dialogFocusRoot)this.dialogFocusRoot.addEventListener("focusout", this.onDialogFocusOut as any, true);
  }

  private unwatchDialogFocus(): void {
    if (this.dialogFocusRoot)this.dialogFocusRoot.removeEventListener("focusout", this.onDialogFocusOut as any, true);
    this.dialogFocusRoot = undefined;
    this.dialogFocusTarget = undefined;
  }

  private getDialogFocusTarget(): HTMLElement | null | undefined {
    const active = this.dialogFocusRoot ? this.dialogFocusRoot.activeElement as HTMLElement : null;
    return this.isDialogFocus(active) ? undefined : this.dialogFocusTarget;
  }

  private removeLink(): void {
    const survey = this.linkSurvey;
    if (!survey || !this.linkPopup) return;
    const urlQuestion = survey.getQuestionByName("url");
    if (urlQuestion) urlQuestion.value = "";
    this.linkPopup.hide();
  }

  private onLinkPopupHidden(): void {
    this.linkDialogOpen = false;
    this.linkPopupTarget = undefined;
    this.unwatchDialogFocus();
    const doc = DomDocumentHelper.getDocument();
    const active = doc && doc.activeElement;
    if (!this.element || !active || !this.element.contains(active))this.finishBlur();
    else this.refreshToolbarOpen();
    // The edit button owns the popup while the bar is open. Give it back once the dialog closes.
    if (!this.previewHeld)this.hideLinkPreview();
  }

  private applyLink(url: string, label?: string): void {
    if (!this.element) return;
    this.restoreSelection();
    const range = this.saved;
    if (!range) return;
    const link = linkContaining(range, this.element);
    const start = textOffset(this.element, range.startContainer, range.startOffset);
    const end = textOffset(this.element, range.endContainer, range.endOffset);
    if (!url) {
      if (link) {
        const next = label !== undefined ? label.trim() : "";
        if (next && next !== (link.textContent || "")) link.textContent = next;
        const at = textOffset(this.element, link, 0);
        const length = (link.textContent || "").length;
        unwrapElement(link);
        this.keepTextSelection(at, at + length);
      }
      this.afterEdit();
      return;
    }
    // Only the dialog gives a label. A link pasted over a part of another one changes its address.
    const text = link && label === undefined ? link.textContent || "" : linkLabel(url, label);
    if (link && (link.textContent || "").trim() === text.trim()) {
      link.setAttribute("href", url);
      link.setAttribute("target", "_blank");
      link.setAttribute("rel", "noopener noreferrer");
      selectOffsets(this.element, start, end);
      this.afterEdit();
      return;
    }
    if (link) {
      link.setAttribute("href", url);
      link.setAttribute("target", "_blank");
      link.setAttribute("rel", "noopener noreferrer");
      const at = textOffset(this.element, link, 0);
      link.textContent = text;
      selectOffsets(this.element, at, at + text.length);
      this.afterEdit();
      return;
    }
    const linked = wrapLink(this.element, start, end, url, label === undefined ? undefined : text);
    if (linked) {
      this.keepTextSelection(linked.start, linked.end);
      this.afterEdit();
      return;
    }
    replaceRange(range, "<a href=\"" + escapeHref(url) + "\" target=\"_blank\" rel=\"noopener noreferrer\">" + escapePlain(text) + "</a>");
    this.keepTextSelection(start, start + text.length);
    this.afterEdit();
  }

  private insertHtml(html: string): void {
    if (!this.saved || !html) return;
    replaceRange(this.saved, html);
  }

  private insertPlain(html: string): void {
    if (!this.saved || !html) return;
    const doc = this.saved.startContainer.ownerDocument;
    if (!doc) return;
    selectRange(this.saved);
    const exec = (doc as any).execCommand;
    if (typeof exec === "function") {
      try {
        // insertText takes characters: the references of the escaped text would be inserted as they are.
        const holder = doc.createElement("div");
        holder.innerHTML = html;
        if (exec.call(doc, "insertText", false, visibleText(holder))) return;
      } catch(e) {
        // jsdom has no editing host commands.
      }
    }
    replaceRange(this.saved, html);
  }

  private clip(html: string): string {
    const max = this.limit();
    if (!max || !this.element || !this.saved) return html;
    const current = this.currentVisible();
    const selected = Math.min(rangeVisibleLength(this.saved), current.length);
    const room = max - (current.length - selected);
    if (room <= 0) return "";
    const doc = this.element.ownerDocument;
    if (!doc) return html;
    const holder = doc.createElement("div");
    holder.innerHTML = html;
    if (isVisuallyEmpty(holder) || visibleText(holder).length <= room) return html;
    return escapePlain(visibleText(holder).slice(0, room));
  }

  private currentVisible(): string {
    if (!this.element || isVisuallyEmpty(this.element)) return "";
    return visibleText(this.element);
  }

  private syncEmpty(): void {
    if (this.normalizing || !this.element || !isVisuallyEmpty(this.element)) return;
    if (!this.element.innerHTML) return;
    // An empty list item is a place to type, not the placeholder break.
    if (this.element.querySelector("ul, ol")) return;
    this.normalizing = true;
    this.element.innerHTML = "";
    this.normalizing = false;
  }

  private updateCounter(): void {
    const max = this.limit();
    if (!max || !this.question) return;
    const text = this.element ? this.currentVisible() : "";
    this.question.characterCounter.updateRemainingCharacterCounter(text, max);
  }

  private limit(): number {
    if (!this.question || this.contentAgnostic) return 0;
    const max = this.question.getMaxLength();
    return typeof max === "number" && max > 0 ? max : 0;
  }

  private hasRoomForBreak(): boolean {
    const max = this.limit();
    if (!max || !this.element || !this.saved) return true;
    const current = this.currentVisible();
    const selected = Math.min(rangeVisibleLength(this.saved), current.length);
    return max - (current.length - selected) >= 1;
  }

  private currentValue(): string {
    if (!this.question || this.question.value === undefined || this.question.value === null) return "";
    return String(this.question.value);
  }

  private onToolbarVisibility(): void {
    this.applyToolbarChrome();
    this.toolbarOpenState = this.isToolbarOpen();
    this.notify();
    this.syncToolbarPopup();
  }

  private applyToolbarChrome(): void {
    applyRichTextToolbarChrome(this.toolbar, this.toolbarVisibility === "always" ? "static" : "floating");
    if (this.linkPreview)applyRichTextToolbarChrome(this.linkPreview, "floating");
  }

  private isToolbarOpen(): boolean {
    return this.toolbarVisibility === "onTextSelection" && (this.selectionOpen || this.toolbarHeld || this.linkDialogOpen);
  }

  private refreshToolbarOpen(): void {
    const open = this.isToolbarOpen();
    const selectionChanged = open !== this.toolbarOpenState;
    if (selectionChanged) {
      this.toolbarOpenState = open;
    }
    // React, Vue and Angular redraw from onState. Showing the popup is not enough:
    // onFocus never flips toolbarOpen, so the renderer has to be told the sheet opened.
    const popup = this.toolbarPopup;
    const floating = this.isFloatingToolbarOpen();
    const floatingChanged = !!popup && !popup.isDisposed && floating !== popup.isVisible;
    if (selectionChanged || floatingChanged) {
      this.notify();
    }
    this.syncToolbarPopup();
  }

  // The floating bar and the link's hover bar are the same kind of popup as the link dialog: fixed, so
  // a matrix table does not clip them, and placed again when they do not fit the window.
  private setupToolbarPopup(): void {
    this.toolbarPopup = this.createBarPopup(this.toolbar, "sd-rich-text__toolbar-popup", () => (this.box || this.element) as HTMLElement);
  }

  private setupLinkPreviewPopup(): void {
    const popup = this.createBarPopup(this.linkPreview, "sd-rich-text__link-preview-popup", () => this.previewAnchor as HTMLElement);
    popup.setWidthByTarget = true;
    popup.onVisibilityChanged.add(this.onLinkPreviewVisibility);
    this.linkPreviewPopup = popup;
  }

  private createBarPopup(bar: ActionContainer, cssClass: string, getTarget: () => HTMLElement): PopupModel {
    const popup = new PopupModel("sv-action-bar", { model: bar }, {
      showPointer: false,
      isModal: false,
      displayMode: "popup",
      verticalPosition: "bottom",
      horizontalPosition: "center",
      canShrink: false,
      cssClass: cssClass,
      getTargetCallback: getTarget
    });
    // "center" with "fixed" lines the sheet up with the left edge of the field.
    popup.positionMode = "fixed";
    popup.isFocusedContent = false;
    popup.isFocusedContainer = false;
    popup.shouldUpdatePositionOnScroll = () => true;
    return popup;
  }

  private showBarPopup(popup: PopupModel): void {
    if (popup.isVisible) {
      popup.recalculatePosition(false);
      return;
    }
    popup.show();
    popup.recalculatePositionAfterRender(true);
  }

  private syncToolbarPopup(): void {
    const popup = this.toolbarPopup;
    if (!popup || popup.isDisposed) return;
    if (this.isFloatingToolbarOpen())this.showBarPopup(popup);
    else popup.hide();
  }

  private isFloatingToolbarOpen(): boolean {
    if (this.toolbarVisibility === "onTextSelection") return this.toolbarOpenState;
    if (this.toolbarVisibility === "onFocus") return this.focused || this.toolbarHeld || this.linkDialogOpen;
    return false;
  }

  private bindBox(): void {
    this.unbindBox();
    if (!this.element || !this.element.closest) return;
    const box = this.element.closest("." + richTextCss.editor) as HTMLElement | null;
    if (!box) return;
    this.box = box;
    box.addEventListener("focusout", this.onBoxFocusOut);
  }

  private unbindBox(): void {
    if (!this.box) return;
    this.box.removeEventListener("focusout", this.onBoxFocusOut);
    this.box = undefined;
  }

  private notify(): void {
    if (!this.onState) return;
    const callback = this.onState;
    setTimeout(callback, 0);
  }

  private watchDesignMode(): void {
    const question = this.question;
    if (!question || this.designModeHandler) return;
    this.previousDesignMode = question.onDesignModeChanged;
    const handler = (): void => {
      if (this.previousDesignMode)this.previousDesignMode.call(question);
      this.notify();
    };
    this.designModeHandler = handler;
    question.onDesignModeChanged = handler;
  }

  private unwatchDesignMode(): void {
    const question = this.question;
    if (question && this.designModeHandler && question.onDesignModeChanged === this.designModeHandler) {
      question.onDesignModeChanged = this.previousDesignMode || ((): void => { });
    }
    this.designModeHandler = undefined;
    this.previousDesignMode = undefined;
  }
}

function commandId(command: string): string {
  if (command === "bold") return "rich-text-bold";
  if (command === "italic") return "rich-text-italic";
  if (command === "underline") return "rich-text-underline";
  if (command === "strikeThrough") return "rich-text-strikethrough";
  if (command === "createLink") return "rich-text-link";
  if (command === "insertUnorderedList") return "rich-text-list-bulleted";
  if (command === "insertOrderedList") return "rich-text-list-numbered";
  return "rich-text-clear";
}

function closest(node: Node, root: HTMLElement, tags: string[]): Element | undefined {
  let current: Node | null = node.nodeType === 1 ? node : node.parentNode;
  while(current && current !== root) {
    if (current.nodeType === 1 && tags.indexOf((current as Element).tagName.toLowerCase()) >= 0) return current as Element;
    current = current.parentNode;
  }
  return undefined;
}

function textNodes(root: HTMLElement, range: Range): Text[] {
  const doc = root.ownerDocument;
  if (!doc) return [];
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  let node = walker.nextNode();
  while(node) {
    if (node.textContent && overlaps(range, node as Text)) nodes.push(node as Text);
    node = walker.nextNode();
  }
  return nodes;
}

function overlaps(range: Range, node: Text): boolean {
  if (range.startContainer === node || range.endContainer === node) {
    const length = (node.textContent || "").length;
    const start = range.startContainer === node ? range.startOffset : 0;
    const end = range.endContainer === node ? range.endOffset : length;
    return end > start;
  }
  try {
    return range.intersectsNode(node);
  } catch(e) {
    return false;
  }
}

// insertHTML replaces an inline element when the selection fills it. The other marks
// are not inside the extracted text, so they have to be written back around the new one.
function insertMark(root: HTMLElement, range: Range, tag: string): void {
  const ancestors = inlineAncestorsCovering(root, range);
  const html = markHtml(range, tag, ancestors);
  const target = ancestors.length ? rangeAround(ancestors[ancestors.length - 1]) : range;
  replaceRange(target, html);
}

function inlineAncestorsCovering(root: HTMLElement, range: Range): HTMLElement[] {
  const found: HTMLElement[] = [];
  let node: Node | null = range.commonAncestorContainer;
  if (node.nodeType === 3) node = node.parentNode;
  while(node && node !== root && node.nodeType === 1) {
    const element = node as HTMLElement;
    const tag = element.tagName.toLowerCase();
    if (INLINE_MARKS.indexOf(tag) < 0) break;
    if (!sameTextExtent(root, range, element)) break;
    found.push(element);
    node = node.parentNode;
  }
  return found;
}

function sameTextExtent(root: HTMLElement, range: Range, element: HTMLElement): boolean {
  const ends = textEnds(root, element);
  if (!ends) return false;
  const selStart = textOffset(root, range.startContainer, range.startOffset);
  const selEnd = textOffset(root, range.endContainer, range.endOffset);
  return selEnd > selStart && selStart === ends.start && selEnd === ends.end;
}

function rangeAround(element: HTMLElement): Range {
  const range = element.ownerDocument.createRange();
  range.selectNode(element);
  return range;
}

function markHtml(range: Range, tag: string, ancestors: HTMLElement[]): string {
  const doc = range.startContainer.ownerDocument;
  // Clone so insertHTML replaces the selection as one undo step. Extracting first
  // deletes the text outside that step, and Ctrl+Z leaves the selection empty.
  const contents = range.cloneContents();
  let wrapper = doc.createElement(tag);
  wrapper.appendChild(contents);
  for (let i = 0; i < ancestors.length; i++) {
    const source = ancestors[i];
    const outer = doc.createElement(source.tagName.toLowerCase());
    const attrs = source.attributes;
    for (let a = 0; a < attrs.length; a++) outer.setAttribute(attrs[a].name, attrs[a].value);
    outer.appendChild(wrapper);
    wrapper = outer;
  }
  return wrapper.outerHTML;
}

// A mark that merely contains the selection is not inside the extracted fragment, so unwrap it in place.
// A mark that crosses the selection is split, and only the selected part is removed.
function clearMarks(root: HTMLElement, range: Range, tags: string[]): void {
  const start = textOffset(root, range.startContainer, range.startOffset);
  const end = textOffset(root, range.endContainer, range.endOffset);
  if (end <= start) return;
  let guard = 0;
  while(guard++ < 100) {
    const current = rangeFromOffsets(root, start, end);
    if (!current) return;
    const element = deepestMark(root, current, tags);
    if (!element) return;
    if (markCovered(root, current, element)) {
      unwrapElement(element);
      continue;
    }
    if (!splitMark(root, element, current)) return;
  }
}

function deepestMark(root: HTMLElement, range: Range, tags: string[]): HTMLElement | undefined {
  const found = root.querySelectorAll(tags.join(","));
  let best: HTMLElement | undefined;
  let depth = -1;
  for (let i = 0; i < found.length; i++) {
    const element = found[i] as HTMLElement;
    if (!safeIntersects(range, element)) continue;
    const next = nodeDepth(element);
    if (next <= depth) continue;
    best = element;
    depth = next;
  }
  return best;
}

function nodeDepth(node: Node): number {
  let depth = 0;
  let current: Node | null = node;
  while(current) {
    depth += 1;
    current = current.parentNode;
  }
  return depth;
}

function markCovered(root: HTMLElement, range: Range, element: HTMLElement): boolean {
  const ends = textEnds(root, element);
  if (!ends) return false;
  const selStart = textOffset(root, range.startContainer, range.startOffset);
  const selEnd = textOffset(root, range.endContainer, range.endOffset);
  return selStart <= ends.start && selEnd >= ends.end && selEnd > selStart;
}

function splitMark(root: HTMLElement, element: HTMLElement, range: Range): boolean {
  if (pointInside(root, element, range.startContainer, range.startOffset)) {
    return extractBefore(element, range.startContainer, range.startOffset);
  }
  if (pointInside(root, element, range.endContainer, range.endOffset)) {
    return extractBefore(element, range.endContainer, range.endOffset);
  }
  return false;
}

function pointInside(root: HTMLElement, element: HTMLElement, container: Node, offset: number): boolean {
  if (container !== element && !element.contains(container)) return false;
  const ends = textEnds(root, element);
  if (!ends) return false;
  const point = textOffset(root, container, offset);
  return point > ends.start && point < ends.end;
}

function textEnds(root: HTMLElement, element: HTMLElement): { start: number, end: number } | undefined {
  const doc = element.ownerDocument;
  if (!doc) return undefined;
  const inner = doc.createRange();
  try {
    inner.selectNodeContents(element);
  } catch(e) {
    return undefined;
  }
  return {
    start: textOffset(root, inner.startContainer, inner.startOffset),
    end: textOffset(root, inner.endContainer, inner.endOffset)
  };
}

function extractBefore(element: HTMLElement, container: Node, offset: number): boolean {
  const doc = element.ownerDocument;
  const parent = element.parentNode;
  if (!doc || !parent) return false;
  const before = doc.createRange();
  try {
    before.selectNodeContents(element);
    before.setEnd(container, offset);
  } catch(e) {
    return false;
  }
  const frag = before.extractContents();
  if (!frag.hasChildNodes()) return false;
  const left = doc.createElement(element.tagName.toLowerCase());
  const attrs = element.attributes;
  for (let i = 0; i < attrs.length; i++) left.setAttribute(attrs[i].name, attrs[i].value);
  left.appendChild(frag);
  parent.insertBefore(left, element);
  if (!(element.textContent || "").length && !element.querySelector("br")) parent.removeChild(element);
  return true;
}

function rangeFromOffsets(root: HTMLElement, start: number, end: number): Range | undefined {
  const from = textPoint(root, start, end > start);
  const to = textPoint(root, end, false);
  if (!from || !to) return undefined;
  const doc = root.ownerDocument;
  if (!doc) return undefined;
  const range = doc.createRange();
  try {
    range.setStart(from.node, from.offset);
    range.setEnd(to.node, to.offset);
  } catch(e) {
    return undefined;
  }
  return range;
}

function unwrap(root: Node, tags: string[]): void {
  const doc = root.ownerDocument;
  if (!doc) return;
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
  const found: Element[] = [];
  let node = walker.nextNode();
  while(node) {
    if (tags.indexOf((node as Element).tagName.toLowerCase()) >= 0) found.push(node as Element);
    node = walker.nextNode();
  }
  for (let i = found.length - 1; i >= 0; i--) {
    const element = found[i];
    const parent = element.parentNode;
    if (!parent) continue;
    while(element.firstChild) parent.insertBefore(element.firstChild, element);
    parent.removeChild(element);
  }
}

function htmlOf(node: Node): string {
  const doc = node.ownerDocument;
  const holder = doc.createElement("div");
  holder.appendChild(node);
  return holder.innerHTML;
}

function replaceRange(range: Range, html: string): void {
  const doc = range.startContainer.ownerDocument;
  selectRange(range);
  const exec = (doc as any).execCommand;
  if (typeof exec === "function") {
    try {
      exec.call(doc, "styleWithCSS", false, "false");
      if (exec.call(doc, "insertHTML", false, html)) return;
    } catch(e) {
      // jsdom has no editing host commands.
    }
  }
  range.deleteContents();
  const holder = doc.createElement("div");
  holder.innerHTML = html;
  const frag = doc.createDocumentFragment();
  while(holder.firstChild) frag.appendChild(holder.firstChild);
  range.insertNode(frag);
}

function selectRange(range: Range): void {
  if (!DomWindowHelper.isAvailable()) return;
  const node = range.commonAncestorContainer as Node | null;
  const selection = node ? selectionOwner(node) : DomWindowHelper.getSelection();
  if (!selection) return;
  selection.removeAllRanges();
  selection.addRange(range);
}

function selectionOwner(node: Node): Selection | null {
  const root = selectionRootOf(node) as any;
  if (root && typeof root.getSelection === "function") {
    const selection = root.getSelection() as Selection | null;
    if (selection) return selection;
  }
  return DomWindowHelper.getSelection();
}

function selectionRootOf(node: Node | undefined): (Document | ShadowRoot) | undefined {
  if (!node || typeof node.getRootNode !== "function") return DomDocumentHelper.getDocument() || undefined;
  const root = node.getRootNode() as any;
  if (root && typeof root.addEventListener === "function" && typeof root.getSelection === "function") return root;
  return DomDocumentHelper.getDocument() || undefined;
}

function selectionFor(node: Node): Selection | null {
  const candidates: Selection[] = [];
  const root = selectionRootOf(node) as any;
  if (root && typeof root.getSelection === "function") {
    const inner = root.getSelection() as Selection | null;
    if (inner) candidates.push(inner);
  }
  const doc = DomWindowHelper.getSelection();
  if (doc && candidates.indexOf(doc) < 0) candidates.push(doc);
  const host = node.nodeType === 1 ? node : node.parentNode;
  for (let i = 0; i < candidates.length; i++) {
    const selection = candidates[i];
    if (!selection || selection.rangeCount === 0) continue;
    if (host && host.contains(selection.getRangeAt(0).commonAncestorContainer)) return selection;
  }
  return candidates.length > 0 ? candidates[candidates.length - 1] : null;
}

interface DomPoint {
  node: Node;
  offset: number;
}
interface Locator {
  path: number[];
  text: number;
  br: number;
}
interface Line {
  html: string;
  text: string;
  empty: boolean;
  selected: boolean;
  caret: boolean;
}
interface Block {
  type: "para" | "list";
  listTag?: "ul" | "ol";
  listId?: number;
  wrap?: boolean;
  originalHtml?: string;
  lines: Line[];
}

// One insertHTML, so the browser records the change as a single undo step.
function commitCopy(root: HTMLElement, range: Range, mutate: (copy: HTMLElement, mapped: Range) => DomPoint): void {
  const doc = root.ownerDocument;
  const copy = doc.createElement("div");
  copy.innerHTML = root.innerHTML;
  const mapped = doc.createRange();
  const start = pointFromLocator(copy, locatorFrom(root, { node: range.startContainer, offset: range.startOffset }));
  const end = pointFromLocator(copy, locatorFrom(root, { node: range.endContainer, offset: range.endOffset }));
  mapped.setStart(start.node, start.offset);
  mapped.setEnd(end.node, end.offset);
  const point = mutate(copy, mapped);
  const caret = locatorFrom(copy, point);
  replaceElementContents(root, copy.innerHTML);
  const live = pointFromLocator(root, caret);
  const next = doc.createRange();
  next.setStart(live.node, Math.min(live.offset, nodeLength(live.node)));
  next.collapse(true);
  selectRange(next);
}

function editEnter(root: HTMLElement, range: Range, shift: boolean, pad = false): void {
  commitCopy(root, range, (copy, mapped) => {
    if (!mapped.collapsed) {
      mapped.deleteContents();
      mapped.collapse(true);
    }
    if (shift) return insertBreakPoint(mapped, pad);
    return splitBlockPoint(copy, mapped);
  });
}

function editListKey(root: HTMLElement, range: Range, key: string): boolean {
  if (!range.collapsed) {
    if (!closest(range.startContainer, root, ["li"]) && !closest(range.endContainer, root, ["li"])) return false;
    commitCopy(root, range, (copy, mapped) => {
      mapped.deleteContents();
      mapped.collapse(true);
      return { node: mapped.startContainer, offset: mapped.startOffset };
    });
    return true;
  }
  const item = closest(range.startContainer, root, ["li"]) as HTMLElement | undefined;
  if (!item) return false;
  if (key === "backspace" && atEdge(item, range, "start")) {
    commitCopy(root, range, (copy, mapped) => {
      const copyItem = closest(mapped.startContainer, copy, ["li"]) as HTMLElement;
      if (siblingItem(copyItem, "prev")) return joinWithPrevious(copyItem);
      return liftFirstItem(copyItem);
    });
    return true;
  }
  if (key === "delete" && atEdge(item, range, "end")) {
    const list = item.parentElement;
    if (!list || siblingItem(item, "next") || !paragraphAfter(list)) return false;
    commitCopy(root, range, (copy, mapped) => {
      const copyItem = closest(mapped.startContainer, copy, ["li"]) as HTMLElement;
      return joinNextParagraph(copyItem);
    });
    return true;
  }
  return false;
}

function applyListCommand(root: HTMLElement, range: Range, tag: "ul" | "ol"): void {
  const start = textOffset(root, range.startContainer, range.startOffset);
  const end = textOffset(root, range.endContainer, range.endOffset);
  const blocks = readBlocks(root, range);
  if (blocks.length === 0) {
    blocks.push({ type: "para", wrap: true, lines: [{ html: "", text: "", empty: true, selected: true, caret: true }] });
  }
  const state = listState(blocks, tag);
  const next = state === "all" ? removeList(blocks, tag) : applyList(blocks, tag);
  replaceElementContents(root, renderBlocks(mergeAdjacent(next)));
  const marker = root.querySelector("[data-rt-caret]");
  if (marker) {
    marker.removeAttribute("data-rt-caret");
    placeCaret(marker as HTMLElement);
    return;
  }
  selectOffsets(root, start, end);
}

function listToggleState(root: HTMLElement, range: Range, tag: "ul" | "ol"): ToggleState {
  return listState(readBlocks(root, range), tag);
}

function listState(blocks: Block[], tag: "ul" | "ol"): ToggleState {
  let selected = 0;
  let matched = 0;
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    for (let j = 0; j < block.lines.length; j++) {
      if (!block.lines[j].selected) continue;
      selected++;
      if (block.type === "list" && block.listTag === tag) matched++;
    }
  }
  if (selected === 0 || matched === 0) return "none";
  if (matched === selected) return "all";
  return "mixed";
}

function readBlocks(root: HTMLElement, range: Range): Block[] {
  let hasBlock = false;
  const children = root.childNodes;
  for (let i = 0; i < children.length; i++) {
    if (blockKind(children[i])) hasBlock = true;
  }
  if (!hasBlock) {
    if (!children.length) return [];
    return [{ type: "para", wrap: false, originalHtml: root.innerHTML, lines: linesIn(root, 0, children.length, range) }];
  }
  const blocks: Block[] = [];
  let loose: Node[] = [];
  let listId = 0;
  const flush = (): void => {
    if (!loose.length) return;
    const start = indexInParent(loose[0]);
    const end = indexInParent(loose[loose.length - 1]) + 1;
    blocks.push({
      type: "para",
      wrap: false,
      originalHtml: htmlOfNodes(loose),
      lines: linesIn(root, start, end, range)
    });
    loose = [];
  };
  for (let i = 0; i < children.length; i++) {
    const kind = blockKind(children[i]);
    if (!kind) {
      loose.push(children[i]);
      continue;
    }
    flush();
    const element = children[i] as HTMLElement;
    if (kind === "list") {
      listId++;
      blocks.push(listBlock(element, range, listId));
    } else {
      blocks.push({
        type: "para",
        wrap: true,
        originalHtml: element.outerHTML,
        lines: linesIn(element, 0, element.childNodes.length, range)
      });
    }
  }
  flush();
  return blocks;
}

function listBlock(list: HTMLElement, range: Range, listId: number): Block {
  const lines: Line[] = [];
  const items = list.children;
  for (let i = 0; i < items.length; i++) {
    if (items[i].tagName.toLowerCase() !== "li") continue;
    const item = items[i] as HTMLElement;
    const probe = item.ownerDocument.createRange();
    probe.selectNodeContents(item);
    const selected = touched(probe, range, true);
    lines.push({
      html: item.innerHTML,
      text: item.textContent || "",
      empty: !(item.textContent || "").trim(),
      selected: selected,
      caret: selected && range.collapsed
    });
  }
  return {
    type: "list",
    listTag: list.tagName.toLowerCase() === "ol" ? "ol" : "ul",
    listId: listId,
    originalHtml: list.outerHTML,
    lines: lines
  };
}

function linesIn(container: HTMLElement, start: number, end: number, range: Range): Line[] {
  const slice = container.ownerDocument.createRange();
  slice.setStart(container, start);
  slice.setEnd(container, end);
  const holder = container.ownerDocument.createElement("div");
  holder.appendChild(slice.cloneContents());
  // A block whose only content is a break is one empty line. The break holds the caret; it is not a line separator.
  if (!(holder.textContent || "").trim()) {
    const probe = container.ownerDocument.createRange();
    probe.setStart(container, start);
    probe.setEnd(container, end);
    const selected = touched(probe, range, true);
    return [{ html: holder.innerHTML, text: "", empty: true, selected: selected, caret: selected && range.collapsed }];
  }
  const ranges = lineRanges(container, start, end);
  const lines: Line[] = [];
  for (let i = 0; i < ranges.length; i++) {
    const frag = ranges[i].cloneContents();
    const text = frag.textContent || "";
    const html = htmlOf(frag);
    const empty = !text.trim();
    const selected = touched(ranges[i], range, i === ranges.length - 1);
    lines.push({ html: html, text: text, empty: empty, selected: selected, caret: selected && range.collapsed });
  }
  return lines;
}

function lineRanges(container: HTMLElement, start: number, end: number): Range[] {
  const doc = container.ownerDocument;
  const brs: HTMLElement[] = [];
  for (let i = start; i < end; i++) collectBrs(container.childNodes[i], brs);
  const ranges: Range[] = [];
  let fromNode: Node = container;
  let fromOffset = start;
  for (let i = 0; i < brs.length; i++) {
    const br = brs[i];
    const parent = br.parentNode;
    if (!parent) continue;
    const line = doc.createRange();
    line.setStart(fromNode, fromOffset);
    line.setEnd(parent, indexInParent(br));
    ranges.push(line);
    fromNode = parent;
    fromOffset = indexInParent(br) + 1;
  }
  const last = doc.createRange();
  last.setStart(fromNode, fromOffset);
  last.setEnd(container, end);
  // A break with nothing after it holds the caret. It is not another line.
  if (!(brs.length > 0 && textLength(last.cloneContents()) === 0)) ranges.push(last);
  return ranges;
}

function collectBrs(node: Node, brs: HTMLElement[]): void {
  if (node.nodeType !== 1) return;
  const element = node as HTMLElement;
  if (element.tagName.toLowerCase() === "br") {
    brs.push(element);
    return;
  }
  const children = element.childNodes;
  for (let i = 0; i < children.length; i++) collectBrs(children[i], brs);
}

// compareBoundaryPoints names the point on this range first and the point on the source range second:
// START_TO_END compares this end with the source start.
function comparePoints(a: Range, aEnd: boolean, b: Range, bEnd: boolean): number {
  if (!aEnd && !bEnd) return a.compareBoundaryPoints(Range.START_TO_START, b);
  if (!aEnd && bEnd) return a.compareBoundaryPoints(Range.END_TO_START, b);
  if (aEnd && !bEnd) return a.compareBoundaryPoints(Range.START_TO_END, b);
  return a.compareBoundaryPoints(Range.END_TO_END, b);
}

function touched(line: Range, selection: Range, isLast: boolean): boolean {
  const startVsEnd = comparePoints(selection, false, line, true);
  if (selection.collapsed) {
    const afterStart = comparePoints(selection, false, line, false) >= 0;
    return afterStart && (isLast ? startVsEnd <= 0 : startVsEnd < 0);
  }
  const startsBeforeEnd = startVsEnd < 0;
  const endsAfterStart = comparePoints(selection, true, line, false) > 0;
  if (!startsBeforeEnd || !endsAfterStart) return false;
  // The position after a block's last character is also the start of the next block.
  // A selection that begins there does not include this line.
  return selectionIncludesLineText(line, selection);
}

function selectionIncludesLineText(line: Range, selection: Range): boolean {
  const text = textLength(line.cloneContents());
  if (text === 0) return true;
  if (comparePoints(selection, false, line, false) <= 0) return true;
  const before = line.cloneRange();
  try {
    before.setEnd(selection.startContainer, selection.startOffset);
  } catch(e) {
    return true;
  }
  return textLength(before.cloneContents()) < text;
}

function applyList(blocks: Block[], tag: "ul" | "ol"): Block[] {
  const selected = selectedLines(blocks);
  const multiple = selected.length > 1;
  const convert: number[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    if (block.type !== "list" || block.listTag === tag || block.listId === undefined) continue;
    for (let j = 0; j < block.lines.length; j++) {
      if (block.lines[j].selected && convert.indexOf(block.listId) < 0) convert.push(block.listId);
    }
  }
  const out: Block[] = [];
  let pending: Line[] = [];
  const flush = (): void => {
    if (!pending.length) return;
    out.push({ type: "list", listTag: tag, lines: pending.slice() });
    pending = [];
  };
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    if (block.type === "list") {
      const asTag = block.listTag === tag || (block.listId !== undefined && convert.indexOf(block.listId) >= 0);
      if (!asTag) {
        flush();
        out.push(block);
        continue;
      }
      for (let j = 0; j < block.lines.length; j++) pending.push(block.lines[j]);
      continue;
    }
    let any = false;
    for (let j = 0; j < block.lines.length; j++) if (block.lines[j].selected) any = true;
    if (!any) {
      flush();
      out.push(block);
      continue;
    }
    for (let j = 0; j < block.lines.length; j++) {
      const line = block.lines[j];
      if (line.selected && !(line.empty && multiple)) pending.push(line);
      else if (!(line.selected && line.empty)) {
        flush();
        out.push({ type: "para", wrap: true, lines: [line] });
      }
    }
  }
  flush();
  return out;
}

function removeList(blocks: Block[], tag: "ul" | "ol"): Block[] {
  const out: Block[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    if (block.type !== "list" || block.listTag !== tag) {
      out.push(block);
      continue;
    }
    let group: Line[] = [];
    const flush = (): void => {
      if (!group.length) return;
      out.push({ type: "list", listTag: tag, lines: group.slice(), listId: block.listId });
      group = [];
    };
    for (let j = 0; j < block.lines.length; j++) {
      const line = block.lines[j];
      if (!line.selected) {
        group.push(line);
        continue;
      }
      flush();
      out.push({ type: "para", wrap: true, lines: [line] });
    }
    flush();
  }
  return out;
}

function selectedLines(blocks: Block[]): Line[] {
  const lines: Line[] = [];
  for (let i = 0; i < blocks.length; i++) {
    for (let j = 0; j < blocks[i].lines.length; j++) {
      if (blocks[i].lines[j].selected) lines.push(blocks[i].lines[j]);
    }
  }
  return lines;
}

function mergeAdjacent(blocks: Block[]): Block[] {
  const out: Block[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    if (block.type === "list" && block.lines.length === 0) continue;
    const prev = out[out.length - 1];
    if (block.type === "list" && prev && prev.type === "list" && prev.listTag === block.listTag) {
      prev.lines = prev.lines.concat(block.lines);
      prev.originalHtml = undefined;
      continue;
    }
    out.push(block);
  }
  return out;
}

function renderBlocks(blocks: Block[]): string {
  let html = "";
  for (let i = 0; i < blocks.length; i++) html += renderBlock(blocks[i]);
  return html;
}

function renderBlock(block: Block): string {
  const marked = caretLine(block);
  if (block.originalHtml !== undefined && !marked) return block.originalHtml;
  if (block.type === "list") {
    let html = "<" + block.listTag + ">";
    for (let i = 0; i < block.lines.length; i++) {
      const line = block.lines[i];
      html += "<li" + caretAttr(line) + ">" + lineInner(line) + "</li>";
    }
    return html + "</" + block.listTag + ">";
  }
  if (block.wrap === false && block.lines.length === 1 && !block.lines[0].caret) return block.lines[0].html;
  let inner = "";
  for (let i = 0; i < block.lines.length; i++) {
    if (i > 0) inner += "<br>";
    inner += lineInner(block.lines[i]);
  }
  const attr = block.lines.length === 1 ? caretAttr(block.lines[0]) : "";
  return "<p" + attr + ">" + inner + "</p>";
}

function caretLine(block: Block): Line | undefined {
  for (let i = 0; i < block.lines.length; i++) {
    if (block.lines[i].caret && block.lines[i].empty) return block.lines[i];
  }
  return undefined;
}

function caretAttr(line: Line): string {
  if (line.caret && line.empty) return " data-rt-caret=\"1\"";
  return "";
}

function lineInner(line: Line): string {
  if (line.empty) return "<br>";
  return line.html;
}

const EDGE_MARKER = "\u200b";

// Chrome can merge nested marks when one of them ends: <b><i>x</i></b> becomes <i style="font-weight: bold">x</i>.
// The sanitizer drops styles, so the style has to be a mark again.
function stylesToMarks(root: HTMLElement): void {
  const styled = root.querySelectorAll("[style]");
  if (!styled.length) return;
  const selection = selectionFor(root);
  const range = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : undefined;
  const inside = !!range && root.contains(range.commonAncestorContainer);
  const start = inside ? textOffset(root, range.startContainer, range.startOffset) : 0;
  const end = inside ? textOffset(root, range.endContainer, range.endOffset) : 0;
  let changed = false;
  for (let i = 0; i < styled.length; i++) {
    const element = styled[i] as HTMLElement;
    const tags = styleMarks(element.style);
    if (!tags.length) continue;
    ["font-weight", "font-style", "text-decoration", "text-decoration-line"].forEach(name => element.style.removeProperty(name));
    if (!element.style.length) element.removeAttribute("style");
    for (let j = 0; j < tags.length; j++) {
      const mark = root.ownerDocument.createElement(tags[j]);
      while(element.firstChild) mark.appendChild(element.firstChild);
      element.appendChild(mark);
      changed = true;
    }
  }
  if (changed && inside) selectOffsets(root, start, end);
}

function styleMarks(style: CSSStyleDeclaration): string[] {
  const weight = style.fontWeight;
  const line = style.getPropertyValue("text-decoration-line") || style.getPropertyValue("text-decoration");
  const tags: string[] = [];
  if (weight === "bold" || weight === "bolder" || parseInt(weight, 10) >= 600) tags.push("strong");
  if (style.fontStyle === "italic") tags.push("em");
  if (line.indexOf("underline") >= 0) tags.push("u");
  if (line.indexOf("line-through") >= 0) tags.push("s");
  return tags;
}

function replaceElementContents(root: HTMLElement, html: string): void {
  const doc = root.ownerDocument;
  // Chrome nests inserted blocks inside a list when that list is the whole editor.
  // Markers outside the list make the selection leave it, so one insertHTML replaces it.
  // Undo puts the markers back; input and commit remove them.
  const before = doc.createTextNode(EDGE_MARKER);
  const after = doc.createTextNode(EDGE_MARKER);
  root.insertBefore(before, root.firstChild);
  root.appendChild(after);
  const range = doc.createRange();
  try {
    range.setStart(before, 0);
    range.setEnd(after, after.length);
  } catch(e) {
    range.selectNodeContents(root);
  }
  replaceRange(range, html);
  stripEdgeMarkers(root);
}

function stripEdgeMarkers(root: HTMLElement): void {
  const children = root.childNodes;
  for (let i = children.length - 1; i >= 0; i--) {
    const node = children[i];
    if (node.nodeType !== 3) continue;
    const text = node.textContent || "";
    if (!text) continue;
    let marker = true;
    for (let j = 0; j < text.length; j++) {
      if (text[j] !== EDGE_MARKER) {
        marker = false;
        break;
      }
    }
    if (marker) root.removeChild(node);
  }
}

function insertBreakPoint(range: Range, pad: boolean): DomPoint {
  const doc = range.startContainer.ownerDocument;
  if (pad) placeRangeBeforePad(range);
  const br = doc.createElement("br");
  range.insertNode(br);
  if (pad) ensureBreakPad(br);
  return { node: br.parentNode as Node, offset: indexInParent(br) + 1 };
}

// Chromium does not paint a <br> that ends the editing host, so the caret stays on the
// same line. A second break after the caret gives that line somewhere to exist. It is not stored.
function ensureBreakPad(br: HTMLElement): void {
  if (!needsTrailingBreakPad()) return;
  const parent = br.parentNode;
  if (!parent) return;
  let next = br.nextSibling;
  while(next && next.nodeType === 3 && !(next.textContent || "")) next = next.nextSibling;
  if (next && isPadBr(next)) return;
  if (next) return;
  const pad = br.ownerDocument.createElement("br");
  pad.setAttribute("data-rt-pad", "");
  parent.appendChild(pad);
}

function placeRangeBeforePad(range: Range): void {
  if (!range.collapsed || range.startContainer.nodeType !== 1) return;
  const parent = range.startContainer as HTMLElement;
  const pad = parent.lastChild;
  if (!isPadBr(pad)) return;
  if (range.startOffset > parent.childNodes.length - 1) {
    range.setStart(parent, parent.childNodes.length - 1);
    range.collapse(true);
  }
}

function anchorTrailingBreak(root: HTMLElement): void {
  if (!needsTrailingBreakPad()) return;
  const last = root.lastChild;
  if (!isBr(last) || isPadBr(last)) return;
  const doc = root.ownerDocument;
  if (!doc) return;
  const pad = doc.createElement("br");
  pad.setAttribute("data-rt-pad", "");
  root.appendChild(pad);
}

function isBr(node: Node | null): node is HTMLElement {
  return !!node && node.nodeType === 1 && (node as Element).tagName.toLowerCase() === "br";
}

function isPadBr(node: Node | null): node is HTMLElement {
  return isBr(node) && node.hasAttribute("data-rt-pad");
}

function needsTrailingBreakPad(): boolean {
  const win = DomWindowHelper.isAvailable() ? DomWindowHelper.getWindow() as Window : undefined;
  const agent = win && win.navigator ? win.navigator.userAgent || "" : "";
  return agent.indexOf("AppleWebKit") >= 0;
}

function splitBlockPoint(root: HTMLElement, range: Range): DomPoint {
  const item = closest(range.startContainer, root, ["li"]);
  if (item) {
    if (!(item.textContent || "").trim()) return leaveListPoint(item as HTMLElement);
    return caretIn(splitElement(item as HTMLElement, range, "li"));
  }
  const block = closest(range.startContainer, root, ["p", "div"]);
  if (block) return caretIn(splitElement(block as HTMLElement, range, "p"));
  const doc = root.ownerDocument;
  const after = doc.createRange();
  after.selectNodeContents(root);
  after.setStart(range.endContainer, range.endOffset);
  const tail = after.extractContents();
  const before = doc.createElement("p");
  while(root.firstChild) before.appendChild(root.firstChild);
  const next = doc.createElement("p");
  next.appendChild(tail);
  root.appendChild(before);
  root.appendChild(next);
  ensureCaretLine(before);
  ensureCaretLine(next);
  return caretIn(next);
}

function splitElement(block: HTMLElement, range: Range, tag: string): HTMLElement {
  const doc = block.ownerDocument;
  const after = doc.createRange();
  after.selectNodeContents(block);
  after.setStart(range.endContainer, range.endOffset);
  const tail = after.extractContents();
  const next = doc.createElement(tag);
  next.appendChild(tail);
  if (block.parentNode) block.parentNode.insertBefore(next, block.nextSibling);
  ensureCaretLine(block);
  ensureCaretLine(next);
  return next;
}

function leaveListPoint(item: HTMLElement): DomPoint {
  const list = item.parentElement;
  const doc = item.ownerDocument;
  const paragraph = doc.createElement("p");
  paragraph.appendChild(doc.createElement("br"));
  if (list && list.parentNode) {
    const rest = doc.createElement(list.tagName.toLowerCase());
    let sibling = item.nextSibling;
    while(sibling) {
      const next = sibling.nextSibling;
      rest.appendChild(sibling);
      sibling = next;
    }
    list.parentNode.insertBefore(paragraph, list.nextSibling);
    if (rest.childNodes.length) list.parentNode.insertBefore(rest, paragraph.nextSibling);
    if (item.parentNode) item.parentNode.removeChild(item);
    if (!list.childNodes.length && list.parentNode) list.parentNode.removeChild(list);
  }
  return caretIn(paragraph);
}

function joinWithPrevious(item: HTMLElement): DomPoint {
  const prev = siblingItem(item, "prev") as HTMLElement;
  const cleared = !(prev.textContent || "").trim();
  const point = cleared ? { node: prev, offset: 0 } : endPoint(prev);
  if (cleared) while(prev.firstChild) prev.removeChild(prev.firstChild);
  while(item.firstChild) prev.appendChild(item.firstChild);
  if (item.parentNode) item.parentNode.removeChild(item);
  if (cleared) return caretIn(prev);
  return point;
}

function liftFirstItem(item: HTMLElement): DomPoint {
  const list = item.parentElement;
  const doc = item.ownerDocument;
  const paragraph = doc.createElement("p");
  while(item.firstChild) paragraph.appendChild(item.firstChild);
  if (!(paragraph.textContent || "").trim() && !paragraph.querySelector("br")) paragraph.appendChild(doc.createElement("br"));
  if (list && list.parentNode) list.parentNode.insertBefore(paragraph, list);
  if (item.parentNode) item.parentNode.removeChild(item);
  if (list && !list.childNodes.length && list.parentNode) list.parentNode.removeChild(list);
  return caretIn(paragraph);
}

function joinNextParagraph(item: HTMLElement): DomPoint {
  const list = item.parentElement;
  const para = list ? paragraphAfter(list) : undefined;
  if (!para) return caretIn(item);
  const cleared = !(item.textContent || "").trim();
  const point = cleared ? { node: item, offset: 0 } : endPoint(item);
  if (cleared) while(item.firstChild) item.removeChild(item.firstChild);
  while(para.firstChild) item.appendChild(para.firstChild);
  if (para.parentNode) para.parentNode.removeChild(para);
  if (cleared) return caretIn(item);
  return point;
}

function siblingItem(item: HTMLElement, dir: "prev" | "next"): HTMLElement | undefined {
  let node = dir === "prev" ? item.previousSibling : item.nextSibling;
  while(node) {
    if (node.nodeType === 1 && (node as HTMLElement).tagName.toLowerCase() === "li") return node as HTMLElement;
    if (node.nodeType === 1 || (node.nodeType === 3 && (node.textContent || "").trim())) return undefined;
    node = dir === "prev" ? node.previousSibling : node.nextSibling;
  }
  return undefined;
}

function paragraphAfter(list: HTMLElement): HTMLElement | undefined {
  let node = list.nextSibling;
  while(node && node.nodeType === 3 && !(node.textContent || "").trim()) node = node.nextSibling;
  if (!node || node.nodeType !== 1) return undefined;
  const tag = (node as HTMLElement).tagName.toLowerCase();
  if (tag === "p" || tag === "div") return node as HTMLElement;
  return undefined;
}

function atEdge(block: HTMLElement, range: Range, edge: "start" | "end"): boolean {
  if (!range.collapsed) return false;
  const doc = block.ownerDocument;
  const probe = doc.createRange();
  probe.selectNodeContents(block);
  if (edge === "start") probe.setEnd(range.startContainer, range.startOffset);
  else probe.setStart(range.startContainer, range.startOffset);
  if (probe.toString().length > 0) return false;
  const holder = doc.createElement("div");
  holder.appendChild(probe.cloneContents());
  return holder.querySelector("br") === null;
}

function endPoint(element: HTMLElement): DomPoint {
  const range = element.ownerDocument.createRange();
  range.selectNodeContents(element);
  range.collapse(false);
  return { node: range.startContainer, offset: range.startOffset };
}

function caretIn(element: HTMLElement): DomPoint {
  if ((element.textContent || "").trim()) {
    const text = firstText(element);
    if (text) return { node: text, offset: 0 };
  }
  const br = element.querySelector("br");
  if (br && br.parentNode) return { node: br.parentNode, offset: indexInParent(br) };
  return { node: element, offset: 0 };
}

function firstText(element: HTMLElement): Text | undefined {
  const walker = element.ownerDocument.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode() as Text;
  while(node) {
    if (node.textContent) return node;
    node = walker.nextNode() as Text;
  }
  return undefined;
}

function blockKind(node: Node): "list" | "para" | undefined {
  if (node.nodeType !== 1) return undefined;
  const tag = (node as HTMLElement).tagName.toLowerCase();
  if (tag === "ul" || tag === "ol") return "list";
  if (tag === "p" || tag === "div") return "para";
  return undefined;
}

function htmlOfNodes(nodes: Node[]): string {
  const doc = nodes[0].ownerDocument;
  if (!doc) return "";
  const holder = doc.createElement("div");
  for (let i = 0; i < nodes.length; i++) holder.appendChild(nodes[i].cloneNode(true));
  return holder.innerHTML;
}

function locatorFrom(root: HTMLElement, point: DomPoint): Locator {
  const scope = scopeElement(root, point.node);
  const doc = root.ownerDocument;
  const probe = doc.createRange();
  try {
    probe.selectNodeContents(scope);
    probe.setEnd(point.node, Math.min(point.offset, nodeLength(point.node)));
  } catch(e) {
    return { path: elementPath(root, scope), text: 0, br: 0 };
  }
  const holder = doc.createElement("div");
  holder.appendChild(probe.cloneContents());
  return { path: elementPath(root, scope), text: probe.toString().length, br: holder.querySelectorAll("br").length };
}

function pointFromLocator(root: HTMLElement, locator: Locator): DomPoint {
  const scope = elementFromPath(root, locator.path);
  const found = walkPoint(scope, locator, { text: 0, br: 0 });
  if (found) return found;
  return { node: scope, offset: scope.childNodes.length };
}

function walkPoint(node: Node, locator: Locator, seen: { text: number, br: number }): DomPoint | undefined {
  if (node.nodeType === 3) {
    const length = (node.textContent || "").length;
    if (seen.br === locator.br && seen.text + length >= locator.text) return { node: node, offset: locator.text - seen.text };
    seen.text += length;
    return undefined;
  }
  if (node.nodeType !== 1) return undefined;
  const element = node as HTMLElement;
  if (element.tagName.toLowerCase() === "br") {
    if (seen.br === locator.br && seen.text >= locator.text && element.parentNode) return { node: element.parentNode, offset: indexInParent(element) };
    seen.br += 1;
    return undefined;
  }
  const children = element.childNodes;
  for (let i = 0; i < children.length; i++) {
    const found = walkPoint(children[i], locator, seen);
    if (found) return found;
  }
  return undefined;
}

function scopeElement(root: HTMLElement, node: Node): HTMLElement {
  const item = closest(node, root, ["li"]);
  if (item) return item as HTMLElement;
  const block = closest(node, root, ["p", "div"]);
  if (block) return block as HTMLElement;
  return root;
}

function elementPath(root: HTMLElement, element: HTMLElement): number[] {
  const path: number[] = [];
  let current = element;
  while(current !== root) {
    const parent = current.parentElement;
    if (!parent) break;
    let index = 0;
    for (let i = 0; i < parent.children.length; i++) {
      if (parent.children[i] === current) {
        index = i;
        break;
      }
    }
    path.unshift(index);
    current = parent;
  }
  return path;
}

function elementFromPath(root: HTMLElement, path: number[]): HTMLElement {
  let current = root;
  for (let i = 0; i < path.length; i++) {
    const next = current.children[path[i]] as HTMLElement;
    if (!next) return current;
    current = next;
  }
  return current;
}

function indexInParent(node: Node): number {
  const parent = node.parentNode;
  if (!parent) return 0;
  for (let i = 0; i < parent.childNodes.length; i++) if (parent.childNodes[i] === node) return i;
  return 0;
}

function nodeLength(node: Node): number {
  return node.nodeType === 3 ? (node.textContent || "").length : node.childNodes.length;
}

function ensureCaretLine(element: HTMLElement): void {
  if ((element.textContent || "").trim()) return;
  const doc = element.ownerDocument;
  while(element.firstChild) element.removeChild(element.firstChild);
  element.appendChild(doc.createElement("br"));
}

function placeCaret(element: HTMLElement): void {
  const doc = element.ownerDocument;
  const range = doc.createRange();
  const br = !(element.textContent || "").trim() ? element.querySelector("br") : null;
  if (br) range.setStartBefore(br);
  else {
    range.selectNodeContents(element);
    range.collapse(true);
  }
  range.collapse(true);
  selectRange(range);
}

function isVisuallyEmpty(root: HTMLElement): boolean {
  return visibleText(root).replace(/\n/g, "").length === 0;
}

function rangeVisibleLength(range: Range): number {
  const doc = range.startContainer.ownerDocument;
  if (!doc) return 0;
  const holder = doc.createElement("div");
  holder.appendChild(range.cloneContents());
  if (isVisuallyEmpty(holder)) return 0;
  return visibleText(holder).length;
}

function escapePlain(text: string): string {
  const lines = text.split(/\r\n|\r|\n/);
  const encoded: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    let line = "";
    for (let j = 0; j < lines[i].length; j++) line += escapeText(lines[i][j], lines[i][j + 1]);
    encoded.push(line);
  }
  return encoded.join("<br>");
}

function dialogRoot(element: HTMLElement): HTMLElement {
  const box = element.closest ? element.closest("." + richTextCss.editor) : null;
  if (box) return box as HTMLElement;
  return element.parentElement || element;
}

// http and https need a dot, so a half-typed host stays plain text. mailto needs an address.
// These are the schemes schemeAllowed keeps.
const EDITOR_LINK_SOURCE = "(?:https?:\\/\\/[^\\s<>\"']*\\.[^\\s<>\"']+|mailto:[^\\s<>\"']+@[^\\s<>\"']+\\.[^\\s<>\"']+)";
const EDITOR_LINK_TRAIL = /[.,;:!?]+$/;

function collectEditorLinks(text: string): Array<{ start: number, end: number, url: string }> {
  const found: Array<{ start: number, end: number, url: string }> = [];
  const re = new RegExp(EDITOR_LINK_SOURCE, "gi");
  let match = re.exec(text);
  while(match) {
    if (linkBoundaryBefore(text, match.index)) {
      const url = match[0].replace(EDITOR_LINK_TRAIL, "");
      if (url && schemeAllowed(hrefScheme(url)) && new RegExp("^" + EDITOR_LINK_SOURCE + "$", "i").test(url)) {
        found.push({ start: match.index, end: match.index + url.length, url: url });
      }
    }
    if (!match[0].length) re.lastIndex += 1;
    match = re.exec(text);
  }
  return found;
}

function linkBoundaryBefore(text: string, index: number): boolean {
  if (index <= 0) return true;
  return /[\s([<"']/.test(text.charAt(index - 1));
}

function hasEditorLink(text: string): boolean {
  return collectEditorLinks(text).length > 0;
}

function soleEditorLink(text: string): string | undefined {
  const value = text.replace(/^\s+|\s+$/g, "").replace(EDITOR_LINK_TRAIL, "");
  if (!value || /\s/.test(value)) return undefined;
  const links = collectEditorLinks(value);
  if (links.length !== 1 || links[0].start !== 0 || links[0].end !== value.length) return undefined;
  return links[0].url;
}

const LINK_EMAIL = /^[^\s@\/\\:?#]+@[^\s@\/\\:?#.]+(\.[^\s@\/\\:?#.]+)+$/;
const LINK_HOST = /^[^\s@\/\\:?#.]+(\.[^\s@\/\\:?#.]+)+(:\d+)?([\/?#]\S*)?$/;

// Adds the scheme that the user left out. The host needs a dot: a single word is more likely a mistake.
// "example.com:8080" has no scheme, although hrefScheme finds one. A backslash is a Windows path.
function completeLinkUrl(url: string): string {
  if (schemeAllowed(hrefScheme(url))) return url;
  if (LINK_EMAIL.test(url)) return "mailto:" + url;
  return LINK_HOST.test(url) ? "https://" + url : url;
}

function linkLabel(url: string, label: string | undefined): string {
  return (label || "").trim() || url;
}

// Puts the selected text into a link, one for each paragraph or list item, and keeps its marks. The
// spaces at the edges stay outside. A label that differs from the text replaces it.
// Returns the offsets of the linked text, or undefined when no text is selected.
function wrapLink(root: HTMLElement, from: number, to: number, url: string, label?: string): { start: number, end: number } | undefined {
  const selected = (root.textContent || "").slice(from, to);
  const trimmed = selected.trim();
  if (!trimmed) return undefined;
  const start = from + selected.indexOf(trimmed);
  const end = start + trimmed.length;
  const doc = root.ownerDocument;
  const copy = doc.createElement("div");
  copy.innerHTML = root.innerHTML;
  clearMarks(copy, rangeFromOffsets(copy, start, end), ["a"]);
  const links = linkRanges(copy, rangeFromOffsets(copy, start, end)).map(range => wrapRange(range, url));
  let linked = end;
  if (label !== undefined && label !== trimmed) {
    for (let i = links.length - 1; i > 0; i--) removeWithBlock(copy, links[i]);
    links[0].textContent = label;
    linked = start + label.length;
  }
  removeEmptyMarks(copy);
  replaceElementContents(root, copy.innerHTML);
  return { start: start, end: linked };
}

function linkRanges(root: HTMLElement, range: Range): Range[] {
  const ranges: Range[] = [];
  let scope: HTMLElement | undefined;
  textNodes(root, range).forEach(node => {
    const next = scopeElement(root, node);
    let current = ranges[ranges.length - 1];
    if (!current || next !== scope) {
      if (!(node.textContent || "").trim()) return;
      scope = next;
      current = root.ownerDocument.createRange();
      current.setStart(node, node === range.startContainer ? range.startOffset : 0);
      ranges.push(current);
    }
    current.setEnd(node, node === range.endContainer ? range.endOffset : nodeLength(node));
  });
  return ranges;
}

function wrapRange(range: Range, url: string): HTMLElement {
  const anchor = range.startContainer.ownerDocument.createElement("a");
  anchor.setAttribute("href", url);
  anchor.setAttribute("target", "_blank");
  anchor.setAttribute("rel", "noopener noreferrer");
  anchor.appendChild(range.extractContents());
  range.insertNode(anchor);
  return anchor;
}

function removeWithBlock(root: HTMLElement, element: HTMLElement): void {
  const block = scopeElement(root, element);
  element.parentNode.removeChild(element);
  if (block === root || (block.textContent || "").trim()) return;
  const list = block.parentElement;
  list.removeChild(block);
  if (list !== root && !list.children.length) list.parentNode.removeChild(list);
}

function removeEmptyMarks(root: HTMLElement): void {
  const marks = root.querySelectorAll(INLINE_MARKS.join(","));
  for (let i = marks.length - 1; i >= 0; i--) {
    const mark = marks[i];
    if (!mark.textContent && !mark.querySelector("br") && mark.parentNode) mark.parentNode.removeChild(mark);
  }
}

function linkifyFragment(html: string, doc: Document): string {
  if (!html) return html;
  const holder = doc.createElement("div");
  holder.innerHTML = html;
  const nodes = textNodesIn(holder);
  let changed = false;
  for (let i = 0; i < nodes.length; i++) {
    if (wrapLinksInText(nodes[i], holder, undefined, 0, true)) changed = true;
  }
  return changed ? holder.innerHTML : html;
}

// A link is wrapped once the caret leaves it, or when closeAtCaret is set (paste and Enter).
// range is set when the caret must not be selected, because selecting it focuses the editor.
function linkifyAroundCaret(root: HTMLElement, closeAtCaret: boolean, range?: Range): void {
  if (!DomWindowHelper.isAvailable()) return;
  let caretRange = range;
  if (!caretRange) {
    const selection = selectionFor(root);
    if (!selection || selection.rangeCount === 0) return;
    caretRange = selection.getRangeAt(0);
  }
  if (!caretRange.collapsed || !root.contains(caretRange.startContainer)) return;
  const caret = textOffset(root, caretRange.startContainer, caretRange.startOffset);
  const nodes = caretLinkNodes(caretRange);
  let changed = false;
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (!node.parentNode) continue;
    const atCaret = node === caretRange.startContainer;
    if (wrapLinksInText(node, root, atCaret ? node : undefined, atCaret ? caretRange.startOffset : 0, atCaret ? closeAtCaret : true)) changed = true;
  }
  if (changed && !range) selectOffsets(root, caret, caret);
}

function caretLinkNodes(range: Range): Text[] {
  const nodes: Text[] = [];
  if (range.startContainer.nodeType === 3) {
    const prev = previousText(range.startContainer);
    if (prev) nodes.push(prev);
    nodes.push(range.startContainer as Text);
    return nodes;
  }
  const parent = range.startContainer;
  const before = parent.childNodes[range.startOffset - 1];
  const after = parent.childNodes[range.startOffset];
  if (before && before.nodeType === 3) nodes.push(before as Text);
  if (after && after.nodeType === 3) nodes.push(after as Text);
  return nodes;
}

function previousText(node: Node): Text | undefined {
  let current: Node | null = node.previousSibling;
  while(current) {
    if (current.nodeType === 3 && (current.textContent || "")) return current as Text;
    if (current.nodeType === 1) {
      const nested = lastText(current);
      if (nested) return nested;
    }
    current = current.previousSibling;
  }
  return undefined;
}

function lastText(node: Node): Text | undefined {
  const children = node.childNodes;
  for (let i = children.length - 1; i >= 0; i--) {
    const child = children[i];
    if (child.nodeType === 3 && (child.textContent || "")) return child as Text;
    if (child.nodeType === 1) {
      const nested = lastText(child);
      if (nested) return nested;
    }
  }
  return undefined;
}

function textNodesIn(root: HTMLElement): Text[] {
  const doc = root.ownerDocument;
  if (!doc) return [];
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  let node = walker.nextNode();
  while(node) {
    nodes.push(node as Text);
    node = walker.nextNode();
  }
  return nodes;
}

function wrapLinksInText(node: Text, root: HTMLElement, caretNode: Node | undefined, caretOffset: number, closeAtCaret: boolean): boolean {
  if (!node.parentNode || closest(node, root, ["a"])) return false;
  const text = node.textContent || "";
  const found = collectEditorLinks(text);
  const parts: Array<{ start: number, end: number, url: string }> = [];
  for (let i = 0; i < found.length; i++) {
    const part = found[i];
    if (caretNode === node) {
      if (caretOffset > part.start && caretOffset < part.end) continue;
      if (!closeAtCaret && caretOffset === part.end) continue;
    }
    parts.push(part);
  }
  if (!parts.length) return false;
  const doc = node.ownerDocument;
  for (let i = parts.length - 1; i >= 0; i--) {
    const part = parts[i];
    if (!node.parentNode) break;
    const middle = node.splitText(part.start);
    const rest = middle.splitText(part.end - part.start);
    if (rest.parentNode && !(rest.textContent || "")) rest.parentNode.removeChild(rest);
    const anchor = doc.createElement("a");
    anchor.setAttribute("href", part.url);
    anchor.setAttribute("target", "_blank");
    anchor.setAttribute("rel", "noopener noreferrer");
    if (middle.parentNode) middle.parentNode.insertBefore(anchor, middle);
    anchor.appendChild(middle);
  }
  if (node.parentNode && !(node.textContent || "")) node.parentNode.removeChild(node);
  return true;
}

function linkContaining(range: Range, root: HTMLElement): HTMLAnchorElement | undefined {
  const start = closest(range.startContainer, root, ["a"]);
  const end = closest(range.endContainer, root, ["a"]);
  if (start && start === end) return start as HTMLAnchorElement;
  return undefined;
}

function listItemsOverlapping(root: HTMLElement, range: Range): HTMLElement[] {
  const found: HTMLElement[] = [];
  const items = root.querySelectorAll("li");
  for (let i = 0; i < items.length; i++) {
    const item = items[i] as HTMLElement;
    if (range.intersectsNode ? safeIntersects(range, item) : false) found.push(item);
  }
  return found;
}

function safeIntersects(range: Range, node: Node): boolean {
  try {
    return range.intersectsNode(node);
  } catch(e) {
    return false;
  }
}

function convertItemsToParagraphs(items: HTMLElement[]): void {
  for (let i = items.length - 1; i >= 0; i--) liftListItem(items[i]);
}

function liftListItem(item: HTMLElement): void {
  const list = item.parentElement;
  if (!list || !list.parentNode) return;
  const doc = item.ownerDocument;
  const paragraph = doc.createElement("p");
  while(item.firstChild) paragraph.appendChild(item.firstChild);
  unwrap(paragraph, ["strong", "b", "em", "i", "u", "s", "strike", "del", "a"]);
  const parent = list.parentNode;
  const rest = doc.createElement(list.tagName.toLowerCase());
  let sibling = item.nextSibling;
  while(sibling) {
    const next = sibling.nextSibling;
    rest.appendChild(sibling);
    sibling = next;
  }
  parent.insertBefore(paragraph, list.nextSibling);
  if (rest.childNodes.length) parent.insertBefore(rest, paragraph.nextSibling);
  if (item.parentNode) item.parentNode.removeChild(item);
  if (!list.childNodes.length && list.parentNode) list.parentNode.removeChild(list);
  if (!rest.childNodes.length && rest.parentNode) rest.parentNode.removeChild(rest);
}

function unwrapElement(element: Element): void {
  const parent = element.parentNode;
  if (!parent) return;
  while(element.firstChild) parent.insertBefore(element.firstChild, element);
  parent.removeChild(element);
}

function textOffset(root: Node, node: Node, offset: number): number {
  const doc = (root as HTMLElement).ownerDocument;
  if (!doc) return 0;
  const range = doc.createRange();
  range.selectNodeContents(root);
  try {
    range.setEnd(node, offset);
  } catch(e) {
    return 0;
  }
  return textLength(range.cloneContents());
}

function textLength(node: Node): number {
  if (node.nodeType === 3) return (node.textContent || "").length;
  let count = 0;
  const children = node.childNodes;
  for (let i = 0; i < children.length; i++) count += textLength(children[i]);
  return count;
}

function selectOffsets(root: HTMLElement, start: number, end: number): void {
  const from = textPoint(root, start, end > start);
  const to = textPoint(root, end, false);
  if (!from || !to) return;
  const doc = root.ownerDocument;
  const range = doc.createRange();
  range.setStart(from.node, from.offset);
  range.setEnd(to.node, to.offset);
  selectRange(range);
}

function textPoint(root: HTMLElement, offset: number, biasNext: boolean): { node: Text, offset: number } | undefined {
  const doc = root.ownerDocument;
  if (!doc) return undefined;
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let seen = 0;
  let last: Text | undefined;
  let node = walker.nextNode() as Text;
  while(node) {
    last = node;
    const length = (node.textContent || "").length;
    if (seen + length > offset) return { node: node, offset: offset - seen };
    if (seen + length === offset) {
      if (!biasNext) return { node: node, offset: length };
      const next = walker.nextNode() as Text;
      if (!next) return { node: node, offset: length };
      return { node: next, offset: 0 };
    }
    seen += length;
    node = walker.nextNode() as Text;
  }
  if (last) return { node: last, offset: (last.textContent || "").length };
  return undefined;
}
