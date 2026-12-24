import { Base } from "../base";
import { InputMaskBase } from "./mask_base";
import { IInputElementAdapterOwner, InputElementAdapter } from "./input_element_adapter";
import { IMaskedTextParts } from "./mask_utils";

export interface IMaskHintQuestion {
  readonly maskTypeIsEmpty: boolean;
  readonly maskSettings: InputMaskBase;
  readonly inputValue: string;
  readonly inputTextAlignment: "left" | "right" | "auto";
  readonly renderedPlaceholder: string;
}

// The hint of unfilled mask positions of a text question. It owns the input element adapter and
// keeps the parts of the masked text the adapter reports, so a renderer subscribes to this object.
export class MaskHintModel extends Base implements IInputElementAdapterOwner {
  private adapter: InputElementAdapter;
  constructor(private question: IMaskHintQuestion) {
    super();
  }
  public get inputTextAlignment(): "left" | "right" | "auto" {
    return this.question.inputTextAlignment;
  }
  public onMaskTextPartsChanged(parts: IMaskedTextParts | undefined): void {
    this.setPropertyValue("text", parts?.text);
    this.setPropertyValue("tail", parts?.hint);
  }
  // The element of a mask that can render a hint is wrapped, so that the hint is laid over it.
  // The wrapper does not depend on the current text, so typing does not recreate the element.
  public get hasHint(): boolean {
    return !this.question.maskTypeIsEmpty && this.question.maskSettings.hasMaskHint();
  }
  // text and tail are read together on a render, so the parts are computed once for the same input
  private modelParts: { key: string, parts: IMaskedTextParts } | undefined;
  private get partsFromModel(): IMaskedTextParts {
    const q = this.question;
    const key = [q.inputValue, q.inputTextAlignment, !!q.renderedPlaceholder].join("\u0000");
    if (this.modelParts?.key !== key) {
      this.modelParts = { key: key, parts: q.maskSettings.getDisplayedTextParts(q.inputValue, q.inputTextAlignment, !!q.renderedPlaceholder) };
    }
    return this.modelParts.parts;
  }
  // The entered part of the masked text, which the element shows. It is reported by the input
  // element adapter; before the adapter is created it comes from the model, so the first render
  // is already the final one. A rerender reads it back into the element, and the model still
  // holds the previous value while an entry is in progress.
  public get text(): string {
    return this.getPropertyValue("text") ?? this.partsFromModel.text;
  }
  // The unfilled rest of the mask, rendered after the entered text. Empty when there is no hint.
  public get tail(): string {
    return this.getPropertyValue("tail") ?? this.partsFromModel.hint;
  }

  public get hasAdapter(): boolean {
    return !!this.adapter;
  }
  public get isElementFocused(): boolean {
    return !!this.adapter && this.adapter.isInputElementFocused;
  }
  // The whole masked text of the element, undefined without an adapter.
  public get elementText(): string | undefined {
    return this.adapter?.inputElementText;
  }
  public updateElementText(text: string): void {
    this.adapter?.updateInputElementText(text);
  }
  public updateElementValue(value: any): void {
    this.adapter?.updateInputElementValue(value);
  }
  public updateInputValue(): void {
    this.adapter?.updateInputValue();
  }
  public attach(mask: InputMaskBase, input: HTMLInputElement, value: any): void {
    this.adapter = new InputElementAdapter(mask, input, value, this);
  }
  public detach(): void {
    if (!!this.adapter) {
      this.adapter.dispose();
      this.adapter = undefined;
    }
  }
}
