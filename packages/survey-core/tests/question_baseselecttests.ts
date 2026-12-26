import { SurveyModel } from "../src/survey";
import { ChoiceItem, QuestionSelectBase } from "../src/question_baseselect";
import { settings } from "../src/settings";
import { QuestionRadiogroupModel } from "../src/question_radiogroup";
import { getCheckboxItemFields, QuestionCheckboxModel } from "../src/question_checkbox";
import { QuestionDropdownModel } from "../src/question_dropdown";
import { QuestionTagboxModel } from "../src/question_tagbox";
import { QuestionImagePickerModel } from "../src/question_imagepicker";
import { Serializer } from "../src/jsonobject";
import { QuestionPanelDynamicModel } from "../src/question_paneldynamic";
import { defaultCss } from "../src/defaultCss/defaultCss";
import { IAction } from "../src/actions/action";
import { surveyLocalization } from "../src/surveyStrings";
import { Base } from "../src/base";
import { QuestionMatrixDynamicModel } from "../src/question_matrixdynamic";
import { ItemValue } from "../src/itemvalue";
import { SurveyElement } from "../src/survey-element";
import { FunctionFactory } from "../src/functionsfactory";

import { DragDropChoices } from "../src/dragdrop/choices";

import { describe, test, expect, vi, beforeEach, afterEach } from "vitest";
import { PanelModel } from "../src/panel";
describe("baseselect", () => {
  function getValuesInColumns(question: QuestionSelectBase) {
    return question.columns.map((column) => column.map((choice) => choice.id));
  }
  // Several tests set settings.itemFlowDirection (showItemsInOrder is its alias).
  let savedItemFlowDirection: string;
  beforeEach(() => {
    savedItemFlowDirection = settings.itemFlowDirection;
  });
  afterEach(() => {
    settings.itemFlowDirection = savedItemFlowDirection;
  });

  test("Check QuestionSelectBase columns property", () => {
    const json = {
      elements: [
        {
          type: "checkbox",
          name: "Question 1",
          choices: ["Item1", "Item2", "Item3", "Item4", "Item5"],
          colCount: 3,
        },
      ],
    };
    const survey = new SurveyModel(json);

    settings.itemFlowDirection = "row";
    const question = <QuestionSelectBase>survey.getAllQuestions()[0];
    let columns = getValuesInColumns(question);
    expect(columns, "check itemFlowDirection row").toEqual([["Item1", "Item4"], ["Item2", "Item5"], ["Item3"]]);
    settings.itemFlowDirection = "column";
    columns = getValuesInColumns(question);
    expect(columns, "check itemFlowDirection column").toEqual([["Item1", "Item2"], ["Item3", "Item4"], ["Item5"]]);
  });
  test("Check QuestionSelectBase columns property and creator V2", () => {
    var json = {
      elements: [
        {
          type: "checkbox",
          name: "Question 1",
          colCount: 2,
        },
      ],
    };

    var survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON(json);
    const question = <QuestionSelectBase>survey.getAllQuestions()[0];
    let columns = getValuesInColumns(question);
    expect(columns, "one column").toEqual([[], []]);
    let headItems = question.headItems.map((item) => item.id);
    let footItems = question.footItems.map((item) => item.id);

    expect(headItems, "check head items").toEqual(["selectall"]);
    expect(footItems, "check foot items").toEqual(["newitem", "none", "other"]);
  });

  test("Check QuestionSelectBase head and foot items property", () => {
    var json = {
      elements: [
        {
          type: "checkbox",
          name: "Question 1",
          choices: ["Item1", "Item2", "Item3", "Item4", "Item5"],
          colCount: 3,
        },
      ],
    };
    var survey = new SurveyModel(json);

    var question = <QuestionSelectBase>survey.getAllQuestions()[0];
    expect(question.hasHeadItems).toBeFalsy();
    expect(question.hasFootItems).toBeFalsy();

    settings.itemFlowDirection = "column";
    let columns = getValuesInColumns(question);
    expect(columns, "check itemFlowDirection col - runtime").toEqual([["Item1", "Item2"], ["Item3", "Item4"], ["Item5"]]);

    survey.setDesignMode(true);

    (<any>question).updateVisibleChoices();
    expect(question.hasHeadItems).toBeTruthy();
    expect(question.hasFootItems).toBeTruthy();
    columns = getValuesInColumns(question);
    expect(columns, "check itemFlowDirection col - design").toEqual([["Item1", "Item2"], ["Item3", "Item4"], ["Item5"]]);
    let headItems = question.headItems.map((item) => item.id);
    let footItems = question.footItems.map((item) => item.id);

    expect(headItems, "check head items").toEqual(["selectall"]);
    expect(footItems, "check foot items").toEqual(["newitem", "none", "other"]);
    settings.itemFlowDirection = "row";
  });

  test("Check QuestionSelectBase head and foot items property vs refuse and dontknow properties", () => {
    const refuseProp = Serializer.findProperty("selectbase", "showRefuseItem");
    const dontKnowProp = Serializer.findProperty("selectbase", "showDontKnowItem");
    refuseProp.visible = true;
    dontKnowProp.visible = true;
    const json = {
      elements: [
        {
          type: "checkbox",
          name: "Question 1",
          choices: ["Item1", "Item2", "Item3", "Item4", "Item5"],
          colCount: 3,
        },
      ],
    };
    const survey = new SurveyModel(json);

    var question = <QuestionSelectBase>survey.getAllQuestions()[0];
    expect(question.hasHeadItems).toBeFalsy();
    expect(question.hasFootItems).toBeFalsy();

    settings.itemFlowDirection = "column";
    let columns = getValuesInColumns(question);
    expect(columns, "check itemFlowDirection col - runtime").toEqual([["Item1", "Item2"], ["Item3", "Item4"], ["Item5"]]);

    survey.setDesignMode(true);

    (<any>question).updateVisibleChoices();
    expect(question.hasHeadItems).toBeTruthy();
    expect(question.hasFootItems).toBeTruthy();
    columns = getValuesInColumns(question);
    expect(columns, "check itemFlowDirection col - design").toEqual([["Item1", "Item2"], ["Item3", "Item4"], ["Item5"]]);
    let headItems = question.headItems.map((item) => item.id);
    let footItems = question.footItems.map((item) => item.id);

    expect(headItems, "check head items").toEqual(["selectall"]);
    expect(footItems, "check foot items").toEqual(["newitem", "none", "refused", "dontknow", "other"]);
    settings.itemFlowDirection = "row";
    refuseProp.visible = false;
    dontKnowProp.visible = false;
  });

  test("Check QuestionSelectBase and separateSpecialChoices option", () => {
    var json = {
      elements: [
        {
          type: "checkbox",
          name: "Question 1",
          choices: ["Item1", "Item2"],
          showOtherItem: true,
          showSelectAllItem: true,
          showNoneItem: true,
          colCount: 2
        },
      ],
    };
    var survey = new SurveyModel(json);

    var question = <QuestionSelectBase>survey.getAllQuestions()[0];
    question.separateSpecialChoices = false;
    expect(question.hasHeadItems).toBeFalsy();
    expect(question.hasFootItems).toBeFalsy();

    // The expected columns below are the row layout.
    settings.itemFlowDirection = "row";
    let columns = getValuesInColumns(question);
    settings.itemFlowDirection = "column";
    expect(columns, "check columns with no separateSpecialChoices").toEqual([["selectall", "Item2", "other"], ["Item1", "none"]]);

    question.separateSpecialChoices = true;
    expect(question.hasHeadItems).toBeTruthy();
    expect(question.hasFootItems).toBeTruthy();

    columns = getValuesInColumns(question);
    expect(columns, "check columns with separateSpecialChoices").toEqual([["Item1"], ["Item2"]]);
    let headItems = question.headItems.map((item) => item.id);
    let footItems = question.footItems.map((item) => item.id);

    expect(headItems, "check head items").toEqual(["selectall"]);
    expect(footItems, "check foot items").toEqual(["none", "other"]);
    settings.itemFlowDirection = "row";
  });
  test("settings.noneItemValue", () => {
    settings.noneItemValue = "n/a";
    const json = {
      elements: [
        { name: "q1", type: "dropdown", choices: [1, 2, 3], showNoneItem: true },
        { name: "q1", type: "checkbox", choices: [1, 2, 3], showNoneItem: true }
      ],
    };
    const survey = new SurveyModel(json);
    const q1 = <QuestionSelectBase>survey.getAllQuestions()[0];
    q1.value = "n/a";
    expect(q1.isNoneSelected, "dropdown none is selected").toBe(true);
    const q2 = <QuestionSelectBase>survey.getAllQuestions()[1];
    q2.value = ["n/a"];
    expect(q2.isNoneSelected, "checkbox none is selected").toBe(true);
    settings.noneItemValue = "none";
  });

  test("Set choicesByUrl for checkbox", () => {
    var json = {
      elements: [
        {
          type: "checkbox",
          name: "q1",
          choicesByUrl: {
            path: "path1",
            valueName: "val1",
          },
        },
        {
          type: "checkbox",
          name: "q2",
          choicesByUrl: {
            path: "path2",
            titleName: "title1",
          },
        },
      ],
    };
    var survey = new SurveyModel(json);
    var q1 = <QuestionSelectBase>survey.getQuestionByName("q1");
    var q2 = <QuestionSelectBase>survey.getQuestionByName("q2");
    q2.choicesByUrl = q1.choicesByUrl;
    expect(q2.choicesByUrl.path, "path set correctly").toBe("path1");
    expect(q2.choicesByUrl.valueName, "valueName set correctly").toBe("val1");
    expect(q2.choicesByUrl.titleName, "titleName is cleard").toBe("");
  });
  test("Bind two checkboxes by valueName, Bug#10344", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "q1",
          valueName: "data",
          choices: ["a"]
        },
        {
          type: "checkbox",
          name: "q2",
          valueName: "data",
          choices: ["b"]
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const q2 = <QuestionCheckboxModel>survey.getQuestionByName("q2");
    q1.clickItemHandler(q1.choices[0], true);
    expect(survey.data, "check q1").toEqual({ data: ["a"] });
    q2.clickItemHandler(q2.choices[0], true);
    expect(survey.data, "check q2").toEqual({ data: ["a", "b"] });
    expect([...(q1.value)], "q1 value is correct").toEqual(["a", "b"]);
    expect([...(q2.value)], "q2 value is correct").toEqual(["a", "b"]);
    expect(q1.isItemSelected(q1.choices[0]), "q1 item is selected").toBe(true);
    expect(q2.isItemSelected(q2.choices[0]), "q2 item is selected").toBe(true);
  });
  test("Bind two checkboxes by valueName & storeOthersAsComment= false, Bug#10344", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "q1",
          valueName: "data",
          choices: ["a"]
        },
        {
          type: "checkbox",
          name: "q2",
          valueName: "data",
          choices: ["b"]
        },
      ],
      storeOthersAsComment: false
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const q2 = <QuestionCheckboxModel>survey.getQuestionByName("q2");
    q1.clickItemHandler(q1.choices[0], true);
    expect(survey.data, "check q1").toEqual({ data: ["a"] });
    q2.clickItemHandler(q2.choices[0], true);
    expect(survey.data, "check q2").toEqual({ data: ["a", "b"] });
    expect([...(q1.value)], "q1 value is correct").toEqual(["a", "b"]);
    expect([...(q2.value)], "q2 value is correct").toEqual(["a", "b"]);
    expect(q1.isItemSelected(q1.choices[0]), "q1 item is selected").toBe(true);
    expect(q2.isItemSelected(q2.choices[0]), "q2 item is selected").toBe(true);
  });
  test("check allowhover class in design mode", () => {
    var json = {
      elements: [
        {
          type: "checkbox",
          name: "q1",
          choices: ["Item 1"],
        },
      ],
    };
    const survey = new SurveyModel(json);
    const q1 = <QuestionSelectBase>survey.getQuestionByName("q1");
    q1.cssClasses.itemHover = "sv_q_checkbox_hover";
    const item = q1.visibleChoices[0];
    expect(q1.getItemClass(item).indexOf("sv_q_checkbox_hover") != -1).toBeTruthy();
    survey.setDesignMode(true);
    expect(q1.getItemClass(item).indexOf("sv_q_checkbox_hover") == -1).toBeTruthy();
  });
  test("check item value type", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "dropdown",
          name: "q1",
          choices: ["Item 1"],
        },
        {
          type: "imagepicker",
          name: "q2",
          choices: ["Item 1"],
        },
        {
          type: "buttongroup",
          name: "q3",
          choices: ["Item 1"],
        },
      ],
    });
    const q1 = <QuestionSelectBase>survey.getQuestionByName("q1");
    const q2 = <QuestionSelectBase>survey.getQuestionByName("q2");
    const q3 = <QuestionSelectBase>survey.getQuestionByName("q3");
    expect(q1.choices[0].getType(), "load dropdown").toBe("choiceitem");
    expect(q1.choices[0].value, "load dropdown, value").toBe("Item 1");
    expect(q2.choices[0].getType(), "load imagepicker").toBe("imageitemvalue");
    expect(q2.choices[0].value, "load imagepicker value").toBe("Item 1");
    expect(q3.choices[0].getType(), "load buttongroup").toBe("buttongroupitemvalue");
    expect(q3.choices[0].value, "load buttongroup value").toBe("Item 1");
    expect(q1.createItemValue(1).getType(), "create dropdown item").toBe("choiceitem");
    expect(q1.createItemValue(1).value, "create dropdown, value").toBe(1);
    expect(q2.createItemValue(1).getType(), "create imagepicker item").toBe("imageitemvalue");
    expect(q2.createItemValue(1).value, "create imagepicker, value").toBe(1);
    expect(q3.createItemValue(1).getType(), "create buttongroup item").toBe("buttongroupitemvalue");
    expect(q3.createItemValue(1).value, "create buttongroup, value").toBe(1);
  });

  test("check item locstring owner and name", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "radiogroup",
          name: "q1",
          choices: ["Item 1"],
        }]
    });

    var question = survey.getQuestionByName("q1") as any;
    expect(question.locTitle.owner.getType(), "Owner for radio question title is radiogroup").toBe("radiogroup");
    expect(question.locTitle.name, "Name for radio question title is title").toBe("title");
    var itemValue = (question.choices[0]);
    expect(itemValue.locText.owner.getType(), "Owner for radio question item text is itemvalue").toBe("choiceitem");
    expect(itemValue.locText.name, "Name for radio question item text is text").toBe("text");
  });

  test("check onShowingChoiceItem event", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "radiogroup",
          name: "q1",
          choices: [{ value: "Item1", visibleIf: "1 = 2" }, "Item2", "Item3"],
          showNoneItem: true,
          showOtherItem: true
        }]
    });

    const question = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    expect(question.visibleChoices.length).toBe(4);
    expect(question.visibleChoices[0].value).toBe("Item2");
    expect(question.visibleChoices[1].value).toBe("Item3");
    expect(question.visibleChoices[2].value).toBe("none");
    expect(question.visibleChoices[3].value).toBe("other");

    survey.onShowingChoiceItem.add((sender, options) => {
      if (options.question.name !== "q1") return;
      options.visible = ["Item1", "Item2"].indexOf(options.item.value) > -1;
    });

    expect(question.visibleChoices.length).toBe(2);
    expect(question.visibleChoices[0].value).toBe("Item1");
    expect(question.visibleChoices[1].value).toBe("Item2");
  });
  test("check onShowingChoiceItem event & showRefuseItem & showDontKnowItem", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "radiogroup",
          name: "q1",
          choices: [{ value: "Item1", visibleIf: "1 = 2" }, "Item2", "Item3"],
          showNoneItem: true,
          showRefuseItem: true,
          showDontKnowItem: true,
          showOtherItem: true
        }]
    });

    const question = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    expect(question.visibleChoices.length).toBe(6);
    expect(question.visibleChoices[0].value).toBe("Item2");
    expect(question.visibleChoices[1].value).toBe("Item3");
    expect(question.visibleChoices[2].value).toBe("none");
    expect(question.visibleChoices[3].value).toBe("refused");
    expect(question.visibleChoices[4].value).toBe("dontknow");
    expect(question.visibleChoices[5].value).toBe("other");

    survey.onShowingChoiceItem.add((sender, options) => {
      if (options.question.name !== "q1") return;
      options.visible = ["Item1", "Item2"].indexOf(options.item.value) > -1;
    });

    expect(question.visibleChoices.length).toBe(2);
    expect(question.visibleChoices[0].value).toBe("Item1");
    expect(question.visibleChoices[1].value).toBe("Item2");
  });

  test("check focus comment of other select", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "q1",
          showOtherItem: true,
          choices: ["item1"]
        }
      ]
    });
    let counter = 0;
    const q = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    q["focusOtherComment"] = () => {
      counter++;
    };
    expect(counter).toBe(0);
    q.selectItem(q.otherItem, true);
    expect(counter).toBe(1);
    q.value = ["other", "item1"];
    q.selectItem(q.choices[0], true);
    expect(counter).toBe(1);
    q.selectItem(q.otherItem, false);
    expect(counter).toBe(1);
    q.selectItem(q.otherItem, true);
    expect([...(q.value)], "other is selected in question value").toEqual(["item1", "other"]);
    expect(counter).toBe(2);
  });
  test("Do not focus element on setting defaultValue & on setting value to survey.data, Bug#9700", () => {
    const oldFunc = SurveyElement.FocusElement;
    let counter = 0;
    SurveyElement.FocusElement = function (elId: string): boolean {
      counter ++;
      return true;
    };

    let survey = new SurveyModel({
      elements: [
        {
          "type": "checkbox",
          "name": "q1",
          "defaultValue": ["Item 2", "Some other value"],
          "choices": ["Item 1", "Item 2", "Item 3"],
          "showOtherItem": true
        }
      ]
    });
    expect(counter, "Do not focus element on setting defaultValue").toBe(0);
    survey = new SurveyModel({
      elements: [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": ["Item 1", "Item 2", "Item 3"],
          "showOtherItem": true
        }
      ]
    });
    survey.data = { q1: ["Item 1", "other"] };
    expect(counter, "Do not focus element on setting survey.data").toBe(0);
    const question = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    question.value = ["Item 1"];
    question.selectItem(question.otherItem, true);
    expect([...(question.value)], "question value is correct").toEqual(["Item 1", "other"]);
    expect(counter, "Focus on setting the question value").toBe(1);
    SurveyElement.FocusElement = oldFunc;
  });

  test("check separateSpecialChoices property visibility", () => {
    expect(Serializer.findProperty("selectbase", "separateSpecialChoices").visible).toBeFalsy();
    expect(Serializer.findProperty("checkbox", "separateSpecialChoices").visible).toBeTruthy();
    expect(Serializer.findProperty("radiogroup", "separateSpecialChoices").visible).toBeTruthy();
    expect(Serializer.findProperty("imagepicker", "separateSpecialChoices").visible).toBeFalsy();
    expect(Serializer.findProperty("dropdown", "separateSpecialChoices").visible).toBeFalsy();
  });
  test("Apply choice visibleIf correctly on setting survey.data", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "q1",
          choices: ["apple", "banana", "orange"],
        },
        {
          type: "radiogroup",
          name: "q2",
          choices: [
            "item1",
            {
              value: "item2",
              visibleIf: "{q1} = ['apple']",
            },
            "item3",
          ],
          showOtherItem: true,
        },
      ],
    });
    survey.data = {
      q2: "item2",
      q1: ["apple"],
    };
    const q = <QuestionRadiogroupModel>survey.getQuestionByName("q2");
    expect(q.value, "Other is not selected").not.toBe(q.otherItem.value);
    expect(q.value, "item2 is selected").toBe("item2");
  });
  const otherOnLoadJson = (useChoicesVisibleIf: boolean = false): any => ({
    elements: [
      { type: "checkbox", name: "q1", choices: ["apple", "banana"] },
      useChoicesVisibleIf ?
        { type: "radiogroup", name: "q2", showOtherItem: true, choices: ["item1", "item2", "item3"],
          choicesVisibleIf: "{item} != 'item2' or {q1} contains 'apple'" } :
        { type: "radiogroup", name: "q2", showOtherItem: true,
          choices: ["item1", { value: "item2", visibleIf: "{q1} = ['apple']" }, "item3"] }
    ]
  });
  const loadOtherOnLoadData = (survey: SurveyModel, mode: string, data: any): void => {
    if (mode === "data") {
      survey.data = data;
    } else {
      survey.mergeData(data);
    }
  };
  const expectChoiceValueWithoutOther = (survey: SurveyModel, value: any): void => {
    const q2 = <QuestionRadiogroupModel>survey.getQuestionByName("q2");
    expect(q2.value, "value").toBe(value);
    expect(q2.isOtherSelected, "isOtherSelected").toBe(false);
    expect(q2.comment, "comment").toBe("");
    expect(Object.keys(survey.data), "no q2-Comment in survey.data").not.toContain("q2-Comment");
  };
  test.each(["data", "merge"])("A loaded value matching a choice shown by a condition does not become other text, %s", (mode) => {
    let survey = new SurveyModel(otherOnLoadJson());
    loadOtherOnLoadData(survey, mode, { q2: "item2", q1: ["apple"] });
    expectChoiceValueWithoutOther(survey, "item2");

    survey = new SurveyModel(otherOnLoadJson(true));
    loadOtherOnLoadData(survey, mode, { q2: "item2", q1: ["apple"] });
    expectChoiceValueWithoutOther(survey, "item2");
  });
  test.each(["data", "merge"])("A loaded value matching no choice becomes other text, %s", (mode) => {
    const survey = new SurveyModel(otherOnLoadJson());
    loadOtherOnLoadData(survey, mode, { q2: "free", q1: ["apple"] });
    const q2 = <QuestionRadiogroupModel>survey.getQuestionByName("q2");
    expect(q2.value, "value").toBe("other");
    expect(q2.comment, "comment").toBe("free");
  });
  test.each(["data", "merge"])("A loaded value matching a choice hidden by a condition stays that choice's value, %s", (mode) => {
    let survey = new SurveyModel(otherOnLoadJson());
    loadOtherOnLoadData(survey, mode, { q2: "item2", q1: ["banana"] });
    expectChoiceValueWithoutOther(survey, "item2");

    survey = new SurveyModel(otherOnLoadJson());
    loadOtherOnLoadData(survey, mode, { q1: ["banana"] });
    survey.setValue("q2", "item2");
    expectChoiceValueWithoutOther(survey, "item2");

    survey = new SurveyModel(otherOnLoadJson());
    loadOtherOnLoadData(survey, mode, { q2: "item2", q1: ["banana"] });
    survey.setValue("q1", ["apple"]);
    const q2 = <QuestionRadiogroupModel>survey.getQuestionByName("q2");
    expect(q2.value, "the choice shows later, value").toBe("item2");
    expect(q2.isOtherSelected, "the choice shows later, isOtherSelected").toBe(false);
  });
  test.each(["data", "merge"])("A loaded choicesFromQuestion value is kept when its source is synced later, %s", (mode) => {
    const survey = new SurveyModel({ elements: [
      { type: "radiogroup", name: "q2", showOtherItem: true, choicesFromQuestion: "q1", choicesFromQuestionMode: "selected" },
      { type: "checkbox", name: "q1", choices: ["x", "y", "z"] }
    ] });
    survey.data = { q1: ["y"] };
    loadOtherOnLoadData(survey, mode, { q1: ["x", "y"], q2: "x" });
    // setDataCore's second sync is what makes this pass: on the first one q2 still reads q1's earlier value.
    expect(survey.getQuestionByName("q2").value).toBe("x");
  });
  test.each(["checkbox", "dropdown", "tagbox"])("A loaded choicesFromQuestion value is kept when its source is synced later, %s", (type) => {
    const json = { elements: [
      { type: type, name: "q2", showOtherItem: true, choicesFromQuestion: "q1", choicesFromQuestionMode: "selected" },
      { type: "checkbox", name: "q1", choices: ["x", "y", "z"] }
    ] };
    const v = type === "dropdown" ? "x" : ["x"];
    ["data", "merge"].forEach((mode) => {
      const survey = new SurveyModel(json);
      survey.data = { q1: ["y"] };
      loadOtherOnLoadData(survey, mode, { q1: ["x", "y"], q2: v });
      const q2 = <QuestionSelectBase>survey.getQuestionByName("q2");
      expect(q2.value, mode + ", value").toEqual(v);
      expect(q2.isOtherSelected, mode + ", isOtherSelected").toBe(false);
    });
  });
  test.each(["data", "merge"])("A carried-forward choice that the conditions pass shows is kept on load, %s", (mode) => {
    const survey = new SurveyModel({ elements: [
      { type: "text", name: "a" },
      { type: "radiogroup", name: "q2", showOtherItem: true, choicesFromQuestion: "q1" },
      { type: "radiogroup", name: "q1", choices: ["x", { value: "y", visibleIf: "{a} = 1" }] }
    ] });
    loadOtherOnLoadData(survey, mode, { a: 1, q2: "y" });
    const q2 = <QuestionRadiogroupModel>survey.getQuestionByName("q2");
    expect(q2.value, "value").toBe("y");
    expect(q2.isOtherSelected, "isOtherSelected").toBe(false);
  });
  test("checkbox and valuePropertyName", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "q1",
          choices: ["apple", "banana", "orange"],
        }
      ]
    });
    const q = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    q.valuePropertyName = "fruit";
    q.renderedValue = ["apple"];
    expect([...(q.value)], "#1").toEqual([{ fruit: "apple" }]);
    expect([...(q.renderedValue)], "#2").toEqual(["apple"]);
    expect(q.isItemSelected(q.choices[0]), "#2.1").toBe(true);
    expect(q.isItemSelected(q.choices[1]), "#2.2").toBe(false);
    expect(q.isItemSelected(q.choices[2]), "#2.3").toBe(false);
    q.value = [{ fruit: "apple" }, { fruit: "orange" }];
    expect([...(q.renderedValue)], "#3").toEqual(["apple", "orange"]);
    expect(survey.data, "convert to data correctly, #4").toEqual({ q1: [{ fruit: "apple" }, { fruit: "orange" }] });
    expect(q.isItemSelected(q.choices[0]), "#3.1").toBe(true);
    expect(q.isItemSelected(q.choices[1]), "#3.2").toBe(false);
    expect(q.isItemSelected(q.choices[2]), "#3.3").toBe(true);
    survey.doComplete();
    expect(survey.data, "survey.data is correct on complete, #5").toEqual({ q1: [{ fruit: "apple" }, { fruit: "orange" }] });
  });
  test("getCheckboxItemFields names the fields a checkbox writes into the object of a selected item", () => {
    const check = (json: any, fields: Array<string>): void => {
      expect(getCheckboxItemFields(json.valuePropertyName, json.choices), JSON.stringify(json)).toEqual(fields);
      const survey = new SurveyModel({ elements: [Object.assign({ type: "checkbox", name: "q1" }, json)] });
      const q = <QuestionCheckboxModel>survey.getQuestionByName("q1");
      q.renderedValue = ["a"];
      if (q.choices[0].showCommentArea) q.setCommentValue(q.choices[0], "note");
      const keys: Array<string> = [];
      q.value.forEach((item: any) => {
        if (typeof item === "object") Object.keys(item).forEach(key => { if (keys.indexOf(key) < 0) keys.push(key); });
      });
      expect(keys.sort(), "the runtime writes the same fields, " + JSON.stringify(json)).toEqual(fields.slice().sort());
    };
    check({ choices: ["a", "b"] }, []);
    check({ valuePropertyName: "car", choices: ["a", "b"] }, ["car"]);
    check({ choices: [{ value: "a", showCommentArea: true }, "b"] }, ["value", "comment"]);
    check({ valuePropertyName: "car", choices: [{ value: "a", showCommentArea: true }, "b"] }, ["car", "comment"]);
    check({ choices: ["a", { value: "other", showCommentArea: true }] }, []);
  });
  test("isTheOnlyComment follows an overridden isOtherValue", () => {
    class OtherAwareCheckbox extends QuestionCheckboxModel {
      protected isOtherValue(val: any): boolean { return val === "custom" || super.isOtherValue(val); }
    }
    const q = new OtherAwareCheckbox("q1");
    q.choices = ["custom", "b"];
    q.choices[0].showCommentArea = true;
    expect(q.choices[0].showCommentArea, "the item shows a comment area").toBe(true);
    expect(q.isTheOnlyComment).toBe(true);
    expect(q.getValuePropertyName()).toBe("");
  });
  // A choice comment lives under "comment" in the object of a selected item; a dynamic panel or matrix
  // sharing the value knows that key as it knows the value field (hasValueItemKey).
  describe("a checkbox choice comment in a shared record", () => {
    const checkbox = (extra: any): any => Object.assign({ type: "checkbox", name: "cars",
      choices: [{ value: "Ford", showCommentArea: true }, "Vauxhall"] }, extra);
    const records = (type: string, extra: any): any => Object.assign(type === "paneldynamic"
      ? { type: "paneldynamic", name: "info", templateElements: [{ type: "rating", name: "rating" }] }
      : { type: "matrixdynamic", name: "info", rowCount: 0, columns: [{ name: "rating", cellType: "rating" }] }, extra);
    const check = (title: string, json: any, data: any): void => {
      const survey = new SurveyModel(json);
      expect(survey.setData(data).map(issue => issue.type + " @ " + issue.path), title).toEqual([]);
      survey.clearIncorrectValues();
      expect(survey.data, title).toEqual(data);
    };
    ["paneldynamic", "matrixdynamic"].forEach(type => {
      test(type + ": the comment is known whatever side carries the name", () => {
        const data = { cars: [{ car: "Ford", comment: "note", rating: 3 }] };
        check("the checkbox goes by the key", { elements: [checkbox({ valuePropertyName: "car" }), records(type, { valueName: "cars" })] }, data);
        check("both declare it", { elements: [checkbox({ valueName: "cars", valuePropertyName: "car" }), records(type, { valueName: "cars" })] }, data);
        check("no valuePropertyName", { elements: [checkbox({}), records(type, { valueName: "cars" })] },
          { cars: [{ value: "Ford", comment: "note", rating: 3 }] });
      });
      test(type + ": without valuePropertyName ticking and a comment change keep the record fields, Bug#12577", () => {
        const survey = new SurveyModel({ elements: [
          checkbox({ choices: [{ value: "Ford", showCommentArea: true }, "Vauxhall", "Audi"] }),
          records(type, { valueName: "cars" })] });
        const q = <QuestionCheckboxModel>survey.getQuestionByName("cars");
        survey.data = { cars: [{ value: "Ford", comment: "note", rating: 3 }, { value: "Vauxhall", rating: 4 }] };
        q.clickItemHandler(q.choices[2], true);
        expect(survey.data.cars, "#1 tick Audi").toEqual([{ value: "Ford", comment: "note", rating: 3 }, { value: "Vauxhall", rating: 4 }, { value: "Audi" }]);
        q.setCommentValue(q.choices[0], "note2");
        expect(survey.data.cars, "#2 change comment").toEqual([{ value: "Ford", comment: "note2", rating: 3 }, { value: "Vauxhall", rating: 4 }, { value: "Audi" }]);
        q.clickItemHandler(q.choices[1], false);
        expect(survey.data.cars, "#3 untick Vauxhall").toEqual([{ value: "Ford", comment: "note2", rating: 3 }, { value: "Audi" }]);
        expect([...(q.renderedValue)], "#3 renderedValue").toEqual(["Ford", "Audi"]);
      });
    });
    test("keyed by its name alone a dynamic panel still drops the fields", () => {
      const survey = new SurveyModel({ elements: [records("paneldynamic", { name: "cars" }), checkbox({ name: "cb", valueName: "cars", valuePropertyName: "car" })] });
      expect(survey.setData({ cars: [{ car: "Ford", comment: "note", rating: 3 }] }).map(issue => issue.type + " @ " + issue.path))
        .toEqual(["unknownProperty @ cars[0].car", "unknownProperty @ cars[0].comment"]);
    });
    test("a checkbox claims the comment key only while a choice other than Other shows a comment area", () => {
      const survey = new SurveyModel({ elements: [checkbox({ valuePropertyName: "car" })] });
      const q = <QuestionCheckboxModel>survey.getQuestionByName("cars");
      expect(q.hasValueItemKey("car")).toBe(true);
      expect(q.hasValueItemKey("comment")).toBe(true);
      expect(q.hasValueItemKey("rating")).toBe(false);
      q.choices[0].showCommentArea = false;
      expect(q.hasValueItemKey("comment")).toBe(false);
    });
  });
  test("checkbox valuePropertyName and shared data vs panel dynamic ", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "q1",
          valueName: "data",
          valuePropertyName: "fruit",
          choices: ["apple", "banana", "orange"],
        },
        {
          type: "paneldynamic",
          name: "q2",
          panelCount: 0,
          valueName: "data",
          templateElements: [
            {
              type: "text",
              name: "name"
            }
          ]
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const q2 = <QuestionPanelDynamicModel>survey.getQuestionByName("q2");
    q1.renderedValue = ["apple", "orange"];
    expect(q2.panelCount, "#1, Panel count is changed").toBe(2);
    q2.panels[0].getQuestionByName("name").value = "text1";
    q2.panels[1].getQuestionByName("name").value = "text2";
    expect(survey.data, "#2, combine results").toEqual({
      data: [
        { fruit: "apple", name: "text1" },
        { fruit: "orange", name: "text2" }]
    });
    q1.renderedValue = ["apple"];
    expect(survey.data, "#3, keep results").toEqual({
      data: [
        { fruit: "apple", name: "text1" }]
    });
    q1.renderedValue = ["apple", "orange"];
    expect(survey.data, "#4, add new value").toEqual({
      data: [
        { fruit: "apple", name: "text1" },
        { fruit: "orange" }]
    });
    q2.removePanel(0);
    expect(survey.data, "#5, remove panel, data").toEqual({
      data: [
        { fruit: "orange" }]
    });
    expect([...(q1.renderedValue)], "#6, remove panel, renderedValue").toEqual(["orange"]);
  });
  test("checkbox vs valuePropertyName: 'value', the stored item objects keep their other fields, Bug#12577", () => {
    const survey = new SurveyModel({
      elements: [{
        type: "checkbox", name: "q1", valuePropertyName: "value",
        choices: ["apple", { value: "banana", showCommentArea: true }, "orange"]
      }]
    });
    survey.data = { q1: [{ value: "apple", name: "text1" }, { value: "banana", comment: "c1", name: "text2" }] };
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    expect(q1.value, "#1 question value").toEqual([{ value: "apple", name: "text1" }, { value: "banana", comment: "c1", name: "text2" }]);
    expect(q1.renderedValue, "#1 renderedValue").toEqual(["apple", "banana"]);
    expect(q1.getCommentValue(q1.choices[1]), "#1 comment").toBe("c1");
    q1.clickItemHandler(q1.choices[2], true);
    expect(survey.data.q1, "#2 tick orange").toEqual([{ value: "apple", name: "text1" }, { value: "banana", comment: "c1", name: "text2" }, { value: "orange" }]);
    q1.setCommentValue(q1.choices[1], "c2");
    expect(survey.data.q1, "#3 change comment").toEqual([{ value: "apple", name: "text1" }, { value: "banana", comment: "c2", name: "text2" }, { value: "orange" }]);
    q1.clickItemHandler(q1.choices[0], false);
    expect(survey.data.q1, "#4 untick apple").toEqual([{ value: "banana", comment: "c2", name: "text2" }, { value: "orange" }]);
  });
  test("checkbox vs valuePropertyName: a choice hidden and shown again gets its selection back, Bug#12577", () => {
    ["value", "car"].forEach(name => {
      [true, false].forEach(viaData => {
        const title = name + (viaData ? ", survey.data" : ", clicks");
        const survey = new SurveyModel({
          elements: [
            { type: "text", name: "q1" },
            { type: "checkbox", name: "q2", valuePropertyName: name,
              choices: ["item1", "item2", { value: "item3", visibleIf: "{q1}='yes'" }] }
          ]
        });
        const q2 = <QuestionCheckboxModel>survey.getQuestionByName("q2");
        if (viaData) {
          survey.data = { q1: "yes", q2: [{ [name]: "item1" }, { [name]: "item3" }] };
        } else {
          survey.setValue("q1", "yes");
          q2.clickItemHandler(q2.choices[0], true);
          q2.clickItemHandler(q2.choices[2], true);
        }
        expect(survey.data.q2, title + ", #1 selected").toEqual([{ [name]: "item1" }, { [name]: "item3" }]);
        survey.setValue("q1", "no");
        expect(survey.data.q2, title + ", #2 item3 is hidden").toEqual([{ [name]: "item1" }]);
        survey.setValue("q1", "yes");
        expect(survey.data.q2, title + ", #3 item3 is shown again").toEqual([{ [name]: "item1" }, { [name]: "item3" }]);
        expect([...(q2.renderedValue)], title + ", #3 renderedValue").toEqual(["item1", "item3"]);
      });
    });
  });
  test("checkbox vs valuePropertyName: a stored value of another type selects the choice, Bug#12577", () => {
    ["value", "car"].forEach(name => {
      const survey = new SurveyModel({
        elements: [{ type: "checkbox", name: "q1", valuePropertyName: name, choices: [1, 2, 3] }]
      });
      const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
      survey.data = { q1: [{ [name]: "1", note: "a" }] };
      expect(q1.isItemSelected(q1.choices[0]), name + ", #1 choice 1 is selected").toBe(true);
      expect([...(q1.renderedValue)], name + ", #1 renderedValue").toEqual([1]);
      expect(survey.data.q1, name + ", #1 the stored record is not changed").toEqual([{ [name]: "1", note: "a" }]);
      q1.clickItemHandler(q1.choices[1], true);
      expect(survey.data.q1, name + ", #2 tick 2").toEqual([{ [name]: 1, note: "a" }, { [name]: 2 }]);
      q1.clickItemHandler(q1.choices[0], false);
      expect(survey.data.q1, name + ", #3 untick 1").toEqual([{ [name]: 2 }]);
    });
  });
  test("checkbox vs valuePropertyName, check selectAll and none", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "q1",
          choices: ["apple", "banana", "orange"],
          valuePropertyName: "fruit",
          showNoneItem: true,
          showSelectAllItem: true
        }
      ]
    });
    const q = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    q.toggleSelectAll();
    expect([...(q.renderedValue)], "#1").toEqual(["apple", "banana", "orange"]);
    expect([...(q.value)], "#2").toEqual([{ fruit: "apple" }, { fruit: "banana" }, { fruit: "orange" }]);
    expect(q.isAllSelected, "#3, all is selected").toBe(true);
    q.clickItemHandler(q.noneItem, true);
    expect([...(q.value)], "#4").toEqual([{ fruit: "none" }]);
    expect(q.isAllSelected, "#5, all is not selected").toBe(false);
  });
  test("checkbox vs valuePropertyName, check selectAll and none & refuse & dontknow", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "q1",
          choices: ["apple", "banana", "orange"],
          valuePropertyName: "fruit",
          showNoneItem: true,
          showRefuseItem: true,
          showDontKnowItem: true,
          showSelectAllItem: true
        }
      ]
    });
    const q = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    q.toggleSelectAll();
    expect([...(q.renderedValue)], "#1").toEqual(["apple", "banana", "orange"]);
    expect([...(q.value)], "#2").toEqual([{ fruit: "apple" }, { fruit: "banana" }, { fruit: "orange" }]);
    expect(q.isAllSelected, "#3, all is selected").toBe(true);
    q.clickItemHandler(q.refuseItem, true);
    expect([...(q.value)], "#4").toEqual([{ fruit: "refused" }]);
    expect(q.isAllSelected, "#5, all is not selected").toBe(false);
    q.clickItemHandler(q.selectAllItem, true);
    expect([...(q.renderedValue)], "#6").toEqual(["apple", "banana", "orange"]);
    q.clickItemHandler(q.dontKnowItem, true);
    expect([...(q.value)], "#7").toEqual([{ fruit: "dontknow" }]);
    q.clickItemHandler(q.refuseItem, true);
    expect([...(q.value)], "#8").toEqual([{ fruit: "refused" }]);
    q.clickItemHandler(q.noneItem, true);
    expect([...(q.value)], "#9").toEqual([{ fruit: "none" }]);
    q.clickItemHandler(q.choices[0], true);
    expect([...(q.value)], "#10").toEqual([{ fruit: "apple" }]);
    q.renderedValue = ["refused"];
    expect([...(q.value)], "#11").toEqual([{ fruit: "refused" }]);
    q.clickItemHandler(q.choices[0], true);
    expect([...(q.value)], "#12").toEqual([{ fruit: "apple" }]);

    q.renderedValue = ["apple", "none"];
    expect([...(q.value)], "#13").toEqual([{ fruit: "none" }]);
    q.renderedValue = ["none", "refused"];
    expect([...(q.value)], "#14").toEqual([{ fruit: "refused" }]);
    q.renderedValue = ["refused", "dontknow"];
    expect([...(q.value)], "#15").toEqual([{ fruit: "dontknow" }]);
    q.renderedValue = ["dontknow", "none"];
    expect([...(q.value)], "#16").toEqual([{ fruit: "none" }]);
    q.renderedValue = ["none", "apple"];
    expect([...(q.value)], "#17").toEqual([{ fruit: "apple" }]);
  });
  test("checkbox:readonly:clickItemHandler", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "q1",
          choices: ["apple", "banana", "orange"],
          valuePropertyName: "fruit",
          showNoneItem: true,
          defaultValue: ["banana"],
          readOnly: true,
          showSelectAllItem: true
        }
      ]
    });
    const q = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    q.clickItemHandler(q.choices[2], true);
    expect([...(q.value)], "nothing changed").toEqual([{ fruit: "banana" }]);
  });
  test("checkbox vs valuePropertyName, check showOtherItem", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "q1",
          choices: ["apple", "banana", "orange"],
          valuePropertyName: "fruit",
          showOtherItem: true
        }
      ]
    });
    const q = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    expect(q.getStoreOthersAsComment(), "It becomes false because of valuePropertyName").toBe(false);
    q.renderedValue = ["other"];
    expect([...(q.value)], "#1").toEqual([{ fruit: "other" }]);
    q.otherValue = "text1";
    expect(survey.data, "2").toEqual({ q1: [{ fruit: "text1" }] });
  });
  test("checkbox vs valuePropertyName, getDisplayValue", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "q1",
          choices: [{ value: 1, text: "apple" }, { value: 2, text: "banana" }, { value: 3, text: "orange" }],
          valuePropertyName: "fruit"
        }
      ]
    });
    const q = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    expect(q.getDisplayValue(false, [{ fruit: 1 }, { fruit: 3 }]), "display value for all values").toEqual("apple, orange");
  });
  test("checkbox vs valuePropertyName, getDisplayValue & value name uses uppercase letters, Bug#10707", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "q1",
          choices: [{ value: 1, text: "apple" }, { value: 2, text: "banana" }, { value: 3, text: "orange" }],
          valuePropertyName: "fruitID"
        },
        {
          type: "text",
          name: "q2",
          title: "{q1}"
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    expect(q1.getDisplayValue(false, [{ fruitID: 1 }, { fruitID: 3 }]), "display value for all values").toEqual("apple, orange");
    q1.value = [{ fruitID: 2 }];
    const q2 = survey.getQuestionByName("q2");
    expect(q2.locTitle.renderedHtml, "display value in text question").toBe("banana");
  });
  test("checkbox vs valuePropertyName, check showOtherItem vs storeOthersAsComment", () => {
    const survey = new SurveyModel({
      storeOthersAsComment: false,
      elements: [
        {
          type: "checkbox",
          name: "q1",
          choices: ["apple", "banana", "orange"],
          valuePropertyName: "fruit",
          showOtherItem: true
        }
      ]
    });
    const q = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    q.renderedValue = ["other"];
    expect([...(q.value)], "#1").toEqual([{ fruit: "other" }]);
    q.otherValue = "text1";
    expect([...(q.value)], "#2").toEqual([{ fruit: "text1" }]);
    expect(survey.data, "#3").toEqual({ q1: [{ fruit: "text1" }] });
  });
  test("checkbox vs valuePropertyName, check showOtherItem vs storeOthersAsComment & matrix", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "q1",
          choices: ["apple", "banana", "orange"],
          valuePropertyName: "fruit",
          showOtherItem: true
        },
        {
          type: "matrixdynamic",
          name: "q2",
          valueName: "q1",
          columns: [
            { cellType: "text", name: "col1" },
            { cellType: "expression", name: "col2", expression: "{row.fruit}" }
          ]
        }
      ]
    });
    const q = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    expect(q.getStoreOthersAsComment(), "it is false valuePropertyName is not empty").toBe(false);
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("q2");
    q.renderedValue = ["apple", "other"];
    const rows = matrix.visibleRows;
    expect(rows.length, "matrix rows").toBe(2);
    q.otherValue = "text1";
    expect(rows.length, "matrix rows").toBe(2);
    expect(rows[0].cells[1].question.value, "rows[0]").toBe("apple");
    expect(rows[1].cells[1].question.value, "rows[1]").toBe("text1");
    expect(survey.data, "survey.data").toEqual({ q1: [{ fruit: "apple", col2: "apple" }, { fruit: "text1", col2: "text1" }] });
  });
  test("checkbox vs valuePropertyName, use in expression", () => {
    const survey = new SurveyModel({
      storeOthersAsComment: false,
      elements: [
        {
          type: "checkbox",
          name: "q1",
          choices: ["apple", "banana", "orange"],
          valuePropertyName: "fruit"
        },
        {
          type: "text",
          name: "q2",
          visibleIf: "{q1-unwrapped} allof ['apple', 'orange']"
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const conds: any = [];
    q1.addConditionObjectsByContext(conds, undefined);
    expect(q1.getFilteredName(), "use the value name as the filtered name").toBe("q1");
    expect(conds[0].name, "use the value name in Creator").toBe("q1");
    const q2 = survey.getQuestionByName("q2");
    expect(q2.isVisible, "#1").toBe(false);
    q1.renderedValue = ["apple", "orange"];
    expect([...(q1.value)], "q1.value. #1").toEqual([{ fruit: "apple" }, { fruit: "orange" }]);
    expect(q2.isVisible, "#2").toBe(true);
    q1.renderedValue = ["orange"];
    expect([...(q1.value)], "q1.value. #2").toEqual([{ fruit: "orange" }]);
    expect(q2.isVisible, "#3").toBe(false);
  });

  test("tagbox vs valuePropertyName, use question6 as {question6-unwrapped} in expressions, Bug#11525", () => {
    const survey = new SurveyModel({
      pages: [
        {
          name: "page1",
          elements: [
            {
              type: "tagbox",
              name: "question6",
              choices: ["Item 4", "Item 5", "Item 2"],
              showNoneItem: true,
              valuePropertyName: "selectedCheckbox"
            },
            {
              type: "text",
              name: "question15",
              visibleIf: "{question6-unwrapped} contains 'Item 4'"
            }
          ]
        },
        { name: "page2", elements: [{ type: "text", name: "question52" }] },
        { name: "page3", elements: [{ type: "text", name: "question53" }] }
      ],
      calculatedValues: [
        { name: "noneSelected", expression: "{question6-unwrapped} anyof ['none']" }
      ],
      triggers: [
        { type: "skip", expression: "{noneSelected} = true", gotoName: "question53" }
      ]
    });
    const q6 = <QuestionCheckboxModel>survey.getQuestionByName("question6");
    const q15 = survey.getQuestionByName("question15");
    const noneSelected = survey.getCalculatedValueByName("noneSelected");
    expect(q15.isVisible, "#1 hidden by default").toBe(false);
    expect(noneSelected.value, "#1 noneSelected is false by default").toBe(false);
    expect(survey.currentPageNo, "#1 on the first page").toBe(0);

    q6.renderedValue = ["Item 4"];
    expect([...(q6.value)], "q6.value stores wrapped objects").toEqual([{ selectedCheckbox: "Item 4" }]);
    expect(noneSelected.value, "#2 noneSelected is false").toBe(false);
    expect(q15.isVisible, "#2 visible: unwrapped value contains 'Item 4'").toBe(true);

    q6.renderedValue = ["none"];
    expect(noneSelected.value, "#3 noneSelected is true: unwrapped value is ['none']").toBe(true);
    expect(q15.isVisible, "#3 hidden: unwrapped value doesn't contain 'Item 4'").toBe(false);
    expect(survey.currentPageNo, "#3 skip trigger fired: skipped over page2 to page3").toBe(2);
  });
  test("tagbox vs valuePropertyName, use question6 as {question6} in expressions, Bug#11525", () => {
    const survey = new SurveyModel({
      pages: [
        {
          name: "page1",
          elements: [
            {
              type: "tagbox",
              name: "question6",
              choices: ["Item 4", "Item 5", "Item 2"],
              showNoneItem: true,
              valuePropertyName: "selectedCheckbox"
            },
            {
              type: "text",
              name: "question15",
              visibleIf: "{question6} contains 'Item 4'"
            }
          ]
        },
        { name: "page2", elements: [{ type: "text", name: "question52" }] },
        { name: "page3", elements: [{ type: "text", name: "question53" }] }
      ],
      calculatedValues: [
        { name: "noneSelected", expression: "{question6} anyof ['none']" }
      ],
      triggers: [
        { type: "skip", expression: "{noneSelected} = true", gotoName: "question53" }
      ]
    });
    const q6 = <QuestionCheckboxModel>survey.getQuestionByName("question6");
    const q15 = survey.getQuestionByName("question15");
    const noneSelected = survey.getCalculatedValueByName("noneSelected");
    expect(q15.isVisible, "#1 hidden by default").toBe(false);
    expect(noneSelected.value, "#1 noneSelected is false by default").toBe(false);
    expect(survey.currentPageNo, "#1 on the first page").toBe(0);

    q6.renderedValue = ["Item 4"];
    // The value is stored wrapped, but {question6} resolves to the unwrapped value in expressions,
    // exactly like the legacy {question6-unwrapped} name.
    expect([...(q6.value)], "q6.value stores wrapped objects").toEqual([{ selectedCheckbox: "Item 4" }]);
    expect(noneSelected.value, "#2 noneSelected is false").toBe(false);
    expect(q15.isVisible, "#2 visible: unwrapped value contains 'Item 4'").toBe(true);

    q6.renderedValue = ["none"];
    expect(noneSelected.value, "#3 noneSelected is true: unwrapped value is ['none']").toBe(true);
    expect(q15.isVisible, "#3 hidden: unwrapped value doesn't contain 'Item 4'").toBe(false);
    survey.nextPage();
    expect(survey.currentPageNo, "#3 skip trigger fired: skipped over page2 to page3").toBe(2);
  });
  test("checkbox vs valuePropertyName, {question6} is unwrapped for operators but wrapped for *InArray functions, Bug#11525", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "question6",
          choices: ["Item 4", "Item 5", "Item 2"],
          valuePropertyName: "selectedCheckbox"
        },
        {
          // Panel Dynamic shares the value with the checkbox and writes a rating into each item,
          // so question6 is stored as [{ selectedCheckbox: "Item 4", rating: 7 }, ...].
          type: "paneldynamic",
          name: "panel",
          valueName: "question6",
          templateElements: [{ type: "text", name: "rating", inputType: "number" }]
        },
        {
          type: "text",
          name: "q15",
          visibleIf: "{question6} anyof ['Item 4']"
        },
        {
          type: "expression",
          name: "q16",
          expression: "sumInArray({question6}, 'rating')"
        }
      ]
    });
    const q6 = <QuestionCheckboxModel>survey.getQuestionByName("question6");
    q6.renderedValue = ["Item 4", "Item 5"];
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("panel");
    panel.panels[0].getQuestionByName("rating").value = 7;
    panel.panels[1].getQuestionByName("rating").value = 3;
    // Same {question6}: operators see the unwrapped item values...
    expect(survey.getQuestionByName("q15").isVisible, "operator anyof sees unwrapped value").toBe(true);
    // ...while sumInArray sees the wrapped objects and reads the 'rating' column.
    expect(survey.getQuestionByName("q16").value, "sumInArray sees wrapped objects").toBe(10);
  });
  test("checkbox vs valuePropertyName, unwrapping works in a panel-scoped {panel.*} context, Bug#11525", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "paneldynamic",
          name: "panel",
          templateElements: [
            {
              type: "checkbox",
              name: "items",
              choices: ["A", "B", "C"],
              valuePropertyName: "code"
            },
            {
              type: "text",
              name: "hasA",
              visibleIf: "{panel.items} anyof ['A']"
            }
          ],
          panelCount: 1
        }
      ]
    });
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("panel");
    const items = <QuestionCheckboxModel>panel.panels[0].getQuestionByName("items");
    const hasA = panel.panels[0].getQuestionByName("hasA");
    expect(hasA.isVisible, "#1 hidden by default").toBe(false);
    items.renderedValue = ["A", "B"];
    // The value is stored wrapped per panel: [{ code: "A" }, { code: "B" }].
    expect([...(items.value)], "items.value stores wrapped objects").toEqual([{ code: "A" }, { code: "B" }]);
    // The panel-scoped {panel.items} resolves through QuestionArrayGetterContext and is unwrapped.
    expect(hasA.isVisible, "#2 visible: unwrapped value contains 'A'").toBe(true);
    items.renderedValue = ["B"];
    expect(hasA.isVisible, "#3 hidden: unwrapped value doesn't contain 'A'").toBe(false);
  });
  test("checkbox vs valuePropertyName & defaultValue, Bug#8973", () => {
    const survey = new SurveyModel({
      storeOthersAsComment: false,
      elements: [
        {
          type: "checkbox",
          name: "q1",
          choices: ["apple", "banana", "orange"],
          valuePropertyName: "fruit",
          defaultValue: ["apple", "orange"]
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    q1.renderedValue = ["apple", "orange"];
    expect([...(q1.value)], "q1.value").toEqual([{ fruit: "apple" }, { fruit: "orange" }]);
  });
  test("checkbox vs valuePropertyName & defaultValueExpression, Bug#8973", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "q1",
          choices: ["apple", "banana", "orange"],
          valuePropertyName: "fruit",
          defaultValueExpression: "{q2}"
        },
        {
          type: "checkbox",
          name: "q2",
          choices: ["apple", "banana", "orange"]
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const q2 = <QuestionCheckboxModel>survey.getQuestionByName("q2");
    q2.renderedValue = ["apple", "orange"];
    expect([...(q2.value)], "q2.value").toEqual(["apple", "orange"]);
    expect([...(q1.value)], "q1.value").toEqual([{ fruit: "apple" }, { fruit: "orange" }]);
  });
  test("checkbox vs valuePropertyName & setValueExpression, Bug#8973", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "q1",
          choices: ["apple", "banana", "orange"],
          valuePropertyName: "fruit",
          setValueExpression: "{q2}"
        },
        {
          type: "checkbox",
          name: "q2",
          choices: ["apple", "banana", "orange"]
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const q2 = <QuestionCheckboxModel>survey.getQuestionByName("q2");
    q2.renderedValue = ["apple", "orange"];
    expect([...(q2.value)], "q2.value, #1").toEqual(["apple", "orange"]);
    expect([...(q1.value)], "q1.value, #2").toEqual([{ fruit: "apple" }, { fruit: "orange" }]);
    q2.renderedValue = ["banana", "orange"];
    expect([...(q2.value)], "q2.value, #2").toEqual(["banana", "orange"]);
    expect([...(q1.value)], "q1.value, #2").toEqual([{ fruit: "banana" }, { fruit: "orange" }]);
  });

  test("check radiogroup title actions", () => {
    let survey = new SurveyModel({
      elements: [
        {
          type: "radiogroup",
          name: "q1",
          choices: ["Item 1"],
          allowClear: true
        }]
    });
    let question = <QuestionRadiogroupModel>survey.getAllQuestions()[0];
    survey.css = defaultCss;
    question = <QuestionRadiogroupModel>survey.getAllQuestions()[0];
    const action = <IAction>question.getTitleActions()[0];
    expect(question.showClearButtonInContent).toBeFalsy();
    expect(action.title).toBe("Clear");
    expect(action.visible).toBeTruthy();

    question.allowClear = false;
    expect(action.visible).toBeFalsy();
  });

  test("checkbox and radio css", () => {
    let survey = new SurveyModel({
      elements: [
        {
          type: "radiogroup",
          name: "q1",
          choices: ["Item 1"],
          showNoneItem: true
        },
        {
          type: "checkbox",
          name: "q2",
          choices: ["Item 1"],
          allowClear: true,
          showSelectAllItem: true,
          showNoneItem: true
        }]
    });
    let question1 = <QuestionRadiogroupModel>survey.getAllQuestions()[0];
    let question2 = <QuestionCheckboxModel>survey.getAllQuestions()[1];
    survey.css = {
      radiogroup: {
        root: "css-root",
        rootRow: "css-root-row"
      },
      checkbox: {
        root: "css-root",
        rootRow: "css-root-row"
      }
    };

    expect(question1.getSelectBaseRootCss()).toBe("css-root");
    expect(question2.getSelectBaseRootCss()).toBe("css-root");

    expect(question1.dataChoices.map((item) => item.id)).toEqual(["Item 1"]);
    expect(question2.dataChoices.map((item) => item.id)).toEqual(["Item 1"]);

    expect(question1.bodyItems.map((item) => item.id)).toEqual(["Item 1", "none"]);
    expect(question2.bodyItems.map((item) => item.id)).toEqual(["selectall", "Item 1", "none"]);

    expect(question1.rowLayout).toEqual(false);
    expect(question2.rowLayout).toEqual(false);

    question1.colCount = 0;
    question2.colCount = 0;

    expect(question1.getSelectBaseRootCss()).toBe("css-root css-root-row");
    expect(question2.getSelectBaseRootCss()).toBe("css-root css-root-row");

    expect(question1.dataChoices.map((item) => item.id)).toEqual(["Item 1"]);
    expect(question2.dataChoices.map((item) => item.id)).toEqual(["Item 1"]);

    expect(question1.bodyItems.map((item) => item.id)).toEqual(["Item 1", "none"]);
    expect(question2.bodyItems.map((item) => item.id)).toEqual(["selectall", "Item 1", "none"]);

    expect(question1.rowLayout).toEqual(true);
    expect(question2.rowLayout).toEqual(true);

    expect(question1.blockedRow).toEqual(false);
    expect(question2.blockedRow).toEqual(false);

    question1.separateSpecialChoices = true;
    question2.separateSpecialChoices = true;

    expect(question1.getSelectBaseRootCss()).toBe("css-root");
    expect(question2.getSelectBaseRootCss()).toBe("css-root");

    expect(question1.dataChoices.map((item) => item.id)).toEqual(["Item 1"]);
    expect(question2.dataChoices.map((item) => item.id)).toEqual(["Item 1"]);

    expect(question1.bodyItems.map((item) => item.id)).toEqual(["Item 1"]);
    expect(question2.bodyItems.map((item) => item.id)).toEqual(["Item 1"]);

    expect(question1.rowLayout).toEqual(false);
    expect(question2.rowLayout).toEqual(false);

    expect(question1.blockedRow).toEqual(true);
    expect(question2.blockedRow).toEqual(true);

    question1.separateSpecialChoices = false;
    question2.separateSpecialChoices = false;

    survey["_isDesignMode"] = true;

    expect(question1.getSelectBaseRootCss()).toBe("css-root");
    expect(question2.getSelectBaseRootCss()).toBe("css-root");

    expect(question1.dataChoices.map((item) => item.id)).toEqual(["Item 1"]);
    expect(question2.dataChoices.map((item) => item.id)).toEqual(["Item 1"]);

    expect(question1.bodyItems.map((item) => item.id)).toEqual(["Item 1"]);
    expect(question2.bodyItems.map((item) => item.id)).toEqual(["Item 1"]);

    expect(question1.rowLayout).toEqual(false);
    expect(question2.rowLayout).toEqual(false);

    expect(question1.blockedRow).toEqual(true);
    expect(question2.blockedRow).toEqual(true);
  });
  test("autoOtherMode property, radiogroup", () => {
    const question = new QuestionRadiogroupModel("q1");
    question.showOtherItem = true;
    question.choices = [1, 2, 3];
    question.autoOtherMode = true;
    expect(question.isOtherSelected, "other is not selected by default").toBe(false);
    question.otherValue = "comment";
    expect(question.isOtherSelected, "other is selected by setting comments").toBe(true);
    question.otherValue = "";
    expect(question.isOtherSelected, "other is not selected by resetting comment").toBe(false);
    question.value = 1;
    question.otherValue = "comment";
    expect(question.value, "other is selected by setting comments, value").toBe("other");
    question.otherValue = "";
    expect(question.value, "other is not selected by resetting comment, value").toBeUndefined();
    question.otherValue = "comment";
    question.value = 1;
    expect(question.otherValue, "Clear comment on changing value").toBe("");
    question.storeOthersAsComment = false;
    question.otherValue = "comment1";
    expect(question.value, "other is selected by setting comments, value + storeOthersAsComment").toBe("comment1");
    question.otherValue = "";
    expect(question.value, "other is not selected by resetting comment, value + storeOthersAsComment").toBeUndefined();
  });
  test("autoOtherMode property, checkbox", () => {
    const survey = new SurveyModel();
    survey.addNewPage("p1");
    const question = new QuestionCheckboxModel("q1");
    survey.pages[0].addQuestion(question);
    question.showOtherItem = true;
    question.choices = [1, 2, 3];
    question.autoOtherMode = true;
    expect(question.isOtherSelected, "other is not selected by default").toBe(false);
    question.otherValue = "comment";
    expect(question.isOtherSelected, "other is selected by setting comments").toBe(true);
    question.otherValue = "";
    expect(question.isOtherSelected, "other is not selected by resetting comment").toBe(false);
    question.value = [1, 3];
    question.otherValue = "comment";
    expect([...(question.value)], "other is selected by setting comments, value").toEqual([1, 3, "other"]);
    expect(survey.data, "survey: other is selected by setting comments, value").toEqual({ q1: [1, 3, "other"], "q1-Comment": "comment" });
    question.otherValue = "";
    expect([...(question.value)], "other is not selected by resetting comment, value").toEqual([1, 3]);
    expect(survey.data, "survey: other is not selected by resetting comment, value").toEqual({ q1: [1, 3] });
    question.storeOthersAsComment = false;
    question.otherValue = "comment1";
    expect([...(question.value)], "other is selected by setting comments, value + storeOthersAsComment").toEqual([1, 3, "comment1"]);
    expect(survey.data, "survey: other is selected by setting comments, value + storeOthersAsComment").toEqual({ q1: [1, 3, "comment1"] });
    question.otherValue = "";
    expect([...(question.value)], "other is not selected by resetting comment, value + storeOthersAsComment").toEqual([1, 3]);
    expect(survey.data, "survey: other is not selected by resetting comment, value + storeOthersAsComment").toEqual({ q1: [1, 3] });
  });
  test("check locOwner for items", () => {
    const question = new QuestionCheckboxModel("q1");
    question.choices = [1, 2, 3];
    question.autoOtherMode = true;
    expect(question.noneItem.locText.owner, "none text owner is none item").toBe(question.noneItem);
    expect(question.otherItem.locText.owner, "other text owner is other item").toBe(question.otherItem);
    expect(question.selectAllItem.locText.owner, "selectAll text owner is selectAll item").toBe(question.selectAllItem);

    expect(question.choices[0].locText.owner, "item1 text owner is item1").toBe(question.choices[0]);
  });

  test("check renamed has... properties", () => {
    const question = new QuestionCheckboxModel("q1");
    expect(question.showNoneItem).toBeFalsy();
    expect(question.showSelectAllItem).toBeFalsy();
    expect(question.showOtherItem).toBeFalsy();
    expect(question.hasComment).toBeFalsy();
    expect(question.showCommentArea).toBeFalsy();

    expect(question.showNoneItem).toBeFalsy();
    expect(question.showSelectAllItem).toBeFalsy();
    expect(question.showOtherItem).toBeFalsy();
    expect(question.showCommentArea).toBeFalsy();

    question.showNoneItem = true;
    expect(question.showNoneItem).toBeTruthy();
    expect(question.showNoneItem).toBeTruthy();
    question.showNoneItem = false;
    expect(question.showNoneItem).toBeFalsy();
    expect(question.showNoneItem).toBeFalsy();

    question.showSelectAllItem = true;
    expect(question.showSelectAllItem).toBeTruthy();
    expect(question.showSelectAllItem).toBeTruthy();
    question.showSelectAllItem = false;
    expect(question.showSelectAllItem).toBeFalsy();
    expect(question.showSelectAllItem).toBeFalsy();

    question.showOtherItem = true;
    expect(question.showOtherItem).toBeTruthy();
    expect(question.showOtherItem).toBeTruthy();
    question.showOtherItem = false;
    expect(question.showOtherItem).toBeFalsy();
    expect(question.showOtherItem).toBeFalsy();

    question.showCommentArea = true;
    expect(question.showCommentArea).toBeTruthy();
    expect(question.hasComment).toBeTruthy();
    question.hasComment = false;
    expect(question.showCommentArea).toBeFalsy();
    expect(question.hasComment).toBeFalsy();
  });
  test("checkbox selectAllItem isEnabled and maxSelectedChoices", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "q1",
          choices: ["apple", "banana", "orange"],
          "showSelectAllItem": true
        }
      ]
    });
    const q = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    expect(q.selectAllItem.isEnabled, "selectAllItem is enabled").toBe(true);
    q.maxSelectedChoices = 2;
    expect(q.selectAllItem.isEnabled, "selectAllItem is disabled").toBe(false);
    q.maxSelectedChoices = 0;
    expect(q.selectAllItem.isEnabled, "selectAllItem is enabled again").toBe(true);
  });
  test("selectbase and otherValue/comment", () => {
    const survey = new SurveyModel({ elements: [{ type: "dropdown", name: "q1", showOtherItem: true, choices: [1, 2, 3] }] });
    const question = <QuestionSelectBase>survey.getQuestionByName("q1");
    expect(question.otherValue, "otherValue, #1").toBeFalsy();
    expect(question.comment, "comment, #2").toBeFalsy();
    question.otherValue = "val1";
    expect("val1", "other value, #3").toBe(question.otherValue);
    expect("val1", "comment, #4").toBe(question.comment);
    question.comment = "val2";
    expect("val2", "other value, #5").toBe(question.otherValue);
    expect("val2", "comment, #6").toBe(question.comment);
    question.showCommentArea = true;
    expect(true, "showCommentArea is true").toBe(question.showCommentArea);
    expect(true, "showOtherItem is true").toBe(question.showOtherItem);
    expect(false, "getStoreOthersAsComment() is false").toBe(question.getStoreOthersAsComment());
    expect(question.otherValue, "other value, #7").toBeFalsy();
    expect("val2", "comment, #8").toBe(question.comment);
    expect(question.selectedItem, "selectedItem #1").toBeFalsy();
    question.value = "other";
    question.otherValue = "val3";
    expect("val3", "other value, #9").toBe(question.otherValue);
    expect("val3", "question value, #10").toBe(question.value);
    expect("val2", "comment, #11").toBe(question.comment);
    expect(question.selectedItem.value, "selectedItem #2").toBe("other");
    question.comment = "val4";
    expect("val3", "other value, #12").toBe(question.otherValue);
    expect("val3", "question value, #13").toBe(question.value);
    expect(question.selectedItem.value, "selectedItem #3").toBe("other");
    expect("val4", "comment, #14").toBe(question.comment);

    question.otherValue = "";
    question.value = "other";
    expect(true, "isOtherSelected, #1").toBe(question.isOtherSelected);
    expect(question.selectedItem.value, "selectedItem #4").toBe("other");
    expect(question.otherValue, "other value, #15").toBeFalsy();
    expect(false, "supportGoNextPageError, #1").toBe(question.supportGoNextPageError());
    question.comment = "";
    expect(false, "supportGoNextPageError, #2").toBe(question.supportGoNextPageError());
    question.otherValue = "val5";
    expect(true, "supportGoNextPageError, #3").toBe(question.supportGoNextPageError());

    question.comment = "test";
    survey.data = { q1: "val6" };
    expect("val6", "other value, #16").toBe(question.otherValue);
    expect("val6", "question value, #17").toBe(question.value);
    expect("", "comment, #18").toBe(question.comment);
    expect(survey.data, "survey data, #1").toEqual({ q1: "val6" });

    question.showCommentArea = false;
    question.storeOthersAsComment = false;
    survey.data = { q1: "val7" };
    expect("val7", "other value, #19").toBe(question.otherValue);
    expect("val7", "question value, #20").toBe(question.value);
    expect("val7", "comment, #21").toBe(question.comment);
    expect(question.selectedItem.value, "selectedItem #5").toBe("other");
    expect(survey.data, "survey data, #2").toEqual({ q1: "val7" });

    question.showCommentArea = true;
    question.value = "other";
    question.otherValue = "a";
    expect("a", "other value, #22").toBe(question.otherValue);
    expect(question.selectedItem.value, "selectedItem #6").toBe("other");
    expect("a", "question value, #23").toBe(question.value);
    expect("", "comment, #24").toBe(question.comment);
  });
  test("selectbase and otherValue/comment + same values", () => {
    const survey = new SurveyModel({ elements: [
      { type: "dropdown", name: "q1", showOtherItem: true, showCommentArea: true, choices: ["item1", "item2", "item3"] },
      { type: "checkbox", name: "q2", showOtherItem: true, showCommentArea: true, choices: ["item1", "item2", "item3"] }
    ] });
    const q1 = <QuestionSelectBase>survey.getQuestionByName("q1");
    const q2 = <QuestionSelectBase>survey.getQuestionByName("q2");
    q1.renderedValue = "other";
    q1.otherValue = "a";
    expect("a", "q1 value, #1").toBe(q1.value);
    expect("a", "q1 otherValue, #2").toBe(q1.otherValue);
    q1.otherValue = "item2";
    expect("other", "q1 value, #3").toBe(q1.value);
    expect("item2", "q1 otherValue, #4").toBe(q1.otherValue);
    q1.otherValue = "item22";
    expect("item22", "q1 value, #5").toBe(q1.value);
    expect("item22", "q1 otherValue, #6").toBe(q1.otherValue);
    q2.renderedValue = ["other"];
    q2.otherValue = "a";
    expect([...(["a"])], "q2 value, #1").toEqual([...(q2.value)]);
    expect("a", "q2 otherValue, #2").toBe(q2.otherValue);
    q2.otherValue = "item3";
    expect(["other"], "q2 value, #3").toEqual([...(q2.value)]);
    expect("item3", "q2 otherValue, #4").toBe(q2.otherValue);
    q2.otherValue = "item33";
    expect(["item33"], "q2 value, #5").toEqual([...(q2.value)]);
    expect("item33", "q2 otherValue, #6").toBe(q2.otherValue);
  });
  test("selectbase, showOtherItem & checkErrorsMode: 'onValueChanged'", () => {
    const survey = new SurveyModel({ elements: [
      { type: "radiogroup", name: "q1", showOtherItem: true, choices: ["item1", "item2", "item3"] },
    ], checkErrorsMode: "onValueChanged" });
    const q1 = <QuestionSelectBase>survey.getQuestionByName("q1");
    q1.renderedValue = "other";
    expect(q1.errors.length, "We do not have errors yet").toBe(0);
    survey.tryComplete();
    expect(q1.errors.length, "There is an error").toBe(1);
    expect(survey.state, "Still running").toBe("running");
  });
  test("selectbase, otherValue&question-Comment", () => {
    const survey = new SurveyModel({ elements: [
      { type: "dropdown", name: "q1", showOtherItem: true, choices: ["item1", "item2", "item3"] },
      { type: "checkbox", name: "q2", showOtherItem: true, choices: ["item1", "item2", "item3"] }
    ] });
    const q1 = <QuestionSelectBase>survey.getQuestionByName("q1");
    const q2 = <QuestionSelectBase>survey.getQuestionByName("q2");
    q1.renderedValue = "other";
    q1.otherValue = "val1";
    q2.renderedValue = ["other"];
    q2.otherValue = "val2";
    const data = { q1: "other", "q1-Comment": "val1", q2: ["other"], "q2-Comment": "val2" };
    expect(survey.data, "before complete").toEqual(data);
    survey.doComplete();
    expect(survey.data, "after complete").toEqual(data);
  });
  test("quesstion commentId/otherId", () => {
    const q1 = new QuestionCheckboxModel("q1");
    expect(q1.commentId, "Comment id").toBe(q1.renderedId + "_comment");
    expect(q1.otherId, "Other id").toBe(q1.otherItem.renderedId + "_comment");
  });
  test("selectbase, otherValue&question-Comment", () => {
    const survey = new SurveyModel({ elements: [
      { type: "dropdown", name: "q1", showNoneItem: true, choices: [1, 2, 3], noneText: "Not Available" }
    ] });
    const q1 = <QuestionDropdownModel>survey.getQuestionByName("q1");
    q1.noneItem.value = "no value";
    const item = q1.dropdownListModel["listModel"].actions[3];
    expect(item.id, "choice item is correct").toBe("no value");
    q1.renderedValue = item.id;
    expect(q1.isItemSelected(q1.noneItem), "non item is selected").toBe(true);
    survey.clearIncorrectValues();
    expect(q1.value, "question value is correct").toBe("no value");
    expect(survey.data, "survey.data is correct").toEqual({ q1: "no value" });
  });
  test("SelectBase visibleChoices order", () => {
    const survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON({ elements: [
      { type: "dropdown", name: "q1", choicesOrder: "asc", choices: ["B", "A", "D", "C"] }
    ] });
    const question = <QuestionSelectBase>survey.getQuestionByName("q1");
    expect(question.visibleChoices.length, "There are 4 items").toBe(7);
    expect(question.visibleChoices[0].value, "the first item").toBe("B");
    expect(question.visibleChoices[3].value, "the last item").toBe("C");
  });
  test("choicesFromQuestion & showNoneItem", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "checkbox", name: "q1", choices: [1, 2, 3], showNoneItem: true },
        { type: "checkbox", name: "q2", choicesFromQuestion: "q1", showNoneItem: true },
        { type: "checkbox", name: "q3", choicesFromQuestion: "q1" },
      ],
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const q2 = <QuestionCheckboxModel>survey.getQuestionByName("q2");
    const q3 = <QuestionCheckboxModel>survey.getQuestionByName("q3");
    expect(q1.visibleChoices.length, "q1 length").toBe(4);
    expect(q2.visibleChoices.length, "q2 length").toBe(4);
    expect(q3.visibleChoices.length, "q3 length").toBe(3);
    expect(q1.visibleChoices[3].value, "q1 none").toBe("none");
    expect(q2.visibleChoices[3].value, "q2 none").toBe("none");
  });
  test("choicesFromQuestion & showOtherItem", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "checkbox", name: "q1", choices: [1, 2, 3], showOtherItem: true },
        { type: "checkbox", name: "q2", choicesFromQuestion: "q1", showOtherItem: true },
        { type: "checkbox", name: "q3", choicesFromQuestion: "q1" },
      ],
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    q1.value = [1, 2, "other"];
    q1.otherValue = "other comment";
    const q2 = <QuestionCheckboxModel>survey.getQuestionByName("q2");
    const q3 = <QuestionCheckboxModel>survey.getQuestionByName("q3");
    expect(q1.visibleChoices.length, "q1 length").toBe(4);
    expect(q2.visibleChoices.length, "q2 length").toBe(4);
    expect(q3.visibleChoices.length, "q3 length").toBe(3);
    expect(q1.visibleChoices[3].value, "q1 other").toBe("other");
    expect(q2.visibleChoices[3].value, "q2 other").toBe("other");
  });
  test("choicesFromQuestion & showNoneItem & mode=selected", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "checkbox", name: "q1", choices: [1, 2, 3], showNoneItem: true },
        { type: "checkbox", name: "q2", choicesFromQuestion: "q1", choicesFromQuestionMode: "selected", showNoneItem: true },
        { type: "checkbox", name: "q3", choicesFromQuestion: "q1", choicesFromQuestionMode: "selected" },
      ],
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const q2 = <QuestionCheckboxModel>survey.getQuestionByName("q2");
    const q3 = <QuestionCheckboxModel>survey.getQuestionByName("q3");
    q1.value = [1, 2, 3];
    expect(q2.visibleChoices.length, "q2 length").toBe(4);
    expect(q3.visibleChoices.length, "q3 length").toBe(3);
    expect(q2.visibleChoices[3].value, "q2 none").toBe("none");
    q1.value = ["none"];
    expect(q2.visibleChoices.length, "q2 length, #1").toBe(1);
    expect(q3.visibleChoices.length, "q3 length, #2").toBe(0);
    expect(q2.visibleChoices[0].value, "q2 none").toBe("none");
  });
  test("choicesFromQuestion & choicesVisibleIf", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "checkbox", name: "q1", choices: [1, 2, 3] },
        { type: "checkbox", name: "q2", choicesFromQuestion: "q1", choicesVisibleIf: "{item} > 1" },
        { type: "checkbox", name: "q3", choicesFromQuestion: "q1", choicesVisibleIf: "{item} > 1", choicesFromQuestionMode: "selected" },
      ],
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const q2 = <QuestionCheckboxModel>survey.getQuestionByName("q2");
    const q3 = <QuestionCheckboxModel>survey.getQuestionByName("q3");
    q1.value = [1, 2];
    expect(q2.visibleChoices.length, "q2 length").toBe(2);
    expect(q2.visibleChoices[0].value, "q2 choices[0]").toBe(2);
    expect(q2.visibleChoices[1].value, "q2 choices[1]").toBe(3);
    expect(q3.visibleChoices.length, "q3 length").toBe(1);
    expect(q3.visibleChoices[0].value, "q3 choices[0]").toBe(2);
    q1.value = [1, 2, 3];
    expect(q2.visibleChoices.length, "q2 length, #2").toBe(2);
    expect(q2.visibleChoices[0].value, "q2 choices[0], #2").toBe(2);
    expect(q2.visibleChoices[1].value, "q2 choices[1], #2").toBe(3);
    expect(q3.visibleChoices.length, "q3 length, #2").toBe(2);
    expect(q3.visibleChoices[0].value, "q3 choices[0], #2").toBe(2);
    expect(q3.visibleChoices[1].value, "q3 choices[1], #2").toBe(3);
  });
  test("Use {$item.prop} in expression", () => {
    Serializer.addProperty("itemvalue", "prop1:number");
    const survey = new SurveyModel({
      elements: [
        { type: "radiogroup", name: "q1", choices: [1, 2, 3] },
        { type: "checkbox", name: "q2", choices: [{ value: 1, prop1: 1 }, { value: 2, prop1: 2 }, { value: 3, prop1: 3 }], choicesVisibleIf: "{$item.prop1} = {q1}" }
      ],
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    const q2 = <QuestionCheckboxModel>survey.getQuestionByName("q2");
    expect(q2.visibleChoices.length, "q2 visibleChoices length #1").toBe(0);
    q1.value = 2;
    expect(q2.visibleChoices.length, "q2 visibleChoices length #2").toBe(1);
    expect(q2.visibleChoices[0].value, "q2 visibleChoices[0] value").toBe(2);
    q1.value = 3;
    expect(q2.visibleChoices.length, "q2 visibleChoices length #3").toBe(1);
    expect(q2.visibleChoices[0].value, "q2 visibleChoices[0] value #2").toBe(3);
    Serializer.removeProperty("itemvalue", "prop1");
  });
  test("choicesFromQuestion & showOtherItem & mode=selected", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "checkbox", name: "q1", choices: [1, 2, 3], showOtherItem: true },
        { type: "checkbox", name: "q2", choicesFromQuestion: "q1", choicesFromQuestionMode: "selected", showOtherItem: true },
        { type: "checkbox", name: "q3", choicesFromQuestion: "q1", choicesFromQuestionMode: "selected" },
      ],
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const q2 = <QuestionCheckboxModel>survey.getQuestionByName("q2");
    const q3 = <QuestionCheckboxModel>survey.getQuestionByName("q3");
    q1.value = [1, 2, 3];
    expect(q2.visibleChoices.length, "q2 length").toBe(4);
    expect(q3.visibleChoices.length, "q3 length").toBe(3);
    expect(q2.visibleChoices[3].value, "q2 other").toBe("other");
    q1.value = [1, 2, 3, "other"];
    q1.otherValue = "other comment";
    expect(q2.visibleChoices.length, "q2 length").toBe(4);
    expect(q3.visibleChoices.length, "q3 length").toBe(4);
    expect(q2.visibleChoices[3].value, "q2 other").toBe("other");
    expect(q3.visibleChoices[3].value, "q3 other").toBe("other");
  });
  test("Check isUsingCarryForward on changing question name", () => {
    const survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON({ elements: [
      { type: "dropdown", name: "q1", choices: ["B", "A", "D", "C"] },
      { type: "dropdown", name: "q2", choicesFromQuestion: "q1" }
    ] });
    const q1 = <QuestionSelectBase>survey.getQuestionByName("q1");
    const q2 = <QuestionSelectBase>survey.getQuestionByName("q2");
    survey.onPropertyValueChangedCallback = (name: string, oldValue: any, newValue: any, target: any, arrayChanges: any) => {
      if (target === q1 && name === "name") {
        q2.choicesFromQuestion = newValue;
      }
    };
    expect(q2.isUsingCarryForward, "Carryforward flag is set, #1").toBe(true);
    q1.name = "q111";
    expect(q2.choicesFromQuestion, "property is updated with new question name").toBe("q111");
    expect(q2.isUsingCarryForward, "Carryforward flag is set, #2").toBe(true);
  });
  test("Carry Forward and localization, bug#6352", () => {
    surveyLocalization.defaultLocale = "de";
    const survey = new SurveyModel({ locale: "en", elements: [
      { type: "dropdown", name: "q1", choices: [{ value: "A", text: { default: "A de", en: "A en" } }] },
      { type: "dropdown", name: "q2", choicesFromQuestion: "q1" }
    ] });
    const q2 = <QuestionSelectBase>survey.getQuestionByName("q2");
    expect(q2.visibleChoices.length).toBe(1);
    expect(q2.visibleChoices[0].locText.getJson()).toEqual({ default: "A de", en: "A en" });
    expect(q2.visibleChoices[0].text).toBe("A en");
    let counter = 0;
    q2.visibleChoices[0].locText.onStringChanged.add((sender, options) => {
      counter ++;
    });
    survey.locale = "de";
    expect(counter, "Fire str changed").toBe(1);
    surveyLocalization.defaultLocale = "en";
  });
  test("Carry Forward and keepIncorrectValues, bug#6490", () => {
    const survey = new SurveyModel({ elements: [
      { type: "dropdown", name: "q1", choices: ["A", "B", "C", "D"] },
      { type: "dropdown", name: "q2", choicesFromQuestion: "q1" }
    ] });
    survey.keepIncorrectValues = true;
    survey.data = { q1: "A", q2: "X" };
    const q1 = survey.getQuestionByName("q1");
    const q2 = <QuestionSelectBase>survey.getQuestionByName("q2");
    q1.value = "B";
    expect(q2.value, "keep value").toBe("X");
    survey.doComplete();
    expect(survey.data, "keep value on compete").toEqual({ q1: "B", q2: "X" });
  });
  test("Check isUsingCarryForward on deleting question", () => {
    const survey = new SurveyModel();
    const defaultValueProp = Serializer.findProperty("dropdown", "defaultValue");
    const correctAnswerProp = Serializer.findProperty("dropdown", "correctAnswer");
    survey.setDesignMode(true);
    survey.fromJSON({ elements: [
      { type: "dropdown", name: "q1", choices: ["B", "A", "D", "C"] },
      { type: "dropdown", name: "q2", choicesFromQuestion: "q1" }
    ] });
    const q1 = <QuestionSelectBase>survey.getQuestionByName("q1");
    const q2 = <QuestionSelectBase>survey.getQuestionByName("q2");
    expect(q2.choicesFromQuestion, "set correctly").toBe("q1");
    expect(q2.isUsingCarryForward, "Carryforward flag is set").toBe(true);
    expect(defaultValueProp.isVisible("", q2), "defaultValueProp.isVisible #1").toBe(false);
    expect(correctAnswerProp.isVisible("", q2), "correctAnswerProp.isVisible #1").toBe(false);

    q1.delete();
    expect(q2.choicesFromQuestion, "it is empty").toBeFalsy();
    expect(q2.isUsingCarryForward, "Carryforward flag is unset").toBe(false);
    expect(defaultValueProp.isVisible("", q2), "defaultValueProp.isVisible #2").toBe(true);
    expect(correctAnswerProp.isVisible("", q2), "correctAnswerProp.isVisible #2").toBe(true);
  });
  test("Do not notify survey on changing newItem.value", () => {

    const survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON({
      elements: [{ type: "checkbox", name: "q", choices: [1] }]
    });
    const q = <QuestionCheckboxModel>survey.getQuestionByName("q");
    expect(q.visibleChoices.length, "#0").toBe(1 + 4);
    let counter = 0;
    survey.onPropertyValueChangedCallback = (
      name: string,
      oldValue: any,
      newValue: any,
      sender: Base,
      arrayChanges: any
    ) => {
      counter++;
    };
    expect(counter, "#1").toBe(0);
    q.choices[0].value = 2;
    expect(counter, "#2").toBe(1);
    q.selectAllItem.text = "Sel";
    expect(counter, "#3").toBe(2);
    q.newItem.text = "item 2";
    expect(counter, "Do not react on newItem properties changes, #4").toBe(2);
  });
  test("Remove newItem from the list if it is false", () => {

    const survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON({
      elements: [{ type: "checkbox", name: "q", choices: [1] }]
    });
    const q = <QuestionCheckboxModel>survey.getQuestionByName("q");
    expect(q.visibleChoices.length, "#1").toBe(1 + 4);
    q.newItem.setIsVisible(false);
    expect(q.visibleChoices.length, "#2").toBe(1 + 3);
    q.newItem.setIsVisible(true);
    expect(q.visibleChoices.length, "#3").toBe(1 + 4);
  });
  test("displayValue & otherItem", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "dropdown", name: "q1", choices: [1], showOtherItem: true },
        { type: "checkbox", name: "q2", choices: [1], showOtherItem: true }
      ]
    });
    const q1 = <QuestionDropdownModel>survey.getQuestionByName("q1");
    const q2 = <QuestionCheckboxModel>survey.getQuestionByName("q2");
    q1.value = "other";
    expect(q1.displayValue, "#1").toBe("Other (describe)");
    q1.otherValue = "Some comments";
    expect(q1.displayValue, "#2").toBe("Some comments");
    q2.value = ["other", 1];
    q2.otherValue = "";
    expect(q2.displayValue, "#3").toBe("Other (describe), 1");
    q2.otherValue = "Some comments";
    expect(q2.displayValue, "#4").toBe("Some comments, 1");
  });
  test("Use carryForward with matrix dynamic", () => {
    const survey = new SurveyModel({ elements: [
      { type: "matrixdynamic", name: "q1", columns: [{ name: "col1", cellType: "text" }] },
      { type: "checkbox", name: "q2", choicesFromQuestion: "q1" }
    ] });
    const q1 = <QuestionMatrixDynamicModel>survey.getQuestionByName("q1");
    const q2 = <QuestionSelectBase>survey.getQuestionByName("q2");
    expect(q2.choicesFromQuestion, "choicesFromQuestion is set").toBe("q1");
    expect(q2.isUsingCarryForward, "Carryforward flag is set").toBe(true);
    expect(q2.visibleChoices.length, "There is no choices").toBe(0);
    expect(q2.visibleChoices.length, "There is no choices, row is empty").toBe(0);
    q1.visibleRows[0].cells[0].value = "A";
    expect(survey.data, "survey.data is correct").toEqual({ q1: [{ col1: "A" }, {}] });
    expect(q2.visibleChoices.length, "There is one choice").toBe(1);
    expect(q2.visibleChoices[0].value, "the first value is correct").toBe("A");
    q1.visibleRows[1].cells[0].value = "B";
    expect(q2.visibleChoices.length, "There are two choice").toBe(2);
    expect(q2.visibleChoices[1].value, "the second value is correct").toBe("B");
    q1.addRow();
    expect(q2.visibleChoices.length, "There are two choice, new row is empty").toBe(2);
    q1.visibleRows[2].cells[0].value = "C";
    expect(survey.data, "survey.data is correct, #2").toEqual({ q1: [{ col1: "A" }, { col1: "B" }, { col1: "C" }] });
    expect(q2.visibleChoices.length, "There are three choice").toBe(3);
    expect(q2.visibleChoices[2].value, "the third value is correct").toBe("C");
  });

  test("Use carryForward with matrix dynamic + choiceValuesFromQuestion", () => {
    const survey = new SurveyModel({ elements: [
      { type: "matrixdynamic", name: "q1", columns: [{ name: "col1", cellType: "text" }, { name: "col2", cellType: "text" }] },
      { type: "checkbox", name: "q2", choicesFromQuestion: "q1", choiceValuesFromQuestion: "col2" }
    ] });
    const q1 = <QuestionMatrixDynamicModel>survey.getQuestionByName("q1");
    const q2 = <QuestionSelectBase>survey.getQuestionByName("q2");
    expect(q2.choicesFromQuestion, "choicesFromQuestion is set").toBe("q1");
    expect(q2.choiceValuesFromQuestion, "choiceValuesFromQuestion is set").toBe("col2");
    expect(q2.isUsingCarryForward, "Carryforward flag is set").toBe(true);
    expect(q2.visibleChoices.length, "There is no choices").toBe(0);
    expect(q2.visibleChoices.length, "There is no choices, row is empty").toBe(0);
    q1.visibleRows[0].cells[0].value = "A";
    expect(q2.visibleChoices.length, "There is no choices, col2 is empty").toBe(0);
    q1.visibleRows[0].cells[1].value = "AA";
    expect(q2.visibleChoices.length, "There is one choice").toBe(1);
    expect(q2.visibleChoices[0].value, "the first value is correct").toBe("AA");
    q1.visibleRows[1].cells[0].value = "B";
    q1.visibleRows[1].cells[1].value = "BB";
    expect(q2.visibleChoices.length, "There are two choice").toBe(2);
    expect(q2.visibleChoices[1].value, "the second value is correct").toBe("BB");
    q1.addRow();
    expect(q2.visibleChoices.length, "There are two choice, new row is empty").toBe(2);
    q1.visibleRows[2].cells[0].value = "C";
    expect(q2.visibleChoices.length, "There are two choice, col2 is empty").toBe(2);
    q1.visibleRows[2].cells[1].value = "CC";
    expect(q2.visibleChoices.length, "There are three choice").toBe(3);
    expect(q2.visibleChoices[2].value, "the third value is correct").toBe("CC");
  });
  test("Use carryForward with matrix dynamic & expression value + choiceValuesFromQuestion, Bug#10859", () => {
    const survey = new SurveyModel({ elements: [
      { type: "matrixdynamic", name: "q1",
        columns: [
          { name: "col1", cellType: "text" },
          { name: "col2", cellType: "text" },
          { name: "col3", cellType: "expression", expression: "iif({row.col1} notempty and {row.col2} notempty, {row.col1} + '-' + {row.col2}, '')" }
        ] },
      { type: "checkbox", name: "q2", choicesFromQuestion: "q1", choiceValuesFromQuestion: "col3" }
    ] });
    const q1 = <QuestionMatrixDynamicModel>survey.getQuestionByName("q1");
    const q2 = <QuestionSelectBase>survey.getQuestionByName("q2");
    expect(q2.choicesFromQuestion, "choicesFromQuestion is set").toBe("q1");
    expect(q2.choiceValuesFromQuestion, "choiceValuesFromQuestion is set").toBe("col3");
    expect(q2.visibleChoices.length, "There is no choices").toBe(0);
    q1.visibleRows[0].cells[0].value = "A";
    expect(q2.visibleChoices.length, "There is no choices, col2 is empty").toBe(0);
    q1.visibleRows[0].cells[1].value = "AA";
    expect(q1.visibleRows[0].getValue("col3"), "The expression value is correct").toBe("A-AA");
    expect(q2.visibleChoices.length, "There is one choice").toBe(1);
    expect(q2.visibleChoices[0].value, "the first value is correct").toBe("A-AA");
    q1.visibleRows[1].cells[0].value = "B";
    q1.visibleRows[1].cells[1].value = "BB";
    expect(q2.visibleChoices.length, "There are two choice").toBe(2);
    expect(q2.visibleChoices[1].value, "the second value is correct").toBe("B-BB");
    q1.addRow();
    expect(q2.visibleChoices.length, "There are two choice, new row is empty").toBe(2);
    q1.visibleRows[2].cells[0].value = "C";
    expect(q2.visibleChoices.length, "There are two choice, col2 is empty").toBe(2);
    q1.visibleRows[2].cells[1].value = "CC";
    expect(q2.visibleChoices.length, "There are three choice").toBe(3);
    expect(q2.visibleChoices[2].value, "the third value is correct").toBe("C-CC");
  });
  test("Use carryForward with panel dynamic & expression value + choiceValuesFromQuestion, Bug#10859", () => {
    const survey = new SurveyModel({ elements: [
      { type: "paneldynamic", name: "q1",
        templateElements: [
          { name: "col1", type: "text" },
          { name: "col2", type: "text" },
          { name: "col3", type: "expression", expression: "iif({panel.col1} notempty and {panel.col2} notempty, {panel.col1} + '-' + {panel.col2}, '')" }
        ] },
      { type: "checkbox", name: "q2", choicesFromQuestion: "q1", choiceValuesFromQuestion: "col3" }
    ] });
    const q1 = <QuestionPanelDynamicModel>survey.getQuestionByName("q1");
    const q2 = <QuestionSelectBase>survey.getQuestionByName("q2");
    expect(q2.choicesFromQuestion, "choicesFromQuestion is set").toBe("q1");
    expect(q2.choiceValuesFromQuestion, "choiceValuesFromQuestion is set").toBe("col3");
    expect(q2.visibleChoices.length, "There is no choices").toBe(0);
    let panel = q1.addPanel();
    panel.questions[0].value = "A";
    expect(q2.visibleChoices.length, "There is no choices, col2 is empty").toBe(0);
    panel.questions[1].value = "AA";
    expect(panel.getQuestionByName("col3").value, "The expression value is correct").toBe("A-AA");
    expect(q2.visibleChoices.length, "There is one choice").toBe(1);
    expect(q2.visibleChoices[0].value, "the first value is correct").toBe("A-AA");
    panel = q1.addPanel();
    panel.questions[0].value = "B";
    panel.questions[1].value = "BB";
    expect(q2.visibleChoices.length, "There are two choice").toBe(2);
    expect(q2.visibleChoices[1].value, "the second value is correct").toBe("B-BB");
    panel = q1.addPanel();
    expect(q2.visibleChoices.length, "There are two choice, new panel is empty").toBe(2);
    panel.questions[0].value = "C";
    expect(q2.visibleChoices.length, "There are two choice, col2 is empty").toBe(2);
    panel.questions[1].value = "CC";
    expect(q2.visibleChoices.length, "There are three choice").toBe(3);
    expect(q2.visibleChoices[2].value, "the third value is correct").toBe("C-CC");
  });
  test("Use carryForward with panel dynamic + choiceValuesFromQuestion&choiceTextsFromQuestion", () => {
    const survey = new SurveyModel({ elements: [
      { type: "paneldynamic", name: "q1", panelCount: 2,
        templateElements: [{ name: "q1-q1", type: "text" }, { name: "q1-q2", type: "text" }, { name: "q1-q3", type: "text" }]
      },
      { type: "checkbox", name: "q2", choicesFromQuestion: "q1", choiceValuesFromQuestion: "q1-q2", choiceTextsFromQuestion: "q1-q3" }
    ] });
    const q1 = <QuestionPanelDynamicModel>survey.getQuestionByName("q1");
    const q2 = <QuestionSelectBase>survey.getQuestionByName("q2");
    expect(q2.choicesFromQuestion, "choicesFromQuestion is set").toBe("q1");
    expect(q2.choiceValuesFromQuestion, "choiceValuesFromQuestion is set").toBe("q1-q2");
    expect(q2.choiceTextsFromQuestion, "choiceTextsFromQuestion is set").toBe("q1-q3");
    expect(q2.isUsingCarryForward, "Carryforward flag is set").toBe(true);
    expect(q2.visibleChoices.length, "There is no choices").toBe(0);
    q1.panels[0].getQuestionByName("q1-q1").value = "A";
    expect(q2.visibleChoices.length, "There is no choices, q1-q2 is empty").toBe(0);
    q1.panels[0].getQuestionByName("q1-q2").value = "AA";
    q1.panels[0].getQuestionByName("q1-q3").value = "AA-aa";
    expect(q2.visibleChoices.length, "There is one choice").toBe(1);
    expect(q2.visibleChoices[0].value, "the first value is correct").toBe("AA");
    expect(q2.visibleChoices[0].text, "the first text is correct").toBe("AA-aa");
    q1.panels[1].getQuestionByName("q1-q1").value = "B";
    q1.panels[1].getQuestionByName("q1-q2").value = "BB";
    q1.panels[1].getQuestionByName("q1-q3").value = "BB-bb";
    expect(q2.visibleChoices.length, "There are two choice").toBe(2);
    expect(q2.visibleChoices[1].value, "the second value is correct").toBe("BB");
    expect(q2.visibleChoices[1].text, "the second text is correct").toBe("BB-bb");
    q1.addPanel();
    expect(q2.visibleChoices.length, "There are two choice, new panel is empty").toBe(2);
    q1.panels[2].getQuestionByName("q1-q1").value = "C";
    expect(q2.visibleChoices.length, "There are two choice, q1-q2 is empty").toBe(2);
    q1.panels[2].getQuestionByName("q1-q2").value = "CC";
    q1.panels[2].getQuestionByName("q1-q3").value = "CC-cc";
    expect(q2.visibleChoices.length, "There are three choice").toBe(3);
    expect(q2.visibleChoices[2].value, "the third value is correct").toBe("CC");
    expect(q2.visibleChoices[2].text, "the third text is correct").toBe("CC-cc");
  });
  test("Check isUsingCarryForward on deleting matrix dynamic question", () => {
    const survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON({ elements: [
      { type: "matrixdynamic", name: "q1" },
      { type: "dropdown", name: "q2", choicesFromQuestion: "q1" }
    ] });
    const q1 = <QuestionSelectBase>survey.getQuestionByName("q1");
    const q2 = <QuestionSelectBase>survey.getQuestionByName("q2");
    expect(q2.choicesFromQuestion, "set correctly").toBe("q1");
    expect(q2.isUsingCarryForward, "Carryforward flag is set").toBe(true);
    q1.delete();
    expect(q2.choicesFromQuestion, "it is empty").toBeFalsy();
    expect(q2.isUsingCarryForward, "Carryforward flag is unset").toBe(false);
  });
  test("Check isUsingCarryForward on deleting matrix dynamic question with doDispose = false parameter", () => {
    const survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON({ elements: [
      { type: "matrixdynamic", name: "q1" },
      { type: "dropdown", name: "q2", choicesFromQuestion: "q1" }
    ] });
    const q1 = <QuestionSelectBase>survey.getQuestionByName("q1");
    const q2 = <QuestionSelectBase>survey.getQuestionByName("q2");
    expect(q2.choicesFromQuestion, "set correctly").toBe("q1");
    expect(q2.isUsingCarryForward, "Carryforward flag is set").toBe(true);
    q1.delete(false);
    expect(q2.choicesFromQuestion, "it is empty").toBeFalsy();
    expect(q2.isUsingCarryForward, "Carryforward flag is unset").toBe(false);
  });
  test("Use carryForward with panel dynamic + update data on survey.data=data;", () => {
    const survey = new SurveyModel({ elements: [
      { type: "checkbox", name: "q2", choicesFromQuestion: "q1", choiceValuesFromQuestion: "q1-q2", choiceTextsFromQuestion: "q1-q3" },
      { type: "paneldynamic", name: "q1", panelCount: 2,
        templateElements: [{ name: "q1-q1", type: "text" }, { name: "q1-q2", type: "text" }, { name: "q1-q3", type: "text" }]
      }
    ] });
    const q1 = <QuestionPanelDynamicModel>survey.getQuestionByName("q1");
    const q2 = <QuestionSelectBase>survey.getQuestionByName("q2");
    survey.data = { q1: [{ "q1-q2": 1, "q1-q3": "Item 1" }, { "q1-q2": 2, "q1-q3": "Item 2" }] };
    expect(q2.visibleChoices.length, "Create choices").toBe(2);
    expect(q2.visibleChoices[0].value, "the first value is correct").toBe(1);
    expect(q2.visibleChoices[0].text, "the first text is correct").toBe("Item 1");
    expect(q2.visibleChoices[1].value, "the second value is correct").toBe(2);
    expect(q2.visibleChoices[1].text, "the second text is correct").toBe("Item 2");
  });
  test("Use carryForward with matrix dynamic & choicesVisibleIf", () => {
    const survey = new SurveyModel({ elements: [
      { type: "matrixdynamic", name: "q1", columns: [{ name: "col1", cellType: "text" }] },
      { type: "checkbox", name: "q2", choicesFromQuestion: "q1", choicesVisibleIf: "{item} != 'A'" }
    ] });
    const q1 = <QuestionMatrixDynamicModel>survey.getQuestionByName("q1");
    const q2 = <QuestionSelectBase>survey.getQuestionByName("q2");
    expect(q2.choicesFromQuestion, "choicesFromQuestion is set").toBe("q1");
    expect(q2.isUsingCarryForward, "Carryforward flag is set").toBe(true);
    expect(q2.visibleChoices.length, "There is no choices").toBe(0);
    expect(q2.visibleChoices.length, "There is no choices, row is empty").toBe(0);
    q1.visibleRows[0].cells[0].value = "A";
    expect(survey.data, "survey.data is correct").toEqual({ q1: [{ col1: "A" }, {}] });
    expect(q2.visibleChoices.length, "There is one choice, filtering").toBe(0);
    q1.visibleRows[1].cells[0].value = "B";
    expect(q2.visibleChoices.length, "There is one choice").toBe(1);
    expect(q2.visibleChoices[0].value, "the second value is correct").toBe("B");
    q1.addRow();
    expect(q2.visibleChoices.length, "There is one choice, new row is empty").toBe(1);
    q1.visibleRows[2].cells[0].value = "C";
    expect(survey.data, "survey.data is correct, #2").toEqual({ q1: [{ col1: "A" }, { col1: "B" }, { col1: "C" }] });
    expect(q2.visibleChoices.length, "There are three choice").toBe(2);
    expect(q2.visibleChoices[1].value, "the third value is correct").toBe("C");
  });

  test("Allow to override default value fro choicesByUrl.path Bug#6766", () => {
    const prop = Serializer.findProperty("choicesByUrl", "path");
    prop.defaultValue = "list";
    const q1 = new QuestionDropdownModel("q1");
    expect(q1.choicesByUrl.path, "get new default value for path").toBe("list");
    prop.defaultValue = undefined;
  });
  test("Infinitive loop error by using carryForward, Bug#8232", () => {
    const survey = new SurveyModel({ elements: [
      {
        type: "checkbox",
        name: "q1",
        visibleIf: "{q1} notempty",
        choices: [{ value: 1, text: "Item 1" }, { value: 2, text: "Item 2" }, { value: 3, text: "Item 3" },
          { value: 4, text: "Item 4" }, { value: 5, text: "Item 5" }],
        choicesFromQuestionMode: "selected",
        hideIfChoicesEmpty: true,
      },
      {
        type: "checkbox",
        name: "q2",
        choicesFromQuestion: "q1",
        choicesFromQuestionMode: "unselected",
        hideIfChoicesEmpty: true,
      }],
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const q2 = <QuestionCheckboxModel>survey.getQuestionByName("q2");
    expect(q1, "q1 exists").toBeTruthy();
    expect(q2, "q2 exists").toBeTruthy();
    expect(q1.visibleChoices.length, "q1.visibleChoices").toBe(5);
    expect(q2.visibleChoices.length, "q2.visibleChoices").toBe(5);
    expect(q2.isVisible, "q2 is visible").toBe(true);
  });
  test("Change carryForwardQuestionType to let question banner in creator that something is changed, Bug#5495-in-Creator", () => {
    const survey = new SurveyModel({ elements: [
      {
        type: "checkbox",
        name: "q1",
      },
      {
        type: "checkbox",
        name: "q2",
      },
      {
        type: "checkbox",
        name: "q3",
        choicesFromQuestion: "q1"
      }],
    });
    survey.setDesignMode(true);
    const q3 = <QuestionCheckboxModel>survey.getQuestionByName("q3");
    let counterOn = 0;
    let counterOff = 0;
    q3.registerFunctionOnPropertyValueChanged("carryForwardQuestionType", () => {
      if (q3.isUsingCarryForward) {
        counterOn++;
      } else {
        counterOff ++;
      }
    });
    q3.choicesFromQuestion = "q2";
    expect(counterOn, "counterOn #1").toBe(1);
    expect(counterOff, "counterOff #1").toBe(1);
    q3.choicesFromQuestion = "q1";
    expect(counterOn, "counterOn #2").toBe(2);
    expect(counterOff, "counterOff #2").toBe(2);
    survey.setDesignMode(false);
    q3.choicesFromQuestion = "q2";
    expect(counterOn, "counterOn #3").toBe(2);
    expect(counterOff, "counterOff #3").toBe(2);
    q3.choicesFromQuestion = "";
    survey.setDesignMode(false);
    q3.choicesFromQuestion = "q2";
    counterOn = 0;
    counterOff = 0;
    expect(counterOn, "counterOn #4").toBe(0);
    expect(counterOff, "counterOff #4").toBe(0);
  });
  test("Use carryForward with panel dynamic + choiceValuesFromQuestion + valueName, Bug#6948-1", () => {
    const survey = new SurveyModel({ elements: [
      { type: "paneldynamic", name: "q1", valueName: "sharedData",
        templateElements: [{ name: "q1-q1", type: "text" }]
      },
      { type: "checkbox", name: "q2", choicesFromQuestion: "q1", choiceValuesFromQuestion: "q1-q1" }
    ] });
    const q1 = <QuestionPanelDynamicModel>survey.getQuestionByName("q1");
    const q2 = <QuestionCheckboxModel>survey.getQuestionByName("q2");
    q1.addPanel();
    q1.panels[0].getQuestionByName("q1-q1").value = "aaa";
    q1.addPanel();
    q1.panels[1].getQuestionByName("q1-q1").value = "bbb";
    expect(q2.visibleChoices.length, "There are two choice").toBe(2);
    expect(q2.visibleChoices[0].value, "the first value is correct").toBe("aaa");
    expect(q2.visibleChoices[1].value, "the second value is correct").toBe("bbb");
  });

  test("Use carryForward with panel dynamic + choiceValuesFromQuestion + removing the value, Bug#9399", () => {
    const survey = new SurveyModel({ elements: [
      { type: "paneldynamic", name: "q1", valueName: "sharedData",
        templateElements: [{ name: "q1-q1", type: "text" }]
      },
      { type: "dropdown", name: "q2", choicesFromQuestion: "q1", choiceValuesFromQuestion: "q1-q1" }
    ] });
    const q1 = <QuestionPanelDynamicModel>survey.getQuestionByName("q1");
    const q2 = <QuestionCheckboxModel>survey.getQuestionByName("q2");
    q1.addPanel();
    q1.panels[0].getQuestionByName("q1-q1").value = "aaa";
    q1.addPanel();
    q1.panels[1].getQuestionByName("q1-q1").value = "bbb";
    expect(q2.visibleChoices.length, "There are two choices").toBe(2);
    q2.value = "bbb";
    expect(q2.isEmpty(), "q2 is not empty").toBe(false);
    q1.removePanel(1);
    expect(q2.visibleChoices.length, "There is one choice").toBe(1);
    expect(q2.isEmpty(), "q2 is empty").toBe(true);
  });

  test("Use carryForward with panel dynamic + choiceValuesFromQuestion + valueName, Bug#6948-2", () => {
    const survey = new SurveyModel({ elements: [
      { type: "paneldynamic", name: "q1", valueName: "sharedData",
        templateElements: [{ name: "q1-q1", type: "text" }]
      },
      { type: "paneldynamic", name: "q2", valueName: "sharedData",
        templateElements: [{ name: "q2-q2", type: "checkbox", choicesFromQuestion: "q1", choiceValuesFromQuestion: "q1-q1" }]
      }
    ] });
    const q1 = <QuestionPanelDynamicModel>survey.getQuestionByName("q1");
    const q2 = <QuestionPanelDynamicModel>survey.getQuestionByName("q2");
    q1.addPanel();
    q1.panels[0].getQuestionByName("q1-q1").value = "aaa";
    q1.addPanel();
    q1.panels[1].getQuestionByName("q1-q1").value = "bbb";
    const q2_q2 = q2.panels[0].getQuestionByName("q2-q2");
    expect(q2_q2.visibleChoices.length, "There are two choice").toBe(2);
    expect(q2_q2.visibleChoices[0].value, "the first value is correct").toBe("aaa");
    expect(q2_q2.visibleChoices[1].value, "the second value is correct").toBe("bbb");
  });
  test("Use carryForward with panel dynamic + incorrect values, Bug#9478", () => {
    const survey = new SurveyModel({ pages: [
      {
        elements: [
          {
            type: "paneldynamic",
            name: "question1",
            templateElements: [
              {
                type: "text",
                name: "question2",
              },
            ],
          },
        ],
      },
      {
        elements: [
          {
            type: "paneldynamic",
            name: "question4",
            templateElements: [
              {
                type: "paneldynamic",
                name: "question5",
                templateElements: [
                  {
                    type: "dropdown",
                    name: "question3",
                    isRequired: true,
                    choicesFromQuestion: "question1",
                    choiceValuesFromQuestion: "question2",
                    choiceTextsFromQuestion: "question2",
                  },
                  {
                    type: "text",
                    name: "question11",
                    defaultValueExpression: "{panel.question3} empty",
                  },
                ],
              },
            ],
            panelCount: 1,
          },
        ],
      },
    ] });
    survey.data = {
      "question1": [
        {
          "question2": "Item1*"
        },
        {
          "question2": "Item2*"
        }
      ],
      "question4": [
        {
          "question5": [
            {
              "question11": false,
              "question3": "Item2"
            }
          ]
        }
      ]
    };
    survey.nextPage();
    expect(survey.tryComplete(), "The value is incorrect").toBe(false);
  });
  test("SelectBase visibleChoices order & locale change", () => {
    const survey = new SurveyModel({ elements: [
      { type: "dropdown", name: "q1", choicesOrder: "asc",
        choices: [{ value: "A", text: { default: "AA", de: "BAA" } },
          { value: "B", text: { default: "BB", de: "ABB" } }] }
    ] });
    const question = <QuestionSelectBase>survey.getQuestionByName("q1");
    expect(question.visibleChoices.length, "There are 4 items").toBe(2);
    expect(question.visibleChoices[0].value, "the first item").toBe("A");
    expect(question.visibleChoices[1].value, "the second item").toBe("B");
    survey.locale = "de";
    expect(question.choicesOrder, "The order is correct").toBe("asc");
    expect(question.getLocale(), "question locale is correct").toBe("de");
    expect(question.choices[0].calculatedText, "the first item calculatedText, de").toBe("BAA");
    expect(question.choices[1].calculatedText, "the second item calculatedText, de").toBe("ABB");
    expect(question.choices[0].getLocale(), "ItemValue locText locale is correct").toBe("de");
    expect(question.visibleChoices[0].value, "the first item, de").toBe("B");
    expect(question.visibleChoices[1].value, "the second item, de").toBe("A");
    expect(question.visibleChoices[0].calculatedText, "the first visible item calculatedText, de").toBe("ABB");
    expect(question.visibleChoices[1].calculatedText, "the second visible item calculatedText, de").toBe("BAA");
  });
  test("SelectBase visibleChoices for selectAll, none and showOtherItem", () => {
    const json = { elements: [
      { type: "checkbox", name: "q1", choices: ["a", "b", "c"], showSelectAllItem: true, showNoneItem: true, showOtherItem: true }
    ] };
    const survey = new SurveyModel(json);
    const question = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    let choices = question.visibleChoices;
    expect(choices.length, "6 items, #1").toBe(6);
    expect(choices[0].id, "all index #1").toBe("selectall");
    expect(choices[4].value, "none index #1").toBe("none");
    expect(choices[5].value, "other index #1").toBe("other");

    settings.specialChoicesOrder.noneItem = [5];
    question.showNoneItem = false;
    question.showNoneItem = true;
    choices = question.visibleChoices;
    expect(choices.length, "6 items, #2").toBe(6);
    expect(choices[0].id, "all index #2").toBe("selectall");
    expect(choices[4].value, "other index #2").toBe("other");
    expect(choices[5].value, "none index #2").toBe("none");

    settings.specialChoicesOrder.noneItem = [-5, 5];
    question.showNoneItem = false;
    question.showNoneItem = true;
    choices = question.visibleChoices;
    expect(choices.length, "7 items, #3").toBe(7);
    expect(choices[0].value, "none index (up) #3").toBe("none");
    expect(choices[1].id, "all index #3").toBe("selectall");
    expect(choices[5].value, "other index #3").toBe("other");
    expect(choices[6].value, "none index (bottom) #3").toBe("none");

    settings.specialChoicesOrder.selectAllItem = [-1];
    settings.specialChoicesOrder.noneItem = [1];
    settings.specialChoicesOrder.otherItem = [4];
  });
  test("Double noneItem and SelectAllItem", () => {
    settings.specialChoicesOrder.noneItem = [-3, 3];
    const json = { elements: [
      { type: "checkbox", name: "q1", choices: ["a", "b", "c"], showSelectAllItem: true, showNoneItem: true, showOtherItem: true }
    ] };
    const survey = new SurveyModel(json);
    const question = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    question.selectAll();
    expect(question.isItemSelected(question.selectAllItem), "Select Item is selected").toBe(true);
    expect(question.isAllSelected, "isAllSelected #1").toBe(true);
    question.value = ["a", "b"];
    expect(question.isItemSelected(question.selectAllItem), "Select Item is not selected").toBe(false);
    expect(question.isAllSelected, "isAllSelected #2").toBe(false);
    settings.specialChoicesOrder.selectAllItem = [-1];
    settings.specialChoicesOrder.noneItem = [1];
    settings.specialChoicesOrder.otherItem = [4];
  });
  test("Double noneItem & selectAllItem and headItems/footItems", () => {
    settings.specialChoicesOrder.noneItem = [-2, 4];
    settings.specialChoicesOrder.otherItem = [1];
    settings.specialChoicesOrder.selectAllItem = [-2, 3];
    const json = { elements: [
      { type: "checkbox", name: "q1", choices: ["a", "b", "c"], showSelectAllItem: true, showNoneItem: true, showOtherItem: true }
    ] };
    const survey = new SurveyModel(json);
    const question = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    question.separateSpecialChoices = true;

    expect(question.visibleChoices.length, "There are 8 items").toBe(8);
    expect(question.headItems.length, "There are two items in head items").toBe(2);
    expect(question.headItems[0].value, "head none").toBe("none");
    expect(question.headItems[1].id, "head selectall").toBe("selectall");
    expect(question.footItems.length, "There are three items in footer items").toBe(3);
    expect(question.footItems[0].value, "foot other").toBe("other");
    expect(question.footItems[1].id, "foot selectall").toBe("selectall");
    expect(question.footItems[2].value, "foot none").toBe("none");

    settings.specialChoicesOrder.selectAllItem = [-1];
    settings.specialChoicesOrder.noneItem = [1];
    settings.specialChoicesOrder.otherItem = [4];
  });
  test("Select all disable/enabled", () => {
    const json = { elements: [
      { type: "checkbox", name: "q1",
        choices: [{ value: "a", visibleIf: "{val1}=1" }, { value: "b", enableIf: "{val2}=1" }],
        showSelectAllItem: true, showNoneItem: true }
    ] };
    const survey = new SurveyModel(json);
    const question = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const selectAll = question.selectAllItem;
    expect(selectAll.isEnabled, "#1").toBe(false);
    expect(question.isItemSelected(selectAll), "#1.1").toBe(false);
    survey.setVariable("val1", 1);
    expect(selectAll.isEnabled, "#2").toBe(true);
    expect(question.isItemSelected(selectAll), "#2.1").toBe(false);
    survey.setVariable("val1", 2);
    expect(selectAll.isEnabled, "#3").toBe(false);
    expect(question.isItemSelected(selectAll), "#3.1").toBe(false);
    survey.setVariable("val2", 1);
    expect(selectAll.isEnabled, "#4").toBe(true);
    expect(question.isItemSelected(selectAll), "#4.1").toBe(false);
    survey.setVariable("val2", 2);
    expect(selectAll.isEnabled, "#5").toBe(false);
    expect(question.isItemSelected(selectAll), "#5.1").toBe(false);
  });
  test("question.selectAll() disable/enabled and visible", () => {
    const json = { elements: [
      { type: "checkbox", name: "q1",
        choices: [{ value: "a", visibleIf: "{val1}=1" }, { value: "b", enableIf: "{val2}=1" }, "c"],
        showSelectAllItem: true, showNoneItem: true }
    ] };
    const survey = new SurveyModel(json);
    const question = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const selectAll = question.selectAllItem;
    expect(question.isItemSelected(selectAll), "#1.1").toBe(false);
    question.selectAll();
    expect([...(question.value)], "#1.2").toEqual(["c"]);
    expect(question.isItemSelected(selectAll), "#1.3").toBe(true);

    survey.setVariable("val1", 1);
    expect(question.isItemSelected(selectAll), "#2.1").toBe(false);
    question.selectAll();
    expect([...(question.value)], "#2.2").toEqual(["a", "c"]);
    expect(question.isItemSelected(selectAll), "#2.3").toBe(true);

    survey.setVariable("val2", 1);
    expect(question.isItemSelected(selectAll), "#3.1").toBe(false);
    question.selectAll();
    expect([...(question.value)], "#3.2").toEqual(["a", "b", "c"]);
    expect(question.isItemSelected(selectAll), "#3.3").toBe(true);
  });
  test("Select all disable/enabled showOtherItem=true", () => {
    const json = { elements: [
      { type: "checkbox", name: "q1", showSelectAllItem: true, showOtherItem: true }
    ] };
    const survey = new SurveyModel(json);
    const question = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const selectAll = question.selectAllItem;
    expect(selectAll.isEnabled, "#1").toBe(false);
    expect(question.isItemSelected(selectAll), "#2").toBe(false);
  });
  test("Select all and clickItemHandler", () => {
    const json = { elements: [
      { type: "checkbox", name: "q1", choices: [1, 2, 3], showSelectAllItem: true }
    ] };
    const survey = new SurveyModel(json);
    const question = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    expect(question.selectAllItem.value, "select all equals empty value").toBe("");
    expect(question.isAllSelected, "#1").toBe(false);
    question.clickItemHandler(question.selectAllItem, true);
    expect(question.isAllSelected, "#2").toBe(true);
    question.clickItemHandler(question.selectAllItem, false);
    expect(question.isAllSelected, "#3").toBe(false);
    question.clickItemHandler(question.selectAllItem);
    expect(question.isAllSelected, "#4").toBe(true);
    question.clickItemHandler(question.selectAllItem);
    expect(question.isAllSelected, "#5").toBe(false);
  });
  test("Test dropdown in CreatorV2 & restful", () => {
    const json = { elements: [
      { type: "checkbox", name: "q1", choices: [1, 2, 3, 4, 5] }
    ] };
    const survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON(json);
    const question = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    expect(question.isUsingRestful, "isUsingRestful #1").toBe(false);
    expect(question.visibleChoices.length, "3 built-in + 5 choices + 1 add item, #1").toBe(3 + 5 + 1);
    question.choicesByUrl.url = "test_url";
    expect(question.isUsingRestful, "isUsingRestful #2").toBe(true);
    expect(question.visibleChoices.length, "3 built-in + do not show default choices, #2").toBe(3);
    question.choicesByUrl.url = "";
    expect(question.isUsingRestful, "isUsingRestful #3").toBe(false);
    expect(question.visibleChoices.length, "3 built-in + 5 choices + 1 add item, #3").toBe(3 + 5 + 1);
  });
  test("isUsingRestful & loading", () => {
    const json = { elements: [
      { type: "checkbox", name: "q1", choicesByUrl: { url: "abc" } },
      { type: "checkbox", name: "q2" }
    ] };
    const survey = new SurveyModel(json);
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const q2 = <QuestionCheckboxModel>survey.getQuestionByName("q2");
    expect(q1.isUsingRestful, "q1 #1").toBe(true);
    expect(q2.isUsingRestful, "q2 #1").toBe(false);
    q1.choicesByUrl.url = "";
    expect(q1.isUsingRestful, "q1 #2").toBe(false);
    q1.choicesByUrl.url = "edf";
    expect(q1.isUsingRestful, "q1 #3").toBe(true);
  });
  test("checkbox max(min)SelectedChoices validation", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "q1"
        }
      ]
    });
    const q = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    q.minSelectedChoices = 10;
    expect(q.minSelectedChoices, "q.minSelectedChoices, #1").toBe(10);
    q.maxSelectedChoices = 5;
    expect(q.maxSelectedChoices, "q.maxSelectedChoices, #2").toBe(10);
    q.minSelectedChoices = 20;
    expect(q.minSelectedChoices, "q.minSelectedChoices, #3").toBe(10);
    q.maxSelectedChoices = 0;
    q.minSelectedChoices = 20;
    expect(q.minSelectedChoices, "q.minSelectedChoices, #4").toBe(20);
    q.minSelectedChoices = 0;
    q.maxSelectedChoices = 5;
    expect(q.maxSelectedChoices, "q.maxSelectedChoices, #5").toBe(5);
  });
  test("minSelectedChoices in checkbox & known & other one selection, Bug#9830", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "q1",
          choices: [1, 2, 3, 4, 5],
          showOtherItem: true,
          showNoneItem: true,
          showRefuseItem: true,
          showDontKnowItem: true,
        },
      ],
    });
    const question = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    question.minSelectedChoices = 3;
    question.value = [2, 3];
    expect(question.validate(), "validate #1").toBe(false);
    question.clickItemHandler(question.noneItem, true);
    expect([...(question.value)], "value #2").toEqual(["none"]);
    expect(question.validate(), "validate #2").toBe(true);
    question.value = [2, 3];
    expect(question.validate(), "validate #3").toBe(false);
    question.clickItemHandler(question.refuseItem, true);
    expect([...(question.value)], "value #4").toEqual(["refused"]);
    expect(question.validate(), "validate #4").toBe(true);
    question.value = [2];
    expect(question.validate(), "validate #5").toBe(false);
    question.clickItemHandler(question.dontKnowItem, true);
    expect([...(question.value)], "value #6").toEqual(["dontknow"]);
    expect(question.validate(), "validate #6").toBe(true);
  });
  test("checkbox, selectAll & survey.data, bug#7657", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "isRequired": true,
          "choices": [
            "One",
            "Two",
            "Three"
          ],
          "showNoneItem": true,
          "showSelectAllItem": true
        }
      ]
    });
    const q = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    q.selectAll();
    q.clickItemHandler(q.choices[2]);
    expect([...(q.value)], "q.value, #1").toEqual(["One", "Two"]);
    expect(survey.data, "survey.data, #1").toEqual({ q1: ["One", "Two"] });
    survey.doComplete();
    expect([...(q.value)], "q.value, #2").toEqual(["One", "Two"]);
    expect(survey.data, "survey.data, #2").toEqual({ q1: ["One", "Two"] });
  });
  test("Do not show show choices in designer", () => {
    const json = { elements: [
      { type: "checkbox", name: "q1", choices: [1, 2, 3, 4, 5] }
    ] };
    const survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON(json);
    const question = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    expect(question.visibleChoices.length, "Show choices in designer, #1").toBe(5 + 1 + 3);
    question.isMessagePanelVisible = true;
    expect(question.visibleChoices.length, "Hide choices in designer, #2").toBe(3);
    question.isMessagePanelVisible = false;
    expect(question.visibleChoices.length, "Show choices in designer, #1").toBe(5 + 1 + 3);
  });
  test("question checkbox displayValue() with other and comment", () => {
    const q1 = new QuestionCheckboxModel("q1");
    q1.fromJSON({
      "type": "checkbox",
      "name": "q1",
      "showCommentArea": true,
      "commentText": "Comment",
      "choices": [
        "Item 1",
        "Item 2",
        "Item 3"
      ],
      "showOtherItem": true
    });
    q1.value = ["Item 1", "Item 2", "Other Value"];
    expect(q1.displayValue, "Other value should be kept").toEqual("Item 1, Item 2, Other Value");
  });
  test("Default comment & otherItem text, Bug#9733", () => {
    const q1 = new QuestionCheckboxModel("q1");
    expect(q1.commentText, "Default comment text is correct").toBe("Please leave a comment");
    expect(q1.otherText, "Default other item text is correct").toBe("Other (describe)");
  });

  test("checkbox with incorrect defaultValue, other & survey.data Bug#7943", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "defaultValue": [
            "101"
          ],
          "choices": [1, 2],
          "showOtherItem": true,
        }
      ]
    });
    const q = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    expect([...(q.value)], "q.value").toEqual(["other"]);
    expect(q.comment, "q.comment").toBe("101");
    expect(survey.data, "survey.data").toEqual({ q1: ["other"], "q1-Comment": "101" });
    survey.doComplete(false);
    expect(survey.data, "survey.data").toEqual({ q1: ["other"], "q1-Comment": "101" });
  });
  test("radiogroup with incorrect defaultValue, other & survey.data Bug#7943", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "radiogroup",
          "name": "q1",
          "defaultValue": [
            "101"
          ],
          "choices": [1, 2],
          "showOtherItem": true,
        }
      ]
    });
    const q = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    expect(q.value, "q.value").toEqual("other");
    expect(q.comment, "q.comment").toBe("101");
    expect(survey.data, "survey.data").toEqual({ q1: "other", "q1-Comment": "101" });
    survey.doComplete(false);
    expect(survey.data, "survey.data on complete").toEqual({ q1: "other", "q1-Comment": "101" });
  });
  test("On value changed, comment and valueName Bug#8137", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "radiogroup",
          "name": "q1",
          "valueName": "val1",
          "choices": [1, 2],
          "showOtherItem": true,
        }
      ]
    });
    let counter = 0;
    let questionName = "";
    let name = "";
    let value = undefined;
    survey.onValueChanged.add((sender, options) => {
      counter ++;
      questionName = options.question.name;
      name = options.name;
      value = options.value;
    });
    const q = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    q.value = 1;
    expect(counter, "counter #1").toBe(1);
    expect(questionName, "question.name #1").toBe("q1");
    expect(name, "name #1").toBe("val1");
    expect(value, "value #1").toBe(1);
    q.value = "other";
    expect(counter, "counter #2").toBe(2);
    questionName = "";
    name = "";
    value = undefined;
    q.otherValue = "comment1";
    expect(counter, "counter #3").toBe(3);
    expect(questionName, "question name #3").toBe("q1");
    expect(name, "name #3").toBe("val1-Comment");
    expect(value, "value #3").toBe("comment1");
  });
  test("maxSelectedChoices & getItemClass, bug#8159", () => {
    var json = {
      elements: [
        {
          type: "checkbox",
          name: "q1",
          choices: ["Item1", "Item2", "Item3"],
          maxSelectedChoices: 2
        },
      ],
    };
    const survey = new SurveyModel(json);
    const q1 = <QuestionSelectBase>survey.getQuestionByName("q1");
    const disableStyle = "sv_q_disable";
    const readOnlyStyle = "sv_q_disable";
    q1.cssClasses.itemDisabled = disableStyle;
    q1.cssClasses.itemReadOnly = readOnlyStyle;
    q1.renderedValue = ["Item1", "Item3"];
    expect(q1.visibleChoices[0].enabled, "Item1 enabled #1").toBeTruthy();
    expect(q1.visibleChoices[1].enabled, "Item2 enabled #2").toBeFalsy();

    expect(q1.getItemClass(q1.visibleChoices[0]).indexOf(disableStyle) >= 0, "Item1 disabled #1").toBeFalsy();
    expect(q1.getItemClass(q1.visibleChoices[1]).indexOf(disableStyle) >= 0, "Item2 disabled #2").toBeTruthy();
    expect(q1.getItemClass(q1.visibleChoices[2]).indexOf(disableStyle) >= 0, "Item3 disabled #3").toBeFalsy();

    expect(q1.getItemClass(q1.visibleChoices[0]).indexOf(readOnlyStyle) >= 0, "Item1 read-only #1").toBeFalsy();
    expect(q1.getItemClass(q1.visibleChoices[1]).indexOf(readOnlyStyle) >= 0, "Item2 read-only #2").toBeTruthy();
    expect(q1.getItemClass(q1.visibleChoices[2]).indexOf(readOnlyStyle) >= 0, "Item3 read-only #3").toBeFalsy();
  });
  test("radiogroup.getConditionJson, bug#8226", () => {
    var json = {
      elements: [
        { type: "radiogroup", name: "q1", allowClear: true, choices: ["Item1"] },
        { type: "radiogroup", name: "q2", choices: ["Item1"] }
      ],
    };
    const survey = new SurveyModel(json);
    const q1 = survey.getQuestionByName("q1");
    const q2 = survey.getQuestionByName("q2");
    const res = { type: "radiogroup", name: "q1", choices: ["Item1"] };
    expect(q1.getConditionJson(), "q1").toEqual(res);
    res.name = "q2";
    expect(q2.getConditionJson(), "q2").toEqual(res);
  });
  test("dropdown.clearValue(true) for showCommentArea & showOtherItem, bug#8226", () => {
    var json = {
      elements: [
        { type: "dropdown", name: "q1", showCommentArea: true, choices: [1, 2] },
        { type: "dropdown", name: "q2", showOtherItem: true, choices: [1, 2] },
        { type: "dropdown", name: "q3", showCommentArea: true, showOtherItem: true, choices: [1, 2] },
        { type: "dropdown", name: "q4", showOtherItem: true, storeOthersAsComment: false, choices: [1, 2] }
      ],
    };
    const survey = new SurveyModel(json);
    const q1 = survey.getQuestionByName("q1");
    const q2 = survey.getQuestionByName("q2");
    const q3 = survey.getQuestionByName("q3");
    const q4 = survey.getQuestionByName("q4");
    q1.value = 1;
    q1.comment = "abc";
    q1.clearValue(true);
    q2.value = "other";
    q2.otherValue = "abc";
    q2.clearValue(true);
    q3.value = "val";
    q3.comment = "abc";
    q3.clearValue(true);
    q4.value = "val";
    q4.clearValue(true);

    expect(q1.value, "q1.value").toBeUndefined();
    expect(q1.comment, "q1.comment").toBe("abc");
    expect(q2.value, "q2.value").toBeUndefined();
    expect(q2.comment, "q2.comment").toBeFalsy();
    expect(q3.value, "q3.value").toBeUndefined();
    expect(q3.comment, "q3.comment").toBe("abc");
    expect(q4.value, "q4.value").toBeUndefined();
    expect(q4.comment, "q4.comment").toBeFalsy();
  });
  test("storeOthersAsComment & entering comment equals to the value in the choice, bug#9619", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "radiogroup", name: "q1", choices: ["red", "yellow", "green"], "showOtherItem": true },
        { type: "checkbox", name: "q2", choices: ["red", "yellow", "green"], "showOtherItem": true }
      ],
      storeOthersAsComment: false
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    q1.value = "other";
    expect(q1.isOtherSelected, "q1, isOther is selected").toBe(true);
    q1.otherValue = "red";
    expect(q1.value, "q1, value is red").toBe("red");
    expect(q1.selectedItem.value, "q1, Make the red item seleted").toBe("red");
    expect(q1.isOtherSelected, "q1, isOther is not selected").toBe(false);
    const q2 = <QuestionCheckboxModel>survey.getQuestionByName("q2");
    q2.value = ["green", "other"];
    expect(q2.isOtherSelected, "q2, isOther is selected, #1").toBe(true);
    q2.otherValue = "red";
    expect([...(q2.value)], "q2, Make the red item seleted, #1").toEqual(["green", "red"]);
    expect(q2.isOtherSelected, "q2, isOther is not selected, #1").toBe(false);
    q2.value = ["green", "other"];
    expect(q2.isOtherSelected, "q2, isOther is selected, #2").toBe(true);
    q2.otherValue = "green";
    expect([...(q2.value)], "q2, Make the red item seleted, #2").toEqual(["green"]);
    expect(q2.isOtherSelected, "q2, isOther is not selected, #2").toBe(false);
  });
  test("valuePropertyName & complete trigger, bug#8434", () => {
    const survey = new SurveyModel({
      "pages": [
        {
          "name": "page1",
          "elements": [
            {
              "type": "checkbox",
              "name": "models",
              "choices": [1, 2, 3],
              "showNoneItem": true,
              "valuePropertyName": "model_id"
            }
          ]
        },
        {
          "name": "page2",
          "elements": [
            {
              "type": "text",
              "name": "question1"
            }
          ]
        }
      ],
      "triggers": [
        {
          "type": "complete",
          "expression": "{models-unwrapped} = ['none']"
        }
      ]
    });
    const q = <QuestionCheckboxModel>survey.getQuestionByName("models");
    expect(survey.calcIsCompleteButtonVisible(), "#1").toBe(false);
    q.renderedValue = ["none"];
    expect(survey.calcIsCompleteButtonVisible(), "#2").toBe(true);
    q.renderedValue = [1];
    expect(survey.calcIsCompleteButtonVisible(), "#3").toBe(false);
    q.renderedValue = ["none"];
    expect(survey.calcIsCompleteButtonVisible(), "#4").toBe(true);
  });
  test("Unselect none item, bug#8438", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": [1, 2, 3],
          "showNoneItem": true
        }
      ]
    });
    const q = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    q.clickItemHandler(q.noneItem, true);
    expect([...(q.value)], "#1").toEqual(["none"]);
    q.clickItemHandler(q.noneItem, false);
    expect(q.isEmpty(), "#2").toBe(true);
    q.clickItemHandler(q.noneItem, true);
    expect([...(q.value)], "#3").toEqual(["none"]);
  });

  test("Add condition custom property", () => {
    Serializer.addProperty("itemvalue", {
      name: "customExp:expression",
      onExecuteExpression: (obj, res) => {
        obj.setPropertyValue("customVal", res);
      }
    });
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "q1",
          choices: [1, 2, { value: 3, customExp: "{q1.length}" }]
        }
      ]
    });
    const q = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const item3 = q.choices[2];
    expect(item3.getPropertyValue("customVal"), "#1").toBe(0);
    q.value = [1, 2, 3];
    expect(item3.getPropertyValue("customVal"), "#2").toBe(3);
    q.value = [2];
    expect(item3.getPropertyValue("customVal"), "#3").toBe(1);

    Serializer.removeProperty("itemvalue", "customExp");
  });
  test("question checkbox add a custom property into choicesByUrl, Bug#8783", () => {
    Serializer.addProperty("choicesByUrl", "jsonpath");
    const survey = new SurveyModel({
      elements: [
        { type: "checkbox", name: "q1",
          choicesByUrl: { valueName: "name", jsonpath: "mypath" }
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    expect(q1.choicesByUrl.valueName, "valueName").toBe("name");
    expect(q1.choicesByUrl["jsonpath"], "load jsonpath").toBe("mypath");
    q1.choicesByUrl["jsonpath"] = "newpath";
    expect(q1.toJSON(), "#2").toEqual({ name: "q1", choicesByUrl: { valueName: "name", jsonpath: "newpath" } });
    Serializer.removeProperty("choicesByUrl", "jsonpath");
  });
  test("Clear action in locale & survey.locale change, Bug#9113", () => {
    const survey = new SurveyModel();
    survey.css = survey.css = { root: "sd-root-modern" };
    survey.fromJSON({
      elements: [{ type: "radiogroup", name: "q1", allowClear: true }]
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    expect(q1.getTitleToolbar()).toBeTruthy();
    expect(q1.titleActions.length, "one action").toBe(1);
    const item = q1.titleActions[0];
    expect(item.locTitle.localizationName, "locName").toBe("clearCaption");
    expect(item.locTitle.locale, "locale #1").toBe("");
    survey.locale = "de";
    expect(item.locTitle.locale, "locale #2").toBe("de");
  });
  test("ItemValue tooltip, #9269", () => {
    const item = new ItemValue(1);
    expect(item.title, "#1").toBe("1");
    expect(item.getTooltip(), "#1").toBe(null);
    item.text = "abc";
    expect(item.title, "#2").toBe("abc");
    expect(item.getTooltip(), "#2").toBe(null);
    item.tooltip = "edf";
    expect(item.getTooltip(), "#3").toBe("edf");
  });

  test("Check QuestionSelectBase Columns Arragement", () => {
  // https://github.com/surveyjs/survey-library/issues/9487
    let json = {
      elements: [
        {
          "type": "radiogroup",
          "name": "q1",
          "choices": [
            "Item1",
            "Item2",
            "Item3",
            "Item4",
            "Item5",
            "Item6",
            "Item7",
            "Item8",
            "Item9",
            "Item10"
          ],
          "colCount": 3
        }
      ],
    };
    let survey = new SurveyModel(json);
    let question = <QuestionSelectBase>survey.getAllQuestions()[0];
    settings.itemFlowDirection = "column";
    let columns = getValuesInColumns(question);
    expect(columns, "check itemFlowDirection column").toEqual([["Item1", "Item2", "Item3", "Item4"], ["Item5", "Item6", "Item7", "Item8"], ["Item9", "Item10"]]);

    json = {
      elements: [{
        "type": "radiogroup",
        "name": "q2",
        "choices": [
          "Item1",
          "Item2",
          "Item3",
          "Item4"
        ],
        "colCount": 3
      }]
    };
    survey = new SurveyModel(json);
    question = <QuestionSelectBase>survey.getAllQuestions()[0];
    settings.itemFlowDirection = "column";
    columns = getValuesInColumns(question);
    expect(columns, "check itemFlowDirection column (2)").toEqual([["Item1", "Item2"], ["Item3"], ["Item4"]]);
  });
  test("Dropdown question show selected item incorrectly if choices set after the question value is set, Bug#9791", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "dropdown",
          "name": "q1",
          "showOtherItem": true,
        }
      ]
    });
    survey.data = { q1: "val2" };
    survey.getQuestionByName("q1").choices = [
      { value: "val1", text: "Item 1" },
      { value: "val2", text: "Item 2" },
      { value: "val3", text: "Item 3" },
    ];
    const q1 = <QuestionDropdownModel>survey.getQuestionByName("q1");
    expect(q1.value, "q1.value is correct").toBe("val2");
    expect(q1.isOtherSelected, "q1.isOtherSelected is false").toBe(false);
    expect(q1.selectedItem?.value, "q1.selectedItem is correct").toBe("val2");
  });
  test("Checkbox question show selected item incorrectly if choices set after the question value is set, Bug#9791", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "showOtherItem": true,
        }
      ]
    });
    survey.data = { q1: ["val2", "val4"] };
    survey.getQuestionByName("q1").choices = [
      { value: "val1", text: "Item 1" },
      { value: "val2", text: "Item 2" },
      { value: "val3", text: "Item 3" },
      { value: "val4", text: "Item 4" },
    ];
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    expect([...(q1.value)], "q1.value is correct").toEqual(["val2", "val4"]);
    expect(q1.isOtherSelected, "q1.isOtherSelected is false").toBe(false);
    expect(q1.selectedChoices.length, "q1.selectedChoices.length is correct").toBe(2);
  });
  test("Dropdown question and choiceitem type", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "dropdown",
          "name": "q1",
          "choices": [1, 2, 3],
          "showOtherItem": true,
        }
      ]
    });
    const q1 = <QuestionDropdownModel>survey.getQuestionByName("q1");
    expect(q1.choices[0].getType(), "choiceitem type for choices[0]").toBe("choiceitem");
    expect(q1.choices[2].getType(), "choiceitem type for choices[2]").toBe("choiceitem");
    expect(q1.otherItem.getType(), "choiceitem type for otherItem").toBe("choiceitem");
  });
  test("Radiogroup question and choices has comment", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "radiogroup",
          "name": "q1",
          "choices": [1, { value: 2, showCommentArea: true }, 3],
          "showOtherItem": true,
        }
      ]
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    expect(q1.comment, "comment is empty by default").toBe("");
    expect(q1.choices[0].showCommentArea, "choices[0].showCommentArea").toBe(false);
    expect(q1.choices[1].showCommentArea, "choices[1].showCommentArea").toBe(true);
    expect(q1.otherItem.showCommentArea, "choices[1].showCommentArea").toBe(true);
    expect(q1.isCommentShowing(q1.choices[0]), "isCommentShowing for choices[0], #1").toBe(false);
    expect(q1.isCommentShowing(q1.choices[1]), "isCommentShowing for choices[1], #1").toBe(false);
    expect(q1.isCommentShowing(q1.otherItem), "isCommentShowing for otherItem, #1").toBe(false);
    expect(q1.choices[0].isCommentShowing, "isCommentShowing for choices[0], #1").toBe(false);
    expect(q1.choices[1].isCommentShowing, "isCommentShowing for choices[1], #1").toBe(false);
    q1.clickItemHandler(q1.otherItem);
    expect(q1.isCommentShowing(q1.choices[1]), "isCommentShowing for choices[1], #2").toBe(false);
    expect(q1.isCommentShowing(q1.otherItem), "isCommentShowing for otherItem, #2").toBe(true);
    expect(q1.otherItem.isCommentShowing, "isCommentShowing for otherItem, #2").toBe(true);
    q1.clickItemHandler(q1.choices[1]);
    expect(q1.isCommentShowing(q1.choices[1]), "isCommentShowing for choices[1], #3").toBe(true);
    expect(q1.choices[1].isCommentShowing, "isCommentShowing for choices[1], #3").toBe(true);
    expect(q1.isCommentShowing(q1.otherItem), "isCommentShowing for otherItem, #3").toBe(false);
    expect(q1.otherItem.isCommentShowing, "isCommentShowing for otherItem, #3").toBe(false);
    q1.setCommentValue(q1.choices[0], "test comment, #1");
    expect(q1.comment, "comment is empty if we set comment for choices[0], #1").toBeFalsy();
    expect(q1.renderedValue, "renderedValue, #1").toBe(2);
    expect(q1.isCommentShowing(q1.choices[1]), "comment is showing, #1").toBe(true);
    q1.setCommentValue(q1.choices[1], "test comment");
    expect(q1.comment, "comment is not used for choices[1], #2").toBeFalsy();
    expect(q1.getCommentValue(q1.choices[0]), "getCommentValue for choices[0], #2").toBe("");
    expect(q1.getCommentValue(q1.choices[1]), "getCommentValue for choices[1], #2").toBe("test comment");
    expect(q1.getCommentValue(q1.otherItem), "getCommentValue for otherItem, #2").toBe("");
    q1.setCommentValue(q1.otherItem, "test comment 2");
    expect(q1.getCommentValue(q1.choices[1]), "getCommentValue for choices[1], #3").toBe("test comment");
    expect(q1.getCommentValue(q1.otherItem), "getCommentValue for otherItem, #3").toBe("");
    q1.clickItemHandler(q1.otherItem);
    expect(q1.getCommentValue(q1.choices[1]), "getCommentValue for choices[1], #4").toBe("");
    expect(q1.getCommentValue(q1.otherItem), "getCommentValue for otherItem, #4").toBe("");
    q1.setCommentValue(q1.otherItem, "test comment 3");
    expect(q1.getCommentValue(q1.choices[1]), "getCommentValue for choices[1], #5").toBe("");
    expect(q1.getCommentValue(q1.otherItem), "getCommentValue for otherItem, #5").toBe("test comment 3");
  });
  test("Radiogroup/dropdown questions and choices has comment: do not remove comment on complete", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "radiogroup",
          "name": "q1",
          "choices": [1, { value: 2, showCommentArea: true }, 3]
        },
        {
          "type": "dropdown",
          "name": "q2",
          "choices": [1, { value: 2, showCommentArea: true }, 3]
        }
      ]
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    const q2 = <QuestionRadiogroupModel>survey.getQuestionByName("q2");
    q1.clickItemHandler(q1.choices[1]);
    q1.setCommentValue(q1.choices[1], "test comment1");
    q2.renderedValue = 2;
    q2.setCommentValue(q1.choices[1], "test comment2");
    survey.doComplete();
    expect(survey.data, "survey.data after complete").toEqual({ q1: { value: 2, comment: "test comment1" }, q2: { value: 2, comment: "test comment2" } });
  });
  test("Radiogroup question, choices has comment and defaultValue", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "radiogroup",
          "name": "q1",
          "choices": [1, { value: 2, showCommentArea: true }, 3],
          "showOtherItem": true,
          defaultValue: "other",
        }
      ]
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    expect(q1.value, "q1.value is 'other'").toBe("other");
    expect(q1.isOtherSelected, "q1.isOtherSelected is true").toBe(true);
    expect(q1.isCommentShowing(q1.otherItem), "isCommentShowing for otherItem, #1").toBe(true);
    expect(q1.otherItem.isCommentShowing, "isCommentShowing for otherItem, #1").toBe(true);
    expect(q1.renderedValue, "q1.renderedValue is 'other'").toBe("other");
  });
  function testCheckboxQuestionWithSeveralCommentChoices(q1: QuestionCheckboxModel): void {
    expect(q1.choices[0].showCommentArea, "choices[0].showCommentArea").toBe(false);
    expect(q1.choices[1].showCommentArea, "choices[1].showCommentArea").toBe(true);
    expect(q1.choices[2].showCommentArea, "choices[2].showCommentArea").toBe(true);
    expect(q1.otherItem.showCommentArea, "choices[1].showCommentArea").toBe(true);
    expect(q1.isCommentShowing(q1.choices[0]), "isCommentShowing for choices[0], #1").toBe(false);
    expect(q1.isCommentShowing(q1.choices[1]), "isCommentShowing for choices[1], #1").toBe(false);
    expect(q1.isCommentShowing(q1.otherItem), "isCommentShowing for otherItem, #1").toBe(false);
    q1.clickItemHandler(q1.otherItem, true);
    expect(q1.isCommentShowing(q1.choices[1]), "isCommentShowing for choices[1], #2").toBe(false);
    expect(q1.isCommentShowing(q1.otherItem), "isCommentShowing for otherItem, #2").toBe(true);
    q1.clickItemHandler(q1.choices[1], true);
    expect(q1.isCommentShowing(q1.choices[1]), "isCommentShowing for choices[1], #3").toBe(true);
    expect(q1.isCommentShowing(q1.otherItem), "isCommentShowing for otherItem, #3").toBe(true);
    q1.setCommentValue(q1.choices[1], "test comment, #1");
    q1.setCommentValue(q1.choices[2], "test comment, #2");
    q1.setCommentValue(q1.otherItem, "test comment, #other");
    expect(q1.getCommentValue(q1.choices[0]), "getCommentValue for choices[0], #4").toBe("");
    expect(q1.getCommentValue(q1.choices[1]), "getCommentValue for choices[1], #4").toBe("test comment, #1");
    expect(q1.getCommentValue(q1.choices[2]), "getCommentValue for choices[2], #4").toBe("");
    expect(q1.getCommentValue(q1.otherItem), "getCommentValue for otherItem, #4").toBe("test comment, #other");
    q1.clickItemHandler(q1.choices[2], true);
    q1.setCommentValue(q1.choices[2], "test comment, #2");
    expect(q1.getCommentValue(q1.choices[0]), "getCommentValue for choices[0], #5").toBe("");
    expect(q1.getCommentValue(q1.choices[1]), "getCommentValue for choices[1], #5").toBe("test comment, #1");
    expect(q1.getCommentValue(q1.choices[2]), "getCommentValue for choices[2], #5").toBe("test comment, #2");
    expect(q1.getCommentValue(q1.otherItem), "getCommentValue for otherItem, #5").toBe("test comment, #other");
    q1.clickItemHandler(q1.otherItem, false);
    q1.clickItemHandler(q1.choices[0], false);
    q1.clickItemHandler(q1.choices[1], false);
    expect(q1.getCommentValue(q1.choices[0]), "getCommentValue for choices[0], #6").toBe("");
    expect(q1.getCommentValue(q1.choices[1]), "getCommentValue for choices[1], #6").toBe("");
    expect(q1.getCommentValue(q1.choices[2]), "getCommentValue for choices[2], #6").toBe("test comment, #2");
    expect(q1.getCommentValue(q1.otherItem), "getCommentValue for otherItem, #6").toBe("");
  }
  test("checbox question and choices has comment", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": [1, { value: 2, showCommentArea: true }, { value: 3, showCommentArea: true }],
          "showOtherItem": true,
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    testCheckboxQuestionWithSeveralCommentChoices(q1);
  });
  test("checbox question and choices has comment and storeOthersAsComment = false", () => {
    const survey = new SurveyModel({
      storeOthersAsComment: false,
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": [1, { value: 2, showCommentArea: true }, { value: 3, showCommentArea: true }],
          "showOtherItem": true,
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    testCheckboxQuestionWithSeveralCommentChoices(q1);
  });
  test("checbox question and choices has comment vs renderedValue", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": [1, { value: 2, showCommentArea: true }, 3]
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    q1.renderedValue = [1, 2];
    q1.setCommentValue(q1.choices[1], "test comment");
    expect(q1.getCommentValue(q1.choices[1]), "getCommentValue for choices[1], #1").toBe("test comment");
    expect(q1.comment, "comment is not set for choices[1], #1").toBeFalsy();
  });
  test("checbox question and choices has comment: clear comment on unselecting choice", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": [1, { value: 2, showCommentArea: true }, 3],
          "showOtherItem": true,
          "showNoneItem": true
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    q1.renderedValue = [1, 2];
    const textArea1 = q1.getCommentTextAreaModel(q1.choices[1]);
    q1.setCommentValue(q1.choices[1], "test comment");
    expect(q1.getCommentValue(q1.choices[1]), "getCommentValue for choices[1], #1").toBe("test comment");
    const propName = "other_" + q1.choices[1].uniqueId;
    expect(q1.getPropertyValue(propName), "comment property value, #1").toBe("test comment");
    q1.renderedValue = [1];
    expect(q1.getCommentValue(q1.choices[1]), "getCommentValue for choices[1], #2").toBe("");
    expect(q1.getPropertyValue(propName), "comment property value, #2").toBeUndefined();
    expect(textArea1.getTextValue(), "No value in text area").toBe("");
    q1.renderedValue = [1, 2];
    q1.setCommentValue(q1.choices[1], "test comment");
    expect(q1.getCommentValue(q1.choices[1]), "getCommentValue for choices[1], #3").toBe("test comment");
    q1.clickItemHandler(q1.noneItem, true);
    expect(q1.getCommentValue(q1.choices[1]), "getCommentValue for choices[1], #4").toBe("");
  });
  test("checbox question and choices has comment with other value", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": [1, { value: "other", showCommentArea: true }, 3]
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    q1.renderedValue = [1, "other"];
    q1.setCommentValue(q1.choices[1], "test comment");
    expect(q1.getCommentValue(q1.choices[1]), "getCommentValue for choices[1], #1").toBe("test comment");
    expect(q1.comment, "comment is set for choices[1], #1").toBe("test comment");
    q1.comment = "test comment 2";
    expect(q1.getCommentValue(q1.choices[1]), "getCommentValue for choices[1], #2").toBe("test comment 2");
  });
  test("checkbox vs multiple comment choices - question.value", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": [1, { value: 2, showCommentArea: true }, { value: 3, showCommentArea: true }],
          "showOtherItem": true
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    expect(q1.getValuePropertyName(), "getValuePropertyName").toBe("value");
    q1.renderedValue = [1, 2, "other"];
    expect([...(q1.value)], "q1.value, #1").toEqual([{ value: 1 }, { value: 2 }, { value: "other" }]);
    q1.setCommentValue(q1.choices[1], "choices comment1");
    q1.setCommentValue(q1.otherItem, "other comment1");
    expect([...(q1.value)], "q1.value, #2").toEqual([{ value: 1 }, { value: 2, comment: "choices comment1" }, { value: "other comment1" }]);
    q1.value = [{ value: 1 }, { value: 3, comment: "choice comment3" }, { value: "other comment2" }];
    expect([...(q1.renderedValue)], "q1.renderedValue, #3").toEqual([1, 3, "other"]);
    expect([...(q1.value)], "q1.value, #3").toEqual([{ value: 1 }, { value: 3, comment: "choice comment3" }, { value: "other comment2" }]);
    expect(q1.getCommentValue(q1.choices[0]), "getCommentValue for choices[0], #3").toBe("");
    expect(q1.getCommentValue(q1.choices[1]), "getCommentValue for choices[1], #3").toBe("");
    expect(q1.getCommentValue(q1.choices[2]), "getCommentValue for choices[2], #3").toBe("choice comment3");
    expect(q1.getCommentValue(q1.otherItem), "getCommentValue for otherItem, #3").toBe("other comment2");
  });
  test("checkbox vs multiple comment choices - question.value - set incorrect value", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": [1, { value: 2, showCommentArea: true }, { value: 3, showCommentArea: true }],
          "showOtherItem": true
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    expect(q1.getValuePropertyName(), "getValuePropertyName").toBe("value");
    q1.value = [1, 2, "other"];
    expect([...(q1.value)], "q1.value, #1").toEqual([{ value: 1 }, { value: 2 }, { value: "other" }]);
    expect([...(q1.renderedValue)], "q1.renderedValue, #1").toEqual([1, 2, "other"]);
  });
  test("Radiogroup question and choices has comment, storeOthersAsComment: false", () => {
    const survey = new SurveyModel({
      storeOthersAsComment: false,
      "elements": [
        {
          "type": "radiogroup",
          "name": "q1",
          "choices": [1, 2, 3]
        },
        {
          "type": "radiogroup",
          "name": "q2",
          "choices": [1, 2, 3],
          "showCommentArea": true,
          "showOtherItem": true,
        },
        {
          "type": "radiogroup",
          "name": "q3",
          "choices": [1, { value: 2, showCommentArea: true }, 3],
          "showOtherItem": true,
        },
        {
          "type": "radiogroup",
          "name": "q4",
          "choices": [1, { value: 2, showCommentArea: true }, 3],
          "showCommentArea": true,
          "showOtherItem": true,
        }
      ]
    });
    const checkFunc = (name: string, res: boolean, no: number) => {
      const q = <QuestionRadiogroupModel>survey.getQuestionByName(name);
      expect(q.getStoreOthersAsComment(), "getStoreOthersAsComment() #" + no.toString()).toBe(res);
    };
    checkFunc("q1", false, 1);
    checkFunc("q2", false, 2);
    checkFunc("q3", true, 3);
    checkFunc("q4", false, 4);
  });
  test("storeOthersAsComment: false, add dynamic question vs survey.data, Bug#10327", () => {
    const survey = new SurveyModel({
      storeOthersAsComment: false,
      "elements": [
        {
          "type": "dropdown",
          "name": "q1",
          "choices": [1, 2, 3]
        }
      ]
    });
    survey.data = {
      q1: 2,
      q2: 2,
      q3: 3
    };
    const page = survey.pages[0];
    const q1 = survey.getQuestionByName("q1");
    survey.onValueChanged.add((sender, options) => {
      if (options.name === "q1" && options.value === 1) {
        const q2 = page.addNewQuestion("radiogroup", "q2");
        q2.fromJSON({ choices: [1, 2, 3] });
        const q3 = page.addNewQuestion("radiogroup", "q3");
        q3.fromJSON({ choices: [1, 2, 3] });
      }
    });
    q1.value = 1;
    const q2 = <QuestionRadiogroupModel>survey.getQuestionByName("q2");
    const q3 = survey.getQuestionByName("q3");
    expect(q1.value, "q1 is correct").toBe(1);
    expect(q2.value, "q2 is correct").toBe(2);
    expect(q3.value, "q3 is correct").toBe(3);
    expect(q2.selectedItem.value, "q2 selectedItem.value is correct").toBe(2);
    expect(q2.renderedValue, "q2 renderedValue is correct").toBe(2);
    expect(q2.isItemSelected(q2.choices[1]), "q2 isItemSelected(1) is correct").toBe(true);
    expect(q2.isOtherSelected, "q2 isOtherSelected is correct").toBe(false);
  });
  test("Create multiple choice item for checkbox", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "q1",
          showOtherItem: true,
          choices: [1, 2, 3]
        }
      ]
    });
    const q = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    expect(q.choices[0].getType(), "choice 0 is checkboxitem").toBe("checkboxitem");
    expect(q.choices[2].getType(), "choice 2 is checkboxitem").toBe("checkboxitem");
    expect(q.selectAllItem.getType(), "selectAllItem is checkboxitem").toBe("checkboxitem");
    expect(q.noneItem.getType(), "noneItem is checkboxitem").toBe("checkboxitem");
    expect(q.otherItem.getType(), "otherItem is checkboxitem").toBe("checkboxitem");
    expect(q.refuseItem.getType(), "refuseItem is checkboxitem").toBe("checkboxitem");
    expect(q.dontKnowItem.getType(), "dontKnowItem is checkboxitem").toBe("checkboxitem");
    expect(q.selectAllItem.isExclusive, "selectAllItem => isExclusive").toBe(false);
    expect(q.noneItem.isExclusive, "noneItem => isExclusive").toBe(true);
    expect(q.otherItem.isExclusive, "otherItem  => isExclusive").toBe(false);
    expect(q.refuseItem.isExclusive, "refuseItem => isExclusive").toBe(true);
    expect(q.dontKnowItem.isExclusive, "dontKnowItem => isExclusive").toBe(true);
  });
  test("checkbox vs selectAll and isExclusive", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "q1",
          choices: ["apple", "banana", { value: "none2", isExclusive: true }, "orange"],
          showNoneItem: true,
          showSelectAllItem: true
        }
      ]
    });
    const q = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    q.toggleSelectAll();
    expect([...(q.value)], "#1").toEqual(["apple", "banana", "orange"]);
    expect(q.isAllSelected, "#3, all is selected").toBe(true);
    q.clickItemHandler(q.choices[2], true);
    expect([...(q.value)], "#4").toEqual(["none2"]);
    expect(q.isAllSelected, "#5, all is not selected").toBe(false);
    q.clickItemHandler(q.selectAllItem, true);
    expect([...(q.value)], "#6").toEqual(["apple", "banana", "orange"]);
    q.clickItemHandler(q.noneItem, true);
    expect([...(q.value)], "#7").toEqual(["none"]);
    q.clickItemHandler(q.choices[2], true);
    expect([...(q.value)], "#8").toEqual(["none2"]);
    q.clickItemHandler(q.choices[0], true);
    expect([...(q.value)], "#10").toEqual(["apple"]);

    q.renderedValue = ["apple", "none2"];
    expect([...(q.value)], "#11").toEqual(["none2"]);
    q.renderedValue = ["none2", "none"];
    expect([...(q.value)], "#12").toEqual(["none"]);
  });
  test("checkbox vs selectAll and enableIf, Bug#10895", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "q1",
          choices: ["item1", { value: "item2", enableIf: "{q2} = 1" }, { value: "item3", enableIf: "{q2} = 2" }, "item4"],
          showSelectAllItem: true
        },
        { type: "radiogroup", name: "q2", choices: [1, 2] }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const q2 = <QuestionRadiogroupModel>survey.getQuestionByName("q2");
    q1.toggleSelectAll();
    expect([...(q1.value)], "#1").toEqual(["item1", "item4"]);
    expect(q1.isAllSelected, "#1, all is selected").toBe(true);
    q2.value = 1;
    expect(q1.isAllSelected, "#2, all is not selected").toBe(false);
    q1.toggleSelectAll();
    expect([...(q1.value)], "#3").toEqual(["item1", "item2", "item4"]);
    q2.value = 2;
    expect(q1.isAllSelected, "#4, all is not selected").toBe(false);
    q1.toggleSelectAll();
    expect([...(q1.value)], "#5").toEqual(["item1", "item2", "item3", "item4"]);
    q1.toggleSelectAll();
    expect([...(q1.value)], "#6").toEqual(["item2"]);
  });
  test("Focus element on selecting showCommentArea element", () => {
    const oldFunc = SurveyElement.FocusElement;
    const els = new Array<string>();
    SurveyElement.FocusElement = function (elId: string): boolean {
      els.push(elId);
      return true;
    };

    let survey = new SurveyModel({
      elements: [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": [{ value: 1, showCommentArea: true }, 2, { value: 3, showCommentArea: true }],
          "showOtherItem": true
        },
        {
          "type": "radiogroup",
          "name": "q2",
          "choices": [{ value: 1, showCommentArea: true }, 2, { value: 3, showCommentArea: true }],
          "showOtherItem": true
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    let otherId = q1.getItemCommentId(q1.otherItem);
    let choice1Id = q1.getItemCommentId(q1.choices[0]);
    let choice3Id = q1.getItemCommentId(q1.choices[2]);
    q1.selectItem(q1.otherItem, true);
    expect(els, "q1.focus #1").toEqual([otherId]);
    q1.selectItem(q1.otherItem, false);
    expect(els, "q1.focus #2").toEqual([otherId]);
    q1.selectItem(q1.choices[0], true);
    expect(els, "q1.focus #3").toEqual([otherId, choice1Id]);
    q1.selectItem(q1.choices[0], false);
    q1.selectItem(q1.choices[1], true);
    expect(els, "q1.focus #4").toEqual([otherId, choice1Id]);
    q1.selectItem(q1.choices[2], true);
    expect(els, "q1.focus #5").toEqual([otherId, choice1Id, choice3Id]);

    const q2 = <QuestionRadiogroupModel>survey.getQuestionByName("q2");
    otherId = q2.getItemCommentId(q2.otherItem);
    choice1Id = q2.getItemCommentId(q2.choices[0]);
    choice3Id = q2.getItemCommentId(q2.choices[2]);
    els.length = 0;
    q2.selectItem(q2.otherItem);
    expect(els, "q2.focus #1").toEqual([otherId]);
    q2.selectItem(q2.choices[0]);
    expect(els, "q2.focus #2").toEqual([otherId, choice1Id]);
    q2.selectItem(q2.choices[1]);
    expect(els, "q2.focus #3").toEqual([otherId, choice1Id]);
    q2.selectItem(q2.choices[2]);
    expect(els, "q2.focus #4").toEqual([otherId, choice1Id, choice3Id]);

    els.length = 0;
    q1.autoOtherMode = true;
    q2.autoOtherMode = true;
    q1.selectItem(q1.otherItem, true);
    q2.selectItem(q2.otherItem);
    expect(els, "autoOtherMode, focus is not called").toEqual([]);
    SurveyElement.FocusElement = oldFunc;
  });
  test("Radiogroup/dropdown showCommentArea validation", () => {
    const survey = new SurveyModel({
      elements: [
        {
          "type": "radiogroup",
          "name": "q1",
          "choices": [{ value: 1, showCommentArea: true, isCommentRequired: true }, 2, { value: 3, showCommentArea: true }],
          "showOtherItem": true
        },
        {
          "type": "dropdown",
          "name": "q2",
          "choices": [{ value: 1, showCommentArea: true, isCommentRequired: true }, 2, { value: 3, showCommentArea: true }],
          "showOtherItem": true
        },
      ]
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    const q2 = <QuestionDropdownModel>survey.getQuestionByName("q2");
    expect(q1.validate(), "q1 validation, #1").toBe(true);
    expect(q2.validate(), "q1 validation, #1").toBe(true);
    q1.value = 1;
    q2.value = 1;
    expect(q1.validate(), "q1 validation, #2").toBe(false);
    expect(q2.validate(), "q2 validation, #2").toBe(false);
    q1.setCommentValue(q1.choices[0], "test comment");
    q2.setCommentValue(q1.choices[0], "test comment");
    expect(q1.validate(), "q1 validation, #3").toBe(true);
    expect(q2.validate(), "q2 validation, #3").toBe(true);
    q1.value = 2;
    q2.value = 2;
    expect(q1.validate(), "q1 validation, #4").toBe(true);
    expect(q2.validate(), "q2 validation, #4").toBe(true);
    q1.value = 3;
    q2.value = 3;
    expect(q1.validate(), "q1 validation, #5").toBe(true);
    expect(q2.validate(), "q2 validation, #5").toBe(true);
    q1.setCommentValue(q1.choices[2], "test comment");
    q2.setCommentValue(q1.choices[2], "test comment");
    expect(q1.validate(), "q1 validation, #6").toBe(true);
    expect(q2.validate(), "q2 validation, #6").toBe(true);
    expect(q1.otherValue, "q1 otherValue, #6").toBeFalsy();
    expect(q2.otherValue, "q2 otherValue, #6").toBeFalsy();
    q1.renderedValue = "other";
    q2.renderedValue = "other";
    expect(q1.otherValue, "q1 otherValue, #7").toBeFalsy();
    expect(q2.otherValue, "q2 otherValue, #7").toBeFalsy();
    expect(q1.validate(), "q1 validation, #7").toBe(false);
    expect(q2.validate(), "q2 validation, #7").toBe(false);
    q1.otherValue = "test comment";
    q2.otherValue = "test comment";
    expect(q1.validate(), "q1 validation, #8").toBe(true);
    expect(q2.validate(), "q2 validation, #8").toBe(true);
  });
  test("Checkbox showCommentArea validation", () => {
    const survey = new SurveyModel({
      elements: [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": [{ value: 1, showCommentArea: true, isCommentRequired: true }, 2, { value: 3, showCommentArea: true }],
          "showOtherItem": true
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    expect(q1.validate(), "q1 validation, #1").toBe(true);
    q1.clickItemHandler(q1.choices[0], true);
    expect(q1.validate(), "q1 validation, #2").toBe(false);
    q1.setCommentValue(q1.choices[0], "test comment");
    expect(q1.validate(), "q1 validation, #3").toBe(true);
    q1.clickItemHandler(q1.choices[1], true);
    expect(q1.validate(), "q1 validation, #4").toBe(true);
    q1.clickItemHandler(q1.choices[2], true);
    expect(q1.validate(), "q1 validation, #5").toBe(true);
    q1.setCommentValue(q1.choices[2], "test comment");
    expect(q1.validate(), "q1 validation, #6").toBe(true);
    q1.clickItemHandler(q1.otherItem, true);
    expect(q1.otherItem.showCommentArea, "q1 otherItem showCommentArea").toBe(true);
    expect(q1.otherItem.isCommentShowing, "q1 otherItem isCommentShowing, #7").toBe(true);
    expect(q1.validate(), "q1 validation, #7").toBe(false);
    q1.setCommentValue(q1.otherItem, "test comment");
    expect(q1.validate(), "q1 validation, #8").toBe(true);
  });
  test("Radiogroup/dropdown showCommentArea supportAutoAdvance", () => {
    const survey = new SurveyModel({
      elements: [
        {
          "type": "radiogroup",
          "name": "q1",
          "choices": [{ value: 1, showCommentArea: true, isCommentRequired: true }, 2, { value: 3, showCommentArea: true }],
          "showOtherItem": true
        },
        {
          "type": "dropdown",
          "name": "q2",
          "choices": [{ value: 1, showCommentArea: true, isCommentRequired: true }, 2, { value: 3, showCommentArea: true }],
          "showOtherItem": true
        },
      ]
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    const q2 = <QuestionDropdownModel>survey.getQuestionByName("q2");
    q1.onMouseDown();
    expect(q1.supportAutoAdvance(), "q1 supportAutoAdvance, #1").toBe(true);
    expect(q2.supportAutoAdvance(), "q2 supportAutoAdvance, #1").toBe(true);
    q1.value = 1;
    q2.value = 1;
    q1.onMouseDown();
    expect(q1.supportAutoAdvance(), "q1 supportAutoAdvance, #2").toBe(false);
    expect(q2.supportAutoAdvance(), "q2 supportAutoAdvance, #2").toBe(false);
    q1.value = 2;
    q2.value = 2;
    q1.onMouseDown();
    expect(q1.supportAutoAdvance(), "q1 supportAutoAdvance, #3").toBe(true);
    expect(q2.supportAutoAdvance(), "q2 supportAutoAdvance, #3").toBe(true);
    q1.value = "other";
    q2.value = "other";
    q1.onMouseDown();
    expect(q1.supportAutoAdvance(), "q1 supportAutoAdvance, #4").toBe(false);
    expect(q2.supportAutoAdvance(), "q2 supportAutoAdvance, #4").toBe(false);
  });
  test("checkbox/radiogroup showCommentArea & isCommentRequired", () => {
    const survey = new SurveyModel({
      elements: [
        {
          "type": "radiogroup",
          "name": "q1",
          "choices": [{ value: 1, showCommentArea: true, isCommentRequired: true }, 2, { value: 3, showCommentArea: true }]
        },
        {
          "type": "checkbox",
          "name": "q2",
          "choices": [{ value: 1, showCommentArea: true, isCommentRequired: true }, 2, { value: 3, showCommentArea: true }]
        },
      ]
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    const q2 = <QuestionCheckboxModel>survey.getQuestionByName("q2");
    q1.renderedValue = 1;
    expect(q1.renderedValue, "q1 renderedValue, #1").toBe(1);
    q2.renderedValue = [1, 2];
    expect(q1.validate(), "q1 validate, #1").toBe(false);
    expect(q2.validate(), "q2 validate, #1").toBe(false);
    q1.renderedValue = 3;
    q2.renderedValue = [2, 3];
    expect(q1.validate(), "q1 validate, #2").toBe(true);
    expect(q2.validate(), "q2 validate, #2").toBe(true);
    q2.setCommentValue(q2.choices[2], "");
    expect([...(q2.value)], "q2.value #1").toEqual([{ value: 2 }, { value: 3 }]);
    q1.setCommentValue(q2.choices[2], "test comment1");
    q2.setCommentValue(q2.choices[2], "test comment2");
    expect(q2.validate(), "q2 validate, #3").toBe(true);
    expect(q1.value, "q1.value #2").toEqual({ value: 3, comment: "test comment1" });
    expect([...(q2.value)], "q2.value #2").toEqual([{ value: 2 }, { value: 3, comment: "test comment2" }]);
  });
  test("Empty required choice comment highlights the comment, not the choices, Bug#11902", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox", name: "q1",
          choices: ["item1", { value: "item2", showCommentArea: true, isCommentRequired: true }, "item3"]
        },
        { type: "radiogroup", name: "q2", showOtherItem: true, choices: ["item1", "item2"] }
      ]
    });
    survey.css = defaultCss;
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const q2 = <QuestionRadiogroupModel>survey.getQuestionByName("q2");
    const item2 = q1.choices[1];
    const itemError = defaultCss.checkbox.itemOnError;
    const commentError = defaultCss.question.commentOnError;
    q1.renderedValue = ["item2"];
    q2.renderedValue = "other";
    expect(survey.validate(true, false), "survey is invalid").toBe(false);
    expect(q1.errors.length, "q1 has one error").toBe(1);
    expect(q1.errors[0].getErrorType(), "q1 error type").toBe("otherempty");
    expect(q2.errors.length, "q2 has one error").toBe(1);
    expect(q2.errors[0].getErrorType(), "q2 error type").toBe("otherempty");

    q1.visibleChoices.forEach((item, index) => {
      expect(q1.getItemClass(item).indexOf(itemError), "q1 choice #" + index + " is not on error").toBe(-1);
    });
    q2.visibleChoices.forEach((item, index) => {
      expect(q2.getItemClass(item).indexOf(itemError), "q2 choice #" + index + " is not on error").toBe(-1);
    });
    expect(q1.getCommentTextAreaModel(item2).getCssClasses().root.indexOf(commentError) > -1, "q1 item2 comment is on error").toBe(true);
    expect(q1.getCommentTextAreaModel(item2).ariaInvalid, "q1 item2 comment aria-invalid").toBe("true");
    expect(q1.getCommentTextAreaModel(item2).ariaDescribedBy, "q1 item2 comment aria-describedby").toBe(q1.renderedId + "_errors");
    expect(q2.getCommentTextAreaModel(q2.otherItem).getCssClasses().root.indexOf(commentError) > -1, "q2 other comment is on error").toBe(true);

    q1.setCommentValue(item2, "text");
    q2.otherValue = "text";
    expect(q1.errors.length, "q1 error is gone").toBe(0);
    expect(q2.errors.length, "q2 error is gone").toBe(0);
    expect(q1.getCommentTextAreaModel(item2).getCssClasses().root.indexOf(commentError), "q1 item2 comment is not on error").toBe(-1);
    expect(q1.getCommentTextAreaModel(item2).ariaInvalid, "q1 item2 comment aria-invalid, #2").toBeNull();
    expect(q1.getCommentTextAreaModel(item2).ariaDescribedBy, "q1 item2 comment aria-describedby, #2").toBeNull();
    expect(q2.getCommentTextAreaModel(q2.otherItem).getCssClasses().root.indexOf(commentError), "q2 other comment is not on error").toBe(-1);
  });
  test("Only the empty required comment is on error, other comments are not, Bug#11902", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox", name: "q1",
          choices: [
            { value: "item1", showCommentArea: true, isCommentRequired: true },
            { value: "item2", showCommentArea: true, isCommentRequired: true },
            { value: "item3", showCommentArea: true }
          ]
        }
      ]
    });
    survey.css = defaultCss;
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const commentError = defaultCss.question.commentOnError;
    const isCommentOnError = (index: number): boolean => q1.getCommentTextAreaModel(q1.choices[index]).getCssClasses().root.indexOf(commentError) > -1;
    q1.renderedValue = ["item1", "item2", "item3"];
    q1.setCommentValue(q1.choices[0], "text");
    expect(q1.validate(true), "q1 is invalid").toBe(false);
    expect(isCommentOnError(0), "item1 comment has a value").toBe(false);
    expect(isCommentOnError(1), "item2 comment is required and empty").toBe(true);
    expect(isCommentOnError(2), "item3 comment is not required").toBe(false);
  });
  test("Other errors keep highlighting the choices, Bug#11902", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox", name: "q1", isRequired: true, minSelectedChoices: 2,
          choices: ["item1", { value: "item2", showCommentArea: true, isCommentRequired: true }, "item3"]
        }
      ]
    });
    survey.css = defaultCss;
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const itemError = defaultCss.checkbox.itemOnError;
    const commentError = defaultCss.question.commentOnError;
    expect(q1.validate(true), "empty required question is invalid").toBe(false);
    expect(q1.getItemClass(q1.choices[0]).indexOf(itemError) > -1, "required error: choices are on error").toBe(true);

    q1.renderedValue = ["item2"];
    expect(q1.validate(true), "one choice with an empty comment is invalid").toBe(false);
    expect(q1.errors.map(er => er.getErrorType()).sort(), "two errors").toEqual(["custom", "otherempty"]);
    expect(q1.getItemClass(q1.choices[0]).indexOf(itemError) > -1, "minSelectedChoices error: choices are on error").toBe(true);
    expect(q1.getCommentTextAreaModel(q1.choices[1]).getCssClasses().root.indexOf(commentError) > -1, "the comment is on error as well").toBe(true);
  });
  test("Focus on error goes to the empty required comment, Bug#11902", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox", name: "q1",
          choices: ["item1", { value: "item2", showCommentArea: true, isCommentRequired: true }, { value: "item3", showCommentArea: true, isCommentRequired: true }]
        },
        { type: "radiogroup", name: "q2", showOtherItem: true, choices: ["item1", "item2"] },
        { type: "checkbox", name: "q3", isRequired: true, choices: ["item1", "item2"] }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const q2 = <QuestionRadiogroupModel>survey.getQuestionByName("q2");
    const q3 = <QuestionCheckboxModel>survey.getQuestionByName("q3");
    q1.renderedValue = ["item3", "item2"];
    q2.renderedValue = "other";
    expect(survey.validate(true, false), "survey is invalid").toBe(false);

    const oldFunc = SurveyElement.FocusElement;
    const els = new Array<string>();
    SurveyElement.FocusElement = function (elId: string): boolean {
      els.push(elId);
      return true;
    };
    q1.focusInputElement(true);
    q2.focusInputElement(true);
    q3.focusInputElement(true);
    q1.focusInputElement(false);
    SurveyElement.FocusElement = oldFunc;
    expect(els, "focused elements").toEqual([
      q1.getItemCommentId(q1.choices[1]),
      q2.getItemCommentId(q2.otherItem),
      q3.inputId + "_0",
      q1.inputId + "_0"
    ]);
  });
  test("radiogroup showCommentArea & renderedValue/value", () => {
    const survey = new SurveyModel({
      elements: [
        {
          "type": "radiogroup",
          "name": "q1",
          "choices": [{ value: 1, showCommentArea: true }, 2, { value: 3, showCommentArea: true }]
        }
      ]
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    q1.value = 1;
    expect(q1.renderedValue, "q1.renderedValue #1").toBe(1);
    q1.setCommentValue(q1.choices[0], "test comment1");
    expect(q1.renderedValue, "q1.renderedValue #2").toBe(1);
    expect(q1.value, "q1.value #2").toEqual({ value: 1, comment: "test comment1" });
    q1.renderedValue = 3;
    expect(q1.value, "q1.value #3").toBe(3);
    q1.value = { value: 1, comment: "test comment2" };
    expect(q1.renderedValue, "q1.renderedValue #3").toBe(1);
    expect(q1.getCommentValue(q1.choices[0]), "q1.getCommentValue #4").toBe("test comment2");
  });
  test("isCommentRequired serialization", () => {
    const q = new QuestionRadiogroupModel("q1");
    q.choices = [{ value: 1 }];
    const choice = q.choices[0];
    expect(choice.isCommentRequired, "isCommentRequired is false by default").toBe(false);
    expect(choice.toJSON().isCommentRequired, "isCommentRequired is undefined by default in JSON").toBeUndefined();
    choice.isCommentRequired = true;
    expect(choice.toJSON().isCommentRequired, "isCommentRequired is true after setting it").toBe(true);
  });
  test("commentPlaceholder serialization", () => {
    const survey = new SurveyModel({
      elements: [{ name: "q1", type: "radiogroup", choices: [1] }] });
    const q = survey.getQuestionByName("q1");
    expect(q.toJSON(), "serialization without commentPlaceholder").toEqual({ name: "q1", choices: [1] });
    q.choices[0].commentPlaceholder = "val1";
    expect(q.choices[0].locCommentPlaceholder.text, "locCommentPlaceholder.text is set").toBe("val1");
    expect(q.toJSON(), "serialization vs commentPlaceholder").toEqual({ name: "q1", choices: [{ value: 1, commentPlaceholder: "val1" }] });
    q.fromJSON({ name: "q1", type: "radiogroup", choices: [{ value: 1, commentPlaceholder: { default: "en-val", de: "de-val" } }] });
    expect(q.choices[0].locCommentPlaceholder.text, "locCommentPlaceholder.text for locale 'default'").toBe("en-val");
    survey.locale = "de";
    expect(q.choices[0].locCommentPlaceholder.text, "locCommentPlaceholder.text for locale 'de'").toBe("de-val");
    survey.locale = "fr";
    expect(q.choices[0].locCommentPlaceholder.text, "locCommentPlaceholder.text for locale 'fr #1'").toBe("en-val");
    q.choices[0].locCommentPlaceholder.text = "fr-val";
    expect(q.choices[0].locCommentPlaceholder.text, "locCommentPlaceholder.text for locale 'fr #2'").toBe("fr-val");
    expect(q.toJSON(), "serialization vs commentPlaceholder&locales").toEqual({ name: "q1", choices: [{ value: 1, commentPlaceholder: { "default": "en-val", "de": "de-val", fr: "fr-val" } }] });
    q.choices[0].locCommentPlaceholder.clear();
    expect(q.toJSON(), "serialization without commentPlaceholder #2").toEqual({ name: "q1", choices: [1] });
  });
  test("Do not remove spaces in other area, bug#10875", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "radiogroup",
          name: "q1",
          showOtherItem: true,
          choices: [
            "Item 1",
            "Item 2",
            "Item 3"
          ]
        }
      ]
    });

    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    q1.value = "other";
    const otherArea = q1.otherTextAreaModel;
    expect(!!otherArea, "otherText is created").toBeTruthy();
    otherArea.onTextAreaBlur({ target: { value: "   some text   " } });
    expect(q1.otherValue, "do not trim spaces").toBe("   some text   ");
    expect(survey.data, "data is correct").toEqual({ q1: "other", "q1-Comment": "   some text   " });
    expect(q1.validate(), "no error on validation").toBe(true);
    otherArea.onTextAreaBlur({ target: { value: "      " } });
    expect(q1.otherValue, "trim spaces to empty, #2").toBe("");
    expect(q1.validate(), "there is an error on validation").toBe(false);
    expect(survey.data, "There is no comment in data").toEqual({ q1: "other" });
  });
  test("checbox question and choices has comment - custom placeholder", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": [{ value: 1, showCommentArea: true, text: "Item 1" }, { value: 2, showCommentArea: true, commentPlaceholder: "Please add comment" }, 3],
          "showOtherItem": true,
          "showNoneItem": true,
          "commentPlaceholder": "Some comment for {item}"
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    q1.renderedValue = [1, 2];
    expect(q1.choices[1].commentPlaceholder, "commentPlaceholder for choices[1], #1").toBe("Please add comment");
    const textArea1 = q1.getCommentTextAreaModel(q1.choices[0]);
    const textArea2 = q1.getCommentTextAreaModel(q1.choices[1]);
    expect(textArea1.placeholder, "textArea1 placeholder").toBe("Some comment for Item 1");
    expect(textArea2.placeholder, "textArea2 placeholders").toBe("Please add comment");
  });
  test("checbox question and choices has comment - default value", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "defaultValue": [{ value: 1, comment: "abc" }, { value: 2, comment: "edf" }],
          "choices": [{ value: 1, showCommentArea: true }, { value: 2, showCommentArea: true }],
          "showOtherItem": true,
          "showNoneItem": true,
          otherPlaceholder: "Some comment"
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    expect([...(q1.renderedValue)], "q1.renderedValue").toEqual([1, 2]);
    expect(q1.getCommentValue(q1.choices[0]), "getCommentValue for choices[0], #1").toBe("abc");
    expect(q1.getCommentValue(q1.choices[1]), "getCommentValue for choices[1], #1").toBe("edf");
  });
  test("checbox question and choices has comment - set value", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": [{ value: 1, showCommentArea: true }, { value: 2, showCommentArea: true }],
          "showOtherItem": true,
          "showNoneItem": true,
          otherPlaceholder: "Some comment"
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    q1.value = [{ value: 1, comment: "abc" }, { value: 2, comment: "edf" }];
    expect([...(q1.renderedValue)], "q1.renderedValue").toEqual([1, 2]);
    expect(q1.getCommentValue(q1.choices[0]), "getCommentValue for choices[0], #1").toBe("abc");
    expect(q1.getCommentValue(q1.choices[1]), "getCommentValue for choices[1], #1").toBe("edf");
  });
  test("radiogroup question and choices has comment - default value", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "radiogroup",
          "name": "q1",
          "defaultValue": [{ value: 1, comment: "abc" }, { value: 2, comment: "edf" }],
          "choices": { value: 1, showCommentArea: true },
          "showOtherItem": true,
          "showNoneItem": true,
          otherPlaceholder: "Some comment"
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    expect(q1.renderedValue, "q1.renderedValue").toEqual(1);
    expect(q1.getCommentValue(q1.choices[0]), "getCommentValue for choices[0], #1").toBe("abc");
  });
  test("checkbox vs dataItems and isExclusive, Bug10002", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "q1",
          choices: ["apple", "banana", { value: "none2", isExclusive: true }, "orange"],
          showNoneItem: true,
          showSelectAllItem: true
        }
      ]
    });
    const q = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    expect(q.dataChoices.length, "dataChoices length").toBe(4);
    expect(q.dataChoices[2].value, "none2 is here").toBe("none2");
  });
  test("radiogroup question showOtherItem - lost focus on empty", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "radiogroup",
          "name": "q1",
          "choices": [1, 2, 3],
          "showOtherItem": true
        }
      ]
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    q1.clickItemHandler(q1.otherItem);
    const textArea = q1.getCommentTextAreaModel(q1.otherItem);
    expect(textArea.getTextValue(), "text area is empty #1").toBe("");
    const event: any = { target: { value: "" } };
    textArea.onTextAreaBlur(event);
    expect(event.target.value, "event.target.value is empty").toBe("");
    expect(textArea.getTextValue(), "text area is empty #2").toBe("");
  });
  test("showOtherItem & textUpdateMode = 'onTyping' , Bug#10402", () => {
    const survey = new SurveyModel({
      "textUpdateMode": "onTyping",
      "elements": [
        {
          "type": "radiogroup",
          "name": "q1",
          "choices": ["item1", "item2"],
          "showOtherItem": true
        }
      ]
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    q1.clickItemHandler(q1.otherItem);
    q1.getCommentTextAreaModel(q1.otherItem).onTextAreaInput({ target: { value: "abc " } });
    expect(q1.otherValue, "q1.otherValue #1").toBe("abc ");
    expect(survey.getComment("q1"), "survey.data #1").toBe("abc ");
    q1.getCommentTextAreaModel(q1.otherItem).onTextAreaChange({ target: { value: "abc xy " } });
    expect(q1.otherValue, "q1.otherValue #2").toBe("abc xy ");
  });
  test("radiogroup & checkbox questions and choices has comment - display value, Bug#10193", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "radiogroup",
          "name": "q1",
          "defaultValue": { value: 1, comment: "abc" },
          "choices": { value: 1, showCommentArea: true, text: "Item 1" }
        },
        {
          "type": "checkbox",
          "name": "q2",
          "defaultValue": [{ value: 1, comment: "abc" }],
          "choices": { value: 1, showCommentArea: true, text: "Item 1" }
        }
      ]
    });
    const q1 = survey.getQuestionByName("q1");
    const q2 = survey.getQuestionByName("q2");
    expect(q1.displayValue, "q1.displayValue, #1").toBe("Item 1");
    expect(q2.displayValue, "q2.displayValue, #2").toBe("Item 1");
  });
  test("checkbox choices vs showComment & isExclusive - display value, Bug#10236", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": [{ value: "item1", showCommentArea: true, isExclusive: true }, "item2", "item3"]
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    q1.renderedValue = ["item2", "item3"];
    q1.clickItemHandler(q1.choices[0], true);
    expect([...(q1.renderedValue)], "q1.renderedValue, #1").toEqual(["item1"]);
    expect([...(q1.value)], "q1.value, #1").toEqual([{ value: "item1" }]);
    const textArea = q1.getCommentTextAreaModel(q1.choices[0]);
    textArea.onTextAreaBlur({ target: { value: "" } });
    expect([...(q1.renderedValue)], "q1.renderedValue, #2").toEqual(["item1"]);
    expect([...(q1.value)], "q1.value, #2").toEqual([{ value: "item1" }]);
    textArea.onTextAreaBlur({ target: { value: "abc" } });
    expect([...(q1.renderedValue)], "q1.renderedValue, #3").toEqual(["item1"]);
    expect([...(q1.value)], "q1.value, #3").toEqual([{ value: "item1", comment: "abc" }]);
  });
  test("checkbox choices vs showComment & selection, Bug#10243", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": [{ value: "item1", showCommentArea: true }, "item2"]
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    survey.data = { q1: [{ value: "item1", comment: "abc" }, "item2"] };
    expect([...(q1.value)], "q1.value, #1").toEqual([{ value: "item1", comment: "abc" }, "item2"]);
    expect([...(q1.renderedValue)], "q1.renderedValue, #1").toEqual(["item1", "item2"]);
    expect(q1.getCommentTextAreaModel(q1.choices[0]).getTextValue(), "comment text area value, #1").toBe("abc");
  });
  test("radiogroup choices vs showComment & showOther & question showComment , Bug#10272", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "radiogroup",
          "name": "q1",
          "choices": [{ value: "item1", showCommentArea: true }, "item2"],
          "showOtherItem": true,
          "showCommentArea": true
        }
      ]
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    q1.clickItemHandler(q1.otherItem);
    q1.getCommentTextAreaModel(q1.otherItem).onTextAreaBlur({ target: { value: "abc" } });
    q1.comment = "edf";
    expect(q1.value, "q1.value #1").toBe("abc");
    expect(q1.comment, "q1.comment #1").toBe("edf");
    q1.value = "abc2";
    expect(q1.value, "q1.value #2").toBe("abc2");
    expect(q1.comment, "q1.comment #2").toBe("edf");
    expect(survey.data, "survey.data #1").toEqual({ q1: "abc2", "q1-Comment": "edf" });
    q1.clickItemHandler(q1.choices[0]);
    q1.getCommentTextAreaModel(q1.choices[0]).onTextAreaBlur({ target: { value: "xyz" } });
    expect(q1.value, "q1.value #3").toEqual({ value: "item1", comment: "xyz" });
    expect(q1.comment, "q1.comment #3").toBe("edf");
    expect(survey.data, "survey.data #2").toEqual({ q1: { value: "item1", comment: "xyz" }, "q1-Comment": "edf" });
  });
  test("getComment function, Issue#10378", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": [{ value: "item1", showCommentArea: true }, { value: "item2", showCommentArea: true }, "item3"],
          "showOtherItem": true
        },
        {
          "type": "radiogroup",
          "name": "q2",
          "choices": ["item1", "item2", "item3"],
          "showOtherItem": true
        },
        {
          "type": "radiogroup",
          "name": "q3",
          "choices": ["item1", "item2", "item3"],
          "showComment": true
        },
        {
          "type": "radiogroup",
          "name": "q4",
          "choices": ["item1", "item2", "item3"]
        },
        { type: "expression", name: "exp1", expression: "getComment('q1', 'item1')" },
        { type: "expression", name: "exp2", expression: "getComment('q1', 'item2')" },
        { type: "expression", name: "exp3", expression: "getComment('q1', 'item3')" },
        { type: "expression", name: "exp4", expression: "getComment('q1', 'item4')" },
        { type: "expression", name: "exp5", expression: "getComment('q1')" },
        { type: "expression", name: "exp6", expression: "getComment('q2', 'item1')" },
        { type: "expression", name: "exp7", expression: "getComment('q2', 'item4')" },
        { type: "expression", name: "exp8", expression: "getComment('q2')" },
        { type: "expression", name: "exp9", expression: "getComment('q3')" },
        { type: "expression", name: "exp10", expression: "getComment('q4')" }
      ]
    });
    survey.data = {
      q1: [{ value: "item1", comment: "comment1_1" }, { value: "item2", comment: "comment1_2" }],
      q2: "item1",
      "q2-Comment": "comment2",
      q3: "item2",
      q4: "item3",
      "q4-Comment": "comment4"
    };
    const q3 = survey.getQuestionByName("q3");
    q3.otherValue = "comment3";
    expect(survey.getValue("exp1"), "q1, item1").toBe("comment1_1");
    expect(survey.getValue("exp2"), "q1, item2").toBe("comment1_2");
    expect(survey.getValue("exp3"), "q1, item3").toBeUndefined();
    expect(survey.getValue("exp4"), "q1, item4").toBeUndefined();
    expect(survey.getValue("exp5"), "q1, other").toBeUndefined();
    expect(survey.getValue("exp6"), "q2, item1").toBeUndefined();
    expect(survey.getValue("exp7"), "q2, item4").toBeUndefined();
    expect(survey.getValue("exp8"), "q2, other").toBe("comment2");
    expect(survey.getValue("exp9"), "q3, comment").toBe("comment3");
    expect(survey.getValue("exp10"), "q4, other").toBeUndefined();
  });
  test("choice item & elements , Issue#10384", () => {
    const survey = new SurveyModel({
      "title": "ttt",
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": ["item1", { value: "item2", elements: [{ type: "text", name: "q1_1" }] }, "item3"]
        }
      ]
    });
    const q1_1 = survey.getQuestionByName("q1_1");
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const item1 = q1.choices[0];
    expect(item1.hasElements, "There is no elements in item1").toBe(false);
    expect(item1["panelValue"], "item1, panelValue is null").toBeFalsy();
    const item2 = q1.choices[1];
    expect(item2.hasElements, "There are elements in item2").toBe(true);
    expect(item2["panelValue"], "item2, panelValue is not null").toBeTruthy();
    expect(item2.panel.getSurvey().title, "item2, panel.survey is not null").toBe("ttt");
    expect(item2.panel.elements.length, "item2, panel has one element").toBe(1);
    expect(item2.panel.elements[0].name, "item2, panel has element q1_1").toBe("q1_1");
    expect(item2.panel.elements[0].survey?.title, "item2, panel has element q1_1 with survey").toBe("ttt");
    expect(item2.panel.elements[0].parent.getType(), "item2, panel has element q1_1 of parent panel").toBe("panel");
    const item3 = q1.choices[2];
    item3.panel.addNewQuestion("text", "q1_3");
    expect(item3.panel.getSurvey(), "item3, panel.survey is not null").toBeTruthy();
    expect(q1.toJSON(), "toJSON is correct").toEqual({ name: "q1", choices: [
      "item1",
      { value: "item2", elements: [{ type: "text", name: "q1_1" }] },
      { value: "item3", elements: [{ type: "text", name: "q1_3" }] }
    ] });
    expect(item1["panelValue"], "item1, panelValue is null after serialization").toBeFalsy();
  });
  test("choice item & supportElements , Issue#10384", () => {
    const q1 = new QuestionCheckboxModel("q1");
    q1.choices = ["item1"];
    expect(q1.choices[0].supportElements, "checkbox: item supportElements").toBe(true);
    const q2 = new QuestionRadiogroupModel("q2");
    q2.choices = ["item1"];
    expect(q2.choices[0].supportElements, "radiogroup: item1 supportElements").toBe(true);
    const q3 = new QuestionDropdownModel("q3");
    q3.choices = ["item1"];
    expect(q3.choices[0].supportElements, "dropdown: item supportElements").toBe(false);
  });
  test("choice item & isPanelShowing, Issue#10384", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": ["item1", { value: "item2", elements: [{ type: "text", name: "q1_1" }] }, "item3"]
        },
        {
          "type": "dropdown",
          "name": "q2",
          "choices": ["item1", "item2", "item3"]
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const q2 = <QuestionDropdownModel>survey.getQuestionByName("q2");
    const item1 = q1.choices[0];
    const item2 = q1.choices[1];
    const item3 = q2.choices[0];
    expect(item1.isPanelShowing, "item1: isPanelShowing false").toBe(false);
    expect(item2.isPanelShowing, "item2: isPanelShowing false").toBe(false);
    expect(item3.isPanelShowing, "item3: isPanelShowing false").toBe(false);
    q1.clickItemHandler(item1, true);
    expect(item1.isPanelShowing, "item1: isPanelShowing false #2").toBe(false);
    expect(item2.isPanelShowing, "item2: isPanelShowing false #2").toBe(false);
    q1.clickItemHandler(item2, true);
    expect(item1.isPanelShowing, "item1: isPanelShowing false #3").toBe(false);
    expect(item2.isPanelShowing, "item2: isPanelShowing true #1").toBe(true);
    q1.clickItemHandler(item2, false);
    expect(item1.isPanelShowing, "item1: isPanelShowing false #5").toBe(false);
  });
  test.each(["checkbox", "radiogroup"])("%s: a value change does not create panels for choices without elements", (type) => {
    const survey = new SurveyModel({
      elements: [{ type, name: "q1", choices: ["a", { value: "b", elements: [{ type: "text", name: "q1_b" }] }, "c"] }]
    });
    const q1 = <QuestionSelectBase>survey.getQuestionByName("q1");
    const [a, b, c] = q1.choices;
    const toValue = (val: string) => type === "checkbox" ? [val] : val;
    q1.value = toValue("a");
    q1.value = toValue("c");
    expect(a.isPanelCreated, "a: no panel").toBe(false);
    expect(c.isPanelCreated, "c: no panel").toBe(false);
    expect(a.isPanelShowing, "a: isPanelShowing").toBe(false);
    expect(a.renderedIsPanelShowing, "a: renderedIsPanelShowing").toBeFalsy();
    expect(q1.getPanels().map(p => p.elements.map(el => el.name).join(",")), "only the panel with elements").toEqual(["q1_b"]);

    q1.value = toValue("b");
    expect(b.isPanelShowing, "b: shows its panel").toBe(true);
    expect(b.renderedIsPanelShowing, "b: renders its panel").toBe(true);
    q1.value = toValue("a");
    expect(b.isPanelShowing, "b: hides its panel").toBe(false);
    expect(b.renderedIsPanelShowing, "b: no longer renders its panel").toBe(false);
    expect(a.isPanelCreated, "a: still no panel").toBe(false);

    a.panel.addNewQuestion("text", "q1_a");
    q1.value = toValue("c");
    q1.value = toValue("a");
    expect(a.isPanelShowing, "a: shows the elements added later").toBe(true);
    expect(a.renderedIsPanelShowing, "a: renders the elements added later").toBe(true);
    expect(a.panel.survey, "a: the panel is linked to the survey").toBe(survey);
    expect((<any>a.panel.elements[0]).parentQuestion, "a: the inner question's parent question").toBe(q1);
  });

  test("choice item elements & getAllQuestions, Issue#10384", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": ["item1", { value: "item2", elements: [{ type: "text", name: "q1_1" }] }, "item3"]
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    let qs = survey.getAllQuestions(false, false, true);
    expect(qs.length, "There are two questions: q1 and q1_1, #1").toBe(2);
    expect(qs[0].name, "the first question is q1").toBe("q1");
    expect(qs[1].name, "the second question is q1_1").toBe("q1_1");
    survey.setDesignMode(true);
    qs = survey.getAllQuestions(false, true, true);
    expect(qs.length, "There are two questions: q1 and q1_1, #2").toBe(2);
    survey.setDesignMode(false);
    qs = survey.getAllQuestions(true, true, true);
    expect(qs.length, "There is one question: q1").toBe(1);
    q1.clickItemHandler(q1.choices[1], true);
    qs = survey.getAllQuestions(true, true, true);
    expect(qs.length, "There are two questions: q1 and q1_1, #3").toBe(2);
  });
  test("choice item elements & getElementsInDesign, Issue#10384", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": [{ value: "item1", elements: [{ type: "text", name: "q1_1" }] },
            { value: "item2", elements: [{ type: "text", name: "q1_2" }] }, "item3"]
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    expect(q1.choices.length, "There are three choices").toBe(3);
    let els = q1.getElementsInDesign(true);
    expect(els.length, "There are two elements: q1, #1").toBe(2);
    expect(els[0].getType(), "the element is panel, #1").toBe("panel");
    els = q1.getElementsInDesign(false);
    expect(els.length, "There are two elements, #2").toBe(2);
    expect(els[0].name, "the element is q1_1, #2").toBe("q1_1");
  });
  test("choice item & elements, survey.onQuestionCreated/Added & getQuestionByName Issue#10384", () => {
    const survey = new SurveyModel();
    const questionCreated = new Array<string>();
    const questionAdded = new Array<string>();
    survey.onQuestionCreated.add((survey, options) => {
      questionCreated.push(options.question.name);
    });
    survey.onQuestionAdded.add((survey, options) => {
      questionAdded.push(options.question.name);
    });
    survey.fromJSON({
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": ["item1", { value: "item2", elements: [{ type: "text", name: "q1_1" }] }, "item3"]
        }
      ]
    });
    const q1_1 = survey.getQuestionByName("q1_1");
    expect(q1_1?.name, "getQuestionByName works correctly").toBe("q1_1");
    expect(q1_1?.page.name, "The question is on the correct page").toBe("page1");
    expect(questionCreated.length, "There are two questions created").toBe(2);
    expect(questionCreated[0], "the first question is q1").toBe("q1");
    expect(questionCreated[1], "the second question is q1_1").toBe("q1_1");
    expect(questionAdded.length, "There are two questions added").toBe(2);
    expect(questionAdded[0], "the first question is q1").toBe("q1");
    expect(questionAdded[1], "the second question is q1_1").toBe("q1_1");
  });
  test("choice item elements & item.panel.visibleRows, Issue#10384", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": [{ value: "item1", elements: [{ type: "text", name: "q1_1" }] },
            { value: "item2", elements: [{ type: "text", name: "q1_2" }] }, "item3"]
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const panel1 = q1.choices[0].panel;
    expect(panel1.wasRendered, "the panel was not rendered").toBe(false);
    q1.clickItemHandler(q1.choices[0], true);
    expect(panel1.wasRendered, "the panel was rendered").toBe(true);
    expect(panel1.visibleRows.length, "There is one visible row").toBe(1);
    expect(panel1.visibleRows[0].elements.length, "There is one element in the visible row").toBe(1);
    const panel2 = q1.choices[1].panel;
    expect(panel2.visibleRows.length, "There is no visible row in the panel2").toBe(0);
    expect(panel2.wasRendered, "the panel2 was not rendered").toBe(false);
    q1.clickItemHandler(q1.choices[1], true);
    expect(panel2.wasRendered, "the panel2 was rendered").toBe(true);
    expect(panel2.visibleRows.length, "There is one visible row in the panel2").toBe(1);
    expect(panel2.visibleRows[0].elements.length, "There is one element in the visible row in the panel2").toBe(1);
  });
  test("choice item elements & getElementByName, Issue#10384", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": [{ value: "item1", elements: [{ type: "text", name: "q1_1" }] },
            { value: "item2", elements: [{ type: "text", name: "q1_2" }] }, "item3"]
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const panel1 = q1.choices[0].panel;
    expect(panel1.getElementByName("q1_1")?.name, "getElementByName works correctly").toBe("q1_1");
    const page = survey.pages[0];
    expect(page.getElementByName("q1_1")?.name, "page.getElementByName works correctly").toBe("q1_1");
    const name = "choicePanel_" + panel1.id;
    expect(panel1.name, "panel1.name is correct").toBe(name);
    expect(page.getElementByName(name)?.name, "page.getElementByName works correctly for panel1").toBe(name);
  });
  test("choice item elements & nested elements, Issue#10384", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": [{ value: "item1", elements: [{ type: "text", name: "q1_1" }] },
            { value: "item2", elements: [
              { type: "checkbox", name: "q1_2",
                choices: [{ value: "item21", elements: [{ type: "text", name: "q1_2_1" }] }, "item22"]
              }
            ] }, "item3"]
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const panel2 = q1.choices[1].panel;
    expect(panel2.wasRendered, "the panel2 was not rendered").toBe(false);
    q1.clickItemHandler(q1.choices[1], true);
    expect(panel2.wasRendered, "the panel2 was rendered").toBe(true);
    const q1_2 = panel2.getQuestionByName("q1_2");
    expect(q1_2, "q1_2 is here").toBeTruthy();
    expect(q1_2.getType(), "q1_2 is a checkbox").toBe("checkbox");
    expect(q1_2.choices.length, "q1_2 has two choices").toBe(2);
    expect(q1_2.visibleChoices.length, "q1_2 has two visible choices").toBe(2);
    expect(q1_2.renderedChoices.length, "q1_2 has two rendered choices").toBe(2);
    expect(q1_2.wasRendered, "q1_2 was rendered").toBe(true);
  });
  test("choice item elements & validation, Issue#10384", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": [{ value: "item1", elements: [{ type: "text", name: "q1_1", isRequired: true }] },
            { value: "item2", elements: [{ type: "text", name: "q1_2", isRequired: true }] }, "item3"]
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const q1_1 = q1.choices[0].panel.getQuestionByName("q1_1");
    const q1_2 = q1.choices[1].panel.getQuestionByName("q1_2");
    expect(q1.validate(true), "q1 is valid, #1").toBe(true);
    q1.clickItemHandler(q1.choices[0], true);
    expect(q1.validate(true), "q1 is not valid, q1_1 is required, #2").toBe(false);
    expect(q1_1.errors.length, "q1_1 errors #2").toBe(1);
    expect(q1_2.errors.length, "q1_2 errors #2").toBe(0);
    q1_1.value = "abc";
    expect(q1.validate(true), "q1 is valid, #3").toBe(true);
    expect(q1_1.errors.length, "q1_1 errors #3").toBe(0);
    q1.clickItemHandler(q1.choices[1], true);
    expect(q1.validate(true), "q1 is not valid, q1_2 is required, #4").toBe(false);
    expect(q1_1.errors.length, "q1_1 errors #4").toBe(0);
    expect(q1_2.errors.length, "q1_2 errors #4").toBe(1);
    q1_2.value = "edf";
    expect(q1.validate(true), "q1 is valid, #5").toBe(true);
    expect(q1_2.errors.length, "q1_2 errors #5").toBe(0);
  });
  test("choice item elements & validation, Issue#10384", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          type: "checkbox",
          name: "q1",
          choices: [{ value: "item1", elements: [{ type: "text", name: "q1_1" }, { type: "text", name: "q1_2", visibleIf: "{q1_1} notempty" }] },
            { value: "item2", elements: [{ type: "text", name: "q1_3" }, { type: "text", name: "q1_4", visibleIf: "{q2} notempty" }] }, "item3"]
        },
        { type: "text", name: "q2" }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const q1_1 = survey.getQuestionByName("q1_1");
    const q1_2 = survey.getQuestionByName("q1_2");
    const q1_4 = survey.getQuestionByName("q1_4");
    q1.clickItemHandler(q1.choices[1], true);
    q1.clickItemHandler(q1.choices[2], true);
    expect(q1_2.isVisible, "q1_2 visibility, #1").toBe(false);
    expect(q1_4.isVisible, "q1_4 visibility, #1").toBe(false);
    q1_1.value = "abc";
    expect(q1_2.isVisible, "q1_2 visibility, #2").toBe(true);
    q1_2.value = "edf";
    expect(q1_4.isVisible, "q1_4 visibility, #2").toBe(false);
    survey.setValue("q2", "xyz");
    expect(q1_4.isVisible, "q1_4 visibility, #3").toBe(true);
  });
  test("choice item elements & localization, Issue#10384", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": [{ value: "item1", elements: [{ type: "text", name: "q1_1", title: { default: "q1_1_t", de: "q1_1_t_de" } }] },
            { value: "item2", elements: [
              { type: "checkbox", name: "q1_2", title: { default: "q1_2_t", de: "q1_2_t_de" },
                choices: [{ value: "item21", elements: [{ type: "text", name: "q1_2_1", title: { default: "q1_2_1_t", de: "q1_2_1_t_de" } }] }, "item22"]
              }
            ] }, "item3"]
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    expect(survey.getUsedLocales(), "There is one non-default locale").toEqual(["en", "de"]);
    const q1_1 = survey.getQuestionByName("q1_1");
    const q1_2 = survey.getQuestionByName("q1_2");
    const q1_2_1 = survey.getQuestionByName("q1_2_1");
    q1.clickItemHandler(q1.choices[0], true);
    survey.locale = "de";
    expect(q1_1.locTitle.textOrHtml, "q1_1 title in de, #1").toBe("q1_1_t_de");
    expect(q1_2.locTitle.textOrHtml, "q1_2 title in de, #1").toBe("q1_2_t_de");
    expect(q1_2_1.locTitle.textOrHtml, "q1_2_1 title in de, #1").toBe("q1_2_1_t_de");
    q1.clickItemHandler(q1.choices[1], true);
    expect(q1_1.locTitle.textOrHtml, "q1_1 title in de, #2").toBe("q1_1_t_de");
    expect(q1_2.locTitle.textOrHtml, "q1_2 title in de, #2").toBe("q1_2_t_de");
    q1_2.clickItemHandler(q1_2.choices[0], true);
    expect(q1_2_1.locTitle.textOrHtml, "q1_2_1 title in de, #2").toBe("q1_2_1_t_de");
    survey.locale = "";
    expect(q1_1.locTitle.textOrHtml, "q1_1 title in default locale").toBe("q1_1_t");
    expect(q1_2.locTitle.textOrHtml, "q1_2 title in default locale").toBe("q1_2_t");
  });
  test("choice item elements & nested/withFrame styles, Issue#10384", () => {
    const survey = new SurveyModel();
    survey.css = { panel: { nested: "p-nested", withFrame: "p-frame" }, question: { nested: "q-nested", withFrame: "q-frame" } };
    survey.fromJSON({
      "elements": [
        {
          type: "checkbox",
          name: "q1",
          choices: [{ value: "item1", elements: [{ type: "text", name: "q1_1" }] }]
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const q1_1 = survey.getQuestionByName("q1_1");
    const panel1 = q1.choices[0].panel;
    q1.clickItemHandler(q1.choices[0], true);
    expect(panel1.cssClasses.panel.nested, "panel nested class is here").toBe("p-nested");
    expect(panel1.cssClasses.panel.withFrame, "panel withFrame class is here").toBe("p-frame");
    const panelCss = panel1.getContainerCss();
    expect(panelCss.indexOf("p-frame") > -1, "panelCss has p-frame, #1").toBe(false);
    expect(panelCss.indexOf("p-nested") > -1, "panelCss has p-nested, #1").toBe(true);

    expect(q1_1.cssClasses.nested, "question nested class is here").toBe("q-nested");
    expect(q1_1.cssClasses.withFrame, "question withFrame class is here").toBe("q-frame");
    const q1_1Css = q1_1.getRootCss();
    expect(q1_1Css.indexOf("q-frame") > -1, "q1_1Css has q-frame, #1").toBe(false);
    expect(q1_1Css.indexOf("q-nested") > -1, "q1_1Css has q-nested, #1").toBe(true);
  });
  test("choice item & clearInvisible values, Issue#10384", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": [{ value: "item1", elements: [{ type: "text", name: "q1_1" }] },
            { value: "item2", elements: [{ type: "text", name: "q1_2" }] }, "item3"]
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const q1_1 = survey.getQuestionByName("q1_1");
    const q1_2 = survey.getQuestionByName("q1_2");
    q1.clickItemHandler(q1.choices[0], true);
    q1_1.value = "abc";
    q1.clickItemHandler(q1.choices[0], false);
    q1.clickItemHandler(q1.choices[1], true);
    q1_2.value = "edf";
    expect(q1_1.value, "q1_1 value is set").toBe("abc");
    expect(q1_2.value, "q1_2 value is set").toBe("edf");
    expect(q1_1.value, "q1_1 value is not cleared by default").toBe("abc");
    expect(survey.data, "survey.data #1").toEqual({ q1: ["item2"], "q1_1": "abc", "q1_2": "edf" });
    survey.doComplete();
    expect(q1_1.value, "q1_1 value is cleared").toBeFalsy();
    expect(q1_2.value, "q1_2 value is not cleared").toBe("edf");
    expect(survey.data, "survey.data #2").toEqual({ q1: ["item2"], "q1_2": "edf" });
  });
  test("choice item elements & clearInvisible values in nested panels, Issue#10384", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": [
            { value: "item1", elements: [
              { type: "radiogroup", name: "q2", choices: [
                { value: "item1", elements: [{ type: "text", name: "q2_1" }] }, { value: "item2" }
              ] }] },
            { value: "item2", elements: [{ type: "text", name: "q1_2" }] },
            "item3"
          ]
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const q2_1 = survey.getQuestionByName("q2_1");
    q1.clickItemHandler(q1.choices[0], true);
    const q2 = <QuestionRadiogroupModel>survey.getQuestionByName("q2");
    q2.clickItemHandler(q2.choices[0]);
    q2_1.value = "abc";
    q1.clickItemHandler(q1.choices[0], false);
    survey.doComplete();
    expect(survey.data, "survey.data is empty").toEqual({});
  });
  test("choice item elements  vs nested panels & clearInvisible is 'onHiddenContainer', Issue#10530", () => {
    const survey = new SurveyModel({
      "clearInvisibleValues": "onHiddenContainer",
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": [
            { value: "item1", elements: [
              { type: "radiogroup", name: "q2", choices: [
                { value: "item1", elements: [{ type: "text", name: "q2_1" }] }, { value: "item2" }
              ] }] },
            { value: "item2", elements: [{ type: "text", name: "q1_2" }] },
            "item3"
          ]
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const q2_1 = survey.getQuestionByName("q2_1");
    q1.clickItemHandler(q1.choices[0], true);
    const q2 = <QuestionRadiogroupModel>survey.getQuestionByName("q2");
    q2.clickItemHandler(q2.choices[0]);
    q2_1.value = "abc";
    q1.clickItemHandler(q1.choices[0], false);
    expect(survey.data, "survey.data is empty").toEqual({});
  });
  test("choice item & dispose, Issue#10384", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": [{ value: "item1", elements: [{ type: "text", name: "q1_1" }] },
            { value: "item2", elements: [{ type: "text", name: "q1_2" }] }, "item3"]
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const item1 = q1.choices[0];
    const item2 = q1.choices[1];
    const item3 = q1.choices[2];
    expect(item1.isPanelCreated, "item1 panel is here").toBeTruthy();
    expect(item2.isPanelCreated, "item2 panel is here").toBeTruthy();
    expect(item3.isPanelCreated, "item3 panel is not here").toBeFalsy();
    q1.dispose();
    expect(item1.panel.isDisposed, "item1 panel is disposed").toBe(true);
    expect(item2.panel.isDisposed, "item2 panel is disposed").toBe(true);
    expect(item3.isPanelCreated, "item3 panel is not here").toBeFalsy();
  });
  test("choice item elements & survey.data, Issue#10384, Bug#10506", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": [
            { value: "item1", elements: [
              { type: "radiogroup", name: "q2", choices: [
                { value: "item1", elements: [{ type: "text", name: "q2_1" }] }, { value: "item2" }
              ] }] },
            { value: "item2", elements: [{ type: "text", name: "q1_2" }] },
            "item3"
          ]
        }
      ]
    });
    survey.data = { q1: ["item1", "item2"], q2: "item1", q2_1: "abc", q1_2: "edf" };
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const q2 = <QuestionRadiogroupModel>survey.getQuestionByName("q2");
    const q2_1 = survey.getQuestionByName("q2_1");
    const q1_2 = survey.getQuestionByName("q1_2");
    expect([...(q1.value)], "q1.value is correct").toEqual(["item1", "item2"]);
    expect(q2.value, "q2.value is correct").toBe("item1");
    expect(q2_1.value, "q2_1.value is correct").toBe("abc");
    expect(q1_2.value, "q1_2.value is correct").toBe("edf");
    const panel1 = q1.choices[0].panel;
    expect(panel1.wasRendered, "panel1 is was rendered").toBe(true);
    expect(panel1.rows.length, "panel1 has one row").toBe(1);
    const panel2 = q2.choices[0].panel;
    expect(panel2.wasRendered, "panel2 is was rendered").toBe(true);
    expect(panel2.rows.length, "panel2 has one row").toBe(1);
  });
  test("choice item elements & defaultValue, Issue#10506", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "defaultValue": ["item1", "item2"],
          "choices": [
            { value: "item1", elements: [
              { type: "radiogroup", name: "q2", defaultValue: "item1", choices: [
                { value: "item1", elements: [{ type: "text", name: "q2_1", defaultValue: "abc" }] }, { value: "item2" }
              ] }] },
            { value: "item2", elements: [{ type: "text", name: "q1_2", defaultValue: "edf" }] },
            "item3"
          ]
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const q2 = <QuestionRadiogroupModel>survey.getQuestionByName("q2");
    const q2_1 = survey.getQuestionByName("q2_1");
    const q1_2 = survey.getQuestionByName("q1_2");
    expect([...(q1.value)], "q1.value is correct").toEqual(["item1", "item2"]);
    expect(q2.value, "q2.value is correct").toBe("item1");
    expect(q2_1.value, "q2_1.value is correct").toBe("abc");
    expect(q1_2.value, "q1_2.value is correct").toBe("edf");
    const panel1 = q1.choices[0].panel;
    expect(panel1.wasRendered, "panel1 is was rendered").toBe(true);
    expect(panel1.rows.length, "panel1 has one row").toBe(1);
    const panel2 = q2.choices[0].panel;
    expect(panel2.wasRendered, "panel2 is was rendered").toBe(true);
    expect(panel2.rows.length, "panel2 has one row").toBe(1);
  });
  test("choice item elements & item.expandPanelAtDesign, Issue#10384", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "checkbox",
          "name": "q1",
          "choices": ["item1"]
        }
      ]
    });
    const choiceItem = <ChoiceItem>survey.getQuestionByName("q1").choices[0];
    let counter = 0;
    choiceItem.onExpandPanelAtDesign.add((_, opt) => counter++);
    choiceItem.onExpandPanelAtDesign.fire(choiceItem, {});
    expect(counter, "onExpandPanelAtDesign should be called once").toBe(1);
    choiceItem.onExpandPanelAtDesign.fire(choiceItem, {});
    expect(counter, "onExpandPanelAtDesign should be called twice").toBe(2);
  });
  test("choice item elements & parentQuestion, Bug#11824", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "radiogroup", name: "q1", choices: ["item1", { value: "item2", elements: [
          { type: "text", name: "nested1" },
          { type: "panel", name: "panel1", elements: [{ type: "text", name: "nested2" }] }
        ] }] },
        { type: "checkbox", name: "q2", choices: [{ value: "item1", elements: [{ type: "text", name: "nested3" }] }] }
      ]
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    const q2 = <QuestionCheckboxModel>survey.getQuestionByName("q2");
    const nested1 = survey.getQuestionByName("nested1");
    expect(nested1.parentQuestion, "radiogroup: nested1").toBe(q1);
    expect(survey.getQuestionByName("nested2").parentQuestion, "radiogroup: nested2 inside a nested panel").toBe(q1);
    expect(survey.getQuestionByName("nested3").parentQuestion, "checkbox: nested3").toBe(q2);

    const nested4 = q1.choices[0].panel.addNewQuestion("text", "nested4");
    expect(nested4.parentQuestion, "a question added to a choice panel later").toBe(q1);
    const panel1 = <PanelModel>q1.choices[1].panel.getElementByName("panel1");
    const nested5 = panel1.addNewQuestion("text", "nested5");
    expect(nested5.parentQuestion, "a question added to a nested panel later").toBe(q1);
    const panel2 = new PanelModel("panel2");
    panel2.addNewQuestion("text", "nested6");
    q1.choices[0].panel.addElement(panel2);
    expect(survey.getQuestionByName("nested6").parentQuestion, "a panel with a question added later").toBe(q1);
    panel1.removeElement(nested5);
    expect(nested5.parentQuestion, "a removed question is unlinked").toBeFalsy();

    q1.value = "item2";
    nested1.value = "x";
    expect(survey.data, "nested values stay top-level").toEqual({ q1: "item2", nested1: "x" });
    expect(nested1.isReadOnly, "isReadOnly, #1").toBe(false);
    q1.readOnly = true;
    expect(nested1.isReadOnly, "isReadOnly follows the owner, #2").toBe(true);
  });
  test("choice item elements & renderedIsPanelShowing in inputPerPage, Bug#11824", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "radiogroup", name: "q1", choices: ["item1", { value: "item2", elements: [{ type: "text", name: "nested1" }] }] },
        { type: "dropdown", name: "q2", choices: ["item1"] }
      ]
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    const q2 = <QuestionDropdownModel>survey.getQuestionByName("q2");
    const item2 = q1.choices[1];
    q1.value = "item2";
    expect(q1.showChoicePanelsInline, "standard: inline").toBe(true);
    expect(item2.renderedIsPanelShowing, "standard: rendered").toBe(true);
    survey.questionsOnPageMode = "inputPerPage";
    expect(survey.currentSingleQuestion.name, "inputPerPage: q1 is current").toBe("q1");
    expect(q1.showChoicePanelsInline, "inputPerPage: not inline").toBe(false);
    expect(item2.isPanelShowing, "inputPerPage: isPanelShowing is kept").toBe(true);
    expect(item2.renderedIsPanelShowing, "inputPerPage: not rendered").toBe(false);
    expect(q2.showChoicePanelsInline, "dropdown: inline").toBe(true);
    survey.performNext();
    survey.performNext();
    expect(survey.currentSingleQuestion.name, "inputPerPage: q2 is current").toBe("q2");
    expect(q1.showChoicePanelsInline, "inputPerPage: not the active single input").toBe(true);
    survey.questionsOnPageMode = "standard";
    expect(item2.renderedIsPanelShowing, "standard again: rendered").toBe(true);

    const designSurvey = new SurveyModel();
    designSurvey.setDesignMode(true);
    designSurvey.fromJSON({ questionsOnPageMode: "inputPerPage", elements: [
      { type: "radiogroup", name: "q1", choices: [{ value: "item1", elements: [{ type: "text", name: "nested1" }] }] }
    ] });
    expect((<QuestionRadiogroupModel>designSurvey.getQuestionByName("q1")).showChoicePanelsInline, "design mode: inline").toBe(true);
  });
  test("Checkbox question, defaultValue, skip trigger, Bug#10728", () => {
    const survey = new SurveyModel({
      "clearInvisibleValues": "none",
      "pages": [
        {
          "elements": [
            {
              "type": "text",
              "name": "q1"
            }
          ]
        },
        {
          "elements": [
            {
              "type": "checkbox",
              "name": "q2",
              "defaultValue": ["item1"]
            }
          ]
        },
        {
          "elements": [
            {
              "type": "text",
              "name": "q3"
            }
          ]
        }
      ],
      "triggers": [
        {
          "type": "skip",
          "expression": "{q1} = 1",
          "gotoName": "q3"
        }
      ]
    });
    survey.setValue("q1", 1);
    expect(survey.currentPage.name, "the survey is on the page3").toBe("page3");
    survey.tryComplete();
    expect(survey.data, "the data is correct").toEqual({ q1: 1, q2: ["item1"] });
  });
  test("Create noneItem, refuseItem,  dontKnowItem and otherItem on demand", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "radiogroup",
          name: "q1",
          choices: ["item1", "item2", "item3"]
        }
      ]
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    const obj = q1 as any;
    expect(obj.refuseItemValue, "refuseItem is undefined by default").toBeUndefined();
    expect(obj.dontKnowItemValue, "dontKnowItem is undefined by default").toBeUndefined();
    expect(obj.noneItemValue, "noneItem is undefined by default").toBeUndefined();
    expect(obj.otherItemValue, "otherItem is undefined by default").toBeUndefined();

    expect(q1.visibleChoices.length, "There are three choices initially").toBe(3);
    expect(obj.refuseItemValue, "refuseItem is undefined on calculating visibleChoices").toBeUndefined();
    expect(obj.dontKnowItemValue, "dontKnowItem is undefined on calculating visibleChoices").toBeUndefined();
    expect(obj.noneItemValue, "noneItem is undefined on calculating visibleChoices").toBeUndefined();
    expect(obj.otherItemValue, "otherItem is undefined on calculating visibleChoices").toBeUndefined();
    q1.toJSON();
    expect(obj.refuseItemValue, "refuseItem is undefined on serialization").toBeUndefined();
    expect(obj.dontKnowItemValue, "dontKnowItem is undefined on serialization").toBeUndefined();
    expect(obj.noneItemValue, "noneItem is undefined on serialization").toBeUndefined();
    expect(obj.otherItemValue, "otherItem is undefined on serialization").toBeUndefined();
  });
  test("Check noneText, refuseText, dontKnowText and otherItemText", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "radiogroup",
          name: "q1",
          choices: ["item1", "item2", "item3"],
          showNoneItem: true, noneText: "Not Available",
          showRefuseItem: true, refuseText: "No Answer!",
          showDontKnowItem: true, dontKnowText: "Don't Know!",
          showOtherItem: true, otherText: "Other please specify"
        }
      ]
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    expect(q1.visibleChoices.length, "There are seven choices initially").toBe(7);
    const noneItem = q1.visibleChoices[3];
    expect(noneItem.value, "noneItem value is correct").toBe("none");
    expect(noneItem.locText.textOrHtml, "noneItem text is correct").toBe("Not Available");
    const refuseItem = q1.visibleChoices[4];
    expect(refuseItem.value, "refuseItem value is correct").toBe("refused");
    expect(refuseItem.locText.textOrHtml, "refuseItem text is correct").toBe("No Answer!");
    const dontKnowItem = q1.visibleChoices[5];
    expect(dontKnowItem.value, "dontKnowItem value is correct").toBe("dontknow");
    expect(dontKnowItem.locText.textOrHtml, "dontKnowItem text is correct").toBe("Don't Know!");
    const otherItem = q1.visibleChoices[6];
    expect(otherItem.value, "otherItem value is correct").toBe("other");
    expect(otherItem.locText.textOrHtml, "otherItem text is correct").toBe("Other please specify");
    q1.noneText = "N/A";
    expect(noneItem.locText.textOrHtml, "noneItem text is changed correctly").toBe("N/A");
  });
  test("Check selectAllItem and otherItemText on demand in checkbox", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "q1",
          choices: ["item1", "item2", "item3"]
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const obj = q1 as any;
    expect(obj.selectAllItemValue, "selectAllItem is undefined by default").toBeUndefined();
    expect(obj.otherItemValue, "otherItem is undefined by default").toBeUndefined();
    expect(q1.visibleChoices.length, "There are three choices initially").toBe(3);
    expect(obj.selectAllItemValue, "selectAllItem is undefined on calculating visibleChoices").toBeUndefined();
    expect(obj.otherItemValue, "otherItem is undefined on calculating visibleChoices").toBeUndefined();
    q1.toJSON();
    expect(obj.selectAllItemValue, "selectAllItem is undefined on serialization").toBeUndefined();
    expect(obj.otherItemValue, "otherItem is undefined on serialization").toBeUndefined();
  });
  test("Check selectAllText and otherItemText in checkbox", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "q1",
          choices: ["item1", "item2", "item3"],
          showSelectAllItem: true, selectAllText: "Select All!",
          showOtherItem: true, otherText: "Other please specify"
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    expect(q1.visibleChoices.length, "There are five choices initially").toBe(5);
    const selectAllItem = q1.visibleChoices[0];
    expect(selectAllItem.locText.textOrHtml, "selectAllItem text is correct").toBe("Select All!");
    const otherItem = q1.visibleChoices[4];
    expect(otherItem.value, "otherItem value is correct").toBe("other");
    expect(otherItem.locText.textOrHtml, "otherItem text is correct").toBe("Other please specify");
    expect(q1.otherItem.showCommentArea, "otherItem showCommentArea is true").toBe(true);
  });
  describe("selectAllText reads the Select All item's text", () => {
    const checkboxJson = { elements: [{ type: "checkbox", name: "q1", choices: [1, 2] }] };
    test("Runtime, selectAllItem is not created yet", () => {
      const survey = new SurveyModel(checkboxJson);
      const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
      expect(q1.getLocalizableString("selectAllText"), "selectAllItem is not created on loading").toBeFalsy();
      expect(q1.selectAllText, "default text").toBe(surveyLocalization.getString("selectAllItemText"));
    });
    test("Runtime, selectAllItem is not created yet, survey.locale is 'de'", () => {
      const survey = new SurveyModel(checkboxJson);
      survey.locale = "de";
      const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
      expect(q1.getLocalizableString("selectAllText"), "selectAllItem is not created on loading").toBeFalsy();
      expect(q1.selectAllText, "German default text").toBe(surveyLocalization.getString("selectAllItemText", "de"));
      survey.locale = "";
    });
    test("selectAllText from JSON", () => {
      const survey = new SurveyModel({ elements: [{ type: "checkbox", name: "q1", choices: [1, 2], selectAllText: "Pick all" }] });
      const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
      expect(q1.selectAllText, "text from JSON").toBe("Pick all");
      expect(q1.toJSON().selectAllText, "text is serialized").toBe("Pick all");
      expect(q1.selectAllItem.text, "selectAllItem text").toBe("Pick all");
    });
    test("Set selectAllText", () => {
      const survey = new SurveyModel(checkboxJson);
      const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
      q1.selectAllText = "Choose every item";
      expect(q1.selectAllText, "the value set").toBe("Choose every item");
      expect(q1.selectAllItem.text, "selectAllItem text").toBe("Choose every item");
    });
    test("Design mode", () => {
      const survey = new SurveyModel();
      survey.setDesignMode(true);
      survey.fromJSON(checkboxJson);
      const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
      expect(q1.selectAllText, "default text").toBe(surveyLocalization.getString("selectAllItemText"));
    });
    test("Tagbox keeps selectAllText while its item shows 'Deselect all'", () => {
      const survey = new SurveyModel({
        elements: [{ type: "tagbox", name: "q1", choices: [1, 2], showSelectAllItem: true, selectAllText: "Pick all" }]
      });
      const q1 = <QuestionTagboxModel>survey.getQuestionByName("q1");
      const item = q1.selectAllItem;
      q1.clickItemHandler(item);
      expect(q1.value, "all items are selected").toEqual([1, 2]);
      // the tagbox swaps the item's text when isAllSelected is read, as rendering does
      expect(q1.isAllSelected, "isAllSelected").toBe(true);
      expect(item.title, "the item shows deselect all").toBe(surveyLocalization.getString("deselectAllItemText"));
      expect(q1.selectAllText, "selectAllText is kept").toBe("Pick all");
      expect(q1.toJSON().selectAllText, "selectAllText is serialized").toBe("Pick all");
      q1.selectAllText = "Every item";
      expect(item.title, "the item still shows deselect all").toBe(surveyLocalization.getString("deselectAllItemText"));
      expect(q1.toJSON().selectAllText, "the new selectAllText is serialized").toBe("Every item");
      q1.clickItemHandler(item);
      expect(q1.isEmpty(), "all items are deselected").toBe(true);
      expect(q1.isAllSelected, "isAllSelected after deselect").toBe(false);
      expect(item.title, "the item shows the new selectAllText").toBe("Every item");
    });
  });
  test("Do not send notifications on changing built-in choices properties on creating question", () => {
    const survey = new SurveyModel({
      pages: [{ name: "page1" }]
    });
    survey.setDesignMode(true);
    survey.pages[0].addElement(new QuestionCheckboxModel("q1"));
    const modified = new Array<string>();
    survey.onPropertyValueChangedCallback = (name, oldValue, newValue, sender) => {
      if (sender.isDescendantOf("itemvalue")) {
        modified.push(name);
      }
    };
    const question = new QuestionCheckboxModel("q2");
    survey.pages[0].addElement(question);
    expect(modified.length, "one property is modified").toBe(0);
  });
  test("Radiogroup question with choice comment should not break visibleIf", () => {
    const survey = new SurveyModel({
      "pages": [
        {
          "elements": [
            {
              "type": "radiogroup",
              "name": "q1",
              "choices": [
                {
                  "value": 1,
                  "showCommentArea": true,
                  "isCommentRequired": true,
                },
                2
              ]
            },
            {
              "type": "radiogroup",
              "name": "q2",
              "visibleIf": "{q1} = 1",
              "choices": [1, 2, 3]
            }
          ]
        }
      ]
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    const q2 = survey.getQuestionByName("q2");
    expect(q2.isVisible, "q2 is not visible initially").toBe(false);
    q1.clickItemHandler(q1.choices[0]);
    expect(q2.isVisible, "q2 is visible after selecting 1").toBe(true);
    q1.setCommentValue(q1.choices[0], "test comment");
    expect(q2.isVisible, "q2 should stay visible after setting comment on choice 1").toBe(true);
    expect(q1.value, "q1 value has comment").toEqual({ value: 1, comment: "test comment" });
  });
  test("Checkbox question with choice comment should not break visibleIf", () => {
    const survey = new SurveyModel({
      "pages": [
        {
          "elements": [
            {
              "type": "checkbox",
              "name": "q1",
              "choices": [
                {
                  "value": 1,
                  "showCommentArea": true,
                },
                { value: 2, showCommentArea: true },
                3
              ]
            },
            {
              "type": "radiogroup",
              "name": "q2",
              "visibleIf": "{q1} contains 1",
              "choices": [1, 2, 3]
            }
          ]
        }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const q2 = survey.getQuestionByName("q2");
    expect(q2.isVisible, "q2 is not visible initially").toBe(false);
    q1.value = [1];
    expect(q2.isVisible, "q2 is visible after selecting 1").toBe(true);
    q1.setCommentValue(q1.choices[0], "test comment");
    expect(q2.isVisible, "q2 should stay visible after setting comment on choice 1").toBe(true);
    expect([...(q1.value)], "q1 value has comment").toEqual([{ value: 1, comment: "test comment" }]);
    q1.clickItemHandler(q1.choices[1], true);
    q1.setCommentValue(q1.choices[1], "test comment 2");
    expect(q2.isVisible, "q2 should stay visible after setting comment on choice 2").toBe(true);
    expect([...(q1.value)], "q1 value has two comments").toEqual([{ value: 1, comment: "test comment" }, { value: 2, comment: "test comment 2" }]);
  });
  test("Questions with the same valueName: a value from another question choices is not the 'other' value, Bug#11746", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "checkbox", name: "q1", valueName: "val", choices: ["apple", "banana"] },
        { type: "tagbox", name: "q2", valueName: "val", choices: ["milk", "eggs"], showOtherItem: true }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const q2 = <QuestionTagboxModel>survey.getQuestionByName("q2");
    q1.renderedValue = ["apple"];
    expect(q2.isOtherSelected, "q2 doesn't select the other item").toBe(false);
    expect(q2.otherValue, "q2 other value is empty").toBeFalsy();
    expect(q2.renderedValue, "q2 rendered value").toEqual(["apple"]);
    expect(survey.data, "survey data is not modified").toEqual({ val: ["apple"] });
  });
  test("Questions with the same valueName: a value from another question choices is not the 'other' value, tagbox sets the value, Bug#11746", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "tagbox", name: "q1", valueName: "val", choices: ["apple", "banana"] },
        { type: "checkbox", name: "q2", valueName: "val", choices: ["milk", "eggs"], showOtherItem: true }
      ]
    });
    const q1 = <QuestionTagboxModel>survey.getQuestionByName("q1");
    const q2 = <QuestionCheckboxModel>survey.getQuestionByName("q2");
    q1.renderedValue = ["banana"];
    expect(q2.isOtherSelected, "q2 doesn't select the other item").toBe(false);
    expect(survey.data, "survey data is not modified").toEqual({ val: ["banana"] });
    q2.renderedValue = ["banana", "milk"];
    expect(q1.renderedValue, "q1 rendered value").toEqual(["banana", "milk"]);
    expect(q1.isOtherSelected, "q1 doesn't have the other item").toBe(false);
    expect(survey.data, "survey data, #2").toEqual({ val: ["banana", "milk"] });
  });
  test("Questions with the same valueName: an unknown value is still the 'other' value, Bug#11746", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "checkbox", name: "q1", valueName: "val", choices: ["apple", "banana"] },
        { type: "tagbox", name: "q2", valueName: "val", choices: ["milk", "eggs"], showOtherItem: true }
      ]
    });
    const q2 = <QuestionTagboxModel>survey.getQuestionByName("q2");
    survey.setValue("val", ["apple", "unknown"]);
    expect(q2.isOtherSelected, "q2 selects the other item").toBe(true);
    expect(q2.otherValue, "q2 other value").toEqual("unknown");
    expect(q2.renderedValue, "q2 rendered value").toEqual(["apple", "other"]);
    expect(survey.data, "survey data").toEqual({ val: ["apple", "other"], "val-Comment": "unknown" });
  });
  test("Questions with the same valueName: showOtherItem in several questions shares the other value, Bug#11746", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "checkbox", name: "q1", valueName: "val", choices: ["apple", "banana"], showOtherItem: true },
        { type: "tagbox", name: "q2", valueName: "val", choices: ["milk", "eggs"], showOtherItem: true }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const q2 = <QuestionTagboxModel>survey.getQuestionByName("q2");
    q1.renderedValue = ["apple", "other"];
    q1.otherValue = "abc";
    expect(q1.isOtherSelected, "q1 selects the other item").toBe(true);
    expect(q2.isOtherSelected, "q2 selects the other item").toBe(true);
    expect(q2.otherValue, "q2 shares the other value").toEqual("abc");
    expect(q2.renderedValue, "q2 rendered value").toEqual(["apple", "other"]);
    q2.otherValue = "edf";
    expect(q1.otherValue, "q1 shares the modified other value").toEqual("edf");
    expect(survey.data, "survey data").toEqual({ val: ["apple", "other"], "val-Comment": "edf" });
  });
  test("Questions with the same valueName, storeOthersAsComment: false, Bug#11746", () => {
    const survey = new SurveyModel({
      storeOthersAsComment: false,
      elements: [
        { type: "checkbox", name: "q1", valueName: "val", choices: ["apple", "banana"] },
        { type: "tagbox", name: "q2", valueName: "val", choices: ["milk", "eggs"], showOtherItem: true }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    const q2 = <QuestionTagboxModel>survey.getQuestionByName("q2");
    q1.renderedValue = ["apple"];
    expect(q2.isOtherSelected, "q2 doesn't select the other item").toBe(false);
    expect(q2.renderedValue, "q2 rendered value").toEqual(["apple"]);
    expect(survey.data, "survey data").toEqual({ val: ["apple"] });
    q2.renderedValue = ["apple", "milk", "other"];
    q2.otherValue = "abc";
    expect(q2.isOtherSelected, "q2 selects the other item").toBe(true);
    expect(survey.data, "survey data, #2").toEqual({ val: ["apple", "milk", "abc"] });
    expect(q1.renderedValue, "q1 rendered value").toEqual(["apple", "milk", "abc"]);
  });
  test("Questions with the same valueName: load the survey data, Bug#11746", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "checkbox", name: "q1", valueName: "val", choices: ["apple", "banana"] },
        { type: "tagbox", name: "q2", valueName: "val", choices: ["milk", "eggs"] },
        { type: "checkbox", name: "q3", valueName: "val", choices: ["water", "juice"], showOtherItem: true }
      ]
    });
    const q3 = <QuestionCheckboxModel>survey.getQuestionByName("q3");
    survey.data = { val: ["apple", "eggs", "water"] };
    expect(q3.isOtherSelected, "q3 doesn't select the other item").toBe(false);
    expect(q3.renderedValue, "q3 rendered value").toEqual(["apple", "eggs", "water"]);
    expect(survey.data, "survey data is not modified").toEqual({ val: ["apple", "eggs", "water"] });
  });
  test("Clear non-existent defaultValue values on changing choices in the design mode, Bug#11800", () => {
    const survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON({
      elements: [
        { type: "radiogroup", name: "q1", choices: ["item1", "item2", "item3"], defaultValue: "item2" },
        { type: "checkbox", name: "q2", choices: ["item1", "item2", "item3"], defaultValue: ["item1", "item3"] },
        { type: "dropdown", name: "q3", choices: ["item1", "item2"], defaultValue: "item1" }
      ]
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    const q2 = <QuestionCheckboxModel>survey.getQuestionByName("q2");
    const q3 = <QuestionDropdownModel>survey.getQuestionByName("q3");
    //defaultValue is not modified on loading
    expect(q1.defaultValue, "radiogroup defaultValue on load").toBe("item2");
    expect(q2.defaultValue, "checkbox defaultValue on load").toEqual(["item1", "item3"]);
    expect(q3.defaultValue, "dropdown defaultValue on load").toBe("item1");
    //delete a choice that is not used in defaultValue
    q1.choices.splice(0, 1);
    expect(q1.defaultValue, "radiogroup defaultValue is not changed").toBe("item2");
    //delete the choice that is used in defaultValue
    q1.choices.splice(0, 1);
    expect(q1.defaultValue, "radiogroup defaultValue is cleared").toBe(undefined);
    expect(q1.toJSON(), "radiogroup JSON has no defaultValue").toEqual({ name: "q1", choices: ["item3"] });
    //checkbox: non-existent values are removed from the defaultValue array
    q2.choices.splice(2, 1);
    expect(q2.defaultValue, "checkbox keeps existing defaultValue values").toEqual(["item1"]);
    //checkbox: defaultValue becomes an empty array, so it is set to undefined
    q2.choices = ["item2", "item3"];
    expect(q2.defaultValue, "checkbox defaultValue becomes undefined").toBe(undefined);
    expect(q2.toJSON(), "checkbox JSON has no defaultValue").toEqual({ name: "q2", choices: ["item2", "item3"] });
    //dropdown: the choices array is replaced with a new one
    q3.choices = ["item2", "item3"];
    expect(q3.defaultValue, "dropdown defaultValue is cleared").toBe(undefined);
    expect(q3.toJSON(), "dropdown JSON has no defaultValue").toEqual({ name: "q3", choices: ["item2", "item3"] });
  });
  test("Do not clear defaultValue for special choices on changing choices in the design mode, Bug#11800", () => {
    const survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON({
      elements: [
        { type: "radiogroup", name: "q1", choices: ["item1", "item2"], showNoneItem: true, defaultValue: "none" },
        { type: "checkbox", name: "q2", choices: ["item1", "item2"], showOtherItem: true, defaultValue: ["other"] }
      ]
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    const q2 = <QuestionCheckboxModel>survey.getQuestionByName("q2");
    q1.choices.splice(0, 1);
    q2.choices.splice(0, 1);
    //special choices are not a part of the choices array, defaultValue is preserved
    expect(q1.defaultValue, "defaultValue is preserved for the none item").toBe("none");
    expect(q2.defaultValue, "defaultValue is preserved for the other item").toEqual(["other"]);
    //the none item is hidden, so its value no longer exists
    q1.showNoneItem = false;
    expect(q1.defaultValue, "defaultValue is cleared for the hidden none item").toBe(undefined);
  });
  test("Clear non-existent defaultValue & correctAnswer values together, Bug#11800", () => {
    const survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON({
      elements: [
        { type: "checkbox", name: "q1", choices: ["item1", "item2", "item3"],
          defaultValue: ["item1", "item3"], correctAnswer: ["item2", "item3"] }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    q1.choices.splice(2, 1);
    expect(q1.defaultValue, "the deleted choice is removed from defaultValue").toEqual(["item1"]);
    expect(q1.correctAnswer, "the deleted choice is removed from correctAnswer").toEqual(["item2"]);
    q1.choices.splice(0, 1);
    expect(q1.defaultValue, "defaultValue is cleared, all its choices are deleted").toBe(undefined);
    expect(q1.correctAnswer, "correctAnswer is not changed, its choice exists").toEqual(["item2"]);
    expect(q1.toJSON(), "JSON has no defaultValue").toEqual({ name: "q1", correctAnswer: ["item2"], choices: ["item2"] });
  });
  test("Clear non-existent defaultValue values for numeric choices, Bug#11800", () => {
    const survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON({
      elements: [
        { type: "radiogroup", name: "q1", choices: [1, 2, 3], defaultValue: 2, correctAnswer: 3 }
      ]
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    q1.choices.splice(1, 1);
    expect(q1.defaultValue, "defaultValue is cleared, its choice is deleted").toBe(undefined);
    expect(q1.correctAnswer, "correctAnswer is not changed, its choice exists").toBe(3);
    expect(q1.toJSON(), "JSON has no defaultValue").toEqual({ name: "q1", correctAnswer: 3, choices: [1, 3] });
  });
  test("Clear non-existent defaultValue values for tagbox & imagepicker, Bug#11800", () => {
    const survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON({
      elements: [
        { type: "tagbox", name: "q1", choices: ["item1", "item2", "item3"], defaultValue: ["item1", "item3"] },
        { type: "imagepicker", name: "q2", multiSelect: true, choices: ["item1", "item2", "item3"],
          defaultValue: ["item1", "item3"], correctAnswer: ["item1", "item3"] },
        { type: "imagepicker", name: "q3", choices: ["item1", "item2"], defaultValue: "item1" }
      ]
    });
    const q1 = <QuestionTagboxModel>survey.getQuestionByName("q1");
    const q2 = <QuestionImagePickerModel>survey.getQuestionByName("q2");
    const q3 = <QuestionImagePickerModel>survey.getQuestionByName("q3");
    q1.choices.splice(2, 1);
    q2.choices.splice(2, 1);
    q3.choices.splice(0, 1);
    expect(q1.defaultValue, "tagbox keeps existing defaultValue values").toEqual(["item1"]);
    expect(q2.defaultValue, "imagepicker keeps existing defaultValue values").toEqual(["item1"]);
    expect(q2.correctAnswer, "imagepicker keeps existing correctAnswer values").toEqual(["item1"]);
    expect(q3.defaultValue, "imagepicker defaultValue is cleared").toBe(undefined);
  });
  test("Do not clear defaultValue & correctAnswer if all choices are deleted, Bug#11800", () => {
    const survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON({
      elements: [
        { type: "radiogroup", name: "q1", choices: ["item1"], defaultValue: "item1", correctAnswer: "item1" }
      ]
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    q1.choices.splice(0, 1);
    //the choices array is empty, the values are kept since the choices can be populated later
    expect(q1.defaultValue, "defaultValue is not changed").toBe("item1");
    expect(q1.correctAnswer, "correctAnswer is not changed").toBe("item1");
  });
  test("Clear non-existent defaultValue values in the run mode, Bug#11800", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "radiogroup", name: "q1", choices: ["item1", "item2"], defaultValue: "item1" },
        { type: "checkbox", name: "q2", choices: ["item1", "item2"], defaultValue: ["item1", "item2"] }
      ]
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    const q2 = <QuestionCheckboxModel>survey.getQuestionByName("q2");
    expect(q1.value, "the default value is assigned to the question").toBe("item1");
    q1.choices = ["item2", "item3"];
    q2.choices = ["item2", "item3"];
    expect(q1.defaultValue, "radiogroup defaultValue is cleared").toBe(undefined);
    expect(q2.defaultValue, "checkbox keeps existing defaultValue values").toEqual(["item2"]);
  });
  test("Clear defaultValue on removing a referenced choice even if defaultValueExpression is set, Bug#11800", () => {
    const survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON({
      elements: [
        { type: "radiogroup", name: "q1", choices: ["item1", "item2"], defaultValue: "item1", defaultValueExpression: "'item2'" }
      ]
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    q1.choices.splice(0, 1);
    expect(q1.defaultValue, "defaultValue references a removed choice and is cleared").toBeUndefined();
    expect(q1.defaultValueExpression, "defaultValueExpression is kept").toBe("'item2'");
  });
});
describe("Item conditions run only when a variable they use changed", () => {
  const visibleValues = (q: QuestionSelectBase): Array<any> => q.visibleChoices.map(c => c.value);
  test("A shared choicesVisibleIf gives each choice its own result", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "x" },
        { type: "text", name: "y" },
        { type: "radiogroup", name: "q", choices: [1, 2, 3], choicesVisibleIf: "{item} != {x}" }
      ]
    });
    const q = <QuestionSelectBase>survey.getQuestionByName("q");
    survey.setValue("x", 2);
    expect(visibleValues(q), "x = 2").toEqual([1, 3]);
    survey.setValue("y", 1);
    expect(visibleValues(q), "y = 1 changes nothing").toEqual([1, 3]);
    survey.setValue("x", 3);
    expect(visibleValues(q), "x = 3").toEqual([1, 2]);
  });
  test("onShowingChoiceItem gets the condition result when the choice does not run again", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "a" },
        { type: "text", name: "b" },
        { type: "radiogroup", name: "q", choices: [1, 2, { value: 3, visibleIf: "{a} = 1" }] }
      ]
    });
    survey.onShowingChoiceItem.add((sender, options) => {
      if (options.item.value === 3 && sender.getValue("b") === 1) {
        options.visible = false;
      }
    });
    const q = <QuestionSelectBase>survey.getQuestionByName("q");
    survey.setValue("a", 1);
    expect(visibleValues(q), "a = 1").toEqual([1, 2, 3]);
    survey.setValue("b", 1);
    expect(visibleValues(q), "b = 1, the event hides 3").toEqual([1, 2]);
    survey.setValue("b", 2);
    expect(visibleValues(q), "b = 2, the event shows 3 again").toEqual([1, 2, 3]);
  });
  test("A choice inside a dynamic panel follows {panel.a}", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "paneldynamic", name: "pd", panelCount: 1, templateElements: [
          { type: "text", name: "a" },
          { type: "radiogroup", name: "q", choices: [1, { value: 2, visibleIf: "{panel.a} = 1" }] }
        ] }
      ]
    });
    const panel = (<QuestionPanelDynamicModel>survey.getQuestionByName("pd")).panels[0];
    const q = <QuestionSelectBase>panel.getQuestionByName("q");
    expect(visibleValues(q), "start").toEqual([1]);
    panel.getQuestionByName("a").value = 1;
    expect(visibleValues(q), "panel a = 1").toEqual([1, 2]);
    panel.getQuestionByName("a").value = 2;
    expect(visibleValues(q), "panel a = 2").toEqual([1]);
  });
  test("A choice whose visibleIf changed runs the new expression on the next answer", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "a" },
        { type: "text", name: "b" },
        { type: "radiogroup", name: "q", choices: [1, { value: 2, visibleIf: "{a} = 1" }] }
      ]
    });
    const q = <QuestionSelectBase>survey.getQuestionByName("q");
    survey.setValue("a", 2);
    expect(visibleValues(q), "a = 2").toEqual([1]);
    q.choices[1].visibleIf = "{a} = 2";
    expect(visibleValues(q), "the new expression has not run yet").toEqual([1]);
    survey.setValue("b", 1);
    expect(visibleValues(q), "b = 1 runs the new expression").toEqual([1, 2]);
  });
  test("A choice enableIf follows {a} and keeps its result on an unrelated answer", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "a" },
        { type: "text", name: "b" },
        { type: "radiogroup", name: "q", choices: [1, { value: 2, enableIf: "{a} = 1" }] }
      ]
    });
    const q = <QuestionSelectBase>survey.getQuestionByName("q");
    expect(q.choices[1].isEnabled, "start").toBe(false);
    survey.setValue("a", 1);
    expect(q.choices[1].isEnabled, "a = 1").toBe(true);
    survey.setValue("b", 1);
    expect(q.choices[1].isEnabled, "b = 1").toBe(true);
  });
  test("A choice visibleIf does not run when no value it uses changed", () => {
    let callCount = 0;
    FunctionFactory.Instance.register("countCalls", (params: any[]): boolean => {
      callCount++;
      return params[0] === 1;
    });
    try {
      const survey = new SurveyModel({
        elements: [
          { type: "text", name: "a" },
          { type: "text", name: "b" },
          { type: "radiogroup", name: "q", choices: [1, { value: 2, visibleIf: "countCalls({a})" }] }
        ]
      });
      const q = <QuestionSelectBase>survey.getQuestionByName("q");
      expect(visibleValues(q), "start").toEqual([1]);
      callCount = 0;
      survey.setValue("b", 1);
      expect(callCount, "b = 1 does not run it").toBe(0);
      survey.setValue("a", 1);
      expect(callCount, "a = 1 runs it once").toBe(1);
      expect(visibleValues(q), "a = 1 shows the choice").toEqual([1, 2]);
    } finally {
      FunctionFactory.Instance.unregister("countCalls");
    }
  });
  test("A function that reads another value itself keeps the choice's old result when only that value changed (it ran on every answer before)", () => {
    FunctionFactory.Instance.register("readOther", function (this: any, params: any[]): boolean {
      return this.survey.getValue("other") === 1;
    });
    try {
      const survey = new SurveyModel({
        elements: [
          { type: "text", name: "a" },
          { type: "text", name: "other" },
          { type: "radiogroup", name: "q", choices: [1, { value: 2, visibleIf: "readOther({a})" }] }
        ]
      });
      const q = <QuestionSelectBase>survey.getQuestionByName("q");
      expect(visibleValues(q), "start").toEqual([1]);
      survey.setValue("other", 1);
      expect(visibleValues(q), "other = 1: the function's parameter did not change").toEqual([1]);
      survey.setValue("a", 5);
      expect(visibleValues(q), "a = 5 runs it").toEqual([1, 2]);
    } finally {
      FunctionFactory.Instance.unregister("readOther");
    }
  });
  test("A choice renamed in place runs {item} with its new value", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "x" },
        { type: "text", name: "y" },
        { type: "radiogroup", name: "q", choices: [1, 2, 3], choicesVisibleIf: "{item} != {x}" }
      ]
    });
    const q = <QuestionSelectBase>survey.getQuestionByName("q");
    survey.setValue("x", 2);
    expect(visibleValues(q), "x = 2").toEqual([1, 3]);
    q.choices[1].value = 5;
    survey.setValue("y", 1);
    expect(visibleValues(q), "y = 1 runs the renamed choice").toEqual([1, 5, 3]);
  });
  test("A choice visibleIf with a parameterless function runs on every answer", () => {
    let flag = false;
    FunctionFactory.Instance.register("readFlag", (): boolean => flag);
    try {
      const survey = new SurveyModel({
        elements: [
          { type: "text", name: "b" },
          { type: "radiogroup", name: "q", choices: [1, { value: 2, visibleIf: "readFlag()" }] }
        ]
      });
      const q = <QuestionSelectBase>survey.getQuestionByName("q");
      expect(visibleValues(q), "start").toEqual([1]);
      flag = true;
      survey.setValue("b", 1);
      expect(visibleValues(q), "b = 1").toEqual([1, 2]);
    } finally {
      FunctionFactory.Instance.unregister("readFlag");
    }
  });
  test("A choice visibleIf with an element property runs on every answer", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "c" },
        { type: "text", name: "a", visibleIf: "{c} = 1" },
        { type: "radiogroup", name: "q", choices: [1, { value: 2, visibleIf: "{$a.isVisible} = true" }] }
      ]
    });
    const q = <QuestionSelectBase>survey.getQuestionByName("q");
    expect(visibleValues(q), "start").toEqual([1]);
    survey.setValue("c", 1);
    expect(visibleValues(q), "c = 1 shows a").toEqual([1, 2]);
  });
  test("A choice visibleIf with {correctanswers} follows the quiz answer", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "quiz", correctAnswer: 1 },
        { type: "radiogroup", name: "q", choices: [1, { value: 2, visibleIf: "{correctanswers} = 1" }] }
      ]
    });
    const q = <QuestionSelectBase>survey.getQuestionByName("q");
    expect(visibleValues(q), "start").toEqual([1]);
    survey.setValue("quiz", 1);
    expect(visibleValues(q), "a correct answer").toEqual([1, 2]);
  });
  test("A choice visibleIf runs again with an onExpressionRunning subscriber, runExpressions() and survey.data", () => {
    FunctionFactory.Instance.register("readOther", function (this: any, params: any[]): boolean {
      return this.survey.getValue("other") === 1;
    });
    try {
      const json = {
        elements: [
          { type: "text", name: "a" },
          { type: "text", name: "other" },
          { type: "radiogroup", name: "q", choices: [1, { value: 2, visibleIf: "readOther({a})" }] }
        ]
      };
      let survey = new SurveyModel(json);
      let q = <QuestionSelectBase>survey.getQuestionByName("q");
      survey.onExpressionRunning.add(() => {});
      survey.setValue("other", 1);
      expect(visibleValues(q), "an onExpressionRunning subscriber").toEqual([1, 2]);

      survey = new SurveyModel(json);
      q = <QuestionSelectBase>survey.getQuestionByName("q");
      survey.setValue("other", 1);
      survey.runExpressions();
      expect(visibleValues(q), "runExpressions()").toEqual([1, 2]);

      survey = new SurveyModel(json);
      q = <QuestionSelectBase>survey.getQuestionByName("q");
      survey.data = { other: 1 };
      expect(visibleValues(q), "survey.data").toEqual([1, 2]);
    } finally {
      FunctionFactory.Instance.unregister("readOther");
    }
  });
  test("Rating values and image map areas follow {a} and do not run on an unrelated answer", () => {
    let callCount = 0;
    FunctionFactory.Instance.register("countCalls", (params: any[]): boolean => {
      callCount++;
      return params[0] === 1;
    });
    try {
      const survey = new SurveyModel({
        elements: [
          { type: "text", name: "a" },
          { type: "text", name: "b" },
          { type: "rating", name: "r", rateValues: [1, 2, { value: 3, visibleIf: "countCalls({a})" }] },
          { type: "imagemap", name: "im", areas: [{ value: "v1" }, { value: "v2", visibleIf: "countCalls({a})" }] }
        ]
      });
      const r = <any>survey.getQuestionByName("r");
      const im = <any>survey.getQuestionByName("im");
      expect(r.rateValues[2].isVisible, "rating, start").toBe(false);
      expect(im.areas[1].isVisible, "image map, start").toBe(false);
      callCount = 0;
      survey.setValue("b", 1);
      expect(callCount, "b = 1 runs neither").toBe(0);
      survey.setValue("a", 1);
      expect(callCount, "a = 1 runs both").toBe(2);
      expect(r.rateValues[2].isVisible, "rating, a = 1").toBe(true);
      expect(im.areas[1].isVisible, "image map, a = 1").toBe(true);
      survey.setValue("a", 2);
      expect(r.rateValues[2].isVisible, "rating, a = 2").toBe(false);
      expect(im.areas[1].isVisible, "image map, a = 2").toBe(false);
    } finally {
      FunctionFactory.Instance.unregister("countCalls");
    }
  });
  test("A choice that reads a path under a cleared value runs again", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "matrix", name: "m", rows: ["r1"], columns: ["c1", "c2"] },
        { type: "checkbox", name: "q", choices: [1, { value: 2, visibleIf: "{m.r1} = 'c1'" }] },
        { type: "text", name: "e", visibleIf: "{m.r1} = 'c1'" }
      ]
    });
    const q = <QuestionSelectBase>survey.getQuestionByName("q");
    const m = survey.getQuestionByName("m");
    const e = survey.getQuestionByName("e");
    m.value = { r1: "c1" };
    expect(visibleValues(q), "m.r1 = c1").toEqual([1, 2]);
    expect(e.isVisible, "the question, m.r1 = c1").toBe(true);
    m.clearValue();
    expect(visibleValues(q), "m cleared").toEqual([1]);
    expect(e.isVisible, "the question keeps its result after the clear (the element rule)").toBe(true);
    m.value = { r1: "c1" };
    expect(visibleValues(q), "m.r1 = c1 again").toEqual([1, 2]);
  });
  test("defaultValueExpression with null as a function argument, Bug#12130", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "radiogroup", name: "gender", choices: ["male", "female"] },
        {
          type: "dropdown",
          name: "partnerGender",
          choices: ["male", "female"],
          defaultValueExpression: "iif({gender} = 'male', 'female', iif({gender} = 'female', 'male', null))"
        }
      ]
    });
    const q = survey.getQuestionByName("partnerGender");
    expect(q.isEmpty(), "#1 gender is empty").toBe(true);
    survey.setValue("gender", "male");
    expect(q.value, "#2 gender is male").toBe("female");
    survey.setValue("gender", "female");
    expect(q.value, "#3 gender is female").toBe("male");
  });
});

describe("Design mode: the visible choices are built on first read", () => {
  const json = {
    elements: [
      { type: "checkbox", name: "cb", choices: [1, 2], showSelectAllItem: true },
      { type: "radiogroup", name: "rg", choices: [1, 2], showNoneItem: true, showOtherItem: true },
      { type: "dropdown", name: "dd", choices: [1, 2] },
      { type: "ranking", name: "rk", choices: [1, 2, 3] }
    ]
  };
  function loadInDesign(surveyJson: any): SurveyModel {
    const survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON(surveyJson);
    return survey;
  }
  function getQ(survey: SurveyModel, name: string): QuestionSelectBase {
    return <QuestionSelectBase>survey.getQuestionByName(name);
  }
  function getValues(items: Array<ItemValue>): Array<any> {
    return items.map(item => item.value);
  }
  function spyItemCreation(): { builtIn: any, itemValue: any, builtInCount: (type: string) => number, newItemCount: (type: string) => number, restore: () => void } {
    const builtIn = vi.spyOn(QuestionSelectBase.prototype as any, "createBuiltInItem");
    const itemValue = vi.spyOn(QuestionSelectBase.prototype as any, "createItemValue");
    return {
      builtIn, itemValue,
      builtInCount: (type: string): number => builtIn.mock.contexts.filter((ctx: any) => ctx.getType() === type).length,
      newItemCount: (type: string): number => itemValue.mock.calls.filter((args: Array<any>, index: number) =>
        args[0] === "newitem" && (<any>itemValue.mock.contexts[index]).getType() === type).length,
      restore: (): void => { builtIn.mockRestore(); itemValue.mockRestore(); }
    };
  }
  const expectedLists: any = {
    cb: {
      visible: [["", "Select All", true], [1, "1", true], [2, "2", true], ["newitem", "newitem", true], ["none", "None", true], ["other", "Other (describe)", true]],
      head: [""], foot: ["newitem", "none", "other"]
    },
    rg: {
      visible: [[1, "1", true], [2, "2", true], ["newitem", "newitem", true], ["none", "None", true], ["other", "Other (describe)", true]],
      head: [], foot: ["newitem", "none", "other"]
    },
    dd: {
      visible: [[1, "1", true], [2, "2", true], ["newitem", "newitem", true], ["none", "None", true], ["other", "Other (describe)", true]],
      head: [], foot: ["newitem", "none", "other"]
    },
    rk: {
      visible: [[1, "1", true], [2, "2", true], [3, "3", true], ["newitem", "newitem", true]],
      head: [], foot: ["newitem"]
    }
  };

  test("No placeholder item is created by a design-mode load", () => {
    const spies = spyItemCreation();
    try {
      loadInDesign(json);
      ["checkbox", "radiogroup", "dropdown"].forEach(type => {
        expect(spies.newItemCount(type), type + ": the new item is not created").toBe(0);
        expect(spies.builtInCount(type), type + ": no built-in item is created").toBe(0);
      });
      expect(spies.newItemCount("ranking"), "ranking builds its list at load").toBe(1);
      expect(spies.builtInCount("ranking"), "ranking has no built-in items").toBe(0);
    } finally {
      spies.restore();
    }
  });
  ["visibleChoices", "renderedChoices", "newItem", "headItems", "footItems"].forEach(firstRead => {
    test("The first read of " + firstRead + " builds the same lists as a load that builds them", () => {
      const survey = loadInDesign(json);
      ["cb", "rg", "dd", "rk"].forEach(name => {
        const q = getQ(survey, name);
        const expected = expectedLists[name];
        const res = (<any>q)[firstRead];
        if (firstRead === "newItem") {
          expect(res.value, name + ": the first read of newItem").toBe("newitem");
        } else if (firstRead === "headItems") {
          expect(getValues(res), name + ": the first read of headItems").toEqual(expected.head);
        } else if (firstRead === "footItems") {
          expect(getValues(res), name + ": the first read of footItems").toEqual(expected.foot);
        } else {
          expect(getValues(res), name + ": the first read of " + firstRead).toEqual(expected.visible.map((item: Array<any>) => item[0]));
        }
        expect(q.visibleChoices.map(item => [item.value, item.text, item.isVisible]), name + ": visibleChoices").toEqual(expected.visible);
        expect(getValues(q.renderedChoices), name + ": renderedChoices").toEqual(expected.visible.map((item: Array<any>) => item[0]));
        expect(getValues(q.headItems), name + ": headItems").toEqual(expected.head);
        expect(getValues(q.footItems), name + ": footItems").toEqual(expected.foot);
        expect(q.newItem.value, name + ": newItem").toBe("newitem");
      });
    });
  });
  test("The carry-forward type is set by a design-mode load", () => {
    const survey = loadInDesign({
      elements: [
        { type: "checkbox", name: "src", choices: [1, 2] },
        { type: "matrixdynamic", name: "md", columns: [{ name: "col1" }] },
        { type: "checkbox", name: "cf1", choicesFromQuestion: "src" },
        { type: "checkbox", name: "cf2", choicesFromQuestion: "md", choiceValuesFromQuestion: "col1" }
      ]
    });
    const cf1 = getQ(survey, "cf1");
    const cf2 = getQ(survey, "cf2");
    expect(cf1.carryForwardQuestionType, "cf1, select source").toBe("select");
    expect(cf2.carryForwardQuestionType, "cf2, array source").toBe("array");
    expect(cf1.isPropertyVisible("choicesFromQuestionMode"), "cf1: choicesFromQuestionMode is visible").toBe(true);
    expect(cf1.isPropertyVisible("choiceValuesFromQuestion"), "cf1: choiceValuesFromQuestion is hidden").toBe(false);
    expect(cf2.isPropertyVisible("choiceValuesFromQuestion"), "cf2: choiceValuesFromQuestion is visible").toBe(true);
    expect(cf2.isPropertyVisible("choiceTextsFromQuestion"), "cf2: choiceTextsFromQuestion is visible").toBe(true);
    expect(getValues(cf1.visibleChoices), "cf1: visibleChoices").toEqual(["", "none", "other"]);
    expect(getValues(cf2.visibleChoices), "cf2: visibleChoices").toEqual(["", "none", "other"]);
  });
  test("The stored isVisible is set by the first read after a design-mode load", () => {
    const survey = loadInDesign({ elements: [{ type: "panel", name: "p", elements: [{ type: "checkbox", name: "q", choices: [1, 2] }] }] });
    const q = getQ(survey, "q");
    // Like text, rating and matrix questions, which store no isVisible at load either
    expect(q.getPropertyValue("isVisible"), "not stored after load").toBeUndefined();
    let changes = 0;
    q.registerFunctionOnPropertyValueChanged("isVisible", () => { changes ++; }, "test");
    expect(getValues(q.visibleChoices), "the first read").toEqual(["", 1, 2, "newitem", "none", "other"]);
    expect(q.getPropertyValue("isVisible"), "stored by the first read").toBe(true);
    expect(changes, "one isVisible change").toBe(1);
    expect(q.visibleChoices.length, "the second read").toBe(6);
    expect(changes, "no change on the second read").toBe(1);
  });
  test("selectAllItem.isEnabled after the first read, design mode", () => {
    const survey = loadInDesign({
      elements: [
        { type: "checkbox", name: "a", showSelectAllItem: true },
        { type: "checkbox", name: "b", choices: [1, 2, 3], maxSelectedChoices: 2, showSelectAllItem: true }
      ]
    });
    const a = <QuestionCheckboxModel>survey.getQuestionByName("a");
    const b = <QuestionCheckboxModel>survey.getQuestionByName("b");
    expect(getValues(a.visibleChoices), "a: visibleChoices").toEqual(["", "newitem", "none", "other"]);
    expect(a.selectAllItem.isEnabled, "a: no choices").toBe(false);
    expect(b.visibleChoices.length, "b: visibleChoices").toBe(7);
    expect(b.selectAllItem.isEnabled, "b: maxSelectedChoices is less than the choices").toBe(false);
  });
  test("Design mode switched off before the first read gives the runtime list", () => {
    const survey = loadInDesign({ elements: [{ type: "checkbox", name: "q", choices: [1, 2], showSelectAllItem: true }] });
    survey.setDesignMode(false);
    const q = getQ(survey, "q");
    expect(getValues(q.visibleChoices), "no placeholder items").toEqual(["", 1, 2]);
  });
  test("Toggle showSelectAllItem, showNoneItem and showOtherItem after a design-mode load", () => {
    const survey = loadInDesign(json);
    const cb = <QuestionCheckboxModel>getQ(survey, "cb");
    const rg = getQ(survey, "rg");
    cb.showSelectAllItem = false;
    rg.showNoneItem = false;
    rg.showOtherItem = false;
    expect(getValues(cb.visibleChoices), "cb, before the first read").toEqual(["", 1, 2, "newitem", "none", "other"]);
    expect(getValues(rg.visibleChoices), "rg, before the first read").toEqual([1, 2, "newitem", "none", "other"]);
    cb.showSelectAllItem = true;
    rg.showNoneItem = true;
    rg.showOtherItem = true;
    expect(getValues(cb.visibleChoices), "cb, after the first read").toEqual(["", 1, 2, "newitem", "none", "other"]);
    expect(getValues(rg.visibleChoices), "rg, after the first read").toEqual([1, 2, "newitem", "none", "other"]);
  });
  test("setCanShowOptionItemCallback before the first read, design mode", () => {
    const survey = loadInDesign(json);
    const cb = <QuestionCheckboxModel>getQ(survey, "cb");
    const rg = getQ(survey, "rg");
    const callback = (item: ItemValue): boolean => item.value === "newitem";
    cb.setCanShowOptionItemCallback(callback);
    rg.setCanShowOptionItemCallback(callback);
    expect(getValues(cb.visibleChoices), "cb follows the callback").toEqual(["", 1, 2, "newitem"]);
    expect(getValues(rg.visibleChoices), "rg follows the callback").toEqual([1, 2, "newitem", "none", "other"]);
    expect(getValues(cb.headItems), "cb: headItems").toEqual([""]);
    expect(getValues(cb.footItems), "cb: footItems").toEqual(["newitem"]);
    cb.showSelectAllItem = false;
    rg.showNoneItem = false;
    expect(getValues(cb.visibleChoices), "cb, showSelectAllItem is off").toEqual([1, 2, "newitem"]);
    expect(getValues(rg.visibleChoices), "rg, showNoneItem is off").toEqual([1, 2, "newitem", "other"]);
  });
  test("Change choices after a design-mode load", () => {
    const survey = loadInDesign(json);
    const cb = getQ(survey, "cb");
    cb.choices = [3, 4];
    expect(getValues(cb.visibleChoices), "before the first read").toEqual(["", 3, 4, "newitem", "none", "other"]);
    cb.choices = [5];
    expect(getValues(cb.visibleChoices), "after the first read").toEqual(["", 5, "newitem", "none", "other"]);
  });
  test("selectAllText before any read, design mode", () => {
    const survey = loadInDesign(json);
    const cb = <QuestionCheckboxModel>getQ(survey, "cb");
    expect(cb.selectAllText).toBe("Select All");
  });
  test("A question added to a loaded design-mode survey builds its visible choices", () => {
    const survey = loadInDesign(json);
    const added = <QuestionSelectBase>survey.pages[0].addNewQuestion("checkbox", "added");
    expect(getValues(added.visibleChoices), "addNewQuestion").toEqual(["", "item1", "item2", "item3", "newitem", "none", "other"]);
    expect(added.newItem.value, "addNewQuestion: newItem").toBe("newitem");
    const standalone = new QuestionCheckboxModel("standalone");
    standalone.choices = [1, 2];
    standalone.showSelectAllItem = true;
    survey.pages[0].addElement(standalone);
    expect(getValues(standalone.visibleChoices), "a question created standalone").toEqual(["", 1, 2, "newitem", "none", "other"]);
    expect(standalone.newItem.value, "a question created standalone: newItem").toBe("newitem");
  });
  test("A runtime load builds the visible choices at load", () => {
    const spies = spyItemCreation();
    let survey: SurveyModel;
    try {
      survey = new SurveyModel(json);
      expect(spies.builtIn.mock.calls.length, "Select All, None and Other").toBe(3);
    } finally {
      spies.restore();
    }
    expect(getValues(getQ(survey, "cb").getPropertyValue("visibleChoices")), "cb").toEqual(["", 1, 2]);
    expect(getValues(getQ(survey, "rg").getPropertyValue("visibleChoices")), "rg").toEqual([1, 2, "none", "other"]);
    expect(getValues(getQ(survey, "dd").getPropertyValue("visibleChoices")), "dd").toEqual([1, 2]);
    expect(getValues(getQ(survey, "rk").getPropertyValue("visibleChoices")), "rk").toEqual([1, 2, 3]);
  });
  test("A design-mode ranking keeps its defaultValue after load", () => {
    const survey = loadInDesign({ elements: [{ type: "ranking", name: "rk", choices: [1, 2, 3], defaultValue: [3, 1] }] });
    const rk = getQ(survey, "rk");
    expect(rk.defaultValue, "synchronized with the choices at load").toEqual([3, 1, 2]);
    expect(getValues(rk.getPropertyValue("visibleChoices")), "built at load").toEqual([1, 2, 3, "newitem"]);
  });
  test("A build started by a direct updateVisibleChoices call is not made again on the next read, design mode", () => {
    const survey = loadInDesign({
      pages: [
        { name: "p1", elements: [{ type: "checkbox", name: "q", choices: [1, 2] }] },
        { name: "p2", elements: [{ type: "text", name: "t" }] }
      ]
    });
    const q = getQ(survey, "q");
    const spy = vi.spyOn(QuestionSelectBase.prototype as any, "onVisibleChoicesChanged");
    try {
      // setSurveyImpl calls updateVisibleChoices in design mode
      survey.pages[1].addElement(q);
      const callsAfterMove = spy.mock.calls.length;
      expect(getValues(q.visibleChoices), "the list after the move").toEqual(["", 1, 2, "newitem", "none", "other"]);
      expect(getValues(q.renderedChoices), "renderedChoices after the move").toEqual(["", 1, 2, "newitem", "none", "other"]);
      expect(spy.mock.calls.length, "the reads do not build again").toBe(callsAfterMove);
    } finally {
      spy.mockRestore();
    }
  });
});
describe("choicesFromQuestion, mode selected: the display value of a copied Other, Bug#12246", () => {
  const createSurvey = (copy: any): SurveyModel => new SurveyModel({ elements: [
    { type: "checkbox", name: "langs", choices: ["English", "French"], showOtherItem: true, otherText: "Other (describe)" },
    Object.assign({ name: "first", choicesFromQuestion: "langs", choicesFromQuestionMode: "selected" }, copy),
    { type: "html", name: "say", html: "<p>{first}</p>" }
  ] });
  const fillSource = (survey: SurveyModel): void => {
    survey.setValue("langs", ["English", "other"]);
    survey.setComment("langs", "Breton");
  };
  for (const type of ["radiogroup", "dropdown"]) {
    test(type + ": the copied Other shows the typed text in displayValue, getPlainData and text piping", () => {
      const survey = createSurvey({ type: type });
      fillSource(survey);
      survey.setValue("first", "other");
      const first = <QuestionSelectBase>survey.getQuestionByName("first");
      expect(first.visibleChoices.map(item => item.value + ":" + item.text), "the copied choices").toEqual(["English:English", "other:Breton"]);
      expect(first.displayValue, "displayValue").toBe("Breton");
      expect(first.getDisplayValue(true, undefined, true), "displayValue, read-only").toBe("Breton");
      expect(survey.getPlainData().filter(d => d.name === "first")[0].displayValue, "getPlainData").toBe("Breton");
      expect((<any>survey.getQuestionByName("say")).locHtml.renderedHtml, "text piping").toBe("<p>Breton</p>");
      survey.setValue("first", "English");
      expect(first.displayValue, "a regular copied choice").toBe("English");
    });
  }
  for (const type of ["checkbox", "tagbox"]) {
    test(type + ": the copied Other shows the typed text in displayValue and getPlainData", () => {
      const survey = createSurvey({ type: type });
      fillSource(survey);
      survey.setValue("first", ["English", "other"]);
      const first = <QuestionSelectBase>survey.getQuestionByName("first");
      expect(first.displayValue, "displayValue").toBe("English, Breton");
      expect(first.getDisplayValue(true, ["other"]), "displayValue of another value").toBe("Breton");
      expect(survey.getPlainData().filter(d => d.name === "first")[0].displayValue, "getPlainData").toBe("English, Breton");
    });
  }
  test("The copying question shows its own Other: its display value is still its own Other", () => {
    const survey = createSurvey({ type: "radiogroup", showOtherItem: true, otherText: "Something else" });
    fillSource(survey);
    const first = <QuestionSelectBase>survey.getQuestionByName("first");
    expect(first.visibleChoices.map(item => item.value), "the source's Other is not copied").toEqual(["English", "other"]);
    first.value = "other";
    expect(first.displayValue, "no text typed").toBe("Something else");
    first.comment = "Welsh";
    expect(first.displayValue, "the text typed in this question").toBe("Welsh");
  });
  test("A regular choice with the value 'other' and no showOtherItem: the display value is the choice's text", () => {
    const survey = new SurveyModel({ elements: [{ type: "radiogroup", name: "q", choices: ["a", { value: "other", text: "Something else" }] }] });
    survey.setValue("q", "other");
    expect(survey.getQuestionByName("q").displayValue, "displayValue").toBe("Something else");
  });
});
describe("choicesFromQuestion with a select source: the copied choices", () => {
  const values = (q: QuestionSelectBase): Array<any> => q.visibleChoices.map(item => item.value);
  const texts = (q: QuestionSelectBase): Array<string> => q.visibleChoices.map(item => item.text);
  const createSurvey = (dst: any, src?: any): SurveyModel => new SurveyModel({ elements: [
    Object.assign({ type: "checkbox", name: "src", choices: ["a", "b", "c", "d"] }, src),
    Object.assign({ type: "dropdown", name: "dst", choicesFromQuestion: "src" }, dst),
    { type: "text", name: "x" }
  ] });
  const countCopies = (q: QuestionSelectBase, run: () => void): number => {
    const spy = vi.spyOn(<any>q, "createItemValue");
    run();
    const res = spy.mock.calls.length;
    spy.mockRestore();
    return res;
  };
  test("are copied once while the source is the same", () => {
    const survey = createSurvey({});
    const dst = <QuestionSelectBase>survey.getQuestionByName("dst");
    expect(values(dst), "#1").toEqual(["a", "b", "c", "d"]);
    const before = dst.visibleChoices.slice();
    expect(countCopies(dst, () => {
      survey.runExpressions();
      survey.setValue("x", 1);
      survey.runExpressions();
      dst.value = "b";
      expect(dst.selectedItem.value, "#2").toBe("b");
      expect((<any>dst).activeChoices.length, "#2: activeChoices").toBe(4);
    }), "no new copies").toBe(0);
    expect(dst.visibleChoices.every((item, index) => item === before[index]), "#3: the same items").toBe(true);
  });
  test("follow the source's choices", () => {
    const survey = createSurvey({}, { choicesVisibleIf: "{item} != {x}" });
    const src = <QuestionSelectBase>survey.getQuestionByName("src");
    const dst = <QuestionSelectBase>survey.getQuestionByName("dst");
    src.choices = ["a", "b", "c"];
    expect(values(dst), "#1: choices replaced").toEqual(["a", "b", "c"]);
    src.choices.push(new ItemValue("e"));
    expect(values(dst), "#2: an item added").toEqual(["a", "b", "c", "e"]);
    survey.setValue("x", "b");
    expect(values(dst), "#3: an item hidden by choicesVisibleIf").toEqual(["a", "c", "e"]);
    src.choicesOrder = "desc";
    expect(values(dst), "#4: choicesOrder").toEqual(["e", "c", "a"]);
    src.choicesOrder = "none";
    src.choices[0].value = "z";
    survey.runExpressions();
    expect(values(dst), "#5: an item value edited in place").toEqual(["z", "c", "e"]);
  });
  test("follow a source with random order after the random seed changes", () => {
    const survey = createSurvey({}, { choices: ["a", "b", "c", "d", "e", "f", "g", "h"], choicesOrder: "random" });
    const src = <QuestionSelectBase>survey.getQuestionByName("src");
    const dst = <QuestionSelectBase>survey.getQuestionByName("dst");
    expect(values(dst), "#1").toEqual(values(src));
    const order = values(src);
    let seed = 1;
    while(seed < 100 && JSON.stringify(values(src)) === JSON.stringify(order)) {
      survey.randomSeed = seed++;
    }
    expect(values(src), "#2: the source order changed").not.toEqual(order);
    survey.runExpressions();
    expect(values(dst), "#3").toEqual(values(src));
  });
  test("follow the source's value in selected and unselected mode", () => {
    const survey = createSurvey({ choicesFromQuestionMode: "selected" }, { showOtherItem: true });
    const src = <QuestionSelectBase>survey.getQuestionByName("src");
    const dst = <QuestionSelectBase>survey.getQuestionByName("dst");
    expect(values(dst), "#1").toEqual([]);
    src.value = ["a", "c"];
    expect(values(dst), "#2: select").toEqual(["a", "c"]);
    src.value = ["c"];
    expect(values(dst), "#3: unselect").toEqual(["c"]);
    src.value = ["c", "other"];
    src.otherValue = "text1";
    expect(texts(dst), "#4: other").toEqual(["c", "text1"]);
    src.otherValue = "text2";
    expect(texts(dst), "#5: other text changed").toEqual(["c", "text2"]);
    dst.choicesFromQuestionMode = "unselected";
    expect(values(dst), "#6: unselected").toEqual(["a", "b", "d"]);
    src.clearValue();
    expect(values(dst), "#7: clear").toEqual(["a", "b", "c", "d"]);
    dst.choicesFromQuestionMode = "all";
    expect(values(dst), "#8: all").toEqual(["a", "b", "c", "d"]);
  });
  test("follow a switch to another source", () => {
    const survey = new SurveyModel({ elements: [
      { type: "dropdown", name: "src1", choices: ["a", "b"] },
      { type: "dropdown", name: "src2", choices: ["c", "d", "e"] },
      { type: "dropdown", name: "dst", choicesFromQuestion: "src1" }
    ] });
    const dst = <QuestionSelectBase>survey.getQuestionByName("dst");
    expect(values(dst), "#1").toEqual(["a", "b"]);
    dst.choicesFromQuestion = "src2";
    expect(values(dst), "#2").toEqual(["c", "d", "e"]);
    dst.choicesFromQuestion = "src1";
    expect(values(dst), "#3").toEqual(["a", "b"]);
    dst.choicesFromQuestion = "";
    expect(values(dst), "#4").toEqual([]);
  });
  test("a chain of copies follows the first source", () => {
    const survey = new SurveyModel({ elements: [
      { type: "dropdown", name: "src", choices: ["a", "b"] },
      { type: "dropdown", name: "mid", choicesFromQuestion: "src" },
      { type: "dropdown", name: "dst", choicesFromQuestion: "mid" }
    ] });
    const src = <QuestionSelectBase>survey.getQuestionByName("src");
    const dst = <QuestionSelectBase>survey.getQuestionByName("dst");
    expect(values(dst), "#1").toEqual(["a", "b"]);
    src.choices = ["c", "d", "e"];
    expect(values(dst), "#2").toEqual(["c", "d", "e"]);
  });
  test("the dependent's value is cleared when the source no longer has it, and other is kept", () => {
    const survey = new SurveyModel({ elements: [
      { type: "dropdown", name: "src", choices: ["a", "b", "c"] },
      { type: "dropdown", name: "dst", choicesFromQuestion: "src" },
      { type: "dropdown", name: "dst2", choicesFromQuestion: "src", showOtherItem: true }
    ] });
    const src = <QuestionSelectBase>survey.getQuestionByName("src");
    const dst = <QuestionSelectBase>survey.getQuestionByName("dst");
    const dst2 = <QuestionSelectBase>survey.getQuestionByName("dst2");
    dst.value = "c";
    dst2.value = "other";
    dst2.otherValue = "text";
    src.choices = ["a", "b"];
    expect(dst.isEmpty(), "#1: c is cleared").toBe(true);
    expect(dst2.value, "#2: other stays").toBe("other");
    expect(survey.data, "#3").toEqual({ dst2: "other", "dst2-Comment": "text" });
  });
  test("a dependent in a dynamic panel, with its source outside or in the same panel", () => {
    const survey = new SurveyModel({ elements: [
      { type: "dropdown", name: "src", choices: ["a", "b"] },
      { type: "paneldynamic", name: "panel", panelCount: 2, templateElements: [
        { type: "dropdown", name: "inner_src", choices: ["c", "d"] },
        { type: "dropdown", name: "dst1", choicesFromQuestion: "src" },
        { type: "dropdown", name: "dst2", choicesFromQuestion: "panel.inner_src" }
      ] }
    ] });
    const src = <QuestionSelectBase>survey.getQuestionByName("src");
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("panel");
    const q = (index: number, name: string): QuestionSelectBase => <QuestionSelectBase>panel.panels[index].getQuestionByName(name);
    expect(values(q(0, "dst1")), "#1").toEqual(["a", "b"]);
    expect(values(q(1, "dst2")), "#2").toEqual(["c", "d"]);
    src.choices = ["a", "b", "e"];
    q(1, "inner_src").choices = ["f"];
    expect(values(q(0, "dst1")), "#3").toEqual(["a", "b", "e"]);
    expect(values(q(1, "dst1")), "#4").toEqual(["a", "b", "e"]);
    expect(values(q(0, "dst2")), "#5").toEqual(["c", "d"]);
    expect(values(q(1, "dst2")), "#6").toEqual(["f"]);
  });
  test("a dependent in a matrix cell with its source in the same row", () => {
    const survey = new SurveyModel({ elements: [
      { type: "matrixdynamic", name: "matrix", rowCount: 2, columns: [
        { cellType: "checkbox", name: "src", choices: ["a", "b", "c"] },
        { cellType: "dropdown", name: "dst", choicesFromQuestion: "row.src", choicesFromQuestionMode: "selected" }
      ] }
    ] });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix");
    const rows = matrix.visibleRows;
    rows[0].getQuestionByName("src").value = ["a", "c"];
    rows[1].getQuestionByName("src").value = ["b"];
    expect(values(<QuestionSelectBase>rows[0].getQuestionByName("dst")), "#1").toEqual(["a", "c"]);
    expect(values(<QuestionSelectBase>rows[1].getQuestionByName("dst")), "#2").toEqual(["b"]);
  });
  test("show the source's text in a new locale", () => {
    const survey = createSurvey({}, { choices: [{ value: "a", text: { default: "A en", de: "A de" } }] });
    const dst = <QuestionSelectBase>survey.getQuestionByName("dst");
    expect(texts(dst), "#1").toEqual(["A en"]);
    survey.locale = "de";
    expect(texts(dst), "#2").toEqual(["A de"]);
    survey.locale = "";
    expect(texts(dst), "#3").toEqual(["A en"]);
  });
  test("a source item's text edited at runtime reaches the dependent when the source notifies it", () => {
    const survey = createSurvey({});
    const src = <QuestionSelectBase>survey.getQuestionByName("src");
    const dst = <QuestionSelectBase>survey.getQuestionByName("dst");
    src.choices[0].text = "A";
    survey.runExpressions();
    expect(texts(dst), "#1: not yet").toEqual(["a", "b", "c", "d"]);
    src.value = ["b"];
    expect(texts(dst), "#2: after the source's value changed").toEqual(["A", "b", "c", "d"]);
  });
  test("a source item's text edited at runtime reaches a sorted dependent when the source notifies it", () => {
    const survey = createSurvey({ choicesOrder: "desc" });
    const src = <QuestionSelectBase>survey.getQuestionByName("src");
    const dst = <QuestionSelectBase>survey.getQuestionByName("dst");
    expect(texts(dst), "#1").toEqual(["d", "c", "b", "a"]);
    src.choices[0].text = "z";
    survey.runExpressions();
    expect(texts(dst), "#2: the copies are kept until the source notifies").toEqual(["d", "c", "b", "a"]);
    src.value = ["b"];
    expect(texts(dst), "#3: after the source's value changed").toEqual(["z", "d", "c", "b"]);
  });
  test("a dependent's choicesEnableIf follows a source value change", () => {
    const survey = createSurvey({ choicesEnableIf: "{item} != {x}" });
    const src = <QuestionSelectBase>survey.getQuestionByName("src");
    const dst = <QuestionSelectBase>survey.getQuestionByName("dst");
    const enabled = (): Array<any> => dst.visibleChoices.filter(item => item.isEnabled).map(item => item.value);
    survey.setValue("x", "b");
    expect(enabled(), "#1").toEqual(["a", "c", "d"]);
    src.value = ["a"];
    expect(enabled(), "#2: after a source value change").toEqual(["a", "c", "d"]);
    survey.setValue("x", "c");
    expect(enabled(), "#3").toEqual(["a", "b", "d"]);
  });
  test("a checkbox dependent's maxSelectedChoices follows a source value change", () => {
    const survey = createSurvey({ type: "checkbox", maxSelectedChoices: 2 });
    const src = <QuestionSelectBase>survey.getQuestionByName("src");
    const dst = <QuestionCheckboxModel>survey.getQuestionByName("dst");
    const enabled = (): Array<any> => dst.visibleChoices.filter(item => item.isEnabled).map(item => item.value);
    dst.value = ["a", "b"];
    expect(enabled(), "#1").toEqual(["a", "b"]);
    src.value = ["a"];
    dst.value = ["a"];
    expect(enabled(), "#2: after a source value change").toEqual(["a", "b", "c", "d"]);
  });
});
describe("setValueIf runs while the Other comment is written, Bug#12247", () => {
  const knownAndBought = [
    { type: "checkbox", name: "known", choices: ["Oatly", "Alpro"] },
    { type: "checkbox", name: "bought", choicesFromQuestion: "known", choicesFromQuestionMode: "selected" }
  ];
  const cases = [
    { type: "radiogroup", expression: "'Oatly'", other: "other" },
    { type: "dropdown", expression: "'Oatly'", other: "other" },
    { type: "checkbox", expression: "['Oatly']", other: ["other"] }
  ];
  for (const c of cases) {
    test(c.type + ": the rule sets a choice the copy does not offer, no endless loop", () => {
      const survey = new SurveyModel({ elements: [...knownAndBought,
        { type: c.type, name: "most", choicesFromQuestion: "bought", choicesFromQuestionMode: "selected",
          showOtherItem: true, setValueIf: "{known} allof ['Oatly']", setValueExpression: c.expression }] });
      survey.setValue("known", ["Oatly", "Alpro"]);
      survey.setValue("bought", ["Alpro"]);
      const most = <QuestionSelectBase>survey.getQuestionByName("most");
      most.value = c.other;
      expect(() => { most.comment = "Hafervoll"; }, "typing the Other text").not.toThrow();
      expect(most.isEmpty(), "the value the copy does not offer is cleared").toBe(true);
      expect(most.isOtherSelected, "isOtherSelected").toBe(false);
      expect(most.comment, "the comment is cleared with the value").toBe("");
      expect(survey.data, "survey.data").toEqual({ known: ["Oatly", "Alpro"], bought: ["Alpro"] });
    });
  }
  test("Plain choices: the rule sets an offered choice once, and the Other comment does not stay behind", () => {
    const survey = new SurveyModel({ elements: [
      { type: "checkbox", name: "known", choices: ["Oatly", "Alpro"] },
      { type: "radiogroup", name: "most", choices: ["Oatly", "Alpro"], showOtherItem: true,
        setValueIf: "{known} allof ['Oatly']", setValueExpression: "'Oatly'" }] });
    survey.setValue("known", ["Oatly", "Alpro"]);
    const most = <QuestionRadiogroupModel>survey.getQuestionByName("most");
    most.value = "other";
    expect(() => { most.comment = "Hafervoll"; }, "typing the Other text").not.toThrow();
    expect(most.value, "the rule's value").toBe("Oatly");
    expect(most.isOtherSelected, "isOtherSelected").toBe(false);
    expect(most.comment, "the comment of the deselected Other is cleared").toBe("");
    expect(survey.data, "survey.data").toEqual({ known: ["Oatly", "Alpro"], most: "Oatly" });
  });
  test("Without a rule, the typed Other text is kept", () => {
    const survey = new SurveyModel({ elements: [...knownAndBought,
      { type: "radiogroup", name: "most", choicesFromQuestion: "bought", choicesFromQuestionMode: "selected", showOtherItem: true }] });
    survey.setValue("known", ["Oatly", "Alpro"]);
    survey.setValue("bought", ["Alpro"]);
    const most = <QuestionRadiogroupModel>survey.getQuestionByName("most");
    most.value = "other";
    most.comment = "Hafervoll";
    expect(most.isOtherSelected, "isOtherSelected").toBe(true);
    expect(most.comment, "comment").toBe("Hafervoll");
    expect(survey.data, "survey.data").toEqual({ known: ["Oatly", "Alpro"], bought: ["Alpro"], most: "other", "most-Comment": "Hafervoll" });
  });
  test("onValueChanging changes the comment: the question gets the changed text", () => {
    const survey = new SurveyModel({ elements: [{ type: "radiogroup", name: "most", choices: ["Oatly"], showOtherItem: true }] });
    survey.onValueChanging.add((_, options) => {
      if (options.name === "most-Comment") options.value = String(options.value).toUpperCase();
    });
    const most = <QuestionRadiogroupModel>survey.getQuestionByName("most");
    most.value = "other";
    most.comment = "hafervoll";
    expect(most.comment, "comment").toBe("HAFERVOLL");
    expect(survey.data, "survey.data").toEqual({ most: "other", "most-Comment": "HAFERVOLL" });
  });
});
describe("Checkbox Other while every regular choice is hidden, Bug#12245", () => {
  const hiddenChoices = [
    { value: "Oatly", visibleIf: "{known} contains 'Oatly'" },
    { value: "Alpro", visibleIf: "{known} contains 'Alpro'" }
  ];
  test("valuePropertyName: the typed text stays Other, and a condition on 'other' is true", () => {
    const survey = new SurveyModel({
      pages: [
        { name: "page1", elements: [
          { type: "checkbox", name: "known", choices: ["Oatly", "Alpro"] },
          { type: "checkbox", name: "bought", valuePropertyName: "brand", showOtherItem: true, choices: hiddenChoices }] },
        { name: "page2", visibleIf: "{bought} contains 'other'", elements: [
          { type: "paneldynamic", name: "loop", valueName: "bought", templateElements: [{ type: "rating", name: "liking" }] }] },
        { name: "page3", elements: [{ type: "html", name: "end", html: "End" }] }
      ]
    });
    const bought = <QuestionCheckboxModel>survey.getQuestionByName("bought");
    expect(bought.visibleChoices.map(item => item.value), "only the built-in Other is visible").toEqual(["other"]);
    bought.renderedValue = ["other"];
    bought.otherValue = "Hafervoll";
    expect(survey.data, "survey.data").toEqual({ bought: [{ brand: "Hafervoll" }] });
    expect([...bought.renderedValue], "renderedValue").toEqual(["other"]);
    expect(bought.isOtherSelected, "isOtherSelected").toBe(true);
    expect(bought.otherValue, "otherValue").toBe("Hafervoll");
    expect(survey.getPageByName("page2").isVisible, "the page with {bought} contains 'other' is shown").toBe(true);
  });
  test("valuePropertyName: the stored text is read back as Other", () => {
    const survey = new SurveyModel({ elements: [
      { type: "checkbox", name: "known", choices: ["Oatly", "Alpro"] },
      { type: "checkbox", name: "bought", valuePropertyName: "brand", showOtherItem: true, choices: hiddenChoices }] });
    const bought = <QuestionCheckboxModel>survey.getQuestionByName("bought");
    survey.data = { bought: [{ brand: "Hafervoll" }] };
    expect([...bought.renderedValue], "renderedValue").toEqual(["other"]);
    expect(bought.isOtherSelected, "isOtherSelected").toBe(true);
    expect(bought.otherValue, "otherValue").toBe("Hafervoll");
  });
  test("storeOthersAsComment: false, the typed text stays Other", () => {
    const survey = new SurveyModel({ storeOthersAsComment: false, elements: [
      { type: "checkbox", name: "known", choices: ["Oatly", "Alpro"] },
      { type: "checkbox", name: "bought", showOtherItem: true, choices: hiddenChoices }] });
    const bought = <QuestionCheckboxModel>survey.getQuestionByName("bought");
    bought.renderedValue = ["other"];
    bought.otherValue = "Hafervoll";
    expect(survey.data, "survey.data").toEqual({ bought: ["Hafervoll"] });
    expect([...bought.renderedValue], "renderedValue").toEqual(["other"]);
    expect(bought.isOtherSelected, "isOtherSelected").toBe(true);
    expect(bought.otherValue, "otherValue").toBe("Hafervoll");
  });
  test("storeOthersAsComment: false, a hidden regular choice is not taken for Other", () => {
    const survey = new SurveyModel({ storeOthersAsComment: false, elements: [
      { type: "checkbox", name: "known", choices: ["Oatly", "Alpro"] },
      { type: "checkbox", name: "bought", showOtherItem: true, choices: hiddenChoices }] });
    const bought = <QuestionCheckboxModel>survey.getQuestionByName("bought");
    survey.data = { bought: ["Oatly"] };
    expect([...bought.renderedValue], "renderedValue").toEqual(["Oatly"]);
    expect(bought.isOtherSelected, "isOtherSelected").toBe(false);
    expect(bought.otherValue, "otherValue").toBeFalsy();
  });
  test("choicesFromQuestion: the source has nothing selected, the typed text stays Other", () => {
    const survey = new SurveyModel({ storeOthersAsComment: false, elements: [
      { type: "checkbox", name: "known", choices: ["Oatly", "Alpro"] },
      { type: "checkbox", name: "bought", showOtherItem: true, choicesFromQuestion: "known", choicesFromQuestionMode: "selected" }] });
    const bought = <QuestionCheckboxModel>survey.getQuestionByName("bought");
    expect(bought.visibleChoices.map(item => item.value), "only the built-in Other is visible").toEqual(["other"]);
    bought.renderedValue = ["other"];
    bought.otherValue = "Hafervoll";
    expect(survey.data, "survey.data").toEqual({ bought: ["Hafervoll"] });
    expect([...bought.renderedValue], "renderedValue").toEqual(["other"]);
    expect(bought.isOtherSelected, "isOtherSelected").toBe(true);
  });
  test("No choices at all: the values are not taken for Other (Bug#2910 keeps working)", () => {
    const survey = new SurveyModel({ storeOthersAsComment: false, elements: [
      { type: "checkbox", name: "q1", showOtherItem: true }] });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    survey.data = { q1: ["A", "B"] };
    expect([...q1.renderedValue], "renderedValue").toEqual(["A", "B"]);
    expect(q1.isOtherSelected, "isOtherSelected").toBe(false);
  });
});
describe("A visible-choices update renders the choices once", () => {
  const numbers = (count: number): Array<number> => Array.from({ length: count }, (_: any, i: number): number => i + 1);
  const values = (items: Array<ItemValue>): Array<any> => items.map((item: ItemValue): any => item.value);
  const renderedAndVisible = (q: QuestionSelectBase): Array<Array<any>> => [values(q.renderedChoices), values(q.visibleChoices)];
  // Subscribes in onQuestionCreated, before fromJSON, so the updates of the load are counted too.
  function loadCounting(json: any, propertyName: string): { survey: SurveyModel, take: () => number } {
    const survey = new SurveyModel();
    let count = 0;
    survey.onQuestionCreated.add((_: SurveyModel, options: any): void => {
      options.question.registerPropertyChangedHandlers([propertyName], (): void => { count++; });
    });
    survey.fromJSON(json);
    return { survey, take: (): number => { const res = count; count = 0; return res; } };
  }

  test("A choices change gives one renderedChoices update, at load and after it", () => {
    const { survey, take } = loadCounting({ elements: [{ type: "dropdown", name: "q1", choices: numbers(100) }] }, "_renderedChoices");
    const q1 = <QuestionDropdownModel>survey.getQuestionByName("q1");
    const counts: Array<Array<number>> = [];
    counts.push([take(), q1.renderedChoices.length]);
    q1.choices = numbers(150);
    counts.push([take(), q1.renderedChoices.length]);
    q1.choicesVisibleIf = "{item} <= 50";
    counts.push([take(), q1.renderedChoices.length]);
    expect(counts, "[updates, rendered choices]: load, 150 choices, filtered").toEqual([[1, 100], [1, 150], [1, 50]]);
  });
  test("A visibleChoices listener fires once per change", () => {
    const { survey, take } = loadCounting({ elements: [{ type: "dropdown", name: "q1", choices: numbers(100) }] }, "visibleChoices");
    const q1 = <QuestionDropdownModel>survey.getQuestionByName("q1");
    const counts: Array<number> = [take()];
    q1.choices = numbers(150);
    counts.push(take());
    q1.choicesVisibleIf = "{item} <= 50";
    counts.push(take());
    expect(counts, "load, 150 choices, filtered").toEqual([1, 1, 1]);
  });
  test("A dynamic panel's template dropdown renders its choices once at load; the sort fields stay", () => {
    const { survey, take } = loadCounting({ elements: [{ type: "paneldynamic", name: "orders", allowSort: true, panelCount: 0,
      templateElements: [{ type: "dropdown", name: "customer", choices: numbers(200) }, { type: "text", name: "qty", inputType: "number" }] }] },
    "_renderedChoices");
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("orders");
    const loadCount = take();
    expect((<any>panel).sortFields, "sort fields").toEqual([
      { field: "customer", title: "customer", dataType: "number" },
      { field: "qty", title: "qty", dataType: "number" }]);
    expect(loadCount, "the template dropdown at load").toBe(1);
  });

  describe("renderedChoices equals visibleChoices after the update", () => {
    test("choices set and changed after load", () => {
      const survey = new SurveyModel({ elements: [{ type: "dropdown", name: "q1", choices: [1, 2, 3] }] });
      const q1 = <QuestionDropdownModel>survey.getQuestionByName("q1");
      expect(renderedAndVisible(q1), "load").toEqual([[1, 2, 3], [1, 2, 3]]);
      q1.choices = [3, 4, 5, 6];
      expect(renderedAndVisible(q1), "set").toEqual([[3, 4, 5, 6], [3, 4, 5, 6]]);
      q1.choices.push(new ItemValue(7));
      expect(renderedAndVisible(q1), "pushed").toEqual([[3, 4, 5, 6, 7], [3, 4, 5, 6, 7]]);
      q1.choices.splice(0, 2);
      expect(renderedAndVisible(q1), "spliced").toEqual([[5, 6, 7], [5, 6, 7]]);
    });
    test("choicesFromQuestion, mode selected: the source value changes after load", () => {
      const survey = new SurveyModel({ elements: [
        { type: "checkbox", name: "q1", choices: [1, 2, 3, 4, 5] },
        { type: "checkbox", name: "q2", choicesFromQuestion: "q1", choicesFromQuestionMode: "selected" }] });
      const q2 = <QuestionCheckboxModel>survey.getQuestionByName("q2");
      expect(renderedAndVisible(q2), "nothing selected").toEqual([[], []]);
      survey.setValue("q1", [2, 4]);
      expect(renderedAndVisible(q2), "2 and 4").toEqual([[2, 4], [2, 4]]);
      survey.setValue("q1", [1, 2, 5]);
      expect(renderedAndVisible(q2), "1, 2 and 5").toEqual([[1, 2, 5], [1, 2, 5]]);
    });
    test("choicesFromQuestion from a dynamic matrix: rows added and removed", () => {
      const survey = new SurveyModel({ elements: [
        { type: "matrixdynamic", name: "m", rowCount: 0, columns: [{ name: "id", cellType: "text" }, { name: "label", cellType: "text" }] },
        { type: "dropdown", name: "q1", choicesFromQuestion: "m", choiceValuesFromQuestion: "id", choiceTextsFromQuestion: "label" }] });
      const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
      const q1 = <QuestionDropdownModel>survey.getQuestionByName("q1");
      expect(renderedAndVisible(q1), "no rows").toEqual([[], []]);
      survey.setValue("m", [{ id: "a", label: "A" }, { id: "b", label: "B" }]);
      expect(renderedAndVisible(q1), "2 rows").toEqual([["a", "b"], ["a", "b"]]);
      survey.setValue("m", [{ id: "a", label: "A" }, { id: "b", label: "B" }, { id: "c", label: "C" }]);
      expect(renderedAndVisible(q1), "3 rows").toEqual([["a", "b", "c"], ["a", "b", "c"]]);
      matrix.removeRow(0);
      expect(renderedAndVisible(q1), "the first row removed").toEqual([["b", "c"], ["b", "c"]]);
      expect(q1.renderedChoices.map((item: ItemValue): string => item.text), "texts").toEqual(["B", "C"]);
    });
    test("showSelectAllItem, showOtherItem and showNoneItem toggled after load", () => {
      const survey = new SurveyModel({ elements: [{ type: "checkbox", name: "q1", choices: [1, 2, 3] }] });
      const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
      const [c1, c2, c3] = q1.choices;
      const isSame = (items: Array<ItemValue>, expected: Array<ItemValue>): boolean =>
        items.length === expected.length && items.every((item: ItemValue, i: number): boolean => item === expected[i]);
      const check = (expected: Array<ItemValue>, message: string): void => {
        expect([isSame(q1.renderedChoices, expected), isSame(q1.visibleChoices, expected)], message).toEqual([true, true]);
      };
      q1.showSelectAllItem = true;
      check([q1.selectAllItem, c1, c2, c3], "select all");
      q1.showOtherItem = true;
      check([q1.selectAllItem, c1, c2, c3, q1.otherItem], "other");
      q1.showNoneItem = true;
      check([q1.selectAllItem, c1, c2, c3, q1.noneItem, q1.otherItem], "none");
      q1.showSelectAllItem = false;
      q1.showOtherItem = false;
      q1.showNoneItem = false;
      expect(renderedAndVisible(q1), "all off").toEqual([[1, 2, 3], [1, 2, 3]]);
    });
    test("choicesOrder asc and desc", () => {
      const survey = new SurveyModel({ elements: [{ type: "radiogroup", name: "q1", choices: [2, 3, 1] }] });
      const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
      q1.choicesOrder = "asc";
      expect(renderedAndVisible(q1), "asc").toEqual([[1, 2, 3], [1, 2, 3]]);
      q1.choicesOrder = "desc";
      expect(renderedAndVisible(q1), "desc").toEqual([[3, 2, 1], [3, 2, 1]]);
    });
    test("hideIfChoicesEmpty: every choice hidden, then one shown again", () => {
      const survey = new SurveyModel({ elements: [
        { type: "checkbox", name: "q0", choices: [1, 2, 3] },
        { type: "checkbox", name: "q1", choices: [1, 2, 3], choicesVisibleIf: "{q0} contains {item}", hideIfChoicesEmpty: true }] });
      const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
      expect(renderedAndVisible(q1), "every choice hidden").toEqual([[], []]);
      expect(q1.isVisible, "hidden").toBe(false);
      survey.setValue("q0", [2]);
      expect(renderedAndVisible(q1), "one shown").toEqual([[2], [2]]);
      expect(q1.isVisible, "shown").toBe(true);
    });
    test("a choice dragged over another, then dropped", () => {
      const survey = new SurveyModel({ elements: [{ type: "checkbox", name: "q1", choices: ["item1", "item2", "item3", "item4"] }] });
      const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
      const ddHelper = new DragDropChoices(undefined);
      const dropTargetNode = document.createElement("div");
      ddHelper["parentElement"] = <any>q1;
      ddHelper["draggedElement"] = <any>q1.choices[0];
      ddHelper["dropTarget"] = <any>q1.choices[2];
      const shortcut = document.body.appendChild(document.createElement("div"));
      ddHelper["domAdapter"]["draggedElementShortcut"] = shortcut;
      try {
        ddHelper["isBottom"] = true;
        ddHelper["afterDragOver"](dropTargetNode);
        const expected = ["item2", "item3", "item1", "item4"];
        expect(renderedAndVisible(q1), "dragged over").toEqual([expected, expected]);
        ddHelper["allowDropHere"] = true;
        ddHelper["drop"]();
        expect(values(q1.choices), "dropped: choices").toEqual(expected);
        expect(renderedAndVisible(q1), "dropped").toEqual([expected, expected]);
      } finally {
        shortcut.remove();
        dropTargetNode.remove();
      }
    });
  });
});
describe("A runtime choice question on a later page builds its visible choices on first read", () => {
  // Three pages; the questions under test are on page 2, which is never shown unless a test says so
  function threePages(page2: Array<any>, props: any = {}): any {
    return Object.assign({
      pages: [
        { name: "p1", elements: [{ type: "text", name: "t1" }] },
        { name: "p2", elements: page2 },
        { name: "p3", elements: [{ type: "text", name: "t3" }] }
      ]
    }, props);
  }
  function getQ(survey: SurveyModel, name: string): QuestionSelectBase {
    return <QuestionSelectBase>survey.getQuestionByName(name);
  }
  function getValues(items: Array<ItemValue>): Array<any> {
    return items.map(item => item.value);
  }
  // The stored list without building it: empty while the build is deferred
  function getStoredValues(q: QuestionSelectBase): Array<any> {
    return getValues(q.getPropertyValue("visibleChoices"));
  }
  // Counts the builds of the visible choices per question: the onVisibleChoicesChanged calls that are not blocked by loading
  function countBuilds(): { count: (q: QuestionSelectBase) => number, restore: () => void } {
    const proto: any = QuestionSelectBase.prototype;
    const original = proto.onVisibleChoicesChanged;
    const builds = new Map<any, number>();
    proto.onVisibleChoicesChanged = function (...args: Array<any>) {
      if (!this.isVisibleChoicesBuildBlocked) builds.set(this, (builds.get(this) || 0) + 1);
      return original.apply(this, args);
    };
    return {
      count: (q: QuestionSelectBase): number => builds.get(q) || 0,
      restore: (): void => { proto.onVisibleChoicesChanged = original; }
    };
  }

  test("An Other value set by survey.data keeps its value, rendered value and comment before and after its page is shown", () => {
    const json = threePages([{ type: "radiogroup", name: "q", choices: [1, 2, 3], showOtherItem: true, storeOthersAsComment: false }]);
    const check = (survey: SurveyModel, step: string): void => {
      const q = getQ(survey, "q");
      expect(q.value, step + ": value").toBe("abc");
      expect(q.renderedValue, step + ": renderedValue").toBe("other");
      expect(q.otherValue, step + ": otherValue").toBe("abc");
      expect(survey.data, step + ": survey.data").toEqual({ q: "abc" });
    };
    const after = new SurveyModel(json);
    after.data = { q: "abc" };
    check(after, "data set after load");
    expect(getStoredValues(getQ(after, "q")), "data set after load: not built by the reads").toEqual([]);
    after.currentPageNo = 1;
    expect(getStoredValues(getQ(after, "q")), "data set after load: built when page 2 is shown").toEqual([1, 2, 3, "other"]);
    check(after, "data set after load, page 2 shown");

    const before = new SurveyModel();
    before.data = { q: "abc" };
    before.fromJSON(json);
    check(before, "data set before load");
    expect(getStoredValues(getQ(before, "q")), "data set before load: not built by the reads").toEqual([]);
    before.currentPageNo = 1;
    expect(getStoredValues(getQ(before, "q")), "data set before load: built when page 2 is shown").toEqual([1, 2, 3, "other"]);
    check(before, "data set before load, page 2 shown");
  });
  test("defaultValue, a choice or not, gives the same survey.data", () => {
    const survey = new SurveyModel(threePages([
      { type: "radiogroup", name: "a", choices: [1, 2], defaultValue: 2 },
      { type: "radiogroup", name: "b", choices: [1, 2], defaultValue: "zz" },
      { type: "radiogroup", name: "c", choices: [1, 2], showOtherItem: true, defaultValue: "zz" },
      { type: "checkbox", name: "d", choices: [1, 2], showOtherItem: true, defaultValue: [1, "zz"] },
      { type: "checkbox", name: "e", choices: [1, 2], defaultValue: [1, "zz"] }
    ]));
    expect(survey.data).toEqual({ a: 2, b: "zz", c: "other", "c-Comment": "zz", d: [1, "other"], "d-Comment": "zz", e: [1, "zz"] });
    ["a", "b", "c"].forEach(name => {
      expect(getStoredValues(getQ(survey, name)), name + ": a radiogroup is not built").toEqual([]);
    });
    // A checkbox builds when its value is set (valueFromData)
    expect(getStoredValues(getQ(survey, "d")), "d: built").toEqual([1, 2, "other"]);
    expect(getStoredValues(getQ(survey, "e")), "e: built").toEqual([1, 2]);
  });
  [true, false].forEach(sourceFirst => {
    test("Carry-forward, mode selected, source on page " + (sourceFirst ? "1, target on page 2" : "2, target on page 1") + ": the target's choices and visibility follow the source", () => {
      // Not an unbuilt list: a carry-forward target is built at load (source value, RC03, runConditions)
      const source = { type: "checkbox", name: "src", choices: [1, 2, 3] };
      const target = { type: "radiogroup", name: "tgt", choicesFromQuestion: "src", choicesFromQuestionMode: "selected", hideIfChoicesEmpty: true };
      const survey = new SurveyModel({
        pages: [
          { name: "p1", elements: [sourceFirst ? source : target] },
          { name: "p2", elements: [sourceFirst ? target : source] },
          { name: "p3", elements: [{ type: "text", name: "t3" }] }
        ]
      });
      const tgt = getQ(survey, "tgt");
      expect(getValues(tgt.visibleChoices), "after load").toEqual([]);
      expect(tgt.isVisible, "hidden after load").toBe(false);
      survey.setValue("src", [1, 3]);
      expect(getValues(tgt.visibleChoices), "after the source value").toEqual([1, 3]);
      expect(tgt.isVisible, "shown after the source value").toBe(true);
      survey.setValue("src", []);
      expect(getValues(tgt.visibleChoices), "after the source is cleared").toEqual([]);
      expect(tgt.isVisible, "hidden after the source is cleared").toBe(false);
    });
  });
  test("hideIfChoicesEmpty with a choicesVisibleIf that hides every choice hides the question and its panel after load", () => {
    // Not an unbuilt list: runConditions builds it (runItemsCondition)
    const survey = new SurveyModel(threePages([
      { type: "panel", name: "pnl", elements: [{ type: "radiogroup", name: "q", choices: [1, 2], hideIfChoicesEmpty: true, choicesVisibleIf: "{item} > 5" }] }
    ]));
    expect(getQ(survey, "q").isVisible, "the question").toBe(false);
    expect(survey.getPanelByName("pnl").isVisible, "the panel").toBe(false);
    expect(survey.visiblePageCount, "page 2 is hidden").toBe(2);
  });
  test("survey.data, getPlainData and displayValue before the page is shown", () => {
    const survey = new SurveyModel(threePages([
      { type: "radiogroup", name: "rg", choices: [{ value: 1, text: "One" }, { value: 2, text: "Two" }] },
      { type: "checkbox", name: "cb", choices: [{ value: 1, text: "One" }, { value: 2, text: "Two" }], showNoneItem: true }
    ]));
    survey.data = { rg: 2, cb: [1, "none"] };
    expect(survey.data, "survey.data").toEqual({ rg: 2, cb: [1, "none"] });
    expect(getStoredValues(getQ(survey, "rg")), "rg: not built by survey.data").toEqual([]);
    expect(getQ(survey, "rg").displayValue, "rg: displayValue").toBe("Two");
    expect(getQ(survey, "cb").displayValue, "cb: displayValue").toBe("One, None");
    const plain = survey.getPlainData().filter(item => item.name === "rg" || item.name === "cb")
      .map(item => ({ name: item.name, value: item.value, displayValue: item.displayValue }));
    expect(plain, "getPlainData").toEqual([
      { name: "rg", value: 2, displayValue: "Two" },
      { name: "cb", value: [1, "none"], displayValue: "One, None" }
    ]);
  });
  test("showPreview from page 1 shows the display value of a page-2 question", () => {
    const survey = new SurveyModel(threePages([{ type: "radiogroup", name: "q", choices: [{ value: 1, text: "One" }, { value: 2, text: "Two" }] }]));
    survey.setValue("q", 2);
    const q = getQ(survey, "q");
    expect(getStoredValues(q), "not built before the preview").toEqual([]);
    survey.showPreview();
    expect(survey.state, "preview").toBe("preview");
    expect(getStoredValues(q), "built when the preview is shown").toEqual([1, 2]);
    expect(q.displayValue, "displayValue").toBe("Two");
    expect(getValues(q.visibleChoices), "visibleChoices").toEqual([1, 2]);
  });
  ["singlePage", "questionPerPage"].forEach(mode => {
    test("questionsOnPageMode " + mode + ": a page-2 question has its visible choices on the shown page", () => {
      const survey = new SurveyModel(threePages([{ type: "radiogroup", name: "q", choices: [1, 2], showNoneItem: true }], { questionsOnPageMode: mode }));
      const q = getQ(survey, "q");
      if (mode === "questionPerPage") {
        expect(getStoredValues(q), "not built before it is shown").toEqual([]);
        survey.performNext();
        expect(survey.currentSingleQuestion.name, "the shown question").toBe("q");
      }
      // singlePage: built at load, its page is the shown one
      expect(getStoredValues(q), "built when it is shown").toEqual([1, 2, "none"]);
      expect(getValues(q.visibleChoices), "visibleChoices").toEqual([1, 2, "none"]);
    });
  });
  test("A page-2 question builds its visible choices on the first read, a page-1 question at load", () => {
    const json = {
      pages: [
        { name: "p1", elements: [{ type: "radiogroup", name: "q1", choices: [1, 2] }] },
        { name: "p2", elements: [{ type: "radiogroup", name: "q2", choices: [1, 2] }, { type: "radiogroup", name: "q2b", choices: [3, 4] }] },
        { name: "p3", elements: [{ type: "text", name: "t3" }] }
      ]
    };
    const builds = countBuilds();
    try {
      const survey = new SurveyModel(json);
      const q1 = getQ(survey, "q1");
      const q2 = getQ(survey, "q2");
      const q2b = getQ(survey, "q2b");
      expect(builds.count(q1), "page 1: built at load").toBe(1);
      expect(getValues(q1.getPropertyValue("visibleChoices")), "page 1: the stored list").toEqual([1, 2]);
      expect(builds.count(q2), "page 2: not built at load").toBe(0);
      expect(q2.getPropertyValue("visibleChoices"), "page 2: the stored list").toEqual([]);
      expect(getValues(q2.visibleChoices), "page 2: the first read").toEqual([1, 2]);
      expect(builds.count(q2), "page 2: built by the first read").toBe(1);
      expect(getValues(q2.visibleChoices), "page 2: the second read").toEqual([1, 2]);
      expect(builds.count(q2), "page 2: the second read does not build").toBe(1);
      expect(builds.count(q2b), "page 2, second question: not built yet").toBe(0);
      survey.currentPageNo = 1;
      expect(builds.count(q2b), "page 2, second question: built when its page is shown").toBe(1);
      expect(getValues(q2b.getPropertyValue("visibleChoices")), "page 2, second question: the stored list").toEqual([3, 4]);
    } finally {
      builds.restore();
    }
  });
  [false, true].forEach(setAfterLoad => {
    test("The first hide of a page-2 question fires onQuestionVisibleChanged and renumbers the next questions" + (setAfterLoad ? ", hideIfChoicesEmpty set after load" : ""), () => {
      const q: any = { type: "radiogroup", name: "q", choices: [1, 2, 3], choicesVisibleIf: "{t1} empty or {item} = {t1}" };
      if (!setAfterLoad) q.hideIfChoicesEmpty = true;
      const survey = new SurveyModel(threePages([q, { type: "text", name: "q2b" }], { showQuestionNumbers: "on" }));
      const events: Array<string> = [];
      survey.onQuestionVisibleChanged.add((_, options) => { events.push(options.name + ":" + options.visible); });
      expect(survey.getQuestionByName("q2b").no, "q2b before the hide").toBe("3.");
      expect(survey.getQuestionByName("t3").no, "t3 before the hide").toBe("4.");
      expect(getQ(survey, "q").getPropertyValue("isVisible"), "isVisible is stored at load").toBe(true);
      survey.setValue("t1", 7);
      if (setAfterLoad) {
        expect(events, "every choice is hidden, the question is not").toEqual([]);
        getQ(survey, "q").hideIfChoicesEmpty = true;
      }
      expect(events, "the hide event").toEqual(["q:false"]);
      expect(getQ(survey, "q").isVisible, "hidden").toBe(false);
      expect(survey.getQuestionByName("q2b").no, "q2b after the hide").toBe("2.");
      expect(survey.getQuestionByName("t3").no, "t3 after the hide").toBe("3.");
      survey.setValue("t1", 2);
      expect(events, "the show event").toEqual(["q:false", "q:true"]);
      expect(survey.getQuestionByName("q2b").no, "q2b after the show").toBe("3.");
    });
  });
  test("A page-2 question with no choices fires onQuestionVisibleChanged when hideIfChoicesEmpty is set after load", () => {
    const survey = new SurveyModel(threePages([{ type: "radiogroup", name: "q", choices: [] }, { type: "text", name: "q2b" }], { showQuestionNumbers: "on" }));
    const events: Array<string> = [];
    survey.onQuestionVisibleChanged.add((_, options) => { events.push(options.name + ":" + options.visible); });
    getQ(survey, "q").hideIfChoicesEmpty = true;
    expect(events, "the hide event").toEqual(["q:false"]);
    expect(survey.getQuestionByName("q2b").no, "q2b after the hide").toBe("2.");
  });
});
describe("choicesFromQuestion: the carry-forward state when the source is absent, set at runtime or removed", () => {
  const values = (items: Array<ItemValue>): Array<any> => items.map((item: ItemValue): any => item.value);
  test("a value change that rebuilds the visible choices does not write carryForwardQuestionType", () => {
    const survey = new SurveyModel({ elements: [
      { type: "text", name: "q1" },
      { type: "checkbox", name: "q2", choices: [1, 2, { value: 3, visibleIf: "{q1} = 'a'" }] }
    ] });
    const q2 = <QuestionSelectBase>survey.getQuestionByName("q2");
    expect(values(q2.visibleChoices), "#1: the choice 3 is hidden").toEqual([1, 2]);
    const reads = vi.spyOn(QuestionSelectBase.prototype, "getCarryForwardQuestion");
    const writes = vi.spyOn(Base.prototype, "setPropertyValue");
    try {
      survey.setValue("q1", "a");
      expect(values(q2.visibleChoices), "#2: the choice 3 is shown").toEqual([1, 2, 3]);
      expect(reads.mock.calls.length > 0, "#3: the visible choices are built again").toBe(true);
      const typeWrites = writes.mock.calls.filter((call: Array<any>) => call[0] === "carryForwardQuestionType");
      expect(typeWrites.length, "#4: no carryForwardQuestionType write").toBe(0);
      expect(q2.carryForwardQuestionType, "#5").toBeUndefined();
    } finally {
      reads.mockRestore();
      writes.mockRestore();
    }
  });
  test("setting choicesFromQuestion at runtime takes the source's choices, removing it brings back the own ones", () => {
    const survey = new SurveyModel({ elements: [
      { type: "checkbox", name: "src", choices: ["x", "y", "z"] },
      { type: "checkbox", name: "q", choices: ["a", "b"] }
    ] });
    const q = <QuestionSelectBase>survey.getQuestionByName("q");
    expect(values(q.visibleChoices), "#1: the own choices").toEqual(["a", "b"]);
    q.choicesFromQuestion = "src";
    expect(values(q.visibleChoices), "#2: the source's choices").toEqual(["x", "y", "z"]);
    expect(q.isUsingCarryForward, "#3").toBe(true);
    q.choicesFromQuestion = "";
    expect(values(q.visibleChoices), "#4: the own choices again").toEqual(["a", "b"]);
    expect(q.isUsingCarryForward, "#5").toBe(false);
  });
  test("carryForwardQuestionType follows the source type and is cleared once the source is removed", () => {
    const survey = new SurveyModel({ elements: [
      { type: "checkbox", name: "src", choices: ["x", "y"] },
      { type: "paneldynamic", name: "pd", templateElements: [{ type: "text", name: "t" }] },
      { type: "matrixdynamic", name: "md", columns: [{ name: "col1", cellType: "text" }] },
      { type: "checkbox", name: "q", choices: ["a", "b"] }
    ] });
    survey.data = { pd: [{ t: "p1" }, { t: "p2" }], md: [{ col1: "m1" }] };
    const q = <QuestionSelectBase>survey.getQuestionByName("q");
    expect(q.carryForwardQuestionType, "#1: no source").toBeUndefined();
    q.choicesFromQuestion = "src";
    expect(q.carryForwardQuestionType, "#2: a select source").toBe("select");
    q.choicesFromQuestion = "";
    expect(q.carryForwardQuestionType, "#3: the select source is removed").toBeUndefined();
    q.choiceValuesFromQuestion = "t";
    q.choicesFromQuestion = "pd";
    expect(q.carryForwardQuestionType, "#4: a dynamic panel source").toBe("array");
    expect(values(q.visibleChoices), "#5: the panel values").toEqual(["p1", "p2"]);
    q.choicesFromQuestion = "";
    expect(q.carryForwardQuestionType, "#6: the dynamic panel source is removed").toBeUndefined();
    q.choiceValuesFromQuestion = "col1";
    q.choicesFromQuestion = "md";
    expect(q.carryForwardQuestionType, "#7: a matrix source").toBe("array");
    expect(values(q.visibleChoices), "#8: the matrix values").toEqual(["m1"]);
    q.choicesFromQuestion = "";
    expect(q.carryForwardQuestionType, "#9: the matrix source is removed").toBeUndefined();
    expect(values(q.visibleChoices), "#10: the own choices again").toEqual(["a", "b"]);
  });
});

describe("getPlainData: the number of choice searches", () => {
  ["checkbox", "tagbox", "ranking"].forEach(type => {
    test(type + ": getPlainData searches the choices a fixed number of times per selected value", () => {
      const getSearchCount = (count: number): number => {
        const values = Array.from({ length: count }, (_, i) => "item" + i);
        const survey = new SurveyModel({ elements: [{ type: type, name: "q", choices: values }] });
        survey.setValue("q", values);
        survey.getPlainData();
        const search = vi.spyOn(ItemValue, "getItemByValue");
        try {
          expect(survey.getPlainData()[0].data).toHaveLength(count);
          return search.mock.calls.length;
        } finally {
          search.mockRestore();
        }
      };
      const count10 = getSearchCount(10);
      const count20 = getSearchCount(20);
      const count30 = getSearchCount(30);
      expect(count10).toBeGreaterThan(0);
      expect(count30 - count20).toBe(count20 - count10);
    });
  });
});
