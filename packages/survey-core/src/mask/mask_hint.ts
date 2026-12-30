import { InputMaskBase } from "./mask_base";
import { IInputElementAdapterOwner, InputElementAdapter } from "./input_element_adapter";
import { IMaskedTextParts } from "./mask_utils";
import { IInputHintSource, InputHintModel } from "../input_hint";

export interface IMaskHintOwner {
  readonly maskSettings: InputMaskBase;
  readonly inputValue: string;
  readonly inputTextAlignment: "left" | "right" | "auto";
  readonly renderedPlaceholder: string;
}

// Connects the mask of one input to its hint model: the hint is the unfilled mask positions. It owns
// the input element adapter and passes the parts of the masked text the adapter reports to the model.
export class MaskHintSource implements IInputHintSource, IInputElementAdapterOwner {
  private adapter: InputElementAdapter;
  constructor(private owner: IMaskHintOwner, private hintModel: InputHintModel) { }

  public get inputTextAlignment(): "left" | "right" | "auto" {
    return this.owner.inputTextAlignment;
  }
  public onMaskTextPartsChanged(parts: IMaskedTextParts | undefined): void {
    this.hintModel.setParts(parts);
  }
  public get hasHint(): boolean {
    return this.owner.maskSettings.hasMaskHint();
  }
  // The text and the hint are read together on a render, so the parts are computed once for the same input
  private modelParts: { key: string, parts: IMaskedTextParts } | undefined;
  // Before the adapter is created the parts come from the model, so the first render is already the final one.
  public getHintParts(): IMaskedTextParts {
    const q = this.owner;
    const key = [q.inputValue, q.inputTextAlignment, !!q.renderedPlaceholder].join("\u0000");
    if (this.modelParts?.key !== key) {
      this.modelParts = { key: key, parts: q.maskSettings.getDisplayedTextParts(q.inputValue, q.inputTextAlignment, !!q.renderedPlaceholder) };
    }
    return this.modelParts.parts;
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
