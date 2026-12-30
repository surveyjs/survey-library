import { Base } from "./base";

// The text an input element displays, and the hint that is rendered right after it.
export interface IInputHintParts {
  text: string;
  hint: string;
}

// Something that can suggest a text for an input: an input mask, for example.
export interface IInputHintSource {
  // The input is wrapped, so that the hint is laid over it. This must not depend on the current
  // text: a wrapper that comes and goes while typing recreates the element.
  readonly hasHint: boolean;
  // The parts calculated from the model. They are rendered until the source reports the parts of the
  // element with InputHintModel.setParts().
  getHintParts(): IInputHintParts;
}

export interface IInputHintOwner {
  readonly inputValue: string;
  // undefined: the input has no hint at the moment
  getHintSource(): IInputHintSource | undefined;
}

// The hint of one input. It does not know where the hint comes from. It keeps the parts that the
// source reports, so a renderer subscribes to this object.
export class InputHintModel extends Base {
  constructor(private owner: IInputHintOwner) {
    super();
  }
  private get modelParts(): IInputHintParts {
    const source = this.owner.getHintSource();
    return !!source ? source.getHintParts() : { text: this.owner.inputValue, hint: "" };
  }
  public get hasHint(): boolean {
    const source = this.owner.getHintSource();
    return !!source && source.hasHint;
  }
  // The text the element shows. A rerender writes it back into the element, and the model still
  // holds the previous value while an entry is in progress. A source that reports the parts has to
  // report the text of the element, not only the hint.
  public get text(): string {
    return this.getPropertyValue("text") ?? this.modelParts.text;
  }
  // The hint rendered after the text. Empty when there is nothing to suggest.
  public get tail(): string {
    return this.getPropertyValue("tail") ?? this.modelParts.hint;
  }
  // undefined: the source no longer follows the element, so the parts come from the model again
  public setParts(parts: IInputHintParts | undefined): void {
    this.setPropertyValue("text", parts?.text);
    this.setPropertyValue("tail", parts?.hint);
  }
}
