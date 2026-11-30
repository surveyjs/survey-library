import type { ChangedKeys } from "./conditions/conditionProcessValue";
import { ItemValue } from "./itemvalue";
import { Question, QuestionValueType, getScalarValueType, IVerifyDataContext } from "./question";
import type { ISelectQuestion } from "./question_baseselect";
import { Serializer } from "./jsonobject";
import { property } from "./decorators";
import { QuestionFactory } from "./questionfactory";
import { ILocalizableOwner, LocalizableString } from "./localizablestring";
import { settings } from "./settings";
import { KeySequenceBuffer } from "./utils/key-sequence-buffer";
import { getLocaleString } from "./surveyStrings";
import { toCssClasses } from "./utils/cssClassBuilder";
import { updateListCssValues } from "./utils/dom-utils";
import { DropdownListModel } from "./dropdownListModel";
import { dropdownQuestionMixin } from "./dropdownRenderState";
import { SurveyModel } from "./survey";
import { advanceKeyboardHints, IKeyboardHintData } from "./keyboard-hints";
import { ISurveyImpl } from "./base-interfaces";
import { IsTouch } from "./utils/devices";
import { getColorFromProperty } from "./utils/utils";
import { getRGBaColor } from "./utils/color";
import { ITheme } from "./themes";
import { DomDocumentHelper } from "./global_variables_utils";
import { RendererFactory } from "./rendererFactory";
import { HashTable } from "./helpers";
import { Base } from "./base";

const RGBA_BLACK = "rgba(0, 0, 0, 1)";

function getRGBColor(themeVariables: any, colorName: string, varName: string, rootElement: HTMLElement): number[] | null {
  let str: string = !!themeVariables && themeVariables[colorName] as any;
  const fallback = getColorFromProperty(varName, rootElement);
  if (!str) str = fallback;
  if (!str) return null;

  let rgbaStr = getRGBaColor(str);
  if (rgbaStr === RGBA_BLACK && fallback) {
    const second = getRGBaColor(fallback);
    if (second) rgbaStr = second;
  }

  if (!rgbaStr || !rgbaStr.startsWith("rgba")) return null;
  return rgbaStr.substring(5, rgbaStr.length - 1).split(",").map(c => +(c.trim()));
}
interface IRatingItemOwner extends ILocalizableOwner {
  getItemStyle(item: RatingItem): any;
  getItemClass(item: RatingItem): string;
  getDescription(item: RatingItem): LocalizableString;
  getLocTextForItem(item: RatingItem): LocalizableString;
}

export class RatingItem extends ItemValue {
  constructor(value: any, text?: string) {
    super(value, text);
  }

  public getType(): string {
    return "ratingitem";
  }
  private get ratingOwner(): IRatingItemOwner { return this.locOwner as IRatingItemOwner; }

  @property({ defaultValue: "" }) highlight: "none" | "highlighted" | "unhighlighted";

  public get style(): any {
    return this.getPropertyValue("style", undefined, () => this.ratingOwner?.getItemStyle(this));
  }

  public get className(): string {
    return this.getPropertyValue("className", undefined, () => this.ratingOwner?.getItemClass(this));
  }

  protected onPropertyValueChanged(name: string, oldValue: any, newValue: any): void {
    super.onPropertyValueChanged(name, oldValue, newValue);
    if (["style", "className"].indexOf(name) === -1) {
      this.resetVisuals();
    }
  }

  public resetVisuals(): void {
    this.resetPropertyValue("style");
    this.resetPropertyValue("className");
  }

  public get description(): LocalizableString {
    return this.ratingOwner?.getDescription(this);
  }

  public getLocText(): LocalizableString {
    return this.ratingOwner?.getLocTextForItem(this) || super.getLocText();
  }
}

function isRatingItemEnabled(item: ItemValue): boolean {
  return !!item && item.isEnabled !== false;
}

function parseRatingShortcutNumber(val: any): number {
  const num = parseFloat(val);
  return isNaN(num) ? NaN : num;
}

export function ratingDigitShortcutHasPrefix(items: Array<ItemValue>, digit: string): boolean {
  if (!digit || digit === "0" || !Array.isArray(items)) return false;
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (!isRatingItemEnabled(item)) continue;
    const num = parseRatingShortcutNumber(item.value);
    if (isNaN(num)) continue;
    const str = String(num);
    if (str.length > 1 && str.indexOf(digit) === 0) return true;
  }
  return false;
}

export function getRatingItemByDigitShortcut(items: Array<ItemValue>, digits: string): ItemValue {
  if (!digits || !Array.isArray(items) || items.length === 0) return undefined;
  const num = parseRatingShortcutNumber(digits);
  if (!isNaN(num)) {
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const itemNum = parseRatingShortcutNumber(item.value);
      if (!isNaN(itemNum) && itemNum === num) {
        return isRatingItemEnabled(item) ? item : undefined;
      }
    }
  }
  if (digits.length === 1 && digits !== "0") {
    const index = parseInt(digits, 10) - 1;
    if (index >= 0 && index < items.length) {
      const item = items[index];
      return isRatingItemEnabled(item) ? item : undefined;
    }
  }
  return undefined;
}

/**
 * A class that describes the Rating Scale question type.
 *
 * [View Demo](https://surveyjs.io/form-library/examples/rating-scale/ (linkStyle))
 */
export class QuestionRatingModel extends dropdownQuestionMixin(Question) implements IRatingItemOwner, ISelectQuestion {
  constructor(name: string) {
    super(name);

    this.createItemValues("rateValues");
  }
  private resetItemsVisuals() {
    const items = this.getPropertyValue("visibleChoices");
    if (Array.isArray(items)) {
      items.forEach(item => item.resetVisuals());
    }
  }
  protected onPropertyValueChanged(name: string, oldValue: any, newValue: any): void {
    super.onPropertyValueChanged(name, oldValue, newValue);
    if (name === "rateValues") {
      this.executeOnSyncPropertiesChanged(() => {
        this.autoGenerate = this.rateValues.length == 0;
        this.setIconsToRateValues();
        this.resetRenderedItems();
      });
    }
    if (name === "autoGenerate") {
      this.executeOnSyncPropertiesChanged(() => {
        if (!this.autoGenerate && this.rateValues.length === 0) {
          this.setArray("rateValues", this.rateValues, this.visibleRateValues, false, false);
        }
        if (this.autoGenerate) {
          this.rateValues.splice(0, this.rateValues.length);
          this.updateRateMax();
        }
        this.resetRenderedItems();
      });
    }
    if (name === "rateCount") {
      this.executeOnSyncPropertiesChanged(() => {
        if (!this.useRateValues()) {
          this.rateMax = this.rateMin + this.rateStep * (this.rateCount - 1);
        } else {
          if (this.rateCount < this.rateValues.length) {
            if (this.rateCount >= 10 && this.rateType == "smileys") return;
            this.rateValues.splice(this.rateCount, this.rateValues.length - this.rateCount);
          } else {
            for (let i = this.rateValues.length; i < this.rateCount; i++) {
              this.rateValues.push(new RatingItem(getLocaleString("choices_Item") + (i + 1)));
            }
          }
        }
      });
    }
    const updateRateCountProps = ["rateMin", "rateMax", "rateStep", "rateValues"];
    if (updateRateCountProps.indexOf(name) > -1) {
      this.executeOnSyncPropertiesChanged(() => this.updateRateCount());
    }
    const resetItemsVisualProps = ["cssClassesValue", "isReadOnly", "isVisible", "errors", "value"];
    if (resetItemsVisualProps.indexOf(name) > -1) {
      this.resetItemsVisuals();
    }
    const resetReadOnlyTextProps = ["value", "renderAs", "placeholder", "choices", "visibleChoices"];
    if (resetReadOnlyTextProps.indexOf(name) > -1) {
      this.resetReadOnlyText();
    }
    // The extreme items show a description only while it renders text (hasMin/MaxRateDescription)
    const resetItemsProps = (["rateMin", "rateMax",
      "minRateDescription", "maxRateDescription", "hasMinRateDescription", "hasMaxRateDescription",
      "rateStep", "displayRateDescriptionsAsExtremeItems",
      "rateType", "rateValues"]);
    if (resetItemsProps.indexOf(name) > -1) {
      if (name === "rateType" || name === "rateValues") {
        this.setIconsToRateValues();
      }
      this.resetRenderedItems();
      if (name === "rateType") {
        this.updateRateCount();
      }
    }
    if (name === "rateColorMode" || name === "scaleColorMode") {
      this.updateColors((this.survey as SurveyModel).themeVariables);
    }
    if (name === "displayMode") {
      this.updateRenderAsBasedOnDisplayMode(false);
    }
  }
  private setIconsToRateValues() {
    if (this.rateType == "smileys") {
      this.rateValues.map(item => item.icon = this.getItemSmiley(item));
    }
  }

  public locStrsChanged(changes?: ChangedKeys): void {
    super.locStrsChanged(changes);
    this.resetReadOnlyText();
    this.dropdownListModelValue?.locStrsChanged(changes);
  }
  endLoadingFromJson() {
    super.endLoadingFromJson();
    if (this.jsonObj.rateMin !== undefined && this.jsonObj.rateCount !== undefined && this.jsonObj.rateMax === undefined) {
      this.updateRateMax();
    }
    if (this.jsonObj.rateMax !== undefined && this.jsonObj.rateCount !== undefined && this.jsonObj.rateMin === undefined) {
      this.updateRateMin();
    }
    if (this.jsonObj.autoGenerate === undefined && this.jsonObj.rateValues !== undefined)this.autoGenerate = !this.jsonObj.rateValues.length;
    if (this.autoGenerate && this.rateMin > this.rateMax) {
      // JSON can contain rateMin > rateMax (onSettingValue is skipped on loading). Collapse the scale to a single rate value.
      this.setPropertyValueDirectly("rateMin", this.rateMax);
    }
    this.updateRateCount();
    this.setIconsToRateValues();
  }
  private useRateValues() {
    return !!this.rateValues.length && !this.autoGenerate;
  }
  private updateRateMax() {
    this.rateMax = this.rateMin + this.rateStep * (this.rateCount - 1);
  }
  private updateRateMin() {
    this.rateMin = this.rateMax - this.rateStep * (this.rateCount - 1);
  }
  private updateRateCount() {
    let newCount = 0;
    if (this.useRateValues()) {
      newCount = this.rateValues.length;
    } else {
      newCount = Math.trunc((this.rateMax - this.rateMin) / (this.rateStep || 1)) + 1;
    }
    if (newCount > 10 && this.rateType == "smileys") {
      newCount = 10;
    }
    this.rateCount = newCount;
    if (this.rateValues.length > newCount)this.rateValues.splice(newCount, this.rateValues.length - newCount);
  }

  @property({ defaultValue: false }) inputHasValue: boolean;

  public get showSelectedItemLocText(): boolean {
    return !this.readOnly && !this.inputHasValue && !!this.selectedItemLocText;
  }
  public get selectedItemLocText(): LocalizableString {
    return !this.readOnly && this.visibleRateValues.filter(v => v.value == this.value)[0]?.locText;
  }

  @property() autoGenerate: boolean;

  /**
   * A list of rate values.
   *
   * This property accepts an array of objects with the following structure:
   *
   * ```js
   * {
   *   "value": any, // A value to be saved in survey results
   *   "text": string, // A display text. This property supports Markdown. When `text` is undefined, `value` is used.
   *   "customProperty": any // Any property that you find useful.
   * }
   * ```
   *
   * If you add custom properties, refer to the following help topic to learn how to serialize them into JSON: [Add Custom Properties to Property Grid](https://surveyjs.io/survey-creator/documentation/property-grid#add-custom-properties-to-the-property-grid).
   *
   * To enable Markdown support for the `text` property, implement Markdown-to-HTML conversion in the [onTextMarkdown](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#onTextMarkdown) event handler. For an example, refer to the following demo: [Convert Markdown to HTML with markdown-it](https://surveyjs.io/form-library/examples/edit-survey-questions-markdown/).
   *
   * If you need to specify only the `value` property, you can set the `rateValues` property to an array of numbers, for example, `[ 3, 6, 10 ]`. These values are both saved in survey results and used as display text.
   *
   * If you do not specify the `rateValues` property, rate values are generated automatically based upon the [`rateMin`](https://surveyjs.io/form-library/documentation/api-reference/rating-scale-question-model#rateMin), [`rateMax`](https://surveyjs.io/form-library/documentation/api-reference/rating-scale-question-model#rateMax), [`rateStep`](https://surveyjs.io/form-library/documentation/api-reference/rating-scale-question-model#rateStep), and [`rateCount`](https://surveyjs.io/form-library/documentation/api-reference/rating-scale-question-model#rateCount) property values.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/rating-scale/ (linkStyle))
   */
  @property() rateValues: Array<any>;
  public selectItem(item: ItemValue): void {
    if (!this.isReadOnly && !!item) {
      this.value = item.value;
    }
  }
  /**
   * Specifies the first rate value in the generated sequence of rate values. Applies if the [`rateValues`](https://surveyjs.io/form-library/documentation/api-reference/rating-scale-question-model#rateValues) array is empty.
   *
   * Default value: 1
   *
   * [View Demo](https://surveyjs.io/form-library/examples/rating-scale/ (linkStyle))
   * @see rateMax
   * @see rateStep
   * @see rateCount
   */
  @property() rateMin: number;
  /**
   * Specifies the last rate value in the generated sequence of rate values. Applies if the [`rateValues`](https://surveyjs.io/form-library/documentation/api-reference/rating-scale-question-model#rateValues) array is empty.
   *
   * Default value: 5
   *
   * [View Demo](https://surveyjs.io/form-library/examples/rating-scale/ (linkStyle))
   * @see rateMin
   * @see rateStep
   * @see rateCount
   */
  @property() rateMax: number;
  /**
   * Specifies a step with which to generate rate values. Applies if the [`rateValues`](https://surveyjs.io/form-library/documentation/api-reference/rating-scale-question-model#rateValues) array is empty.
   *
   * Default value: 1
   *
   * [View Demo](https://surveyjs.io/form-library/examples/rating-scale/ (linkStyle))
   * @see rateMin
   * @see rateMax
   * @see rateCount
   */
  @property() rateStep: number;
  /**
   * Specifies the number of rate values you want to generate. Applies if the [`rateValues`](https://surveyjs.io/form-library/documentation/api-reference/rating-scale-question-model#rateValues) array is empty.
   *
   * Set the [`rateMin`](https://surveyjs.io/form-library/documentation/api-reference/rating-scale-question-model#rateMin) or [`rateMax`](https://surveyjs.io/form-library/documentation/api-reference/rating-scale-question-model#rateMax) property to specify the first or the last rate value. Use the [`rateStep`](https://surveyjs.io/form-library/documentation/api-reference/rating-scale-question-model#rateStep) property to specify a step with which to generate rate values.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/rating-scale/ (linkStyle))
   */
  @property() rateCount: number;

  private static colorsCalculated: boolean = false;

  private static badColor: Array<number>;
  private static normalColor: Array<number>;
  private static goodColor: Array<number>;

  private static badColorLight: Array<number>;
  private static normalColorLight: Array<number>;
  private static goodColorLight: Array<number>;

  private updateColors(themeVariables: any) {
    if (this.colorMode === "monochrome") return;
    if (!DomDocumentHelper.isAvailable()) return;
    if (QuestionRatingModel.colorsCalculated) return;

    QuestionRatingModel.badColor = getRGBColor(themeVariables, "--sjs2-color-bg-alert-primary", "--sd-rating-bad-color", this.contentElement);
    QuestionRatingModel.normalColor = getRGBColor(themeVariables, "--sjs2-color-bg-warning-primary", "--sd-rating-normal-color", this.contentElement);
    QuestionRatingModel.goodColor = getRGBColor(themeVariables, "--sjs2-color-bg-positive-primary", "--sd-rating-good-color", this.contentElement);
    QuestionRatingModel.badColorLight = getRGBColor(themeVariables, "--sjs2-color-bg-alert-secondary", "--sd-rating-bad-color-light", this.contentElement);
    QuestionRatingModel.normalColorLight = getRGBColor(themeVariables, "--sjs2-color-bg-warning-secondary", "--sd-rating-normal-color-light", this.contentElement);
    QuestionRatingModel.goodColorLight = getRGBColor(themeVariables, "--sjs2-color-bg-positive-secondary", "--sd-rating-good-color-light", this.contentElement);

    this.colorsCalculated = true;
    this.resetRenderedItems();
  }

  protected getDisplayValueCore(keysAsText: boolean, value: any): any {
    if (!this.useRateValues) return super.getDisplayValueCore(keysAsText, value);
    var res = ItemValue.getTextOrHtmlByValue(this.visibleRateValues, value);
    return !!res ? res : value;
  }
  get visibleRateValues(): RatingItem[] {
    return this.visibleChoices;
  }
  public isSelectQuestion(): boolean {
    return true;
  }
  public getValueChoices(): Array<ItemValue> {
    return this.visibleRateValues;
  }
  public get hasUnknownChoices(): boolean {
    return false;
  }
  public isOtherItem(item: ItemValue): boolean {
    return false;
  }
  public isNoneItem(item: ItemValue): boolean {
    return false;
  }
  public getValueType(): QuestionValueType {
    // The generated items are numbers; only authored rateValues can carry another type.
    const items = this.visibleRateValues;
    return items.length > 0 ? getScalarValueType(items[0].value) : "number";
  }
  protected supportEmptyValidation(): boolean { return this.isDropdown; }
  private get isDropdown(): boolean { return this.renderAs === "dropdown"; }
  public itemValuePropertyChanged(item: ItemValue, name: string, oldValue: any, newValue: any): void {
    const reactedProps = ["value", "text", "icon", "visibleIf", "enableIf"];
    if (!this.useRateValues() && reactedProps.indexOf(name) >= 0) {
      this.autoGenerate = false;
    }
    super.itemValuePropertyChanged(item, name, oldValue, newValue);
  }

  protected runConditionCore(properties: HashTable<any>): void {
    super.runConditionCore(properties);
    this.runRateItesmCondition(properties);
  }
  protected runRateItesmCondition(properties: HashTable<any>): void {
    if (!this.useRateValues()) return;
    let isChanged = false;
    if (this.survey?.areInvisibleElementsShowing) {
      this.rateValues.forEach(item => {
        isChanged = isChanged || !item.isVisible;
        item.setIsVisible(item, true);
      });
    } else {
      isChanged = ItemValue.runConditionsForItems(this.rateValues, undefined, undefined, properties, true);
    }
    if (isChanged) {
      this.resetRenderedItems();
      if (!this.isEmpty() && !this.isReadOnly) {
        const item = ItemValue.getItemByValue(this.rateValues, this.value);
        if (item && !item.isVisible) {
          this.clearValue();
        }
      }
    }
  }
  private getRateValuesCore(): Array<RatingItem> {
    const values = !this.useRateValues() ? this.createRateValues() : this.rateValues;
    const items = new Array<RatingItem>();
    values.forEach(item => {
      if (item.isVisible) {
        items.push(item);
      }
    });
    return items;
  }
  private calculateRateValues(): Array<RatingItem> {
    let rateValues = this.getRateValuesCore();
    if (this.rateType == "smileys" && rateValues.length > 10) rateValues = rateValues.slice(0, 10);
    return rateValues;
  }

  public getDescription(e: RatingItem): LocalizableString {
    if (this.isLoadingFromJson || !this.isDropdown) return undefined;
    return this.getExtremeDescription(e);
  }

  private getExtremeDescription(e: RatingItem): LocalizableString {
    const rateValues = this.visibleChoices;
    const idx = rateValues.indexOf(e);
    // A description that renders no text falls back to the rate value
    if (idx == 0) return this.hasMinRateDescription ? this.locMinRateDescription : undefined;
    if (idx == rateValues.length - 1) return this.hasMaxRateDescription ? this.locMaxRateDescription : undefined;
    return undefined;
  }

  public getLocTextForItem(e: RatingItem): LocalizableString {
    if (this.isLoadingFromJson || this.isDropdown || !this.displayRateDescriptionsAsExtremeItems) return undefined;
    return this.getExtremeDescription(e);
  }

  private resetRenderedItems() {
    if (this.autoGenerate) {
      const rateValues = this.createRateValues();
      if (rateValues.length > 0) {
        this.rateMax = rateValues[rateValues.length - 1].value;
      }
    }
    this.resetPropertyValue("visibleChoices");
  }

  /**
   * @deprecated Use `visibleChoices` instead.
   * @hidden
   */
  public get renderedRateItems(): RatingItem[] {
    return this.visibleChoices;
  }
  public get visibleChoices(): RatingItem[] {
    return this.getPropertyValue("visibleChoices", undefined, () => this.calculateRateValues());
  }
  protected updateVisibleChoices(): void {
    this.resetRenderedItems();
  }

  private createRateValues() {
    var res = [];
    var value = this.rateMin;
    var step = this.rateStep;
    while(value <= this.rateMax &&
      res.length < settings.ratingMaximumRateValueCount) {

      let item = new RatingItem(value, "");
      item.locOwner = this;
      item.ownerPropertyName = "rateValues";
      res.push(item);
      value = this.correctValue(value + step, step);
    }
    return res;
  }

  private correctValue(value: number, step: number): number {
    if (!value) return value;
    if (Math.round(value) == value) return value;
    var fr = 0;
    while(Math.round(step) != step) {
      step *= 10;
      fr++;
    }
    return parseFloat(value.toFixed(fr));
  }
  public getType(): string {
    return "rating";
  }
  public supportsKeyboardHints(): boolean {
    return this.displayMode !== "dropdown";
  }
  protected getKeyboardHintsCore(): IKeyboardHintData[] {
    return this.isDropdown ? [] : advanceKeyboardHints(this);
  }
  protected getAllChildren(): Base[] {
    return [
      ...super.getAllChildren(),
      ...this.rateValues
    ];
  }

  protected getItemValueType() {
    return "ratingitem";
  }
  protected getFirstInputElementId(): string {
    return this.inputId + "_0";
  }
  public getInputId(index: number): string {
    return this.inputId + "_" + index;
  }
  private isEnterKey: boolean;
  private digitKeys: KeySequenceBuffer = new KeySequenceBuffer();
  supportAutoAdvance(): boolean {
    return this.isMouseDown === true || this.isDropdown || this.isEnterKey === true;
  }
  public onKeyDown(event: any): void {
    const digit = this.getDigitFromEvent(event);
    if (digit !== undefined) {
      this.handleDigitShortcut(digit, event);
      return;
    }
    this.resetDigitShortcut();
    if (event.key !== "Enter" && event.keyCode !== 13) return;
    if (this.isReadOnlyAttr || this.isDesignMode) return;
    const raw = event.target?.value;
    if (raw === undefined || raw === null || raw === "") return;
    event.preventDefault();
    this.commitRatingValue(raw);
  }
  private getDigitFromEvent(event: any): string {
    if (!event || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return undefined;
    if (event.keyCode === 229 || event.isComposing) return undefined;
    const key = event.key;
    if (typeof key === "string" && key.length === 1 && key >= "0" && key <= "9") return key;
    return undefined;
  }
  private isDigitShortcutTargetBlocked(target: any): boolean {
    if (!target) return false;
    const tag = (target.tagName || target.nodeName || "").toString().toLowerCase();
    if (tag === "textarea" || tag === "select") return true;
    if (tag === "input") {
      const type = (target.type || "text").toString().toLowerCase();
      if (type === "radio" || type === "checkbox" || type === "button" || type === "submit" || type === "reset" || type === "hidden") {
        return false;
      }
      return true;
    }
    if (target.isContentEditable) return true;
    return false;
  }
  private canHandleDigitShortcut(event: any): boolean {
    if (this.isReadOnlyAttr || this.isDesignMode || this.isDropdown) return false;
    if (this.dropdownListModelValue?.popupModel?.isVisible) return false;
    if (this.visibleChoices.length === 0) return false;
    if (this.isDigitShortcutTargetBlocked(event?.target)) return false;
    const target = event?.target;
    if (this.contentElement && target && target.nodeType && typeof this.contentElement.contains === "function" && !this.contentElement.contains(target)) {
      return false;
    }
    return true;
  }
  private handleDigitShortcut(digit: string, event: any): void {
    if (!this.canHandleDigitShortcut(event)) {
      this.resetDigitShortcut();
      return;
    }
    const items = this.visibleChoices;
    if (this.digitKeys.text) {
      const digits = this.digitKeys.append(digit);
      this.digitKeys.reset();
      const twoDigitItem = getRatingItemByDigitShortcut(items, digits);
      if (twoDigitItem) {
        this.applyDigitShortcut(twoDigitItem, event);
        return;
      }
      const firstItem = getRatingItemByDigitShortcut(items, digits.charAt(0));
      if (firstItem) {
        this.applyDigitShortcut(firstItem, event);
      }
      return;
    }
    if (ratingDigitShortcutHasPrefix(items, digit)) {
      this.digitKeys.append(digit);
      this.digitKeys.waitAndApply((pending) => {
        if (this.isDisposed || !pending) return;
        const item = getRatingItemByDigitShortcut(this.visibleChoices, pending);
        if (item) {
          this.applyDigitShortcut(item);
        }
      }, settings.keyboardInputTimeout);
      return;
    }
    const item = getRatingItemByDigitShortcut(items, digit);
    if (!item) return;
    this.applyDigitShortcut(item, event);
  }
  private applyDigitShortcut(item: ItemValue, event?: any): void {
    if (event) {
      if (event.preventDefault) event.preventDefault();
      if (event.stopPropagation) event.stopPropagation();
    }
    this.commitRatingValue(item.value);
    this.focusRateItem(item);
  }
  private commitRatingValue(val: any): void {
    this.isEnterKey = true;
    const prevValue = this.value;
    this.value = val;
    if (prevValue === this.value && !this.isEmpty()) {
      const survey = this.survey as SurveyModel;
      survey?.tryGoNextPageAutomatic(this.getValueName());
    }
    this.isEnterKey = false;
  }
  private focusRateItem(item: ItemValue): void {
    const index = this.visibleChoices.indexOf(item as RatingItem);
    if (index < 0) return;
    const id = this.getInputId(index);
    const selector = "#" + (typeof CSS !== "undefined" && CSS.escape ? CSS.escape(id) : id);
    const roots = [this.contentElement, this.getWrapperElement(), (this.survey as SurveyModel)?.rootElement];
    let el: HTMLElement = undefined;
    for (let i = 0; i < roots.length; i++) {
      const root = roots[i];
      if (root && typeof root.querySelector === "function") {
        el = root.querySelector(selector);
        if (el) break;
      }
    }
    if (el && typeof el.focus === "function") {
      el.focus({ preventScroll: true });
    }
  }
  private resetDigitShortcut(): void {
    this.digitKeys.reset();
  }
  public supportOther(): boolean {
    return false;
  }
  protected getPlainDataCalculatedValue(propName: string): any {
    const res = super.getPlainDataCalculatedValue(propName);
    if (res !== undefined || !this.useRateValues || this.isEmpty()) return res;
    const item = <any>ItemValue.getItemByValue(this.visibleRateValues, this.value);
    return item ? item[propName] : undefined;
  }
  /**
   * Specifies a description for the minimum (first) rate value.
   * @see rateDescriptionLocation
   * @see displayRateDescriptionsAsExtremeItems
   * @see rateValues
   * @see rateMin
   */
  @property({ localizable: { markdown: true } }) minRateDescription: string;
  /**
   * Specifies a description for the maximum (last) rate value.
   * @see rateDescriptionLocation
   * @see displayRateDescriptionsAsExtremeItems
   * @see rateValues
   * @see rateMax
   */
  @property({ localizable: { markdown: true } }) maxRateDescription: string;
  public get hasMinRateDescription(): boolean {
    return this.getPropertyValue("hasMinRateDescription", undefined, () => this.calcHasMinRateDescription());
  }
  public get hasMaxRateDescription(): boolean {
    return this.getPropertyValue("hasMaxRateDescription", undefined, () => this.calcHasMaxRateDescription());
  }
  // The rendered text at runtime: dynamic text that resolves to an empty string shows no description.
  // A designer edits the text itself, so there the text counts.
  private calcHasMinRateDescription(): boolean {
    return this.isDesignMode ? !!this.minRateDescription : !!this.locMinRateDescription.renderedHtml;
  }
  private calcHasMaxRateDescription(): boolean {
    return this.isDesignMode ? !!this.maxRateDescription : !!this.locMaxRateDescription.renderedHtml;
  }
  private resetRateDescriptionFlags(): void {
    this.resetPropertyValue("hasMinRateDescription");
    this.resetPropertyValue("hasMaxRateDescription");
  }
  protected onLocalizableStringRenderedTextChanged(name: string): void {
    super.onLocalizableStringRenderedTextChanged(name);
    if (name === "minRateDescription") {
      this.refreshLazyPropertyValue("hasMinRateDescription", () => this.calcHasMinRateDescription());
    }
    if (name === "maxRateDescription") {
      this.refreshLazyPropertyValue("hasMaxRateDescription", () => this.calcHasMaxRateDescription());
    }
  }
  public localeChanged(): void {
    super.localeChanged();
    this.resetRateDescriptionFlags();
  }
  get hasMinLabel(): boolean {
    if (this.isCompactIconView) return false;
    return !this.displayRateDescriptionsAsExtremeItems && !!this.hasMinRateDescription;
  }
  get hasMaxLabel(): boolean {
    if (this.isCompactIconView) return false;
    return !this.displayRateDescriptionsAsExtremeItems && !!this.hasMaxRateDescription;
  }

  /**
  * Specifies whether to display [`minRateDescription`](https://surveyjs.io/form-library/documentation/api-reference/rating-scale-question-model#minRateDescription) and [`maxRateDescription`](https://surveyjs.io/form-library/documentation/api-reference/rating-scale-question-model#maxRateDescription) values as captions for buttons that correspond to the extreme (first and last) rate values.
  *
  * Default value: `false`
  *
  * If this property is disabled, the `minRateDescription` and `maxRateDescription` values are displayed as plain non-clickable texts.
  *
  * If any of the `minRateDescription` and `maxRateDescription` properties is empty, the corresponding rate value's `value` or `text` is displayed as a button caption.
  * @see rateDescriptionLocation
  * @see rateMin
  * @see rateMax
  * @see rateValues
  */
  @property() displayRateDescriptionsAsExtremeItems: boolean;

  /**
  * Specifies whether to display rate values as buttons or items in a drop-down list.
  *
  * Possible values:
  *
  * - `"buttons"` - Displays rate values as buttons in a row.
  * - `"dropdown"` - Displays rate values as items in a drop-down list.
  * - `"auto"` (default) - Selects between the `"buttons"` and `"dropdown"` modes based on the available width. When the width is insufficient to display buttons, the question displays a dropdown.
  *
  * [View Demo](https://surveyjs.io/form-library/examples/ui-adaptation-modes-for-rating-scale/ (linkStyle))
  * @see rateType
  */
  @property() displayMode: "dropdown" | "buttons" | "auto";
  private updateRenderAsBasedOnDisplayMode(isOnChange?: boolean): void {
    if (this.isDesignMode) {
      if (isOnChange || this.isDropdown) {
        this.renderAs = "default";
      }
    } else {
      if (isOnChange || this.displayMode !== "auto") {
        this.renderAs = this.displayMode === "dropdown" ? "dropdown" : "default";
      }
    }
  }
  public onSurveyLoad(): void {
    super.onSurveyLoad();
    if (this.isDropdown && this.displayMode === "auto") {
      this.displayMode = "dropdown";
    } else {
      this.updateRenderAsBasedOnDisplayMode();
    }
  }
  /**
  * Specifies the alignment of [`minRateDescription`](https://surveyjs.io/form-library/documentation/api-reference/rating-scale-question-model#minRateDescription) and [`maxRateDescription`](https://surveyjs.io/form-library/documentation/api-reference/rating-scale-question-model#maxRateDescription) texts.
  *
  * Possible values:
  *
  * - `"leftRight"` (default) - Aligns `minRateDescription` to the left of rate values and `maxRateDescription` to their right.
  * - `"top"` - Displays the descriptions above the minimum and maximum rate values.
  * - `"bottom"` - Displays both descriptions below the minimum and maximum rate values.
  * - `"topBottom"` - Displays `minRateDescription` above the minimum rate value and `maxRateDescription` below the maximum rate value.
  * @see displayRateDescriptionsAsExtremeItems
  */
  @property() rateDescriptionLocation: "leftRight" | "top" | "bottom" | "topBottom";

  /**
   * Specifies the visual representation of rate values.
   *
   * Possible values:
   *
   * - `"labels"` (default) - Displays rate values as buttons with labels.
   * - `"stars"` - Displays rate values as stars.
   * - `"smileys"` - Displays rate values as smiley faces.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/rating-scale/ (linkStyle))
   * @see scaleColorMode
   * @see rateColorMode
   * @see displayMode
   */
  @property() rateType: "labels" | "stars" | "smileys";

  public get rateDisplayMode() {
    return this.rateType;
  }
  public set rateDisplayMode(val: "labels" | "stars" | "smileys") {
    this.rateType = val;
  }
  /**
   * Specifies how to colorize the smiley face rating scale. Applies only if [`rateType`](https://surveyjs.io/form-library/documentation/api-reference/rating-scale-question-model#rateType) is `"smileys"`.
   *
   * Possible values:
   *
   * - `"monochrome"` (default) - Displays emojis in monochrome.
   * - `"colored"` - Displays emojis in color.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/rating-scale/ (linkStyle))
   * @see rateColorMode
   */
  @property() scaleColorMode: "monochrome" | "colored";
  /**
   * Specifies how to colorize the selected emoji. Applies only if [`rateType`](https://surveyjs.io/form-library/documentation/api-reference/rating-scale-question-model#rateType) is `"smileys"`.
   *
   * Possible values:
   *
   * - `"default"` - Displays the selected emoji in default survey color.
   * - `"scale"` (default) - Inherits the color from the scale.
   * @see scaleColorMode
   */
  @property() rateColorMode: "default" | "scale";

  public get isStar() {
    return this.rateType == "stars";
  }
  public get isSmiley() {
    return this.rateType == "smileys";
  }
  getDefaultItemComponent(): string {
    if (this.isDropdown) return "sv-rating-dropdown-item";
    if (this.isStar) return "sv-rating-item-star";
    if (this.isSmiley) return "sv-rating-item-smiley";
    return "sv-rating-item";
  }
  /**
   * The name of a component used to render items.
   */
  @property({ getDefaultValue: (obj: QuestionRatingModel) => obj.getDefaultItemComponent() }) itemComponent: string;

  protected valueToData(val: any): any {
    // A rating the respondent cleared with keepEmptyValues on holds null, which is not a number
    if (val === null && this.isKeepingEmptyValues()) return val;
    if (this.useRateValues()) {
      var item = ItemValue.getItemByValue(this.visibleChoices, val);
      return !!item ? item.value : val;
    }
    return !isNaN(val) ? parseFloat(val) : val;
  }
  protected verifyValueCore(val: any, context: IVerifyDataContext): boolean {
    if (!super.verifyValueCore(val, context)) return false;
    // keepIncorrectValues is not read here: clearIncorrectValues() folds it into reportInvalidChoiceValues: false
    // and setData() ignores it.
    if (!context.checks.reportInvalidChoiceValues) return true;
    if (!ItemValue.getItemByValue(this.visibleRateValues, val)) {
      context.addIssue("invalidChoiceValue", undefined, val, this);
    }
    return true;
  }
  public setValueFromClick(value: any) {
    this.resetDigitShortcut();
    if (this.isReadOnlyAttr || this.isEnterKey) return;
    if (this.value === ((typeof (this.value) === "string") ? value : parseFloat(value))) {
      this.clearValueByRespondent(true, false);
    } else {
      this.value = value;
    }
    for (let i: number = 0; i < this.visibleChoices.length; i++) {
      this.visibleChoices[i].highlight = "none";
    }
  }
  public onItemMouseIn(item: RatingItem) {
    if (IsTouch) return;
    if (this.isReadOnly || !item.isEnabled || this.isDesignMode) return;
    let high = true;
    let selected = !this.isEmpty();
    if (this.rateType !== "stars") {
      item.highlight = "highlighted";
      return;
    }
    for (let i: number = 0; i < this.visibleChoices.length; i++) {
      this.visibleChoices[i].highlight = high && !selected && "highlighted" || !high && selected && "unhighlighted" || "none";
      if (this.visibleChoices[i] == item) high = false;
      if (this.visibleChoices[i].value == this.value) selected = false;
    }
  }
  public onItemMouseOut(item: RatingItem) {
    if (IsTouch) return;
    this.visibleChoices.forEach(item => item.highlight = "none");
    this.resetItemsVisuals();
  }

  // Stars and smileys in view mode stay icons, at the same small size matrices use.
  private get isCompactIconView(): boolean {
    return this.isViewMode && (this.isStar || this.isSmiley);
  }
  // Those icons are display-only: their radios must stay out of the tab order.
  public get itemTabIndex(): number | undefined {
    return this.isCompactIconView ? -1 : undefined;
  }
  protected get supportsQuestionView(): boolean {
    return !this.isCompactIconView;
  }
  public getComponentName(): string {
    if (this.isCompactIconView) {
      return RendererFactory.Instance.getRenderer(this.getType(), "default");
    }
    return super.getComponentName();
  }
  public get itemSmallMode() {
    if (this.isSingleInputActive) return false;
    if (this.isCompactIconView) return true;
    return this.inMatrixMode && settings.matrix.rateSize == "small";
  }

  public get ratingRootCss(): string {
    const hasLabel = this.hasMaxLabel || this.hasMinLabel;
    const isWrappable = this.displayMode == "buttons" || (!!this.survey && this.survey.isDesignMode) ||
      (this.displayMode == "auto" && !this.supportResponsiveness());
    return toCssClasses(
      this.cssClasses.root,
      isWrappable && this.cssClasses.rootWrappable,
      hasLabel && this.rateDescriptionLocation == "top" && this.cssClasses.rootLabelsTop,
      hasLabel && this.rateDescriptionLocation == "bottom" && this.cssClasses.rootLabelsBottom,
      hasLabel && this.rateDescriptionLocation == "topBottom" && this.cssClasses.rootLabelsDiagonal,
      this.itemSmallMode && this.rateType != "labels" && this.cssClasses.itemSmall,
      this.isCompactIconView && this.cssClasses.rootView
    );
  }

  public get itemStarIcon(): string {
    return this.itemSmallMode ? "icon-rating-star-small" : "icon-rating-star";
  }
  public get itemStarIconAlt(): string {
    return this.itemStarIcon + "-2";
  }

  public getItemSmiley(item: ItemValue) {
    const icons = ["terrible", "very-poor", "poor", "not-good", "average", "normal", "good", "very-good", "excellent", "perfect"];
    const priority = ["very-good", "not-good", "normal", "good", "average", "excellent", "poor", "perfect", "very-poor", "terrible"];
    const count = this.useRateValues() ? this.rateValues.length : this.rateMax - this.rateMin + 1;
    const selectedPriority = priority.slice(0, count);
    const selectedIcons = icons.filter(i => selectedPriority.indexOf(i) != -1);
    if (!this.useRateValues()) {
      return selectedIcons[item.value - this.rateMin];
    } else {
      return selectedIcons[this.rateValues.indexOf(item)];
    }
  }

  public getItemSmileyIconName(item: ItemValue) {
    return "icon-" + this.getItemSmiley(item);
  }

  public afterRenderQuestionElement(el: HTMLElement): void {
    super.afterRenderQuestionElement(el);
    if (this.renderAs !== "dropdown") {
      this.colorsCalculated = false;
      this.updateColors((this.survey as SurveyModel).themeVariables);
    }
  }

  private getRenderedItemColor(index: number, light: boolean): string {
    let startColor = light ? QuestionRatingModel.badColorLight : QuestionRatingModel.badColor;
    let endColor = light ? QuestionRatingModel.goodColorLight : QuestionRatingModel.goodColor;
    const normalIndex = (this.rateCount - 1) / 2.0;
    const middleColor = light ? QuestionRatingModel.normalColorLight : QuestionRatingModel.normalColor;
    if (index < normalIndex) {
      endColor = middleColor;
    } else {
      startColor = middleColor;
      index -= normalIndex;
    }
    if (!startColor || !endColor) return null;
    const curColor = [0, 0, 0, 0];
    const ratio = normalIndex > 0 ? index / normalIndex : 0;
    for (let i = 0; i < 4; i++) {
      curColor[i] = startColor[i] + (endColor[i] - startColor[i]) * ratio;
      if (i < 3) curColor[i] = Math.trunc(curColor[i]);
    }
    return "rgba(" + curColor[0] + ", " + curColor[1] + ", " + curColor[2] + ", " + curColor[3] + ")";
  }

  public getItemStyle(item: RatingItem) {
    if (this.scaleColorMode === "monochrome" && this.rateColorMode == "default" ||
      this.isPreviewStyle ||
      this.isReadOnlyStyle) return {};
    const index = this.visibleRateValues.indexOf(item);
    const color = this.getRenderedItemColor(index, false);
    const colorLight = item.highlight == "highlighted" && this.scaleColorMode === "colored" && this.getRenderedItemColor(index, true);
    return colorLight ? { "--sd-rating-item-color": color, "--sd-rating-item-color-light": colorLight } : { "--sd-rating-item-color": color };
  }

  public getItemClass(item: RatingItem): string {
    let isSelected = this.value == item.value;
    if (this.isStar) {
      if (!this.useRateValues()) {
        isSelected = this.value >= item.value;
      } else {
        isSelected = this.rateValues.indexOf(this.rateValues.filter(i => i.value == this.value)[0]) >= this.rateValues.indexOf(item);
      }
    }
    const isDisabled = this.isReadOnly || !item.isEnabled;
    const allowHover = !isDisabled && (this.value != item.value) && !(!!this.survey && this.survey.isDesignMode);

    const isHighlighted = this.isStar && item.highlight == "highlighted";
    const isUnhighlighted = this.isStar && item.highlight == "unhighlighted";

    let itemClass = this.cssClasses.item;
    let itemSelectedClass = this.cssClasses.selected;
    let itemDisabledClass = this.cssClasses.itemDisabled;
    let itemReadOnlyClass = this.cssClasses.itemReadOnly;
    let itemPreviewClass = this.cssClasses.itemPreview;
    let itemHoverClass = this.cssClasses.itemHover;
    let itemitemOnErrorClass = this.cssClasses.itemOnError;
    let itemHighlightedClass = null;
    let itemUnhighlightedClass = null;
    let itemScaleColoredClass = null;
    let itemRateColoredClass = null;
    let itemSmallClass = null;

    if (this.isStar) {
      itemClass = this.cssClasses.itemStar;
      itemSelectedClass = this.cssClasses.itemStarSelected;
      itemDisabledClass = this.cssClasses.itemStarDisabled;
      itemReadOnlyClass = this.cssClasses.itemStarReadOnly;
      itemPreviewClass = this.cssClasses.itemStarPreview;
      itemHoverClass = this.cssClasses.itemStarHover;
      itemitemOnErrorClass = this.cssClasses.itemStarOnError;
      itemHighlightedClass = this.cssClasses.itemStarHighlighted;
      itemUnhighlightedClass = this.cssClasses.itemStarUnhighlighted;
      itemSmallClass = this.cssClasses.itemStarSmall;
    }
    if (this.isSmiley) {
      itemClass = this.cssClasses.itemSmiley;
      itemSelectedClass = this.cssClasses.itemSmileySelected;
      itemDisabledClass = this.cssClasses.itemSmileyDisabled;
      itemReadOnlyClass = this.cssClasses.itemSmileyReadOnly;
      itemPreviewClass = this.cssClasses.itemSmileyPreview;
      itemHoverClass = this.cssClasses.itemSmileyHover;
      itemitemOnErrorClass = this.cssClasses.itemSmileyOnError;
      itemHighlightedClass = this.cssClasses.itemSmileyHighlighted;
      itemScaleColoredClass = this.cssClasses.itemSmileyScaleColored;
      itemRateColoredClass = this.cssClasses.itemSmileyRateColored;
      itemSmallClass = this.cssClasses.itemSmileySmall;
    }

    const hasFixedSize =
      !this.isStar &&
      !this.isSmiley &&
      (!this.displayRateDescriptionsAsExtremeItems ||
        this.useRateValues() && item != this.rateValues[0] && item != this.rateValues[this.rateValues.length - 1] ||
        !this.useRateValues() && item.value != this.rateMin && item.value != this.rateMax
      ) &&
      item.locText.calculatedText.length <= 2 &&
      Number.isInteger(Number(item.locText.calculatedText));

    const options: any = { item: item, css: "" };

    options.css = toCssClasses(
      itemClass,
      isSelected && itemSelectedClass,
      this.isDisabledStyle && itemDisabledClass,
      this.isReadOnlyStyle && itemReadOnlyClass,
      this.isPreviewStyle && itemPreviewClass,
      allowHover && itemHoverClass,
      isHighlighted && itemHighlightedClass,
      this.scaleColorMode == "colored" && itemScaleColoredClass,
      this.rateColorMode == "scale" && isSelected && itemRateColoredClass,
      isUnhighlighted && itemUnhighlightedClass,
      this.hasCssError() && itemitemOnErrorClass,
      this.itemSmallMode && itemSmallClass,
      hasFixedSize && this.cssClasses.itemFixedSize
    );

    if (!!this.survey) {
      this.cssCallbacks.updateChoiceItemCss(this, options);
    }

    return options.css;
  }
  //methods for mobile view
  public getControlClass(): string {
    this.isEmpty();
    return toCssClasses(
      this.cssClasses.control,
      this.isEmpty() && this.cssClasses.controlEmpty,
      this.hasCssError() && this.cssClasses.onError,
      this.isDisabledStyle && this.cssClasses.controlDisabled,
      this.isReadOnlyStyle && this.cssClasses.controlReadOnly,
      this.isPreviewStyle && this.cssClasses.controlPreview
    );
  }
  @property({ localizable: { defaultStr: "ratingOptionsCaption" } }) placeholder: string;
  get searchEnabled(): boolean {
    return false;
  }
  public get renderedValue(): any {
    return this.value;
  }
  public set renderedValue(val: any) {
    this.value = val;
  }
  public isItemSelected(item: ItemValue): boolean {
    return item.value == this.value;
  }
  public get readOnlyText(): string {
    return this.locReadOnlyText.calculatedText;
  }
  public get locReadOnlyText(): LocalizableString {
    return this.getOrCreateLocStr("readOnlyText", true, false, (locStr: LocalizableString) => {
      locStr.onGetTextCallback = (): string => {
        return this.displayValue || this.placeholder;
      };
    });
  }
  private resetReadOnlyText(): void {
    // locReadOnlyText creates the string on its first read: until then there is nothing to reset
    if (!this.getLocalizableString("readOnlyText")) return;
    this.resetPropertyValue("readOnlyText");
  }
  public needResponsiveWidth() {
    const rateStep = this.getPropertyValue("rateStep");
    const rateMax = this.getPropertyValue("rateMax");
    const rateMin = this.getPropertyValue("rateMin");
    return this.displayMode != "dropdown" && !!(this.hasMinRateDescription ||
      this.hasMaxRateDescription ||
      (rateStep && (rateMax - rateMin) / rateStep > 9));
  }

  // TODO: return responsiveness after design improvement
  protected supportResponsiveness(): boolean {
    return !this.inMatrixMode;
  }
  protected getCompactRenderAs(): string {
    return (this.displayMode == "buttons") ? "default" : "dropdown";
  }
  protected getDesktopRenderAs(): string {
    return (this.displayMode == "dropdown") ? "dropdown" : "default";
  }

  protected canCreateDropdownListModel(): boolean {
    return this.isDropdown;
  }
  protected createDropdownListModel(): DropdownListModel {
    return new DropdownListModel(this);
  }
  protected onDropdownListModelAssigned(): void {
    this.updateElementCss();
  }
  protected updateCssClasses(res: any, css: any) {
    super.updateCssClasses(res, css);
    updateListCssValues(res, css);
  }
  public themeChanged(theme: ITheme): void {
    this.colorsCalculated = false;
    this.updateColors(theme.cssVariables);
  }
  public setSurveyImpl(value: ISurveyImpl, isLight?: boolean) {
    super.setSurveyImpl(value, isLight);
    if (!this.survey) return;
    this.resetRateDescriptionFlags();
    this.updateColors((this.survey as SurveyModel).themeVariables);
    this.updateRenderAsBasedOnDisplayMode();
  }
  public dispose(): void {
    this.resetDigitShortcut();
    super.dispose();
  }

  //a11y
  public get isNewA11yStructure(): boolean {
    return true;
  }
  public get a11y_input_ariaRole(): string {
    return "radiogroup";
  }
  // EO a11y
}

Serializer.addClass(
  "ratingitem",
  [],
  function (value: any) { return new RatingItem(value, ""); },
  "itemvalue"
);
Serializer.addClass(
  "rating",
  [
    { name: "showCommentArea:switch", visible: true },
    {
      name: "rateType",
      alternativeName: "rateDisplayMode",
      default: "labels",
      choices: ["labels", "stars", "smileys"]
    },
    {
      name: "scaleColorMode",
      default: "monochrome",
      choices: ["monochrome", "colored"],
      visibleIf: function (obj: any) {
        return obj.rateType == "smileys";
      }
    },
    {
      name: "rateColorMode",
      default: "scale",
      choices: ["default", "scale"],
      visibleIf: function (obj: any) {
        return obj.rateType == "smileys" && obj.scaleColorMode == "monochrome";
      }
    },
    {
      name: "autoGenerate",
      default: true,
      choices: [true, false]
    },
    {
      name: "rateCount:number",
      default: 5,
      onSettingValue: (obj: any, val: any): any => {
        // A single-value scale (rateMin equals rateMax) is possible only after loading an invalid JSON.
        if (val < 2) return obj.autoGenerate && obj.rateMin === obj.rateMax ? 1 : 2;
        if (val > settings.ratingMaximumRateValueCount && val > obj.rateValues.length) return settings.ratingMaximumRateValueCount;
        if (val > 10 && obj.rateType == "smileys") return 10;
        return val;
      },
    },
    {
      name: "rateValues:ratingitem[]",
      baseValue: function () {
        return getLocaleString("choices_Item");
      },
      visibleIf: function (obj: any) {
        return !obj.autoGenerate;
      }
    },
    {
      name: "rateMin:number", default: 1,
      onSettingValue: (obj: any, val: any): any => {
        if (obj.rateCount === 1 && val === obj.rateMax) return val;
        return val > obj.rateMax - obj.rateStep ? obj.rateMax - obj.rateStep : val;
      },
      visibleIf: function (obj: any) {
        return !!obj.autoGenerate;
      }
    },
    {
      name: "rateMax:number", default: 5,
      onSettingValue: (obj: any, val: any): any => {
        if (obj.rateCount === 1 && val === obj.rateMin) return val;
        return val < obj.rateMin + obj.rateStep ? obj.rateMin + obj.rateStep : val;
      },
      visibleIf: function (obj: any) {
        return !!obj.autoGenerate;
      }
    },
    {
      name: "rateStep:number", default: 1, minValue: 0.1,
      onSettingValue: (obj: any, val: any): any => {
        if (val <= 0) val = 1;
        if (obj.rateMax > obj.rateMin && val > obj.rateMax - obj.rateMin)
          val = obj.rateMax - obj.rateMin;
        return val;
      },
      visibleIf: function (obj: any) {
        return !!obj.autoGenerate;
      }
    },
    {
      name: "minRateDescription",
      alternativeName: "mininumRateDescription",
      serializationProperty: "locMinRateDescription"
    },
    {
      name: "maxRateDescription",
      alternativeName: "maximumRateDescription",
      serializationProperty: "locMaxRateDescription"
    },
    {
      name: "displayRateDescriptionsAsExtremeItems:boolean",
      default: false,
      visibleIf: function (obj: any) {
        return obj.rateType == "labels";
      }
    },
    {
      name: "rateDescriptionLocation",
      default: "leftRight",
      choices: ["leftRight", "top", "bottom", "topBottom"]
    },
    {
      name: "displayMode",
      default: "auto",
      choices: ["auto", "buttons", "dropdown"]
    },
    { name: "itemComponent", visible: false,
      defaultFunc: (obj: any): any => {
        if (!obj) return "sv-rating-item";
        if (!!obj.getOriginalObj) obj = obj.getOriginalObj();
        return obj.getDefaultItemComponent();
      } }
  ],
  function () {
    return new QuestionRatingModel("");
  },
  "question"
);
QuestionFactory.Instance.registerQuestion("rating", (name) => {
  return new QuestionRatingModel(name);
});
