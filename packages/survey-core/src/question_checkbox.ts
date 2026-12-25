import { Serializer } from "./jsonobject";
import { multiChoiceKeyboardHints, IKeyboardHintData } from "./keyboard-hints";
import { property } from "./decorators";
import { QuestionFactory } from "./questionfactory";
import {
  CHOICE_COMMENT_PROPERTY,
  ChoiceItem,
  isOtherItemValue,
  QuestionCheckboxBase
} from "./question_baseselect";
import { Helpers } from "./helpers";
import { ItemValue } from "./itemvalue";
import { LocalizableString } from "./localizablestring";
import { toCssClasses } from "./utils/cssClassBuilder";
import { IQuestion } from "./base-interfaces";
import { SurveyError } from "./survey-error";
import { CustomError } from "./error";
import { settings } from "./settings";
import { PropertyNameArray } from "./propertyNameArray";
import { QuestionValueType } from "./question";
import { Scope } from "./utils/scope";

// True when no choice but "Other" shows a comment area: the comment of "Other" lives next to the
// question value, any other choice comment needs the object of its selected item. isOtherValue tells
// "Other" apart: the question passes its own (overridable) one.
function isTheOnlyCheckboxComment(choices: Array<any>, isOtherValue: (val: any) => boolean): boolean {
  for (let i = 0; i < choices.length; i++) {
    const ch = choices[i];
    if (!!ch && ch.showCommentArea && !isOtherValue(ch.value)) return false;
  }
  return true;
}
function getCheckboxValuePropertyName(valuePropertyName: string, isTheOnlyComment: boolean): string {
  return valuePropertyName || (!isTheOnlyComment ? "value" : "");
}
/* The fields a checkbox keeps in the object of a selected item: the value under valuePropertyName -
   or under "value" when a choice other than "Other" shows a comment area - and that choice comment
   under commentPropertyValue. Empty when the items stay plain values. The choices may be ItemValues
   or their JSON. Exported so that a tool reading the JSON (survey-core/linter) finds the very fields
   the question writes. */
export function getCheckboxItemFields(valuePropertyName: string, choices: Array<any>): Array<string> {
  const isTheOnlyComment = isTheOnlyCheckboxComment(Array.isArray(choices) ? choices : [], isOtherItemValue);
  const res: Array<string> = [];
  const valueField = getCheckboxValuePropertyName(valuePropertyName, isTheOnlyComment);
  if (valueField) res.push(valueField);
  if (!isTheOnlyComment) res.push(CHOICE_COMMENT_PROPERTY);
  return res;
}

export class CheckboxItem extends ChoiceItem {
  @property() isExclusive: boolean;
  protected getBaseType(): string { return "checkboxitem"; }
  protected onPropertyValueChanged(name: string, oldValue: any, newValue: any): void {
    super.onPropertyValueChanged(name, oldValue, newValue);
    if (name === "showCommentArea" && this.locOwner) {
      (<any>this.locOwner).onItemHasCommentChanged();
    }
  }
}

/**
 * A class that describes the Checkboxes question type.
 *
 * [View Demo](https://surveyjs.io/form-library/examples/questiontype-checkbox/ (linkStyle))
 */
export class QuestionCheckboxModel extends QuestionCheckboxBase {
  private selectAllItemValue: ItemValue;
  private invisibleOldValues: any = {};
  protected defaultSelectedItemValues: Array<ItemValue>;
  protected onPropertyValueChanged(name: string, oldValue: any, newValue: any): void {
    super.onPropertyValueChanged(name, oldValue, newValue);
    if (["showSelectAllItem", "selectAllText"].indexOf(name) > -1) {
      this.onVisibleChoicesChanged();
    }
    if (name === "choices") {
      this.onItemHasCommentChanged();
    }
    if (name === "maxSelectedChoices" || name === "minSelectedChoices") {
      this.filterItems();
    }
  }
  supportElementsInChoice(): boolean { return true; }
  protected getDefaultItemComponent(): string {
    return "survey-checkbox-item";
  }
  public getType(): string {
    return "checkbox";
  }
  public supportsChoiceKeyboardSelection(): boolean {
    return true;
  }
  supportAutoAdvance(): boolean {
    return this.isAutoAdvanceRequested === true;
  }
  public onKeyDown(event: any): void {
    if (this.isAutoAdvanceTextInputTarget(event?.target)) return;
    if (this.canCommitAutoAdvanceOnEnter(event)) {
      this.commitAutoAdvance(event);
    }
  }
  public supportsKeyboardHints(): boolean {
    return true;
  }
  protected getKeyboardHintsCore(): IKeyboardHintData[] {
    return multiChoiceKeyboardHints(this);
  }
  private isAutoAdvanceTextInputTarget(target: any): boolean {
    if (!target) return false;
    const tag = (target.tagName || target.nodeName || "").toString().toLowerCase();
    if (tag === "textarea") return true;
    if (tag !== "input") return false;
    const type = (target.type || "text").toString().toLowerCase();
    return type !== "checkbox" && type !== "radio";
  }
  protected getItemValueType() {
    return "checkboxitem";
  }
  protected onCreating() {
    super.onCreating();
    this.createNewArray("renderedValue");
    this.createNewArray("value");
  }
  /**
   * Specifies a property name used to store selected values.
   *
   * Set this property if you want to store selected values in an array of objects instead of an array of primitive values. For example, if you set `valuePropertyName` to `"car"`, the `value` property will contain an array of objects `[{ car: "Ford" }, { car: "Tesla" }]`, not an array of string values `[ "Ford", "Tesla" ]`.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/merge-question-values/ (linkStyle))
   */
  @property() valuePropertyName: string;
  public getValuePropertyName(): string {
    return getCheckboxValuePropertyName(this.valuePropertyName, this.isTheOnlyComment);
  }
  // The value field and, while a choice other than "Other" shows a comment area, the choice comment.
  public hasValueItemKey(key: string): boolean {
    if (!key) return false;
    return key === this.getValuePropertyName() || (!this.isTheOnlyComment && key === this.commentPropertyValue);
  }
  public getQuestionFromArray(name: string, index: number): IQuestion {
    if (!!name && name === this.getValuePropertyName()) {
      const v = this.value;
      if (Array.isArray(v) && index < v.length) return this;
    }
    return null;
  }
  protected getDependedQuestionsByValueName(isDependOn: boolean): Array<IQuestion> {
    if (isDependOn && !!this.getValuePropertyName()) return [];
    return super.getDependedQuestionsByValueName(isDependOn);
  }
  /**
   * Returns the "Select All" choice item. Use this property to change the item's `value` or `text`.
   * @see showSelectAllItem
   */
  public get selectAllItem(): ItemValue {
    if (!this.selectAllItemValue) {
      this.selectAllItemValue = this.createBuiltInItem("", "selectAllText", "selectAllItemText", (item: ChoiceItem) => {
        item.value = "";
        item.id = "selectall";
      });
    }
    return this.selectAllItemValue;
  }
  /**
   * Gets or sets a caption for the "Select All" choice item.
   * @see showSelectAllItem
   */
  public get selectAllText(): string {
    return this.getLocStringText(this.locSelectAllText);
  }
  public set selectAllText(val: string) {
    this.setLocStringText(this.locSelectAllText, val);
  }
  public get locSelectAllText(): LocalizableString {
    // Not selectAllItem.locText: a tagbox replaces it with the "Deselect all" string while all items are selected
    return this.getLocalizableString("selectAllText") || this.selectAllItem.locText;
  }
  /**
   * Enable this property to display a "Select All" item. When users select it, all other choice options, except [special options](https://surveyjs.io/form-library/examples/create-checkboxes-question-in-javascript/documentation#display-special-choices), also become selected.
   * @see selectAll
   * @see isAllSelected
   * @see separateSpecialChoices
   */
  @property() showSelectAllItem: boolean;

  public get hasSelectAll(): boolean {
    return this.showSelectAllItem;
  }
  public set hasSelectAll(val: boolean) {
    this.showSelectAllItem = val;
  }
  /**
   * Returns `true` if all choice options, except [special options](https://surveyjs.io/form-library/examples/create-checkboxes-question-in-javascript/documentation#display-special-choices), are selected.
   * @see showSelectAllItem
   */
  public get isAllSelected(): boolean {
    return this.allElementsSelected();
  }
  public set isAllSelected(val: boolean) {
    if (val) {
      this.selectAll();
    } else {
      this.unselectAll();
    }
  }
  public toggleSelectAll(): void {
    this.isAllSelected = !this.isAllSelected;
  }
  protected allElementsSelected(): boolean {
    if (this.isNoneItemsSelected()) return false;
    const items = this.getVisibleEnableItems();
    if (items.length === 0) return false;
    const val = this.value;
    if (!val || !Array.isArray(val) || val.length === 0) return false;
    if (val.length < items.length) return false;
    const rVal = this.getPropertyNameArray(val).getValues();
    for (let i = 0; i < items.length; i ++) {
      if (rVal.indexOf(items[i].value) < 0) return false;
    }
    return true;
  }
  private isNoneItemsSelected(): boolean {
    const noneItems = this.getNoneItems();
    for (let i = 0; i < noneItems.length; i ++) {
      if (this.isItemSelected(noneItems[i])) return true;
    }
    return false;
  }
  private getNoneItems(): Array<ItemValue> {
    const res = new Array<ItemValue>();
    this.visibleChoices.forEach((item) => {
      if (this.isNoneItem(item)) {
        res.push(item);
      }
    });
    return res;
  }
  /**
   * Selects all choice options, except [special options](https://surveyjs.io/form-library/examples/create-checkboxes-question-in-javascript/documentation#display-special-choices).
   *
   * To clear selection, call the `clearValue()` method.
   * @see clearValue
   */
  public selectAll(): void {
    this.selectAllCore((item) => item.isEnabled || this.isItemSelected(item));
  }
  public unselectAll(): void {
    this.selectAllCore((item) => !item.isEnabled && this.isItemSelected(item));
  }
  private selectAllCore(func: (item: ItemValue) => boolean): void {
    const val: Array<any> = [];
    const items = this.getVisibleEnableItems(true);
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (func(item)) {
        val.push(item.value);
      }
    }
    this.renderedValue = val;
  }
  public clickItemHandler(item: ItemValue, checked?: boolean): void {
    this.selectItem(item, checked);
  }
  protected applyChoiceKeyboardSelection(item: ItemValue): void {
    this.clickItemHandler(item, !this.isItemSelected(item));
  }
  public selectItem(item: ItemValue, checked?: boolean): void {
    if (this.isReadOnlyAttr || !item) return;
    if (item === this.selectAllItem) {
      if (checked === true || checked === false) {
        this.isAllSelected = checked;
      } else {
        this.toggleSelectAll();
      }
    } else {
      if (this.isNoneItem(item)) {
        this.renderedValue = checked ? [item.value] : [];
      } else {
        const newValue: Array<any> = [].concat(this.renderedValue || []);
        const index = newValue.indexOf(item.value);
        if (checked) {
          if (index < 0) {
            newValue.push(item.value);
          }
        } else {
          if (index > -1) {
            newValue.splice(index, 1);
          }
        }
        this.renderedValue = newValue;
      }
      if (checked) {
        this.onItemSelected(item);
      }
    }
  }
  protected isItemSelectedCore(item: ItemValue): boolean {
    if (item === this.selectAllItem) return this.isAllSelected;
    var val = this.renderedValue;
    if (!val || !Array.isArray(val)) return false;
    for (var i = 0; i < val.length; i++) {
      if (this.isTwoValueEquals(val[i], item.value)) return true;
    }
    return false;
  }
  protected hasUnknownValueItem(val: any, includeOther: boolean = false,
    isFilteredChoices: boolean = true, checkEmptyValue: boolean = false): boolean {
    return super.hasUnknownValueItem(this.getPropertyNameArray([val]).getValue(0), includeOther, isFilteredChoices, checkEmptyValue);
  }
  protected hasUnknownValueItemInChoices(val: any, isFilteredChoices: boolean): boolean {
    return super.hasUnknownValueItemInChoices(this.getPropertyNameArray([val]).getValue(0), isFilteredChoices);
  }
  protected setCommentValueCore(item: ItemValue, newValue: string): void {
    newValue = this.getTrimmedComment(newValue);
    if (this.isOtherItemByValue(item)) {
      super.setCommentValueCore(item, newValue);
    } else {
      this.setCommentPropertyValue(item, newValue);
      const index = this.getItemValIndexByItemValue(item.value);
      if (index > -1) {
        const val = this.createValueCopy();
        const itemVal = val[index];
        if (newValue) {
          itemVal[this.commentPropertyValue] = newValue;
        } else {
          delete itemVal[this.commentPropertyValue];
        }
        this.value = val;
      }
    }
  }
  protected getCommentValueByItem(item: ItemValue): string {
    const index = this.getItemValIndexByItemValue(item.value);
    return index > -1 ? this.value[index][this.commentPropertyValue] : undefined;
  }
  private getItemValIndexByItemValue(itemValue: any): number {
    return this.getPropertyNameArray(this.value).indexOf(itemValue);
  }
  public get isTheOnlyComment(): boolean {
    return this.getPropertyValue("isTheOnlyComment", undefined, () => this.calcIsTheOnlyComment());
  }
  private calcIsTheOnlyComment(): boolean {
    return isTheOnlyCheckboxComment(this.choices, (val: any): boolean => this.isOtherValue(val));
  }
  onItemHasCommentChanged(): void {
    this.resetPropertyValue("isTheOnlyComment");
  }
  private getValueFromReal(val: any): any {
    return this.getPropertyNameArray([]).getNamedValue(val);
  }
  public get isValueArray(): boolean { return true; }
  /**
   * Specifies the maximum number of selected choices.
   *
   * Default value: 0 (unlimited)
   *
   * > This property only limits the number of choice items that can be selected by users. You can select any number of choice items in code, regardless of the `maxSelectedChoices` value.
   *
   * [Ranking Demo](https://surveyjs.io/form-library/examples/select-items-to-rank/ (linkStyle))
   * @see minSelectedChoices
   */
  @property({ onSetting: (val) => val < 0 ? 0 : val }) maxSelectedChoices: number;
  /**
   * Specifies the minimum number of selected choices.
   *
   * Default value: 0 (unlimited)
   *
   * > This property only limits the number of choice items that can be selected by users. You can select any number of choice items in code, regardless of the `minSelectedChoices` value.
   *
   * [Ranking Demo](https://surveyjs.io/form-library/examples/select-items-to-rank/ (linkStyle))
   * @see maxSelectedChoices
   */
  @property({ onSetting: (val) => val < 0 ? 0 : val }) minSelectedChoices: number;
  /**
   * An array of selected choice items. Includes the "Other", "None", "Refuse to answer", and "Don't know" choice items if they are selected, but not "Select All". Items are sorted in the order they were selected.
   * @see visibleChoices
   * @see enabledChoices
   */
  public get selectedChoices(): Array<ItemValue> {
    const val = this.renderedValue as Array<any>;
    const visChoices = this.visibleChoices;
    const selectedItemValues = this.selectedItemValues;

    if (this.isEmpty()) return [];

    const allChoices = !!this.defaultSelectedItemValues ? [].concat(this.defaultSelectedItemValues, visChoices) : visChoices;
    const itemValues = val.map((item) => { return ItemValue.getItemByValue(allChoices, item); }).filter(item => !!item);
    if (!itemValues.length && !selectedItemValues) {
      this.updateSelectedItemValues();
    }

    const validValues = this.validateItemValues(itemValues);
    return validValues;
  }
  public get selectedItems(): Array<ItemValue> { return this.selectedChoices; }
  public get hasFilteredValue(): boolean { return !!this.getValuePropertyName(); }
  public getFilteredValue(isUnwrapped?: boolean): any {
    if (this.hasFilteredValue && (isUnwrapped || !this.valuePropertyName)) return this.renderedValue;
    return super.getFilteredValue(isUnwrapped);
  }
  // As getFilteredValue: the rendered values (without their valuePropertyName, an unknown one as Other),
  // unless the original value is asked. Nothing is written: otherValue stays as it is.
  getExpressionValue(val: any, isOriginalValue?: boolean): any {
    if (!Array.isArray(val) || !this.hasFilteredValue || (isOriginalValue && !!this.valuePropertyName)) return super.getExpressionValue(val, isOriginalValue);
    val = this.convertValueFromObject(val);
    if (this.getStoreOthersAsComment() || !this.showOtherItem) return val;
    const index = this.getRenderedOtherIndex(val);
    if (index < 0) return val;
    const res = val.slice();
    res[index] = this.otherItem.value;
    return res;
  }
  protected getMultipleSelectedItems(): Array<ItemValue> {
    return this.selectedChoices;
  }
  protected validateItemValues(itemValues: Array<ItemValue>): Array<ItemValue> {
    if (!!itemValues.length) return itemValues;

    const selectedItemValues = this.selectedItemValues;
    if (!!selectedItemValues && !!selectedItemValues.length) {
      this.defaultSelectedItemValues = [].concat(selectedItemValues);
      return selectedItemValues;
    }

    const val = this.renderedValue as Array<any>;
    return val.map((item: any) => this.createItemValue(item));
  }
  protected getAnswerCorrectIgnoreOrder(): boolean { return true; }
  protected onCheckForErrors(errors: Array<SurveyError>, isOnValueChanged: boolean, fireCallback: boolean): void {
    super.onCheckForErrors(errors, isOnValueChanged, fireCallback);
    if (isOnValueChanged) return;

    if (this.checkMinSelectedChoicesUnreached()) {
      const minError = new CustomError(
        this.getLocalizationFormatString("minSelectError", this.minSelectedChoices),
        this
      );
      errors.push(minError);
    }
  }
  protected onVisibleChoicesChanged(): void {
    super.onVisibleChoicesChanged();
    this.updateSelectAllItemProps();
  }
  protected onEnableItemCallBack(item: ItemValue): boolean {
    if (!this.shouldCheckMaxSelectedChoices()) return true;
    return this.isItemSelected(item);
  }
  protected onAfterRunItemsEnableCondition(): void {
    this.updateSelectAllItemProps();
    const isEnabled = this.maxSelectedChoices < 1 || this.isOtherSelected || !this.shouldCheckMaxSelectedChoices();
    if (this.showOtherItem) {
      this.otherItem.setIsEnabled(isEnabled);
    }
  }
  private updateSelectAllItemProps(): void {
    if (!this.showSelectAllItem) return;
    this.selectAllItem.setIsEnabled(this.getSelectAllEnabled());
  }
  private getSelectAllEnabled(): boolean {
    if (!this.showSelectAllItem) return true;
    let visCount = this.getVisibleEnableItems().length;
    const max = this.maxSelectedChoices;
    if (max > 0 && max < visCount) return false;
    return visCount > 0;
  }
  private getVisibleEnableItems(includeDisable?: boolean): Array<ItemValue> {
    const res = new Array<ItemValue>();
    const items = this.visibleChoices;
    for (let i = 0; i < items.length; i ++) {
      const item = items[i];
      if ((includeDisable || item.isEnabled) && !this.isBuiltInChoice(item) && !item.isExclusive) {
        res.push(item);
      }
    }
    return res;
  }
  private shouldCheckMaxSelectedChoices(): boolean {
    if (this.maxSelectedChoices < 1) return false;
    var val = this.value;
    var len = !Array.isArray(val) ? 0 : val.length;
    return len >= this.maxSelectedChoices;
  }

  private checkMinSelectedChoicesUnreached(): boolean {
    if (this.minSelectedChoices < 1) return false;
    var val = this.value;
    var len = !Array.isArray(val) ? 0 : val.length;
    if (len === 1 && this.isNoneItemsSelected()) return false;
    return len < this.minSelectedChoices;
  }

  protected getItemClassCore(item: any, options: any) {
    const __dummy_value = this.value; //trigger dependencies from koValue for knockout
    options.isSelectAllItem = item === this.selectAllItem;
    return toCssClasses(super.getItemClassCore(item, options), options.isSelectAllItem && this.cssClasses.itemSelectAll);
  }
  // The same value pushed again - the record of a kept panel or row - keeps the answers of the hidden choices.
  updateValueFromSurvey(newValue: any, clearData: boolean): void {
    const isChanged = clearData || !this.isTwoValueEquals(newValue, this.value);
    super.updateValueFromSurvey(newValue, clearData);
    if (isChanged)this.invisibleOldValues = {};
  }
  // The values a hidden choice took from the old record would be restored into the new one (Question.resetForAnotherRecord).
  protected resetForAnotherRecord(): void {
    super.resetForAnotherRecord();
    this.invisibleOldValues = {};
  }
  onSurveyLoad(): void {
    this.onItemHasCommentChanged();
    super.onSurveyLoad();
  }
  private getPropertyNameArray(val: any): PropertyNameArray {
    return new PropertyNameArray(val, this.getValuePropertyName());
  }
  protected setDefaultUnknownValue(val : any): void {
    if (!Array.isArray(val)) {
      super.setDefaultUnknownValue(val);
      return;
    }
    const propArray = this.getPropertyNameArray(val);
    if (!this.hasActiveChoices) {
      for (var i = 0; i < val.length; i++) {
        const rVal = propArray.getValue(i);
        this.addIntoInvisibleOldValues(rVal);
      }
      this.value = val;
    } else {
      const newVal = [];
      let otherVal = "";
      for (var i = 0; i < val.length; i++) {
        const rVal = propArray.getValue(i);
        if (!this.hasUnknownValue(rVal)) {
          newVal.push(rVal);
        } else {
          if (!otherVal) {
            otherVal = rVal;
            newVal.push(this.otherItem.value);
          }
        }
      }
      this.renderedValue = newVal;
      this.otherValue = otherVal;
    }
  }
  private addIntoInvisibleOldValues(val: any) {
    this.invisibleOldValues[val] = val;
  }
  protected hasValueToClearIncorrectValues(): boolean {
    return super.hasValueToClearIncorrectValues() || !Helpers.isValueEmpty(this.invisibleOldValues);
  }
  protected setNewValue(newValue: any) {
    if (!this.isChangingValueOnClearIncorrect) {
      this.invisibleOldValues = {};
    }
    newValue = this.valueFromData(newValue);
    var value = this.value;
    if (!newValue) newValue = [];
    if (!value) value = [];
    if (this.isTwoValueEquals(value, newValue)) return;
    this.removeNoneItemsValues(value, newValue);
    super.setNewValue(newValue);
  }
  protected getCommentFromValue(newValue: any): string {
    var ind = this.getFirstUnknownIndex(newValue);
    if (ind < 0) return "";
    return newValue[ind];
  }
  public getStoreOthersAsComment(): boolean {
    if (!!this.getValuePropertyName()) return false;
    return super.getStoreOthersAsComment();
  }
  protected setOtherValueIntoValue(newValue: any): any {
    var ind = this.getFirstUnknownIndex(newValue);
    if (ind < 0) return newValue;
    newValue.splice(ind, 1, this.getPropertyNameArray([]).getNamedValue(this.otherItem.value));
    return newValue;
  }
  private getFirstUnknownIndex(newValue: any): number {
    if (!Array.isArray(newValue)) return -1;
    for (var i = 0; i < newValue.length; i++) {
      if (this.hasUnknownValueItem(newValue[i], false, false)) return i;
    }
    return -1;
  }
  protected removeNoneItemsValues(value: Array<any>, newValue: Array<any>): void {
    if (this.getPropertyNameArray(value).equals(newValue)) return;
    const noneValues = this.getNoneItems().map(item => item.value);
    if (noneValues.length > 0) {
      const prevNone = this.noneIndexInArray(value, noneValues);
      const newNone = this.noneIndexInArray(newValue, noneValues);
      if (prevNone.index > -1) {
        if (prevNone.val === newNone.val) {
          if (newValue.length > 0) {
            newValue.splice(newNone.index, 1);
          }
        } else {
          const prevNewNone = this.noneIndexInArray(newValue, [prevNone.val]);
          if (prevNewNone.index > -1 && prevNewNone.index < newValue.length - 1) {
            newValue.splice(prevNewNone.index, 1);
          }
        }
      } else {
        if (newNone.index > -1 && newValue.length > 1) {
          newValue.splice(0, newValue.length, this.getValueFromReal(newNone.val));
        }
      }
    }
  }

  private noneIndexInArray(val: any, noneValues: Array<any>): { index: number, val: any } {
    if (!Array.isArray(val)) return { index: -1, val: undefined };
    const propArray = this.getPropertyNameArray(val);
    for (var i = val.length - 1; i >= 0; i--) {
      const index = noneValues.indexOf(propArray.getValue(i));
      if (index > -1) return { index: i, val: noneValues[index] };
    }
    return { index: -1, val: undefined };
  }
  protected supportSelectAll(): boolean {
    return this.isSupportProperty("showSelectAllItem");
  }
  protected addNonChoicesItems(dict: Array<{ index: number, item: ItemValue }>, isAddAll: boolean): void {
    super.addNonChoicesItems(dict, isAddAll);
    if (this.supportSelectAll()) {
      this.addNonChoiceItem(dict, () => this.selectAllItem, isAddAll, this.showSelectAllItem, settings.specialChoicesOrder.selectAllItem);
    }
  }
  public isBuiltInChoice(item: ItemValue): boolean {
    return item === this.selectAllItem || super.isBuiltInChoice(item);
  }
  public isSelectAllItem(item: ItemValue): boolean {
    return !!this.selectAllItemValue && item === this.selectAllItemValue;
  }
  public getValueType(): QuestionValueType {
    return "array";
  }

  public isItemInList(item: ItemValue): boolean {
    if (item === this.selectAllItemValue) return this.showSelectAllItem;
    return super.isItemInList(item);
  }
  protected getDisplayValueEmpty(): string {
    return ItemValue.getTextOrHtmlByValue(this.visibleChoices.filter(choice => choice != this.selectAllItemValue), undefined);
  }
  protected getDisplayValueCore(keysAsText: boolean, value: any, isReadOnly?: boolean): any {
    if (!Array.isArray(value))
      return super.getDisplayValueCore(keysAsText, value, isReadOnly);
    const onGetValueCallback = (index: number): any => {
      return this.getPropertyNameArray(value).getValue(index);
    };
    return this.getDisplayArrayValue(keysAsText, value, onGetValueCallback, isReadOnly);
  }
  protected clearIncorrectValuesCore(): void {
    this.clearIncorrectAndDisabledValues(false);
  }
  protected clearDisabledValuesCore(): void {
    this.clearIncorrectAndDisabledValues(true);
  }
  private changingValueOnClearIncorrectScope = new Scope();
  private get isChangingValueOnClearIncorrect(): boolean {
    return this.changingValueOnClearIncorrectScope.isActive;
  }
  private clearIncorrectAndDisabledValues(clearDisabled: boolean) {
    var val = this.value;
    var hasChanged = false;
    var restoredValues = this.restoreValuesFromInvisible();
    if (!val && restoredValues.length == 0) return;
    if (!Array.isArray(val) || val.length == 0) {
      if (!clearDisabled) {
        this.changingValueOnClearIncorrectScope.run(() => this.runDeletingEmptyValues(() => {
          if (this.showCommentArea) {
            this.value = null;
          } else {
            this.clearValue(true);
          }
        }));
      }
      if (restoredValues.length == 0) return;
      val = [];
    }
    var newValue = [];
    const propArray = this.getPropertyNameArray(val);
    for (var i = 0; i < val.length; i++) {
      const rItemVal = propArray.getValue(i);
      var isUnkown = this.canClearValueAnUnknown(rItemVal);
      if (
        (!clearDisabled && !isUnkown) ||
        (clearDisabled && !this.isValueDisabled(rItemVal))
      ) {
        newValue.push(val[i]);
      } else {
        hasChanged = true;
        if (isUnkown) {
          // Keyed by the choice value: restoreValuesFromInvisible looks it up by a choice value,
          // while with valuePropertyName the item itself is an object.
          this.addIntoInvisibleOldValues(rItemVal);
        }
      }
    }
    for (var i = 0; i < restoredValues.length; i++) {
      newValue.push(restoredValues[i]);
      hasChanged = true;
    }
    if (!hasChanged) return;
    this.changingValueOnClearIncorrectScope.run(() => {
      if (newValue.length == 0) {
        this.clearValue(true);
      } else {
        this.value = newValue;
      }
    });
  }
  private restoreValuesFromInvisible(): Array<any> {
    var res = [];
    var visItems = this.visibleChoices;
    for (var i = 0; i < visItems.length; i++) {
      const item = visItems[i];
      if (item === this.selectAllItem) continue;
      var val = visItems[i].value;
      if (this.isTwoValueEqualsInSurvey(val, this.invisibleOldValues[val])) {
        if (!this.isItemSelected(item)) {
          res.push(val);
        }
        delete this.invisibleOldValues[val];
      }
    }
    return res;
  }
  public getConditionJson(operator: string = null, path: string = null): any {
    const json = super.getConditionJson(operator, path);
    if (operator == "contains" || operator == "notcontains") {
      json["type"] = "radiogroup";
    }
    json["maxSelectedChoices"] = 0;
    json["minSelectedChoices"] = 0;
    return json;
  }
  public isAnswerCorrect(): boolean {
    return Helpers.isArrayContainsEqual(this.value, this.getCorrectAnswerValue(), this.getSurveyRuntimeSettings());
  }
  protected getIsItemValue(val: any, item: ItemValue): boolean {
    if (!val || !Array.isArray(val)) return false;
    return val.indexOf(item.value) >= 0;
  }
  protected valueFromData(val: any): any {
    if (!val) return val;
    if (!Array.isArray(val)) return [super.valueFromData(val)];
    let value = [];
    for (let i = 0; i < val.length; i++) {
      // With valuePropertyName (or "value", which a choice comment area implies without it), an item object is
      // the stored record: it may hold fields of other questions that share the value (a dynamic panel),
      // so it keeps them even when that name is "value" (#12577).
      if (this.isValuePropertyNameRecord(val[i])) {
        value.push(this.getRecordWithChoiceValue(val[i]));
        continue;
      }
      const choiceitem = this.getItemByValue(val[i], this.visibleChoices);
      if (!!choiceitem) {
        value.push(this.getChoiceValue(choiceitem, val[i], true));
      } else {
        value.push(val[i]);
      }
    }
    return value;
  }
  private isValuePropertyNameRecord(val: any): boolean {
    const name = this.getValuePropertyName();
    return !!name && !!val && typeof val === "object" && !Array.isArray(val) && name in val;
  }
  // A stored value of another type (the string "1" for the choice 1) becomes the choice value, as a plain
  // value does. The record is the survey data: it is copied, not changed.
  private getRecordWithChoiceValue(record: any): any {
    const name = this.getValuePropertyName();
    const choice = this.getItemByValue(record[name], this.visibleChoices);
    if (!choice || choice.value === record[name]) return record;
    return Object.assign({}, record, { [name]: choice.value });
  }
  protected rendredValueFromData(val: any): any {
    val = this.convertValueFromObject(val);
    return super.rendredValueFromData(val);
  }
  private convertValueFromObject(val: any): any {
    if (!Array.isArray(val)) return val;
    return this.getPropertyNameArray(val).getValues();
  }
  protected renderedValueFromDataCore(val: any): any {
    if (!val || !Array.isArray(val)) val = [];
    // No choices yet (e.g. choicesByUrl is not loaded): an unknown value may be a choice that has not arrived.
    // Choices hidden by visibleIf are still known, so the text typed for Other is recognised (#12245).
    const index = this.getRenderedOtherIndex(val);
    if (index < 0) return val;
    this.otherValue = val[index];
    const newVal = val.slice();
    newVal[index] = this.otherItem.value;
    return newVal;
  }
  // The value shown as Other: the first unknown one, unless Other is selected already.
  private getRenderedOtherIndex(val: Array<any>): number {
    if (!this.hasRegularChoices) return -1;
    for (let i = 0; i < val.length; i++) {
      if (this.isOtherValue(val[i])) return -1;
      if (this.hasUnknownValueItem(val[i], true, false)) return i;
    }
    return -1;
  }
  protected renderedValueToDataCore(val: any): any {
    if (!val || !val.length) return val;
    const res = [];
    const qVal = this.createValueCopy();
    for (var i = 0; i < val.length; i++) {
      let index = -1;
      let valItem = val[i];
      if (this.isOtherValue(valItem) && this.needConvertRenderedOtherToDataValue()) {
        index = this.getFirstUnknownIndex(qVal);
        valItem = this.otherValue;
        if (index > -1) {
          qVal[index] = this.getValueFromReal(this.otherValue);
        }
      } else {
        index = this.getItemValIndexByItemValue(valItem);
      }
      if (index > -1) {
        res.push(qVal[index]);
      } else {
        res.push(this.getValueFromReal(valItem));
      }
    }
    return res;
  }
  protected valueToData(val: any): any {
    if (Helpers.isValueEmpty(val)) return val;
    if (!Array.isArray(val)) {
      val = [val];
    }
    return this.getPropertyNameArray(val).convert(val);
  }
  protected selectOtherValueFromComment(val: boolean): void {
    var newVal = [];
    const rendVal = this.renderedValue;
    if (Array.isArray(rendVal)) {
      for (var i = 0; i < rendVal.length; i++) {
        if (!this.isOtherValue(rendVal[i])) {
          newVal.push(rendVal[i]);
        }
      }
    }
    if (val) {
      newVal.push(this.otherItem.value);
    }
    this.value = newVal;
  }

  //a11y
  public get isNewA11yStructure(): boolean {
    return true;
  }
  public get a11y_input_ariaRole(): string {
    return "group";
  }
  public get a11y_input_ariaRequired(): "true" | "false" {
    return null;
  }
  // EO a11y
}
Serializer.addClass("checkboxitem",
  [{ name: "isExclusive:boolean", locationInTable: "detail" }],
  (value: any) => new CheckboxItem(value), "choiceitem");

Serializer.addClass(
  "checkbox",
  [
    { name: "showSelectAllItem:boolean", alternativeName: "hasSelectAll" },
    { name: "separateSpecialChoices", visible: true },
    { name: "maxSelectedChoices:number", default: 0,
      onSettingValue: (obj: any, val: any): any => {
        if (val <= 0) return 0;
        const min = obj.minSelectedChoices;
        return min > 0 && val < min ? min : val;
      }
    },
    { name: "minSelectedChoices:number", default: 0,
      onSettingValue: (obj: any, val: any): any => {
        if (val <= 0) return 0;
        const max = obj.maxSelectedChoices;
        return max > 0 && val > max ? max : val;
      }
    },
    {
      name: "selectAllText",
      serializationProperty: "locSelectAllText",
      dependsOn: "showSelectAllItem",
      visibleIf: function (obj: any) {
        return obj.showSelectAllItem;
      }
    },
    "valuePropertyName",
    { name: "itemComponent", visible: false, default: "survey-checkbox-item" }
  ],
  function () {
    return new QuestionCheckboxModel("");
  },
  "checkboxbase"
);
Serializer.getProperty("checkbox", "choices").type = "checkboxitem[]";

QuestionFactory.Instance.registerQuestion("checkbox", (name) => {
  var q = new QuestionCheckboxModel(name);
  q.choices = QuestionFactory.DefaultChoices;
  return q;
});
