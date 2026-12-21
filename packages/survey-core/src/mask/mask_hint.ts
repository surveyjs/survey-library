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
  public adapter: InputElementAdapter;
  constructor(private question: IMaskHintQuestion) {
    super();
  }
  public get inputTextAlignment(): "left" | "right" | "auto" {
    return this.question.inputTextAlignment;
  }
  // Both properties are stored before either is reported, so a renderer never reads a new text
  // with the previous tail. One report is enough: a renderer that reads one property reads both.
  public onMaskTextPartsChanged(parts: IMaskedTextParts | undefined): void {
    const textChanged = this.setPart("text", parts?.text);
    const tailChanged = this.setPart("tail", parts?.hint);
    if (tailChanged) {
      this.propertyValueChanged("tail", undefined, parts?.hint);
    } else if (textChanged) {
      this.propertyValueChanged("text", undefined, parts?.text);
    }
  }
  private setPart(name: string, value: string | undefined): boolean {
    if (this.getPropertyValue(name) === value) return false;
    this.setPropertyValueDirectly(name, value);
    return true;
  }
  // The element of a mask that can render a hint is wrapped, so that the hint is laid over it.
  // The wrapper does not depend on the current text, so typing does not recreate the element.
  public get hasHint(): boolean {
    return !this.question.maskTypeIsEmpty && this.question.maskSettings.hasMaskHint();
  }
  // Reported by the input element adapter. Before it is created the parts come from the model, so
  // the first render is already the final one.
  private get partsFromModel(): IMaskedTextParts {
    return this.question.maskSettings.getDisplayedTextParts(this.question.inputValue, this.question.inputTextAlignment, !!this.question.renderedPlaceholder);
  }
  // The entered part of the masked text. A rerender reads it back into the element, and the model
  // still holds the previous value while an entry is in progress.
  public get text(): string {
    return this.getPropertyValue("text") ?? this.partsFromModel.text;
  }
  // The unfilled rest of the mask, rendered after the entered text. Empty when there is no hint.
  public get tail(): string {
    return this.getPropertyValue("tail") ?? this.partsFromModel.hint;
  }
  public get renderedValue(): string {
    return this.text;
  }
  public get elementText(): string | undefined {
    return this.adapter?.inputElementText;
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
