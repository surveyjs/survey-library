import { SurveyModel } from "../src/survey";
import { Serializer } from "../src/jsonobject";
import { QuestionFactory } from "../src/questionfactory";
import { QuestionDateTimePickerModel } from "../src/question_datetimepicker";
import { CalendarModel } from "../src/calendar/calendar";
import { CalendarViewModel } from "../src/calendar/calendar-view-model";
import { CalendarItem } from "../src/calendar/calendar-item";
import { InputMaskDateTime } from "../src/mask/mask_datetime";
import { IAction } from "../src/actions/action";
import { setupLocale, surveyLocalization } from "../src/surveyStrings";

import { describe, test, expect, vi, afterEach } from "vitest";

function d(year: number, month: number, day: number): Date {
  return new Date(year, month - 1, day);
}
function createQuestion(json: any = {}, surveyJson: any = {}): QuestionDateTimePickerModel {
  const survey = new SurveyModel(Object.assign({ elements: [Object.assign({ type: "datetimepicker", name: "q1" }, json)] }, surveyJson));
  return <QuestionDateTimePickerModel>survey.getQuestionByName("q1");
}
function findDay(calendar: CalendarViewModel, date: Date): CalendarItem {
  return calendar.months[0].days.filter(item => !item.isOutside && item.date.getTime() === date.getTime())[0];
}

function createPickerInputs(json: any = {}, value: any = "10:00") {
  const q = createQuestion({ pickerType: "time", timePattern: "HH:MM", min: "09:00", max: "12:00", timeStep: 60, ...json });
  q.value = value;
  const root = document.createElement("div");
  root.className = q.cssClasses.root;
  const inputs = [document.createElement("input"), document.createElement("input")];
  inputs.forEach(item => root.appendChild(item));
  q["inputElements"] = json.selectionMode === "range" ? inputs : [inputs[0]];
  return {
    q, input: inputs[0], end: inputs[1], outside: document.createElement("button"),
    type: (input: HTMLInputElement, text: string) => {
      input.value = text;
      q.onKeyUp({ target: input });
    },
    leave: (input: HTMLInputElement, next: HTMLElement) => q.onBlur({ target: input, relatedTarget: next })
  };
}

describe("QuestionDateTimePickerModel", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test("Registration and defaults", () => {
    const q = createQuestion();
    expect(q.getType()).toBe("datetimepicker");
    expect(Serializer.createClass("datetimepicker")).toBeInstanceOf(QuestionDateTimePickerModel);
    expect(QuestionFactory.Instance.createQuestion("datetimepicker", "q2")).toBeInstanceOf(QuestionDateTimePickerModel);
    expect(q.pickerType).toBe("date");
    expect(q.selectionMode).toBe("single");
    expect(q.allowClear).toBe(true);
    expect(q.min).toBeUndefined();
    expect(q.max).toBeUndefined();
    expect(q.getValueType()).toBe("string");
    expect(Serializer.findProperty("datetimepicker", "pickerType").getChoices(q)).toEqual(["date", "time", "dateTime"]);
    expect(Serializer.findProperty("datetimepicker", "selectionMode").getChoices(q)).toEqual(["single", "range"]);
    expect(Serializer.findProperty("datetimepicker", "range")).toBeFalsy();
    expect(Serializer.findProperty("datetimepicker", "step")).toBeFalsy();
    expect(Serializer.findProperty("datetimepicker", "timeStep")).toBeTruthy();
  });

  test("A time picker takes its pattern from the regional format and lists slots by step", () => {
    const survey = new SurveyModel({ elements: [{ type: "datetimepicker", name: "q1", pickerType: "time", min: "18:00", max: "19:00", timeStep: 15 }] });
    const q = <QuestionDateTimePickerModel>survey.getQuestionByName("q1");
    expect(q.timePattern).toBe("hh:MM TT");
    expect(q.inputValue).toBe("hh:MM TT");
    expect(q.toJSON().timePattern).toBeUndefined();
    expect(q.toJSON().timeStep).toBeUndefined();
    expect(q.editorButtons.getActionById("calendar").iconName).toBe("icon-clock-24x24");
    expect(q.popupModel.contentComponentName).toBe("sv-list");
    expect(q.timeListModel.cssClasses.item).toBe("sd-selectlist__item");
    expect(q.timeListModel.cssClasses.itemBody).toBe("sd-selectlist__item-body");
    expect(q.timeListModel.getListClass()).toBe("sd-selectlist");
    expect(q.timeItems.map(item => item.value)).toEqual(["18:00", "18:15", "18:30", "18:45", "19:00"]);
    expect(q.timeItems.map(item => item.text)).toEqual(["06:00 PM", "06:15 PM", "06:30 PM", "06:45 PM", "07:00 PM"]);

    survey.regionalFormat.locale = "de";
    expect(q.timePattern).toBe("HH:MM");
    expect(q.timeItems.map(item => item.text)).toEqual(["18:00", "18:15", "18:30", "18:45", "19:00"]);
    survey.regionalFormat.timePattern = "HH:MM:ss";
    expect(q.timePattern).toBe("HH:MM:ss");
    expect(q.timeItems[0].value).toBe("18:00:00");
    q.timePattern = "hh:MM tt";
    expect(q.toJSON().timePattern).toBe("hh:MM tt");
    survey.regionalFormat.locale = "en";
    survey.regionalFormat.timePattern = undefined;
    expect(q.timePattern).toBe("hh:MM tt");
    q.timePattern = "";
    expect(q.toJSON().timePattern).toBeUndefined();
    expect(q.timePattern).toBe("hh:MM TT");
  });

  test("The phone time list has its own search box, cleared when the sheet opens", () => {
    const q = createQuestion({ pickerType: "time", timePattern: "hh:MM tt", timeStep: 15 });
    const list = q.timeListModel;
    expect(list.showFilter, "no search box on a desktop").toBe(false);
    q.isMobile = true;
    expect(list.showFilter).toBe(true);
    q.popupModel.show();
    list.filterString = "7 pm";
    expect(list.visibleItems.map(item => item.id)).toEqual(["19:00", "19:15", "19:30", "19:45"]);
    q.selectTime("19:15");
    expect(list.filterString, "choosing a slot keeps the search").toBe("7 pm");
    q.popupModel.hide();
    q.popupModel.show();
    expect(list.filterString, "a new sheet starts with an empty search").toBe("");
    expect(list.visibleItems.length).toBe(96);
    q.popupModel.hide();
    q.isMobile = false;
    expect(list.showFilter).toBe(false);

    const columns = createQuestion({ pickerType: "time", timeView: "columns" });
    columns.isMobile = true;
    expect(columns.timeListModel.showFilter, "time columns have no search").toBe(false);
    const dateTime = createQuestion({ pickerType: "dateTime" });
    dateTime.isMobile = true;
    expect(dateTime.timeListModel.showFilter, "a date and time sheet has no search").toBe(false);
  });

  test("Searching the time list ignores the hour's leading zero", () => {
    const q = createQuestion({ pickerType: "time", timePattern: "hh:MM tt", timeStep: 30 });
    const list = q.timeListModel;
    q.isMobile = true;
    q.popupModel.show();
    list.filterString = "7";
    expect(list.visibleItems.map(item => item.id)).toEqual(["07:00", "07:30", "19:00", "19:30"]);
    list.filterString = "07:3";
    expect(list.visibleItems.map(item => item.id)).toEqual(["07:30", "19:30"]);
    list.filterString = "12 a";
    expect(list.visibleItems.map(item => item.id)).toEqual(["00:00", "00:30"]);
  });

  test("Typing filters the time list and choosing a slot stores the time", () => {
    const q = createQuestion({ pickerType: "time", timePattern: "HH:MM", min: "18:00", max: "18:45", timeStep: 15 });
    const list = q.timeListModel;
    const input = document.createElement("input");
    q["inputElements"] = [input];
    q.value = "18:15";
    q.inputValue = "18";
    input.value = "18";
    expect(q.value).toBe("18:15");
    expect(q.inputValue).toBe("18");
    expect(list.visibleItems.map(item => item.id)).toEqual(["18:00", "18:15", "18:30", "18:45"]);
    q.onBlur({ target: input });
    expect(q.value).toBe("18:15");
    expect(q.inputValue).toBe("18:15");
    expect(input.value).toBe("18:15");

    q.inputValue = "18:3";
    input.value = "18:3";
    q.onKeyUp({ target: input });
    expect(q.value).toBe("18:15");
    expect(q.inputValue).toBe("18:3");
    expect(input.value).toBe("18:3");
    expect(list.filterString).toBe("18:3");
    expect(list.visibleItems.map(item => item.id)).toEqual(["18:30"]);
    q.onBlur({ target: input });
    expect(q.value).toBe("18:30");
    expect(q.inputValue).toBe("18:30");
    expect(list.filterString || "").toBe("");
    expect(q.visibleTimeItems.map(item => item.value)).toEqual(["18:00", "18:15", "18:30", "18:45"]);
  });

  test("Opening the time list scrolls to the selected slot", () => {
    const q = createQuestion({ pickerType: "time", timePattern: "HH:MM", min: "09:00", max: "18:45", timeStep: 15 });
    q.value = "18:30";
    const list = q.timeListModel;
    const scroll = vi.spyOn(list, "scrollToSelectedItem");
    q.popupModel.show();
    expect(list.selectedItem.id).toBe("18:30");
    expect(scroll).toHaveBeenCalled();
    q.popupModel.onShow();
    expect(scroll).toHaveBeenCalledTimes(2);
  });

  test("A typed time that is not a slot stays in the field and reports the step", () => {
    const q = createQuestion({ pickerType: "time", timePattern: "HH:MM", min: "09:00", max: "10:00", timeStep: 30 });
    q.inputValue = "09:10";
    expect(q.inputValue).toBe("09:10");
    const input = document.createElement("input");
    input.value = "09:10";
    q["inputElements"] = [input];
    q.onBlur({ target: input });
    expect(q.value).toBe("09:10");
    expect(q.inputValue).toBe("09:10");
    expect(input.value).toBe("09:10");
    expect(q.validate()).toBe(false);
    expect(q.errors.map(error => error.text)).toEqual(["Please enter a value that matches the step size of 30."]);

    q.inputValue = "09:30";
    input.value = "09:30";
    q.onBlur({ target: input });
    expect(q.value).toBe("09:30");
    expect(q.validate()).toBe(true);
  });

  test("A typed time outside min and max stays in the field and reports the limit", () => {
    const q = createQuestion({ pickerType: "time", timePattern: "HH:MM", min: "09:00", max: "10:00", timeStep: 30 });
    q.inputValue = "08:00";
    const input = document.createElement("input");
    input.value = "08:00";
    q["inputElements"] = [input];
    q.onBlur({ target: input });
    expect(q.value).toBe("08:00");
    expect(q.inputValue).toBe("08:00");
    expect(q.validate()).toBe(false);
    expect(q.errors.map(error => error.text)).toEqual(["The value should not be less than 09:00"]);

    q.inputValue = "10:30";
    input.value = "10:30";
    q.onBlur({ target: input });
    expect(q.value).toBe("10:30");
    expect(q.validate()).toBe(false);
    expect(q.errors.map(error => error.text)).toEqual(["The value should not be greater than 10:00"]);
  });

  test("A time range keeps a typed end time that is not a slot and reports the step", () => {
    const q = createQuestion({ pickerType: "time", selectionMode: "range", timePattern: "HH:MM", min: "09:00", max: "11:00", timeStep: 60 });
    const end = document.createElement("input");
    q["inputElements"] = [document.createElement("input"), end];
    q.selectTime("09:00", "start");
    q.endInputValue = "09:30";
    expect(q.endInputValue).toBe("09:30");
    end.value = "09:30";
    q.onBlur({ target: end });
    expect(q.endInputValue).toBe("09:30");
    expect(q.startInputValue).toBe("09:00");
    expect(q.value).toEqual(["09:00", "09:30"]);
    expect(q.validate()).toBe(false);
    expect(q.errors.map(error => error.text)).toEqual(["Please enter a value that matches the step size of 60."]);
  });

  test("A time field opens a list by default", () => {
    const q = createQuestion({ pickerType: "time", timePattern: "HH:MM" });
    const timeStep = Serializer.findProperty("datetimepicker", "timeStep");
    const timeView = Serializer.findProperty("datetimepicker", "timeView");
    expect(q.timeView).toBe("list");
    expect(q.toJSON().timeView).toBeUndefined();
    expect(timeView.isVisible("", q)).toBe(true);
    expect(timeStep.isVisible("", q)).toBe(true);
    expect(timeView.getChoices(q)).toEqual(["list", "columns"]);
    const clock = q.editorButtons.getActionById("calendar");
    expect(clock.visible).toBe(true);
    expect(clock.enabled).toBe(true);
    expect(clock.iconName).toBe("icon-clock-24x24");
    expect(clock.getTooltip()).toBe("Select time");
    const footerActions = mobileFooterActions(q);
    q.togglePopup();
    expect(q.popupModel.isVisible).toBe(true);
    expect(q.popupModel.showFooter).toBe(false);
    expect(footerActions).toEqual([]);
    expect(q.popupModel.contentComponentName).toBe("sv-list");
    expect(q["timeListValue"].list).toBe(q.timeListModel);
  });

  test("A time list popup matches its field and a range opens each list at its input", () => {
    const q = createQuestion({ pickerType: "time", selectionMode: "range", timePattern: "HH:MM", min: "08:00", max: "12:00", timeStep: 60 });
    const startField = document.createElement("div");
    const start = document.createElement("input");
    startField.appendChild(start);
    const endField = document.createElement("div");
    const end = document.createElement("input");
    endField.appendChild(end);
    q["inputElements"] = [start, end];

    q.togglePopup("start");
    expect(q.popupModel.isVisible).toBe(true);
    expect(q.popupModel.setWidthByTarget).toBe(true);
    expect(q.popupModel.getTargetCallback(undefined)).toBe(startField);

    q.togglePopup("end");
    expect(q.popupModel.isVisible).toBe(true);
    expect(q.popupModel.getTargetCallback(undefined)).toBe(endField);

    q.togglePopup("end");
    expect(q.popupModel.isVisible).toBe(false);
  });

  test("Filtering a time list keeps the input and the popup still closes", () => {
    const q = createQuestion({ pickerType: "time", timePattern: "HH:MM", min: "18:00", max: "18:45", timeStep: 15 });
    const root = document.createElement("div");
    root.className = "sd-datetimepicker";
    const input = document.createElement("input");
    root.appendChild(input);
    const outside = document.createElement("button");
    document.body.appendChild(root);
    document.body.appendChild(outside);

    q.togglePopup();
    expect(q.popupModel.isVisible).toBe(true);
    expect(q.popupModel.isFocusedContent).toBe(false);
    expect(q.popupModel.cssClass).toContain("sv-dropdown-popup");

    const positions: Array<boolean> = [];
    q.popupModel.recalculatePositionAfterRender = (isResetHeight: boolean) => { positions.push(isResetHeight); };
    q.inputValue = "18:3";
    input.value = "18:3";
    expect(q.isEmpty()).toBe(true);
    expect(q.timeListModel.filterString).toBe("18:3");
    expect(positions).toEqual([true]);
    expect(q.popupModel.isVisible).toBe(true);

    const item = document.createElement("li");
    root.appendChild(item);
    q.onBlur({ target: input, relatedTarget: item });
    expect(q.inputValue).toBe("18:3");
    expect(q.isEmpty()).toBe(true);
    expect(q.popupModel.isVisible).toBe(true);

    q.onBlur({ target: input, relatedTarget: outside });
    expect(q.value).toBe("18:30");
    expect(q.popupModel.isVisible).toBe(false);
    expect(q.popupModel.isFocusedContent).toBe(false);

    root.remove();
    outside.remove();
  });

  test("Desktop date and time popups use the dropdown layer and close when focus leaves", () => {
    const date = createQuestion({ defaultValue: "2026-11-09" });
    const dateRoot = document.createElement("div");
    dateRoot.className = "sd-datetimepicker";
    const dateInput = document.createElement("input");
    const dateButton = document.createElement("button");
    dateRoot.appendChild(dateInput);
    dateRoot.appendChild(dateButton);
    document.body.appendChild(dateRoot);
    date.afterRenderQuestionElement(dateRoot);
    date.togglePopup();
    expect(date.popupModel.cssClass).toContain("sv-dropdown-popup");
    expect(date.popupModel.isFocusedContent).toBe(true);
    expect(date.popupModel.hideOnFocusOut).toBe(true);
    dateButton.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: dateInput }));
    expect(date.value).toBe("2026-11-09");
    expect(date.popupModel.isVisible).toBe(true);
    date.popupModel.hide();
    date.beforeDestroyQuestionElement(dateRoot);
    dateRoot.remove();

    const time = createQuestion({ pickerType: "time", timePattern: "HH:MM", defaultValue: "18:30" });
    const root = document.createElement("div");
    root.className = "sd-datetimepicker";
    const input = document.createElement("input");
    const button = document.createElement("button");
    root.appendChild(input);
    root.appendChild(button);
    const outside = document.createElement("button");
    const popup = document.createElement("div");
    popup.className = "sv-popup";
    const slot = document.createElement("button");
    popup.appendChild(slot);
    document.body.appendChild(root);
    document.body.appendChild(outside);
    document.body.appendChild(popup);
    time.afterRenderQuestionElement(root);

    time.togglePopup();
    expect(time.popupModel.cssClass).toContain("sv-dropdown-popup");
    expect(time.popupModel.isFocusedContent).toBe(false);
    expect(time.popupModel.hideOnFocusOut).toBe(false);

    button.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: slot }));
    expect(time.popupModel.isVisible).toBe(true);

    button.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: outside }));
    expect(time.popupModel.isVisible).toBe(false);
    expect(time.value).toBe("18:30");

    time.togglePopup();
    button.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    expect(time.popupModel.isVisible).toBe(false);

    time.isMobile = true;
    time.togglePopup();
    expect(time.popupModel.cssClass || "").not.toContain("sv-dropdown-popup");
    expect(time.popupModel.hideOnFocusOut).toBe(false);

    time.beforeDestroyQuestionElement(root);
    root.remove();
    outside.remove();
    popup.remove();
  });

  test("Desktop date and time range closes when the field or the picker button loses focus", () => {
    const q = createQuestion({ pickerType: "dateTime", selectionMode: "range", timePattern: "HH:MM", timeStep: 60, defaultValue: ["2026-11-05T10:00", "2026-11-06T09:00"] });
    const root = document.createElement("div");
    root.className = "sd-datetimepicker";
    const start = document.createElement("input");
    const end = document.createElement("input");
    const button = document.createElement("button");
    root.appendChild(start);
    root.appendChild(end);
    root.appendChild(button);
    const outside = document.createElement("button");
    const popup = document.createElement("div");
    popup.className = "sv-popup";
    const slot = document.createElement("button");
    popup.appendChild(slot);
    document.body.appendChild(root);
    document.body.appendChild(outside);
    document.body.appendChild(popup);
    q.afterRenderQuestionElement(root);
    start.value = "11/05/2026 10:00";
    end.value = "11/06/2026 09:00";

    q.togglePopup("start");
    expect(q.popupModel.cssClass).toContain("sv-dropdown-popup");
    expect(q.popupModel.isFocusedContent).toBe(false);
    expect(q.popupModel.hideOnFocusOut).toBe(false);

    q.onBlur({ target: start, relatedTarget: end });
    expect(q.popupModel.isVisible).toBe(true);
    expect(q.value).toEqual(["2026-11-05T10:00", "2026-11-06T09:00"]);

    q.onBlur({ target: start, relatedTarget: outside });
    expect(q.popupModel.isVisible).toBe(false);
    expect(q.value).toEqual(["2026-11-05T10:00", "2026-11-06T09:00"]);

    q.togglePopup("start");
    button.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: slot }));
    expect(q.popupModel.isVisible).toBe(true);

    button.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: outside }));
    expect(q.popupModel.isVisible).toBe(false);
    expect(q.value).toEqual(["2026-11-05T10:00", "2026-11-06T09:00"]);

    q.beforeDestroyQuestionElement(root);
    root.remove();
    outside.remove();
    popup.remove();
  });

  test("Mobile date sheet stays open when focus leaves, mobile time list closes", () => {
    const date = createQuestion({ defaultValue: "2026-11-09" });
    const dateRoot = document.createElement("div");
    dateRoot.className = "sd-datetimepicker";
    const dateInput = document.createElement("input");
    dateRoot.appendChild(dateInput);
    const dateOutside = document.createElement("button");
    document.body.appendChild(dateRoot);
    document.body.appendChild(dateOutside);
    date.afterRenderQuestionElement(dateRoot);
    dateInput.value = "11/09/2026";
    date.isMobile = true;
    date.togglePopup();
    expect(date.popupModel.cssClass).toContain("sv-popup--sheet");
    expect(date.popupModel.isFocusedContent).toBe(false);
    date.onBlur({ target: dateInput, relatedTarget: dateOutside });
    expect(date.popupModel.isVisible).toBe(true);
    expect(date.value).toBe("2026-11-09");
    date.popupModel.hide();
    date.beforeDestroyQuestionElement(dateRoot);
    dateRoot.remove();
    dateOutside.remove();

    const time = createQuestion({ pickerType: "time", timePattern: "HH:MM", defaultValue: "18:30" });
    const root = document.createElement("div");
    root.className = "sd-datetimepicker";
    const input = document.createElement("input");
    const button = document.createElement("button");
    root.appendChild(input);
    root.appendChild(button);
    const outside = document.createElement("button");
    document.body.appendChild(root);
    document.body.appendChild(outside);
    time.afterRenderQuestionElement(root);
    input.value = "18:30";
    time.isMobile = true;
    time.togglePopup();
    expect(time.popupModel.cssClass).toContain("sv-popup--sheet");
    expect(time.popupModel.hideOnFocusOut).toBe(false);

    time.onBlur({ target: input, relatedTarget: outside });
    expect(time.popupModel.isVisible).toBe(false);
    expect(time.value).toBe("18:30");

    time.togglePopup();
    button.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: outside }));
    expect(time.popupModel.isVisible).toBe(false);
    expect(time.value).toBe("18:30");

    time.beforeDestroyQuestionElement(root);
    root.remove();
    outside.remove();
  });

  test("Clear button blur keeps the date while the popup is open", () => {
    const date = createQuestion({ defaultValue: "2026-11-09" });
    const dateRoot = document.createElement("div");
    dateRoot.className = "sd-datetimepicker";
    const dateInput = document.createElement("input");
    const clear = document.createElement("button");
    dateRoot.appendChild(dateInput);
    dateRoot.appendChild(clear);
    const dateOutside = document.createElement("button");
    document.body.appendChild(dateRoot);
    document.body.appendChild(dateOutside);
    date.afterRenderQuestionElement(dateRoot);
    dateInput.value = "11/09/2026";
    date.togglePopup();
    clear.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: dateOutside }));
    expect(date.value).toBe("2026-11-09");
    expect(date.inputValue).toBe("11/09/2026");
    expect(dateInput.value).toBe("11/09/2026");
    expect(date.popupModel.isVisible).toBe(true);
    date.popupModel.hide();
    date.beforeDestroyQuestionElement(dateRoot);
    dateRoot.remove();
    dateOutside.remove();

    const time = createQuestion({ pickerType: "time", timePattern: "HH:MM", defaultValue: "18:30" });
    const root = document.createElement("div");
    root.className = "sd-datetimepicker";
    const input = document.createElement("input");
    const timeClear = document.createElement("button");
    root.appendChild(input);
    root.appendChild(timeClear);
    const outside = document.createElement("button");
    document.body.appendChild(root);
    document.body.appendChild(outside);
    time.afterRenderQuestionElement(root);
    input.value = "18:30";
    time.togglePopup();
    timeClear.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: outside }));
    expect(time.value).toBe("18:30");
    expect(time.inputValue).toBe("18:30");
    expect(time.popupModel.isVisible).toBe(false);

    time.beforeDestroyQuestionElement(root);
    root.remove();
    outside.remove();
  });

  test("Calendar button blur does not clear the date", () => {
    const q = createQuestion({ defaultValue: "2026-11-09" });
    const root = document.createElement("div");
    root.className = "sd-datetimepicker";
    const input = document.createElement("input");
    const button = document.createElement("button");
    root.appendChild(input);
    root.appendChild(button);
    const outside = document.createElement("button");
    document.body.appendChild(root);
    document.body.appendChild(outside);
    q.afterRenderQuestionElement(root);
    input.value = "11/09/2026";
    q.togglePopup();
    expect(button.value).toBe("");
    button.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: outside }));
    expect(q.value).toBe("2026-11-09");
    expect(q.inputValue).toBe("11/09/2026");
    expect(input.value).toBe("11/09/2026");
    expect(q.popupModel.isVisible).toBe(true);

    q.beforeDestroyQuestionElement(root);
    root.remove();
    outside.remove();
  });

  function keyEvent(key: string, keyCode: number, target?: any): any {
    return { key: key, keyCode: keyCode, target: target, preventDefault: () => {}, stopPropagation: () => {} };
  }

  test("ArrowDown opens the calendar and Escape closes it", () => {
    const q = createQuestion();
    q.onKeyDown(keyEvent("ArrowDown", 40));
    expect(q.popupModel.isVisible).toBe(true);
    q.onKeyDown(keyEvent("ArrowDown", 40));
    expect(q.popupModel.isVisible).toBe(true);
    q.onKeyDown(keyEvent("Escape", 27));
    expect(q.popupModel.isVisible).toBe(false);
    q.readOnly = true;
    q.onKeyDown(keyEvent("ArrowDown", 40));
    expect(q.popupModel.isVisible).toBe(false);
  });

  test("Tab closes the popup and leaves focus movement alone", () => {
    const q = createQuestion();
    q.onKeyDown(keyEvent("ArrowDown", 40));
    expect(q.popupModel.isVisible).toBe(true);
    let prevented = false;
    const tab = keyEvent("Tab", 9);
    tab.preventDefault = () => { prevented = true; };
    q.onKeyDown(tab);
    expect(q.popupModel.isVisible).toBe(false);
    expect(prevented).toBe(false);

    const time = createQuestion({ pickerType: "time", timePattern: "HH:MM", min: "09:00", max: "10:00", timeStep: 30 });
    time.togglePopup();
    expect(time.timeListModel.actions.every(item => item.disableTabStop)).toBe(true);
    time.onKeyDown(keyEvent("ArrowDown", 40));
    expect(time.timeListModel.focusedItem.id).toBe("09:00");
    let timePrevented = false;
    const timeTab = keyEvent("Tab", 9);
    timeTab.preventDefault = () => { timePrevented = true; };
    time.onKeyDown(timeTab);
    expect(time.value).toBe("09:00");
    expect(time.popupModel.isVisible).toBe(false);
    expect(timePrevented).toBe(false);
    time.onFocus({ target: {} });
    expect(time.popupModel.isVisible).toBe(false);
  });

  test("Focusing a range field opens its popup on a desktop and not on a phone", () => {
    const q = createQuestion({ pickerType: "dateTime", selectionMode: "range", timePattern: "HH:MM", timeStep: 30 });
    const root = document.createElement("div");
    root.appendChild(document.createElement("input"));
    root.appendChild(document.createElement("input"));
    document.body.appendChild(root);
    q.afterRenderQuestionElement(root);
    const inputs = root.querySelectorAll("input");
    q.isMobile = true;
    q.onFocus({ target: inputs[1] });
    expect(q.popupModel.isVisible, "a phone: the field keeps the focus").toBe(false);
    q.isMobile = false;
    q.onFocus({ target: inputs[0] });
    expect(q.popupModel.isVisible, "a desktop: the field opens its dropdown").toBe(true);
    q.popupModel.hide();
    q.beforeDestroyQuestionElement(root);
    root.remove();
  });

  test("A desktop time list works as a dropdown: the focus opens it and typing filters it", () => {
    const q = createQuestion({ pickerType: "time", timePattern: "HH:MM", timeStep: 30 });
    const root = document.createElement("div");
    const input = document.createElement("input");
    root.appendChild(input);
    document.body.appendChild(root);
    q.afterRenderQuestionElement(root);
    const list = q.timeListModel;
    q.isMobile = true;
    q.onFocus({ target: input });
    expect(q.popupModel.isVisible, "a phone: the field keeps the focus").toBe(false);
    q.isMobile = false;
    q.onFocus({ target: input });
    expect(q.popupModel.isVisible, "the focus opens the list").toBe(true);
    expect(list.visibleItems.length, "the whole list").toBe(48);
    q.popupModel.hide();
    input.value = "07";
    q.onKeyUp({ target: input, key: "7" });
    expect(q.popupModel.isVisible, "typing opens the closed list").toBe(true);
    expect(list.visibleItems.map(item => item.id)).toEqual(["07:00", "07:30"]);
    q.popupModel.hide();
    q.onKeyUp({ target: input, key: "Shift" });
    expect(q.popupModel.isVisible, "a modifier key does not open it").toBe(false);
    const columns = createQuestion({ pickerType: "time", timeView: "columns" });
    columns.onFocus({ target: {} });
    expect(columns.popupModel.isVisible, "time columns open from the button").toBe(false);
    q.beforeDestroyQuestionElement(root);
    root.remove();
  });

  test("A phone date and time sheet has Date and Time tabs and opens on the Date tab", () => {
    const q = createQuestion({ pickerType: "dateTime", timePattern: "HH:MM", timeStep: 30 });
    expect(q.hasDateTimeTabs, "a desktop shows the calendar and the time together").toBe(false);
    q.isMobile = true;
    expect(q.hasDateTimeTabs).toBe(true);
    expect(createQuestion({ pickerType: "date" }).hasDateTimeTabs, "a date has no tabs").toBe(false);
    q.popupModel.show();
    expect(q.dateTimeTab).toBe("date");
    q.selectDateTimeTab("time");
    expect(q.dateTimeTab).toBe("time");
    q.popupModel.hide();
    q.popupModel.show();
    expect(q.dateTimeTab, "the sheet opens on the Date tab again").toBe("date");
    expect(q.getDateTimeTabId("time")).toBe(q.inputId + "_tab_time");
    expect(q.getDateTimeTabPanelId("time")).toBe(q.inputId + "_tabpanel_time");
    q.popupModel.hide();
  });

  test("The Date and Time tabs show the picked day and time", () => {
    const q = createQuestion({ pickerType: "dateTime", timePattern: "HH:MM", timeStep: 30 });
    q.isMobile = true;
    q.popupModel.show();
    expect(q.dateTimeDateTabText).toBe("Date");
    expect(q.dateTimeTimeTabText).toBe("Time");
    q.calendar.value = new Date(1990, 2, 15);
    expect(q.dateTimeDateTabText).toBe(new Date(1990, 2, 15).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }));
    const list = q.timeListModel;
    list.selectedItem = list.actions.filter(item => item.id === "10:30")[0];
    expect(q.dateTimeTimeTabText).toBe("10:30");
    expect(q.dateTimeTabSources).toEqual([q.calendar, list]);
    q.popupModel.hide();

    const columns = createQuestion({ pickerType: "dateTime", timeView: "columns", timePattern: "HH:MM", timeStep: 30 });
    columns.isMobile = true;
    columns.popupModel.show();
    const sections = columns.timeSectionsModel;
    expect(columns.dateTimeTimeTabText, "an incomplete time").toBe("Time");
    sections.hours.selectedItem = sections.hours.actions.filter(item => item.id === "9")[0];
    expect(columns.dateTimeTimeTabText, "an incomplete time").toBe("Time");
    sections.minutes.selectedItem = sections.minutes.actions.filter(item => item.id === "30")[0];
    expect(columns.dateTimeTimeTabText).toBe("09:30");
    columns.popupModel.hide();
  });

  test("A phone sheet of a range field is titled by the field caption", () => {
    const q = createQuestion({ pickerType: "time", selectionMode: "range", title: "Opening hours", rangeStartLabel: "Opens" });
    q.isMobile = true;
    q.togglePopup("start");
    expect(q.popupModel.title).toBe("Opens");
    q.popupModel.hide();
    q.togglePopup("end");
    expect(q.popupModel.title, "the default caption").toBe("End");
    q.popupModel.hide();
    q.showRangeLabels = false;
    q.togglePopup("end");
    expect(q.popupModel.title, "no captions: the question title").toBe("Opening hours");
    q.popupModel.hide();
    q.isMobile = false;
    q.togglePopup("start");
    expect(q.popupModel.title, "a desktop popup has no header").toBe("");
    q.popupModel.hide();

    const dateTime = createQuestion({ pickerType: "dateTime", selectionMode: "range", title: "Trip" });
    dateTime.isMobile = true;
    dateTime.togglePopup("end");
    expect(dateTime.popupModel.title).toBe("End");
    dateTime.popupModel.hide();
  });

  test("The phone sheet of a date range is titled by both captions, a chosen date replaces its caption", () => {
    const open = (field: string, value?: any, json: any = {}): QuestionDateTimePickerModel => {
      const q = createQuestion({ selectionMode: "range", title: "Your stay", rangeStartLabel: "Check-in", ...json });
      q.isMobile = true;
      if (!!value) q.value = value;
      q.togglePopup(field);
      return q;
    };
    const q = open("start");
    expect(q.popupModel.title).toBe("Check-in \u2013 End");
    q.calendar.selectDate(new Date(2026, 11, 16));
    expect(q.popupModel.title).toBe("12/16/2026 \u2013 End");
    q.calendar.selectDate(new Date(2026, 11, 24));
    expect(q.popupModel.title).toBe("12/16/2026 \u2013 12/24/2026");
    q.calendar.selectDate(new Date(2026, 11, 20));
    expect(q.popupModel.title, "a new range").toBe("12/20/2026 \u2013 End");
    q.popupModel.hide();
    q.togglePopup("start");
    expect(q.popupModel.title, "the choice was not applied").toBe("Check-in \u2013 End");
    q.calendar.selectDate(new Date(2026, 11, 24));
    q.calendar.selectDate(new Date(2026, 11, 16));
    expect(q.popupModel.title, "the second day is earlier").toBe("12/16/2026 \u2013 12/24/2026");

    const end = open("end");
    end.calendar.selectDate(new Date(2026, 11, 16));
    expect(end.popupModel.title, "the end field opened the sheet").toBe("Check-in \u2013 12/16/2026");
    applyPopup(end);
    expect(end.endInputValue, "Apply writes the day to the same field").toBe("12/16/2026");
    end.togglePopup("start");
    expect(end.popupModel.title, "only the end is filled").toBe("Check-in \u2013 12/16/2026");

    expect(open("start", ["2026-12-15", "2026-12-31"]).popupModel.title, "a filled range").toBe("12/15/2026 \u2013 12/31/2026");
    expect(open("start", undefined, { datePattern: "dd.mm.yyyy", defaultValue: ["2026-12-15", "2026-12-31"] }).popupModel.title, "the format of the fields").toBe("15.12.2026 \u2013 31.12.2026");
    expect(open("start", ["2026-12-15", "2026-12-31"], { showRangeLabels: false }).popupModel.title, "no captions").toBe("Your stay");
    const desktop = createQuestion({ selectionMode: "range" });
    desktop.togglePopup("start");
    desktop.calendar.selectDate(new Date(2026, 11, 15));
    expect(desktop.popupModel.title, "a desktop popup has no header").toBe("");
  });

  test("Left, Right, Home and End move between the Date and Time tabs", () => {
    const q = createQuestion({ pickerType: "dateTime" });
    q.isMobile = true;
    const tabs = document.createElement("div");
    const date = document.createElement("button");
    const time = document.createElement("button");
    tabs.appendChild(date);
    tabs.appendChild(time);
    document.body.appendChild(tabs);
    let prevented = false;
    const key = (name: string, target: any) => ({ key: name, target: target, preventDefault: () => { prevented = true; }, stopPropagation: () => {} });
    q.onDateTimeTabKeyDown(key("ArrowRight", date));
    expect(q.dateTimeTab).toBe("time");
    expect(document.activeElement).toBe(time);
    expect(prevented).toBe(true);
    q.onDateTimeTabKeyDown(key("ArrowRight", time));
    expect(q.dateTimeTab, "the last tab wraps to the first").toBe("date");
    q.onDateTimeTabKeyDown(key("End", date));
    expect(q.dateTimeTab).toBe("time");
    q.onDateTimeTabKeyDown(key("Home", time));
    expect(q.dateTimeTab).toBe("date");
    prevented = false;
    q.onDateTimeTabKeyDown(key("Enter", date));
    expect(q.dateTimeTab).toBe("date");
    expect(prevented, "other keys are left to the button").toBe(false);
    tabs.remove();
  });

  test("In RTL the Left and Right arrows move between the Date and Time tabs the other way", () => {
    const q = createQuestion({ pickerType: "dateTime" });
    q.isMobile = true;
    const rtl = document.createElement("div");
    rtl.setAttribute("dir", "rtl");
    const tabs = document.createElement("div");
    const date = document.createElement("button");
    const time = document.createElement("button");
    tabs.appendChild(date);
    tabs.appendChild(time);
    rtl.appendChild(tabs);
    document.body.appendChild(rtl);
    const key = (name: string, target: any) => ({ key: name, target: target, preventDefault: () => {}, stopPropagation: () => {} });
    q.onDateTimeTabKeyDown(key("ArrowLeft", date));
    expect(q.dateTimeTab, "Left moves to the next tab in RTL").toBe("time");
    expect(document.activeElement).toBe(time);
    q.onDateTimeTabKeyDown(key("ArrowRight", time));
    expect(q.dateTimeTab, "Right moves to the previous tab in RTL").toBe("date");
    expect(document.activeElement).toBe(date);
    rtl.remove();
  });

  test("A range has Start and End captions that can be changed and serialized", () => {
    const q = createQuestion({ selectionMode: "range" });
    expect(q.locRangeStartLabel.renderedHtml).toBe("Start");
    expect(q.locRangeEndLabel.renderedHtml).toBe("End");
    expect(q.showRangeLabels).toBe(true);
    expect(q.toJSON().rangeStartLabel, "a default caption is not serialized").toBeUndefined();
    expect(q.toJSON().showRangeLabels).toBeUndefined();
    q.rangeStartLabel = "Check-in";
    q.rangeEndLabel = "Check-out";
    q.showRangeLabels = false;
    const json = q.toJSON();
    expect(json.rangeStartLabel).toBe("Check-in");
    expect(json.rangeEndLabel).toBe("Check-out");
    expect(json.showRangeLabels).toBe(false);
    const copy = createQuestion(json);
    expect(copy.locRangeStartLabel.renderedHtml).toBe("Check-in");
    expect(copy.locRangeEndLabel.renderedHtml).toBe("Check-out");
    expect(copy.showRangeLabels).toBe(false);
  });

  test("Range fields are named by the question title and their captions", () => {
    const q = createQuestion({ selectionMode: "range", title: "Stay" });
    expect(q.getRangeInputAriaLabelledBy(0)).toBe(q.ariaTitleId + " " + q.startLabelId);
    expect(q.getRangeInputAriaLabelledBy(1)).toBe(q.ariaTitleId + " " + q.endLabelId);
    expect(q.getRangeInputAriaLabel(0)).toBeNull();
    expect(q.startLabelId).toBe(q.startInputId + "_label");
    expect(q.endLabelId).toBe(q.endInputId + "_label");

    q.titleLocation = "hidden";
    expect(q.getRangeInputAriaLabelledBy(0), "no title element").toBeNull();
    expect(q.getRangeInputAriaLabel(0)).toBe("Stay, Start");
    expect(q.getRangeInputAriaLabel(1)).toBe("Stay, End");
  });

  test("showRangeLabels: false hides the captions from the screen only", () => {
    const q = createQuestion({ selectionMode: "range" });
    expect(q.getRootClass()).not.toContain("sd-datetimepicker--labels-hidden");
    expect(q.getRangeLabelClass()).toBe("sd-datetimepicker__field-label");
    q.showRangeLabels = false;
    expect(q.getRootClass()).toContain("sd-datetimepicker--labels-hidden");
    expect(q.getRangeLabelClass()).toBe("sd-datetimepicker__field-label sd-datetimepicker__field-label--hidden");
    expect(q.getRangeInputAriaLabelledBy(0), "the hidden caption still names the field").toContain(q.startLabelId);
    q.selectionMode = "single";
    expect(q.getRootClass()).not.toContain("sd-datetimepicker--labels-hidden");
  });

  test("A range question supports container queries, so a narrow question stacks its fields", () => {
    const q = createQuestion({ selectionMode: "range" });
    const css = "sd-question__content--support-container-queries";
    expect(q.cssContent).toContain(css);
    q.selectionMode = "single";
    expect(q.cssContent).not.toContain(css);
    q.selectionMode = "range";
    expect(q.cssContent).toContain(css);
  });

  test("A time list moves with the arrows and Enter or Space selects the slot", () => {
    const q = createQuestion({ pickerType: "time", timePattern: "HH:MM", min: "09:00", max: "10:00", timeStep: 30 });
    q.onKeyDown(keyEvent("ArrowDown", 40));
    expect(q.popupModel.isVisible).toBe(true);
    expect(q.timeListModel.focusedItem.id).toBe("09:00");
    q.onKeyDown(keyEvent("ArrowDown", 40));
    expect(q.timeListModel.focusedItem.id).toBe("09:30");
    q.onKeyDown(keyEvent("ArrowUp", 38));
    expect(q.timeListModel.focusedItem.id).toBe("09:00");
    q.onKeyDown(keyEvent("Enter", 13));
    expect(q.value).toBe("09:00");
    expect(q.popupModel.isVisible).toBe(false);

    q.onKeyDown(keyEvent("ArrowDown", 40));
    q.onKeyDown(keyEvent("ArrowDown", 40));
    q.onKeyDown(keyEvent(" ", 32));
    expect(q.value).toBe("09:30");
    expect(q.popupModel.isVisible).toBe(false);
  });

  test("Choosing a time list slot writes it and closes the popup", () => {
    const q = createQuestion({ pickerType: "time", timePattern: "HH:MM", min: "09:00", max: "10:00", timeStep: 30 });
    q.value = "09:00";
    q.popupModel.show();
    q.popupModel.hide();
    expect(q.value).toBe("09:00");
    expect(q.inputValue).toBe("09:00");
    q.popupModel.show();
    q.selectTime("09:30");
    expect(q.value).toBe("09:30");
    expect(q.inputValue).toBe("09:30");
    expect(q.popupModel.isVisible).toBe(false);
  });

  test("A time list can replace the value it already shows", () => {
    const q = createQuestion({ pickerType: "time", timePattern: "HH:MM", min: "09:00", max: "10:00", timeStep: 30 });
    const input = document.createElement("input");
    q["inputElements"] = [input];
    q.value = "09:00";
    input.value = "09:00";
    q.togglePopup();
    const slots = () => q.timeListModel.visibleItems.map(item => item.id);
    expect(slots()).toEqual(["09:00", "09:30", "10:00"]);
    q.timeListModel.onItemClick(q.timeListModel.visibleItems.filter(item => item.id === "10:00")[0]);
    expect(q.value).toBe("10:00");
    expect(q.inputValue).toBe("10:00");
    expect(q.popupModel.isVisible).toBe(false);
  });

  test("ArrowDown on the end time field opens only the later slots", () => {
    const q = createQuestion({ pickerType: "time", selectionMode: "range", timePattern: "HH:MM", min: "09:00", max: "10:00", timeStep: 30 });
    const end = document.createElement("input");
    q["inputElements"] = [document.createElement("input"), end];
    q.selectTime("09:30", "start");
    q.onKeyDown(keyEvent("ArrowDown", 40, end));
    expect(q.popupModel.isVisible).toBe(true);
    expect(q.timeListModel.visibleItems.map(item => item.id)).toEqual(["10:00"]);
    expect(q.timeListModel.focusedItem.id).toBe("10:00");
  });

  test("An incomplete time entry selects the only remaining slot", () => {
    const q = createQuestion({ pickerType: "time", selectionMode: "range", timePattern: "HH:MM", min: "09:00", max: "11:00", timeStep: 60 });
    const start = document.createElement("input");
    const end = document.createElement("input");
    q["inputElements"] = [start, end];
    q.selectTime("09:00", "start");
    q.togglePopup("end");
    q.endInputValue = "10:";
    end.value = "10:";
    expect(q.endInputValue).toBe("10:");
    expect(q.value).toBeUndefined();
    expect(q.popupModel.isVisible).toBe(true);
    expect(q.timeListModel.visibleItems.map(item => item.id)).toEqual(["10:00"]);
    q.onBlur({ target: end });
    expect(q.value).toEqual(["09:00", "10:00"]);
    expect(q.endInputValue).toBe("10:00");
    expect(q.popupModel.isVisible).toBe(false);
    q.togglePopup("end");
    q.endInputValue = "1";
    end.value = "1";
    expect(q.value).toEqual(["09:00", "10:00"]);
    expect(q.timeListModel.visibleItems.map(item => item.id)).toEqual(["10:00", "11:00"]);
    q.onBlur({ target: end });
    expect(q.value).toEqual(["09:00", "10:00"]);
    expect(q.endInputValue).toBe("10:00");
  });

  test("Enter commits the highlighted time slot of an incomplete range field", () => {
    const q = createQuestion({ pickerType: "time", selectionMode: "range", timePattern: "HH:MM", min: "09:00", max: "12:00", timeStep: 60 });
    const end = document.createElement("input");
    q["inputElements"] = [document.createElement("input"), end];
    q.selectTime("09:00", "start");
    q.togglePopup("end");
    q.endInputValue = "1";
    end.value = "1";
    expect(q.timeListModel.visibleItems.map(item => item.id)).toEqual(["10:00", "11:00", "12:00"]);
    expect(q.timeListModel.focusedItem.id).toBe("10:00");
    q.onKeyDown(keyEvent("ArrowDown", 40, end));
    expect(q.timeListModel.focusedItem.id).toBe("11:00");
    q.onKeyDown(keyEvent("Enter", 13, end));
    expect(q.endInputValue).toBe("11:00");
    expect(end.value).toBe("11:00");
    expect(q.value).toEqual(["09:00", "11:00"]);
    expect(q.popupModel.isVisible).toBe(false);
  });

  test("Enter on a time range start writes the start field and keeps it on blur", () => {
    const q = createQuestion({ pickerType: "time", selectionMode: "range", timePattern: "HH:MM", min: "09:00", max: "12:00", timeStep: 60 });
    const start = document.createElement("input");
    const end = document.createElement("input");
    q["inputElements"] = [start, end];
    q.onKeyDown(keyEvent("ArrowDown", 40, start));
    expect(q.popupModel.isVisible).toBe(true);
    expect(q.timeListModel.focusedItem.id).toBe("09:00");
    q.onKeyDown(keyEvent("Enter", 13, start));
    expect(q.startInputValue).toBe("09:00");
    expect(start.value).toBe("09:00");
    expect(q.endInputValue).toBe("HH:MM");
    expect(q.value).toBeUndefined();
    expect(q.popupModel.isVisible).toBe(false);
    start.value = "";
    q.onBlur({ target: start, relatedTarget: end });
    expect(q.startInputValue).toBe("09:00");
    expect(start.value).toBe("09:00");
    expect(q.endInputValue).toBe("HH:MM");
  });

  test("A time that is erased completely is cleared when the focus leaves the field", () => {
    const { q, input, outside, type, leave } = createPickerInputs();
    type(input, "");
    expect(q.value).toBe("10:00");
    leave(input, outside);
    expect(q.value).toBeUndefined();
    expect(q.inputValue).toBe("HH:MM");
    expect(q.popupModel.isVisible).toBe(false);
  });

  test("A time that is erased partly is restored when the focus leaves the field", () => {
    const { q, input, outside, type, leave } = createPickerInputs();
    type(input, "1H:MM");
    leave(input, outside);
    expect(q.value).toBe("10:00");
    expect(q.inputValue).toBe("10:00");
    type(input, "");
    type(input, "1H:MM");
    leave(input, outside);
    expect(q.value).toBe("10:00");
  });

  test("Escape restores an erased time, Enter and Tab clear it", () => {
    const { q, input, type } = createPickerInputs();
    q.togglePopup();
    type(input, "");
    q.onKeyDown(keyEvent("Escape", 27, input));
    expect(q.popupModel.isVisible).toBe(false);
    expect(q.value).toBe("10:00");
    expect(q.inputValue).toBe("10:00");
    ["Enter", "Tab"].forEach(key => {
      q.value = "10:00";
      q.togglePopup();
      type(input, "");
      q.onKeyDown(keyEvent(key, key === "Enter" ? 13 : 9, input));
      expect(q.popupModel.isVisible).toBe(false);
      expect(q.value).toBeUndefined();
    });
  });

  test("A slot chosen after the time is erased becomes the value", () => {
    const { q, input, type } = createPickerInputs();
    q.togglePopup();
    type(input, "");
    q.selectTime("11:00");
    expect(q.value).toBe("11:00");
    expect(q.inputValue).toBe("11:00");
  });

  test("Apply in the time columns clears an erased time", () => {
    const { q, input, type } = createPickerInputs({ timeView: "columns" });
    q.togglePopup();
    type(input, "");
    q["applyTimeSelection"]();
    expect(q.popupModel.isVisible).toBe(false);
    expect(q.value).toBeUndefined();
  });

  test("An erased start time is cleared when the focus goes to the end field", () => {
    const { q, input, end, outside, type, leave } = createPickerInputs({ selectionMode: "range" }, ["10:00", "12:00"]);
    type(input, "1H:MM");
    leave(input, end);
    expect(q.startInputValue).toBe("10:00");
    expect(q.value).toEqual(["10:00", "12:00"]);
    type(input, "");
    leave(input, end);
    expect(q.startInputValue).toBe("HH:MM");
    expect(q.endInputValue).toBe("12:00");
    expect(q.isEmpty()).toBe(true);
    leave(end, outside);
    expect(q.startInputValue).toBe("HH:MM");
    expect(q.endInputValue).toBe("12:00");
    expect(q.isEmpty()).toBe(true);
  });

  test("The clear button of a time range field does not keep its time", () => {
    const { q } = createPickerInputs({ selectionMode: "range" }, ["10:00", "12:00"]);
    q.getEditorButtons(0).getActionById("clear").action();
    expect(q.isEmpty()).toBe(true);
    q.selectTime("11:00", "end");
    expect(q.isEmpty()).toBe(true);
    expect(q.startInputValue).toBe("HH:MM");
    expect(q.endInputValue).toBe("11:00");
  });

  test("An end time list keeps only times later than the selected start", () => {
    const q = createQuestion({ pickerType: "time", selectionMode: "range", timePattern: "HH:MM", min: "09:00", max: "12:00", timeStep: 60 });
    q.togglePopup("start");
    expect(q.timeListModel.visibleItems.map(item => item.id)).toEqual(["09:00", "10:00", "11:00", "12:00"]);
    q.selectTime("10:00", "start");
    q.togglePopup("end");
    expect(q.timeListModel.visibleItems.map(item => item.id)).toEqual(["11:00", "12:00"]);
    q.togglePopup("start");
    expect(q.timeListModel.visibleItems.map(item => item.id)).toEqual(["09:00", "10:00", "11:00", "12:00"]);
  });

  test("A time range error says time", () => {
    const q = createQuestion({ pickerType: "time", selectionMode: "range", timePattern: "HH:MM", min: "09:00", max: "12:00", timeStep: 60 });
    expect(q.rangeErrorText).toBe("The start time cannot be later than the end time.");
    q.pickerType = "date";
    expect(q.rangeErrorText).toBe("The start date cannot be later than the end date.");
    q.pickerType = "time";
    expect(q.rangeErrorText).toBe("The start time cannot be later than the end time.");
  });

  test("A time range loaded from JSON uses the time error", () => {
    const q = createQuestion({ pickerType: "time", selectionMode: "range", timePattern: "HH:MM" });
    expect(q.rangeErrorText).toBe("The start time cannot be later than the end time.");
  });

  test("A time range uses one list for both fields", () => {
    const q = createQuestion({ pickerType: "time", timePattern: "HH:MM", selectionMode: "range", min: "09:00", max: "12:00", timeStep: 60 });
    expect(q.getValueType()).toBe("array");
    q.selectTime("09:00", "start");
    expect(q.value).toBeUndefined();
    expect(q.startInputValue).toBe("09:00");
    q.selectTime("11:00", "end");
    expect(q.value).toEqual(["09:00", "11:00"]);
    q.selectTime("12:00", "start");
    expect(q.isEmpty()).toBe(true);
    expect(q.validate()).toBe(false);
    expect(q.errors[0].text).toBe("The start time cannot be later than the end time.");
    q.selectTime("09:00", "start");
    q.selectTime("12:00", "end");
    expect(q.validate()).toBe(true);
    expect(q.value).toEqual(["09:00", "12:00"]);
  });

  test("The input pattern and the week start follow the survey format locale", () => {
    const survey = new SurveyModel({ elements: [{ type: "datetimepicker", name: "q1" }] });
    const q = <QuestionDateTimePickerModel>survey.getQuestionByName("q1");
    expect(q.inputValue).toBe("mm/dd/yyyy");
    expect(q.firstDayOfWeek).toBe(0);
    expect(q.calendar.firstDayOfWeek).toBe(0);
    expect(q.toJSON().firstDayOfWeek).toBeUndefined();
    survey.regionalFormat.locale = "de";
    expect(q.inputValue).toBe("dd.mm.yyyy");
    expect(survey.regionalFormat.firstDayOfWeek).toBe(1);
    expect(q.firstDayOfWeek).toBe(1);
    expect(q.calendar.firstDayOfWeek).toBe(1);
    survey.regionalFormat.datePattern = "yyyy-mm-dd";
    expect(q.inputValue).toBe("yyyy-mm-dd");
    expect(q.calendar.firstDayOfWeek).toBe(1);
    survey.regionalFormat.locale = "en-US";
    expect(q.inputValue).toBe("yyyy-mm-dd");
    expect(q.calendar.firstDayOfWeek).toBe(0);
    survey.regionalFormat.locale = "en-GB";
    expect(q.calendar.firstDayOfWeek).toBe(1);
    survey.regionalFormat.firstDayOfWeek = 0;
    expect(q.calendar.firstDayOfWeek).toBe(0);
    q.datePattern = "dd/mm/yyyy";
    expect(q.inputValue).toBe("dd/mm/yyyy");
    expect(q.calendar.firstDayOfWeek).toBe(0);
    q.firstDayOfWeek = 6;
    expect(q.firstDayOfWeek).toBe(6);
    expect(q.calendar.firstDayOfWeek).toBe(6);
    expect(q.toJSON().firstDayOfWeek).toBe(6);
    q.firstDayOfWeek = 0;
    expect(q.getStoredFirstDayOfWeek()).toBe(0);
    survey.regionalFormat.firstDayOfWeek = 1;
    expect(q.firstDayOfWeek).toBe(0);
    expect(q.calendar.firstDayOfWeek).toBe(0);
  });

  test("A question week start overrides the survey and the calendar grid", () => {
    const q = createQuestion({ firstDayOfWeek: 0 }, { locale: "de" });
    expect(q.getStoredFirstDayOfWeek()).toBe(0);
    expect(q.firstDayOfWeek).toBe(0);
    expect(q.calendar.firstDayOfWeek).toBe(0);
    expect(q.calendarViewModel.weekDays[0]).toBe("Su");
    q.survey.regionalFormat.firstDayOfWeek = 6;
    expect(q.calendar.firstDayOfWeek).toBe(0);
    expect(q.calendarViewModel.weekDays[0]).toBe("Su");
    Serializer.setObjPropertyValue(q, "firstDayOfWeek", 1);
    expect(q.getStoredFirstDayOfWeek()).toBe(1);
    expect(q.calendar.firstDayOfWeek).toBe(1);
    expect(q.calendarViewModel.weekDays[0]).toBe("Mo");
  });

  test("The mask is a localeDate datetime mask", () => {
    const q = createQuestion();
    const mask = <InputMaskDateTime>q.maskSettings;
    expect(mask.getType()).toBe("datetimemask");
    expect(mask.patternPreset).toBe("localeDate");
    expect(mask.activePattern).toBe("mm/dd/yyyy");
    expect(q.inputValue).toBe("mm/dd/yyyy");
  });

  test("Calendar and popup", () => {
    const q = createQuestion();
    expect(q.calendar).toBeInstanceOf(CalendarModel);
    expect(q.popupModel.contentComponentName).toBe("sv-calendar");
    expect(q.popupModel.contentComponentData.model).toBe(q.calendarViewModel);
    expect(q.calendarViewModel.model).toBe(q.calendar);
    expect(q.popupModel.isVisible).toBe(false);
  });

  test("toJSON with defaults", () => {
    const q = createQuestion();
    expect(q.toJSON()).toEqual({ name: "q1" });
  });

  test("toJSON does not write the phone Date and Time tab or the requested part", () => {
    const q = createQuestion({ pickerType: "dateTime", timePattern: "HH:MM", timeStep: 30 });
    q.isMobile = true;
    q.popupModel.show();
    q.selectDateTimeTab("time");
    q.requestedPart = "date";
    const json = q.toJSON();
    expect(json.dateTimeTab).toBeUndefined();
    expect(json.requestedPart).toBeUndefined();
    expect(Serializer.findProperty("datetimepicker", "dateTimeTab")).toBeFalsy();
    expect(Serializer.findProperty("datetimepicker", "requestedPart")).toBeFalsy();
    q.popupModel.hide();
  });

  test("fromJSON / toJSON", () => {
    const json = {
      name: "q1",
      min: "2026-01-01",
      max: "2026-12-31",
      minValueExpression: "today()",
      maxValueExpression: "today(30)",
      placeholder: "Pick a date",
      allowClear: false,
      datePattern: "dd.mm.yyyy"
    };
    const q = new QuestionDateTimePickerModel("q1");
    q.fromJSON(json);
    expect(q.min).toBe("2026-01-01");
    expect(q.max).toBe("2026-12-31");
    expect(q.placeholder).toBe("Pick a date");
    expect(q.allowClear).toBe(false);
    expect(q.datePattern).toBe("dd.mm.yyyy");
    expect((<InputMaskDateTime>q.maskSettings).pattern).toBe("dd.mm.yyyy");
    expect(q.toJSON()).toEqual(json);
  });

  test("The mask settings are not serializable, only the pattern is", () => {
    expect(Serializer.findProperty("datetimepicker", "maskSettings")).toBeFalsy();
    expect(Serializer.findProperty("datetimepicker", "datePattern")).toBeTruthy();
    const q = createQuestion({ datePattern: "yyyy-mm-dd", min: "2026-01-01" });
    q.value = "2026-11-09";
    expect(q.inputValue).toBe("2026-11-09");
    expect(q.toJSON()).toEqual({ name: "q1", datePattern: "yyyy-mm-dd", min: "2026-01-01" });
    q.datePattern = "";
    expect(q.inputValue).toBe("11/09/2026");
    expect(q.toJSON()).toEqual({ name: "q1", min: "2026-01-01" });
  });

  test("min and max stay on the calendar", () => {
    const q = createQuestion({ min: "2026-01-01", max: "2026-12-31" });
    expect(q.calendar.min.getTime()).toBe(d(2026, 1, 1).getTime());
    expect(q.calendar.max.getTime()).toBe(d(2026, 12, 31).getTime());
    q.min = "2026-02-01";
    expect(q.calendar.min.getTime()).toBe(d(2026, 2, 1).getTime());
    q.max = undefined;
    expect(q.calendar.max).toBeUndefined();
  });

  test("min and max expressions stay on the calendar", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 10, 9, 15, 30));
    const q = createQuestion({ minValueExpression: "today(-1)", maxValueExpression: "today(30)" });
    expect(q.calendar.min.getTime()).toBe(d(2026, 11, 8).getTime());
    expect(q.calendar.max.getTime()).toBe(d(2026, 12, 9).getTime());
  });

  test("A typed date outside min and max stays in the field and reports the limit", () => {
    const q = createQuestion({ min: "2026-01-01", max: "2026-12-31" });
    const typed = q.maskSettings.processInput({ insertedChars: "1", selectionStart: 6, selectionEnd: 6, prevValue: "04/05/yyyy", inputDirection: "forward" });
    expect(typed.value).toBe("04/05/1yyy");
    q.inputValue = "12/15/2025";
    expect(q.value).toBe("2025-12-15");
    expect(q.inputValue).toBe("12/15/2025");
    expect(q.validate()).toBe(false);
    expect(q.errors.map(error => error.text)).toEqual(["The value should not be less than 01/01/2026"]);
    q.inputValue = "01/05/2027";
    expect(q.value).toBe("2027-01-05");
    expect(q.validate()).toBe(false);
    expect(q.errors.map(error => error.text)).toEqual(["The value should not be greater than 12/31/2026"]);
  });

  test("Changing min and max keeps the input adapters, changing the pattern recreates them", () => {
    const q = createQuestion();
    const root = document.createElement("div");
    root.appendChild(document.createElement("input"));
    q.afterRenderQuestionElement(root);
    const adapters = (<any>q).maskInputAdapters.slice();
    expect(adapters).toHaveLength(1);
    q.min = "2026-01-01";
    q.maxValueExpression = "today(30)";
    expect((<any>q).maskInputAdapters).toEqual(adapters);
    q.datePattern = "dd.mm.yyyy";
    expect((<any>q).maskInputAdapters[0]).not.toBe(adapters[0]);
    expect(root.querySelector("input").value).toBe("dd.mm.yyyy");
    q.beforeDestroyQuestionElement(root);
  });

  test("Value is shown in the input and in the calendar", () => {
    const q = createQuestion();
    q.value = "2026-11-09";
    expect(q.inputValue).toBe("11/09/2026");
    expect(q.calendar.value.getTime()).toBe(d(2026, 11, 9).getTime());
    expect(q.calendar.viewDate.getTime()).toBe(d(2026, 11, 1).getTime());

    q.clearValue();
    expect(q.inputValue).toBe("mm/dd/yyyy");
    expect(q.calendar.value).toBeUndefined();
  });

  test("Value from survey data", () => {
    const q = createQuestion();
    q.survey.data = { q1: "2025-03-17" };
    expect(q.inputValue).toBe("03/17/2025");
    expect(q.calendar.value.getTime()).toBe(d(2025, 3, 17).getTime());
  });

  test("A complete date in the input sets the value and the calendar month", () => {
    const q = createQuestion();
    q.inputValue = "12/25/2027";
    expect(q.value).toBe("2027-12-25");
    expect(q.calendar.value.getTime()).toBe(d(2027, 12, 25).getTime());
    expect(q.calendar.viewDate.getTime()).toBe(d(2027, 12, 1).getTime());
  });

  test("A date that is erased partly is restored on blur, a date that is erased completely is cleared", () => {
    const { q, input, outside, type, leave } = createPickerInputs({ pickerType: "date", min: undefined, max: undefined, timePattern: undefined, timeStep: undefined }, "2026-11-05");
    type(input, "11/dd/yyyy");
    leave(input, outside);
    expect(q.value).toBe("2026-11-05");
    expect(q.inputValue).toBe("11/05/2026");
    expect(input.value).toBe("11/05/2026");
    type(input, "");
    leave(input, outside);
    expect(q.isEmpty()).toBe(true);
    expect(q.inputValue).toBe("mm/dd/yyyy");
    type(input, "11/dd/yyyy");
    leave(input, outside);
    expect(q.inputValue).toBe("11/dd/yyyy");
    expect(q.isEmpty()).toBe(true);
  });

  test("A partly erased start date is restored, the end date does not change", () => {
    const { q, input, end, type, leave } = createPickerInputs({ pickerType: "date", selectionMode: "range", min: undefined, max: undefined, timePattern: undefined, timeStep: undefined }, ["2026-11-05", "2026-11-12"]);
    type(input, "11/dd/yyyy");
    leave(input, end);
    expect(q.value).toEqual(["2026-11-05", "2026-11-12"]);
    expect(input.value).toBe("11/05/2026");
    type(input, "");
    leave(input, end);
    expect(q.isEmpty()).toBe(true);
    expect(q.endInputValue).toBe("11/12/2026");
  });

  test("validateVisitedEmptyFields: the error appears when the focus leaves the question", () => {
    const surveyJson = { checkErrorsMode: "onValueChanged", validateVisitedEmptyFields: true };
    ["date", "time", "dateTime"].forEach(pickerType => {
      const q = createQuestion({ pickerType, selectionMode: "range", isRequired: true }, surveyJson);
      const root = document.createElement("div");
      root.className = q.cssClasses.root;
      const inputs = [document.createElement("input"), document.createElement("input")];
      inputs.forEach(input => root.appendChild(input));
      q["inputElements"] = inputs;
      q.onFocus({ target: inputs[0] });
      q.onBlur({ target: inputs[0], relatedTarget: inputs[1] });
      expect(errorTypes(q), pickerType + ": the end field").toEqual([]);
      q.onFocus({ target: inputs[1] });
      const popup = document.createElement("div");
      popup.className = "sv-popup";
      q.onBlur({ target: inputs[1], relatedTarget: popup });
      expect(errorTypes(q), pickerType + ": the popup").toEqual([]);
      q.onBlur({ target: inputs[1], relatedTarget: document.createElement("button") });
      expect(errorTypes(q), pickerType + ": the page").toEqual(["required"]);
    });
  });

  test("validateVisitedEmptyFields: the error appears when the popup closes without a choice and the focus is on the page", () => {
    const surveyJson = { checkErrorsMode: "onValueChanged", validateVisitedEmptyFields: true };
    const root = document.createElement("div");
    root.innerHTML = "<input/><button></button><div class='sv-popup'><button></button></div>";
    document.body.appendChild(root);
    const buttons = root.querySelectorAll("button");
    try {
      const open = (json: any = {}): QuestionDateTimePickerModel => {
        const q = createQuestion({ isRequired: true, ...json }, surveyJson);
        q["pickerFocusRoot"] = root;
        q.togglePopup();
        return q;
      };
      let q = open();
      buttons[0].focus();
      q.popupModel.hide();
      expect(errorTypes(q), "the calendar button has the focus").toEqual([]);
      q = open();
      buttons[1].focus();
      q.popupModel.hide();
      expect(errorTypes(q), "the popup returns the focus").toEqual([]);
      q = open();
      buttons[1].blur();
      q.popupModel.hide();
      expect(errorTypes(q), "the focus is on the page").toEqual(["required"]);
      q = open({ pickerType: "time" });
      q.selectTime("10:00");
      expect(q.popupModel.isVisible).toBe(false);
      expect(errorTypes(q), "a slot is chosen").toEqual([]);
    } finally {
      root.remove();
    }
  });

  test("Leaving an empty question shows no error without validateVisitedEmptyFields", () => {
    const q = createQuestion({ isRequired: true });
    const input = document.createElement("input");
    q["inputElements"] = [input];
    q.onFocus({ target: input });
    q.onBlur({ target: input, relatedTarget: document.createElement("button") });
    q.togglePopup();
    q.popupModel.hide();
    expect(errorTypes(q)).toEqual([]);
  });

  test("The picker button is active only for the field whose popup is open", () => {
    const activeButtons = (q: QuestionDateTimePickerModel): Array<boolean> =>
      [0, 1].map(index => !!q.getEditorButtons(index).getActionById("calendar").popupActive);
    [{ pickerType: "time" }, { pickerType: "time", timeView: "columns" }, { pickerType: "dateTime" }].forEach(json => {
      const q = createQuestion({ selectionMode: "range", ...json });
      const name = JSON.stringify(json);
      expect(activeButtons(q), name).toEqual([false, false]);
      q.togglePopup("start");
      expect(activeButtons(q), name + ": start").toEqual([true, false]);
      q.togglePopup("end");
      expect(q.popupModel.isVisible).toBe(true);
      expect(activeButtons(q), name + ": end").toEqual([false, true]);
      q.togglePopup("end");
      expect(q.popupModel.isVisible).toBe(false);
      expect(activeButtons(q), name + ": closed").toEqual([false, false]);
    });
    const dates = createQuestion({ selectionMode: "range" });
    activeButtons(dates);
    dates.togglePopup("start");
    expect(activeButtons(dates), "one calendar for both dates").toEqual([true, true]);
    dates.popupModel.hide();
    expect(activeButtons(dates)).toEqual([false, false]);
  });

  test("Escape on the picker button closes the popup and keeps the value", () => {
    const root = document.createElement("div");
    root.innerHTML = "<input/><button></button><div class='sv-popup'><button></button></div>";
    const buttons = root.querySelectorAll("button");
    const q = createQuestion({ pickerType: "time", timePattern: "HH:MM", timeStep: 60 });
    q.value = "10:00";
    q.afterRenderQuestionElement(root);
    const press = (target: HTMLElement, key: string): boolean =>
      target.dispatchEvent(new KeyboardEvent("keydown", { key: key, bubbles: true, cancelable: true }));
    q.togglePopup();
    press(buttons[0], "a");
    press(buttons[1], "Escape");
    expect(q.popupModel.isVisible, "another key, or the popup's own Escape").toBe(true);
    expect(press(buttons[0], "Escape"), "the key is consumed").toBe(false);
    expect(q.popupModel.isVisible).toBe(false);
    expect(q.value).toBe("10:00");
    expect(q.inputValue).toBe("10:00");
    expect(press(buttons[0], "Escape"), "no popup to close").toBe(true);
    q.beforeDestroyQuestionElement(root);
    q.togglePopup();
    press(buttons[0], "Escape");
    expect(q.popupModel.isVisible).toBe(true);
  });

  test("An incomplete date in the input is kept and does not set the value", () => {
    const q = createQuestion();
    q.value = "2026-11-09";
    q.inputValue = "12/25/yyyy";
    expect(q.value).toBeUndefined();
    expect(q.inputValue).toBe("12/25/yyyy");
    expect(q.calendar.value).toBeUndefined();
  });

  test("Selecting a day keeps the popup open until Apply", () => {
    const q = createQuestion();
    let apply;
    q.popupModel.onFooterActionsUpdated.add((_, options: { actions: Array<any> }) => {
      apply = options.actions.filter(action => action.id === "sv-datetimepicker-apply")[0];
    });
    q.value = "2026-11-09";
    q.togglePopup();
    expect(q.popupModel.showFooter).toBe(true);
    expect(apply.title).toBe("Apply");
    q.calendarViewModel.selectItem(findDay(q.calendarViewModel, d(2026, 11, 20)));
    expect(q.value).toBe("2026-11-09");
    expect(q.inputValue).toBe("11/09/2026");
    expect(q.popupModel.isVisible).toBe(true);
    apply.action();
    expect(q.value).toBe("2026-11-20");
    expect(q.inputValue).toBe("11/20/2026");
    expect(q.popupModel.isVisible).toBe(false);
  });

  test("Double-clicking a day applies the date and closes the popup", () => {
    const q = createQuestion();
    q.value = "2026-11-09";
    q.togglePopup();
    const day = findDay(q.calendarViewModel, d(2026, 11, 20));
    q.calendarViewModel.selectItem(day);
    q.calendarViewModel.doubleClickItem(day);
    expect(q.value).toBe("2026-11-20");
    expect(q.inputValue).toBe("11/20/2026");
    expect(q.popupModel.isVisible).toBe(false);
  });

  test("Double-clicking a month only zooms in", () => {
    const q = createQuestion();
    q.value = "2026-11-09";
    q.togglePopup();
    q.calendar.zoom = "month";
    const november = q.calendarViewModel.items.filter(item => item.text === "November")[0];
    q.calendarViewModel.selectItem(november);
    q.calendarViewModel.doubleClickItem(november);
    expect(q.calendar.zoom).toBe("day");
    expect(q.value).toBe("2026-11-09");
    expect(q.popupModel.isVisible).toBe(true);
  });

  test("Today selects the current day and leaves the value until Apply", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 10, 18, 10, 17));
    const q = createQuestion();
    q.value = "2026-11-09";
    const actions = mobileFooterActions(q);
    q.togglePopup();
    const today = actions.filter(action => action.id === "sv-datetimepicker-today")[0];
    expect(actions.map(action => action.id)).toEqual(["sv-datetimepicker-today", "sv-datetimepicker-apply"]);
    expect(today.title).toBe("Today");
    expect(today.css).toBe("sv-datetimepicker-footer-shortcut");
    q.calendar.zoom = "month";
    today.action();
    expect(q.calendar.zoom).toBe("day");
    expect(q.calendar.value.getTime()).toBe(d(2026, 11, 18).getTime());
    expect(q.calendar.viewDate.getTime()).toBe(d(2026, 11, 1).getTime());
    expect(q.value).toBe("2026-11-09");
    expect(q.popupModel.isVisible).toBe(true);
    actions.filter(action => action.id === "sv-datetimepicker-apply")[0].action();
    expect(q.value).toBe("2026-11-18");
    expect(q.popupModel.isVisible).toBe(false);
  });

  test("Today does not select a day outside min and max", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 10, 18));
    const q = createQuestion({ min: "2026-11-01", max: "2026-11-10" });
    q.value = "2026-11-09";
    const actions = mobileFooterActions(q);
    q.togglePopup();
    actions.filter(action => action.id === "sv-datetimepicker-today")[0].action();
    expect(q.calendar.value.getTime()).toBe(d(2026, 11, 9).getTime());
    expect(q.value).toBe("2026-11-09");
  });

  test("Now selects the nearest time slot and leaves the value until Apply", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 10, 18, 10, 17));
    const q = createQuestion({ pickerType: "time", timeView: "columns", timePattern: "HH:MM", min: "09:00", max: "12:00", timeStep: 15 });
    const actions = mobileFooterActions(q);
    q.togglePopup();
    const now = actions.filter(action => action.id === "sv-datetimepicker-now")[0];
    expect(actions.map(action => action.id)).toEqual(["sv-datetimepicker-now", "sv-datetimepicker-apply"]);
    expect(now.title).toBe("Now");
    expect(now.css).toBe("sv-datetimepicker-footer-shortcut");
    now.action();
    expect(q.value).toBeFalsy();
    expect(q.popupModel.isVisible).toBe(true);
    expect(q.timeSectionsModel.hours.selectedItem.id).toBe("10");
    expect(q.timeSectionsModel.minutes.selectedItem.id).toBe("15");
    actions.filter(action => action.id === "sv-datetimepicker-apply")[0].action();
    expect(q.value).toBe("10:15");
  });

  test("Now on a date and time sets today and the current slot", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 10, 18, 10, 17));
    const q = createQuestion({ pickerType: "dateTime", timePattern: "HH:MM", timeStep: 15 });
    const actions = mobileFooterActions(q);
    q.togglePopup();
    const now = actions.filter(action => action.id === "sv-datetimepicker-now")[0];
    expect(actions.map(action => action.id)).toEqual(["sv-datetimepicker-now", "sv-datetimepicker-apply"]);
    expect(now.title).toBe("Now");
    now.action();
    expect(q.isEmpty()).toBe(true);
    expect(q.popupModel.isVisible).toBe(true);
    expect(q.calendar.value.getTime()).toBe(d(2026, 11, 18).getTime());
    expect(q.timeListModel.selectedItem.id).toBe("10:15");
    actions.filter(action => action.id === "sv-datetimepicker-apply")[0].action();
    expect(q.value).toBe("2026-11-18T10:15");
  });

  test("A second click on Today applies today and closes the popup", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 10, 18, 10, 17));
    const q = createQuestion();
    q.value = "2026-11-09";
    const actions = mobileFooterActions(q);
    q.togglePopup();
    const today = actions.filter(action => action.id === "sv-datetimepicker-today")[0];
    today.action();
    expect(q.value, "the first click only selects today").toBe("2026-11-09");
    expect(q.popupModel.isVisible).toBe(true);
    today.action();
    expect(q.value).toBe("2026-11-18");
    expect(q.popupModel.isVisible).toBe(false);

    q.togglePopup();
    q.calendar.selectDate(d(2026, 11, 12));
    today.action();
    expect(q.popupModel.isVisible, "another day is selected: Today selects today").toBe(true);
    expect(q.calendar.value.getTime()).toBe(d(2026, 11, 18).getTime());
  });

  test("Today on an already selected today applies it", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 10, 18, 10, 17));
    const q = createQuestion();
    const actions = mobileFooterActions(q);
    q.togglePopup();
    q.calendar.selectDate(d(2026, 11, 18));
    actions.filter(action => action.id === "sv-datetimepicker-today")[0].action();
    expect(q.value).toBe("2026-11-18");
    expect(q.popupModel.isVisible).toBe(false);
  });

  test("A second click on Now applies the slot and closes the popup", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 10, 18, 10, 17));
    const time = createQuestion({ pickerType: "time", timeView: "columns", timePattern: "HH:MM", min: "09:00", max: "12:00", timeStep: 15 });
    const timeActions = mobileFooterActions(time);
    time.togglePopup();
    const timeNow = timeActions.filter(action => action.id === "sv-datetimepicker-now")[0];
    timeNow.action();
    expect(time.value).toBeFalsy();
    expect(time.popupModel.isVisible).toBe(true);
    timeNow.action();
    expect(time.value).toBe("10:15");
    expect(time.popupModel.isVisible).toBe(false);

    const dateTime = createQuestion({ pickerType: "dateTime", timePattern: "HH:MM", timeStep: 15 });
    const dateTimeActions = mobileFooterActions(dateTime);
    dateTime.togglePopup();
    const dateTimeNow = dateTimeActions.filter(action => action.id === "sv-datetimepicker-now")[0];
    dateTimeNow.action();
    expect(dateTime.isEmpty()).toBe(true);
    expect(dateTime.popupModel.isVisible).toBe(true);
    dateTimeNow.action();
    expect(dateTime.value).toBe("2026-11-18T10:15");
    expect(dateTime.popupModel.isVisible).toBe(false);
  });

  test("Today that is selected and out of view is shown first and applied by the next click", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 10, 18, 10, 17));
    let q: QuestionDateTimePickerModel;
    ["date", "dateTime"].forEach(pickerType => {
      [() => q.calendar.prev(), () => q.calendar.zoomOut()].forEach(leave => {
        q = createQuestion({ pickerType: pickerType, timePattern: "HH:MM", timeStep: 15 });
        const actions = mobileFooterActions(q);
        q.togglePopup();
        const today = actions[0];
        today.action();
        leave();
        today.action();
        expect(q.popupModel.isVisible, pickerType).toBe(true);
        expect(q.calendar.zoom).toBe("day");
        expect(q.calendarViewModel.title).toBe("November 2026");
        today.action();
        expect(q.popupModel.isVisible, pickerType).toBe(false);
        expect(q.value.substring(0, 10)).toBe("2026-11-18");
      });
    });

    q = createQuestion({ pickerType: "dateTime", timePattern: "HH:MM", timeStep: 15 });
    q.isMobile = true;
    const actions = mobileFooterActions(q);
    q.togglePopup();
    actions[0].action();
    q.calendar.prev();
    q.selectDateTimeTab("time");
    actions[0].action();
    expect(q.popupModel.isVisible, "the calendar is on the other tab: Now applies").toBe(false);
  });

  test("Today in a range brings its month into view", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 10, 18));
    const q = createQuestion({ selectionMode: "range" });
    const actions = mobileFooterActions(q);
    q.togglePopup();
    const today = actions.filter(action => action.id === "sv-datetimepicker-today")[0];
    const titles = () => q.calendarViewModel.months.map(month => month.title);
    expect(titles()).toEqual(["November 2026", "December 2026"]);

    q.calendar.prev();
    today.action();
    expect(titles(), "today is in view on the right").toEqual(["October 2026", "November 2026"]);
    expect(q.popupModel.isVisible).toBe(true);

    for (let i = 0; i < 5; i++) q.calendar.next();
    expect(titles()).toEqual(["March 2027", "April 2027"]);
    today.action();
    expect(titles(), "today is selected and out of view: the click shows it").toEqual(["November 2026", "December 2026"]);
    expect(q.popupModel.isVisible).toBe(true);
    today.action();
    expect(q.popupModel.isVisible, "today is selected and in view: the click applies it").toBe(false);

    q.value = ["2020-03-05", "2020-03-09"];
    q.togglePopup();
    expect(titles()).toEqual(["March 2020", "April 2020"]);
    today.action();
    expect(titles()).toEqual(["November 2026", "December 2026"]);
  });

  test("A second click on Today in a range applies today as the range start", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 10, 18, 10, 17));
    const q = createQuestion({ selectionMode: "range" });
    const actions = mobileFooterActions(q);
    q.togglePopup();
    const today = actions.filter(action => action.id === "sv-datetimepicker-today")[0];
    today.action();
    expect(q.popupModel.isVisible).toBe(true);
    today.action();
    expect(q.popupModel.isVisible).toBe(false);
    expect(q.isEmpty(), "the value needs both fields").toBe(true);
    expect(q.startInputValue).toBe("11/18/2026");
    expect(q.endInputValue).toBe("mm/dd/yyyy");
  });

  test("Opening the popup resets the calendar view", () => {
    const q = createQuestion();
    q.value = "2026-11-09";
    q.calendar.zoom = "year";
    q.calendar.next();
    q.togglePopup();
    expect(q.calendar.zoom).toBe("day");
    expect(q.calendar.viewDate.getTime()).toBe(d(2026, 11, 1).getTime());
    q.togglePopup();
    expect(q.popupModel.isVisible).toBe(false);
  });

  test("Changing the zoom recalculates the popup height while the popup is shown", () => {
    const q = createQuestion();
    q.calendar.zoomOut();
    expect(q["popupModelValue"]).toBeUndefined();
    q.calendar.resetView();

    const log: Array<boolean> = [];
    q.popupModel.recalculatePositionAfterRender = (isResetHeight: boolean) => { log.push(isResetHeight); };
    q.calendar.zoomOut();
    expect(log).toEqual([]);

    q.togglePopup();
    log.length = 0;
    q.calendar.zoomOut();
    expect(q.calendar.zoom).toBe("month");
    q.calendar.selectDate(d(2026, 3, 1));
    expect(q.calendar.zoom).toBe("day");
    expect(log).toEqual([true, true]);
    q.togglePopup();
  });

  test("Calendar button opens the popup", () => {
    const q = createQuestion();
    const button = q.editorButtons.getActionById("calendar");
    expect(button).toBeTruthy();
    expect(button.enabled).toBe(true);
    button.action();
    expect(q.popupModel.isVisible).toBe(true);
    expect(q.popupModel.isFocusedContent).toBe(true);
    expect(q.popupModel.cssClass || "").toContain("sv-dropdown-popup");
    expect(q.popupModel.hideOnFocusOut).toBe(true);
    button.action();
    expect(q.popupModel.isVisible).toBe(false);
  });

  test("Clear button", () => {
    const q = createQuestion();
    const button = q.editorButtons.getActionById("clear");
    expect(button.visible).toBe(false);
    q.value = "2026-11-09";
    expect(button.visible).toBe(true);
    button.action();
    expect(q.isEmpty()).toBe(true);
    expect(q.inputValue).toBe("mm/dd/yyyy");
    expect(button.visible).toBe(false);

    q.allowClear = false;
    q.value = "2026-11-09";
    expect(button.visible).toBe(false);
  });

  test("Clear button clears an incomplete entry", () => {
    const q = createQuestion();
    q.value = "2026-11-09";
    q.inputValue = "12/25/yyyy";
    q.clearInput();
    expect(q.inputValue).toBe("mm/dd/yyyy");
    expect(q.isEmpty()).toBe(true);
  });

  test("readOnly: the popup does not open", () => {
    const q = createQuestion({ readOnly: true });
    q.togglePopup();
    expect(q.popupModel.isVisible).toBe(false);
    expect(q.editorButtons.getActionById("calendar").enabled).toBe(false);

    q.readOnly = false;
    expect(q.editorButtons.getActionById("calendar").enabled).toBe(true);
    q.togglePopup();
    expect(q.popupModel.isVisible).toBe(true);
    q.readOnly = true;
    expect(q.popupModel.isVisible).toBe(false);
  });

  test("readOnly survey and design mode: the popup does not open", () => {
    let q = createQuestion({}, { readOnly: true });
    q.togglePopup();
    expect(q.popupModel.isVisible).toBe(false);

    q = createQuestion();
    q.survey.setDesignMode(true);
    q.togglePopup();
    expect(q.popupModel.isVisible).toBe(false);
  });

  test("Clear button is hidden in readOnly mode", () => {
    const q = createQuestion({ defaultValue: "2026-11-09" });
    expect(q.editorButtons.getActionById("clear").visible).toBe(true);
    q.readOnly = true;
    expect(q.editorButtons.getActionById("clear").visible).toBe(false);
  });

  test("min and max are passed to the calendar", () => {
    const q = createQuestion({ min: "2026-11-05", max: "2026-11-20" });
    expect(q.renderedMin).toBe("2026-11-05");
    expect(q.renderedMax).toBe("2026-11-20");
    expect(q.calendar.min.getTime()).toBe(d(2026, 11, 5).getTime());
    expect(q.calendar.max.getTime()).toBe(d(2026, 11, 20).getTime());

    q.min = undefined;
    expect(q.calendar.min).toBeUndefined();
    q.max = "2026-12-31";
    expect(q.calendar.max.getTime()).toBe(d(2026, 12, 31).getTime());
  });

  test("min cannot be greater than max", () => {
    const q = createQuestion({ max: "2026-11-10" });
    q.min = "2026-12-01";
    expect(q.min).toBe("2026-11-10");
    q.min = "2026-11-01";
    q.max = "2026-10-01";
    expect(q.max).toBe("2026-11-01");
  });

  test("min and max as expressions", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 10, 9, 15, 0));
    const q = createQuestion({ minValueExpression: "today()", maxValueExpression: "today(10)" });
    expect(q.renderedMin).toBe("2026-11-09");
    expect(q.renderedMax).toBe("2026-11-19");
    expect(q.calendar.min.getTime()).toBe(d(2026, 11, 9).getTime());
    expect(q.calendar.max.getTime()).toBe(d(2026, 11, 19).getTime());
  });

  test("min as =expression", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 10, 9));
    const q = createQuestion({ min: "=today(-1)" });
    expect(q.minValueExpression).toBe("today(-1)");
    expect(q.renderedMin).toBe("2026-11-08");
  });

  test("min and max expressions depending on another question", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "start", inputType: "date" },
        { type: "datetimepicker", name: "q1", minValueExpression: "{start}" }
      ]
    });
    const q = <QuestionDateTimePickerModel>survey.getQuestionByName("q1");
    expect(q.calendar.min).toBeUndefined();
    survey.setValue("start", "2026-11-15");
    expect(q.renderedMin).toBe("2026-11-15");
    expect(q.calendar.min.getTime()).toBe(d(2026, 11, 15).getTime());
  });

  test("Required error", () => {
    const q = createQuestion({ isRequired: true });
    expect(q.validate()).toBe(false);
    expect(q.errors.map(error => error.getErrorType())).toEqual(["required"]);
    q.value = "2026-11-09";
    expect(q.validate()).toBe(true);
  });

  test("An incomplete entry reports the incomplete pattern error instead of required", () => {
    const q = createQuestion({ isRequired: true });
    q.inputValue = "12/25/yyyy";
    expect(q.validate()).toBe(false);
    expect(q.errors.map(error => error.getErrorType())).toEqual(["patternincompleteerror"]);

    const q2 = createQuestion();
    q2.inputValue = "12/yy/yyyy";
    expect(q2.validate()).toBe(false);
    expect(q2.errors.map(error => error.getErrorType())).toEqual(["patternincompleteerror"]);
  });

  test("min and max errors", () => {
    const q = createQuestion({ min: "2026-11-05", max: "2026-11-20" });
    q.value = "2026-11-04";
    expect(q.validate()).toBe(false);
    expect(q.errors).toHaveLength(1);
    expect(q.errors[0].text).toBe("The value should not be less than 11/05/2026");

    q.value = "2026-11-21";
    expect(q.validate()).toBe(false);
    expect(q.errors[0].text).toBe("The value should not be greater than 11/20/2026");

    q.value = "2026-11-20";
    expect(q.validate()).toBe(true);
  });

  test("Custom min and max error texts", () => {
    const q = createQuestion({ min: "2026-11-05", minErrorText: "Not before {0}" });
    q.value = "2026-11-01";
    q.validate();
    expect(q.errors[0].text).toBe("Not before 11/05/2026");
    expect(q.toJSON().minErrorText).toBe("Not before {0}");
  });

  test("A value of a wrong type is reported", () => {
    const survey = new SurveyModel({ elements: [{ type: "datetimepicker", name: "q1" }] });
    expect(survey.setData({ q1: "2026-11-09" })).toEqual([]);
    const issues = survey.setData({ q1: "not a date" });
    expect(issues.map(issue => issue.type)).toEqual(["invalidValueType"]);
    expect(survey.setData({ q1: "2026-13-45" }).map(issue => issue.type)).toEqual(["invalidValueType"]);
    expect(survey.setData({ q1: 5 }).map(issue => issue.type)).toEqual(["invalidValueType"]);
  });

  test("Locale change updates the input", () => {
    const q = createQuestion();
    q.value = "2026-11-09";
    q.survey.locale = "de";
    expect(q.inputValue).toBe("09.11.2026");
    q.survey.locale = "";
    expect(q.inputValue).toBe("11/09/2026");
  });

  test("A locale change updates the range captions and the Date and Time tabs", () => {
    setupLocale({
      localeCode: "xx",
      strings: {
        rangeStartLabel: "From",
        rangeEndLabel: "To",
        dateTimeDateTab: "Day",
        dateTimeTimeTab: "Hour"
      },
      nativeName: "xx",
      englishName: "xx"
    });
    try {
      const q = createQuestion({ selectionMode: "range", pickerType: "dateTime", timePattern: "HH:MM", timeStep: 30 });
      expect(q.locRangeStartLabel.renderedHtml).toBe("Start");
      expect(q.locRangeEndLabel.renderedHtml).toBe("End");
      q.survey.locale = "xx";
      expect(q.locRangeStartLabel.renderedHtml).toBe("From");
      expect(q.locRangeEndLabel.renderedHtml).toBe("To");
      q.isMobile = true;
      q.popupModel.show();
      expect(q.dateTimeDateTabText).toBe("Day");
      expect(q.dateTimeTimeTabText).toBe("Hour");
      q.popupModel.hide();
      q.survey.locale = "";
      expect(q.locRangeStartLabel.renderedHtml).toBe("Start");
      expect(q.locRangeEndLabel.renderedHtml).toBe("End");
    } finally {
      delete surveyLocalization.locales["xx"];
    }
  });

  test("Mask pattern change updates the input", () => {
    const q = createQuestion();
    q.value = "2026-11-09";
    q.datePattern = "yyyy/mm/dd";
    expect(q.inputValue).toBe("2026/11/09");
  });

  test("A time column scrollbar is marked only after the user scrolls that column", () => {
    const q = createQuestion({ pickerType: "time", timeView: "columns", timePattern: "HH:MM", min: "00:00", max: "23:59", timeStep: 1 });
    q.togglePopup();
    const column = document.createElement("div");
    column.className = "sv-time-sections__column";
    column.innerHTML = "<ul class=\"sd-selectlist\"></ul>";
    const scroller = column.firstElementChild as HTMLElement;
    const hours = q.timeSectionsModel.hours;
    hours.initListContainerHtmlElement(column);

    scroller.dispatchEvent(new Event("scroll"));
    expect(scroller.classList.contains("sv-time-sections--scrolling")).toBe(false);

    vi.useFakeTimers();
    column.dispatchEvent(new WheelEvent("wheel", { bubbles: true }));
    expect(scroller.classList.contains("sv-time-sections--scrolling")).toBe(true);
    vi.advanceTimersByTime(800);
    expect(scroller.classList.contains("sv-time-sections--scrolling")).toBe(false);

    column.dispatchEvent(new WheelEvent("wheel", { bubbles: true }));
    scroller.dispatchEvent(new Event("scroll"));
    vi.advanceTimersByTime(400);
    expect(scroller.classList.contains("sv-time-sections--scrolling")).toBe(true);
    vi.advanceTimersByTime(800);
    expect(scroller.classList.contains("sv-time-sections--scrolling")).toBe(false);
  });

  test("A click on a time column does not paint the keyboard focus ring", () => {
    const q = createQuestion({ pickerType: "time", timeView: "columns", timePattern: "HH:MM", min: "09:00", max: "11:00", timeStep: 30 });
    q.togglePopup();
    q.timeSectionsModel.select("hours", "10");
    const hours = q.timeSectionsModel.hours;
    const hour = hours.actions.filter(item => item.id === "10")[0];
    expect(hours.focusedItem).toBe(hour);
    expect(hours.getItemClass(hour)).not.toContain(hours.cssClasses.itemFocused);
    q.onKeyDown(keyEvent("ArrowDown", 40));
    expect(hours.getItemClass(hours.focusedItem)).toContain(hours.cssClasses.itemFocused);
  });

  test("Selecting a time section scrolls that column to the selected item", () => {
    const q = createQuestion({ pickerType: "time", timeView: "columns", timePattern: "HH:MM", min: "00:00", max: "23:30", timeStep: 30 });
    q.togglePopup();
    const minutes = q.timeSectionsModel.minutes;
    const scrollMinutes = vi.spyOn(minutes, "scrollToSelectedItem");
    const scrollFocused = vi.spyOn(minutes, "scrollToFocusedItem");
    q.timeSectionsModel.select("minutes", "30");
    expect(minutes.selectedItem.id).toBe("30");
    expect(q.timeSectionsModel.hours.selectedItem.id).toBe("0");
    expect(scrollMinutes).toHaveBeenCalled();
    expect(scrollFocused).not.toHaveBeenCalled();
  });

  test("An empty time fills the other columns with the first available item and scrolls to them", () => {
    const q = createQuestion({ pickerType: "time", timeView: "columns", timePattern: "HH:MM", min: "09:00", max: "11:00", timeStep: 30 });
    q.togglePopup();
    const hours = q.timeSectionsModel.hours;
    const minutes = q.timeSectionsModel.minutes;
    const scrollHours = vi.spyOn(hours, "scrollToSelectedItem");
    const scrollMinutes = vi.spyOn(minutes, "scrollToSelectedItem");

    q.timeSectionsModel.select("hours", "10");
    expect(hours.selectedItem.id).toBe("10");
    expect(minutes.selectedItem.id).toBe("0");
    expect(scrollHours).toHaveBeenCalled();
    expect(scrollMinutes).toHaveBeenCalled();

    q.value = undefined;
    q.togglePopup();
    q.timeSectionsModel.select("minutes", "30");
    expect(q.timeSectionsModel.hours.selectedItem.id).toBe("9");
    expect(q.timeSectionsModel.minutes.selectedItem.id).toBe("30");
    applyPopup(q);
    expect(q.value).toBe("09:30");
  });

  test("An empty 12-hour time fills minutes, seconds and AM/PM from the first available items", () => {
    const q = createQuestion({ pickerType: "time", timeView: "columns", timePattern: "hh:MM:ss TT", min: "09:00:00", max: "15:00:00", timeStep: 60 });
    q.togglePopup();
    q.timeSectionsModel.select("hours", "1");
    expect(q.timeSectionsModel.hours.selectedItem.id).toBe("1");
    expect(q.timeSectionsModel.minutes.selectedItem.id).toBe("0");
    expect(q.timeSectionsModel.seconds.selectedItem.id).toBe("0");
    expect(q.timeSectionsModel.meridiem.selectedItem.id).toBe("pm");
    applyPopup(q);
    expect(q.value).toBe("13:00:00");
  });

  test("Selecting a time section keeps the column item objects", () => {
    const q = createQuestion({ pickerType: "time", timeView: "columns", timePattern: "HH:MM" });
    q.togglePopup();
    const hours = q.timeSectionsModel.hours;
    const hour = hours.actions.filter(item => item.id === "10")[0];
    const minutes = q.timeSectionsModel.minutes;
    const minute = minutes.actions.filter(item => item.id === "0")[0];
    q.timeSectionsModel.select("hours", "10");
    expect(q.timeSectionsModel.hours).toBe(hours);
    expect(hours.actions.filter(item => item.id === "10")[0]).toBe(hour);
    expect(hours.selectedItem).toBe(hour);
    expect(q.timeSectionsModel.minutes).toBe(minutes);
    expect(minutes.actions.filter(item => item.id === "0")[0]).toBe(minute);
  });

  test("MultiSection sets hours and minutes in separate columns", () => {
    const property = Serializer.findProperty("datetimepicker", "timeView");
    const date = createQuestion();
    expect(property.isVisible("", date)).toBe(false);
    const hidden = createQuestion({ pickerType: "time", timePattern: "HH:MM" });
    expect(property.isVisible("", hidden)).toBe(true);
    expect(hidden.timeView).toBe("list");
    expect(hidden.toJSON().timeView).toBeUndefined();

    const q = createQuestion({ pickerType: "time", timeView: "columns", timePattern: "HH:MM", min: "09:00", max: "11:00", timeStep: 30 });
    expect(q.toJSON().timeView).toBe("columns");
    q.value = "09:30";
    q.togglePopup();
    expect(q.popupModel.contentComponentName).toBe("sv-time-sections");
    expect(q.popupModel.showFooter).toBe(true);
    expect(sectionTexts(q, "hours")).toEqual(["09", "10", "11"]);
    expect(sectionTexts(q, "minutes")).toEqual(["00", "30"]);
    expect(q.timeSectionsModel.sections.map(section => section.listAriaLabel)).toEqual(["hours", "minutes"]);
    expect(selectedSectionText(q, "hours")).toBe("09");
    expect(selectedSectionText(q, "minutes")).toBe("30");

    q.timeSectionsModel.select("hours", "10");
    expect(q.value).toBe("09:30");
    expect(q.popupModel.isVisible).toBe(true);
    expect(sectionTexts(q, "minutes")).toEqual(["00", "30"]);
    q.timeSectionsModel.select("minutes", "0");
    expect(q.value).toBe("09:30");
    expect(q.popupModel.isVisible).toBe(true);
    applyPopup(q);
    expect(q.value).toBe("10:00");
    expect(q.popupModel.isVisible).toBe(false);

    q.value = undefined;
    q.timeSectionsModel.select("hours", "10");
    expect(selectedSectionText(q, "hours")).toBe("10");
    expect(selectedSectionText(q, "minutes")).toBe("00");
    expect(q.value).toBe("10:00");

    const minute00 = sectionList(q, "minutes").actions.filter(item => item.id === "0")[0];
    const minute30 = sectionList(q, "minutes").actions.filter(item => item.id === "30")[0];
    q.timeSectionsModel.select("hours", "11");
    expect(q.value).toBe("11:00");
    expect(sectionTexts(q, "minutes")).toEqual(["00"]);
    expect(sectionList(q, "minutes").actions.filter(item => item.id === "0")[0]).toBe(minute00);
    expect(sectionList(q, "minutes").actions.filter(item => item.id === "30")[0]).toBe(minute30);
    expect(minute00.visible).toBe(true);
    expect(minute30.visible).toBe(false);
  });

  test("MultiSection uses a 12-hour clock and keeps only later times in the end field", () => {
    const q = createQuestion({ pickerType: "time", timeView: "columns", timePattern: "hh:MM TT", min: "09:00", max: "15:00", timeStep: 60 });
    q.togglePopup();
    expect(sectionTexts(q, "hours")).toEqual(["12", "01", "02", "03", "09", "10", "11"]);
    expect(sectionTexts(q, "meridiem")).toEqual(["AM", "PM"]);
    q.timeSectionsModel.select("hours", "1");
    q.timeSectionsModel.select("meridiem", "pm");
    q.timeSectionsModel.select("minutes", "0");
    expect(q.isEmpty()).toBe(true);
    expect(q.popupModel.isVisible).toBe(true);
    applyPopup(q);
    expect(q.value).toBe("13:00");
    expect(q.popupModel.isVisible).toBe(false);

    const range = createQuestion({ pickerType: "time", timeView: "columns", selectionMode: "range", timePattern: "HH:MM", min: "09:00", max: "12:00", timeStep: 30 });
    range.selectTime("10:00", "start");
    range.togglePopup("end");
    expect(sectionTexts(range, "hours")).toEqual(["10", "11", "12"]);
    range.timeSectionsModel.select("hours", "10");
    expect(sectionTexts(range, "minutes")).toEqual(["30"]);
    expect(range.isEmpty()).toBe(true);
    range.timeSectionsModel.select("minutes", "30");
    expect(range.isEmpty()).toBe(true);
    applyPopup(range);
    expect(range.value).toEqual(["10:00", "10:30"]);
  });

  test("MultiSection moves between columns with the arrows", () => {
    const q = createQuestion({ pickerType: "time", timeView: "columns", timePattern: "HH:MM", min: "09:00", max: "10:00", timeStep: 30 });
    q.onKeyDown(keyEvent("ArrowDown", 40));
    expect(q.popupModel.isVisible).toBe(true);
    expect(q.value).toBeUndefined();
    expect(selectedSectionText(q, "hours")).toBeUndefined();
    expect(focusedSectionText(q, "hours")).toBe("09");
    q.onKeyDown(keyEvent("ArrowDown", 40));
    expect(focusedSectionText(q, "hours")).toBe("10");
    expect(selectedSectionText(q, "hours")).toBeUndefined();
    q.onKeyDown(keyEvent("ArrowUp", 38));
    expect(focusedSectionText(q, "hours")).toBe("09");
    q.onKeyDown(keyEvent("Enter", 13));
    expect(selectedSectionText(q, "hours")).toBe("09");
    expect(selectedSectionText(q, "minutes")).toBe("00");
    expect(q.isEmpty()).toBe(true);
    q.onKeyDown(keyEvent("ArrowRight", 39));
    expect(focusedSectionText(q, "hours")).toBeUndefined();
    expect(focusedSectionText(q, "minutes")).toBe("00");
    expect(selectedSectionText(q, "minutes")).toBe("00");
    expect(q.isEmpty()).toBe(true);
    expect(q.popupModel.isVisible).toBe(true);
    q.onKeyDown(keyEvent("ArrowDown", 40));
    expect(focusedSectionText(q, "minutes")).toBe("30");
    expect(selectedSectionText(q, "minutes")).toBe("00");
    expect(q.isEmpty()).toBe(true);
    q.onKeyDown(keyEvent("Enter", 13));
    expect(selectedSectionText(q, "minutes")).toBe("30");
    applyPopup(q);
    expect(q.value).toBe("09:30");
    expect(q.popupModel.isVisible).toBe(false);
  });
});

function sectionList(q: QuestionDateTimePickerModel, id: string) {
  return q.timeSectionsModel.sections.filter(list => list.listAriaLabel === id)[0];
}
function sectionTexts(q: QuestionDateTimePickerModel, id: string): Array<string> {
  const list = sectionList(q, id);
  return !!list ? list.visibleItems.map(item => item.title) : [];
}
function selectedSectionText(q: QuestionDateTimePickerModel, id: string): string {
  return sectionList(q, id)?.selectedItem?.title;
}
function focusedSectionText(q: QuestionDateTimePickerModel, id: string): string {
  return sectionList(q, id)?.focusedItem?.title;
}
function findRangeDay(calendar: CalendarViewModel, date: Date): CalendarItem {
  for (const month of calendar.months) {
    const item = month.days.filter(day => !day.isOutside && day.date.getTime() === date.getTime())[0];
    if (!!item) return item;
  }
  return undefined;
}
function errorTypes(q: QuestionDateTimePickerModel): Array<string> {
  return q.errors.map(error => error.getErrorType());
}
function applyPopup(q: QuestionDateTimePickerModel): void {
  const actions = mobileFooterActions(q);
  q["updateMobileMode"]();
  actions.filter(action => action.id === "sv-datetimepicker-apply")[0].action();
}
function mobileFooterActions(q: QuestionDateTimePickerModel): Array<IAction> {
  const actions: Array<IAction> = [];
  q.popupModel.onFooterActionsUpdated.add((_, options: { actions: Array<IAction> }) => {
    actions.splice(0, actions.length, ...options.actions);
  });
  return actions;
}

describe("QuestionDateTimePickerModel range", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test("Range properties: defaults and serialization", () => {
    const q = createQuestion({ selectionMode: "range" });
    expect(q.getValueType()).toBe("array");
    expect(q.calendar.range).toBe(true);
    expect(q.rangeStartPlaceholder).toBeFalsy();
    expect(q.rangeEndPlaceholder).toBeFalsy();
    expect(q.rangeErrorText).toBe("The start date cannot be later than the end date.");
    expect(q.toJSON()).toEqual({ name: "q1", selectionMode: "range" });

    const json = { name: "q1", selectionMode: "range", rangeStartPlaceholder: "From", rangeEndPlaceholder: "To", rangeErrorText: "Wrong range" };
    const q2 = new QuestionDateTimePickerModel("q1");
    q2.fromJSON(json);
    expect(q2.rangeStartPlaceholder).toBe("From");
    expect(q2.rangeEndPlaceholder).toBe("To");
    expect(q2.rangeErrorText).toBe("Wrong range");
    expect(q2.toJSON()).toEqual(json);
  });

  test("The pattern changes the format of both fields", () => {
    const q = createQuestion({ selectionMode: "range", defaultValue: ["2026-11-05", "2026-11-09"] });
    const root = document.createElement("div");
    root.appendChild(document.createElement("input"));
    root.appendChild(document.createElement("input"));
    q.afterRenderQuestionElement(root);
    q.datePattern = "dd.mm.yyyy";
    expect(q.startInputValue).toBe("05.11.2026");
    expect(q.endInputValue).toBe("09.11.2026");
    const inputs = root.querySelectorAll("input");
    expect(inputs[0].value).toBe("05.11.2026");
    expect(inputs[1].value).toBe("09.11.2026");
    q.beforeDestroyQuestionElement(root);
  });

  test("Range properties are visible only in range mode", () => {
    const q = createQuestion();
    ["rangeStartPlaceholder", "rangeEndPlaceholder", "rangeErrorText"].forEach(name => {
      const prop = Serializer.findProperty("datetimepicker", name);
      q.selectionMode = "single";
      expect(prop.isVisible("", q), name + " hidden").toBe(false);
      q.selectionMode = "range";
      expect(prop.isVisible("", q), name + " visible").toBe(true);
    });
    const placeholder = Serializer.findProperty("datetimepicker", "placeholder");
    q.selectionMode = "single";
    expect(placeholder.isVisible("", q)).toBe(true);
    q.selectionMode = "range";
    expect(placeholder.isVisible("", q)).toBe(false);
  });

  test("Value is shown in both fields and in the calendar", () => {
    const q = createQuestion({ selectionMode: "range" });
    expect(q.startInputValue).toBe("mm/dd/yyyy");
    expect(q.endInputValue).toBe("mm/dd/yyyy");
    q.value = ["2026-11-05", "2026-11-12"];
    expect(q.startInputValue).toBe("11/05/2026");
    expect(q.endInputValue).toBe("11/12/2026");
    expect(q.calendar.value.map((date: Date) => date.getTime())).toEqual([d(2026, 11, 5).getTime(), d(2026, 11, 12).getTime()]);
    q.clearValue();
    expect(q.startInputValue).toBe("mm/dd/yyyy");
    expect(q.endInputValue).toBe("mm/dd/yyyy");
    expect(q.calendar.value).toBeUndefined();
  });

  test("Value is written only when both fields are complete and start <= end", () => {
    const q = createQuestion({ selectionMode: "range" });
    q.startInputValue = "11/05/2026";
    expect(q.isEmpty()).toBe(true);
    expect(q.startInputValue).toBe("11/05/2026");
    q.endInputValue = "11/1m/yyyy";
    expect(q.isEmpty()).toBe(true);
    q.endInputValue = "11/12/2026";
    expect(q.value).toEqual(["2026-11-05", "2026-11-12"]);
    q.endInputValue = "11/05/2026";
    expect(q.value, "a single day range").toEqual(["2026-11-05", "2026-11-05"]);
  });

  test("A previously written value is cleared, drafts are kept", () => {
    const q = createQuestion({ selectionMode: "range" });
    q.value = ["2026-11-05", "2026-11-12"];
    q.endInputValue = "11/1m/yyyy";
    expect(q.isEmpty()).toBe(true);
    expect(q.startInputValue).toBe("11/05/2026");
    expect(q.endInputValue).toBe("11/1m/yyyy");

    q.value = ["2026-11-05", "2026-11-12"];
    q.startInputValue = "11/20/2026";
    expect(q.isEmpty(), "start > end").toBe(true);
    expect(q.startInputValue).toBe("11/20/2026");
    expect(q.endInputValue).toBe("11/12/2026");
    q.endInputValue = "11/25/2026";
    expect(q.value).toEqual(["2026-11-20", "2026-11-25"]);
  });

  test("A complete date in a field updates the calendar view and selection", () => {
    const q = createQuestion({ selectionMode: "range" });
    q.startInputValue = "03/10/2027";
    expect(q.calendar.viewDate.getTime()).toBe(d(2027, 3, 1).getTime());
    expect(q.calendar.rangeStart.getTime()).toBe(d(2027, 3, 10).getTime());
    q.endInputValue = "05/02/2027";
    expect(q.calendar.viewDate.getTime()).toBe(d(2027, 5, 1).getTime());
    expect(q.calendar.rangeStart).toBeUndefined();
    expect(q.calendar.value.map((date: Date) => date.getTime())).toEqual([d(2027, 3, 10).getTime(), d(2027, 5, 2).getTime()]);
  });

  test("Selecting a range fills both fields and leaves the popup open", () => {
    const q = createQuestion({ selectionMode: "range" });
    q.value = ["2026-11-05", "2026-11-12"];
    q.togglePopup();
    q.calendarViewModel.selectItem(findRangeDay(q.calendarViewModel, d(2026, 11, 20)));
    expect(q.startInputValue).toBe("11/05/2026");
    expect(q.endInputValue).toBe("11/12/2026");
    expect(q.value).toEqual(["2026-11-05", "2026-11-12"]);
    expect(q.popupModel.isVisible).toBe(true);
    q.calendarViewModel.selectItem(findRangeDay(q.calendarViewModel, d(2026, 11, 3)));
    expect(q.value).toEqual(["2026-11-05", "2026-11-12"]);
    expect(q.popupModel.isVisible).toBe(true);
    applyPopup(q);
    expect(q.value).toEqual(["2026-11-03", "2026-11-20"]);
    expect(q.startInputValue).toBe("11/03/2026");
    expect(q.endInputValue).toBe("11/20/2026");
    expect(q.popupModel.isVisible).toBe(false);
  });

  test("Apply with only a range start keeps start and leaves end empty", () => {
    const q = createQuestion({ selectionMode: "range" });
    q.togglePopup();
    q.calendar.viewDate = d(2026, 11, 1);
    q.calendarViewModel.selectItem(findRangeDay(q.calendarViewModel, d(2026, 11, 10)));
    applyPopup(q);
    expect(q.value).toBeUndefined();
    expect(q.isEmpty()).toBe(true);
    expect(q.startInputValue).toBe("11/10/2026");
    expect(q.endInputValue).toBe("mm/dd/yyyy");
    expect(q.renderedStartInputValue).toBe("11/10/2026");
    expect(q.renderedEndInputValue).toBe("");
    expect(q.popupModel.isVisible).toBe(false);
  });
  test("Apply with only a range end keeps end and leaves start empty", () => {
    const q = createQuestion({ selectionMode: "range" });
    q.togglePopup("end");
    q.calendar.viewDate = d(2026, 11, 1);
    q.calendarViewModel.selectItem(findRangeDay(q.calendarViewModel, d(2026, 11, 18)));
    applyPopup(q);
    expect(q.value).toBeUndefined();
    expect(q.isEmpty()).toBe(true);
    expect(q.startInputValue).toBe("mm/dd/yyyy");
    expect(q.endInputValue).toBe("11/18/2026");
    expect(q.renderedStartInputValue).toBe("");
    expect(q.renderedEndInputValue).toBe("11/18/2026");
    expect(q.popupModel.isVisible).toBe(false);
  });
  test("Apply from the end field without a new day keeps the start draft in start", () => {
    const q = createQuestion({ selectionMode: "range" });
    q.startInputValue = "11/10/2026";
    q.togglePopup("end");
    applyPopup(q);
    expect(q.startInputValue).toBe("11/10/2026");
    expect(q.endInputValue).toBe("mm/dd/yyyy");
  });
  test("An end-only range draft is shown in the calendar", () => {
    const q = createQuestion({ selectionMode: "range" });
    q.endInputValue = "11/18/2026";
    expect(q.calendar.rangeStart.getTime()).toBe(d(2026, 11, 18).getTime());
    expect(q.calendar.value).toBeUndefined();
  });
  test("Apply with only a range start replaces a previous complete range", () => {
    const q = createQuestion({ selectionMode: "range" });
    q.value = ["2026-11-05", "2026-11-12"];
    q.togglePopup();
    q.calendar.viewDate = d(2026, 11, 1);
    q.calendarViewModel.selectItem(findRangeDay(q.calendarViewModel, d(2026, 11, 20)));
    applyPopup(q);
    expect(q.isEmpty(), "the value needs both fields").toBe(true);
    expect(q.startInputValue).toBe("11/20/2026");
    expect(q.endInputValue).toBe("mm/dd/yyyy");
    expect(q.popupModel.isVisible).toBe(false);
  });

  test("Double-clicking a range day applies a one-day range", () => {
    const q = createQuestion({ selectionMode: "range" });
    q.togglePopup();
    q.calendar.viewDate = d(2026, 11, 1);
    const day = findRangeDay(q.calendarViewModel, d(2026, 11, 10));
    q.calendarViewModel.selectItem(day);
    q.calendarViewModel.doubleClickItem(day);
    expect(q.value).toEqual(["2026-11-10", "2026-11-10"]);
    expect(q.popupModel.isVisible).toBe(false);
  });

  test("First click, close, open, second click", () => {
    const q = createQuestion({ selectionMode: "range" });
    q.togglePopup();
    q.calendar.viewDate = d(2026, 11, 1);
    q.calendarViewModel.selectItem(findRangeDay(q.calendarViewModel, d(2026, 11, 10)));
    q.togglePopup();
    expect(q.popupModel.isVisible).toBe(false);
    expect(q.isEmpty()).toBe(true);
    expect(q.startInputValue).toBe("mm/dd/yyyy");

    q.togglePopup();
    expect(q.calendar.rangeStart).toBeUndefined();
    q.calendar.viewDate = d(2026, 11, 1);
    q.calendarViewModel.selectItem(findRangeDay(q.calendarViewModel, d(2026, 11, 10)));
    q.calendarViewModel.selectItem(findRangeDay(q.calendarViewModel, d(2026, 11, 15)));
    expect(q.isEmpty()).toBe(true);
    expect(q.popupModel.isVisible).toBe(true);
    applyPopup(q);
    expect(q.value).toEqual(["2026-11-10", "2026-11-15"]);
  });

  test("Closing the popup keeps a range start typed before it opened", () => {
    const q = createQuestion({ selectionMode: "range" });
    q.startInputValue = "11/05/2026";
    q.togglePopup();
    q.togglePopup();
    expect(q.popupModel.isVisible).toBe(false);
    expect(q.isEmpty()).toBe(true);
    expect(q.startInputValue).toBe("11/05/2026");
    expect(q.endInputValue).toBe("mm/dd/yyyy");
    q.endInputValue = "11/12/2026";
    expect(q.value).toEqual(["2026-11-05", "2026-11-12"]);
  });

  test("Opening the popup with an edited start draft takes it as rangeStart", () => {
    const q = createQuestion({ selectionMode: "range" });
    q.startInputValue = "02/14/2027";
    q.calendar.setRangeStart(undefined);
    q.togglePopup();
    expect(q.calendar.rangeStart.getTime()).toBe(d(2027, 2, 14).getTime());
    expect(q.calendar.viewDate.getTime()).toBe(d(2027, 2, 1).getTime());
  });

  test("Each range field has its own calendar and clear buttons", () => {
    const q = createQuestion({ selectionMode: "range" });
    expect(q.getEditorButtons(0)).toBe(q.startEditorButtons);
    expect(q.getEditorButtons(1)).toBe(q.endEditorButtons);
    expect(q.startEditorButtons).not.toBe(q.endEditorButtons);
    [q.startEditorButtons, q.endEditorButtons].forEach(buttons => {
      expect(buttons.actions.map(action => action.id)).toEqual(["clear", "calendar"]);
    });

    q.endEditorButtons.getActionById("calendar").action();
    expect(q.popupModel.isVisible).toBe(true);
    expect(q.startEditorButtons.getActionById("calendar").popupActive).toBe(true);
    expect(q.endEditorButtons.getActionById("calendar").popupActive).toBe(true);
    q.popupModel.hide();
    expect(q.endEditorButtons.getActionById("calendar").popupActive).toBe(false);
  });

  test("A range clear button clears its own field", () => {
    const q = createQuestion({ selectionMode: "range" });
    const startClear = q.startEditorButtons.getActionById("clear");
    const endClear = q.endEditorButtons.getActionById("clear");
    expect(startClear.visible).toBe(false);
    expect(endClear.visible).toBe(false);

    q.startInputValue = "11/05/2026";
    expect(startClear.visible, "a draft can be cleared").toBe(true);
    expect(endClear.visible).toBe(false);
    startClear.action();
    expect(q.startInputValue).toBe("mm/dd/yyyy");
    expect(q.calendar.rangeStart).toBeUndefined();

    q.value = ["2026-11-05", "2026-11-12"];
    expect(startClear.visible).toBe(true);
    expect(endClear.visible).toBe(true);
    endClear.action();
    expect(q.isEmpty(), "the value needs both fields").toBe(true);
    expect(q.startInputValue).toBe("11/05/2026");
    expect(q.endInputValue).toBe("mm/dd/yyyy");
    expect(endClear.visible).toBe(false);
    expect(startClear.visible).toBe(true);
  });

  test("A range clear button updates its input element", () => {
    const q = createQuestion({ selectionMode: "range", defaultValue: ["2026-11-05", "2026-11-12"] });
    const root = document.createElement("div");
    root.appendChild(document.createElement("input"));
    root.appendChild(document.createElement("input"));
    q.afterRenderQuestionElement(root);
    const inputs = root.querySelectorAll("input");
    expect(inputs[1].value).toBe("11/12/2026");
    q.endEditorButtons.getActionById("clear").action();
    expect(inputs[0].value).toBe("11/05/2026");
    expect(inputs[1].value).toBe("mm/dd/yyyy");
    q.beforeDestroyQuestionElement(root);
  });

  test("Required: both fields are needed", () => {
    const q = createQuestion({ selectionMode: "range", isRequired: true });
    expect(q.validate()).toBe(false);
    expect(errorTypes(q)).toEqual(["required"]);
    q.startInputValue = "11/05/2026";
    expect(q.validate()).toBe(false);
    expect(errorTypes(q)).toEqual(["custom"]);
    expect(q.errors[0].text).toBe("The range is incomplete. Please select the start or end date.");
    q.endInputValue = "11/12/2026";
    expect(q.validate()).toBe(true);
  });
  test("An incomplete range reports an error even when the question is not required", () => {
    const q = createQuestion({ selectionMode: "range" });
    q.startInputValue = "11/05/2026";
    expect(q.validate()).toBe(false);
    expect(q.errors[0].text).toBe("The range is incomplete. Please select the start or end date.");
    q.startInputValue = "";
    q.endInputValue = "11/12/2026";
    expect(q.validate()).toBe(false);
    expect(q.errors[0].text).toBe("The range is incomplete. Please select the start or end date.");
    q.startInputValue = "11/05/2026";
    expect(q.validate()).toBe(true);
  });
  test("An incomplete time range error says time", () => {
    const q = createQuestion({ pickerType: "time", selectionMode: "range", timePattern: "HH:MM", min: "09:00", max: "12:00", timeStep: 60 });
    q.startInputValue = "10:00";
    expect(q.validate()).toBe(false);
    expect(q.errors[0].text).toBe("The range is incomplete. Please select the start or end time.");
  });

  test("An incomplete field replaces required with the incomplete pattern error", () => {
    const q = createQuestion({ selectionMode: "range", isRequired: true });
    q.startInputValue = "11/05/2026";
    q.endInputValue = "11/1m/yyyy";
    expect(q.validate()).toBe(false);
    expect(errorTypes(q)).toEqual(["patternincompleteerror"]);

    const q2 = createQuestion({ selectionMode: "range" });
    q2.startInputValue = "1m/dd/yyyy";
    expect(q2.validate()).toBe(false);
    expect(errorTypes(q2)).toEqual(["patternincompleteerror"]);
  });

  test("start > end reports the range error", () => {
    const q = createQuestion({ selectionMode: "range", isRequired: true });
    q.startInputValue = "11/20/2026";
    q.endInputValue = "11/12/2026";
    expect(q.validate()).toBe(false);
    expect(q.errors).toHaveLength(1);
    expect(q.errors[0].text).toBe("The start date cannot be later than the end date.");
    q.endInputValue = "11/25/2026";
    expect(q.validate()).toBe(true);
  });

  test("The range error text follows the locale", () => {
    const q = createQuestion({ selectionMode: "range", rangeErrorText: { default: "Wrong range", de: "Falscher Bereich" } });
    q.startInputValue = "11/20/2026";
    q.endInputValue = "11/12/2026";
    q.validate();
    expect(q.errors[0].text).toBe("Wrong range");
    q.survey.locale = "de";
    expect(q.startInputValue, "the drafts are reformatted").toBe("20.11.2026");
    expect(q.endInputValue).toBe("12.11.2026");
    expect(q.errors[0].text).toBe("Falscher Bereich");
    q.survey.locale = "";
  });

  test("min and max errors for each field", () => {
    const q = createQuestion({ selectionMode: "range", min: "2026-11-05", max: "2026-11-20" });
    q.startInputValue = "11/01/2026";
    q.endInputValue = "11/10/2026";
    expect(q.validate()).toBe(false);
    expect(q.errors.map(error => error.text)).toEqual(["The value should not be less than 11/05/2026"]);
    q.startInputValue = "11/06/2026";
    q.endInputValue = "11/25/2026";
    expect(q.validate()).toBe(false);
    expect(q.errors.map(error => error.text)).toEqual(["The value should not be greater than 11/20/2026"]);
    q.endInputValue = "11/20/2026";
    expect(q.validate()).toBe(true);
  });

  test("A value of a wrong type is reported in range mode", () => {
    const survey = new SurveyModel({ elements: [{ type: "datetimepicker", name: "q1", selectionMode: "range" }] });
    expect(survey.setData({ q1: ["2026-11-05", "2026-11-12"] })).toEqual([]);
    expect(survey.setData({ q1: "2026-11-05" }).map(issue => issue.type)).toEqual(["invalidValueType"]);
    expect(survey.setData({ q1: ["2026-11-05"] }).map(issue => issue.type)).toEqual(["invalidValueType"]);
    expect(survey.setData({ q1: ["2026-11-05", "bad"] }).map(issue => issue.type)).toEqual(["invalidValueType"]);
    expect(survey.setData({ q1: ["2026-11-12", "2026-11-05"] }).map(issue => issue.type)).toEqual(["invalidValueType"]);
  });

  test("Switching range converts the value", () => {
    const q = createQuestion();
    q.value = "2026-11-05";
    q.selectionMode = "range";
    expect(q.value).toEqual(["2026-11-05", "2026-11-05"]);
    expect(q.startInputValue).toBe("11/05/2026");
    expect(q.endInputValue).toBe("11/05/2026");
    expect(q.calendar.range).toBe(true);
    q.value = ["2026-11-05", "2026-11-12"];
    q.selectionMode = "single";
    expect(q.value).toBe("2026-11-05");
    expect(q.inputValue).toBe("11/05/2026");
    expect(q.calendar.range).toBe(false);
    expect(q.calendar.value.getTime()).toBe(d(2026, 11, 5).getTime());
    expect(q.getValueType()).toBe("string");
  });

  test("Switching range drops the drafts", () => {
    const q = createQuestion({ selectionMode: "range" });
    q.startInputValue = "11/05/2026";
    q.selectionMode = "single";
    expect(q.isEmpty()).toBe(true);
    expect(q.inputValue).toBe("mm/dd/yyyy");
    q.selectionMode = "range";
    expect(q.startInputValue).toBe("mm/dd/yyyy");
  });

  test("Range value from JSON and survey data", () => {
    const survey = new SurveyModel({ elements: [{ type: "datetimepicker", name: "q1", selectionMode: "range", defaultValue: ["2026-01-02", "2026-01-09"] }] });
    const q = <QuestionDateTimePickerModel>survey.getQuestionByName("q1");
    expect(q.startInputValue).toBe("01/02/2026");
    expect(q.endInputValue).toBe("01/09/2026");
    survey.data = { q1: ["2026-02-02", "2026-02-09"] };
    expect(q.startInputValue).toBe("02/02/2026");
    expect(q.endInputValue).toBe("02/09/2026");
  });

  test("Render helpers", () => {
    const q = createQuestion();
    expect(q.getRootClass()).toBe("sd-datetimepicker");
    expect(q.getFieldClass()).toBe("sd-formbox sd-datetimepicker__field");
    expect(q.getEditorButtons(0)).toBe(q.editorButtons);
    expect(q.getControlClass()).toBe("sd-formbox__input sd-datetimepicker__input");
    expect(q.startInputId).toBe(q.inputId);
    expect(q.endInputId).toBe(q.inputId + "_end");
    expect(q.rangeSeparatorText).toBe("\u2013");
    expect(q.popupModel.cssClass).toBe("sv-datetimepicker-popup");
    expect(q.editorButtons.containerCss).toBe("sd-formbox__group");
    expect(q.editorButtons.getActionById("calendar").iconName).toBe("icon-calendar-24x24");
    expect(q.editorButtons.getActionById("clear").iconName).toBe("icon-cancel-24x24");
    expect(q.renderedInputValue, "an empty mask is not rendered").toBe("");
    expect(q.renderedPlaceholder, "the mask pattern is the default placeholder").toBe("mm/dd/yyyy");
    q.placeholder = "Pick a date";
    expect(q.renderedPlaceholder).toBe("Pick a date");
    q.inputValue = "11/0d/yyyy";
    expect(q.renderedInputValue).toBe("11/0d/yyyy");
    q.selectionMode = "range";
    expect(q.getRootClass()).toBe("sd-datetimepicker sd-datetimepicker--range");
    expect(q.getFieldClass()).toBe("sd-formbox sd-datetimepicker__field");
    expect(q.renderedStartInputValue).toBe("");
    expect(q.renderedEndInputValue).toBe("");
    expect(q.renderedStartPlaceholder).toBe("mm/dd/yyyy");
    q.startInputValue = "11/05/2026";
    q.rangeEndPlaceholder = "To";
    expect(q.renderedStartInputValue).toBe("11/05/2026");
    expect(q.renderedEndPlaceholder).toBe("To");
    q.readOnly = true;
    expect(q.getRootClass()).toBe("sd-datetimepicker sd-datetimepicker--range");
    expect(q.getFieldClass()).toBe("sd-formbox sd-datetimepicker__field sd-formbox--readonly");
    expect(q.startEditorButtons.getActionById("calendar").enabled).toBe(false);
    expect(q.endEditorButtons.getActionById("calendar").enabled).toBe(false);
  });

  test("Single mode is not affected", () => {
    const q = createQuestion();
    q.inputValue = "11/05/2026";
    expect(q.value).toBe("2026-11-05");
    q.togglePopup();
    q.calendarViewModel.selectItem(findDay(q.calendarViewModel, d(2026, 11, 7)));
    expect(q.value).toBe("2026-11-05");
    expect(q.popupModel.isVisible).toBe(true);
    applyPopup(q);
    expect(q.value).toBe("2026-11-07");
  });

  test("An open popup follows isMobile", () => {
    const q = createQuestion({ title: "Date", description: "Pick a day" });
    q.popupModel.show();
    expect(q.popupModel.displayMode).toBe("popup");
    expect(q.popupModel.cssClass).not.toContain("sv-popup--sheet");

    q.isMobile = true;
    expect(q.popupModel.displayMode).toBe("overlay");
    expect(q.popupModel.cssClass).toContain("sv-popup--sheet");
    expect(q.popupModel.showCloseButton).toBe(true);
    expect(q.popupModel.title).toBe("Date");
    expect(q.popupModel.description).toBe("Pick a day");

    q.isMobile = false;
    expect(q.popupModel.displayMode).toBe("popup");
    expect(q.popupModel.cssClass).not.toContain("sv-popup--sheet");
    expect(q.popupModel.showCloseButton).toBe(false);
    expect(q.popupModel.title).toBe("");
  });

  test("Mobile Apply with only a range start keeps start and leaves end empty", () => {
    const q = createQuestion({ selectionMode: "range" });
    q.value = ["2026-11-05", "2026-11-12"];
    const actions = mobileFooterActions(q);
    q.isMobile = true;
    q.popupModel.show();
    q.calendar.value = undefined;
    q.calendar.setRangeStart(d(2026, 11, 20));
    expect(q.calendar.rangeStart.getTime()).toBe(d(2026, 11, 20).getTime());
    expect(q.calendar.value).toBeUndefined();
    expect(q.value).toEqual(["2026-11-05", "2026-11-12"]);
    actions.filter(action => action.id === "sv-datetimepicker-apply")[0].action();
    expect(q.isEmpty(), "the value needs both fields").toBe(true);
    expect(q.startInputValue).toBe("11/20/2026");
    expect(q.endInputValue).toBe("mm/dd/yyyy");
    expect(q.popupModel.isVisible).toBe(false);
  });

  test("The footer has Today and Apply on a phone and on a desktop", () => {
    const q = createQuestion();
    const actions = mobileFooterActions(q);
    const looks = () => actions.map(action => action.appearance?.mode + " " + action.appearance?.size);
    q.isMobile = true;
    q.popupModel.show();
    expect(actions.map(action => action.id)).toEqual(["sv-datetimepicker-today", "sv-datetimepicker-apply"]);
    expect(actions.map(action => action.css)).toEqual(["sv-datetimepicker-footer-shortcut", "sv-datetimepicker-footer-apply"]);
    expect(looks(), "the phone sheet").toEqual(["secondary medium", "primary medium"]);
    q.isMobile = false;
    expect(q.popupModel.showFooter).toBe(true);
    expect(actions.map(action => action.id)).toEqual(["sv-datetimepicker-today", "sv-datetimepicker-apply"]);
    expect(looks(), "a desktop").toEqual(["secondary small", "primary small"]);

    const range = createQuestion({ selectionMode: "range" });
    const rangeActions = mobileFooterActions(range);
    range.isMobile = true;
    range.popupModel.show();
    expect(rangeActions.map(action => action.id)).toEqual(["sv-datetimepicker-today", "sv-datetimepicker-apply"]);
    range.isMobile = false;
    expect(range.popupModel.showFooter).toBe(true);
    expect(rangeActions.map(action => action.id)).toEqual(["sv-datetimepicker-today", "sv-datetimepicker-apply"]);
  });

  test("An open time popup closes when another popup opens", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "datetimepicker", name: "time", pickerType: "time", timePattern: "HH:MM" },
        { type: "dropdown", name: "drop", choices: ["a"] }
      ]
    });
    const time = <QuestionDateTimePickerModel>survey.getQuestionByName("time");
    const drop = <any>survey.getQuestionByName("drop");
    time.popupModel.show();
    expect(time.popupModel.isVisible).toBe(true);
    drop.popupModel.show();
    expect(drop.popupModel.isVisible).toBe(true);
    expect(time.popupModel.isVisible).toBe(false);
    time.popupModel.show();
    expect(time.popupModel.isVisible).toBe(true);
    expect(drop.popupModel.isVisible).toBe(false);
  });

  test("A time list closes on the chosen slot on a phone and on a desktop, the time columns close with Apply", () => {
    const list = createQuestion({ pickerType: "time", timePattern: "HH:MM", min: "09:00", max: "10:00", timeStep: 30 });
    const actions = mobileFooterActions(list);
    list.isMobile = true;
    list.popupModel.show();
    expect(list.popupModel.showFooter).toBe(false);
    expect(actions).toEqual([]);
    list.selectTime("09:30");
    expect(list.value).toBe("09:30");
    expect(list.popupModel.isVisible).toBe(false);

    const desktop = createQuestion({ pickerType: "time", timePattern: "HH:MM", min: "09:00", max: "10:00", timeStep: 30 });
    desktop.popupModel.show();
    expect(desktop.popupModel.showFooter).toBe(false);
    desktop.selectTime("09:30");
    expect(desktop.value).toBe("09:30");
    expect(desktop.popupModel.isVisible).toBe(false);

    const columns = createQuestion({ pickerType: "time", timeView: "columns", timePattern: "HH:MM", min: "09:00", max: "10:00", timeStep: 30 });
    const columnActions = mobileFooterActions(columns);
    columns.isMobile = true;
    columns.popupModel.show();
    expect(columns.popupModel.showFooter).toBe(true);
    expect(columnActions.map(action => action.id)).toEqual(["sv-datetimepicker-now", "sv-datetimepicker-apply"]);
    columns.selectTime("09:30");
    expect(columns.value).toBeFalsy();
    columnActions.filter(action => action.id === "sv-datetimepicker-apply")[0].action();
    expect(columns.value).toBe("09:30");
    expect(columns.popupModel.isVisible).toBe(false);
  });
});

describe("QuestionDateTimePickerModel date and time", () => {
  test("A single value shows the calendar and the time list together", () => {
    const property = Serializer.findProperty("datetimepicker", "timeView");
    const q = createQuestion({ pickerType: "dateTime", timePattern: "HH:MM", timeStep: 30 });
    const actions = mobileFooterActions(q);
    expect(property.isVisible("", q)).toBe(true);
    expect(Serializer.findProperty("datetimepicker", "timePattern").isVisible("", q)).toBe(true);
    expect(Serializer.findProperty("datetimepicker", "timeStep").isVisible("", q)).toBe(true);
    expect(Serializer.findProperty("datetimepicker", "datePattern").isVisible("", q)).toBe(true);
    expect(Serializer.findProperty("datetimepicker", "selectionMode").isVisible("", q)).toBe(true);
    expect(q.timeView).toBe("list");
    expect((<any>q.maskSettings).patternPreset).toBe("localeDateTime");
    expect((<any>q.maskSettings).activePattern).toBe("mm/dd/yyyy HH:MM");
    q.togglePopup();
    expect(q.popupModel.contentComponentName).toBe("sv-datetime");
    expect(q.popupModel.setWidthByTarget).toBe(false);
    expect(q.popupModel.showFooter).toBe(true);
    expect(q.timeListModel).toBeTruthy();
    expect(q.timeSectionsModel).toBeUndefined();
    expect(q.timeListModel.actions.filter(item => item.id === "10:00")[0].title).toBe("10:00");
    expect(q.timeItems.filter(item => item.value === "10:00")[0].text).toBe("10:00");
    q.calendar.viewDate = d(2026, 11, 1);
    q.calendarViewModel.selectItem(findDay(q.calendarViewModel, d(2026, 11, 21)));
    expect(q.isEmpty()).toBe(true);
    q.selectTime("10:00");
    expect(q.isEmpty()).toBe(true);
    expect(q.inputValue).toBe("mm/dd/yyyy HH:MM");
    expect(q.popupModel.isVisible).toBe(true);
    q.calendarViewModel.selectItem(findDay(q.calendarViewModel, d(2026, 11, 22)));
    expect(q.isEmpty()).toBe(true);
    expect(q.popupModel.isVisible).toBe(true);
    actions.filter(action => action.id === "sv-datetimepicker-apply")[0].action();
    expect(q.value).toBe("2026-11-22T10:00");
    expect(q.inputValue).toBe("11/22/2026 10:00");
    expect(q.popupModel.isVisible).toBe(false);
    expect(q.survey.setData({ q1: "2026-11-21" }).map(issue => issue.type)).toEqual(["invalidValueType"]);
    expect(q.survey.setData({ q1: "2026-11-21T10:30" })).toEqual([]);
    expect(q.value).toBe("2026-11-21T10:30");
  });

  test("Separate time columns keep the chosen day", () => {
    const q = createQuestion({ pickerType: "dateTime", timeView: "columns", timePattern: "HH:MM", timeStep: 30 });
    q.togglePopup();
    expect(q.popupModel.contentComponentName).toBe("sv-datetime");
    expect(q.timeSectionsModel).toBeTruthy();
    expect(q.timeListModel).toBeUndefined();
    q.calendar.viewDate = d(2026, 11, 1);
    q.calendarViewModel.selectItem(findDay(q.calendarViewModel, d(2026, 11, 21)));
    q.timeSectionsModel.select("hours", "10");
    expect(selectedSectionText(q, "minutes")).toBe("00");
    expect(q.isEmpty()).toBe(true);
    q.timeSectionsModel.select("minutes", "0");
    expect(q.isEmpty()).toBe(true);
    expect(q.popupModel.isVisible).toBe(true);
    applyPopup(q);
    expect(q.value).toBe("2026-11-21T10:00");
    expect(q.popupModel.isVisible).toBe(false);
    expect(sectionTexts(q, "hours")).toContain("10");
  });

  test("A date and time range edits each field in its own popup", () => {
    const q = createQuestion({ pickerType: "dateTime", selectionMode: "range", timePattern: "HH:MM", timeStep: 60 });
    const startField = document.createElement("div");
    const start = document.createElement("input");
    startField.appendChild(start);
    const endField = document.createElement("div");
    const end = document.createElement("input");
    endField.appendChild(end);
    q["inputElements"] = [start, end];
    expect(q.calendar.range).toBe(false);
    expect(q.popupModel.contentComponentName).toBe("sv-datetime");
    expect(Serializer.findProperty("datetimepicker", "timeView").isVisible("", q)).toBe(true);
    expect(Serializer.findProperty("datetimepicker", "timeStep").isVisible("", q)).toBe(true);

    q.togglePopup("start");
    expect(q.popupModel.isVisible).toBe(true);
    expect(q.popupModel.isFocusedContent).toBe(false);
    expect(q.popupModel.setWidthByTarget).toBe(false);
    expect(q.popupModel.getTargetCallback(undefined)).toBe(startField);
    q.calendar.viewDate = d(2026, 11, 1);
    q.calendarViewModel.selectItem(findDay(q.calendarViewModel, d(2026, 11, 5)));
    q.selectTime("10:00", "start");
    expect(q.value).toBeUndefined();
    applyPopup(q);
    expect(q.popupModel.isVisible).toBe(false);
    expect(q.value).toBeUndefined();
    expect(q.startInputValue).toBe("11/05/2026 10:00");

    q.togglePopup("end");
    expect(q.popupModel.isVisible).toBe(true);
    expect(q.popupModel.getTargetCallback(undefined)).toBe(endField);
    const endSlots = () => q.timeListModel.visibleItems.map(item => item.id);
    expect(endSlots()).toContain("09:00");
    expect(endSlots()).toContain("10:00");
    q.calendar.viewDate = d(2026, 11, 1);
    q.calendarViewModel.selectItem(findDay(q.calendarViewModel, d(2026, 11, 5)));
    expect(endSlots()).not.toContain("10:00");
    expect(endSlots()).toContain("11:00");
    q.calendarViewModel.selectItem(findDay(q.calendarViewModel, d(2026, 11, 6)));
    expect(endSlots()).toContain("09:00");
    expect(endSlots()).toContain("10:00");
    q.selectTime("09:00", "end");
    applyPopup(q);
    expect(q.value).toEqual(["2026-11-05T10:00", "2026-11-06T09:00"]);
    expect(q.endInputValue).toBe("11/06/2026 09:00");

    q.togglePopup("start");
    q.togglePopup("end");
    expect(q.popupModel.isVisible).toBe(true);
    expect(q.popupModel.getTargetCallback(undefined)).toBe(endField);
    q.popupModel.hide();
    expect(q.value).toEqual(["2026-11-05T10:00", "2026-11-06T09:00"]);
  });

  test("A date and time range disables days outside the other field", () => {
    const q = createQuestion({ pickerType: "dateTime", selectionMode: "range", timePattern: "HH:MM", timeStep: 60, min: "2026-11-01", max: "2026-11-20" });
    q.togglePopup("end");
    q.calendar.viewDate = d(2026, 11, 1);
    expect(q.calendar.min.getTime()).toBe(d(2026, 11, 1).getTime());
    expect(findDay(q.calendarViewModel, d(2026, 11, 1)).isDisabled).toBe(false);
    q.popupModel.hide();

    q.value = ["2026-11-05T10:00", "2026-11-06T09:00"];
    q.togglePopup("end");
    q.calendar.viewDate = d(2026, 11, 1);
    expect(q.calendar.min.getTime()).toBe(d(2026, 11, 5).getTime());
    expect(q.calendar.max.getTime()).toBe(d(2026, 11, 20).getTime());
    expect(findDay(q.calendarViewModel, d(2026, 11, 4)).isDisabled).toBe(true);
    expect(findDay(q.calendarViewModel, d(2026, 11, 5)).isDisabled).toBe(false);
    q.min = "2026-11-08";
    expect(q.calendar.min.getTime()).toBe(d(2026, 11, 8).getTime());
    expect(findDay(q.calendarViewModel, d(2026, 11, 7)).isDisabled).toBe(true);
    expect(findDay(q.calendarViewModel, d(2026, 11, 8)).isDisabled).toBe(false);
    q.popupModel.hide();

    q.min = "2026-11-01";
    q.togglePopup("start");
    q.calendar.viewDate = d(2026, 11, 1);
    expect(q.calendar.min.getTime()).toBe(d(2026, 11, 1).getTime());
    expect(q.calendar.max.getTime()).toBe(d(2026, 11, 6).getTime());
    expect(findDay(q.calendarViewModel, d(2026, 11, 6)).isDisabled).toBe(false);
    expect(findDay(q.calendarViewModel, d(2026, 11, 7)).isDisabled).toBe(true);
    q.max = "2026-11-04";
    expect(q.calendar.max.getTime()).toBe(d(2026, 11, 4).getTime());
    expect(findDay(q.calendarViewModel, d(2026, 11, 4)).isDisabled).toBe(false);
    expect(findDay(q.calendarViewModel, d(2026, 11, 5)).isDisabled).toBe(true);
  });

  test("Mobile date and time is stored when Apply is pressed", () => {
    const q = createQuestion({ pickerType: "dateTime", timePattern: "HH:MM" });
    const actions = mobileFooterActions(q);
    q.isMobile = true;
    q.togglePopup();
    q.calendar.viewDate = d(2026, 11, 1);
    q.calendarViewModel.selectItem(findDay(q.calendarViewModel, d(2026, 11, 21)));
    q.selectTime("10:30");
    expect(q.isEmpty()).toBe(true);
    expect(q.popupModel.isVisible).toBe(true);
    actions.filter(action => action.id === "sv-datetimepicker-apply")[0].action();
    expect(q.value).toBe("2026-11-21T10:30");
    expect(q.popupModel.isVisible).toBe(false);
  });

  test("A typed date and time that is not a slot stays in the field and reports the step", () => {
    const q = createQuestion({ pickerType: "dateTime", timePattern: "HH:MM", timeStep: 30 });
    q.inputValue = "11/21/2026 10:10";
    expect(q.value).toBe("2026-11-21T10:10");
    expect(q.inputValue).toBe("11/21/2026 10:10");
    expect(q.validate()).toBe(false);
    expect(q.errors.map(error => error.text)).toEqual(["Please enter a value that matches the step size of 30."]);
    q.inputValue = "11/21/2026 10:30";
    expect(q.value).toBe("2026-11-21T10:30");
    expect(q.validate()).toBe(true);
  });

  test("Selecting a day fills midnight when no time is chosen", () => {
    const q = createQuestion({ pickerType: "dateTime", timePattern: "hh:MM TT", timeStep: 15 });
    q.togglePopup();
    q.calendar.viewDate = d(2026, 11, 1);
    q.calendarViewModel.selectItem(findDay(q.calendarViewModel, d(2026, 11, 21)));
    expect(q.isEmpty()).toBe(true);
    expect(q.timeListModel.selectedItem.id).toBe("00:00");
    expect(q.timeListModel.selectedItem.title).toBe("12:00 AM");
    applyPopup(q);
    expect(q.value).toBe("2026-11-21T00:00");
    expect(q.inputValue).toBe("11/21/2026 12:00 AM");
  });

  test("Double-clicking a date and time day applies the filled time", () => {
    const q = createQuestion({ pickerType: "dateTime", timePattern: "HH:MM", timeStep: 15 });
    q.togglePopup();
    q.calendar.viewDate = d(2026, 11, 1);
    const day = findDay(q.calendarViewModel, d(2026, 11, 21));
    q.calendarViewModel.selectItem(day);
    q.calendarViewModel.doubleClickItem(day);
    expect(q.value).toBe("2026-11-21T00:00");
    expect(q.popupModel.isVisible).toBe(false);
  });

  test("Selecting a day fills the earliest available time", () => {
    const q = createQuestion({ pickerType: "dateTime", timePattern: "HH:MM", min: "2026-11-01T09:00", max: "2026-11-30T18:00", timeStep: 30 });
    q.togglePopup();
    q.calendar.viewDate = d(2026, 11, 1);
    q.calendarViewModel.selectItem(findDay(q.calendarViewModel, d(2026, 11, 21)));
    expect(q.timeListModel.selectedItem.id).toBe("09:00");
    applyPopup(q);
    expect(q.value).toBe("2026-11-21T09:00");
  });

  test("Selecting another day keeps the time that is already chosen", () => {
    const q = createQuestion({ pickerType: "dateTime", timePattern: "HH:MM", timeStep: 30 });
    q.value = "2026-11-21T10:30";
    q.togglePopup();
    q.calendar.viewDate = d(2026, 11, 1);
    q.calendarViewModel.selectItem(findDay(q.calendarViewModel, d(2026, 11, 22)));
    expect(q.timeListModel.selectedItem.id).toBe("10:30");
    applyPopup(q);
    expect(q.value).toBe("2026-11-22T10:30");
  });

  test("A time chosen before the day is kept when the day is selected", () => {
    const q = createQuestion({ pickerType: "dateTime", timePattern: "HH:MM", timeStep: 30 });
    q.togglePopup();
    q.selectTime("10:00");
    q.calendar.viewDate = d(2026, 11, 1);
    q.calendarViewModel.selectItem(findDay(q.calendarViewModel, d(2026, 11, 21)));
    expect(q.timeListModel.selectedItem.id).toBe("10:00");
    applyPopup(q);
    expect(q.value).toBe("2026-11-21T10:00");
  });

  test("Apply in the phone sheet asks for the missing time or day", () => {
    vi.useFakeTimers();
    const day = d(2026, 11, 21);
    [{}, { timeView: "columns" }].forEach(props => {
      const q = createQuestion({ pickerType: "dateTime", timePattern: "HH:MM", timeStep: 30, ...props });
      q.isMobile = true;
      const actions = mobileFooterActions(q);
      const apply = () => actions.filter(action => action.id === "sv-datetimepicker-apply")[0].action();
      q.togglePopup();
      q.calendar.selectDate(day);
      apply();
      expect(q.popupModel.isVisible, "a day only: the sheet stays").toBe(true);
      expect(q.isEmpty()).toBe(true);
      expect(q.dateTimeTab).toBe("time");
      expect(q.dateTimeTabsRootCss).toBe("sv-datetime sv-datetime--tabs sv-datetime--time-requested");
      vi.advanceTimersByTime(1000);
      expect(q.dateTimeTabsRootCss).toBe("sv-datetime sv-datetime--tabs");
      q.selectTime("10:30");
      apply();
      expect(q.value).toBe("2026-11-21T10:30");
      expect(q.popupModel.isVisible).toBe(false);

      q.clearInput();
      q.togglePopup();
      q.selectDateTimeTab("time");
      q.selectTime("09:00");
      apply();
      expect(q.popupModel.isVisible, "a time only: the sheet stays").toBe(true);
      expect(q.dateTimeTab).toBe("date");
      expect(q.dateTimeTabsRootCss).toContain("sv-datetime--date-requested");
      q.calendar.selectDate(day);
      apply();
      expect(q.value, "the time is kept").toBe("2026-11-21T09:00");
      expect(q.requestedPart).toBe("");

      q.clearInput();
      q.togglePopup();
      apply();
      expect(q.popupModel.isVisible, "nothing is chosen: Apply closes the sheet").toBe(false);
    });
    vi.useRealTimers();
  });

  test("Apply in a phone date and time range sheet asks for the missing time or day", () => {
    vi.useFakeTimers();
    const day = d(2026, 11, 21);
    const q = createQuestion({ pickerType: "dateTime", selectionMode: "range", timePattern: "HH:MM", timeStep: 30 });
    q.isMobile = true;
    const actions = mobileFooterActions(q);
    const apply = () => actions.filter(action => action.id === "sv-datetimepicker-apply")[0].action();
    q.togglePopup("start");
    q.calendar.selectDate(day);
    apply();
    expect(q.popupModel.isVisible, "a day only: the sheet stays").toBe(true);
    expect(q.isEmpty()).toBe(true);
    expect(q.dateTimeTab).toBe("time");
    expect(q.dateTimeTabsRootCss).toContain("sv-datetime--time-requested");
    q.selectTime("10:30");
    apply();
    expect(q.startInputValue).toBe("11/21/2026 10:30");
    expect(q.popupModel.isVisible).toBe(false);

    q.togglePopup("end");
    q.selectDateTimeTab("time");
    q.selectTime("12:00");
    apply();
    expect(q.popupModel.isVisible, "a time only: the sheet stays").toBe(true);
    expect(q.dateTimeTab).toBe("date");
    expect(q.dateTimeTabsRootCss).toContain("sv-datetime--date-requested");
    q.calendar.selectDate(d(2026, 11, 22));
    apply();
    expect(q.endInputValue).toBe("11/22/2026 12:00");
    expect(q.value).toEqual(["2026-11-21T10:30", "2026-11-22T12:00"]);
    vi.useRealTimers();
  });

  test("dispose clears the requested-part timer so it does not write into a destroyed question", () => {
    vi.useFakeTimers();
    const q = createQuestion({ pickerType: "dateTime", timePattern: "HH:MM", timeStep: 30 });
    q.isMobile = true;
    const actions = mobileFooterActions(q);
    q.togglePopup();
    q.calendar.selectDate(d(2026, 11, 21));
    actions.filter(action => action.id === "sv-datetimepicker-apply")[0].action();
    expect(q.requestedPart).toBe("time");
    q.dispose();
    vi.advanceTimersByTime(1000);
    expect(q.requestedPart, "the timer must not clear the part after dispose").toBe("time");
    vi.useRealTimers();
  });

  test("Separate time columns show midnight after a day is selected", () => {
    const q = createQuestion({ pickerType: "dateTime", timeView: "columns", timePattern: "hh:MM TT", timeStep: 30 });
    q.togglePopup();
    q.calendar.viewDate = d(2026, 11, 1);
    q.calendarViewModel.selectItem(findDay(q.calendarViewModel, d(2026, 11, 21)));
    expect(selectedSectionText(q, "hours")).toBe("12");
    expect(selectedSectionText(q, "minutes")).toBe("00");
    expect(selectedSectionText(q, "meridiem")).toBe("AM");
    applyPopup(q);
    expect(q.value).toBe("2026-11-21T00:00");
  });

  test("A date and time range fills the earliest time of the active field", () => {
    const q = createQuestion({ pickerType: "dateTime", selectionMode: "range", timePattern: "HH:MM", timeStep: 60 });
    q.togglePopup("start");
    q.calendar.viewDate = d(2026, 11, 1);
    q.calendarViewModel.selectItem(findDay(q.calendarViewModel, d(2026, 11, 5)));
    expect(q.timeListModel.selectedItem.id).toBe("00:00");
    applyPopup(q);
    expect(q.startInputValue).toBe("11/05/2026 00:00");

    q.togglePopup("end");
    q.calendar.viewDate = d(2026, 11, 1);
    q.calendarViewModel.selectItem(findDay(q.calendarViewModel, d(2026, 11, 5)));
    expect(q.timeListModel.visibleItems.map(item => item.id)).not.toContain("00:00");
    expect(q.timeListModel.selectedItem.id).toBe("01:00");
    applyPopup(q);
    expect(q.value).toEqual(["2026-11-05T00:00", "2026-11-05T01:00"]);
  });
});

describe("QuestionDateTimePickerModel view mode", () => {
  test("View mode shows a date in the date pattern", () => {
    const q = createQuestion({
      defaultValue: "2026-12-17",
      readOnly: true,
      readOnlyMode: "view",
      datePattern: "dd-mm-yyyy"
    });
    expect(q.isViewMode).toBe(true);
    expect(q.inputValue).toBe("17-12-2026");
    expect(q.displayValue).toBe("17-12-2026");
    expect(q.viewDisplayText).toBe("17-12-2026");
  });

  test("View mode shows a time in the time pattern", () => {
    const q = createQuestion({
      pickerType: "time",
      timePattern: "hh:MM TT",
      defaultValue: "09:30",
      readOnly: true,
      readOnlyMode: "view"
    });
    expect(q.inputValue).toBe("09:30 AM");
    expect(q.displayValue).toBe("09:30 AM");
    expect(q.viewDisplayText).toBe("09:30 AM");
  });

  test("View mode shows a date and time in the combined pattern", () => {
    const q = createQuestion({
      pickerType: "dateTime",
      datePattern: "dd-mm-yyyy",
      timePattern: "HH:MM",
      defaultValue: "2026-12-17T09:30",
      readOnly: true,
      readOnlyMode: "view"
    });
    expect(q.inputValue).toBe("17-12-2026 09:30");
    expect(q.displayValue).toBe("17-12-2026 09:30");
    expect(q.viewDisplayText).toBe("17-12-2026 09:30");
  });

  test("View mode shows a range in the date pattern", () => {
    const q = createQuestion({
      selectionMode: "range",
      datePattern: "dd-mm-yyyy",
      defaultValue: ["2026-12-17", "2026-12-20"],
      readOnly: true,
      readOnlyMode: "view"
    });
    expect(q.startInputValue).toBe("17-12-2026");
    expect(q.endInputValue).toBe("20-12-2026");
    expect(q.displayValue).toBe("17-12-2026 \u2013 20-12-2026");
    expect(q.viewDisplayText).toBe("17-12-2026 \u2013 20-12-2026");
  });
});
