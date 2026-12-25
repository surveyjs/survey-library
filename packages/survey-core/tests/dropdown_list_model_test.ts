import { DropdownListModel } from "../src/dropdownListModel";
import { ItemValue } from "../src/itemvalue";
import { ListModel } from "../src/list";
import { PopupModel } from "../src/popup";
import { QuestionDropdownModel } from "../src/question_dropdown";
import { QuestionPanelDynamicModel } from "../src/question_paneldynamic";
import { SurveyModel } from "../src/survey";
import { _setIsTouch } from "../src/utils/devices";
import { PopupDropdownViewModel } from "../src/popup-dropdown-view-model";
import { QuestionTagboxModel } from "../src/question_tagbox";
import "../src/question_rating";
import { QuestionButtonGroupModel } from "../src/question_buttongroup";
import { Question } from "../src/question";
import { Action } from "../src/actions/action";
import { settings } from "../src/settings";

import { describe, test, expect, vi } from "vitest";
describe("DropdownListModel", () => {
  const jsonDropdown = {
    elements: [{
      type: "dropdown",
      name: "question1",
      showOtherItem: "true",
      choices: [
        "item1",
        "item2",
        "item3",
        "item4",
        "item5",
        "item6",
        "item7",
        "item8",
        "item9",
        "item10",
        "item11",
        "item12",
        "item13",
        "item14",
        "item15",
        "item16",
        "item17",
        "item18",
        "item19",
        "item20",
        "item21",
        "item22",
        "item23",
        "item24",
        "item25",
        "item26",
        "item27"
      ]
    }]
  };
  function getVisibleActionByIndex(list: ListModel, index: number) {
    const array = list.renderedActions.filter(item => list.isItemVisible(item));
    return array[index];
  }

  test("DropdownListModel with ListModel", () => {
    const survey = new SurveyModel(jsonDropdown);
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    expect(dropdownListModel.popupModel.contentComponentData.model instanceof ListModel).toBeTruthy();

    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;
    expect(list.actions.length).toBe(28);

    list.onItemClick(list.actions[0]);
    expect(question.value).toBe("item1");
    expect(list.isItemSelected(list.actions[0])).toBeTruthy();

    list.onItemClick(list.actions[3]);
    expect(question.value).toBe("item4");
    expect(list.isItemSelected(list.actions[3])).toBeTruthy();
    expect(list.isItemSelected(list.actions[0])).toBe(false);

    dropdownListModel.onClear(new Event("click"));
    expect(question.value).toBeUndefined();
    expect(list.actions.filter(item => list.isItemSelected(item)).length).toBe(0);
  });

  test("clear value resets list selection after keyboard navigation", () => {
    const survey = new SurveyModel(jsonDropdown);
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;

    question.value = "item1";
    dropdownListModel.onClick(null);
    dropdownListModel.changeSelectionWithKeyboard(false);
    dropdownListModel.changeSelectionWithKeyboard(false);
    expect((list.actions.filter(a => (a as any).selected)[0] as any).value).toBe("item3");

    dropdownListModel.onClear(new Event("click"));
    expect(question.value).toBeUndefined();

    dropdownListModel.onClick(null);
    expect(list.actions.filter(a => (a as any).selected).length).toBe(0);
    expect(list.focusedItem).toBeFalsy();
  });

  test("DropdownListModel focusFirstInputSelector", () => {
    const survey = new SurveyModel(jsonDropdown);
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    const popupModel = dropdownListModel.popupModel;
    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;
    list.showFilter = true;

    popupModel.isVisible = true;
    expect(list.actions.length).toBe(28);
    expect(question.value, "question.value").toBeUndefined();
    expect(list.showFilter, "list.showFilter").toBe(true);
    expect(popupModel.isVisible, "popupModel.isVisible").toBe(true);
    expect(popupModel.focusFirstInputSelector, "showFilter=true && value = undefined").toBe("");

    list.onItemClick(list.actions[0]);
    popupModel.isVisible = true;
    expect(question.value, "question.value").toBe("item1");
    expect(list.showFilter, "list.showFilter").toBe(true);
    expect(popupModel.isVisible, "popupModel.isVisible").toBe(true);
    expect(popupModel.focusFirstInputSelector, "showFilter=true && value = 'item1'").toBe("");

    popupModel.isVisible = false;
    dropdownListModel.onClear(new Event("click"));
    popupModel.isVisible = true;
    expect(list.actions.length).toBe(28);
    expect(question.value, "question.value").toBeUndefined();
    expect(list.showFilter, "list.showFilter").toBe(true);
    expect(popupModel.isVisible, "popupModel.isVisible").toBe(true);
    expect(popupModel.focusFirstInputSelector, "showFilter=true && value = undefined").toBe("");

    popupModel.isVisible = false;
    list.setItems(list.actions.slice(0, 9));
    list.showFilter = false;
    popupModel.isVisible = true;
    expect(list.actions.length).toBe(9);
    expect(question.value, "question.value").toBeUndefined();
    expect(list.showFilter, "list.showFilter").toBe(false);
    expect(popupModel.isVisible, "popupModel.isVisible").toBe(true);
    expect(popupModel.focusFirstInputSelector, "showFilter=false && value = undefined").toBe("");

    list.onItemClick(list.actions[0]);
    popupModel.isVisible = true;
    expect(question.value, "question.value").toBe("item1");
    expect(list.showFilter, "list.showFilter").toBe(false);
    expect(popupModel.isVisible, "popupModel.isVisible").toBe(true);
    expect(popupModel.focusFirstInputSelector, "showFilter=false && value = 'item1'").toBe(".sd-selectlist__item--selected");
  });
  test("DropdownListModel focusFirstInputSelector mobile", () => {
    _setIsTouch(true);
    const survey = new SurveyModel(jsonDropdown);
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    const popupModel = dropdownListModel.popupModel;
    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;

    popupModel.isVisible = true;
    expect(popupModel.focusFirstInputSelector, "value = undefined && isTouch = true").toBe(".sd-selectlist__item");

    list.onItemClick(list.actions[0]);
    popupModel.isVisible = false;

    popupModel.isVisible = true;
    expect(popupModel.focusFirstInputSelector, "isTouch=true && value = 'item1'").toBe(".sd-selectlist__item--selected");
    _setIsTouch(false);
  });
  test("DropdownListModel with ListModel & searchEnabled false", () => {
    const survey = new SurveyModel({
      elements: [{
        type: "dropdown",
        name: "question1",
        searchEnabled: "false",
        showOtherItem: "true",
        choices: [
          "item1",
          "item2",
          "item3",
          "item4",
          "item5",
          "item6",
          "item7",
          "item8",
          "item9",
          "item10",
          "item11",
          "item12",
          "item13",
          "item14",
          "item15",
          "item16",
          "item17",
          "item18",
          "item19",
          "item20",
          "item21",
          "item22",
          "item23",
          "item24",
          "item25",
          "item26",
          "item27"
        ]
      }]
    });
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    expect(dropdownListModel.popupModel.contentComponentData.model instanceof ListModel).toBeTruthy();

    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;
    expect(list.actions.length).toBe(28);
    expect(list.showFilter, "list.showFilter false").toBe(false);
    expect(dropdownListModel.searchEnabled, "dropdownListModel.searchEnabled false").toBe(false);

    question.searchEnabled = true;
    expect(list.showFilter, "list.showFilter false").toBe(false);
    expect(dropdownListModel.searchEnabled, "dropdownListModel.searchEnabled true").toBe(true);
  });

  test("filterString test", () => {
    const survey = new SurveyModel(jsonDropdown);
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;
    list.flushUpdates();

    expect(dropdownListModel.inputMode).toBe("text");
    expect(list.renderedActions.length).toBe(28);
    expect(list.renderedActions.filter(item => list.isItemVisible(item)).length).toBe(28);

    dropdownListModel.filterString = "1";
    expect(list.renderedActions.length).toBe(28);
    expect(list.renderedActions.filter(item => list.isItemVisible(item)).length).toBe(12);

    dropdownListModel.filterString = "11";
    expect(list.renderedActions.length).toBe(28);
    expect(list.renderedActions.filter(item => list.isItemVisible(item)).length).toBe(1);

    dropdownListModel.filterString = "110";
    expect(list.renderedActions.length).toBe(28);
    expect(list.renderedActions.filter(item => list.isItemVisible(item)).length).toBe(0);
  });

  test("filterString supports ASCII and Turkish dotted i search", () => {
    const survey = new SurveyModel({
      elements: [{
        type: "dropdown",
        name: "question1",
        choices: ["ADIYAMAN", "ANKARA", "ISTANBUL"]
      }]
    });
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;
    list.flushUpdates();

    dropdownListModel.filterString = "adi";
    expect(list.renderedActions.filter(item => list.isItemVisible(item)).length, "search by adi").toBe(1);
    expect(list.renderedActions.filter(item => list.isItemVisible(item))[0].title, "adi matches ADIYAMAN").toBe("ADIYAMAN");

    dropdownListModel.filterString = "adı";// eslint-disable-line surveyjs/eslint-plugin-i18n/only-english-or-code
    expect(list.renderedActions.filter(item => list.isItemVisible(item)).length, "search by adı").toBe(1);// eslint-disable-line surveyjs/eslint-plugin-i18n/only-english-or-code
    expect(list.renderedActions.filter(item => list.isItemVisible(item))[0].title, "adı matches ADIYAMAN").toBe("ADIYAMAN");// eslint-disable-line surveyjs/eslint-plugin-i18n/only-english-or-code
  });

  test("open/hide dropdown popup after start/end filtration", () => {
    const survey = new SurveyModel(jsonDropdown);
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    const popup = dropdownListModel.popupModel;
    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;
    list.flushUpdates();

    expect(popup.isVisible, "popup.isVisible 1").toBe(false);
    expect(dropdownListModel.filterString, "filterString 1").toBe("");

    dropdownListModel.filterString = "1";
    expect(popup.isVisible, "popup.isVisible 2").toBe(true);

    list.onItemClick(getVisibleActionByIndex(list, 3));
    expect(popup.isVisible, "popup.isVisible 3").toBe(false);
    expect(dropdownListModel.filterString, "filterString 2").toBe("");
    expect(list.filterString, "list stays filtered while popup closes").toBe("1");
    expect(question.value, "question.value").toBe("item12");

    dropdownListModel.onClick();
    expect(popup.isVisible, "popup.isVisible 4").toBe(true);
    expect(list.filterString, "list filter reset on reopen").toBe("");

    popup.hide();
    dropdownListModel.onClear(new Event("click"));
    expect(dropdownListModel.filterString, "filterString after onClear").toBe("");
    expect(question.value, "question.value after onClear").toBeUndefined();
  });

  test("keep list filter while dropdown popup closes", () => {
    const survey = new SurveyModel(jsonDropdown);
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    const popup = dropdownListModel.popupModel;
    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;
    list.flushUpdates();
    const getVisibleItems = () => list.renderedActions.filter(item => list.isItemVisible(item));

    dropdownListModel.filterString = "12";
    expect(popup.isVisible).toBe(true);
    expect(getVisibleItems().length).toBe(1);

    list.onItemClick(getVisibleItems()[0]);
    expect(popup.isVisible).toBe(false);
    expect(dropdownListModel.filterString).toBe("");
    expect(list.filterString).toBe("12");
    expect(getVisibleItems().length).toBe(1);

    dropdownListModel.onClick();
    expect(popup.isVisible).toBe(true);
    expect(list.filterString).toBe("");
    expect(getVisibleItems().length).toBe(28);

    dropdownListModel.filterString = "12";
    expect(getVisibleItems().length).toBe(1);
    dropdownListModel.keyHandler({ keyCode: 27, preventDefault: () => { }, stopPropagation: () => { } });
    expect(popup.isVisible).toBe(false);
    expect(dropdownListModel.filterString).toBe("");
    expect(list.filterString).toBe("12");
    expect(getVisibleItems().length).toBe(1);
  });

  test("hide dropdown on clear", () => {
    const survey = new SurveyModel(jsonDropdown);
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    const popup = dropdownListModel.popupModel;

    popup.isVisible = true;
    dropdownListModel.onClear(new Event("click"));
    expect(popup.isVisible, "hide popup after onClear").toBeFalsy();
  });

  test("hide component on input entering symbols", () => {
    const survey = new SurveyModel(jsonDropdown);
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    question.inputFieldComponent = "component-name";
    question.value = "Ford";
    expect(question.showInputFieldComponent).toBeTruthy();
    dropdownListModel.inputStringRendered = "abc";
    expect(question.showInputFieldComponent).toBeFalsy();
  });

  test("Check list classes with onUpdateQuestionCssClasses", () => {
    const survey = new SurveyModel(jsonDropdown);
    survey.css = {
      dropdown: {
        list: {
          item: "original-class",
          itemSelected: "original-class-selected",
        }
      }
    };
    survey.onUpdateQuestionCssClasses.add(function (survey, options) {
      var classes = options.cssClasses;
      classes.list = {
        item: classes.list.item += " custom-class",
        itemSelected: classes.list.itemSelected += " custom-class-selected"
      };
    });
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    question.dropdownListModel = dropdownListModel;
    expect(question.cssClassesValue).toBeTruthy();
    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;
    expect(list.cssClasses.item).toBe("original-class custom-class");
    expect(list.cssClasses.itemSelected).toBe("original-class-selected custom-class-selected");
  });

  test("Check overlay popup when IsTouch is true", () => {
    _setIsTouch(true);
    const survey = new SurveyModel(jsonDropdown);
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    const popup: PopupModel = dropdownListModel.popupModel;
    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;
    expect(dropdownListModel.inputMode).toBe("none");
    expect(list.searchEnabled).toBe(true);
    expect(list.showSearchClearButton).toBe(true);
    expect(popup.displayMode).toBe("overlay");
    expect(popup.getDisplayMode()).toBe("menu-popup-overlay");
    expect(popup.isFocusedContent).toBeTruthy();
    expect(popup.setWidthByTarget).toBeFalsy();
    popup.isVisible = true;
    expect(popup.isVisible).toBeTruthy();
    dropdownListModel.onBlur(null);
    expect(popup.isVisible).toBeTruthy();
    _setIsTouch(false);
  });
  test("Check dropdown list model is updated from value", () => {
    const survey = new SurveyModel(jsonDropdown);
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;
    question.value = "item1";
    expect(list.isItemSelected(list.actions.filter(item => item.id === "item1")[0])).toBeTruthy();
    question.value = "item2";
    expect(list.isItemSelected(list.actions.filter(item => item.id === "item2")[0])).toBeTruthy();
  });

  test("filterString and focusedItem", () => {
    const survey = new SurveyModel(jsonDropdown);
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;
    list.flushUpdates();

    expect(dropdownListModel.inputMode).toBe("text");
    expect(list.renderedActions.length).toBe(28);
    expect(list.renderedActions.filter(item => list.isItemVisible(item)).length).toBe(28);

    dropdownListModel.filterString = "1";
    expect(list.focusedItem.id).toBe("item1");

    dropdownListModel.filterString = "";
    question.value = "item11";
    dropdownListModel.filterString = "1";
    expect(list.focusedItem.id).toBe("item11");
  });

  test("hintString test", () => {
    const survey = new SurveyModel(jsonDropdown);
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;

    expect(dropdownListModel.inputMode).toBe("text");
    expect(dropdownListModel.showHintPrefix, "no filter, hint prefix hidden").toBeFalsy();
    expect(dropdownListModel.showHintString, "no filter, hint hidden").toBeFalsy();

    dropdownListModel.inputStringRendered = "It";
    expect(dropdownListModel.showHintPrefix, "filter from start, hint prefix hidden").toBeFalsy();
    expect(dropdownListModel.showHintString, "filter from start, hint visible").toBeTruthy();
    expect(dropdownListModel.hintString, "filter from start, hint string correct").toBe("item1");
    expect(dropdownListModel.hintStringSuffix, "filter from start, hint suffix correct").toBe("em1");

    dropdownListModel.inputStringRendered = "te";
    expect(dropdownListModel.showHintPrefix, "filter from middle, hint prefix visible").toBeTruthy();
    expect(dropdownListModel.showHintString, "filter from middle, hint visible").toBeTruthy();
    expect(dropdownListModel.hintStringPrefix, "filter from middle, hint prefix correct").toBe("i");
    expect(dropdownListModel.hintStringSuffix, "filter from middle, hint suffix correct").toBe("m1");

    dropdownListModel.inputStringRendered = "zzz";
    expect(dropdownListModel.showHintPrefix, "wrong filter, hint prefix hidden").toBeFalsy();
    expect(dropdownListModel.showHintString, "wrong filter, shown hidden").toBeTruthy();

    question.value = "item3";
    dropdownListModel.inputStringRendered = "it";
    expect(dropdownListModel.showHintPrefix, "filter from start with value, hint prefix hidden").toBeFalsy();
    expect(dropdownListModel.showHintString, "filter from start with value, hint visible").toBeTruthy();
    expect(dropdownListModel.hintStringSuffix, "filter from start with value, hint suffix correct").toBe("em3");
  });

  test("showHintString for zero values", () => {
    const survey = new SurveyModel({
      elements: [{
        type: "dropdown",
        name: "question1",
        showOtherItem: "true",
        searchEnabled: false,
        choices: [
          0,
          "1"]
      }
      ]
    });
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;
    dropdownListModel.inputStringRendered = "1";
    question.value = 0;
    expect(dropdownListModel.showHintString, "no hint").toBeFalsy();
  });

  test("hintString test - no search", () => {
    const survey = new SurveyModel(jsonDropdown);
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;
    question.searchEnabled = false;

    expect(dropdownListModel.inputMode).toBe("text");
    expect(dropdownListModel.showHintString, "no search, hint hidden").toBeFalsy();
  });

  test("hintString test - clear, see nothing", () => {
    const survey = new SurveyModel(jsonDropdown);
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    question.value = "item12";
    dropdownListModel.onFocus(null);
    dropdownListModel.inputStringRendered = "";
    expect(dropdownListModel.showHintString).toBeFalsy();
    expect(question.showSelectedItemLocText).toBeFalsy();
    dropdownListModel.onBlur({ stopPropagation: () => { } });
    expect(question.showSelectedItemLocText).toBeTruthy();
  });

  test("dropdown keyboard tests", () => {
    const survey = new SurveyModel(jsonDropdown);
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    const popupViewModel = new PopupDropdownViewModel(dropdownListModel.popupModel); // need for popupModel.onHide
    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;

    const event = {
      keyCode: 0,
      preventDefault: () => { },
      stopPropagation: () => { }
    };

    expect(dropdownListModel.inputString, "inputString default is empty").toBe("");
    expect(dropdownListModel.hintString, "hintString default is empty").toBe("");
    expect(dropdownListModel.popupModel.isVisible, "popup is not visible by default").toBeFalsy();

    // TODO: change this behaviour (show popup on UP key)
    event.keyCode = 38;
    dropdownListModel.keyHandler(event);
    expect(dropdownListModel.inputString, "inputString still empty on first UP").toBe("");
    expect(dropdownListModel.hintString, "hintString still empty on first UP").toBe("");
    expect(dropdownListModel.popupModel.isVisible, "popup is still hidden on first UP").toBeFalsy();

    event.keyCode = 40;
    dropdownListModel.keyHandler(event);
    expect(dropdownListModel.inputString, "inputString still empty on first DOWN").toBe("");
    expect(dropdownListModel.hintString, "hintString changed on first DOWN").toBe("item1");
    expect(dropdownListModel.showHintString, "hintString already shown on first DOWN").toBeTruthy();
    expect(dropdownListModel.popupModel.isVisible, "popup is visible on first DOWN").toBeTruthy();

    event.keyCode = 40;
    dropdownListModel.keyHandler(event);
    expect(dropdownListModel.inputString, "inputString still empty on second DOWN").toBe("");
    expect(dropdownListModel.hintString, "hintString changed on second DOWN").toBe("item2");
    expect(question.value, "value not changed on second DOWN").toBeUndefined();

    event.keyCode = 38;
    dropdownListModel.keyHandler(event);
    expect(dropdownListModel.inputString, "inputString still empty on UP").toBe("");
    expect(dropdownListModel.hintString, "hintString changed on UP").toBe("item1");
    expect(question.value, "value not changed on UP").toBeUndefined();

    event.keyCode = 27;
    dropdownListModel.keyHandler(event);
    expect(dropdownListModel.inputString, "inputString cleared on Escape").toBe("");
    expect(dropdownListModel.hintString, "hintString cleared on Escape").toBe("");
    expect(question.value, "value not changed on Escape").toBeUndefined();
    expect(dropdownListModel.popupModel.isVisible, "popup is not visible on Escape").toBeFalsy();

    event.keyCode = 40;
    dropdownListModel.keyHandler(event);
    expect(dropdownListModel.inputString, "inputString still empty on keydown").toBe("");
    expect(dropdownListModel.hintString, "hintString changed on keydown").toBe("item1");
    expect(question.value, "value not changed on keydown").toBeUndefined();
    expect(dropdownListModel.popupModel.isVisible, "popup shown on keydown").toBeTruthy();

    event.keyCode = 13;
    dropdownListModel.keyHandler(event);
    expect(dropdownListModel.inputString, "inputString changed on Enter").toBe("item1");
    expect(!dropdownListModel.hintString || dropdownListModel.hintString == dropdownListModel.inputString, "hintString empty or equal to inputString on Enter").toBeTruthy();
    expect(question.value, "value  changed on Enter").toBe("item1");
    expect(dropdownListModel.popupModel.isVisible, "popup is not visible on Enter").toBeFalsy();

    event.keyCode = 40;
    dropdownListModel.keyHandler(event);
    expect(dropdownListModel.inputString, "inputString is set on DOWN again").toBe("item1");
    expect(dropdownListModel.hintString, "hintString is set on DOWN again").toBe("item1");
    expect(dropdownListModel.popupModel.isVisible, "popup is visible on DOWN again").toBeTruthy();

    event.keyCode = 40;
    dropdownListModel.keyHandler(event);
    expect(dropdownListModel.inputString, "inputString is changed on DOWN one more time").toBe("item2");
    expect(dropdownListModel.hintString, "hintString is changed too on DOWN one more time").toBe("item2");
    expect(!dropdownListModel.hintString || dropdownListModel.hintString == dropdownListModel.inputString, "hintString empty or equal to inputString on DOWN one more time").toBeTruthy();

    event.keyCode = 27;
    dropdownListModel.keyHandler(event);
    expect(dropdownListModel.inputString, "inputString rolled back on Esc").toBe("item1");
    expect(dropdownListModel.hintString, "hintString equal to inputString when rolled back on Esc").toBe("item1");
    expect(question.value, "value rolled back on Esc").toBe("item1");
  });

  test("dropdown incorrect popup open test", () => {
    const survey = new SurveyModel(jsonDropdown);
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    question.defaultValue = "item22";
    const dropdownListModel = question.dropdownListModel;
    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;

    const event = {
      keyCode: 0,
      preventDefault: () => { },
      stopPropagation: () => { }
    };

    dropdownListModel.onFocus(null);

    expect(dropdownListModel.inputString, "inputString is item22").toBe("item22");
    expect(dropdownListModel.popupModel.isVisible, "popup is not visible by default").toBeFalsy();

    dropdownListModel.inputStringRendered = "item2";
    expect(dropdownListModel.inputString, "inputString is item2").toBe("item2");
    expect(dropdownListModel.hintString, "hintString is item22").toBe("item22");
    expect(dropdownListModel.popupModel.isVisible, "popup is visible").toBeTruthy();

    event.keyCode = 13;
    dropdownListModel.keyHandler(event);
    expect(dropdownListModel.inputString, "inputString is item22 on Enter").toBe("item22");
    expect(dropdownListModel.popupModel.isVisible, "popup is hidden").toBeFalsy();

    event.keyCode = 13;
    dropdownListModel.keyHandler(event);
    expect(dropdownListModel.inputString, "inputString is item22 on Enter again").toBe("item22");
    expect(dropdownListModel.popupModel.isVisible, "popup is not visible 2").toBeFalsy();
  });

  test("dropdown incorrect popup open test: lazy load", () => {
    const survey = new SurveyModel({
      elements: [{
        type: "dropdown",
        name: "question1",
        defaultValue: "item12",
        choicesLazyLoadEnabled: true
      }
      ]
    });
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;
    survey.onChoicesLazyLoad.add((sender, options) => {
      var result: any = [];
      for (let index = 3; index < 23; index++) {
        result.push({ value: "item" + index, text: "item" + index });
      }
      result = result.filter(i => i.text.indexOf(options.filter) != -1);
      options.setItems(result, result.length);
    });
    survey.onGetChoiceDisplayValue.add((_, options) => {
      options.setItems(options.values);
    });

    const event = {
      keyCode: 0,
      preventDefault: () => { },
      stopPropagation: () => { }
    };

    question.showSelectedItemLocText;
    expect(question.showSelectedItemLocText, "check showSelectedItemLocText to raise onGetChoiceDisplayValue event").toBe(true);
    dropdownListModel.onFocus(null);

    expect(dropdownListModel.inputString, "inputString is item12").toBe("item12");
    expect(dropdownListModel.hintString, "hintString is item12").toBe("item12");
    expect(dropdownListModel.popupModel.isVisible, "popup is not visible by default").toBeFalsy();

    dropdownListModel.inputStringRendered = "item2";
    expect(dropdownListModel.inputString, "inputString is item1").toBe("item2");
    expect(dropdownListModel.hintString, "hintString is item20").toBe("item20");
    expect(dropdownListModel.popupModel.isVisible, "popup is visible").toBeTruthy();

    event.keyCode = 13;
    dropdownListModel.keyHandler(event);
    expect(dropdownListModel.inputString, "inputString is item22 on Enter").toBe("item20");

    event.keyCode = 13;
    dropdownListModel.keyHandler(event);
    expect(dropdownListModel.inputString, "inputString is item22 on Enter again").toBe("item20");
  });

  test("lazy load & hintString test", () => {
    const survey = new SurveyModel({
      elements: [{
        type: "dropdown",
        name: "question1",
        defaultValue: "item52",
        choicesLazyLoadEnabled: true
      }
      ]
    });
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;
    let callback;
    survey.onChoicesLazyLoad.add((sender, options) => {
      var result: any = [];
      for (let index = 46; index < 55; index++) {
        result.push({ value: "item" + index, text: "item" + index });
      }
      result = result.filter(i => i.text.indexOf(options.filter) != -1);
      callback = () => { options.setItems(result, result.length); };
    });
    survey.onGetChoiceDisplayValue.add((_, options) => {
      options.setItems(options.values);
    });
    dropdownListModel.inputStringRendered = "4";
    expect(dropdownListModel.hintStringSuffix, "hintStringSuffix empty").toBe("");
    callback();
    expect(dropdownListModel.hintString, "hintString is item46").toBe("item46");
    expect(dropdownListModel.hintStringSuffix, "hintStringSuffix is 6").toBe("6");
  });

  test("dropdown incorrect popup open test: lazy load, many items", () => {
    const survey = new SurveyModel({
      elements: [{
        type: "dropdown",
        name: "question1",
        defaultValue: "item500",
        choicesLazyLoadEnabled: true
      }
      ]
    });
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;
    survey.onChoicesLazyLoad.add((sender, options) => {
      var result: any = [];
      for (let index = 3; index < 1000; index++) {
        result.push({ value: "item" + index, text: "item" + index });
      }
      result = result.filter(i => i.text.indexOf(options.filter) != -1);
      var res1 = result.slice(options.skip, options.take + options.skip);
      options.setItems(res1, result.length);
    });
    survey.onGetChoiceDisplayValue.add((_, options) => {
      options.setItems(options.values);
    });

    const event = {
      keyCode: 0,
      preventDefault: () => { },
      stopPropagation: () => { }
    };

    question.showSelectedItemLocText;
    expect(question.showSelectedItemLocText, "check showSelectedItemLocText to raise onGetChoiceDisplayValue event").toBe(true);
    dropdownListModel.onFocus(null);

    expect(dropdownListModel.inputString, "inputString is item500").toBe("item500");

    dropdownListModel.inputStringRendered = "item900";
    expect(dropdownListModel.inputString, "inputString is item900").toBe("item900");
    expect(dropdownListModel.hintString, "hintString is item900").toBe("item900");

    event.keyCode = 13;
    dropdownListModel.keyHandler(event);
    expect(dropdownListModel.inputString, "inputString is item900 on Enter").toBe("item900");

    event.keyCode = 13;
    dropdownListModel.keyHandler(event);
    expect(dropdownListModel.inputString, "inputString is item900 on Enter again").toBe("item900");
  });

  test("dropdown keyboard tests - empty question, search disabled", () => {
    const survey = new SurveyModel(jsonDropdown);
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;

    const event = {
      keyCode: 0,
      preventDefault: () => { },
      stopPropagation: () => { }
    };

    question.searchEnabled = false;
    expect(dropdownListModel.inputString, "inputString default is empty").toBe("");
    expect(dropdownListModel.hintString, "hintString default is empty").toBe("");
    expect(dropdownListModel.popupModel.isVisible, "popup is not visible by default").toBeFalsy();

    // TODO: change this behaviour (show popup on UP key)
    event.keyCode = 38;
    dropdownListModel.keyHandler(event);
    expect(dropdownListModel.inputString, "inputString still empty on first UP").toBe("");
    expect(dropdownListModel.hintString, "hintString still empty on first UP").toBe("");
    expect(dropdownListModel.popupModel.isVisible, "popup is still hidden on first UP").toBeFalsy();

    event.keyCode = 40;
    dropdownListModel.keyHandler(event);
    expect(dropdownListModel.inputString, "inputString still empty on first DOWN").toBe("");
    expect(dropdownListModel.hintString, "hintString changed on first DOWN").toBe("item1");
    expect(dropdownListModel.showHintString, "hintString already shown on first DOWN").toBeTruthy();
    expect(dropdownListModel.popupModel.isVisible, "popup is visible on first DOWN").toBeTruthy();

    event.keyCode = 40;
    dropdownListModel.keyHandler(event);
    expect(dropdownListModel.inputString, "inputString still empty on second DOWN").toBe("");
    expect(dropdownListModel.hintString, "hintString changed on second DOWN").toBe("item2");
    expect(question.value, "value not changed on second DOWN").toBeUndefined();

    event.keyCode = 38;
    dropdownListModel.keyHandler(event);
    expect(dropdownListModel.inputString, "inputString still empty on UP").toBe("");
    expect(dropdownListModel.hintString, "hintString changed on UP").toBe("item1");
    expect(question.value, "value not changed on UP").toBeUndefined();

    event.keyCode = 27;
    dropdownListModel.keyHandler(event);
    expect(dropdownListModel.inputString, "inputString cleared on Escape").toBe("");
    expect(dropdownListModel.hintString, "hintString cleared on Escape").toBe("");
    expect(question.value, "value not changed on Escape").toBeUndefined();
    expect(dropdownListModel.popupModel.isVisible, "popup is not visible on Escape").toBeFalsy();
  });

  test("always show invisible hint part", () => {
    const survey = new SurveyModel(jsonDropdown);
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;

    question.value = "item1";
    dropdownListModel.onFocus(null);
    expect(dropdownListModel.showHintPrefix, "input equal to value, hint prefix hidden").toBeFalsy();
    expect(dropdownListModel.showHintString, "input equal to value, hint visible").toBeTruthy();
    expect(dropdownListModel.hintString, "input equal to value, hint string should be set on focus").toBe("item1");
    expect(dropdownListModel.hintStringSuffix, "input equal to value, hint suffix empty").toBe("");

    dropdownListModel["listModel"].onItemClick(dropdownListModel["listModel"].actions[4]);
    expect(dropdownListModel.showHintPrefix, "list click, hint prefix hidden").toBeFalsy();
    expect(dropdownListModel.showHintString, "list click, hint visible").toBeTruthy();
    expect(dropdownListModel.hintString, "list click, hint string should be set on click").toBe("item5");
    expect(dropdownListModel.hintStringSuffix, "list click, hint suffix empty").toBe("");
  });

  test("change selection on keyboard", () => {
    const survey = new SurveyModel(jsonDropdown);
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    const popupViewModel = new PopupDropdownViewModel(dropdownListModel.popupModel); // need for popupModel.onHide
    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;

    const arrowDownEvent = { keyCode: 40, which: 40, preventDefault: () => { }, stopPropagation: () => { } };

    dropdownListModel.onClick(null);
    expect(list.actions.filter(a => (a as any).selected).length, "no selected items when no value").toBe(0);
    expect(question.selectedItemLocText, "no selected text when no value").toBeFalsy();

    dropdownListModel.keyHandler(arrowDownEvent);
    expect(list.actions.filter(a => (a as any).selected).length, "still no selected items when no value").toBe(0);
    expect(question.selectedItemLocText, "still no selected text when no value").toBeFalsy();
    dropdownListModel.onClick(null);

    question.value = "item1";
    dropdownListModel.onClick(null);
    expect(question.value).toBe("item1");
    expect((list.actions.filter(a => (a as any).selected)[0] as any).value).toBe("item1");
    expect(question.selectedItemLocText.calculatedText).toBe("item1");

    dropdownListModel.keyHandler(arrowDownEvent);
    expect(question.value).toBe("item1");
    expect((list.actions.filter(a => (a as any).selected)[0] as any).value).toBe("item2");
    expect(question.selectedItemLocText.calculatedText, "selected item is changed too on DOWN one more time").toBe("item2");

    dropdownListModel.keyHandler(arrowDownEvent);
    expect(question.value).toBe("item1");
    expect((list.actions.filter(a => (a as any).selected)[0] as any).value).toBe("item3");
    expect(question.selectedItemLocText.calculatedText, "selected item is changed too on DOWN one more time").toBe("item3");

    const event = { keyCode: 27, preventDefault: () => { }, stopPropagation: () => { } };
    dropdownListModel.keyHandler(event);
    expect(question.selectedItemLocText.calculatedText).toBe("item1");

    dropdownListModel.onClick(null);
    expect((list.actions.filter(a => list.isItemSelected(a as ItemValue))[0] as any).value, "list selection is question value on reopen").toBe("item1");
    expect(list.actions.filter(a => list.isItemSelected(a as ItemValue)).length, "only one item selected on mouse reopen").toBe(1);
    expect(list.focusedItem?.id, "focused item is question value on reopen").toBe("item1");
  });

  test("reset keyboard navigation state on popup close", () => {
    const survey = new SurveyModel(jsonDropdown);
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    const popupViewModel = new PopupDropdownViewModel(dropdownListModel.popupModel);
    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;

    question.value = "item1";
    dropdownListModel.onFocus(null);
    dropdownListModel.onClick(null);

    dropdownListModel.changeSelectionWithKeyboard(false);
    dropdownListModel.changeSelectionWithKeyboard(false);
    expect((list.actions.filter(a => (a as any).selected)[0] as any).value).toBe("item3");

    dropdownListModel.popupModel.hide();
    expect(question.value).toBe("item1");

    dropdownListModel.onClick(null);
    expect((list.actions.filter(a => list.isItemSelected(a as ItemValue))[0] as any).value).toBe("item1");
    expect(list.actions.filter(a => list.isItemSelected(a as ItemValue)).length, "only one item selected on mouse reopen").toBe(1);
    expect(list.focusedItem?.id).toBe("item1");
    popupViewModel.dispose();
  });

  test("reset keyboard navigation state on escape", () => {
    const survey = new SurveyModel(jsonDropdown);
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    const popupViewModel = new PopupDropdownViewModel(dropdownListModel.popupModel);
    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;

    question.value = "item1";
    dropdownListModel.onFocus(null);
    dropdownListModel.onClick(null);

    dropdownListModel.changeSelectionWithKeyboard(false);
    dropdownListModel.changeSelectionWithKeyboard(false);
    expect((list.actions.filter(a => (a as any).selected)[0] as any).value).toBe("item3");

    const event = { keyCode: 27, preventDefault: () => { }, stopPropagation: () => { } };
    dropdownListModel.keyHandler(event);

    expect(question.value).toBe("item1");

    dropdownListModel.onClick(null);
    expect((list.actions.filter(a => list.isItemSelected(a as ItemValue))[0] as any).value).toBe("item1");
    expect(list.actions.filter(a => list.isItemSelected(a as ItemValue)).length, "only one item selected on mouse reopen").toBe(1);
    expect(list.focusedItem?.id).toBe("item1");
    popupViewModel.dispose();
  });

  test("mouse reopen after escape clears stale keyboard preview selection", () => {
    const survey = new SurveyModel(jsonDropdown);
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    const popupViewModel = new PopupDropdownViewModel(dropdownListModel.popupModel);
    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;

    question.value = "item2";
    dropdownListModel.onClick(null);
    dropdownListModel.changeSelectionWithKeyboard(false);
    dropdownListModel.changeSelectionWithKeyboard(false);
    expect((list.actions.filter(a => (a as any).selected)[0] as any).value).toBe("item4");

    dropdownListModel.keyHandler({ keyCode: 27, preventDefault: () => { }, stopPropagation: () => { } });
    expect(question.value).toBe("item2");

    dropdownListModel.onClick(null);
    expect(list.actions.filter(a => list.isItemSelected(a as ItemValue)).length, "only committed value is selected on mouse reopen").toBe(1);
    expect((list.actions.filter(a => list.isItemSelected(a as ItemValue))[0] as any).value).toBe("item2");
    popupViewModel.dispose();
  });

  test("ArrowDown opens popup and keeps selected item focused", () => {
    const survey = new SurveyModel(jsonDropdown);
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;

    question.value = "item2";
    expect(dropdownListModel.popupModel.isVisible, "popup is closed initially").toBeFalsy();

    dropdownListModel.keyHandler({ keyCode: 40, which: 40, preventDefault: () => { }, stopPropagation: () => { } });

    expect(dropdownListModel.popupModel.isVisible, "popup is opened by ArrowDown").toBeTruthy();
    expect(list.focusedItem?.id, "focused item remains selected item on open").toBe("item2");
    expect((list.actions.filter(a => (a as any).selected)[0] as any)?.id, "selected marker remains on selected item").toBe("item2");
  });

  test("focused css class is applied only for keyboard navigation", () => {
    const survey = new SurveyModel(jsonDropdown);
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;

    question.value = "item1";
    dropdownListModel.onClick(null);
    expect(list.focusedItem?.id, "mouse open keeps internal focused item for navigation").toBe("item1");
    expect(list.getItemClass(list.actions[0] as any), "mouse open should not add focused css class").not.toContain(list.cssClasses.itemFocused);

    dropdownListModel.keyHandler({ keyCode: 40, which: 40, preventDefault: () => { }, stopPropagation: () => { } });
    expect(list.focusedItem?.id, "ArrowDown moves focus to next item").toBe("item2");
    expect(list.getItemClass(list.actions[1] as any), "keyboard navigation should add focused css class").toContain(list.cssClasses.itemFocused);
  });

  test("filtering on question with value", () => {
    const survey = new SurveyModel(jsonDropdown);
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;

    question.value = "item1";

    const arrowDownEvent = { keyCode: 40, which: 40, preventDefault: () => { }, stopPropagation: () => { } };

    dropdownListModel.onClick(null);
    expect((list.actions.filter(a => (a as any).selected)[0] as any).value).toBe("item1");
    expect(dropdownListModel.inputStringRendered, "input string is set to value").toBe("item1");
    dropdownListModel.keyHandler(arrowDownEvent);
    expect((list.actions.filter(a => (a as any).selected)[0] as any).value, "selected item changed").toBe("item2");
    expect(dropdownListModel.inputStringRendered, "input string rendered changed").toBe("item2");

    dropdownListModel.inputStringRendered = "i";
    expect(list.actions.filter(a => (a as any).selected).length, "no selected items when filtering").toBe(0);

    dropdownListModel.keyHandler(arrowDownEvent);
    expect(list.actions.filter(a => (a as any).selected).length, "no selected items when filtering and move key").toBe(0);

  });

  test("hintString letter case", () => {
    const survey = new SurveyModel({
      elements: [{
        type: "dropdown",
        name: "question1",
        showOtherItem: "true",
        choices: [
          "AbcAbc",
          "cAbcAb",
          "caBcaB",
        ]
      }]
    });
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;

    dropdownListModel.inputStringRendered = "Ab";
    expect(dropdownListModel.hintString).toBe("AbcAbc");
    dropdownListModel.changeSelectionWithKeyboard(false);
    expect(dropdownListModel.hintString).toBe("cAbcAb");
    expect(dropdownListModel.inputStringRendered).toBe("Ab");
    dropdownListModel.changeSelectionWithKeyboard(false);
    expect(dropdownListModel.hintString).toBe("caBcaB");
    expect(dropdownListModel.inputStringRendered).toBe("aB");
  });

  test("Survey Markdown - dropdown and other option", () => {
    var survey = new SurveyModel();
    var page = survey.addNewPage("Page 1");
    var q1 = new QuestionDropdownModel("q1");
    page.addQuestion(q1);
    q1.choices = [
      { value: 1, text: "text1markdown" },
      { value: 2, text: "text2markdown" },
    ];
    q1.showOtherItem = true;
    survey.onTextMarkdown.add(function (survey, options) {
      options.html = options.text;
    });

    q1.value = 2;
    const dropdownListModel = q1.dropdownListModel;

    dropdownListModel.changeSelectionWithKeyboard(false);
    expect(dropdownListModel.hintString, "no hint on start").toBe("");
    dropdownListModel.changeSelectionWithKeyboard(false);
    expect(dropdownListModel.hintString).toBe("Other (describe)");
    dropdownListModel.changeSelectionWithKeyboard(true);
    expect(dropdownListModel.hintString, "no hint again").toBe("");
  });

  test("Survey Markdown - dropdown and input string", () => {
    var survey = new SurveyModel();
    var page = survey.addNewPage("Page 1");
    var q1 = new QuestionDropdownModel("q1");
    page.addQuestion(q1);
    q1.choices = [
      { value: 1, text: "#text1markdown" },
      { value: 2, text: "#text2markdown" },
    ];
    survey.onTextMarkdown.add(function (survey, options) {
      options.html = options.text.replace(/#/g, "*<hr>");
    });

    q1.value = 2;
    const dropdownListModel = q1.dropdownListModel;

    dropdownListModel.changeSelectionWithKeyboard(false);
    expect(dropdownListModel.inputString).toBe("*text2markdown");
    dropdownListModel.changeSelectionWithKeyboard(true);
    expect(dropdownListModel.inputString).toBe("*text1markdown");
  });

  test("placeholderRendered", () => {
    const survey = new SurveyModel({
      elements: [{
        type: "dropdown",
        name: "question1",
        choices: ["item1", "item2", "item3", "item4", "item5",]
      }]
    });
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    expect(dropdownListModel.hintString, "hintString #1").toBe("");
    expect(dropdownListModel.placeholderRendered, "placeholderRendered #1").toBe("Select...");

    dropdownListModel.inputStringRendered = "it";
    expect(dropdownListModel.hintString, "hintString #2").toBe("item1");
    expect(dropdownListModel.placeholderRendered, "placeholderRendered #2").toBe("");

    dropdownListModel.inputStringRendered = "";
    expect(dropdownListModel.placeholderRendered, "placeholderRendered #3").toBe("Select...");

    question.readOnly = true;
    expect(dropdownListModel.placeholderRendered, "placeholderRendered #4").toBe("");

    question.readOnly = false;
    expect(dropdownListModel.placeholderRendered, "placeholderRendered #5").toBe("Select...");

    question.value = "item2";
    expect(dropdownListModel.placeholderRendered, "placeholderRendered #6").toBe("");
  });

  test("lazy load & invalid defaultValueExpression: set survey.data should apply value and show displayText, Bug#11531", () => {
    const survey = new SurveyModel({
      elements: [{
        "type": "dropdown",
        "name": "country",
        "defaultValueExpression": "{abc[0]} <!= 123",
        "choicesLazyLoadEnabled": true
      }]
    });
    survey.onGetChoiceDisplayValue.add((_, options) => {
      options.setItems(options.values.map((v: any) => "Display " + v));
    });
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    survey.data = { country: "item2" };
    expect(question.value, "value is set from survey.data despite the invalid defaultValueExpression").toBe("item2");
    expect(question.displayValue, "displayValue is resolved via onGetChoiceDisplayValue").toBe("Display item2");
  });

  test("lazy loading clear value", () => {
    const survey = new SurveyModel({
      elements: [{
        "type": "dropdown",
        "name": "country",
        "title": "Select a country",
        "isRequired": true,
        "defaultValue": "FRA",
        "choicesLazyLoadEnabled": true,
        "choicesLazyLoadPageSize": 40
      }]
    });

    survey.onGetChoiceDisplayValue.add((_, options) => {
      options.setItems(["France"]);
    });
    const event = {
      keyCode: 0,
      preventDefault: () => { },
      stopPropagation: () => { }
    };
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    expect(question.showSelectedItemLocText, "showSelectedItemLocText").toBe(true);
    event.keyCode = 40;
    dropdownListModel.keyHandler(event);

    expect(dropdownListModel.inputStringRendered, "inputString").toBe("France");

    dropdownListModel.inputStringRendered = "";

    expect(dropdownListModel.hintString, "hintString").toBe("");
    expect(dropdownListModel.inputStringRendered).toBe("");
  });

  test("Dropdown should not be open on click in design mode", () => {
    const survey = new SurveyModel(jsonDropdown);
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    expect(dropdownListModel.popupModel).toBeTruthy();

    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;
    expect(list.actions.length).toBe(28);
    expect(dropdownListModel.popupModel.isVisible).toBeFalsy();
    dropdownListModel.onClick(new Event("click"));
    expect(dropdownListModel.popupModel.isVisible).toBeTruthy();
    dropdownListModel.onClick(new Event("click"));
    expect(dropdownListModel.popupModel.isVisible).toBeFalsy();
    survey.setDesignMode(true);

    dropdownListModel.onClick(new Event("click"));
    expect(dropdownListModel.popupModel.isVisible).toBeFalsy();
  });

  test("Dropdown should not be open on click in preview mode", () => {
    const survey = new SurveyModel(jsonDropdown);
    survey.showPreview();

    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];

    const dropdownListModel = question.dropdownListModel;
    const popupModel = dropdownListModel.popupModel;
    expect(popupModel.isVisible).toBeFalsy();
    dropdownListModel.onClick(new Event("click"));
    expect(popupModel.isVisible).toBeFalsy();
  });

  test("Dropdown should not be open on click in read-only mode", () => {
    const survey = new SurveyModel(jsonDropdown);
    survey.readOnly = true;

    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];

    const dropdownListModel = question.dropdownListModel;
    const popupModel = dropdownListModel.popupModel;
    expect(popupModel.isVisible).toBeFalsy();
    dropdownListModel.onClick(new Event("click"));
    expect(popupModel.isVisible).toBeFalsy();
  });

  test("order & locale change", () => {
    const survey = new SurveyModel({ elements: [
      { type: "dropdown", name: "q1", choicesOrder: "asc",
        choices: [{ value: "A", text: { default: "AA", de: "BAA" } },
          { value: "B", text: { default: "BB", de: "ABB" } }] }
    ] });
    const question = <QuestionDropdownModel>survey.getQuestionByName("q1");
    let list: ListModel = question.popupModel.contentComponentData.model as ListModel;
    expect(list.actions.length, "Two items").toBe(2);
    expect(list.actions[0].id, "action[0].id").toBe("A");
    expect(list.actions[1].id, "action[1].id").toBe("B");
    survey.locale = "de";
    list = question.popupModel.contentComponentData.model as ListModel;
    expect(list.actions.length, "Two items").toBe(2);
    expect(list.actions[0].id, "action[0].id, de").toBe("B");
    expect(list.actions[1].id, "action[1].id, de").toBe("A");
  });
  test("DropdownListModel filterReadOnly", () => {
    const survey = new SurveyModel(jsonDropdown);
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    expect(dropdownListModel.filterReadOnly).toBeTruthy();
    dropdownListModel.onFocus(null);
    expect(dropdownListModel.filterReadOnly).toBeFalsy();
    dropdownListModel.onBlur({ stopPropagation: () => { } });
    expect(dropdownListModel.filterReadOnly).toBeTruthy();
  });
  test("DropdownListModel in panel filterString change callback", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "paneldynamic",
          name: "p",
          templateElements: [
            {
              type: "dropdown",
              name: "country",
              choicesLazyLoadEnabled: true,
              showOtherItem: true,
            },
          ],
        },
      ],
      showQuestionNumbers: false,
    });
    const question = <QuestionPanelDynamicModel>survey.getAllQuestions()[0];
    question.addPanel();

    const dropdownListModel = (question.panels[0].elements[0] as QuestionDropdownModel).dropdownListModel;
    dropdownListModel["listModel"].filterString = "abc";
    expect(dropdownListModel.filterString).toBe("abc");
  });
  test("DropdownListModel filter options", () => {
    const survey = new SurveyModel({
      elements: [{
        type: "dropdown",
        name: "question1",
        searchEnabled: true,
        choices: [
          "abc",
          "abd",
          "cab",
          "efg"
        ]
      }]
    });
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;
    list.flushUpdates();

    dropdownListModel.filterString = "ab";
    const getfilteredItems = () => list.renderedActions.filter(item => list.isItemVisible(item));

    expect(list.renderedActions.length).toBe(4);
    expect(getfilteredItems().length).toBe(3);

    question.searchMode = "startsWith";
    expect(list.renderedActions.length).toBe(4);
    expect(getfilteredItems().length).toBe(2);
  });

  test("DropdownListModel filter event", () => {
    const survey = new SurveyModel({
      elements: [{
        type: "dropdown",
        name: "question1",
        searchEnabled: true,
        choices: [
          "abcd",
          "abdd",
          "cabd",
          "efab"
        ]
      }]
    });

    survey.onChoicesSearch.add((sender, options) => {
      options.filteredChoices = options.choices.filter(item => item.text.indexOf(options.filter) + options.filter.length == item.text.length);
    });

    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;
    list.flushUpdates();

    dropdownListModel.filterString = "ab";
    const getfilteredItems = () => list.renderedActions.filter(item => list.isItemVisible(item));

    expect(list.renderedActions.length).toBe(4);
    expect(getfilteredItems().length).toBe(1);

    question.searchMode = "startsWith";
    expect(list.renderedActions.length).toBe(4);
    expect(getfilteredItems().length).toBe(1);
  });

  test("DropdownListModel buttons", () => {
    const survey = new SurveyModel({
      elements: [{
        type: "dropdown",
        name: "q1",
        defaultValue: "item1",
        searchEnabled: true,
        choices: ["item1", "item2", "item3", "item4", "item5"]
      }]
    });
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    const editorButtons = dropdownListModel["editorButtons"];

    expect(editorButtons.actions.length).toBe(2);
    expect(editorButtons.actions[0].id).toBe("clear");
    expect(editorButtons.actions[1].id).toBe("chevron");

    const clearButton = editorButtons.actions[0];
    const chevronButton = editorButtons.actions[1];

    expect(clearButton.locTitle.text, "clearButton title #1").toBe("Clear");
    expect(clearButton.enabled, "clearButton enabled #1").toBe(true);
    expect(clearButton.visible, "clearButton visible #1").toBe(true);

    expect(chevronButton.locTitle.text, "chevronButton title #1").toBe("Select");
    expect(chevronButton.enabled, "chevronButton enabled #1").toBe(true);
    expect(chevronButton.visible, "chevronButton visible #1").toBe(true);

    survey.showPreview(); // preview state
    expect(clearButton.locTitle.text, "clearButton title #2").toBe("Clear");
    expect(clearButton.enabled, "clearButton enabled #2").toBe(false);
    expect(clearButton.visible, "clearButton visible #2").toBe(false);

    expect(chevronButton.locTitle.text, "chevronButton title #2").toBe("Select");
    expect(chevronButton.enabled, "chevronButton enabled #2").toBe(false);
    expect(chevronButton.visible, "chevronButton visible #2").toBe(false);

    survey.cancelPreview();
    survey.readOnly = true; // readOnly state
    expect(clearButton.locTitle.text, "clearButton title #3").toBe("Clear");
    expect(clearButton.enabled, "clearButton enabled #3").toBe(false);
    expect(clearButton.visible, "clearButton visible #3").toBe(false);

    expect(chevronButton.locTitle.text, "chevronButton title #3").toBe("Select");
    expect(chevronButton.enabled, "chevronButton enabled #3").toBe(false);
    expect(chevronButton.visible, "chevronButton visible #3").toBe(true);

    survey.readOnly = false;
    survey.locale = "de";
    expect(clearButton.locTitle.text, "clearButton title #4").toBe("Auswahl entfernen");
    expect(clearButton.enabled, "clearButton enabled #4").toBe(true);
    expect(clearButton.visible, "clearButton visible #4").toBe(true);

    expect(chevronButton.locTitle.text, "chevronButton title #4").toBe("Auswählen"); // eslint-disable-line surveyjs/eslint-plugin-i18n/only-english-or-code
    expect(chevronButton.enabled, "chevronButton enabled #4").toBe(true);
    expect(chevronButton.visible, "chevronButton visible #4").toBe(true);

    survey.locale = "";
    survey.data = {}; // question empty
    expect(clearButton.locTitle.text, "clearButton title #5").toBe("Clear");
    expect(clearButton.enabled, "clearButton enabled #5").toBe(true);
    expect(clearButton.visible, "clearButton visible #5").toBe(false);

    expect(chevronButton.locTitle.text, "chevronButton title #5").toBe("Select");
    expect(chevronButton.enabled, "chevronButton enabled #5").toBe(true);
    expect(chevronButton.visible, "chevronButton visible #5").toBe(true);
  });

  test("keyboard navigation after confirmed selection with filter", () => {
    const survey = new SurveyModel({
      elements: [{
        type: "dropdown",
        name: "q1",
        searchEnabled: true,
        choices: Array.from({ length: 27 }, (_, i) => `item${i + 1}`)
      }]
    });
    const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
    const dropdownListModel = question.dropdownListModel;
    const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;
    const down = { keyCode: 40, preventDefault: () => { }, stopPropagation: () => { } };
    const enter = { keyCode: 13, preventDefault: () => { }, stopPropagation: () => { } };

    dropdownListModel.onFocus(null);
    dropdownListModel.inputStringRendered = "2";
    list.flushUpdates();

    dropdownListModel.keyHandler(down);
    dropdownListModel.keyHandler(down);
    dropdownListModel.keyHandler(enter);
    list.flushUpdates();
    expect(question.value).toBe("item20");

    dropdownListModel.keyHandler(down);
    dropdownListModel.keyHandler(down);
    dropdownListModel.keyHandler(enter);
    list.flushUpdates();
    expect(question.value).toBe("item21");
  });

  test("DropdownListModel with ListModel & allowCustomChoices true", () => {
    _setIsTouch(true);
    try {
      const survey = new SurveyModel({
        elements: [{
          "type": "dropdown",
          "name": "current-car",
          "choices": ["Ford", "Vauxhall", "Volkswagen", "Nissan", "Audi", "Mercedes-Benz", "BMW", "Peugeot", "Toyota"],
          "allowCustomChoices": true
        }]
      });
      const question = <QuestionDropdownModel>survey.getAllQuestions()[0];
      const dropdownListModel = question.dropdownListModel;
      expect(dropdownListModel.popupModel.contentComponentData.model instanceof ListModel).toBeTruthy();

      const list: ListModel = dropdownListModel.popupModel.contentComponentData.model as ListModel;
      expect(list.actions.length).toBe(9);
      expect(list.showFilter, "list.showFilter true").toBe(true);
    } finally {
      _setIsTouch(false);
    }
  });

  const createPendingLazyLoadSurvey = (type: string) => {
    const survey = new SurveyModel({ elements: [{ type: type, name: "q1", choicesLazyLoadEnabled: true }] });
    const requests: Array<{ setItems: (items: Array<any>, totalCount: number) => void }> = [];
    survey.onChoicesLazyLoad.add((_, options) => { requests.push(options); });
    return { question: <QuestionDropdownModel>survey.getQuestionByName("q1"), requests };
  };

  test("A lazy page for a replaced filter is not added to the list", () => {
    vi.useFakeTimers();
    try {
      settings.dropdownSearchDelay = 500;
      ["dropdown", "tagbox"].forEach(type => {
        const { question, requests } = createPendingLazyLoadSurvey(type);
        const dropdownListModel = question.dropdownListModel;
        dropdownListModel.popupModel.show();
        requests[0].setItems(["all"], 1);

        dropdownListModel.inputStringRendered = "a";
        vi.advanceTimersByTime(500);
        dropdownListModel.inputStringRendered = "ab";
        requests[1].setItems(["apple"], 1);
        expect(question.choices.map(item => item.value), type + ": the old page arrives during the search delay").toEqual(["all"]);
        expect(question.isReady, type + ": the ignored page ends the loading").toBe(true);

        vi.advanceTimersByTime(500);
        requests[2].setItems(["abc"], 1);
        requests[1].setItems(["apple"], 1);
        expect(question.choices.map(item => item.value), type + ": the old page arrives last").toEqual(["abc"]);
      });
    } finally {
      vi.useRealTimers();
    }
  });

  test("A lazy page requested before the popup is closed is not added to the reopened list", () => {
    ["dropdown", "tagbox"].forEach(type => {
      const { question, requests } = createPendingLazyLoadSurvey(type);
      const popupModel = question.dropdownListModel.popupModel;
      popupModel.show();
      popupModel.hide();
      popupModel.show();
      requests.forEach(request => request.setItems(["item1"], 1));
      expect(question.choices.map(item => item.value), type).toEqual(["item1"]);
    });
  });

  test("A lazy page requested by waitForQuestionIsReady is not added to the list opened before it arrives", () => {
    ["dropdown", "tagbox"].forEach(type => {
      const { question, requests } = createPendingLazyLoadSurvey(type);
      question.waitForQuestionIsReady();
      question.dropdownListModel.popupModel.show();
      expect(requests.length, type + ": requests").toBe(2);
      requests.forEach(request => request.setItems(["item1"], 1));
      expect(question.choices.map(item => item.value), type).toEqual(["item1"]);
    });
  });

  test("An ignored lazy page does not end the loading of the current list", () => {
    ["dropdown", "tagbox"].forEach(type => {
      const { question, requests } = createPendingLazyLoadSurvey(type);
      const dropdownListModel = question.dropdownListModel;
      dropdownListModel.popupModel.show();
      dropdownListModel.inputStringRendered = "a";
      const lastRequest = requests[requests.length - 1];
      requests[0].setItems(["all"], 1);
      expect(question.isReady, type + ": the request for 'a' is pending").toBe(false);
      lastRequest.setItems(["apple"], 1);
      expect(question.isReady, type + ": the request for 'a' is answered").toBe(true);
      expect(question.choices.map(item => item.value), type).toEqual(["apple"]);
    });
  });

  test("Typing into a closed lazy list sends one request", () => {
    ["dropdown", "tagbox"].forEach(type => {
      const { question, requests } = createPendingLazyLoadSurvey(type);
      question.dropdownListModel.inputStringRendered = "a";
      expect(question.dropdownListModel.popupModel.isVisible, type + ": opened").toBe(true);
      expect(requests.map(request => (<any>request).filter), type).toEqual(["a"]);
    });
  });
});

describe("DropdownRenderState, Issue#9014", () => {
  const choices = ["item1", "item2", "item3"];
  const RENDER_STATE_MEMBERS = ["focused", "hintString", "ariaExpanded", "ariaActivedescendant", "showInputFieldComponent", "listElementId",
    "inputAvailable", "noTabIndex", "filterReadOnly", "filterStringEnabled", "inputMode", "popupEnabled", "canShowSelectedItem",
    "needRenderInput", "inputStringRendered", "placeholderRendered", "showHintPrefix", "hintStringPrefix", "showHintString",
    "hintStringSuffix", "hintStringMiddle",
    "ariaQuestionRole", "ariaQuestionRequired", "ariaQuestionInvalid", "ariaQuestionErrorMessage", "ariaQuestionLabel",
    "ariaQuestionLabelledby", "ariaQuestionDescribedby", "ariaQuestionControls", "ariaQuestionExpanded", "ariaQuestionActivedescendant",
    "ariaInputRole", "ariaInputRequired", "ariaInputInvalid", "ariaInputErrorMessage", "ariaInputLabel",
    "ariaInputLabelledby", "ariaInputDescribedby", "ariaInputControls", "ariaInputExpanded", "ariaInputActivedescendant"];
  const MULTI_RENDER_STATE_MEMBERS = ["filterString", "filterStringPlaceholder"];
  // The list model does not forward these: the renderers read them from the render state.
  const NOT_ON_MODEL_MEMBERS = ["filterStringEnabled", "popupEnabled", "canShowSelectedItem"];

  function readRenderState(state: any, isMulti: boolean, skip: Array<string> = []): any {
    const res: any = {};
    RENDER_STATE_MEMBERS.filter(name => skip.indexOf(name) < 0).forEach(name => res[name] = state[name]);
    if (isMulti) {
      MULTI_RENDER_STATE_MEMBERS.forEach(name => res[name] = state[name]);
    }
    res.selectedAction = state.getSelectedAction()?.value;
    res.editorButtons = state.editorButtons.actions.map((action: Action) => ({
      id: action.id, visible: action.visible, enabled: action.enabled, title: action.title,
      iconName: action.iconName, iconSize: action.iconSize, css: action.css, disableTabStop: action.disableTabStop
    }));
    return res;
  }
  function readQuestion(q: any): any {
    return {
      showInputFieldComponent: q.showInputFieldComponent,
      showSelectedItemLocText: q.showSelectedItemLocText,
      selectedItemText: q.selectedItemLocText?.renderedHtml,
      readOnlyText: q.locReadOnlyText.renderedHtml,
      controlClass: q.getControlClass()
    };
  }
  function hasModel(q: Question): boolean {
    return !!q["dropdownListModelValue"];
  }
  function createSurvey(json: any, mode: "design" | "display" | "readOnly" | "edit"): SurveyModel {
    let survey: SurveyModel;
    if (mode === "design") {
      survey = new SurveyModel();
      survey.setDesignMode(true);
      survey.fromJSON(json);
    } else {
      survey = new SurveyModel(json);
    }
    if (mode === "display") survey.mode = "display";
    if (mode === "readOnly") survey.getAllQuestions().forEach(q => q.readOnly = true);
    survey.getAllQuestions().forEach(q => {
      if (q.getType() === "rating" || q.getType() === "buttongroup") q.renderAs = "dropdown";
    });
    return survey;
  }
  const renderJson = {
    elements: [
      { type: "dropdown", name: "dropdown", choices },
      { type: "dropdown", name: "dropdownComponent", choices, itemComponent: "my-item" },
      { type: "tagbox", name: "tagbox", choices },
      { type: "rating", name: "rating", displayMode: "dropdown" },
      { type: "buttongroup", name: "buttongroup", choices }
    ]
  };
  const prefill: any = { dropdown: "item2", dropdownComponent: "item2", tagbox: ["item1", "item3"], rating: 3, buttongroup: "item2" };

  test("Rendering a closed control creates no model, empty and prefilled, Issue#9014", () => {
    for (const mode of ["design", "display", "readOnly"]) {
      for (const isPrefilled of [false, true]) {
        const survey = createSurvey(renderJson, <any>mode);
        const questions = survey.getAllQuestions();
        if (isPrefilled) {
          questions.forEach(q => q.value = prefill[q.name]);
        }
        questions.forEach(q => {
          const caption = mode + ", " + (isPrefilled ? "prefilled" : "empty") + ", " + q.name;
          expect(q.isEmpty(), caption + ", value").toBe(!isPrefilled);
          readQuestion(q);
          const state = readRenderState(q.dropdownRenderState, q.getType() === "tagbox");
          expect(state.editorButtons.map((b: any) => b.id), caption + ", editor buttons").toEqual(["clear", "chevron"]);
          expect(state.editorButtons.map((b: any) => b.title), caption + ", editor button titles").toEqual(["Clear", "Select"]);
          expect(hasModel(q), caption + ", model is not created").toBe(false);
        });
        expect((<QuestionDropdownModel>survey.getQuestionByName("dropdownComponent")).showInputFieldComponent, mode + ", showInputFieldComponent").toBe(isPrefilled);
        survey.dispose();
      }
    }
  });

  test("The render state reports the same values without and with the model, Issue#9014", () => {
    const check = (json: any, mode: "design" | "edit" | "readOnly", value: any, caption: string): void => {
      const survey = createSurvey({ elements: [json] }, mode);
      const q = survey.getAllQuestions()[0];
      if (value !== undefined) q.value = value;
      const isMulti = q.getType() === "tagbox";
      const withoutModel = readRenderState(q.dropdownRenderState, isMulti);
      const questionWithoutModel = readQuestion(q);
      expect(hasModel(q), caption + ", no model yet").toBe(false);
      const model = q.dropdownListModel;
      expect(!!model, caption + ", model is created").toBe(true);
      expect(readRenderState(q.dropdownRenderState, isMulti), caption + ", render state").toEqual(withoutModel);
      const withoutModelOnModel = { ...withoutModel };
      NOT_ON_MODEL_MEMBERS.forEach(name => delete withoutModelOnModel[name]);
      expect(readRenderState(model, isMulti, NOT_ON_MODEL_MEMBERS), caption + ", model").toEqual(withoutModelOnModel);
      expect(readQuestion(q), caption + ", question").toEqual(questionWithoutModel);
      survey.dispose();
    };
    let counter = 0;
    for (const type of ["dropdown", "tagbox"]) {
      for (const searchEnabled of [true, false]) {
        for (const allowCustomChoices of [false, true]) {
          for (const choicesLazyLoadEnabled of [false, true]) {
            for (const mode of ["edit", "readOnly", "design"]) {
              for (const placeholder of [undefined, "Pick one"]) {
                for (const hasValue of [false, true]) {
                  const json: any = { type, name: "q1", choices, searchEnabled, allowCustomChoices, choicesLazyLoadEnabled };
                  if (placeholder) json.placeholder = placeholder;
                  const value = hasValue ? (type === "tagbox" ? ["item2"] : "item2") : undefined;
                  check(json, <any>mode, value, [type, "searchEnabled: " + searchEnabled, "allowCustomChoices: " + allowCustomChoices,
                    "lazy: " + choicesLazyLoadEnabled, mode, "placeholder: " + placeholder, "value: " + hasValue].join(", "));
                  counter++;
                }
              }
            }
          }
        }
      }
    }
    for (const type of ["rating", "buttongroup"]) {
      for (const mode of ["edit", "readOnly", "design"]) {
        for (const hasValue of [false, true]) {
          const value = hasValue ? (type === "rating" ? 3 : "item2") : undefined;
          check({ type, name: "q1", choices, displayMode: "dropdown" }, <any>mode, value, [type, mode, "value: " + hasValue].join(", "));
          counter++;
        }
      }
    }
    expect(counter).toBe(204);
  });

  test("The render state delegates to the model after it is created, Issue#9014", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "dropdown", name: "q1", choices },
        { type: "dropdown", name: "q2", choices, searchEnabled: false },
        { type: "dropdown", name: "q3", choices, defaultValue: "item2" }
      ]
    });
    const q1 = <QuestionDropdownModel>survey.getQuestionByName("q1");
    const state1 = q1.dropdownRenderState;
    expect(state1.ariaInputExpanded, "q1 closed").toBe("false");
    const model1 = q1.dropdownListModel;
    model1.popupModel.isVisible = true;
    expect(state1.ariaInputExpanded, "q1 opened").toBe("true");
    expect(state1.ariaQuestionExpanded, "q1 has the input role").toBeUndefined();
    model1.keyHandler({ keyCode: 40, preventDefault: () => { }, stopPropagation: () => { } });
    const list = model1.popupModel.contentComponentData.model as ListModel;
    expect(!!state1.ariaInputActivedescendant, "q1 active descendant is set").toBe(true);
    expect(state1.ariaInputActivedescendant, "q1 active descendant").toBe(list.focusedItem.elementId);
    model1.inputStringRendered = "it";
    expect(state1.inputStringRendered, "q1 input string").toBe("it");
    expect(state1.hintString, "q1 hint string").toBe("item1");
    expect(state1.showHintString, "q1 show hint string").toBe(true);
    expect(state1.showHintPrefix, "q1 show hint prefix").toBe(false);
    expect(state1.hintStringSuffix, "q1 hint suffix").toBe("em1");

    const q2 = <QuestionDropdownModel>survey.getQuestionByName("q2");
    const state2 = q2.dropdownRenderState;
    expect(state2.ariaQuestionExpanded, "q2 closed").toBe("false");
    q2.dropdownListModel.popupModel.isVisible = true;
    expect(state2.ariaQuestionExpanded, "q2 opened").toBe("true");
    expect(state2.ariaInputExpanded, "q2 has no input role").toBeUndefined();

    const q3 = <QuestionDropdownModel>survey.getQuestionByName("q3");
    const state3 = q3.dropdownRenderState;
    expect(state3.canShowSelectedItem, "q3 not focused").toBe(true);
    expect(q3.showSelectedItemLocText, "q3 shows the selected item").toBe(true);
    expect(hasModel(q3), "q3 has no model").toBe(false);
    q3.onFocus({});
    expect(hasModel(q3), "q3 focus creates the model").toBe(true);
    expect(state3.focused, "q3 focused").toBe(true);
    expect(state3.canShowSelectedItem, "q3 focused, searchable").toBe(false);
    expect(q3.showSelectedItemLocText, "q3 focused").toBe(false);
  });

  test("Button group in dropdown mode creates the model on focus, Issue#9014", () => {
    const survey = new SurveyModel({ elements: [{ type: "buttongroup", name: "q1", choices }, { type: "buttongroup", name: "q2", choices }] });
    const q1 = <QuestionButtonGroupModel>survey.getQuestionByName("q1");
    q1.renderAs = "dropdown";
    expect(hasModel(q1), "no model in dropdown mode").toBe(false);
    q1.onFocus({});
    expect(hasModel(q1), "focus creates the model").toBe(true);
    const model = q1.dropdownListModel;
    expect(model.focused, "model is focused").toBe(true);
    const event = (keyCode: number) => ({ keyCode, preventDefault: () => { }, stopPropagation: () => { } });
    model.keyHandler(event(40));
    expect(model.popupModel.isVisible, "ArrowDown opens the popup").toBe(true);
    model.keyHandler(event(13));
    expect(q1.value, "Enter selects the focused item").toBe("item1");
    expect(model.popupModel.isVisible, "Enter closes the popup").toBe(false);

    const q2 = <QuestionButtonGroupModel>survey.getQuestionByName("q2");
    q2.onFocus({});
    expect(hasModel(q2), "focus outside dropdown mode creates nothing").toBe(false);
  });

  test("Switching to the compact renderer creates the model for an editable button group only, Issue#9014", () => {
    const json = { elements: [{ type: "buttongroup", name: "q1", choices }] };
    const survey = new SurveyModel(json);
    const question = <QuestionButtonGroupModel>survey.getQuestionByName("q1");
    question["processResponsiveness"](600, 500);
    expect(question.renderAs, "editable, compact").toBe("dropdown");
    expect(hasModel(question), "editable, compact: the popup is mounted").toBe(true);

    const designSurvey = new SurveyModel();
    designSurvey.setDesignMode(true);
    designSurvey.fromJSON(json);
    const designQuestion = <QuestionButtonGroupModel>designSurvey.getQuestionByName("q1");
    designQuestion["processResponsiveness"](600, 500);
    expect(designQuestion.renderAs, "design, compact").toBe("dropdown");
    expect(hasModel(designQuestion), "design, compact: no popup").toBe(false);
  });
  test("A rendered control that becomes editable creates the model before the next render, Issue#9014", () => {
    const survey = new SurveyModel({ mode: "display", elements: [{ type: "dropdown", name: "q1", choices }, { type: "tagbox", name: "q2", choices }] });
    const q1 = <QuestionDropdownModel>survey.getQuestionByName("q1");
    const q2 = <QuestionTagboxModel>survey.getQuestionByName("q2");
    q1.dropdownRenderState.ariaQuestionRole;
    survey.mode = "edit";
    expect(hasModel(q1), "rendered, editable").toBe(true);
    expect(hasModel(q2), "not rendered").toBe(false);
    survey.mode = "display";
    expect(hasModel(q2), "not rendered, display").toBe(false);
  });

  test("Button group dropdownListModel is a lazy property, Issue#9014", () => {
    const survey = new SurveyModel({ elements: [{ type: "buttongroup", name: "q1", choices, defaultValue: "item2" }] });
    const question = <QuestionButtonGroupModel>survey.getQuestionByName("q1");
    expect(question.dropdownListModel, "default mode never creates it").toBeFalsy();
    question.renderAs = "dropdown";
    const _values = [question.displayValue, question.readOnlyText, question.cssClasses, question.getControlClass(), question.showSelectedItemLocText];
    expect(hasModel(question), "dropdown mode, not created by the renderAs switch and reads").toBe(false);
    const model = question.dropdownListModel;
    expect(!!model, "dropdown mode, created on the first access").toBe(true);
    expect(question.dropdownListModel, "the same instance on the next access").toBe(model);
    question.dispose();
    expect(model.isDisposed, "disposed with the question").toBe(true);
    expect(question.dropdownListModel, "not re-created after dispose").toBeFalsy();
  });
  test("Editor buttons work without a model, Issue#9014", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "dropdown", name: "q1", choices },
        { type: "dropdown", name: "q2", choices, renderAs: "select" }
      ]
    });
    const q1 = <QuestionDropdownModel>survey.getQuestionByName("q1");
    const buttons = q1.dropdownRenderState.editorButtons;
    expect(buttons, "the render state returns the question's container").toBe(q1.dropdownEditorButtons);
    const clear = buttons.getActionById("clear");
    const chevron = buttons.getActionById("chevron");
    expect(clear.title, "clear title").toBe("Clear");
    expect(chevron.title, "chevron title").toBe("Select");
    expect(clear.visible, "empty").toBe(false);
    q1.value = "item1";
    expect(clear.visible, "has value").toBe(true);
    q1.allowClear = false;
    expect(clear.visible, "allowClear is false").toBe(false);
    q1.allowClear = true;
    expect(clear.visible, "allowClear is true").toBe(true);
    expect(hasModel(q1), "no model yet").toBe(false);
    q1.readOnly = true;
    expect(clear.visible, "readOnly, clear visible").toBe(false);
    expect(clear.enabled, "readOnly, clear enabled").toBe(false);
    expect(chevron.enabled, "readOnly, chevron enabled").toBe(false);
    q1.readOnly = false;
    expect(clear.visible, "editable, clear visible").toBe(true);
    expect(chevron.enabled, "editable, chevron enabled").toBe(true);
    survey.mode = "display";
    expect(clear.visible, "display mode, clear visible").toBe(false);
    expect(clear.enabled, "display mode, clear enabled").toBe(false);
    expect(chevron.enabled, "display mode, chevron enabled").toBe(false);
    survey.mode = "edit";
    expect(clear.visible, "edit mode, clear visible").toBe(true);
    expect(clear.enabled, "edit mode, clear enabled").toBe(true);
    expect(chevron.enabled, "edit mode, chevron enabled").toBe(true);
    expect(hasModel(q1), "the rendered control became editable").toBe(true);

    clear.action();
    expect(q1.isEmpty(), "clear clears the value").toBe(true);
    expect(q1.dropdownListModel.editorButtons, "the model returns the question's container").toBe(buttons);
    q1.dropdownListModel.popupModel.isVisible = true;
    expect(chevron.popupActive, "popup is opened").toBe(true);
    q1.dropdownListModel.popupModel.isVisible = false;
    expect(chevron.popupActive, "popup is closed").toBe(false);

    const clearSurvey = new SurveyModel({ elements: [{ type: "dropdown", name: "q1", choices, defaultValue: "item2" }] });
    const clearQuestion = <QuestionDropdownModel>clearSurvey.getQuestionByName("q1");
    clearQuestion.dropdownEditorButtons.getActionById("clear").action();
    expect(hasModel(clearQuestion), "clear creates the model").toBe(true);
    expect(clearQuestion.isEmpty(), "clear clears the value").toBe(true);

    const q2 = <QuestionDropdownModel>survey.getQuestionByName("q2");
    const selectChevron = q2.inputActionBar.getActionById("chevron");
    expect(q2.locSelectCaption, "the question has no locSelectCaption").toBeUndefined();
    expect(selectChevron.locTitle.localizationName, "select-mode chevron has no localized title").toBeFalsy();
    expect(selectChevron.title, "select-mode chevron has no title").toBeFalsy();

    const forcedSurvey = new SurveyModel({ elements: [{ type: "tagbox", name: "q1", choices }] });
    const forcedQuestion = <QuestionTagboxModel>forcedSurvey.getQuestionByName("q1");
    forcedQuestion.forceIsInputReadOnly = true;
    const forcedChevron = forcedQuestion.dropdownEditorButtons.getActionById("chevron");
    expect(forcedChevron.enabled, "forceIsInputReadOnly is true").toBe(false);
    forcedQuestion.forceIsInputReadOnly = undefined;
    expect(forcedChevron.enabled, "forceIsInputReadOnly is reset").toBe(true);
    forcedSurvey.mode = "display";
    expect(forcedChevron.enabled, "forceIsInputReadOnly is reset, display mode").toBe(false);

    const designSurvey = new SurveyModel();
    designSurvey.setDesignMode(true);
    designSurvey.fromJSON({ elements: [{ type: "dropdown", name: "q1", choices }] });
    const designChevron = (<QuestionDropdownModel>designSurvey.getQuestionByName("q1")).dropdownEditorButtons.getActionById("chevron");
    expect(designChevron.enabled, "design mode, chevron enabled").toBe(false);
    expect(designChevron.visible, "design mode, chevron visible").toBe(true);

    const previewSurvey = new SurveyModel({ showPreviewBeforeComplete: true, elements: [{ type: "dropdown", name: "q1", choices }] });
    const previewQuestion = <QuestionDropdownModel>previewSurvey.getQuestionByName("q1");
    const previewChevron = previewQuestion.dropdownEditorButtons.getActionById("chevron");
    expect(previewChevron.visible, "edit mode, chevron visible").toBe(true);
    previewSurvey.showPreview();
    expect(previewSurvey.state, "survey is in preview").toBe("preview");
    expect(previewChevron.visible, "preview, chevron visible").toBe(false);
  });

  test("Captions keep working through DropdownListModel, Issue#9014", () => {
    const survey = new SurveyModel({ elements: [{ type: "tagbox", name: "q1", choices }] });
    const q1 = <QuestionTagboxModel>survey.getQuestionByName("q1");
    const model = q1.dropdownListModel;
    expect(model.selectCaption, "selectCaption").toBe("Select");
    expect(model.clearCaption, "clearCaption").toBe("Clear");
    expect(model.locSelectCaption, "locSelectCaption is the question's string").toBe(q1.getDropdownLocCaption("selectCaption"));
    model.clearCaption = "Remove";
    expect(model.editorButtons.getActionById("clear").title, "clear title is changed").toBe("Remove");
  });

  test("updateItems recalculates the popup position when choices change while it is open", () => {
    vi.useFakeTimers();
    try {
      const survey = new SurveyModel({
        elements: [{
          type: "dropdown",
          name: "q1",
          choices: ["item1", "item2"]
        }]
      });
      const question = <QuestionDropdownModel>survey.getQuestionByName("q1");
      const dropdownListModel = question.dropdownListModel;
      const popup = dropdownListModel.popupModel;
      const list = dropdownListModel.listModel;
      const log: Array<boolean> = [];
      popup.onRecalculatePosition.add((_, options: { isResetHeight: boolean }) => log.push(options.isResetHeight));

      question.choices = ["item1", "item2", "item3"];
      vi.advanceTimersByTime(10);
      expect(log, "a closed popup is not remeasured").toEqual([]);
      expect(list.actions.map(item => (item as ItemValue).value), "items are still refreshed while closed").toEqual(["item1", "item2", "item3"]);

      popup.show();
      question.choices = ["item1", "item2", "item3", "item4"];
      expect(log, "remeasure waits until the new items are rendered").toEqual([]);
      expect(list.actions.map(item => (item as ItemValue).value), "items are updated immediately").toEqual(["item1", "item2", "item3", "item4"]);
      vi.advanceTimersByTime(10);
      expect(log, "an open popup is remeasured and its height is reset").toEqual([true]);
    } finally {
      vi.useRealTimers();
    }
  });

  const createLazyLoadSurvey = (type: string, isAsync = false): SurveyModel => {
    const survey = new SurveyModel({ elements: [{ type: type, name: "q1", choicesLazyLoadEnabled: true }] });
    survey.onChoicesLazyLoad.add((_, options) => {
      const all: Array<string> = [];
      for (let i = 0; i < 100; i++) all.push("item" + i);
      const answer = () => options.setItems(all.slice(options.skip, options.skip + options.take), all.length);
      if (isAsync) setTimeout(answer, 0); else answer();
    });
    return survey;
  };

  test("A lazy page loaded while the popup is open re-measures it once, without resetting its height after the first page", () => {
    vi.useFakeTimers();
    try {
      ["dropdown", "tagbox"].forEach(questionType => [false, true].forEach(isAsync => {
        const label = questionType + (isAsync ? ", async answer" : ", sync answer");
        const survey = createLazyLoadSurvey(questionType, isAsync);
        const question = <QuestionDropdownModel>survey.getQuestionByName("q1");
        const dropdownListModel = question.dropdownListModel;
        const popup = dropdownListModel.popupModel;
        const log: Array<boolean> = [];
        popup.onRecalculatePosition.add((_, options: { isResetHeight: boolean }) => log.push(options.isResetHeight));

        popup.show();
        vi.advanceTimersByTime(10);
        expect(question.choices.length, label + ": page 1 is loaded").toBe(25);
        expect(log, label + ": page 1 is measured once with a reset height").toEqual([true]);

        log.length = 0;
        dropdownListModel.loadQuestionChoices();
        vi.advanceTimersByTime(10);
        expect(question.choices.length, label + ": page 2 is loaded").toBe(50);
        expect(log, label + ": page 2 is measured once, its height is kept").toEqual([false]);

        log.length = 0;
        dropdownListModel.loadQuestionChoices();
        vi.advanceTimersByTime(10);
        expect(question.choices.length, label + ": page 3 is loaded").toBe(75);
        expect(log, label + ": page 3 is measured once, its height is kept").toEqual([false]);
      }));
    } finally {
      vi.useRealTimers();
    }
  });

  test("Choices changed from outside while the popup is open re-measure it with a reset height, lazy loading too", () => {
    vi.useFakeTimers();
    try {
      ["dropdown", "tagbox"].forEach(type => {
        const survey = createLazyLoadSurvey(type);
        const question = <QuestionDropdownModel>survey.getQuestionByName("q1");
        const popup = question.dropdownListModel.popupModel;
        const log: Array<boolean> = [];
        popup.show();
        vi.advanceTimersByTime(10);
        popup.onRecalculatePosition.add((_, options: { isResetHeight: boolean }) => log.push(options.isResetHeight));

        question.choices = ["a", "b", "c"];
        vi.advanceTimersByTime(10);
        expect(log, type + ": an open popup is remeasured and its height is reset").toEqual([true]);
      });
    } finally {
      vi.useRealTimers();
    }
  });

  test("A lazy page loaded with a custom choice in the list keeps the popup height after the first page", () => {
    vi.useFakeTimers();
    try {
      ["dropdown", "tagbox"].forEach(type => {
        const survey = new SurveyModel({ elements: [{ type: type, name: "q1", choicesLazyLoadEnabled: true, allowCustomChoices: true }] });
        survey.onChoicesLazyLoad.add((_, options) => {
          const all: Array<string> = [];
          for (let i = 0; i < 100; i++) all.push((options.filter || "item") + i);
          options.setItems(all.slice(options.skip, options.skip + options.take), all.length);
        });
        const question = <QuestionDropdownModel>survey.getQuestionByName("q1");
        const dropdownListModel = question.dropdownListModel;
        const popup = dropdownListModel.popupModel;
        const log: Array<boolean> = [];
        popup.onRecalculatePosition.add((_, options: { isResetHeight: boolean }) => log.push(options.isResetHeight));

        dropdownListModel.inputStringRendered = "zzz";
        vi.advanceTimersByTime(10);
        expect(popup.isVisible, type + ": typing opens the popup").toBe(true);
        expect(dropdownListModel.customItemValue.visible, type + ": no loaded item matches, the custom item is shown").toBe(true);
        expect(log.length > 0 && log.every(isReset => isReset), type + ": page 1 is measured with a reset height").toBe(true);

        [50, 75].forEach(count => {
          log.length = 0;
          dropdownListModel.loadQuestionChoices();
          vi.advanceTimersByTime(10);
          expect(question.choices.length, type + ": the next page is loaded").toBe(count);
          expect(dropdownListModel.customItemValue.visible, type + ": the custom item stays").toBe(true);
          expect(log, type + ": the next page is measured once, its height is kept").toEqual([false]);
        });
      });
    } finally {
      vi.useRealTimers();
    }
  });

  test("Disposing the question disposes the editor buttons and the model, Issue#9014", () => {
    const survey = new SurveyModel({ elements: [{ type: "dropdown", name: "q1", choices }, { type: "tagbox", name: "q2", choices }] });
    const q1 = <QuestionDropdownModel>survey.getQuestionByName("q1");
    const buttons1 = q1.dropdownEditorButtons;
    q1.dispose();
    expect(buttons1.isDisposed, "q1, buttons are disposed").toBe(true);
    expect(hasModel(q1), "q1, no model is created on dispose").toBe(false);

    const q2 = <QuestionTagboxModel>survey.getQuestionByName("q2");
    const buttons2 = q2.dropdownEditorButtons;
    const model2 = q2.dropdownListModel;
    q2.dispose();
    expect(buttons2.isDisposed, "q2, buttons are disposed").toBe(true);
    expect(model2.isDisposed, "q2, model is disposed").toBe(true);
    expect(hasModel(q2), "q2, model is released").toBe(false);
  });
});
