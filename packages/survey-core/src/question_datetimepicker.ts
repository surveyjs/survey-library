import { createDate, HashTable, Helpers } from "./helpers";
import { Serializer } from "./jsonobject";
import { property } from "./decorators";
import { LocalizableString } from "./localizablestring";
import { Question, QuestionValueType, IVerifyDataContext } from "./question";
import { QuestionFactory } from "./questionfactory";
import { SurveyError } from "./survey-error";
import { CustomError, PatternIncompleteError } from "./error";
import { Base } from "./base";
import { InputMaskBase } from "./mask/mask_base";
import { InputElementAdapter } from "./mask/input_element_adapter";
import { PopupModel } from "./popup";
import { Action, IAction } from "./actions/action";
import { ActionContainer } from "./actions/container";
import { CalendarModel } from "./calendar/calendar";
import { CalendarViewModel } from "./calendar/calendar-view-model";
import { getFirstDayOfWeek, getToday, parseISODate } from "./calendar/date-utils";
import { getLocaleDataValue } from "./locale-data";
import { ListModel } from "./list";
import { TimeListModel } from "./time-list";
import { createTimeItems, filterTimeItems, filterTimeItemsAfter, parseTimeMinutes } from "./time-helper";
import { TimeSectionsModel } from "./time-sections";
import { getFirstDayOfWeekChoices } from "./regional-format";
import { toCssClasses } from "./utils/cssClassBuilder";
import { IsTouch } from "./utils/devices";
import { updateListCssValues } from "./utils/dom-utils";

function toISODate(val: any): Date {
  return parseISODate(typeof val === "string" ? val.substring(0, 10) : val);
}
function isRangeValue(val: any): boolean {
  return Array.isArray(val) && val.length === 2 && !!parseISODate(val[0]) && !!parseISODate(val[1]) && val[0] <= val[1];
}

type PickerField = "single" | "start" | "end";

/**
 * The Date and Time Picker question allows respondents to enter or select a date, a time, or both. It can collect a single value or a range.
 */
export class QuestionDateTimePickerModel extends Question {
  private inputElements: Array<HTMLInputElement> = [];
  private pickerFocusRoot: HTMLElement;
  private maskInputAdapters: Array<InputElementAdapter> = [];
  private endMaskValue: InputMaskBase;
  private doNotUpdateInputValue: boolean = false;
  private calendarValue: CalendarModel;
  private calendarViewModelValue: CalendarViewModel;
  private popupModelValue: PopupModel;
  private timeListValue: TimeListModel;
  private timeSectionsValue: TimeSectionsModel;
  private activeTimeField: PickerField = "single";
  private openedPopupTarget: string;
  private tabClosesPopup: boolean;
  private committedTimeValue: { single?: string, start?: string, end?: string } = {};
  private discardPopupDraft: boolean;
  // The time field whose text the respondent has erased completely. Leaving the field clears its time.
  private erasedTimeField: PickerField;
  // Text already in the fields when the popup opened. Closing without Apply restores it,
  // so a typed draft is kept and a day picked in the popup is dropped.
  private openedInputDraft: { single?: string, start?: string, end?: string };
  private openedQuestionValue: any;
  private editorButtonsValue: { [field: string]: ActionContainer } = {};

  constructor(name: string) {
    super(name);
    this.setPropertyValue("maskSettings", this.createMaskSettings());
    this.calendarValue = new CalendarModel();
    this.calendarValue.onValueChanged.add((_, options) => {
      if (this.isDateTime) {
        this.fillEmptyDateTime();
        this.updateTimeList();
        return;
      }
      if (this.isMobile || this.isPopupVisible) return;
      this.value = this.calendarToQuestionValue(options.value);
    });
    this.calendarValue.onRangeStartSelected.add((_, options) => {
      if (this.isPopupVisible) return;
      this._startInputValue = this.maskSettings.getMaskedValue(Helpers.convertDateToString(options.date));
      this._endInputValue = undefined;
      this.onRangeInputChanged();
    });
    this.calendarValue.onPropertyChanged.add((_, options) => {
      if ((options.name === "rangeStart" || options.name === "value") && this.isPopupVisible)this.updatePopupHeader();
    });
    this.calendarValue.onZoomChanged.add(() => {
      if (this.isPopupVisible) {
        this.popupModelValue.recalculatePositionAfterRender(true);
      }
    });
    // isMobile writes the private _isMobile property, so the open popup hears that name.
    this.registerFunctionOnPropertyValueChanged("_isMobile", () => {
      if (!!this.timeListValue)this.timeListValue.setSearchEnabled(this.hasTimeListSearch);
      if (!!this.popupModelValue)this.updateMobileMode();
    });
  }
  private getRangeErrorLocName(): string {
    return this.isTime ? "timeRangeError" : "dateRangeError";
  }
  private updateRangeErrorLocalization(): void {
    const loc = this.getLocalizableString("rangeErrorText");
    if (!!loc) loc.localizationName = this.getRangeErrorLocName();
  }
  public getType(): string {
    return "datetimepicker";
  }
  public getValueType(): QuestionValueType {
    return this.isRange ? "array" : "string";
  }

  /**
   * Specifies whether the question collects a date, a time, or both.
   *
   * Possible values:
   *
   * - `"date"` (default) &ndash; Stores dates as `YYYY-MM-DD`.
   * - `"time"` &ndash; Stores 24-hour times as `HH:mm` or `HH:mm:ss`.
   * - `"dateTime"` &ndash; Stores local dates and times as `YYYY-MM-DDTHH:mm` or `YYYY-MM-DDTHH:mm:ss`.
   *
   * If the effective [`timePattern`](#timePattern) includes `ss`, the picker stores the seconds respondents type and saves selected time slots with `00` seconds.
   *
   * Use these formats when you specify [`defaultValue`](#defaultValue) or set the question's [`value`](#value). Include seconds in the string if you want to store them.
   * @see datePattern
   * @see timePattern
   */
  @property({ defaultValue: "date" }) pickerType: string;
  /**
   * Specifies whether the question collects one value or a range.
   *
   * Possible values:
   *
   * - `"single"` (default)\
   * Stores the selected value as a string.
   *
   * - `"range"`\
   * Stores the selected values as strings in a two-element `[start, end]` array. Both values are required, and the start must be earlier than or equal to the end.
   * @see pickerType
   * @see rangeErrorText
   */
  @property({ defaultValue: "single" }) selectionMode: string;
  /**
   * Controls whether each editable field with a value displays a Clear button.
   *
   * Default value: `true`
   *
   * In [range selection mode](#selectionMode), the start and end fields can each display their own Clear button.
   */
  @property({ defaultValue: true }) allowClear: boolean;
  // The clear button lives in the input, not in the question title.
  public get supportClearTitleAction(): boolean {
    return false;
  }
  /**
   * Localizable placeholder text for the input field in [single selection mode](#selectionMode).
   *
   * If unset, the field shows a hint based on its input pattern ([`datePattern`](#datePattern), [`timePattern`](#timePattern), or both).
   * @see selectionMode
   */
  @property({ localizable: true }) placeholder: string;
  /**
   * Localizable placeholder text for the start field in [range selection mode](#selectionMode).
   *
   * If unset, the field shows a hint based on its input pattern ([`datePattern`](#datePattern), [`timePattern`](#timePattern), or both).
   * @see rangeEndPlaceholder
   * @see selectionMode
   */
  @property({ localizable: true }) rangeStartPlaceholder: string;
  /**
   * Localizable placeholder text for the end field in [range selection mode](#selectionMode).
   *
   * If unset, the field shows a hint based on its input pattern ([`datePattern`](#datePattern), [`timePattern`](#timePattern), or both).
   * @see rangeStartPlaceholder
   * @see selectionMode
   */
  @property({ localizable: true }) rangeEndPlaceholder: string;
  /**
   * A localizable label for the start field in [range selection mode](#selectionMode).
   *
   * Default value: "Start" (in English)
   * @see rangeEndLabel
   * @see rangeStartPlaceholder
   */
  @property({ localizable: { defaultStr: "rangeStartLabel" } }) rangeStartLabel: string;
  /**
   * A localizable label for the end field in [range selection mode](#selectionMode).
   *
   * Default value: "End" (in English)
   * @see rangeStartLabel
   * @see rangeEndPlaceholder
   */
  @property({ localizable: { defaultStr: "rangeEndLabel" } }) rangeEndLabel: string;
  /**
   * Specifies whether to show labels above the start and end fields in [range selection mode](#selectionMode).
   *
   * Default value: `true`
   * @see rangeStartLabel
   * @see rangeEndLabel
   */
  @property({ defaultValue: true }) showRangeLabels: boolean;
  // A phone date and time sheet shows the calendar or the time, switched by the Date | Time tabs at the top.
  // The sheet opens on the Date tab.
  @property({ defaultValue: "date" }) dateTimeTab: string;
  public get hasDateTimeTabs(): boolean {
    return this.isMobile && this.isDateTime;
  }
  // The part, "date" or "time", that Apply in the phone sheet asks for
  @property({ defaultValue: "" }) requestedPart: string;
  private requestedPartTimer: any;
  public get dateTimeTabsRootCss(): string {
    const requested = !!this.requestedPart && "sv-datetime--" + this.requestedPart + "-requested";
    return toCssClasses("sv-datetime", "sv-datetime--tabs", requested);
  }
  public selectDateTimeTab(tab: string): void {
    if (this.dateTimeTab === tab) return;
    this.dateTimeTab = tab;
    if (tab === "time" && !!this.timeListValue) setTimeout(() => this.timeListValue?.scrollToSelected(), 0);
  }
  // Left / Right, Home / End move between the tabs, select the tab and focus it.
  public onDateTimeTabKeyDown(event: any): void {
    const key = event?.key;
    const tabs = ["date", "time"];
    let index = tabs.indexOf(this.dateTimeTab);
    const rtl = !!event?.target && typeof event.target.closest === "function" && !!event.target.closest("[dir='rtl']");
    if (key === "ArrowRight" || key === "ArrowLeft") index = (index + ((key === "ArrowRight") !== rtl ? 1 : -1) + tabs.length) % tabs.length;
    else if (key === "Home") index = 0;
    else if (key === "End") index = tabs.length - 1;
    else return;
    this.selectDateTimeTab(tabs[index]);
    const element = event.target?.parentElement?.children?.[index];
    if (!!element && typeof element.focus === "function") element.focus();
    this.consumeKey(event);
  }
  public getDateTimeTabId(tab: string): string {
    return this.inputId + "_tab_" + tab;
  }
  public getDateTimeTabPanelId(tab: string): string {
    return this.inputId + "_tabpanel_" + tab;
  }
  // The tabs show the day and the time picked in the sheet, and Date and Time before that
  public get dateTimeDateTabText(): string {
    const date = this.selectedDate();
    if (!date) return this.getLocalizationString("dateTimeDateTab");
    return date.toLocaleDateString(this.getLocale() || undefined, { month: "short", day: "numeric", year: "numeric" });
  }
  public get dateTimeTimeTabText(): string {
    const text = this.timeView === "columns" ? this.getSectionsTimeText() : this.timeListValue?.list.selectedItem?.title;
    return text || this.getLocalizationString("dateTimeTimeTab");
  }
  private getSectionsTimeText(): string {
    const sections = this.timeSectionsValue?.sections;
    if (!sections || !sections.length || sections.some(list => !list.selectedItem)) return "";
    const texts = sections.map(list => list.selectedItem.title);
    const clock = texts.filter((_, index) => sections[index] !== this.timeSectionsValue.meridiem);
    const meridiem = sections.indexOf(this.timeSectionsValue.meridiem) > -1 ? this.timeSectionsValue.meridiem.selectedItem.title : "";
    return clock.join(":") + (!!meridiem ? " " + meridiem : "");
  }
  // The lists the tab captions are read from, so a renderer updates the captions when a day or a time is picked
  public get dateTimeTabSources(): Array<Base> {
    const sources: Array<Base> = [this.calendar];
    if (this.timeView === "columns") sources.push(...(this.timeSectionsValue?.sections || []));
    else sources.push(this.timeListValue?.list);
    return sources.filter(item => !!item);
  }
  /**
   * The pattern for date input and display when [`pickerType`](#pickerType) is `"date"` or `"dateTime"`.
   *
   * The pattern can contain separator characters and the following placeholders:
   *
   * - `m` - Month number.
   * - `mm` - Month number, with a leading zero for single-digit values.
   * - `d` - Day of the month.
   * - `dd` - Day of the month, with a leading zero for single-digit values.
   * - `yy` - Last two digits of the year.
   * - `yyyy` - A four-digit year.
   *
   * Examples: `"mm/dd/yyyy"`, `"yyyy-mm-dd"`, `"dd.mm.yy"`
   *
   * The picker uses the first applicable date pattern in the following order:
   *
   * 1. The question's `datePattern` (this property).
   * 2. The survey's [`regionalFormat.datePattern`](/form-library/documentation/api-reference/regionalformat#datePattern).
   * 3. The default date pattern for the [regional locale](/form-library/documentation/api-reference/regionalformat#locale).
   * 4. The default date pattern for the [survey locale](/form-library/documentation/api-reference/survey-data-model#locale).
   * @see timePattern
   */
  @property() datePattern: string;
  /**
   * Specifies how respondents select a time when [`pickerType`](#pickerType) is `"time"` or `"dateTime"`.
   *
   * Possible values:
   *
   * - `"list"` (default)\
   * Displays a single list of selectable time slots.
   *
   * - `"columns"`\
   * Displays separate columns for hours and minutes. The picker adds a seconds column when [`timePattern`](#timePattern) includes `ss` and an AM/PM column for 12-hour patterns.
   * @see timeStep
   */
  @property({ defaultValue: "list" }) timeView: string;
  /**
   * The interval between selectable times in minutes. Applies when [`pickerType`](#pickerType) is `"time"` or `"dateTime"`.
   *
   * Default value: 15
   *
   * The time slots start at the [minimum time](#min), or at midnight if the minimum time is unset. The picker applies the same interval to times respondents type within the allowed limits. For example, if respondents can select `09:00`, `09:15`, and `09:30`, typing `09:10` triggers a validation error.
   * @see timeView
   */
  @property({ defaultValue: 15 }) timeStep: number;
  /**
   * The first day of the week in the calendar. Applies when [`pickerType`](#pickerType) is `"date"` or `"dateTime"`.
   *
   * Use an integer from 0 (Sunday) to 6 (Saturday) to specify this property.
   *
   * The picker uses the first applicable setting in the following order:
   *
   * 1. The question's `firstDayOfWeek` (this property).
   * 2. The default first day of the week for the [regional locale](/form-library/documentation/api-reference/regionalformat#locale).
   * 3. The default first day of the week for the [survey locale](/form-library/documentation/api-reference/survey-data-model#locale).
   */
  public get firstDayOfWeek(): number {
    return this.getPropertyValue("firstDayOfWeek");
  }
  public set firstDayOfWeek(val: number) {
    const day = normalizeFirstDay(val);
    const stored = normalizeFirstDay(this.getPropertyValueWithoutDefault("firstDayOfWeek"));
    if (day === stored) return;
    this.setPropertyValueDirectly("firstDayOfWeek", day);
    this.propertyValueChanged("firstDayOfWeek", stored, day);
  }
  /**
   * An [expression](/form-library/documentation/design-survey/conditional-logic#expressions) that calculates the lower limit and takes precedence over [`min`](#min).
   * @see minErrorText
   */
  @property() minValueExpression: string;
  /**
   * An [expression](/form-library/documentation/design-survey/conditional-logic#expressions) that calculates the upper limit and takes precedence over [`max`](#max).
   * @see maxErrorText
   */
  @property() maxValueExpression: string;
  /**
   * A localizable error message shown when an answer is below the minimum.
   *
   * Use `{0}` to insert the formatted limit value in the message.
   * @see min
   * @see minValueExpression
   */
  @property({ localizable: { defaultStr: "minError", markdown: true } }) minErrorText: string;
  /**
   * A localizable error message shown when an answer is above the maximum.
   *
   * Use `{0}` to insert the formatted limit value in the message.
   * @see max
   * @see maxValueExpression
   */
  @property({ localizable: { defaultStr: "maxError", markdown: true } }) maxErrorText: string;
  /**
   * A localizable error message shown when the start of a range is later than its end in [range selection mode](#selectionMode).
   */
  @property({ localizable: {
    defaultStr: "dateRangeError", markdown: true,
    onCreate: (obj: QuestionDateTimePickerModel, locStr: LocalizableString) => {
      locStr.localizationName = obj.getRangeErrorLocName();
    }
  } }) rangeErrorText: string;
  @property() _inputValue: string;
  @property() _startInputValue: string;
  @property() _endInputValue: string;

  /**
   * The lower limit for selection.
   *
   * Use `YYYY-MM-DD` for `"date"` pickers, 24-hour `HH:mm` for `"time"` pickers, and `YYYY-MM-DDTHH:mm` for `"dateTime"` pickers.
   *
   * In [range selection mode](#selectionMode), the limit applies to both endpoints.
   * @see max
   * @see minValueExpression
   * @see minErrorText
   */
  public get min(): string {
    return this.getPropertyValue("min");
  }
  public set min(val: string) {
    if (this.isValueExpression(val)) {
      this.minValueExpression = val.substring(1);
      return;
    }
    this.setPropertyValue("min", val);
  }
  /**
   * The upper limit for selection.
   *
   * Use `YYYY-MM-DD` for `"date"` pickers, 24-hour `HH:mm` for `"time"` pickers, and `YYYY-MM-DDTHH:mm` for `"dateTime"` pickers.
   *
   * In [range selection mode](#selectionMode), the limit applies to both endpoints.
   * @see min
   * @see maxValueExpression
   * @see maxErrorText
   */
  public get max(): string {
    return this.getPropertyValue("max");
  }
  public set max(val: string) {
    if (this.isValueExpression(val)) {
      this.maxValueExpression = val.substring(1);
      return;
    }
    this.setPropertyValue("max", val);
  }
  public get renderedMin(): string {
    return this.getPropertyValue("renderedMin");
  }
  public get renderedMax(): string {
    return this.getPropertyValue("renderedMax");
  }

  // The mask is internal: only the pattern is serialized, min and max come from the question.
  // The question changes the mask explicitly instead of listening to it, because a change of
  // the format and a change of the limits need different updates.
  public get maskSettings(): InputMaskBase {
    return this.getPropertyValue("maskSettings");
  }
  private createMaskSettings(): InputMaskBase {
    const mask = Serializer.createClass("datetimemask");
    mask.owner = this;
    return mask;
  }
  // Each input element adapter keeps its own entry state in the mask, so the end field gets a copy of maskSettings.
  private get endMask(): InputMaskBase {
    if (!this.endMaskValue) {
      const mask = Serializer.createClass("datetimemask");
      mask.owner = this;
      mask.setData(this.maskSettings.getData());
      this.endMaskValue = mask;
    }
    return this.endMaskValue;
  }
  public get isTime(): boolean {
    return this.pickerType === "time";
  }
  public get isDateTime(): boolean {
    return this.pickerType === "dateTime";
  }
  public get isRange(): boolean {
    return this.selectionMode === "range";
  }
  // A time range and a date-time range edit each field in its own popup.
  private get hasSeparateFieldPopup(): boolean {
    return this.isRange && (this.isTime || this.isDateTime);
  }
  // A desktop field works as a dropdown: the focus opens its popup and typing filters the time list.
  // Ranges of time or date and time, and a time list.
  private get opensOnFocus(): boolean {
    return this.hasSeparateFieldPopup || (this.isTime && !this.isMultiSection);
  }
  private get isMultiSection(): boolean {
    return this.timeView === "columns";
  }
  /**
   * The pattern for time input and display when [`pickerType`](#pickerType) is `"time"` or `"dateTime"`.
   *
   * The pattern can contain separator characters and the following placeholders:
   *
   * - `H` - Hours in 24-hour format.
   * - `HH` - Hours in 24-hour format, with a leading zero for single-digit values.
   * - `h` - Hours in 12-hour format.
   * - `hh` - Hours in 12-hour format, with a leading zero for single-digit values.
   * - `MM` - Minutes.
   * - `ss` - Seconds.
   * - `TT` - Uppercase 12-hour clock marker (`AM` or `PM`).
   * - `tt` - Lowercase 12-hour clock marker (`am` or `pm`).
   *
   * Examples: `"HH:MM"`, `"HH:MM:ss"`, and `"hh:MM TT"`.
   *
   * The picker uses the first applicable time pattern in the following order:
   *
   * 1. The question's `timePattern` (this property).
   * 2. The survey's [`regionalFormat.timePattern`](/form-library/documentation/api-reference/regionalformat#timePattern).
   * 3. The default time pattern for the [regional locale](/form-library/documentation/api-reference/regionalformat#locale).
   * 4. The default time pattern for the [survey locale](/form-library/documentation/api-reference/survey-data-model#locale).
   *
   * > The time portion of an answer is always stored in 24-hour format. With a 12-hour `timePattern` such as `"hh:MM TT"`, respondents can enter and see `02:30 PM`, which the picker stores as `14:30`.
   * @see datePattern
   */
  public get timePattern(): string {
    return this.getPropertyValue("timePattern");
  }
  public set timePattern(val: string) {
    const pattern = !val ? undefined : val;
    const stored = this.getStoredTimePattern();
    if (pattern === stored) return;
    this.setPropertyValueDirectly("timePattern", pattern);
    this.propertyValueChanged("timePattern", stored, pattern);
  }
  // A stored pattern wins. Otherwise an explicit regional time pattern, then the format locale.
  public getInheritedTimePattern(): string {
    const explicit = this.getSurveyFormatValue("timePattern");
    if (typeof explicit === "string" && !!explicit) return explicit;
    return getLocaleDataValue(this.getFormatLocale(), "timePattern") || "hh:MM TT";
  }
  public getStoredTimePattern(): any {
    return this.getPropertyValueWithoutDefault("timePattern");
  }
  private applyPattern(): void {
    const mask = <any>this.maskSettings;
    if (this.isTime) {
      mask.patternPreset = "localeTime";
      mask.pattern = this.getStoredTimePattern() || undefined;
    } else if (this.isDateTime) {
      mask.patternPreset = "localeDateTime";
      const storedDate = this.getPropertyValueWithoutDefault("datePattern");
      const storedTime = this.getStoredTimePattern();
      // An explicit half replaces only that half. The preset composes both when neither is stored.
      mask.pattern = !!storedDate || !!storedTime
        ? (storedDate || this.getInheritedDatePattern()) + " " + (storedTime || this.getInheritedTimePattern())
        : undefined;
    } else {
      mask.patternPreset = "localeDate";
      mask.pattern = this.datePattern || undefined;
    }
  }
  private getInheritedDatePattern(): string {
    const explicit = this.getSurveyFormatValue("datePattern");
    if (typeof explicit === "string" && !!explicit) return explicit;
    return getLocaleDataValue(this.getFormatLocale(), "datePattern") || "mm/dd/yyyy";
  }
  private getSurveyFormatValue(name: string): any {
    const survey = this.getSurvey() as any;
    return !!survey && !!survey.getRegionalFormatValue ? survey.getRegionalFormatValue(name) : undefined;
  }
  private getFormatLocale(): string {
    const survey = this.getSurvey() as any;
    return !!survey && !!survey.getFormatLocale ? survey.getFormatLocale() : "";
  }
  private refreshPattern(): void {
    this.applyPattern();
    this.onMaskFormatChanged();
  }
  endLoadingFromJson(): void {
    super.endLoadingFromJson();
    this.applyPattern();
    this.onMaskFormatChanged();
    // The question joins the survey before its own properties are read, and a change during
    // loading does not notify, so the calendar still has the survey's week start here.
    this.updateFirstDayOfWeek();
    this.updateRangeErrorLocalization();
  }
  private disposeEndMask(): void {
    if (!!this.endMaskValue) {
      this.endMaskValue.dispose();
      this.endMaskValue = undefined;
    }
  }
  private onMaskFormatChanged(): void {
    this.disposeEndMask();
    this.updateInputValue();
    if (this.maskInputAdapters.length > 0) {
      this.createMaskAdapters();
    }
  }

  public get calendar(): CalendarModel {
    return this.calendarValue;
  }
  public get calendarViewModel(): CalendarViewModel {
    if (!this.calendarViewModelValue) {
      this.calendarViewModelValue = new CalendarViewModel(this.calendar);
      this.calendarViewModelValue.locale = this.getLocale();
      this.calendarViewModelValue.onItemDoubleClick.add(() => {
        if (!!this.popupModelValue && this.popupModelValue.isVisible) {
          this.applyPopupSelection();
        }
      });
    }
    return this.calendarViewModelValue;
  }
  // A range stacks its two fields in a narrow question, so its content is a container for container queries
  protected supportContainerQueries(): boolean {
    return this.isRange;
  }
  public getRootClass(): string {
    return toCssClasses(this.cssClasses.root, this.isRange && this.cssClasses.rootRange, this.isRange && !this.showRangeLabels && this.cssClasses.rootRangeLabelsHidden);
  }
  // In range mode each of the two fields is a separate box.
  public getFieldClass(): string {
    return toCssClasses(
      this.cssClasses.field,
      this.hasCssError() && this.cssClasses.onError,
      this.isDisabledStyle && this.cssClasses.rootDisabled,
      this.isReadOnlyStyle && this.cssClasses.rootReadOnly,
      this.isPreviewStyle && this.cssClasses.rootPreview
    );
  }
  public getControlClass(): string {
    return this.cssClasses.control;
  }
  public get startInputId(): string {
    return this.inputId;
  }
  public get endInputId(): string {
    return this.inputId + "_end";
  }
  public getRangeLabelClass(): string {
    return toCssClasses(this.cssClasses.fieldLabel, !this.showRangeLabels && this.cssClasses.fieldLabelHidden);
  }
  public get startLabelId(): string {
    return this.startInputId + "_label";
  }
  public get endLabelId(): string {
    return this.endInputId + "_label";
  }
  // A range field is named by the question title and its own caption (Start / End), so the two fields read differently.
  // With a title element the field refers to both; without one (a hidden title, a matrix cell) it gets them as aria-label.
  public getRangeInputAriaLabelledBy(index: number): string {
    const titleId = this.a11y_input_ariaLabelledBy;
    return titleId ? titleId + " " + (index === 0 ? this.startLabelId : this.endLabelId) : null;
  }
  public getRangeInputAriaLabel(index: number): string {
    if (this.a11y_input_ariaLabelledBy) return null;
    const label = (index === 0 ? this.locRangeStartLabel : this.locRangeEndLabel).renderedHtml;
    return [this.a11y_input_ariaLabel, label].filter(text => !!text).join(", ");
  }
  public get rangeSeparatorText(): string {
    return "\u2013";
  }
  private getRenderedText(text: string): string {
    return this.hasInputText(text) ? text : "";
  }
  public get renderedInputValue(): string {
    return this.getRenderedText(this._inputValue);
  }
  public get renderedStartInputValue(): string {
    return this.getRenderedText(this._startInputValue);
  }
  public get renderedEndInputValue(): string {
    return this.getRenderedText(this._endInputValue);
  }
  public get renderedPlaceholder(): string {
    return this.placeholder || this.emptyInputText;
  }
  public get renderedStartPlaceholder(): string {
    return this.rangeStartPlaceholder || this.emptyInputText;
  }
  public get renderedEndPlaceholder(): string {
    return this.rangeEndPlaceholder || this.emptyInputText;
  }
  protected getDisplayValueCore(keysAsText: boolean, value: any): any {
    if (this.isRange && Array.isArray(value) && value.length === 2) {
      return this.maskSettings.getMaskedValue(value[0]) + " " + this.rangeSeparatorText + " " + this.maskSettings.getMaskedValue(value[1]);
    }
    return this.maskSettings.getMaskedValue(value);
  }
  public get popupModel(): PopupModel {
    if (!this.popupModelValue) {
      const content = this.getPopupContent();
      this.popupModelValue = new PopupModel(content.name, content.data,
        { verticalPosition: "bottom", horizontalPosition: "center", showPointer: false });
      this.popupModelValue.cssClass = this.cssClasses?.popup || "";
      this.popupModelValue.positionMode = "fixed";
      this.popupModelValue.isFocusedContainer = false;
      this.popupModelValue.locale = this.getLocale();
      this.popupModelValue.onFooterActionsCreated.add((_, options: { actions: Array<IAction> }) => {
        options.actions = this.getPopupFooterActions();
      });
      this.popupModelValue.onShow = () => {
        if ((this.isTime || this.isDateTime) && !!this.timeListValue)this.timeListValue.scrollToSelected();
      };
      this.popupModelValue.onVisibilityChanged.add((_, options: { isVisible: boolean }) => {
        if (!!this.survey)this.processPopupVisiblilityChanged(this.popupModelValue, options.isVisible);
        if (options.isVisible) {
          this.onFocusCore(undefined);
          this.discardPopupDraft = true;
          if (this.hasTimeListSearch && !!this.timeListValue)this.timeListValue.resetSearch();
          this.openedInputDraft = {
            single: this._inputValue,
            start: this._startInputValue,
            end: this._endInputValue
          };
          this.openedQuestionValue = Array.isArray(this.value) ? this.value.slice() : this.value;
          this.dateTimeTab = "date";
          this.updateMobileMode();
          if (!this.isTime) {
            this.updateCalendarValue();
            this.calendarViewModel.resetView();
            this.updatePopupHeader();
          }
          if (this.isTime || this.isDateTime)this.updateTimeList(true);
        }
        if (!options.isVisible && !!this.timeListValue) {
          this.timeListValue.list.resetFocusedItem();
        }
        if (!options.isVisible)this.keepTypedFilter = false;
        if (!options.isVisible)this.requestedPart = "";
        const isClosedWithoutChoice = !options.isVisible && this.discardPopupDraft;
        if (!options.isVisible && !!this.erasedTimeField) {
          this.clearErasedTime();
        } else if (!options.isVisible && this.discardPopupDraft) {
          this.restoreOpenedInputDraft();
          this.updateCalendarValue();
        }
        if (isClosedWithoutChoice && !this.isFocusKeptOnClose())this.validateVisited();
        this.updateActivePickerButton();
      });
    }
    return this.popupModelValue;
  }
  private updateMobileMode(): void {
    const popup = this.popupModelValue;
    if (!popup) return;
    const isMobile = this.isMobile;
    if (!!this.calendarViewModelValue)this.calendarViewModelValue.isMobile = isMobile;
    popup.displayMode = isMobile ? "overlay" : "popup";
    popup.overlayDisplayMode = isMobile ? "dropdown-overlay" : "auto";
    popup.showCloseButton = isMobile;
    // The phone time list sheet has a search box over the slots
    if (!!this.timeListValue)this.timeListValue.setSearchEnabled(this.hasTimeListSearch);
    this.updatePopupHeader();
    const fieldDropdown = !isMobile && (this.isTime || (this.isDateTime && this.isRange));
    // Desktop date and time share the dropdown layer: a click outside reaches the page and
    // closes the popup when the focus leaves the question and the popup.
    popup.cssClass = toCssClasses(this.cssClasses?.popup, !isMobile && "sv-dropdown-popup", isMobile && "sv-popup--sheet");
    // These popups open from the field's focus. Taking the focus into the popup and returning it
    // on hide focuses the input again and opens the popup once more.
    // A popup that takes the focus closes when that focus leaves it. The others close when the field loses focus.
    const takesFocus = !isMobile && !fieldDropdown;
    popup.isFocusedContent = takesFocus;
    popup.hideOnFocusOut = takesFocus;
    this.updatePopupAnchor();
    // A time list is a dropdown, on a desktop and on a phone: choosing a slot writes it and closes the popup.
    // The calendar and the time columns have Apply.
    popup.showFooter = !this.isTimeList;
    popup.onFooterActionsUpdated.fire(popup, { actions: this.getPopupFooterActions() });
  }
  // The phone sheet header. A range field with its own sheet (time, date and time) is titled by its caption,
  // Start / End by default. The one sheet of a date range has both captions, and a chosen date replaces its caption:
  // Start - End, 12/16/2026 - End, 12/16/2026 - 12/24/2026. Without captions it is the question title.
  private updatePopupHeader(): void {
    const popup = this.popupModelValue;
    if (!popup) return;
    const isMobile = this.isMobile;
    popup.title = isMobile ? this.getPopupTitle() : "";
    popup.description = isMobile ? this.locDescription.renderedHtml : "";
  }
  private getPopupTitle(): string {
    const captions = this.showRangeLabels ? this.getRangeSheetCaptions() : [];
    const hasCaptions = captions.length > 0 && captions.every(caption => !!caption);
    return hasCaptions ? captions.join(" " + this.rangeSeparatorText + " ") : this.locTitle.renderedHtml;
  }
  private getRangeSheetCaptions(): Array<string> {
    const captions = [this.locRangeStartLabel.renderedHtml, this.locRangeEndLabel.renderedHtml];
    if (this.hasSeparateFieldPopup) {
      const index = ["start", "end"].indexOf(this.openedPopupTarget);
      return index < 0 ? [] : [captions[index]];
    }
    if (!this.calendar.range) return [];
    return this.getChosenRangeDays().map((day, index) => !!day && !!captions[index] ? this.maskSettings.getMaskedValue(day) : captions[index]);
  }
  private getChosenRangeDays(): Array<string> {
    const { rangeStart, value } = this.calendar;
    if (!!rangeStart) {
      const day = Helpers.convertDateToString(rangeStart);
      return this.isRangeEndDay(day) ? [undefined, day] : [day, undefined];
    }
    return Array.isArray(value) ? value.map(date => Helpers.convertDateToString(date)) : [undefined, undefined];
  }
  // A phone time list (not columns, not a date and time) is searched with its own search box,
  // not by the text in the field
  private get hasTimeListSearch(): boolean {
    return this.isMobile && this.isTimeList;
  }
  private get isTimeList(): boolean {
    return this.isTime && !this.isMultiSection;
  }
  private getPopupFooterActions(): Array<IAction> {
    if (this.isTimeList) return [];
    const apply: IAction = {
      id: "sv-datetimepicker-apply",
      title: this.getLocalizationFormatString("modalApplyButtonText"),
      appearance: { style: "brand", mode: "primary", size: this.isMobile ? "medium" : "small" },
      css: "sv-datetimepicker-footer-apply",
      action: () => this.applyPopupSelection()
    };
    // Today / Now on the start edge, Apply on the end edge. In the phone sheet they share one row:
    // Today / Now as wide as its text, Apply takes the rest.
    return [this.getPopupShortcutAction(), apply];
  }
  // Today for a date, Now for a time or a date-time. The shortcut only fills the popup; Apply writes the value.
  private getPopupShortcutAction(): IAction {
    const isNow = this.isTime || this.isDateTime;
    return {
      id: isNow ? "sv-datetimepicker-now" : "sv-datetimepicker-today",
      title: this.getLocalizationFormatString(isNow ? "nowButtonText" : "todayButtonText"),
      css: "sv-datetimepicker-footer-shortcut",
      appearance: { style: "brand", mode: "secondary", size: this.isMobile ? "medium" : "small" },
      // A second click, when today / now is already selected, applies it and closes the popup
      action: () => {
        if (this.isShortcutSelected(isNow)) {
          // Today is selected and out of view: the click brings it back
          const isCalendarShown = !this.isTime && !(this.hasDateTimeTabs && this.dateTimeTab === "time");
          if (isCalendarShown && this.calendarViewModel.showToday()) return;
          this.applyPopupSelection();
          return;
        }
        if (isNow)this.selectNow(); else this.selectToday();
      }
    };
  }
  private isShortcutSelected(isNow: boolean): boolean {
    const today = Helpers.convertDateToString(getToday());
    const isToday = (date: Date): boolean => !!date && Helpers.convertDateToString(date) === today;
    if (!this.isTime) {
      const value = this.calendar.value;
      const dateSelected = this.isRange && !isNow
        ? isToday(this.calendar.rangeStart) || (Array.isArray(value) && isToday(value[0]) && isToday(value[1]))
        : isToday(this.selectedDate());
      if (!dateSelected) return false;
    }
    if (!isNow) return true;
    const slot = this.nearestNowSlot();
    return !!slot && this.committedTimeValue[this.activeField()] === slot;
  }
  private selectToday(): void {
    const today = getToday();
    if (this.calendar.isPeriodDisabled(today, today)) return;
    if (this.calendar.zoom !== "day")this.calendar.zoom = "day";
    this.calendar.selectDate(today);
    this.calendarViewModel.showToday();
  }
  private selectNow(): void {
    if (!this.isTime)this.selectToday();
    const slot = this.nearestNowSlot();
    if (!!slot)this.selectTime(slot);
  }
  // The closest slot on the clock grid. An equal distance keeps the earlier slot.
  private nearestNowSlot(): string {
    const clock = this.clockOptions();
    const now = createDate("datetime-now");
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const items = filterTimeItemsAfter(createTimeItems(clock.min, clock.max, clock.step, clock.hasSeconds, value => value), this.laterTimeBound());
    let best: string = undefined;
    let bestDistance = Number.POSITIVE_INFINITY;
    items.forEach(item => {
      const minutes = parseTimeMinutes(item.value);
      if (minutes === undefined) return;
      const distance = Math.abs(minutes - nowMinutes);
      if (distance < bestDistance) {
        best = item.value;
        bestDistance = distance;
      }
    });
    return best;
  }
  private applyPopupSelection(): void {
    if (this.isDateTime) {
      this.applyDateTimeSelection();
      return;
    }
    if (this.isTime) {
      this.applyTimeSelection();
      return;
    }
    if (this.isMobile) {
      this.applyMobileSelection();
      return;
    }
    this.applyDateSelection();
  }
  private applyDateSelection(): void {
    if (this.applyOpenRangeDay()) {
      this.hidePopup();
      return;
    }
    const next = this.calendarToQuestionValue(this.calendar.value);
    if (next !== undefined) {
      if (!Helpers.isTwoValueEquals(this.value, next))this.value = next;
      this.discardPopupDraft = false;
    }
    this.hidePopup();
  }
  // The field that the first range day belongs to while the second one is not chosen
  private isRangeEndDay(day: string): boolean {
    const [start, end] = this.getRangeInputDates();
    return day === end || (day !== start && this.openedPopupTarget === "end");
  }
  // Apply after the first range day keeps that field and leaves the other empty.
  // An unchanged one-side draft stays in its own field, whichever field opened the popup.
  private applyOpenRangeDay(): boolean {
    if (!this.isRange || !this.calendar.rangeStart) return false;
    const day = Helpers.convertDateToString(this.calendar.rangeStart);
    const text = this.maskSettings.getMaskedValue(day);
    const toEnd = this.isRangeEndDay(day);
    if (toEnd) {
      this._startInputValue = undefined;
      this._endInputValue = text;
    } else {
      this._startInputValue = text;
      this._endInputValue = undefined;
    }
    this.onRangeInputChanged();
    this.discardPopupDraft = false;
    return true;
  }
  // Apply in the phone sheet with a day only or with a time only keeps the sheet and the choice, and asks for
  // the other part: its tab opens, and the days or the time slots light up for a moment.
  private requestMissingPart(): boolean {
    if (!this.hasDateTimeTabs) return false;
    const field = this.activeField();
    const stored = this.getInputISODate(this.draftOf(field));
    const hasDate = !!this.selectedDate() || !!stored;
    const hasTime = !!this.committedTimeValue[field] || !!stored;
    if (hasDate === hasTime) return false;
    const part = hasDate ? "time" : "date";
    if (part === "date" && this.calendar.zoom !== "day")this.calendar.zoom = "day";
    this.selectDateTimeTab(part);
    this.requestedPart = part;
    clearTimeout(this.requestedPartTimer);
    this.requestedPartTimer = setTimeout(() => { this.requestedPart = ""; }, 1000);
    return true;
  }
  private applyDateTimeSelection(): void {
    if (this.requestMissingPart()) return;
    const field = this.activeField();
    if (field === "start" || field === "end") {
      if (this.writeDateTimeField(field))this.discardPopupDraft = false;
      this.hidePopup();
      return;
    }
    const date = this.selectedDate();
    const time = this.committedTimeValue.single || timePart(this.value);
    if (!!date && !!time) {
      const next = this.dateTimeValue(date, time);
      if (this.value !== next)this.value = next;
      this.discardPopupDraft = false;
    }
    this.hidePopup();
  }
  // One field of a date-time range. The day comes from the open calendar, the time from the list.
  private writeDateTimeField(field: "start" | "end"): boolean {
    const stored = toISODate(this.getInputISODate(this.draftOf(field)));
    const date = this.selectedDate() || stored;
    const time = this.committedTimeValue[field];
    if (!date || !time) {
      this.updateTimeList();
      return false;
    }
    this.setDraft(field, this.maskSettings.getMaskedValue(this.dateTimeValue(date, time)));
    this.onRangeInputChanged();
    return true;
  }
  // A day and a time are stored together. Neither part is written on its own.
  private writeDateTime(): void {
    if (this.isMobile) {
      this.updateTimeList();
      return;
    }
    const date = this.selectedDate();
    const time = this.committedTimeValue.single;
    if (!date || !time) {
      this.updateTimeList();
      return;
    }
    const next = this.dateTimeValue(date, time);
    if (this.value !== next)this.value = next;
    else this.updateTimeList();
  }
  private applyTimeSelection(): void {
    if (!!this.erasedTimeField) {
      this.hidePopup();
      return;
    }
    const field = this.activeField();
    const time = this.committedTimeValue[field];
    if (!!time)this.commitTime(time, field === "single" ? undefined : field);
    else this.settleTimeDraft(this.inputElements[this.fieldIndex(field)]);
    this.hidePopup();
  }
  private applyMobileSelection(): void {
    if (this.applyOpenRangeDay()) {
      this.popupModel.hide();
      return;
    }
    const next = this.calendarToQuestionValue(this.calendar.value);
    if (!Helpers.isTwoValueEquals(this.value, next)) {
      this.value = next;
    }
    this.popupModel.hide();
  }
  public togglePopup(field?: string): void {
    const nextField = field || "single";
    if (nextField === "start" || nextField === "end")this.activeTimeField = nextField;
    const switchField = this.hasSeparateFieldPopup && this.isPopupVisible && this.openedPopupTarget !== nextField;
    if (this.isPopupVisible && !switchField) {
      this.popupModel.hide();
      return;
    }
    if (this.isInputReadOnly) return;
    this.openedPopupTarget = nextField;
    this.openPopup();
  }
  public onFocus(event: any): void {
    super.onFocus(event);
    if (!this.opensOnFocus || this.isInputReadOnly) return;
    const index = this.inputElements.indexOf(event?.target);
    const nextField = index === 1 ? "end" : (this.isRange ? "start" : "single");
    if (nextField === "start" || nextField === "end")this.activeTimeField = nextField;
    // On a phone the field keeps the focus for typing: the sheet opens from the calendar button only
    if (this.isMobile || this.tabClosesPopup) return;
    if (!this.popupModel.isVisible) {
      this.openedPopupTarget = nextField;
      this.openPopup();
    } else if (this.isRange && this.openedPopupTarget !== nextField) {
      this.openedPopupTarget = nextField;
      this.updatePopupHeader();
      if (this.isDateTime)this.updateCalendarValue();
      this.updateTimeList();
      this.updatePopupAnchor();
      this.popupModel.recalculatePosition(false);
      this.updateActivePickerButton();
    }
  }
  private openPopup(): void {
    this.syncPopupContent();
    if (this.isDateTime && this.isRange)this.updateCalendarValue();
    this.updateTimeList();
    this.updatePopupAnchor();
    if (!this.popupModel.isVisible)this.popupModel.show();
    else this.popupModel.recalculatePosition(false);
    this.updateActivePickerButton();
  }
  private getTimePopupTarget(): HTMLElement {
    const input = this.inputElements[this.fieldIndex(this.activeField())];
    return !!input ? input.parentElement : undefined;
  }
  private updatePopupAnchor(): void {
    const popup = this.popupModelValue;
    if (!popup) return;
    const fieldPopup = this.isTime || (this.isDateTime && this.isRange);
    popup.setWidthByTarget = this.isTimeList && !this.isMobile && !IsTouch;
    popup.getTargetCallback = fieldPopup ? () => this.getTimePopupTarget() : undefined;
  }

  public get locOpenCalendarCaption(): LocalizableString {
    return this.getLocalizableString("openCalendarCaption") || this.createLocalizableString("openCalendarCaption", this, false, true);
  }
  public get locOpenTimeCaption(): LocalizableString {
    return this.getLocalizableString("openTimeCaption") || this.createLocalizableString("openTimeCaption", this, false, true);
  }
  public get locClearCaption(): LocalizableString {
    return this.getLocalizableString("clearCaption") || this.createLocalizableString("clearCaption", this, false, true);
  }
  // The buttons of the single field.
  public get editorButtons(): ActionContainer {
    return this.getEditorButtonsByField("single");
  }
  public get startEditorButtons(): ActionContainer {
    return this.getEditorButtonsByField("start");
  }
  public get endEditorButtons(): ActionContainer {
    return this.getEditorButtonsByField("end");
  }
  // The buttons of a rendered field by its index: the single field, or start (0) / end (1) in range mode.
  public getEditorButtons(index: number): ActionContainer {
    if (!this.isRange) return this.editorButtons;
    return index === 0 ? this.startEditorButtons : this.endEditorButtons;
  }
  private getEditorButtonsByField(field: string): ActionContainer {
    if (!this.editorButtonsValue[field]) {
      this.editorButtonsValue[field] = this.createEditorButtons(field);
    }
    return this.editorButtonsValue[field];
  }
  private forEachEditorButtons(callback: (container: ActionContainer, field: string) => void): void {
    Object.keys(this.editorButtonsValue).forEach(field => callback(this.editorButtonsValue[field], field));
  }
  // The start and the end share one range calendar, so both buttons are active. Otherwise only the button of the open field is.
  private updateActivePickerButton(): void {
    const opened = this.openedPopupTarget || this.activeField();
    this.forEachEditorButtons((container, field) => {
      container.getActionById("calendar").popupActive = this.isPopupVisible && (!this.hasSeparateFieldPopup || field === opened);
    });
  }
  private createEditorButtons(field: string): ActionContainer {
    const container = new ActionContainer();
    container.locOwner = this;
    container.containerCss = this.cssClasses?.group;
    container.setActionsAppearance({ mode: "tertiary", style: "neutral", size: "small" });
    container.setItems([
      new Action({
        id: "clear",
        css: "sd-editor-clean-button",
        iconName: this.cssClasses?.cleanButtonIconId || "icon-cancel-24x24",
        iconSize: "auto",
        showTitle: false,
        locTitle: this.locClearCaption,
        disableTabStop: true,
        enabled: !this.isInputReadOnly,
        visible: this.isClearButtonVisible(field),
        action: () => this.clearField(field)
      }),
      new Action({
        id: "calendar",
        css: "sd-editor-calendar-button",
        iconName: this.pickerButtonIcon,
        iconSize: "auto",
        showTitle: false,
        locTitle: this.pickerButtonTitle,
        disableTabStop: true,
        enabled: this.isPickerButtonEnabled,
        visible: true,
        onMouseDown: (event: any) => {
          if (this.isPopupVisible) {
            event?.preventDefault();
          }
        },
        action: () => this.togglePopup(field === "single" ? undefined : field)
      })
    ]);
    return container;
  }
  private isClearButtonVisible(field: string): boolean {
    if (!this.allowClear || this.isReadOnly) return false;
    if (field === "start") return this.hasInputText(this._startInputValue);
    if (field === "end") return this.hasInputText(this._endInputValue);
    return !this.isEmpty();
  }
  private get pickerButtonIcon(): string {
    return this.isTime ? "icon-clock-24x24" : (this.cssClasses?.calendarButtonIconId || "icon-calendar-24x24");
  }
  private get pickerButtonTitle(): LocalizableString {
    if (!this.isTime) return this.locOpenCalendarCaption;
    return this.locOpenTimeCaption;
  }
  private get isPickerButtonEnabled(): boolean {
    return !this.isInputReadOnly;
  }
  private updateEditorButtons(): void {
    this.forEachEditorButtons((container, field) => {
      container.getActionById("clear").setEnabled(!this.isInputReadOnly);
      container.getActionById("clear").setVisible(this.isClearButtonVisible(field));
      const picker = container.getActionById("calendar");
      picker.iconName = this.pickerButtonIcon;
      picker.locTitle = this.pickerButtonTitle;
      picker.setEnabled(this.isPickerButtonEnabled);
      picker.setVisible(true);
    });
  }
  private clearField(field: string): void {
    if (this.isTime && (field === "start" || field === "end"))this.committedTimeValue[field] = undefined;
    if (field !== "start" && field !== "end") {
      this.clearInput();
      return;
    }
    const index = field === "start" ? 0 : 1;
    if (index === 0) {
      this._startInputValue = undefined;
    } else {
      this._endInputValue = undefined;
    }
    this.onRangeInputChanged();
    const adapter = this.maskInputAdapters[index];
    if (!!adapter) {
      adapter.updateInputElementValue(undefined);
    }
  }
  public clearInput(): void {
    this._inputValue = undefined;
    this._startInputValue = undefined;
    this._endInputValue = undefined;
    this.committedTimeValue = {};
    this.clearValueFromUI();
    this.updateInputValue();
    this.updateCalendarValue();
    this.updateEditorButtons();
  }

  private get emptyInputText(): string {
    return this.maskSettings.getMaskedValue("");
  }
  private hasInputText(text: string): boolean {
    return !!text && text !== this.emptyInputText;
  }
  private get isPopupVisible(): boolean {
    return !!this.popupModelValue && this.popupModelValue.isVisible;
  }
  private hidePopup(): void {
    if (this.isPopupVisible)this.popupModelValue.hide();
  }
  private draftOf(field: PickerField): string {
    if (field === "end") return this._endInputValue;
    if (field === "start") return this._startInputValue;
    return this._inputValue;
  }
  private setDraft(field: PickerField, value: string | undefined): void {
    if (field === "end")this._endInputValue = value;
    else if (field === "start")this._startInputValue = value;
    else this._inputValue = value;
  }
  private fieldIndex(field: PickerField): number {
    return field === "end" ? 1 : 0;
  }
  private fieldOf(target: any): PickerField {
    if (!this.isRange) return "single";
    return this.inputElements.indexOf(target) === 1 ? "end" : "start";
  }
  // A range popup edits start or end. A single popup has no range field.
  private editingField(field?: "start" | "end"): "start" | "end" | undefined {
    if (field === "start" || field === "end") return field;
    if (!this.isRange) return undefined;
    return this.activeTimeField === "end" ? "end" : "start";
  }
  private activeField(): PickerField {
    return this.editingField() || "single";
  }
  private selectedDate(): Date {
    return this.calendar.value instanceof Date ? this.calendar.value : undefined;
  }
  // A day without a time cannot be applied. Midnight, or the first slot the clock still allows, fills that gap.
  // The phone sheet leaves the time empty: Apply opens the Time tab.
  private fillEmptyDateTime(): void {
    const field = this.activeField();
    if (!!this.committedTimeValue[field]) return;
    const existing = field === "single"
      ? timePart(this.value)
      : timePart(this.getInputISODate(this.draftOf(field)));
    if (!!existing) {
      this.committedTimeValue[field] = existing;
      return;
    }
    if (this.isMobile) return;
    const slot = this.earliestAvailableTime();
    if (!!slot)this.committedTimeValue[field] = slot;
  }
  private earliestAvailableTime(): string {
    const items = filterTimeItemsAfter(this.timeItems, this.laterTimeBound());
    return items.length > 0 ? items[0].value : undefined;
  }
  private dateTimeValue(date: Date, time: string): string {
    return Helpers.convertDateToString(date) + "T" + time;
  }
  private setValueFromInput(value: any, keepDraft: boolean): void {
    if (Helpers.isTwoValueEquals(this.value, value, false, true, false)) return;
    this.doNotUpdateInputValue = keepDraft;
    this.value = value;
    this.doNotUpdateInputValue = false;
  }
  private slotsForField(field: PickerField): Array<{ value: string, text: string }> {
    const items = this.timeItems;
    if (field !== "end") return items;
    const start = this.committedTimeValue.start;
    if (!start) return items;
    return items.filter(item => item.value > start);
  }
  // Typed text stays in the field even when it is not a slot. The list still filters by that text.
  private writeTimeDraft(field: PickerField, val: string): boolean {
    if (!this.isTime) return false;
    if (field === "start" || field === "end")this.activeTimeField = field;
    const isErased = !this.hasInputText(val);
    const isJustErased = isErased && this.hasInputText(this.draftOf(field)) && !!this.committedTimeValue[field];
    this.setDraft(field, val);
    this.updateTimeList();
    if (!isErased)this.erasedTimeField = undefined;
    if (isJustErased) {
      this.erasedTimeField = field;
      // Enter and Tab take the focused slot, so the old time must not stay focused
      this.timeListValue?.list.resetFocusedItem();
    }
    return true;
  }
  private clearErasedTime(): void {
    const field = this.erasedTimeField;
    this.erasedTimeField = undefined;
    this.discardPopupDraft = false;
    this.clearField(field);
  }
  private fieldDraftText(field: PickerField): string {
    return this.draftOf(field) || this.emptyInputText;
  }
  private syncTimeInputElement(target: any, field: PickerField): void {
    if (!target) return;
    const kept = this.fieldDraftText(field);
    if (target.value === kept) return;
    target.value = kept;
    const adapter = this.maskInputAdapters[this.fieldIndex(field)];
    if (!!adapter) adapter.updateInputElementText(kept);
  }
  private restoreCommittedTime(field: PickerField): void {
    this.erasedTimeField = undefined;
    const time = this.committedTimeValue[field];
    const text = !!time ? this.maskSettings.getMaskedValue(time) : undefined;
    this.setDraft(field, text);
    const adapter = this.maskInputAdapters[this.fieldIndex(field)];
    if (!!adapter) adapter.updateInputElementValue(time);
    this.updateTimeList();
  }
  private settleTimeDraft(target: any): void {
    if (!this.isTime) return;
    const field = this.fieldOf(target);
    if (field === "start" || field === "end")this.activeTimeField = field;
    const draft = this.fieldDraftText(field);
    const listed = this.getInputISODate(draft);
    if (!!listed) {
      this.commitTime(listed, field === "single" ? undefined : field);
    } else if (this.hasInputText(draft)) {
      const matches = filterTimeItems(this.slotsForField(field), draft);
      if (matches.length === 1)this.commitTime(matches[0].value, field === "single" ? undefined : field);
      else this.restoreCommittedTime(field);
    } else if (this.erasedTimeField === field) {
      this.clearErasedTime();
    } else {
      this.restoreCommittedTime(field);
    }
    this.syncTimeInputElement(target, field);
  }
  private rememberCommittedTimes(): void {
    this.erasedTimeField = undefined;
    if (this.isDateTime) {
      if (this.isRange) {
        const value = this.value;
        if (Array.isArray(value) && value.length === 2) {
          this.committedTimeValue.start = timePart(value[0]);
          this.committedTimeValue.end = timePart(value[1]);
        } else if (!this.doNotUpdateInputValue) {
          this.committedTimeValue.start = undefined;
          this.committedTimeValue.end = undefined;
        }
        return;
      }
      this.committedTimeValue.single = timePart(this.value);
      return;
    }
    if (!this.isTime) return;
    const value = this.value;
    if (this.isRange) {
      if (Array.isArray(value) && value.length === 2) {
        this.committedTimeValue.start = value[0];
        this.committedTimeValue.end = value[1];
      } else if (!this.doNotUpdateInputValue) {
        this.committedTimeValue.start = undefined;
        this.committedTimeValue.end = undefined;
      }
      return;
    }
    this.committedTimeValue.single = typeof value === "string" ? value : undefined;
  }
  private getInputISODate(text: string): string {
    if (!text) return undefined;
    const value = this.maskSettings.getUnmaskedValue(text);
    if (!value) return undefined;
    if (this.isDateTime) return isDateTimeValue(value) ? value : undefined;
    if (this.isTime) return parseTimeMinutes(value) !== undefined ? value : undefined;
    return !!parseISODate(value) ? value : undefined;
  }
  private isInputIncomplete(text: string): boolean {
    return this.hasInputText(text) && !this.getInputISODate(text);
  }
  private normalizeInputText(text: string): string {
    const iso = this.getInputISODate(text);
    return !!iso ? this.maskSettings.getMaskedValue(iso) : text;
  }

  public get inputValue(): string {
    return this._inputValue || this.emptyInputText;
  }
  public set inputValue(val: string) {
    if (this.writeTimeDraft("single", val)) return;
    let value: string = this.maskSettings.getUnmaskedValue(val);
    const isIncomplete = this.isDateTime ? !isDateTimeValue(value) : !value;
    this._inputValue = isIncomplete ? val : this.maskSettings.getMaskedValue(value);
    if (isIncomplete) value = undefined;
    this.setValueFromInput(value, isIncomplete);
    this.updateTimeList();
  }
  public get startInputValue(): string {
    return this._startInputValue || this.emptyInputText;
  }
  public set startInputValue(val: string) {
    if (this.writeTimeDraft("start", val)) return;
    this._startInputValue = this.normalizeInputText(val);
    this.onRangeInputChanged(this.getInputISODate(val));
  }
  public get endInputValue(): string {
    return this._endInputValue || this.emptyInputText;
  }
  public set endInputValue(val: string) {
    if (this.writeTimeDraft("end", val)) return;
    this._endInputValue = this.normalizeInputText(val);
    this.onRangeInputChanged(this.getInputISODate(val));
  }
  // The fields are drafts: the value is [start, end] only while both are complete and ordered.
  private onRangeInputChanged(viewISODate?: string): void {
    const start = this.getInputISODate(this._startInputValue);
    const end = this.getInputISODate(this._endInputValue);
    const value = !!start && !!end && start <= end ? [start, end] : undefined;
    this.setValueFromInput(value, true);
    this.updateCalendarValue(viewISODate);
    this.updateEditorButtons();
    this.updateTimeList();
  }
  private restoreOpenedInputDraft(): void {
    if (!this.openedInputDraft || !Helpers.isTwoValueEquals(this.value, this.openedQuestionValue)) {
      this.updateInputValue();
      return;
    }
    this.rememberCommittedTimes();
    this._inputValue = this.openedInputDraft.single;
    this._startInputValue = this.openedInputDraft.start;
    this._endInputValue = this.openedInputDraft.end;
    if (this.maskInputAdapters.length > 0) {
      const texts = this.isRange ? [this._startInputValue, this._endInputValue] : [this._inputValue];
      this.maskInputAdapters.forEach((adapter, index) => {
        adapter.updateInputElementValue(this.getInputISODate(texts[index]));
      });
    }
    this.updateTimeList();
  }
  private updateInputValue(): void {
    if (this.doNotUpdateInputValue) return;
    this.rememberCommittedTimes();
    const value = this.value;
    if (this.isRange) {
      const hasValue = Array.isArray(value);
      this._startInputValue = hasValue ? this.maskSettings.getMaskedValue(value[0]) : undefined;
      this._endInputValue = hasValue ? this.maskSettings.getMaskedValue(value[1]) : undefined;
    } else {
      this._inputValue = this.maskSettings.getMaskedValue(typeof value === "string" ? value : "");
    }
    this.updateMaskAdapterValues();
    this.updateTimeList();
  }
  private calendarToQuestionValue(val: any): any {
    if (Array.isArray(val)) return val.map(date => Helpers.convertDateToString(date));
    return !!val ? Helpers.convertDateToString(val) : undefined;
  }
  private updateCalendarValue(viewISODate?: string): void {
    if (this.isTime) return;
    this.syncDateTimeRangeCalendarLimits();
    if (this.isDateTime && this.isRange) {
      const date = toISODate(viewISODate) || toISODate(this.getInputISODate(this.draftOf(this.activeField())));
      this.calendar.value = date;
      if (!!date)this.calendar.viewDate = date;
      return;
    }
    if (this.isRange) {
      const value = isRangeValue(this.value) ? this.value : undefined;
      const [start, end] = this.getRangeInputDates();
      const single = !value && !!start !== !!end ? (start || end) : undefined;
      this.calendar.value = !!value ? [toISODate(value[0]), toISODate(value[1])] : undefined;
      this.calendar.setRangeStart(!!single ? toISODate(single) : undefined);
      const viewDate = toISODate(viewISODate);
      if (!!viewDate) {
        this.calendar.viewDate = viewDate;
      }
      return;
    }
    const date = toISODate(this.value);
    this.calendar.value = date;
    if (!!date) {
      this.calendar.viewDate = date;
    }
  }
  private syncCalendarRange(): void {
    this.calendar.range = this.isRange && !this.isDateTime;
  }
  private onRangeChanged(): void {
    this.syncCalendarRange();
    if (this.isLoadingFromJson) return;
    this._inputValue = undefined;
    this._startInputValue = undefined;
    this._endInputValue = undefined;
    const val = this.value;
    const committed = (item: any): boolean => this.isTime ? parseTimeMinutes(item) !== undefined : this.isDateTime ? isDateTimeValue(item) : !!parseISODate(item);
    let newValue: any = undefined;
    if (this.isRange) {
      if (committed(val)) newValue = [val, val];
    } else if (Array.isArray(val) && committed(val[0])) {
      newValue = val[0];
    }
    if (!Helpers.isTwoValueEquals(this.value, newValue)) {
      this.value = newValue;
    }
    this.updateInputValue();
    this.updateCalendarValue();
    this.updateEditorButtons();
    if (this.maskInputAdapters.length > 0) {
      this.createMaskAdapters();
    }
  }
  protected onChangeQuestionValue(newValue: any): void {
    super.onChangeQuestionValue(newValue);
    this.updateInputValue();
    this.updateCalendarValue();
    this.updateEditorButtons();
  }
  protected onSetData(): void {
    if (this.maskSettings.updateFormatFromSurvey()) {
      this.onMaskFormatChanged();
    }
    super.onSetData();
    this.updateFirstDayOfWeek();
  }
  // A stored question value wins, including when it equals the current survey day.
  // Otherwise an explicit regionalFormat.firstDayOfWeek, then the format locale. 0 is Sunday.
  public getInheritedFirstDayOfWeek(): number {
    const explicit = this.getSurveyFormatValue("firstDayOfWeek");
    if (typeof explicit === "number" && explicit >= 0 && explicit <= 6) return explicit;
    return getFirstDayOfWeek(this.getFormatLocale());
  }
  public getStoredFirstDayOfWeek(): any {
    return this.getPropertyValueWithoutDefault("firstDayOfWeek");
  }
  private updateFirstDayOfWeek(): void {
    this.calendar.firstDayOfWeek = this.firstDayOfWeek;
  }
  protected updateCssClasses(res: any, css: any): void {
    super.updateCssClasses(res, css);
    updateListCssValues(res, css);
  }
  protected calcCssClasses(css: any): any {
    const classes = super.calcCssClasses(css);
    this.applyTimeListCss(classes);
    return classes;
  }
  public localeChanged(): void {
    // The drafts are read in the current format before the mask switches to the new one.
    const drafts = [this.getInputISODate(this._startInputValue), this.getInputISODate(this._endInputValue)];
    super.localeChanged();
    this.maskSettings.localeChanged();
    this.onMaskFormatChanged();
    if (this.isRange) {
      this._startInputValue = !!drafts[0] ? this.maskSettings.getMaskedValue(drafts[0]) : undefined;
      this._endInputValue = !!drafts[1] ? this.maskSettings.getMaskedValue(drafts[1]) : undefined;
    }
    if (!!this.calendarViewModelValue) {
      this.calendarViewModelValue.locale = this.getLocale();
    }
    if (!!this.popupModelValue) {
      this.popupModelValue.locale = this.getLocale();
    }
    this.updateFirstDayOfWeek();
    this.updateTimeList();
  }
  protected onReadOnlyChanged(): void {
    super.onReadOnlyChanged();
    if (this.isInputReadOnly && !!this.popupModelValue) {
      this.popupModelValue.hide();
    }
    this.updateEditorButtons();
  }
  protected onPropertyValueChanged(name: string, oldValue: any, newValue: any): void {
    super.onPropertyValueChanged(name, oldValue, newValue);
    if (["min", "max", "minValueExpression", "maxValueExpression"].indexOf(name) > -1) {
      this.setRenderedMinMax();
      this.updateTimeList();
    }
    if (name === "selectionMode") {
      this.onRangeChanged();
      // The content css depends on range (container queries stack the two fields in a narrow question)
      this.updateElementCss();
      if (this.pickerType === "dateTime") {
        this.refreshPattern();
        if (!this.isDateTime)this.disposeTimeList();
        this.syncPopupContent();
        if (!!this.popupModelValue)this.updateMobileMode();
      }
    }
    if (name === "pickerType") {
      this.updateRangeErrorLocalization();
      this.refreshPattern();
      this.syncCalendarRange();
      this.syncDateTimeRangeCalendarLimits();
      if (!this.isTime && !this.isDateTime)this.disposeTimeList();
      this.syncPopupContent();
      this.updateEditorButtons();
      if (!this.isCurrentValueCompatible())this.value = undefined;
      this.updateTimeList();
    }
    if (name === "datePattern" && !this.isTime) {
      this.refreshPattern();
    }
    if (name === "timePattern") {
      this.refreshPattern();
      this.updateTimeList();
    }
    if (name === "timeStep") {
      this.updateTimeList();
    }
    if (name === "timeView") {
      const keepChooser = this.isTime || this.isDateTime;
      if (!keepChooser)this.disposeTimeList();
      else if (!this.isMultiSection)this.disposeTimeSections();
      this.syncPopupContent();
      this.updateTimeList(true);
      this.updateEditorButtons();
      if (!!this.popupModelValue)this.updateMobileMode();
    }
    if (name === "firstDayOfWeek") {
      this.updateFirstDayOfWeek();
    }
    if (["value", "allowClear"].indexOf(name) > -1) {
      this.updateEditorButtons();
    }
  }

  public onSurveyLoad(): void {
    super.onSurveyLoad();
    this.syncCalendarRange();
    this.setRenderedMinMax();
    this.updateInputValue();
    this.updateCalendarValue();
    this.updateEditorButtons();
  }
  protected runConditionCore(properties: HashTable<any>): void {
    super.runConditionCore(properties);
    if (!!this.minValueExpression || !!this.maxValueExpression) {
      this.setRenderedMinMax(properties);
    }
  }
  private setRenderedLimit(name: "min" | "max", properties: HashTable<any>): void {
    const expression = name === "min" ? "minValueExpression" : "maxValueExpression";
    const rendered = name === "min" ? "renderedMin" : "renderedMax";
    const set = (val: any): void => {
      const renderedValue = this.isTime ? val : Helpers.convertValToQuestionVal(val, "date");
      this.setPropertyValue(rendered, renderedValue);
      if (!this.isTime)this.calendar[name] = toISODate(this.getPropertyValue(rendered));
    };
    if (!this.runExpressionByProperty(expression, properties, set)) {
      set(this[name]);
    }
  }
  private setRenderedMinMax(properties: HashTable<any> = null): void {
    this.setRenderedLimit("min", properties);
    this.setRenderedLimit("max", properties);
    this.syncDateTimeRangeCalendarLimits();
  }
  // A date-time range keeps the question limits and tightens them with the other field.
  // The end calendar starts at the start day, and the start calendar ends at the end day.
  private syncDateTimeRangeCalendarLimits(): void {
    if (this.isTime) return;
    let min = toISODate(this.renderedMin);
    let max = toISODate(this.renderedMax);
    if (this.isDateTime && this.isRange) {
      const field = this.activeField();
      if (field === "end") {
        const start = toISODate(this.getInputISODate(this._startInputValue));
        if (!!start && (!min || start.getTime() > min.getTime())) min = start;
      } else if (field === "start") {
        const end = toISODate(this.getInputISODate(this._endInputValue));
        if (!!end && (!max || end.getTime() < max.getTime())) max = end;
      }
    }
    this.calendar.min = min;
    this.calendar.max = max;
  }

  private isMaskInputIncomplete(): boolean {
    if (this.isRange) return this.isInputIncomplete(this._startInputValue) || this.isInputIncomplete(this._endInputValue);
    return this.isEmpty() && this.hasInputText(this._inputValue);
  }
  private getRangeInputDates(): Array<string> {
    return [this.getInputISODate(this._startInputValue), this.getInputISODate(this._endInputValue)];
  }
  private get isRangeReversed(): boolean {
    if (!this.isRange) return false;
    const [start, end] = this.getRangeInputDates();
    return !!start && !!end && start > end;
  }
  private get isRangeIncomplete(): boolean {
    if (!this.isRange) return false;
    const [start, end] = this.getRangeInputDates();
    return !!start !== !!end;
  }
  private getRangeIncompleteErrorText(): string {
    return this.getLocalizationString(this.isTime ? "timeRangeIncompleteError" : "dateRangeIncompleteError");
  }
  // The dates to check against min and max: the value, or both complete fields in range mode.
  private getCheckedValues(): Array<any> {
    return this.isRange
      ? [this.getInputISODate(this._startInputValue), this.getInputISODate(this._endInputValue)]
      : [this.value];
  }
  private getCheckedDates(): Array<Date> {
    return this.getCheckedValues().map(val => toISODate(val)).filter(date => !!date);
  }
  private get isValueLessMin(): boolean {
    return this.isOutsideLimit(this.renderedMin, false);
  }
  private get isValueGreaterMax(): boolean {
    return this.isOutsideLimit(this.renderedMax, true);
  }
  private isOutsideLimit(limit: string, above: boolean): boolean {
    if (this.isTime) {
      const bound = parseTimeMinutes(limit);
      return bound !== undefined && this.getCheckedClockMinutes().some(time => above ? time > bound : time < bound);
    }
    const bound = toISODate(limit);
    if (!bound) return false;
    const time = bound.getTime();
    return this.getCheckedDates().some(date => above ? date.getTime() > time : date.getTime() < time);
  }
  private getCheckedClockMinutes(): Array<number> {
    return this.getCheckedClockTimes().map(time => parseTimeMinutes(time)).filter(time => time !== undefined);
  }
  private getMinMaxErrorText(errorText: string, value: string): string {
    if (Helpers.isValueEmpty(value)) return errorText;
    const shown = this.isTime ? value : Helpers.convertDateToString(toISODate(value));
    return errorText.replace("{0}", this.maskSettings.getMaskedValue(shown));
  }
  private createUpdatableError(getText: () => string, propertyName?: string): SurveyError {
    const text = getText();
    const locSource = !!propertyName ? this.getLocalizableString(propertyName) : undefined;
    const error = new CustomError(text, this, locSource);
    error.onUpdateErrorTextCallback = err => { err.text = getText(); };
    return error;
  }
  protected onCheckForErrors(errors: Array<SurveyError>, isOnValueChanged: boolean, fireCallback: boolean): void {
    super.onCheckForErrors(errors, isOnValueChanged, fireCallback);
    const removeRequiredError = (): void => {
      const reqIdx = errors.findIndex(e => e.getErrorType() === "required");
      if (reqIdx >= 0) errors.splice(reqIdx, 1);
    };
    if (this.isMaskInputIncomplete()) {
      removeRequiredError();
      errors.push(new PatternIncompleteError(null, this));
    } else if (this.isRangeIncomplete) {
      removeRequiredError();
      errors.push(this.createUpdatableError(() => this.getRangeIncompleteErrorText()));
    } else if (this.isRangeReversed) {
      removeRequiredError();
      errors.push(this.createUpdatableError(() => this.rangeErrorText, "rangeErrorText"));
    }
    if (this.isValueLessMin) {
      errors.push(this.createUpdatableError(() => this.getMinMaxErrorText(this.minErrorText, this.renderedMin), "minErrorText"));
    }
    if (this.isValueGreaterMax) {
      errors.push(this.createUpdatableError(() => this.getMinMaxErrorText(this.maxErrorText, this.renderedMax), "maxErrorText"));
    }
    if (this.isValueOffStep) {
      errors.push(this.createUpdatableError(() => this.getLocalizationString("stepError").replace("{0}", String(this.timeStep))));
    }
  }
  private get isValueOffStep(): boolean {
    return this.getCheckedClockTimes().some(time => this.isTimeOffStep(time));
  }
  private getCheckedClockTimes(): Array<string> {
    if (this.isTime) return this.getCheckedValues().filter(val => parseTimeMinutes(val) !== undefined);
    if (!this.isDateTime) return [];
    return this.getCheckedValues().map(val => timePart(val)).filter(time => !!time);
  }
  private isTimeOffStep(time: string): boolean {
    const minutes = parseTimeMinutes(time);
    if (minutes === undefined) return false;
    const items = this.timeItems;
    if (items.length === 0) return false;
    // The first slot is min, or 00:00 when min is unset. The last slot can sit before max.
    const first = parseTimeMinutes(items[0].value);
    if (first !== undefined && minutes < first) return false;
    const max = parseTimeMinutes(this.clockBound(this.renderedMax));
    if (max !== undefined && minutes > max) return false;
    return !items.some(item => parseTimeMinutes(item.value) === minutes);
  }
  protected verifyValueCore(val: any, context: IVerifyDataContext): boolean {
    if (!super.verifyValueCore(val, context)) return false;
    if (Helpers.isValueEmpty(val)) return true;
    const valid = this.isTime
      ? (this.isRange ? isTimeRangeValue(val) : parseTimeMinutes(val) !== undefined)
      : this.isDateTime
        ? (this.isRange ? isDateTimeRangeValue(val) : isDateTimeValue(val))
        : (this.isRange ? isRangeValue(val) : !!parseISODate(val));
    if (valid) return true;
    if (context.checks.reportInvalidValueTypes) {
      context.addIssue("invalidValueType", undefined, val, this);
    }
    return false;
  }

  private setInputText(target: any, text: string): void {
    if (!this.isRange) {
      this.inputValue = text;
      return;
    }
    const index = this.inputElements.indexOf(target);
    if (index === 0) {
      this.startInputValue = text;
    } else if (index === 1) {
      this.endInputValue = text;
    }
  }
  protected onBlurCore(event: any): void {
    const target = event?.target;
    const inside = this.isFocusInsideQuestion(event);
    // A button also has a string value, and that value is empty. Writing it back would clear the field.
    if (!!target && target.tagName === "INPUT" && typeof target.value === "string") {
      if (!this.keepCommittedTimeInput(target, target.value)) {
        this.setInputText(target, target.value);
      }
      if (!inside)this.settleTimeDraft(target);
    }
    // The popup can be inside the question's element. Its own blur is checked when it closes.
    if (!inside && !target?.closest?.(".sv-popup"))this.validateVisited();
    if (inside && this.isOtherInput(event))this.settleTimeDraft(target);
    if (inside || !this.isPopupVisible || !this.closesOnFieldBlur) return;
    this.popupModelValue.hide();
  }
  protected supportEmptyValidation(): boolean { return true; }
  // The survey's validateVisitedEmptyFields: the respondent leaves the question and its popup, and it is still empty
  private validateVisited(): void {
    super.onBlurCore(undefined);
  }
  // The question has the focus after its popup closes: a field or a button had it, or the popup returns it.
  private isFocusKeptOnClose(): boolean {
    const root = this.pickerFocusRoot;
    const active = !!root ? (<any>root.getRootNode()).activeElement : undefined;
    if (!active) return false;
    return !!active.closest(".sv-popup") ? this.popupModelValue.isFocusedContent : root.contains(active);
  }
  // The focus goes from one field of a range to the other
  private isOtherInput(event: any): boolean {
    const next = event?.relatedTarget;
    return !!next && next.tagName === "INPUT" && event.target?.tagName === "INPUT" && !next.closest(".sv-popup");
  }
  // A popup that took the focus hides when that focus leaves it. A mobile date sheet closes from the overlay.
  private get closesOnFieldBlur(): boolean {
    return !this.popupModelValue.isFocusedContent && (!this.isMobile || this.isTime);
  }
  private isFocusInsideQuestion(event: any): boolean {
    const next = event?.relatedTarget;
    const rootClass = (this.cssClasses?.root || "").split(" ")[0];
    const root = !!rootClass && !!event?.target && typeof event.target.closest === "function" ? event.target.closest("." + rootClass) : undefined;
    if (!!root && !!next && root.contains(next)) return true;
    // The list is mounted on the page body. A click on a slot or Apply leaves the question, and
    // settling that blur would write the old input back and close the list before Apply runs.
    return !!next && typeof next.closest === "function" && !!next.closest(".sv-popup");
  }
  public onKeyUp = (event: any): void => {
    const target = event?.target;
    if (!target || typeof target.value !== "string") return;
    if (this.isTime || !!this.getInputISODate(target.value)) {
      const field = this.fieldOf(target);
      this.setInputText(target, target.value);
      if (this.isTime)this.syncTimeInputElement(target, field);
    }
    // Typing into a desktop time list field (closed with Escape, say) opens the list filtered by the text
    if (this.isTime && !this.isMultiSection && !this.isMobile && !this.isInputReadOnly && !this.isPopupVisible && this.isTypingKey(event)) {
      this.keepTypedFilter = true;
      this.openPopupForField(this.fieldOf(target));
    }
  };
  // Set while a list opened by typing is shown: the typed text keeps filtering it
  private keepTypedFilter: boolean = false;
  private isTypingKey(event: any): boolean {
    const key = event?.key;
    return typeof key === "string" && (key.length === 1 || key === "Backspace" || key === "Delete") && !event.ctrlKey && !event.metaKey && !event.altKey;
  }
  public onKeyDown = (event: any): void => {
    if (this.isInputReadOnly || !event) return;
    const keyCode = event.keyCode || event.which;
    if (this.isKey(event.key, keyCode, "Tab", 9)) {
      if (this.isPopupVisible) {
        if (this.isTime && this.isMultiSection && !this.erasedTimeField) {
          const value = this.timeSectionsValue?.selectFocused();
          if (!!value)this.commitTime(value, this.timeField(this.getFieldFromEvent(event)));
        } else if (this.isTime && !this.isMultiSection) {
          this.commitFocusedTime(event);
        }
        this.tabClosesPopup = true;
        this.hidePopup();
        setTimeout(() => { this.tabClosesPopup = false; }, 0);
      }
      return;
    }
    if (this.isKey(event.key, keyCode, "Escape", 27)) {
      if (this.isPopupVisible) {
        if (this.isTime) {
          const field = this.fieldOf(event.target);
          this.restoreCommittedTime(field);
          this.syncTimeInputElement(event.target, field);
        }
        this.hidePopup();
        this.consumeKey(event);
      }
      return;
    }
    const timeList = this.isTime;
    const down = this.isKey(event.key, keyCode, "ArrowDown", 40);
    const up = this.isKey(event.key, keyCode, "ArrowUp", 38);
    const left = this.isKey(event.key, keyCode, "ArrowLeft", 37);
    const right = this.isKey(event.key, keyCode, "ArrowRight", 39);
    if (timeList && this.isMultiSection) {
      const field = this.getFieldFromEvent(event);
      const samePopup = this.isPopupVisible && this.openedPopupTarget === field;
      if (down || up || ((left || right) && samePopup)) {
        if (!samePopup) {
          if (!down) return;
          this.openPopupForField(field);
        }
        this.erasedTimeField = undefined;
        this.timeSectionsValue?.move(right ? 1 : left ? -1 : 0, down ? 1 : up ? -1 : 0);
        this.consumeKey(event);
        return;
      }
      if (samePopup && (this.isKey(event.key, keyCode, "Enter", 13) || this.isKey(event.key, keyCode, " ", 32))) {
        if (this.closeErasedTime(event, keyCode)) return;
        if (!this.timeSectionsValue?.selectFocused()) return;
        this.consumeKey(event);
        return;
      }
    }
    if (timeList && (down || up)) {
      const field = this.getFieldFromEvent(event);
      const samePopup = this.isPopupVisible && this.openedPopupTarget === field;
      if (!samePopup) {
        if (!down) return;
        this.openPopupForField(field);
      }
      this.moveTimeListFocus(up);
      this.consumeKey(event);
      return;
    }
    if (timeList && this.isPopupVisible && (this.isKey(event.key, keyCode, "Enter", 13) || this.isKey(event.key, keyCode, " ", 32))) {
      if (!this.commitTimeSlot(event)) {
        this.closeErasedTime(event, keyCode);
        return;
      }
      this.consumeKey(event);
      return;
    }
    if (!timeList && down && !this.isTime && !this.isPopupVisible) {
      this.openPopupForField(this.getFieldFromEvent(event));
      this.consumeKey(event);
    }
  };
  // Enter in an erased field with no slot focused closes the popup, and the hidden popup clears the time
  private closeErasedTime(event: any, keyCode: number): boolean {
    if (!this.erasedTimeField || !this.isKey(event.key, keyCode, "Enter", 13)) return false;
    this.hidePopup();
    this.consumeKey(event);
    return true;
  }
  private isKey(key: string, keyCode: number, name: string, code: number): boolean {
    return key === name || keyCode === code;
  }
  private consumeKey(event: any): void {
    if (typeof event.preventDefault === "function") event.preventDefault();
    if (typeof event.stopPropagation === "function") event.stopPropagation();
  }
  private getFieldFromEvent(event: any): PickerField {
    return this.fieldOf(event?.target);
  }
  private openPopupForField(field: string): void {
    if (field === "start" || field === "end")this.activeTimeField = field;
    if (this.isInputReadOnly) return;
    if (this.isPopupVisible && this.openedPopupTarget === field) return;
    this.openedPopupTarget = field;
    this.openPopup();
  }
  private moveTimeListFocus(reverse: boolean): void {
    const list = this.timeListValue?.list;
    if (!list) return;
    if (reverse) list.focusPrevVisibleItem();
    else list.focusNextVisibleItem();
    list.scrollToFocusedItem();
  }
  // Enter and Space remember the focused row. Tab writes it before the popup closes.
  private commitTimeSlot(event: any): boolean {
    const item = this.focusedTimeSlot();
    if (!item) return false;
    this.selectTime(item.id, this.timeField(this.getFieldFromEvent(event)));
    this.writeTimeInput(event, item.id);
    return true;
  }
  private commitFocusedTime(event: any): boolean {
    const item = this.focusedTimeSlot();
    if (!item) return false;
    this.commitTime(item.id, this.timeField(this.getFieldFromEvent(event)));
    this.writeTimeInput(event, item.id);
    return true;
  }
  private focusedTimeSlot(): IAction {
    const list = this.timeListValue?.list;
    if (!list) return undefined;
    const visible = list.visibleItems;
    let item = !!list.focusedItem && visible.indexOf(list.focusedItem) > -1 ? list.focusedItem : undefined;
    if (!!this.erasedTimeField) return item;
    if (!item) item = visible.filter(action => action.id === list.selectedItem?.id)[0];
    if (!item && visible.length === 1) item = visible[0];
    return item;
  }
  private timeField(field: string): "start" | "end" | undefined {
    return field === "start" || field === "end" ? field : undefined;
  }
  private writeTimeInput(event: any, value: string): void {
    const field = this.getFieldFromEvent(event);
    const adapter = this.maskInputAdapters[this.fieldIndex(field)];
    if (!!adapter) adapter.updateInputElementValue(value);
    if (!!event?.target && typeof event.target.value === "string") {
      event.target.value = this.maskSettings.getMaskedValue(value);
    }
  }
  private onTimeBeforeInput = (event: any): void => {
    const target = event?.target;
    if (!this.isTime || !target || typeof target.value !== "string") return;
    const field = this.fieldOf(target);
    this.setInputText(target, target.value);
    this.syncTimeInputElement(target, field);
  };
  private createMaskAdapters(): void {
    this.deleteMaskAdapters();
    const elements = this.inputElements;
    const values = this.timeMaskValues();
    if (this.isRange) {
      if (!!elements[0]) {
        this.maskInputAdapters.push(new InputElementAdapter(this.maskSettings, elements[0], values[0]));
      }
      if (!!elements[1]) {
        this.maskInputAdapters.push(new InputElementAdapter(this.endMask, elements[1], values[1]));
      }
    } else if (!!elements[0]) {
      this.maskInputAdapters.push(new InputElementAdapter(this.maskSettings, elements[0], values[0]));
    }
    elements.forEach(input => {
      if (!!input) input.addEventListener("beforeinput", this.onTimeBeforeInput);
    });
  }
  private deleteMaskAdapters(): void {
    this.inputElements.forEach(input => {
      if (!!input) input.removeEventListener("beforeinput", this.onTimeBeforeInput);
    });
    this.maskInputAdapters.forEach(adapter => adapter.dispose());
    this.maskInputAdapters = [];
  }
  private attachPickerFocusOut(el: HTMLElement): void {
    this.detachPickerFocusOut();
    if (!el || typeof el.addEventListener !== "function") return;
    this.pickerFocusRoot = el;
    el.addEventListener("focusout", this.onPickerFocusOut);
    el.addEventListener("keydown", this.onPickerKeyDown);
  }
  private detachPickerFocusOut(): void {
    if (!!this.pickerFocusRoot) {
      this.pickerFocusRoot.removeEventListener("focusout", this.onPickerFocusOut);
      this.pickerFocusRoot.removeEventListener("keydown", this.onPickerKeyDown);
      this.pickerFocusRoot = undefined;
    }
  }
  // A time list does not take the focus, so after a click on the picker button Escape comes to that button.
  // The inputs and the popup handle their own Escape.
  private onPickerKeyDown = (event: KeyboardEvent): void => {
    const target = event?.target as HTMLElement;
    if (!target || target.tagName === "INPUT" || !!target.closest(".sv-popup")) return;
    if (!this.isPopupVisible || !this.isKey(event.key, event.keyCode, "Escape", 27)) return;
    if (this.isTime)this.restoreCommittedTime(this.activeField());
    this.hidePopup();
    this.consumeKey(event);
  };
  // Vue and Angular bind blur on the input only. The picker button can keep the focus after it opens the popup.
  private onPickerFocusOut = (event: FocusEvent): void => {
    const target = event?.target as HTMLElement;
    if (!target || this.inputElements.indexOf(target as HTMLInputElement) >= 0) return;
    this.onBlur(event);
  };
  private updateMaskAdapterValues(): void {
    if (this.maskInputAdapters.length === 0) return;
    const values = this.timeMaskValues();
    this.maskInputAdapters.forEach((adapter, index) => adapter.updateInputElementValue(values[index]));
  }
  private timeMaskValues(): Array<any> {
    if (!this.isRange) return [this.value];
    if (Array.isArray(this.value) && this.value.length === 2) return this.value;
    return [
      this.committedTimeValue.start || this.getInputISODate(this._startInputValue),
      this.committedTimeValue.end || this.getInputISODate(this._endInputValue)
    ];
  }
  private keepCommittedTimeInput(target: any, text: string): boolean {
    const field = this.fieldOf(target);
    // A date that is erased partly gives way to the last complete one. With no complete date the entry stays and reports an error.
    if (!this.isTime && this.isInputIncomplete(text) && !!this.getInputISODate(this.draftOf(field))) {
      this.syncTimeInputElement(target, field);
      return true;
    }
    if (!this.isTime || this.hasInputText(text)) return false;
    if (!this.committedTimeValue[field]) return false;
    this.syncTimeInputElement(target, field);
    return true;
  }
  public afterRenderQuestionElement(el: HTMLElement): void {
    if (!!el) {
      const inputs = el instanceof HTMLInputElement ? [el] : Array.prototype.slice.call(el.querySelectorAll("input"));
      this.inputElements = inputs.slice(0, 2);
      this.createMaskAdapters();
      this.attachPickerFocusOut(el);
    }
    super.afterRenderQuestionElement(el);
  }
  public beforeDestroyQuestionElement(el: HTMLElement): void {
    this.detachPickerFocusOut();
    this.deleteMaskAdapters();
    this.inputElements = [];
    super.beforeDestroyQuestionElement(el);
  }
  public dispose(): void {
    clearTimeout(this.requestedPartTimer);
    this.requestedPartTimer = undefined;
    this.detachPickerFocusOut();
    this.deleteMaskAdapters();
    this.disposeEndMask();
    if (!!this.popupModelValue) {
      this.popupModelValue.dispose();
      this.popupModelValue = undefined;
    }
    this.forEachEditorButtons(container => container.dispose());
    this.editorButtonsValue = {};
    if (!!this.calendarViewModelValue) {
      this.calendarViewModelValue.dispose();
      this.calendarViewModelValue = undefined;
    }
    this.disposeTimeList();
    this.calendarValue.dispose();
    super.dispose();
  }

  public get timeSectionsModel(): TimeSectionsModel {
    if (!this.isMultiSection || !(this.isDateTime || this.isTime)) return undefined;
    if (!this.timeSectionsValue) {
      this.timeSectionsValue = new TimeSectionsModel((value) => this.selectTime(value));
      this.applyTimeListCss();
    }
    return this.timeSectionsValue;
  }
  public get timeListModel(): ListModel {
    if (!this.isTime && !(this.isDateTime && !this.isMultiSection)) return undefined;
    if (!this.timeListValue) {
      this.timeListValue = new TimeListModel((value) => this.selectTime(value));
      this.timeListValue.setSearchEnabled(this.hasTimeListSearch);
      this.applyTimeListCss();
    }
    return this.timeListValue.list;
  }
  private applyTimeListCss(classes?: any): void {
    const listCss = (classes || this.cssClasses)?.list;
    if (!!this.timeListValue)this.timeListValue.setCssClasses(listCss);
    if (!!this.timeSectionsValue)this.timeSectionsValue.setCssClasses(listCss);
  }
  public get timeItems(): Array<{ value: string, text: string }> {
    const clock = this.clockOptions();
    return createTimeItems(clock.min, clock.max, clock.step, clock.hasSeconds, (value) => this.formatClock(value));
  }
  public get visibleTimeItems(): Array<{ value: string, text: string }> {
    return filterTimeItems(this.timeItems, this.getTimeFilterText());
  }
  private getTimeFilterText(): string {
    if (this.isDateTime) return "";
    const input = this.activeInputText;
    if (!input || input === this.emptyInputText) return "";
    const field = this.activeField();
    const committed = this.committedTimeValue[field];
    if (!!committed && input === this.maskSettings.getMaskedValue(committed)) return "";
    // Picking another slot stores it before the input changes. The text still in the field is the
    // value from when the list opened, so it must not hide the rest of the slots.
    const opened = this.openedInputDraft;
    const openedText = !!opened ? (field === "end" ? opened.end : field === "start" ? opened.start : opened.single) : undefined;
    if (this.isPopupVisible && input === openedText && !this.keepTypedFilter) return "";
    return input;
  }
  public selectTime(value: string, field?: "start" | "end"): void {
    this.erasedTimeField = undefined;
    const target = this.editingField(field);
    if (!!target)this.activeTimeField = target;
    if (this.isPopupVisible && !this.isTimeList) {
      this.committedTimeValue[target || "single"] = value;
      this.updateTimeList();
      return;
    }
    this.commitTime(value, target);
    if (this.isPopupVisible && this.isTimeList)this.hidePopup();
  }
  private commitTime(value: string, field?: "start" | "end"): void {
    this.erasedTimeField = undefined;
    const target = this.editingField(field);
    if (!!target)this.activeTimeField = target;
    const text = this.maskSettings.getMaskedValue(value);
    if (target === "start" || target === "end") {
      this.committedTimeValue[target] = value;
      if (this.isDateTime) {
        if (this.writeDateTimeField(target))this.discardPopupDraft = false;
        return;
      }
      this.discardPopupDraft = false;
      this.setDraft(target, text);
      this.syncRangeValue();
      return;
    }
    this.discardPopupDraft = false;
    this.committedTimeValue.single = value;
    if (this.isDateTime) {
      this.writeDateTime();
      return;
    }
    this.setDraft("single", text);
    if (this.value !== value)this.value = value;
  }
  private syncRangeValue(): void {
    const start = this.committedTimeValue.start;
    const end = this.committedTimeValue.end;
    const value = !!start && !!end && start <= end ? [start, end] : undefined;
    this.setValueFromInput(value, true);
    this.updateEditorButtons();
    this.updateTimeList();
  }
  private get activeInputText(): string {
    return this.draftOf(this.activeField()) || "";
  }
  private disposeTimeList(): void {
    if (this.isPopupVisible && this.isTime) {
      this.popupModelValue.hide();
    }
    if (!!this.timeListValue) {
      this.timeListValue.dispose();
      this.timeListValue = undefined;
    }
    this.disposeTimeSections();
  }
  private disposeTimeSections(): void {
    if (!!this.timeSectionsValue) {
      this.timeSectionsValue.dispose();
      this.timeSectionsValue = undefined;
    }
  }
  private updateTimeList(forceScroll = false): void {
    if (!(this.isTime || this.isDateTime)) return;
    // The combined popup is created before its time model, so the chooser has to exist before the slots are written.
    if (this.isDateTime && !(this.isMultiSection ? this.timeSectionsModel : this.timeListModel)) return;
    const field = this.activeField();
    const clock = this.clockOptions();
    const current = this.isDateTime && this.isRange
      ? (this.committedTimeValue[field] || timePart(this.getInputISODate(this.draftOf(field))))
      : this.isDateTime ? (timePart(this.value) || this.committedTimeValue.single) : this.committedTimeValue[field];
    const filter = this.hasTimeListSearch ? undefined : this.getTimeFilterText();
    const after = this.laterTimeBound();
    if (!!this.timeListValue) {
      const filterChanged = filter !== undefined && this.timeListValue.list.filterString !== filter;
      this.timeListValue.update({
        min: clock.min,
        max: clock.max,
        step: clock.step,
        hasSeconds: clock.hasSeconds,
        format: (value) => this.formatClock(value),
        selectedId: current,
        filter: filter,
        after: after,
        scroll: this.isPopupVisible,
        forceScroll: forceScroll
      });
      if (filterChanged && this.isPopupVisible) {
        this.popupModelValue.recalculatePositionAfterRender(true);
      }
    }
    if (this.isMultiSection && !!this.timeSectionsValue) {
      this.timeSectionsValue.update({
        min: clock.min,
        max: clock.max,
        step: clock.step,
        hasSeconds: clock.hasSeconds,
        selectedId: current,
        after: after,
        is12Hours: /h/.test(this.timePattern || ""),
        amLabel: this.meridiemLabel("00:00"),
        pmLabel: this.meridiemLabel("12:00")
      });
    }
  }
  // The end list drops times that are not later than the start. A later day keeps the whole clock.
  private laterTimeBound(): string {
    if (this.activeField() !== "end") return undefined;
    if (this.isTime) return this.committedTimeValue.start;
    if (!this.isDateTime || !this.isRange) return undefined;
    const start = this.getInputISODate(this._startInputValue);
    const startTime = timePart(start);
    if (!startTime) return undefined;
    const endDay = this.selectedDate();
    if (!endDay || Helpers.convertDateToString(endDay) !== start.substring(0, 10)) return undefined;
    return startTime;
  }
  private meridiemLabel(value: string): string {
    const source = this.isDateTime ? this.formatClock(value) : (this.maskSettings.getMaskedValue(value) || "");
    const label = source.replace(/[\d:.\s]/g, "");
    return label || (value === "12:00" ? "PM" : "AM");
  }
  // The time column shows a clock, while the field shows the date and the time.
  private formatClock(value: string): string {
    if (!this.isDateTime) return this.maskSettings.getMaskedValue(value);
    const masked = this.maskSettings.getMaskedValue("2000-01-01T" + value);
    if (!masked) return value;
    const match = masked.match(/\d{1,2}:\d{2}(?::\d{2})?(?:\s*[APap][Mm])?/);
    return !!match ? match[0].replace(/\s+/g, " ").trim() : value;
  }
  // A date limit does not cut the time grid. A time, or the time half of a date-time, does.
  private clockBound(val: any): string {
    if (!this.isDateTime) return val;
    const part = timePart(val);
    if (!!part) return part;
    return typeof val === "string" && parseTimeMinutes(val) !== undefined ? val : undefined;
  }
  private clockOptions(): { min: string, max: string, step: number, hasSeconds: boolean } {
    return {
      min: this.clockBound(this.renderedMin),
      max: this.clockBound(this.renderedMax),
      step: this.timeStep,
      hasSeconds: !!(<any>this.maskSettings).hasSeconds
    };
  }
  private getPopupContent(): { name: string, data: any } {
    if (this.isDateTime) return { name: "sv-datetime", data: { model: this } };
    if (this.isTime && this.isMultiSection) return { name: "sv-time-sections", data: { model: this.timeSectionsModel } };
    if (this.isTime) return { name: "sv-list", data: { model: this.timeListModel } };
    return { name: "sv-calendar", data: { model: this.calendarViewModel } };
  }
  private syncPopupContent(): void {
    const popup = this.popupModelValue;
    if (!popup) return;
    const content = this.getPopupContent();
    popup.contentComponentName = content.name;
    popup.contentComponentData = content.data;
  }
  private isCurrentValueCompatible(): boolean {
    const value = this.value;
    if (Helpers.isValueEmpty(value)) return true;
    if (this.isDateTime) return this.isRange ? isDateTimeRangeValue(value) : isDateTimeValue(value);
    if (this.isTime) return this.isRange ? isTimeRangeValue(value) : parseTimeMinutes(value) !== undefined;
    return this.isRange ? isRangeValue(value) : !!parseISODate(value);
  }
}

function isDateTimeRangeValue(val: any): boolean {
  return Array.isArray(val) && val.length === 2 && isDateTimeValue(val[0]) && isDateTimeValue(val[1]) && val[0] <= val[1];
}
function isDateTimeValue(val: any): boolean {
  if (typeof val !== "string") return false;
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}(?::\d{2})?)$/.exec(val);
  if (!match) return false;
  return !!parseISODate(match[1]) && parseTimeMinutes(match[2]) !== undefined;
}
function timePart(val: any): string {
  if (typeof val !== "string") return undefined;
  const index = val.indexOf("T");
  if (index < 0) return undefined;
  const time = val.substring(index + 1);
  return parseTimeMinutes(time) !== undefined ? time : undefined;
}

function isTimeRangeValue(val: any): boolean {
  return Array.isArray(val) && val.length === 2 && parseTimeMinutes(val[0]) !== undefined && parseTimeMinutes(val[1]) !== undefined && val[0] <= val[1];
}
function getCorrectMinMax(min: any, max: any, isMax: boolean): any {
  const tMin = parseTimeMinutes(min);
  const tMax = parseTimeMinutes(max);
  if (tMin !== undefined && tMax !== undefined) {
    if (tMin > tMax) return isMax ? min : max;
    return isMax ? max : min;
  }
  const val = isMax ? max : min;
  const dMin = toISODate(min);
  const dMax = toISODate(max);
  if (!dMin || !dMax) return val;
  if (dMin.getTime() > dMax.getTime()) return isMax ? min : max;
  return val;
}
const isRangeMode = (obj: any): boolean => !!obj && obj.selectionMode === "range";
const isTimeMode = (obj: any): boolean => !!obj && obj.pickerType === "time";
const isDateTimeMode = (obj: any): boolean => !!obj && obj.pickerType === "dateTime";
const showsTimeSettings = (obj: any): boolean => isTimeMode(obj) || isDateTimeMode(obj);
const isDateMode = (obj: any): boolean => !obj || obj.pickerType !== "time";
function normalizeFirstDay(val: any): number | undefined {
  if (val === null || val === undefined || val === "") return undefined;
  const day = typeof val === "number" ? val : parseInt(val, 10);
  return day >= 0 && day <= 6 ? day : undefined;
}

Serializer.addClass(
  "datetimepicker",
  [
    { name: "pickerType", default: "date", choices: ["date", "time", "dateTime"] },
    { name: "selectionMode", default: "single", choices: ["single", "range"] },
    {
      name: "min",
      onSettingValue: (obj: any, val: any): any => getCorrectMinMax(val, obj.max, false)
    },
    {
      name: "max",
      nextToProperty: "*min",
      onSettingValue: (obj: any, val: any): any => getCorrectMinMax(obj.min, val, true)
    },
    "minValueExpression:expression",
    "maxValueExpression:expression",
    { name: "minErrorText", serializationProperty: "locMinErrorText" },
    { name: "maxErrorText", serializationProperty: "locMaxErrorText" },
    { name: "rangeErrorText", serializationProperty: "locRangeErrorText", dependsOn: "selectionMode", visibleIf: isRangeMode },
    {
      name: "timeView",
      default: "list",
      choices: ["list", "columns"],
      dependsOn: ["pickerType", "selectionMode"],
      visibleIf: showsTimeSettings
    },
    { name: "timeStep:number", default: 15, minValue: 1, dependsOn: ["pickerType", "selectionMode"], visibleIf: showsTimeSettings },
    { name: "placeholder", serializationProperty: "locPlaceholder", dependsOn: "selectionMode", visibleIf: (obj: any) => !isRangeMode(obj) },
    { name: "rangeStartPlaceholder", serializationProperty: "locRangeStartPlaceholder", dependsOn: "selectionMode", visibleIf: isRangeMode },
    { name: "rangeEndPlaceholder", serializationProperty: "locRangeEndPlaceholder", dependsOn: "selectionMode", visibleIf: isRangeMode },
    { name: "rangeStartLabel", serializationProperty: "locRangeStartLabel", dependsOn: "selectionMode", visibleIf: isRangeMode },
    { name: "rangeEndLabel", serializationProperty: "locRangeEndLabel", dependsOn: "selectionMode", visibleIf: isRangeMode },
    { name: "showRangeLabels:boolean", default: true, dependsOn: "selectionMode", visibleIf: isRangeMode },
    { name: "datePattern", dependsOn: "pickerType", visibleIf: isDateMode },
    {
      name: "timePattern",
      dependsOn: ["pickerType", "selectionMode"],
      visibleIf: showsTimeSettings,
      defaultFunc: (obj: QuestionDateTimePickerModel) => !!obj ? obj.getInheritedTimePattern() : (getLocaleDataValue("", "timePattern") || "hh:MM TT"),
      onSerializeValue: (obj: QuestionDateTimePickerModel) => obj.getStoredTimePattern()
    },
    {
      name: "firstDayOfWeek:number",
      dependsOn: "pickerType",
      visibleIf: isDateMode,
      choices: getFirstDayOfWeekChoices,
      defaultFunc: (obj: QuestionDateTimePickerModel) => !!obj ? obj.getInheritedFirstDayOfWeek() : getFirstDayOfWeek(""),
      onSerializeValue: (obj: QuestionDateTimePickerModel) => obj.getStoredFirstDayOfWeek()
    },
    { name: "allowClear:boolean", default: true }
  ],
  () => new QuestionDateTimePickerModel(""),
  "question"
);
QuestionFactory.Instance.registerQuestion("datetimepicker", (name: string) => {
  return new QuestionDateTimePickerModel(name);
});
