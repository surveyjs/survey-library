import { InputMaskBase } from "./mask_base";
import { IMaskedTextParts, ITextInputParams, normalizeInputDigits } from "./mask_utils";

// An owner renders the hint of unfilled mask positions next to the element. Without an owner the
// element displays the whole masked text.
export interface IInputElementAdapterOwner {
  inputTextAlignment: "left" | "right" | "auto";
  // undefined: the adapter no longer displays the text
  onMaskTextPartsChanged(parts: IMaskedTextParts | undefined): void;
}

export class InputElementAdapter {
  private maskedEmptyValue : string;

  // A right-aligned text is the author's choice. A right-to-left survey also aligns the mask to the
  // right; the hint is the rest of that same left-to-right run.
  private get isHintShown(): boolean {
    return !!this.owner && this.inputMaskInstance.canShowMaskHint(this.owner.inputTextAlignment);
  }
  // The parts of a masked text the element displays: the filled part, and the hint the owner renders.
  private getDisplayedTextParts(text: string): IMaskedTextParts {
    if (!this.owner) return { text: text, hint: "" };
    return this.inputMaskInstance.getDisplayedTextParts(text, this.owner.inputTextAlignment, !!this.inputElement?.placeholder);
  }
  private reportedParts: IMaskedTextParts | undefined;
  private notifyTextParts(parts: IMaskedTextParts | undefined): void {
    // a mask without a hint would rerender the owner on every keystroke for nothing
    if (!this.owner || !this.inputMaskInstance.hasMaskHint()) return;
    const reported = this.reportedParts;
    if (parts === reported) return;
    if (!!parts && !!reported && parts.text === reported.text && parts.hint === reported.hint) return;
    this.reportedParts = parts;
    this.owner.onMaskTextPartsChanged(parts);
  }
  // Reports the parts again as a new object, for an owner that missed the previous report.
  public refresh(): void {
    this.updateInputValue();
    const parts = this.reportedParts;
    if (!!this.owner && !!parts) {
      this.reportedParts = { text: parts.text, hint: parts.hint };
      this.owner.onMaskTextPartsChanged(this.reportedParts);
    }
  }
  // Receives the whole masked text. With a separated hint the element gets only the filled part.
  private setInputValue(value: string) {
    // an out-of-range number has no masked text, so the element shows it as empty
    if (value === null || value === undefined) value = "";
    const parts = this.getDisplayedTextParts(value);
    value = parts.text;
    let hint = parts.hint;
    // The element and the hint together show the masked text cut to maxLength.
    const maxLength = this.inputElement.maxLength;
    if (maxLength >= 0) {
      value = value.slice(0, maxLength);
      hint = hint.slice(0, Math.max(0, maxLength - value.length));
    }
    // The owner is notified first: its rerender writes renderedInputValue, which is this same text.
    this.notifyTextParts({ text: value, hint: hint });
    this.inputElement.value = value;
  }
  // The whole masked text of a text displayed in the element.
  private getFullText(text: string): string {
    return this.isHintShown ? this.inputMaskInstance.getFullMaskedText(text) : text;
  }
  private get elementFullText(): string {
    return this.getFullText(this.inputElement.value);
  }
  // A text that comes from the element, restored to the whole masked text the model works with.
  // An empty element without focus stays empty: it is cleared to show the placeholder. A focused
  // one shows the empty mask whose filled part is empty (a pattern that starts with a placeholder).
  public getFullMaskedText(text: string): string {
    return !text && !this.isInputElementFocused ? text : this.getFullText(text);
  }
  public updateInputValue() {
    // A focused element shows the mask. Rendering the hint rerenders the owner, which calls this.
    if (this.isHintShown && this.isInputElementFocused) return;
    if (!!this.inputElement.placeholder && this.elementFullText == this.maskedEmptyValue) {
      this.inputElement.value = "";
      this.notifyTextParts({ text: "", hint: "" });
    }
  }
  constructor(private inputMaskInstance: InputMaskBase, private inputElement: HTMLInputElement, value?: any, private owner?: IInputElementAdapterOwner) {
    inputMaskInstance.updateUnmaskedValue(value);
    let _value: any = value;
    if (_value === null || _value === undefined) {
      _value = "";
    }
    this.updateMaskedEmptyValue();
    this.setInputValue(inputMaskInstance.getMaskedValueBySaveMode(_value));
    this.updateInputValue();

    inputMaskInstance.onPropertyChanged.add(this.inputMaskInstancePropertyChangedHandler);
    this.addInputEventListener();
  }

  private updateMaskedEmptyValue(): void {
    this.maskedEmptyValue = this.inputMaskInstance.getMaskedValue("");
  }
  inputMaskInstancePropertyChangedHandler = (sender: any, options: any) => {
    if (options.name !== "saveMaskedValue") {
      // the empty mask depends on mask settings and on the locale, so the cache used for
      // empty-value detection has to be refreshed together with the displayed value
      this.updateMaskedEmptyValue();
      this.setInputValue(this.inputMaskInstance.getKeptValueText());
      this.updateInputValue();
    }
  };
  // The text currently displayed in the element. While an entry is in progress it is ahead of
  // the question model: masked keystrokes are written here directly and reach the model only
  // on blur or change.
  public get inputElementText(): string {
    return !!this.inputElement ? this.getFullMaskedText(this.inputElement.value) : undefined;
  }
  // While the element is focused an entry may be in progress, so its text leads the model.
  // getRootNode() resolves the focus owner inside a shadow root as well as in the document.
  public get isInputElementFocused(): boolean {
    if (!this.inputElement) return false;
    const root: any = !!this.inputElement.getRootNode ? this.inputElement.getRootNode() : this.inputElement.ownerDocument;
    return !!root && root.activeElement === this.inputElement;
  }
  // Displays an already masked text, e.g. an incomplete entry that is not stored as a value.
  public updateInputElementText(value: string): void {
    this.setInputValue(value);
    this.updateInputValue();
  }
  public updateInputElementValue(value: any): void {
    this.inputMaskInstance.updateUnmaskedValue(value);
    if (value === null || value === undefined) {
      value = "";
    }
    const maskedValue = this.inputMaskInstance.getMaskedValueBySaveMode(value);
    if (this.elementFullText !== maskedValue) {
      this.setInputValue(maskedValue);
      this.updateInputValue();
    }
  }
  clickHandler = (event: any) => {
    if (this.elementFullText == this.maskedEmptyValue) {
      this.inputElement.setSelectionRange(0, 0);
    }
  };

  focusHandler = (event: any) => {
    if (!!this.inputElement.placeholder && this.inputElement.value == "") {
      this.setInputValue(this.maskedEmptyValue);
    }
    this.clickHandler(event);
  };

  blurHandler = (event: any) => {
    this.updateInputValue();
  };

  beforeInputHandler = (event: any) => {
    if (this.inputElement.readOnly) {
      event.preventDefault();
      return;
    }
    const args = this.createArgs(event);
    const result = this.inputMaskInstance.processInput(args);
    this.setInputValue(result.value);
    this.inputElement.setSelectionRange(result.caretPosition, result.caretPosition);
    if (!result.cancelPreventDefault) {
      event.preventDefault();
    }
  };

  changeHandler = (event: any) => {
    // the paste / autofill fallback: the whole element text is re-run through the mask
    const result = this.inputMaskInstance.processInput({ prevValue: "", insertedChars: normalizeInputDigits(event.target.value), selectionStart: 0, selectionEnd: 0 });
    this.setInputValue(result.value);
  };

  public createArgs(event: any): ITextInputParams {
    let selectionStart = event.target.selectionStart;
    let selectionEnd = event.target.selectionEnd;
    // The element is empty while the whole mask is the hint, so the caret sits at 0, in front of
    // the leading literals. Insert at the first editable slot instead.
    if (!event.target.value && this.isHintShown && selectionStart === 0 && selectionEnd === 0) {
      const position = this.inputMaskInstance.getFirstEditablePosition();
      selectionStart = position;
      selectionEnd = position;
    }
    const args: ITextInputParams = {
      insertedChars: normalizeInputDigits(event.data),
      selectionStart: selectionStart,
      selectionEnd: selectionEnd,
      prevValue: this.getFullText(event.target.value),
      inputDirection: "forward"
    };

    if (event.inputType === "deleteContentBackward") {
      args.inputDirection = "backward";

      if (args.selectionStart === args.selectionEnd) {
        args.selectionStart = Math.max(args.selectionStart - 1, 0);
      }
    }
    if (event.inputType === "deleteContentForward" && args.selectionStart === args.selectionEnd) {
      args.selectionEnd += 1;
    }

    return args;
  }
  public addInputEventListener(): void {
    if (!!this.inputElement) {
      this.inputElement.addEventListener("beforeinput", this.beforeInputHandler);
      this.inputElement.addEventListener("click", this.clickHandler);
      this.inputElement.addEventListener("focus", this.focusHandler);
      this.inputElement.addEventListener("blur", this.blurHandler);
      this.inputElement.addEventListener("change", this.changeHandler);
    }
  }
  public removeInputEventListener(): void {
    if (!!this.inputElement) {
      this.inputElement.removeEventListener("beforeinput", this.beforeInputHandler);
      this.inputElement.removeEventListener("click", this.clickHandler);
      this.inputElement.removeEventListener("focus", this.focusHandler);
      this.inputElement.removeEventListener("blur", this.blurHandler);
      this.inputElement.removeEventListener("change", this.changeHandler);
    }
  }
  public dispose(): void {
    this.removeInputEventListener();
    this.inputElement = undefined as any;
    this.inputMaskInstance.onPropertyChanged.remove(this.inputMaskInstancePropertyChangedHandler);
    this.notifyTextParts(undefined);
    this.owner = undefined;
  }
}