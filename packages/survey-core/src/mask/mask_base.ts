import { Base } from "../base";
import { ISurvey, ISurveyImpl } from "../base-interfaces";
import { Serializer } from "../jsonobject";
import { property } from "../decorators";
import { IInputMask, IMaskedInputResult, IMaskedTextParts, IMaskLocaleChange, ITextInputParams, hasStrongRtlText } from "./mask_utils";
import { getLocaleDataValue, ILocaleData } from "../locale-data";
import { surveyLocalization } from "../surveyStrings";

/**
 * A base class for classes that implement input masks:
 *
 * - [`InputMaskNumeric`](https://surveyjs.io/form-library/documentation/inputmasknumeric)
 * - [`InputMaskCurrency`](https://surveyjs.io/form-library/documentation/inputmaskcurrency)
 * - [`InputMaskDateTime`](https://surveyjs.io/form-library/documentation/inputmaskdatetime)
 * - [`InputMaskPattern`](https://surveyjs.io/form-library/documentation/inputmaskpattern)
 *
 * Date-time, numeric, and currency masks inherit format settings from the survey's [`regionalFormat`](/form-library/documentation/api-reference/survey-data-model#regionalFormat) object. Its [`locale`](/form-library/documentation/api-reference/regionalformat#locale) property selects the default formats. If it is unset, the survey's [`locale`](/form-library/documentation/api-reference/survey-data-model#locale) is used.
 *
 * Explicit settings on an individual mask override these survey-wide defaults.
 */
export class InputMaskBase extends Base implements IInputMask {
  /**
   * Specifies whether to store the question value with an applied mask in survey results.
   *
   * Default value: `false`
   *
   * > Leave this property disabled if your survey allows changing [`locale`](/form-library/documentation/api-reference/survey-data-model#locale) or [`regionalFormat`](/form-library/documentation/api-reference/survey-data-model#regionalFormat) at runtime or loads responses saved with a different regional format. Saved masked text can be misinterpreted in another format. For example, `"2,222.22"` may be read as `2.22` when the decimal separator is a comma. With `saveMaskedValue` disabled, the question stores the plain value and displays it correctly in the current format.
   */
  @property() saveMaskedValue: boolean;

  private ownerValue: ISurveyImpl;
  private formatValues: { [field: string]: string };
  private formatValuesLocale: string;
  private unmaskedText: any;
  private unmaskedValueCore: any;
  private isUnmaskedValueKept: boolean = false;
  private isUnmaskedValueFaithful: boolean;

  // The value of the owner question without the mask: a number for numeric and currency, ISO text
  // for datetime, raw characters for pattern. It is a plain field: not serialized, and a change
  // fires nothing, because the input element adapter re-renders on onPropertyChanged.
  public get unmaskedValue(): any { return this.unmaskedValueCore; }
  // The question hands the mask each value it gets. A saved text is parsed once, on arrival, while
  // it is in the format it was written in. getMaskedValue and getUnmaskedValue also run on values
  // that are not the question's own, so only this method changes unmaskedValue.
  public updateUnmaskedValue(val: any): void {
    if (this.isUnmaskedValueKept && val === this.unmaskedText) return;
    this.unmaskedText = val;
    // a number is there when saveMaskedValue is turned on at runtime, and it has no text to parse
    const isText = this.saveMaskedValue && typeof val !== "number";
    if (isText) {
      this.onTextArriving();
    }
    this.unmaskedValueCore = isText ? this.getUnmaskedValue(val) : val;
    this.isUnmaskedValueFaithful = undefined;
    this.isUnmaskedValueKept = this.isFormatKnown && !this.isFormatOutdated;
  }
  // A value that renders back into its text survives a settings change: the text may be in the old
  // format then, and reading it again would misread it. Any other text is read again. The stored
  // text does not say which format wrote it, so this is the only test there is. A write does not
  // pay for it: the check runs before a setting changes, while the old settings still apply.
  // A number outside min/max has no text, and its own text stays as it is, so it counts as faithful.
  // So does the text of a mask that is between two locales: the text is in the old format, and the
  // new one can't judge it.
  private checkUnmaskedValue(): boolean {
    if (this.isUnmaskedValueFaithful === undefined) {
      const text = this.getUnmaskedValueText();
      this.isUnmaskedValueFaithful = text === this.unmaskedText || text === null || this.isTextFormatChanged();
    }
    return this.isUnmaskedValueFaithful;
  }
  public setPropertyValue(name: string, val: any): void {
    this.checkUnmaskedValue();
    super.setPropertyValue(name, val);
  }
  // A text that arrives is in the current format, also in a mask that a locale change did not reach.
  protected onTextArriving(): void { }
  protected isTextFormatChanged(): boolean { return false; }
  // A replaced mask has the same type but maybe other separators, so the text can't be parsed again.
  public copyUnmaskedValue(src: InputMaskBase): void {
    if (!!src.saveMaskedValue !== !!this.saveMaskedValue || !src.checkUnmaskedValue()) return;
    this.unmaskedText = src.unmaskedText;
    this.unmaskedValueCore = src.unmaskedValueCore;
    this.isUnmaskedValueFaithful = true;
    this.isUnmaskedValueKept = src.isUnmaskedValueKept;
  }
  // The survey can bring its own formats, so what a mask without one resolves is provisional.
  protected get isFormatKnown(): boolean {
    return !!this.getSurvey();
  }
  // A composite hands its value to a nested question before that question reaches the survey,
  // while the mask can already see the survey. A text read then is read again after the rebuild.
  protected get isFormatOutdated(): boolean { return false; }
  // undefined when the mask can't read the text: an invalid date renders as the empty mask, which
  // is no text. null for a number outside min/max.
  private getUnmaskedValueText(): string {
    const val = this.unmaskedValue;
    if (val === undefined || val === null) return undefined;
    const text = this.getMaskedValue(val);
    return text === this.getMaskedValue("") ? undefined : text;
  }
  // The text the input displays for the kept value. What the mask cannot render stays as it is.
  public getKeptValueText(): string {
    return this.getUnmaskedValueText() || this.getMaskedValueBySaveMode(this.unmaskedText);
  }
  // Regenerates the saved text from the kept value. The new text is not parsed back when it arrives.
  protected updateSavedText(state: IMaskLocaleChange): void {
    if (!state || !this.saveMaskedValue) return;
    const text = this.getUnmaskedValueText();
    if (!text) return;
    state.value = text;
    this.unmaskedText = text;
  }
  protected onPropertyValueChanged(name: string, oldValue: any, newValue: any): void {
    super.onPropertyValueChanged(name, oldValue, newValue);
    if (name === "saveMaskedValue" || this.isUnmaskedValueFaithful === false) {
      this.isUnmaskedValueKept = false;
      if (this.unmaskedText !== undefined) {
        this.updateUnmaskedValue(this.unmaskedText);
      }
    }
  }

  public get owner(): ISurveyImpl { return this.ownerValue; }
  // Attaching the mask to another owner may change every resolved format default even when the
  // locale name does not: the new survey can carry its own format overrides.
  public set owner(val: ISurveyImpl) {
    this.ownerValue = val;
    this.clearFormatValueCache();
  }

  // Indicates that the displayed masked value depends on the survey locale.
  public get isLocaleDependent(): boolean { return false; }
  // Called when the question reaches its survey. Returns true if the mask dropped a state that it
  // built before it knew the survey, so the question renders its input anew.
  public updateFormatFromSurvey(): boolean { return false; }
  // Rebuilds the locale dependent state of the mask. A locale dependent mask updates the passed
  // state with the text to display and the value to store.
  public localeChanged(state?: IMaskLocaleChange): void {
    super.localeChanged();
    this.clearFormatValueCache();
  }

  public getSurvey(live: boolean = false): ISurvey {
    return this.owner?.getSurvey();
  }

  // The locale whose formats the mask follows: the survey's format locale, then the mask's own
  // locale owner, then the currently selected one. The survey may be a stub without the method.
  protected get formatLocale(): string {
    const survey = this.getSurvey();
    const res = !!survey && !!survey.getFormatLocale ? survey.getFormatLocale() : this.getLocale();
    return res || surveyLocalization.currentLocale || surveyLocalization.defaultLocale;
  }
  // The single seam every mask asks for a format default through. Public because the serializer
  // defaultFunc closures call it on a typed instance from outside the class body.
  public getFormatValue(field: keyof ILocaleData, isValid?: (value: string) => boolean): string {
    const locale = this.formatLocale || "";
    if (this.formatValues === undefined || this.formatValuesLocale !== locale) {
      this.formatValues = {};
      this.formatValuesLocale = locale;
    }
    // a read per input character walks this, so a hit must cost no more than the lookup
    if (field in this.formatValues) return this.formatValues[field];
    let res = this.getSurveyFormatValue(field, isValid);
    if (res === undefined) {
      res = getLocaleDataValue(locale, field, isValid);
    }
    this.formatValues[field] = res;
    return res;
  }
  // An override authored in the survey's regional format outranks the curated locale data and
  // passes the same validator, so a broken override falls through to the table instead of
  // breaking the mask. The survey may be a stub without the method.
  private getSurveyFormatValue(field: keyof ILocaleData, isValid?: (value: string) => boolean): string {
    const survey = this.getSurvey();
    if (!survey || !survey.getRegionalFormatValue) return undefined;
    const res = survey.getRegionalFormatValue(field);
    if (res === undefined || res === null) return undefined;
    return !isValid || isValid(res) ? res : undefined;
  }
  protected clearFormatValueCache(): void {
    this.formatValues = undefined;
    this.formatValuesLocale = undefined;
  }

  // Stores an assignment even when it equals the currently resolved default: with a locale
  // dependent default the two are different things and only an explicit value survives a locale
  // change. Base.setPropertyValue compares against the resolved value and would drop it.
  protected setExplicitPropertyValue(name: string, val: any): void {
    if (this.isDisposed) return;
    if (!this.isLoadingFromJson) {
      const prop = this.getPropertyByName(name);
      if (!!prop) {
        val = prop.settingValue(this, val);
      }
    }
    if (val === this.getPropertyValueWithoutDefault(name)) return;
    this.checkUnmaskedValue();
    const oldValue = this.getPropertyValue(name);
    this.setPropertyValueDirectly(name, val);
    const newValue = this.getPropertyValue(name);
    if (!this.isTwoValueEquals(oldValue, newValue)) {
      this.propertyValueChanged(name, oldValue, newValue);
    }
  }
  // The stored value, or undefined when the property inherits its default.
  public getExplicitPropertyValue(name: string): any {
    return this.getPropertyValueWithoutDefault(name);
  }

  public getType(): string {
    return "masksettings";
  }

  public setData(json: any): void {
    const properties = Serializer.getProperties(this.getType());
    properties.forEach(property => {
      // an omitted key leaves the property unset instead of storing today's default: a locale
      // dependent default must keep resolving on every read, not freeze at deserialization time
      if (property.name !== "saveMaskedValue") {
        (this as any)[property.name] = json[property.name];
      }
    });
    // last: it makes the mask read the saved text, which needs the rest of the settings
    this.saveMaskedValue = json.saveMaskedValue;
  }
  public getData(): any {
    const res: any = {};
    const properties = Serializer.getProperties(this.getType());
    properties.forEach(property => {
      // getSerializableValue does not check this itself - JsonObject.valueToJson does - and an
      // obsolete property kept for old JSONs (the currency mask's prefix) must not be written
      if (!property.isPropertySerializable(this)) return;
      // the same routine Base.toJSON() uses, so that this path and survey.toJSON() agree on
      // computed defaults and on onSerializeValue
      const value = property.getSerializableValue(this);
      if (value !== undefined) {
        res[property.name] = value;
      }
    });

    return res;
  }

  public processInput(args: ITextInputParams): IMaskedInputResult {
    return { value: args.prevValue, caretPosition: args.selectionEnd, cancelPreventDefault: false };
  }

  public getUnmaskedValue(src: string): any { return src; }
  public getMaskedValue(src: any): string { return src; }
  // Only the pattern and datetime masks render a hint of unfilled positions. The input element
  // adapter displays the filled part in the element and renders the hint separately, so it needs
  // to split a masked text and to restore the whole text from the filled part.
  public hasMaskHint(): boolean { return false; }
  public getMaskedTextParts(text: string): IMaskedTextParts {
    return { text: text, hint: "" };
  }
  public getFullMaskedText(text: string): string { return text; }
  // A mask whose filled part is empty still accepts input at its first editable slot.
  public getFirstEditablePosition(): number { return 0; }
  // The hint starts where a left-to-right text ends, so it can't follow a right-aligned text.
  public canShowMaskHint(textAlignment: "left" | "right" | "auto"): boolean {
    if (!this.hasMaskHint() || this.getInputDirection() !== "ltr") return false;
    const alignment = textAlignment !== "auto" ? textAlignment : this.getTextAlignment();
    return alignment !== "right";
  }
  // The parts of a masked text an element with the given alignment displays: the element shows
  // the filled part, and the hint is rendered after it.
  // An author's placeholder stays until a slot is filled. The empty mask is not a hint over it.
  public getDisplayedTextParts(text: string, textAlignment: "left" | "right" | "auto", hasPlaceholder: boolean): IMaskedTextParts {
    if (typeof text !== "string" || !this.canShowMaskHint(textAlignment)) return { text: text, hint: "" };
    const parts = this.getMaskedTextParts(text);
    if (hasPlaceholder && !parts.text) return { text: "", hint: "" };
    return parts;
  }
  // A finished entry that the mask can parse but rejects (a number outside min/max). It is not
  // an entry in progress: the question drops it rather than keeping the text as incomplete.
  public isValueOutOfRange(src: string): boolean { return false; }
  // Returns the string to display in the input for a stored model value.
  // When saveMaskedValue is enabled the stored value is already masked, so it is returned as is.
  // An empty value has no masked text of its own: both save modes display the empty mask.
  public getMaskedValueBySaveMode(src: any): string {
    const isEmpty = src === undefined || src === null || src === "";
    return this.saveMaskedValue && !isEmpty ? src : this.getMaskedValue(src);
  }
  public getTextAlignment(): "left" | "right" | "auto" { return "auto"; }
  // "ltr": the masked text is a structured sequence whose field order is defined by the mask, so the
  // question renders it as a left-to-right run whatever the survey direction. "auto": leave the
  // paragraph direction alone. The base (no mask) has no opinion.
  public getInputDirection(): "ltr" | "auto" { return "auto"; }
  // The text a mask renders by itself, apart from what the respondent types: literals, separators,
  // affixes, placeholder symbols. Masks that own such text override this.
  protected getLiteralText(): string { return ""; }
  // Shared rule for every structured mask: a left-to-right run, unless the mask's own literal text is
  // strong right-to-left, in which case the natural bidi rendering is already the readable one.
  protected getInputDirectionByLiterals(): "ltr" | "auto" {
    return hasStrongRtlText(this.getLiteralText()) ? "auto" : "ltr";
  }

  public getTypeForExpressions(): string {
    return "text";
  }
}

Serializer.addClass(
  "masksettings",
  [
    {
      name: "saveMaskedValue:boolean",
      visibleIf: function (obj: any) {
        if (!obj) return false;
        return obj.getType() !== "masksettings";
      },
    },
  ],
  function () {
    return new InputMaskBase();
  }
);