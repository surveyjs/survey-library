import { HashTable, Helpers } from "./helpers";
import { Serializer } from "./jsonobject";
import { property } from "./decorators";
import { LocalizableString } from "./localizablestring";
import { Question, QuestionValueType, IVerifyDataContext } from "./question";
import { QuestionFactory } from "./questionfactory";
import { SurveyError } from "./survey-error";
import { CustomError, PatternIncompleteError } from "./error";
import { InputMaskBase } from "./mask/mask_base";
import { InputElementAdapter } from "./mask/input_element_adapter";
import { PopupModel } from "./popup";
import { Action, IAction } from "./actions/action";
import { ActionContainer } from "./actions/container";
import { CalendarModel } from "./calendar/calendar";
import { CalendarViewModel } from "./calendar/calendar-view-model";
import { getFirstDayOfWeek, parseISODate } from "./calendar/date-utils";
import { getLocaleDataValue } from "./locale-data";
import { ListModel } from "./list";
import { createTimeItems, filterTimeItems, parseTimeMinutes, TimeListModel } from "./time-list";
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

export class QuestionDateTimePickerModel extends Question {
  private inputElements: Array<HTMLInputElement> = [];
  private maskInputAdapters: Array<InputElementAdapter> = [];
  private endMaskValue: InputMaskBase;
  private doNotUpdateInputValue: boolean = false;
  private calendarValue: CalendarModel;
  private calendarViewModelValue: CalendarViewModel;
  private popupModelValue: PopupModel;
  private timeListValue: TimeListModel;
  private timeSectionsValue: TimeSectionsModel;
  private activeTimeField: "single" | "start" | "end" = "single";
  private openedPopupTarget: string;
  private tabClosesPopup: boolean;
  private committedTimeValue: { single?: string, start?: string, end?: string } = {};
  private discardPopupDraft: boolean;
  private editorButtonsValue: { [field: string]: ActionContainer } = {};

  constructor(name: string) {
    super(name);
    this.setPropertyValue("maskSettings", this.createMaskSettings());
    this.calendarValue = new CalendarModel();
    this.calendarValue.onValueChanged.add((_, options) => {
      if (this.isDateTime) {
        this.updateTimeList();
        return;
      }
      if (this.isMobile || !!this.popupModelValue?.isVisible) return;
      this.value = this.calendarToQuestionValue(options.value);
    });
    this.calendarValue.onRangeStartSelected.add((_, options) => {
      if (!!this.popupModelValue?.isVisible) return;
      this._startInputValue = this.maskSettings.getMaskedValue(Helpers.convertDateToString(options.date));
      this._endInputValue = undefined;
      this.onRangeInputChanged();
    });
    this.calendarValue.onZoomChanged.add(() => {
      if (!!this.popupModelValue && this.popupModelValue.isVisible) {
        this.popupModelValue.recalculatePositionAfterRender(true);
      }
    });
    // isMobile writes the private _isMobile property, so the open popup hears that name.
    this.registerFunctionOnPropertyValueChanged("_isMobile", () => {
      if (!!this.popupModelValue)this.updateMobileMode();
    });
  }
  public getType(): string {
    return "datetimepicker";
  }
  public getValueType(): QuestionValueType {
    return this.range ? "array" : "string";
  }

  @property({ defaultValue: "date" }) pickerType: string;
  @property({ defaultValue: false }) range: boolean;
  @property({ defaultValue: true }) allowClear: boolean;
  // The clear button lives in the input, not in the question title.
  public get supportClearTitleAction(): boolean {
    return false;
  }
  @property({ localizable: true }) placeholder: string;
  @property({ localizable: true }) startPlaceholder: string;
  @property({ localizable: true }) endPlaceholder: string;
  @property() datePattern: string;
  @property({ defaultValue: "none" }) timeView: string;
  @property({ defaultValue: 15 }) step: number;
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
  @property() minValueExpression: string;
  @property() maxValueExpression: string;
  @property({ localizable: { defaultStr: "minError", markdown: true } }) minErrorText: string;
  @property({ localizable: { defaultStr: "maxError", markdown: true } }) maxErrorText: string;
  @property({ localizable: { defaultStr: "dateRangeError", markdown: true } }) rangeErrorText: string;
  @property() _inputValue: string;
  @property() _startInputValue: string;
  @property() _endInputValue: string;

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
  // Date and time share one popup only while a single value is edited.
  public get isDateTime(): boolean {
    return this.pickerType === "dateTime" && !this.range;
  }
  private get hasTimePopup(): boolean {
    return this.timeView === "list" || this.timeView === "multiSection";
  }
  private get isMultiSection(): boolean {
    return this.timeView === "multiSection";
  }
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
    const survey = this.getSurvey() as any;
    const explicit = !!survey && !!survey.getRegionalFormatValue ? survey.getRegionalFormatValue("timePattern") : undefined;
    if (typeof explicit === "string" && !!explicit) return explicit;
    const locale = !!survey && !!survey.getFormatLocale ? survey.getFormatLocale() : "";
    return getLocaleDataValue(locale, "timePattern") || "hh:MM TT";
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
    const survey = this.getSurvey() as any;
    const explicit = !!survey && !!survey.getRegionalFormatValue ? survey.getRegionalFormatValue("datePattern") : undefined;
    if (typeof explicit === "string" && !!explicit) return explicit;
    const locale = !!survey && !!survey.getFormatLocale ? survey.getFormatLocale() : "";
    return getLocaleDataValue(locale, "datePattern") || "mm/dd/yyyy";
  }
  endLoadingFromJson(): void {
    super.endLoadingFromJson();
    this.applyPattern();
    this.onMaskFormatChanged();
    // The question joins the survey before its own properties are read, and a change during
    // loading does not notify, so the calendar still has the survey's week start here.
    this.updateFirstDayOfWeek();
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
  // The masks read min and max on every input, and the adapters refresh themselves on a mask
  // property change, so the limits do not recreate the adapters and do not break an entry in progress.
  private updateMaskLimits(): void {
    const min = this.toMaskLimit(this.renderedMin);
    const max = this.toMaskLimit(this.renderedMax);
    [<any>this.maskSettings, <any>this.endMaskValue].forEach(mask => {
      if (!mask) return;
      if (mask.min !== min) mask.min = min;
      if (mask.max !== max) mask.max = max;
    });
  }
  private toMaskLimit(val: string): string {
    if (this.isTime) return parseTimeMinutes(val) !== undefined ? val : undefined;
    const date = toISODate(val);
    return !!date ? Helpers.convertDateToString(date) : undefined;
  }

  public get calendar(): CalendarModel {
    return this.calendarValue;
  }
  public get calendarViewModel(): CalendarViewModel {
    if (!this.calendarViewModelValue) {
      this.calendarViewModelValue = new CalendarViewModel(this.calendar);
      this.calendarViewModelValue.locale = this.getLocale();
    }
    return this.calendarViewModelValue;
  }
  public getRootClass(): string {
    return toCssClasses(this.cssClasses.root, this.range && this.cssClasses.rootRange);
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
    return this.startPlaceholder || this.emptyInputText;
  }
  public get renderedEndPlaceholder(): string {
    return this.endPlaceholder || this.emptyInputText;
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
          this.discardPopupDraft = true;
          this.updateMobileMode();
          if (this.isTime || this.isDateTime)this.updateTimeList(true);
          if (!this.isTime) {
            this.updateCalendarValue();
            this.calendarViewModel.resetView();
          }
        }
        if (!options.isVisible && !!this.timeListValue) {
          this.timeListValue.list.resetFocusedItem();
        }
        if (!options.isVisible && this.discardPopupDraft) {
          this.updateInputValue();
          this.updateCalendarValue();
        }
        this.forEachEditorButtons((container) => {
          container.getActionById("calendar").popupActive = options.isVisible;
        });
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
    popup.title = isMobile ? this.locTitle.renderedHtml : "";
    popup.description = isMobile ? this.locDescription.renderedHtml : "";
    const timeDropdown = this.isTime && this.hasTimePopup && !isMobile;
    popup.cssClass = toCssClasses(this.cssClasses?.popup, timeDropdown && "sv-dropdown-popup", isMobile && "sv-popup--sheet");
    // A time list keeps the caret in the input, the way a dropdown does. Taking the focus into the
    // list blocks further typing, and returning it on hide focuses the input and opens the list again.
    popup.isFocusedContent = !isMobile && !timeDropdown;
    this.updatePopupAnchor();
    popup.showFooter = !this.isTime || this.hasTimePopup;
    popup.onFooterActionsUpdated.fire(popup, { actions: this.getPopupFooterActions() });
  }
  // Every open popup and bottom sheet has Apply. A time list still closes when the field is left.
  private getPopupFooterActions(): Array<IAction> {
    if (this.isTime && !this.hasTimePopup) return [];
    const actions: Array<IAction> = [{
      id: "sv-datetimepicker-apply",
      title: this.getLocalizationFormatString("modalApplyButtonText"),
      appearance: { style: "brand", mode: "primary", size: this.isMobile ? "large" : "small" },
      action: () => this.applyPopupSelection()
    }];
    if (this.isMobile && this.range && !this.isTime) {
      actions.push({
        id: "sv-datetimepicker-reset",
        title: this.getLocalizationFormatString("clearCaption"),
        appearance: { style: "brand", mode: "secondary", size: "large" },
        action: () => this.resetMobileSelection()
      });
    }
    return actions;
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
    const next = this.calendarToQuestionValue(this.calendar.value);
    if (next !== undefined) {
      if (!Helpers.isTwoValueEquals(this.value, next))this.value = next;
      this.discardPopupDraft = false;
    }
    if (!!this.popupModelValue && this.popupModelValue.isVisible)this.popupModelValue.hide();
  }
  private applyDateTimeSelection(): void {
    const date = this.calendar.value instanceof Date ? this.calendar.value : undefined;
    const time = this.committedTimeValue.single || timePart(this.value);
    if (!!date && !!time) {
      const next = Helpers.convertDateToString(date) + "T" + time;
      if (this.value !== next)this.value = next;
      this.discardPopupDraft = false;
    }
    if (!!this.popupModelValue && this.popupModelValue.isVisible)this.popupModelValue.hide();
  }
  // A day and a time are stored together. Neither part is written on its own.
  private writeDateTime(): void {
    if (this.isMobile) {
      this.updateTimeList();
      return;
    }
    const date = this.calendar.value instanceof Date ? this.calendar.value : undefined;
    const time = this.committedTimeValue.single;
    if (!date || !time) {
      this.updateTimeList();
      return;
    }
    const next = Helpers.convertDateToString(date) + "T" + time;
    if (this.value !== next)this.value = next;
    else this.updateTimeList();
  }
  private applyTimeSelection(): void {
    const field = this.range ? (this.activeTimeField === "end" ? "end" : "start") : "single";
    const time = this.committedTimeValue[field];
    if (!!time)this.commitTime(time, field === "single" ? undefined : field);
    else this.settleTimeDraft(this.inputElements[this.range && field === "end" ? 1 : 0]);
    if (!!this.popupModelValue && this.popupModelValue.isVisible)this.popupModelValue.hide();
  }
  private applyMobileSelection(): void {
    const hasOpenRange = this.range && !!this.calendar.rangeStart && !this.calendar.value;
    const next = hasOpenRange ? undefined : this.calendarToQuestionValue(this.calendar.value);
    if (!Helpers.isTwoValueEquals(this.value, next)) {
      this.value = next;
    }
    this.popupModel.hide();
  }
  private resetMobileSelection(): void {
    this.calendar.value = undefined;
    this.calendar.setRangeStart(undefined);
    this._startInputValue = undefined;
    this._endInputValue = undefined;
    this.maskInputAdapters.forEach(adapter => adapter.updateInputElementValue(undefined));
    this.updateEditorButtons();
  }
  public togglePopup(field?: string): void {
    const nextField = field || "single";
    if (nextField === "start" || nextField === "end")this.activeTimeField = nextField;
    if (this.isTime && !this.hasTimePopup) return;
    const switchField = this.isTime && this.range && !!this.popupModelValue && this.popupModel.isVisible && this.openedPopupTarget !== nextField;
    if (!!this.popupModelValue && this.popupModel.isVisible && !switchField) {
      this.popupModel.hide();
      return;
    }
    if (this.isInputReadOnly) return;
    this.openedPopupTarget = nextField;
    this.openPopup();
  }
  public onFocus(event: any): void {
    super.onFocus(event);
    if (!this.isTime || !this.hasTimePopup || this.isInputReadOnly) return;
    const index = this.inputElements.indexOf(event?.target);
    const nextField = index === 1 ? "end" : (this.range ? "start" : "single");
    if (nextField === "start" || nextField === "end")this.activeTimeField = nextField;
    if (this.tabClosesPopup) return;
    if (!this.popupModel.isVisible) {
      this.openedPopupTarget = nextField;
      this.openPopup();
    } else if (this.range && this.openedPopupTarget !== nextField) {
      this.openedPopupTarget = nextField;
      this.updateTimeList();
      this.updatePopupAnchor();
      this.popupModel.recalculatePosition(false);
    }
  }
  private openPopup(): void {
    this.syncPopupContent();
    this.updateTimeList();
    this.updatePopupAnchor();
    if (!this.popupModel.isVisible)this.popupModel.show();
    else this.popupModel.recalculatePosition(false);
  }
  private getTimePopupTarget(): HTMLElement {
    const index = this.range && this.activeTimeField === "end" ? 1 : 0;
    const input = this.inputElements[index];
    return !!input ? input.parentElement : undefined;
  }
  private updatePopupAnchor(): void {
    const popup = this.popupModelValue;
    if (!popup) return;
    const anchor = this.isTime && this.hasTimePopup;
    popup.setWidthByTarget = anchor && !this.isMultiSection && !this.isMobile && !IsTouch;
    popup.getTargetCallback = anchor ? () => this.getTimePopupTarget() : undefined;
  }

  public get locOpenCalendarCaption(): LocalizableString {
    return this.getLocalizableString("openCalendarCaption") || this.createLocalizableString("openCalendarCaption", this, false, true);
  }
  public get locOpenTimeCaption(): LocalizableString {
    return this.getLocalizableString("openTimeCaption") || this.createLocalizableString("openTimeCaption", this, false, true);
  }
  public get locTimeCaption(): LocalizableString {
    return this.getLocalizableString("timeCaption") || this.createLocalizableString("timeCaption", this, false, true);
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
    if (!this.range) return this.editorButtons;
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
        // Keep the caret in the input, so closing the list is this click and not a blur that hides it first.
        onMouseDown: (event: any) => {
          if (this.isTime && this.hasTimePopup && !!this.popupModelValue && this.popupModelValue.isVisible) {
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
    return this.hasTimePopup ? this.locOpenTimeCaption : this.locTimeCaption;
  }
  private get isPickerButtonEnabled(): boolean {
    return !this.isInputReadOnly && (!this.isTime || this.hasTimePopup);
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
  // The committed value of a complete entry: an ISO date, or HH:MM[:ss] in time mode.
  private isListedTime(value: string): boolean {
    if (!value || !this.isTime || !this.hasTimePopup) return true;
    return this.timeItems.some(item => item.value === value);
  }
  private fieldOf(target: any): "single" | "start" | "end" {
    if (!this.range) return "single";
    return this.inputElements.indexOf(target) === 1 ? "end" : "start";
  }
  private slotsForField(field: "single" | "start" | "end"): Array<{ value: string, text: string }> {
    const items = this.timeItems;
    if (field !== "end") return items;
    const start = this.committedTimeValue.start;
    if (!start) return items;
    return items.filter(item => item.value > start);
  }
  private timeDraftHasMatch(text: string, field: "single" | "start" | "end"): boolean {
    if (!this.hasInputText(text)) return true;
    const slots = this.slotsForField(field);
    const listed = this.getInputISODate(text);
    if (!!listed && slots.some(item => item.value === listed)) return true;
    return filterTimeItems(slots, text).length > 0;
  }
  // Typed text only narrows the list. A character that leaves no slot is ignored.
  private keepTimeDraft(field: "single" | "start" | "end", val: string): boolean {
    if (!this.isTime || !this.hasTimePopup) return false;
    if (field === "start" || field === "end")this.activeTimeField = field;
    if (!this.timeDraftHasMatch(val, field)) return true;
    if (field === "start")this._startInputValue = val;
    else if (field === "end")this._endInputValue = val;
    else this._inputValue = val;
    this.updateTimeList();
    return true;
  }
  private fieldDraftText(field: "single" | "start" | "end"): string {
    const draft = field === "end" ? this._endInputValue : (field === "start" ? this._startInputValue : this._inputValue);
    return draft || this.emptyInputText;
  }
  private syncTimeInputElement(target: any, field: "single" | "start" | "end"): void {
    if (!target) return;
    const kept = this.fieldDraftText(field);
    if (target.value === kept) return;
    target.value = kept;
    const adapter = this.maskInputAdapters[field === "end" ? 1 : 0];
    if (!!adapter) adapter.updateInputElementText(kept);
  }
  private restoreCommittedTime(field: "single" | "start" | "end"): void {
    const time = this.committedTimeValue[field];
    const text = !!time ? this.maskSettings.getMaskedValue(time) : undefined;
    if (field === "end")this._endInputValue = text;
    else if (field === "start")this._startInputValue = text;
    else this._inputValue = text;
    const adapter = this.maskInputAdapters[field === "end" ? 1 : 0];
    if (!!adapter) adapter.updateInputElementValue(time);
    this.updateTimeList();
  }
  private settleTimeDraft(target: any): void {
    if (!this.isTime || !this.hasTimePopup) return;
    const field = this.fieldOf(target);
    if (field === "start" || field === "end")this.activeTimeField = field;
    const draft = this.fieldDraftText(field);
    const slots = this.slotsForField(field);
    const listed = this.getInputISODate(draft);
    if (!!listed && slots.some(item => item.value === listed)) {
      this.commitTime(listed, field === "single" ? undefined : field);
    } else if (this.hasInputText(draft)) {
      const matches = filterTimeItems(slots, draft);
      if (matches.length === 1)this.commitTime(matches[0].value, field === "single" ? undefined : field);
      else this.restoreCommittedTime(field);
    } else {
      this.restoreCommittedTime(field);
    }
    this.syncTimeInputElement(target, field);
  }
  private rememberCommittedTimes(): void {
    if (this.isDateTime) {
      this.committedTimeValue.single = timePart(this.value);
      return;
    }
    if (!this.isTime) return;
    const value = this.value;
    if (this.range) {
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
    if (this.isTime) return parseTimeMinutes(value) !== undefined && this.isListedTime(value) ? value : undefined;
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
    if (this.keepTimeDraft("single", val)) return;
    let value: string = this.maskSettings.getUnmaskedValue(val);
    const isIncomplete = this.isDateTime ? !isDateTimeValue(value) : (!value || !this.isListedTime(value));
    this._inputValue = isIncomplete ? val : this.maskSettings.getMaskedValue(value);
    if (isIncomplete) value = undefined;
    if (!Helpers.isTwoValueEquals(this.value, value, false, true, false)) {
      this.doNotUpdateInputValue = isIncomplete;
      this.value = value;
      this.doNotUpdateInputValue = false;
    }
    this.updateTimeList();
  }
  public get startInputValue(): string {
    return this._startInputValue || this.emptyInputText;
  }
  public set startInputValue(val: string) {
    if (this.keepTimeDraft("start", val)) return;
    this._startInputValue = this.normalizeInputText(val);
    this.onRangeInputChanged(this.getInputISODate(val));
  }
  public get endInputValue(): string {
    return this._endInputValue || this.emptyInputText;
  }
  public set endInputValue(val: string) {
    if (this.keepTimeDraft("end", val)) return;
    this._endInputValue = this.normalizeInputText(val);
    this.onRangeInputChanged(this.getInputISODate(val));
  }
  // The fields are drafts: the value is [start, end] only while both are complete and ordered.
  private onRangeInputChanged(viewISODate?: string): void {
    const start = this.getInputISODate(this._startInputValue);
    const end = this.getInputISODate(this._endInputValue);
    const value = !!start && !!end && start <= end ? [start, end] : undefined;
    if (!Helpers.isTwoValueEquals(this.value, value, false, true, false)) {
      this.doNotUpdateInputValue = true;
      this.value = value;
      this.doNotUpdateInputValue = false;
    }
    this.updateCalendarValue(viewISODate);
    this.updateEditorButtons();
    this.updateTimeList();
  }
  private updateInputValue(): void {
    if (this.doNotUpdateInputValue) return;
    this.rememberCommittedTimes();
    const value = this.value;
    if (this.range) {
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
    if (this.range) {
      const value = isRangeValue(this.value) ? this.value : undefined;
      const start = this.getInputISODate(this._startInputValue);
      const hasEnd = !!this.getInputISODate(this._endInputValue);
      this.calendar.value = !!value ? [toISODate(value[0]), toISODate(value[1])] : undefined;
      this.calendar.setRangeStart(!value && !!start && !hasEnd ? toISODate(start) : undefined);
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
  private onRangeChanged(): void {
    this.calendar.range = this.range;
    if (this.isLoadingFromJson) return;
    this._inputValue = undefined;
    this._startInputValue = undefined;
    this._endInputValue = undefined;
    const val = this.value;
    const committed = (item: any): boolean => this.isTime ? parseTimeMinutes(item) !== undefined : !!parseISODate(item);
    let newValue: any = undefined;
    if (this.range) {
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
    const survey = this.getSurvey() as any;
    const explicit = !!survey && !!survey.getRegionalFormatValue ? survey.getRegionalFormatValue("firstDayOfWeek") : undefined;
    if (typeof explicit === "number" && explicit >= 0 && explicit <= 6) return explicit;
    const locale = !!survey && !!survey.getFormatLocale ? survey.getFormatLocale() : "";
    return getFirstDayOfWeek(locale);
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
    if (this.range) {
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
    if (name === "range") {
      this.onRangeChanged();
      if (this.pickerType === "dateTime") {
        this.applyPattern();
        this.onMaskFormatChanged();
        if (!this.isDateTime)this.disposeTimeList();
        this.syncPopupContent();
        if (!!this.popupModelValue)this.updateMobileMode();
      }
    }
    if (name === "pickerType") {
      this.applyPattern();
      this.onMaskFormatChanged();
      if (!this.isTime && !this.isDateTime)this.disposeTimeList();
      this.syncPopupContent();
      this.updateEditorButtons();
      if (!this.isCurrentValueCompatible())this.value = undefined;
      this.updateTimeList();
    }
    if (name === "datePattern" && !this.isTime) {
      this.applyPattern();
      this.onMaskFormatChanged();
    }
    if (name === "timePattern") {
      this.applyPattern();
      this.onMaskFormatChanged();
      this.updateTimeList();
    }
    if (name === "step") {
      this.updateTimeList();
    }
    if (name === "timeView") {
      const keepChooser = (this.isTime && this.hasTimePopup) || this.isDateTime;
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
    this.calendar.range = this.range;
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
    this.updateMaskLimits();
  }

  private isMaskInputIncomplete(): boolean {
    if (this.range) return this.isInputIncomplete(this._startInputValue) || this.isInputIncomplete(this._endInputValue);
    return this.isEmpty() && this.hasInputText(this._inputValue);
  }
  private get isRangeReversed(): boolean {
    if (!this.range) return false;
    const start = this.getInputISODate(this._startInputValue);
    const end = this.getInputISODate(this._endInputValue);
    return !!start && !!end && start > end;
  }
  // The dates to check against min and max: the value, or both complete fields in range mode.
  private getCheckedDates(): Array<Date> {
    const dates = this.range
      ? [this.getInputISODate(this._startInputValue), this.getInputISODate(this._endInputValue)]
      : [this.value];
    return dates.map(val => toISODate(val)).filter(date => !!date);
  }
  private get isValueLessMin(): boolean {
    if (this.isTime) {
      const min = parseTimeMinutes(this.renderedMin);
      return min !== undefined && this.getCheckedTimes().some(time => time < min);
    }
    const min = toISODate(this.renderedMin);
    return !!min && this.getCheckedDates().some(date => date.getTime() < min.getTime());
  }
  private get isValueGreaterMax(): boolean {
    if (this.isTime) {
      const max = parseTimeMinutes(this.renderedMax);
      return max !== undefined && this.getCheckedTimes().some(time => time > max);
    }
    const max = toISODate(this.renderedMax);
    return !!max && this.getCheckedDates().some(date => date.getTime() > max.getTime());
  }
  private getCheckedTimes(): Array<number> {
    const values = this.range
      ? [this.getInputISODate(this._startInputValue), this.getInputISODate(this._endInputValue)]
      : [this.value];
    return values.map(val => parseTimeMinutes(val)).filter(time => time !== undefined);
  }
  private getMinMaxErrorText(errorText: string, value: string): string {
    if (Helpers.isValueEmpty(value)) return errorText;
    const shown = this.isTime ? value : Helpers.convertDateToString(toISODate(value));
    return errorText.replace("{0}", this.maskSettings.getMaskedValue(shown));
  }
  private createUpdatableError(getText: () => string): SurveyError {
    const error = new CustomError(getText(), this);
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
    } else if (this.isRangeReversed) {
      removeRequiredError();
      errors.push(this.createUpdatableError(() => this.rangeErrorText));
    }
    if (this.isValueLessMin) {
      errors.push(this.createUpdatableError(() => this.getMinMaxErrorText(this.minErrorText, this.renderedMin)));
    }
    if (this.isValueGreaterMax) {
      errors.push(this.createUpdatableError(() => this.getMinMaxErrorText(this.maxErrorText, this.renderedMax)));
    }
  }
  protected verifyValueCore(val: any, context: IVerifyDataContext): boolean {
    if (!super.verifyValueCore(val, context)) return false;
    if (Helpers.isValueEmpty(val)) return true;
    const valid = this.isTime
      ? (this.range ? isTimeRangeValue(val) : parseTimeMinutes(val) !== undefined)
      : this.isDateTime
        ? isDateTimeValue(val)
        : (this.range ? isRangeValue(val) : !!parseISODate(val));
    if (valid) return true;
    if (context.checks.reportInvalidValueTypes) {
      context.addIssue("invalidValueType", undefined, val, this);
    }
    return false;
  }

  private setInputText(target: any, text: string): void {
    if (!this.range) {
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
    if (!!target && typeof target.value === "string") {
      this.setInputText(target, target.value);
      if (!inside)this.settleTimeDraft(target);
    }
    super.onBlurCore(event);
    if (inside || !this.isTime || !this.hasTimePopup || !this.popupModelValue?.isVisible) return;
    this.popupModelValue.hide();
  }
  private isFocusInsideQuestion(event: any): boolean {
    const next = event?.relatedTarget;
    const rootClass = (this.cssClasses?.root || "").split(" ")[0];
    const root = !!rootClass && !!event?.target && typeof event.target.closest === "function" ? event.target.closest("." + rootClass) : undefined;
    return !!root && !!next && root.contains(next);
  }
  public onKeyUp = (event: any): void => {
    const target = event?.target;
    if (!target || typeof target.value !== "string") return;
    if (this.isTime || !!this.getInputISODate(target.value)) {
      const field = this.fieldOf(target);
      this.setInputText(target, target.value);
      if (this.isTime && this.hasTimePopup)this.syncTimeInputElement(target, field);
    }
  };
  public onKeyDown = (event: any): void => {
    if (this.isInputReadOnly || !event) return;
    const keyCode = event.keyCode || event.which;
    if (this.isKey(event.key, keyCode, "Tab", 9)) {
      if (!!this.popupModelValue && this.popupModelValue.isVisible) {
        if (this.isTime && this.hasTimePopup && this.isMultiSection) {
          const value = this.timeSectionsValue?.selectFocused();
          if (!!value)this.commitTime(value, this.timeField(this.getFieldFromEvent(event)));
        } else if (this.isTime && this.hasTimePopup) {
          this.commitFocusedTime(event);
        }
        this.tabClosesPopup = true;
        if (this.popupModelValue.isVisible)this.popupModelValue.hide();
        setTimeout(() => { this.tabClosesPopup = false; }, 0);
      }
      return;
    }
    if (this.isKey(event.key, keyCode, "Escape", 27)) {
      if (!!this.popupModelValue && this.popupModelValue.isVisible) {
        if (this.isTime && this.hasTimePopup) {
          const field = this.fieldOf(event.target);
          this.restoreCommittedTime(field);
          this.syncTimeInputElement(event.target, field);
        }
        this.popupModelValue.hide();
        this.consumeKey(event);
      }
      return;
    }
    const timeList = this.isTime && this.hasTimePopup;
    const down = this.isKey(event.key, keyCode, "ArrowDown", 40);
    const up = this.isKey(event.key, keyCode, "ArrowUp", 38);
    const left = this.isKey(event.key, keyCode, "ArrowLeft", 37);
    const right = this.isKey(event.key, keyCode, "ArrowRight", 39);
    if (timeList && this.isMultiSection) {
      const field = this.getFieldFromEvent(event);
      const samePopup = !!this.popupModelValue && this.popupModel.isVisible && this.openedPopupTarget === field;
      if (down || up || ((left || right) && samePopup)) {
        if (!samePopup) {
          if (!down) return;
          this.openPopupForField(field);
        }
        this.timeSectionsValue?.move(right ? 1 : left ? -1 : 0, down ? 1 : up ? -1 : 0);
        this.timeSectionsValue?.selectFocused();
        this.consumeKey(event);
        return;
      }
      if (samePopup && (this.isKey(event.key, keyCode, "Enter", 13) || this.isKey(event.key, keyCode, " ", 32))) {
        if (!this.timeSectionsValue?.selectFocused()) return;
        this.consumeKey(event);
        return;
      }
    }
    if (timeList && (down || up)) {
      const field = this.getFieldFromEvent(event);
      const samePopup = !!this.popupModelValue && this.popupModel.isVisible && this.openedPopupTarget === field;
      if (!samePopup) {
        if (!down) return;
        this.openPopupForField(field);
      }
      this.moveTimeListFocus(up);
      this.consumeKey(event);
      return;
    }
    if (timeList && !!this.popupModelValue?.isVisible && (this.isKey(event.key, keyCode, "Enter", 13) || this.isKey(event.key, keyCode, " ", 32))) {
      if (!this.commitTimeSlot(event)) return;
      this.consumeKey(event);
      return;
    }
    if (!timeList && down && !this.isTime && (!this.popupModelValue || !this.popupModel.isVisible)) {
      this.openPopupForField(this.getFieldFromEvent(event));
      this.consumeKey(event);
    }
  };
  private isKey(key: string, keyCode: number, name: string, code: number): boolean {
    return key === name || keyCode === code;
  }
  private consumeKey(event: any): void {
    if (typeof event.preventDefault === "function") event.preventDefault();
    if (typeof event.stopPropagation === "function") event.stopPropagation();
  }
  private getFieldFromEvent(event: any): string {
    if (!this.range) return "single";
    return this.inputElements.indexOf(event?.target) === 1 ? "end" : "start";
  }
  private openPopupForField(field: string): void {
    if (field === "start" || field === "end")this.activeTimeField = field;
    if ((this.isTime && !this.hasTimePopup) || this.isInputReadOnly) return;
    if (!!this.popupModelValue && this.popupModel.isVisible && this.openedPopupTarget === field) return;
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
    if (!item) item = visible.filter(action => action.id === list.selectedItem?.id)[0];
    if (!item && visible.length === 1) item = visible[0];
    return item;
  }
  private timeField(field: string): "start" | "end" | undefined {
    return field === "start" || field === "end" ? field : undefined;
  }
  private writeTimeInput(event: any, value: string): void {
    const field = this.getFieldFromEvent(event);
    const index = !this.range || field !== "end" ? 0 : 1;
    const adapter = this.maskInputAdapters[index];
    if (!!adapter) adapter.updateInputElementValue(value);
    if (!!event?.target && typeof event.target.value === "string") {
      event.target.value = this.maskSettings.getMaskedValue(value);
    }
  }
  private onTimeBeforeInput = (event: any): void => {
    const target = event?.target;
    if (!this.isTime || !this.hasTimePopup || !target || typeof target.value !== "string") return;
    const field = this.fieldOf(target);
    this.setInputText(target, target.value);
    this.syncTimeInputElement(target, field);
  };
  private createMaskAdapters(): void {
    this.deleteMaskAdapters();
    const elements = this.inputElements;
    if (this.range) {
      const value = Array.isArray(this.value) ? this.value : [];
      if (!!elements[0]) {
        this.maskInputAdapters.push(new InputElementAdapter(this.maskSettings, elements[0], value[0]));
      }
      if (!!elements[1]) {
        this.maskInputAdapters.push(new InputElementAdapter(this.endMask, elements[1], value[1]));
      }
    } else if (!!elements[0]) {
      this.maskInputAdapters.push(new InputElementAdapter(this.maskSettings, elements[0], this.value));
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
  private updateMaskAdapterValues(): void {
    if (this.maskInputAdapters.length === 0) return;
    const values = this.range ? (Array.isArray(this.value) ? this.value : []) : [this.value];
    this.maskInputAdapters.forEach((adapter, index) => adapter.updateInputElementValue(values[index]));
  }
  public afterRenderQuestionElement(el: HTMLElement): void {
    if (!!el) {
      const inputs = el instanceof HTMLInputElement ? [el] : Array.prototype.slice.call(el.querySelectorAll("input"));
      this.inputElements = inputs.slice(0, 2);
      this.createMaskAdapters();
    }
    super.afterRenderQuestionElement(el);
  }
  public beforeDestroyQuestionElement(el: HTMLElement): void {
    this.deleteMaskAdapters();
    this.inputElements = [];
    super.beforeDestroyQuestionElement(el);
  }
  public dispose(): void {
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
    if (!this.isMultiSection || !(this.isDateTime || this.hasTimePopup)) return undefined;
    if (!this.timeSectionsValue) {
      this.timeSectionsValue = new TimeSectionsModel((value) => this.selectTime(value));
    }
    return this.timeSectionsValue;
  }
  public get timeListModel(): ListModel {
    if (this.isTime && !this.hasTimePopup) return undefined;
    if (!this.isTime && !(this.isDateTime && !this.isMultiSection)) return undefined;
    if (!this.timeListValue) {
      this.timeListValue = new TimeListModel((value) => this.selectTime(value));
      this.applyTimeListCss();
    }
    return this.timeListValue.list;
  }
  private applyTimeListCss(classes?: any): void {
    if (!!this.timeListValue)this.timeListValue.setCssClasses((classes || this.cssClasses)?.list);
  }
  public get timeItems(): Array<{ value: string, text: string }> {
    return createTimeItems(this.clockBound(this.renderedMin), this.clockBound(this.renderedMax), this.step, !!(<any>this.maskSettings).hasSeconds, (value) => this.formatClock(value));
  }
  public get visibleTimeItems(): Array<{ value: string, text: string }> {
    return filterTimeItems(this.timeItems, this.getTimeFilterText());
  }
  private getTimeFilterText(): string {
    if (this.isDateTime) return "";
    const input = this.activeInputText;
    if (!input || input === this.emptyInputText) return "";
    const field = this.range ? (this.activeTimeField === "end" ? "end" : "start") : "single";
    const committed = this.committedTimeValue[field];
    if (!!committed && input === this.maskSettings.getMaskedValue(committed)) return "";
    return input;
  }
  public selectTime(value: string, field?: "start" | "end"): void {
    const target = field || (this.range ? (this.activeTimeField === "end" ? "end" : "start") : undefined);
    if (target === "start" || target === "end")this.activeTimeField = target;
    if (!!this.popupModelValue?.isVisible) {
      if (target === "start")this.committedTimeValue.start = value;
      else if (target === "end")this.committedTimeValue.end = value;
      else this.committedTimeValue.single = value;
      this.updateTimeList();
      return;
    }
    this.commitTime(value, target);
  }
  private commitTime(value: string, field?: "start" | "end"): void {
    const target = field || (this.range ? (this.activeTimeField === "end" ? "end" : "start") : undefined);
    if (target === "start" || target === "end")this.activeTimeField = target;
    this.discardPopupDraft = false;
    const text = this.maskSettings.getMaskedValue(value);
    if (target === "start") {
      this.committedTimeValue.start = value;
      this._startInputValue = text;
      this.syncRangeValue();
    } else if (target === "end") {
      this.committedTimeValue.end = value;
      this._endInputValue = text;
      this.syncRangeValue();
    } else if (this.isDateTime) {
      this.committedTimeValue.single = value;
      this.writeDateTime();
    } else {
      this.committedTimeValue.single = value;
      this._inputValue = text;
      if (this.value !== value)this.value = value;
    }
  }
  private syncRangeValue(): void {
    const start = this.committedTimeValue.start;
    const end = this.committedTimeValue.end;
    const value = !!start && !!end && start <= end ? [start, end] : undefined;
    if (!Helpers.isTwoValueEquals(this.value, value, false, true, false)) {
      this.doNotUpdateInputValue = true;
      this.value = value;
      this.doNotUpdateInputValue = false;
    }
    this.updateEditorButtons();
    this.updateTimeList();
  }
  private get activeInputText(): string {
    if (this.range && this.activeTimeField === "end") return this._endInputValue || "";
    if (this.range) return this._startInputValue || "";
    return this._inputValue || "";
  }
  private disposeTimeList(): void {
    if (!!this.popupModelValue && this.isTime && this.popupModelValue.isVisible) {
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
    if (!((this.isTime && this.hasTimePopup) || this.isDateTime)) return;
    // The combined popup is created before its time model, so the chooser has to exist before the slots are written.
    if (this.isDateTime && !(this.isMultiSection ? this.timeSectionsModel : this.timeListModel)) return;
    const field = this.range ? (this.activeTimeField === "end" ? "end" : "start") : "single";
    const current = this.isDateTime ? (timePart(this.value) || this.committedTimeValue.single) : this.committedTimeValue[field];
    const filter = this.getTimeFilterText();
    if (!!this.timeListValue) {
      const filterChanged = this.timeListValue.list.filterString !== filter;
      this.timeListValue.update({
        min: this.clockBound(this.renderedMin),
        max: this.clockBound(this.renderedMax),
        step: this.step,
        hasSeconds: !!(<any>this.maskSettings).hasSeconds,
        format: (value) => this.formatClock(value),
        selectedId: current,
        filter: filter,
        after: this.range && this.activeTimeField === "end" ? this.committedTimeValue.start : undefined,
        scroll: !!this.popupModelValue?.isVisible,
        forceScroll: forceScroll
      });
      if (filterChanged && !!this.popupModelValue?.isVisible) {
        this.popupModelValue.recalculatePositionAfterRender(true);
      }
    }
    if (this.isMultiSection && !!this.timeSectionsValue) {
      const mask = <any>this.maskSettings;
      this.timeSectionsValue.update({
        min: this.clockBound(this.renderedMin),
        max: this.clockBound(this.renderedMax),
        step: this.step,
        hasSeconds: !!mask.hasSeconds,
        selectedId: current,
        after: this.range && this.activeTimeField === "end" ? this.committedTimeValue.start : undefined,
        is12Hours: /h/.test(this.timePattern || ""),
        amLabel: this.meridiemLabel("00:00"),
        pmLabel: this.meridiemLabel("12:00")
      });
    }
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
  private getPopupContent(): { name: string, data: any } {
    if (this.isDateTime) return { name: "sv-datetime", data: { model: this } };
    if (this.isTime && this.hasTimePopup && this.isMultiSection) return { name: "sv-time-sections", data: { model: this.timeSectionsModel } };
    if (this.isTime && this.hasTimePopup) return { name: "sv-list", data: { model: this.timeListModel } };
    return { name: "sv-calendar", data: { model: this.calendarViewModel } };
  }
  private syncPopupContent(): void {
    const popup = this.popupModelValue;
    if (!popup) return;
    if (this.isTime && !this.hasTimePopup) {
      if (popup.isVisible) popup.hide();
      return;
    }
    const content = this.getPopupContent();
    popup.contentComponentName = content.name;
    popup.contentComponentData = content.data;
  }
  private isCurrentValueCompatible(): boolean {
    const value = this.value;
    if (Helpers.isValueEmpty(value)) return true;
    if (this.isDateTime) return isDateTimeValue(value);
    if (this.isTime) return this.range ? isTimeRangeValue(value) : parseTimeMinutes(value) !== undefined;
    return this.range ? isRangeValue(value) : !!parseISODate(value);
  }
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
const isRangeMode = (obj: any): boolean => !!obj && !!obj.range;
const isTimeMode = (obj: any): boolean => !!obj && obj.pickerType === "time";
const isDateTimeMode = (obj: any): boolean => !!obj && obj.pickerType === "dateTime" && !obj.range;
const showsTimeSettings = (obj: any): boolean => isTimeMode(obj) || isDateTimeMode(obj);
const isTimePopupMode = (obj: any): boolean => isDateTimeMode(obj) || (isTimeMode(obj) && (obj.timeView === "list" || obj.timeView === "multiSection"));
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
    { name: "range:boolean", default: false, dependsOn: "pickerType", visibleIf: (obj: any): boolean => !obj || obj.pickerType !== "dateTime" },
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
    { name: "rangeErrorText", serializationProperty: "locRangeErrorText", dependsOn: "range", visibleIf: isRangeMode },
    { name: "timeView", default: "none", choices: ["none", "list", "multiSection"], dependsOn: ["pickerType", "range"], visibleIf: showsTimeSettings },
    { name: "step:number", default: 15, minValue: 1, dependsOn: ["pickerType", "timeView", "range"], visibleIf: isTimePopupMode },
    { name: "placeholder", serializationProperty: "locPlaceholder" },
    { name: "startPlaceholder", serializationProperty: "locStartPlaceholder", dependsOn: "range", visibleIf: isRangeMode },
    { name: "endPlaceholder", serializationProperty: "locEndPlaceholder", dependsOn: "range", visibleIf: isRangeMode },
    { name: "datePattern", dependsOn: "pickerType", visibleIf: isDateMode },
    {
      name: "timePattern",
      dependsOn: ["pickerType", "range"],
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
