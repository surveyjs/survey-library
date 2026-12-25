import { InputMaskBase } from "./mask/mask_base";
import { IMaskHintSource, MaskHintModel } from "./mask/mask_hint";

export type PickerField = "single" | "start" | "end";

// One masked input of the picker. It is the hint source of that input and owns the end-field mask copy.
export class DateTimePickerField implements IMaskHintSource {
  public readonly hint: MaskHintModel = new MaskHintModel(this);
  public input: HTMLInputElement;
  constructor(
    public readonly name: PickerField,
    private maskValue: InputMaskBase,
    private readonly ownsMask: boolean,
    private readonly readDraft: () => string,
    private readonly readPlaceholder: () => string
  ) {}
  public get maskTypeIsEmpty(): boolean { return false; }
  public get maskSettings(): InputMaskBase { return this.maskValue; }
  public get inputValue(): string { return this.readDraft() || ""; }
  public get inputTextAlignment(): "left" | "right" | "auto" { return "auto"; }
  public get renderedPlaceholder(): string { return this.readPlaceholder(); }
  public replaceOwnedMask(mask: InputMaskBase): void {
    if (!this.ownsMask) return;
    this.maskValue.dispose();
    this.maskValue = mask;
  }
  public dispose(): void {
    this.hint.detach();
    this.input = undefined;
    if (this.ownsMask)this.maskValue.dispose();
  }
}
