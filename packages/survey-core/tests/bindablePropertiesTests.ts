import { describe, test, expect } from "vitest";
import { SurveyModel } from "../src/survey";
import { Bindings, Base, ArrayChanges } from "../src/base";
import { Serializer } from "../src/jsonobject";
import { QuestionPanelDynamicModel } from "../src/question_paneldynamic";
import { QuestionMatrixDynamicModel } from "../src/question_matrixdynamic";
import "../src/question_text";
import "../src/question_expression";

class BindingsTester extends Base {
  constructor() {
    super();
  }
  public getType(): string {
    return "bindingstester";
  }
  public get strProperty(): string {
    return this.getPropertyValue("strProperty");
  }
  public set strProperty(val: string) {
    this.setPropertyValue("strProperty", val);
  }
}

Serializer.addClass(
  "bindingstester",
  [
    { name: "bindings", serializationProperty: "bindings" },
    { name: "strProperty", isBindable: true },
  ],
  function () {
    return new BindingsTester();
  }
);

// A count bound to a Dynamic Panel or Matrix: the question's value follows the count, and its change is announced
function createCountSurvey(element: any): SurveyModel {
  return new SurveyModel({
    calculatedValues: [{ name: "yesCount", expression: "countInArray({q}, 'answer', \"{answer} = 'yes'\")" }],
    elements: [{ type: "text", name: "count", inputType: "number" }, element,
      { type: "expression", name: "len", expression: "{q.length}" }]
  });
}
interface ICountTarget {
  answer: (answers: Array<string>) => void;
  remove: (index: number) => void;
  add: () => void;
  count: () => number;
}
function checkCountChanges(survey: SurveyModel, target: ICountTarget): void {
  const changed: Array<string> = [];
  survey.onValueChanged.add((_, options) => changed.push(options.name));

  survey.setValue("count", 3);
  expect(changed.filter(name => name === "q"), "count goes up: the value change is announced once").toHaveLength(1);
  expect(survey.getValue("len"), "count goes up").toBe(3);

  target.answer(["yes", "yes", "yes"]);
  expect(survey.getVariable("yesCount"), "every item is answered").toBe(3);

  changed.length = 0;
  survey.setValue("count", 1);
  expect(changed.filter(name => name === "q"), "count goes down: the value change is announced once").toHaveLength(1);
  expect(survey.getVariable("yesCount"), "count goes down: calculated value").toBe(1);
  expect(survey.getValue("len"), "count goes down: expression question").toBe(1);

  survey.setValue("count", 3);
  target.answer(["a", "b", "yes"]);
  target.remove(1);
  expect(survey.getValue("q"), "removal of the middle item: the others keep their answers").toEqual([{ answer: "a" }, { answer: "yes" }]);
  expect(survey.getValue("count"), "removal of the middle item: the bound question follows").toBe(2);
  expect(target.count(), "removal of the middle item: the count").toBe(2);
  expect(survey.getVariable("yesCount"), "removal of the middle item: calculated value").toBe(1);
  expect(survey.getValue("len"), "removal of the middle item: expression question").toBe(2);

  target.remove(0);
  expect(survey.getValue("q"), "removal of the first item: the other keeps its answer").toEqual([{ answer: "yes" }]);
  expect(survey.getValue("count"), "removal of the first item: the bound question follows").toBe(1);
  expect(survey.getVariable("yesCount"), "removal of the first item: calculated value").toBe(1);
  expect(survey.getValue("len"), "removal of the first item: expression question").toBe(1);

  changed.length = 0;
  target.add();
  expect(changed.filter(name => name === "q"), "add: the value change is announced once").toHaveLength(1);
  expect(survey.getValue("q"), "add: the new item has its record").toEqual([{ answer: "yes" }, {}]);
  expect(survey.getValue("count"), "add: the bound question follows").toBe(2);
  expect(survey.getValue("len"), "add: expression question").toBe(2);
}
// A handler that corrects the bound count: the bindings follow the corrected value, and the value written
// while they are applied is announced without running them again on the value the handler replaced
function checkCountCorrectedByHandler(survey: SurveyModel, target: ICountTarget): void {
  survey.onValueChanged.add((sender, options) => {
    if (options.name === "count" && options.value < 2) sender.setValue("count", 2);
  });
  survey.setValue("count", 3);
  target.answer(["a", "b", "c"]);
  survey.setValue("count", 1);
  expect(survey.getValue("count"), "count is corrected").toBe(2);
  expect(target.count(), "the bound count follows the corrected value").toBe(2);
  expect(survey.getValue("q"), "the value follows the corrected count").toEqual([{ answer: "a" }, { answer: "b" }]);
  expect(survey.getValue("len"), "expression question").toBe(2);

  // The removal writes the count down, the handler writes it back: the item it adds gets its record
  target.remove(0);
  expect(survey.getValue("count"), "removal: count is corrected").toBe(2);
  expect(target.count(), "removal: the bound count follows the corrected value").toBe(2);
  expect(survey.getValue("q"), "removal: the removed record is gone, the added item has its record").toEqual([{ answer: "b" }, {}]);
  expect(survey.getValue("len"), "removal: expression question").toBe(2);
}
function panelCountTarget(survey: SurveyModel): ICountTarget {
  const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("q");
  return {
    answer: (answers: Array<string>) => panel.panels.forEach((p, i) => { p.getQuestionByName("answer").value = answers[i]; }),
    remove: (index: number) => panel.removePanel(index),
    add: () => panel.addPanel(),
    count: () => panel.panelCount
  };
}
function matrixCountTarget(survey: SurveyModel): ICountTarget {
  const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("q");
  return {
    answer: (answers: Array<string>) => matrix.visibleRows.forEach((row, i) => { row.cells[0].question.value = answers[i]; }),
    remove: (index: number) => matrix.removeRow(index),
    add: () => matrix.addRow(),
    count: () => matrix.rowCount
  };
}
const boundPanelJson = { type: "paneldynamic", name: "q", bindings: { panelCount: "count" },
  templateElements: [{ type: "text", name: "answer" }] };
const boundMatrixJson = { type: "matrixdynamic", name: "q", rowCount: 0, bindings: { rowCount: "count" },
  columns: [{ name: "answer", cellType: "text" }] };

describe("Bindings", () => {
  test("Use calculated value in expression", () => {
    var bindings = new Bindings(null);
    expect(bindings.isEmpty(), "There is no binding").toBe(true);
    expect(
      bindings.getValueNameByPropertyName("defaultValue"),
      "There is no bindig for defaultValue"
    ).toBeFalsy();
    expect(
      bindings.getPropertiesByValueName("valueName"),
      "There is no bindig for valueName"
    ).toEqual([]);
    bindings.setBinding("defaultValue", "valueName");
    expect(bindings.isEmpty(), "There is one binding").toBe(false);
    expect(
      bindings.getValueNameByPropertyName("defaultValue"),
      "One binding"
    ).toBe("valueName");
    expect(
      bindings.getPropertiesByValueName("valueName"),
      "One binding"
    ).toEqual(["defaultValue"]);
    bindings.setBinding("min", "valueName");
    expect(bindings.isEmpty(), "There are two binding").toBe(false);
    expect(
      bindings.getPropertiesByValueName("valueName"),
      "Two bindings"
    ).toEqual(["defaultValue", "min"]);
    bindings.setBinding("min", "");
    expect(bindings.isEmpty(), "There is still on binding").toBe(false);
    expect(
      bindings.getValueNameByPropertyName("min"),
      "Remove binding"
    ).toBeFalsy();
    expect(
      bindings.getPropertiesByValueName("valueName"),
      "Remove one binding"
    ).toEqual(["defaultValue"]);
    bindings.setBinding("defaultValue", "");
    expect(bindings.isEmpty(), "We remove all bindings").toBe(true);
    expect(
      bindings.getValueNameByPropertyName("defaultValue"),
      "setBinding with empty string"
    ).toBeFalsy();
    expect(
      bindings.getPropertiesByValueName("valueName"),
      "There is no bindings"
    ).toEqual([]);
  });

  test("Serialization", () => {
    var obj = new BindingsTester();
    expect(obj.toJSON(), "Object is empty").toEqual({});
    obj.bindings.setBinding("strProperty", "test");
    expect(obj.toJSON(), "serialize bindable property").toEqual({
      bindings: { strProperty: "test" },
    });
  });

  test("Load from JSON", () => {
    var obj = new BindingsTester();
    obj.fromJSON({ bindings: { strProperty: "test" } });
    expect(
      obj.bindings.getValueNameByPropertyName("strProperty"),
      "binding set from JSON"
    ).toBe("test");
  });

  test("Question, bind a property", () => {
    var survey = new SurveyModel({
      elements: [
        { name: "q1", type: "text", inputType: "number", defaultValue: 3 },
        {
          name: "q2",
          type: "matrixdynamic",
          bindings: {
            rowCount: "q1",
          },
        },
      ],
    });
    var question = survey.getQuestionByName("q2");
    expect(
      question.bindings.getValueNameByPropertyName("rowCount"),
      "bindable properties serialized successful"
    ).toBe("q1");
    expect(question.rowCount, "bindable question has default value").toBe(3);
    survey.setValue("q1", 4);
    expect(question.rowCount, "bindable question value is 4").toBe(4);
    question.rowCount = 5;
    expect(survey.getValue("q1"), "Set value from a property").toBe(5);
  });

  test("Dynamic Panel, bind panelCount", () => {
    var survey = new SurveyModel({
      elements: [
        { name: "q1", type: "text", defaultValue: 3 },
        {
          name: "panel1",
          type: "paneldynamic",
          templateElements: [{ name: "p_q1", type: "text" }],
          bindings: {
            panelCount: "q1",
          },
        },
      ],
    });
    var panel = <QuestionPanelDynamicModel>survey.getQuestionByName("panel1");
    expect(
      panel.bindings.getValueNameByPropertyName("panelCount"),
      "bindable properties serialized successful"
    ).toBe("q1");
    expect(panel.panelCount, "bindable question has default value").toBe(3);
    survey.setValue("q1", 4);
    expect(panel.panelCount, "bindable question value is 4").toBe(4);
    panel.addPanel();
    panel.addPanel();
    expect(survey.getValue("q1"), "We added two panels").toBe(6);
    panel.removePanel(0);
    expect(survey.getValue("q1"), "We removed one panel").toBe(5);
  });

  test("Dynamic Matrix, bind rowCount", () => {
    var survey = new SurveyModel({
      elements: [
        { name: "q1", type: "text", defaultValue: 3 },
        {
          name: "matrix1",
          type: "matrixdynamic",
          columns: [{ name: "col1" }],
          bindings: {
            rowCount: "q1",
          },
        },
      ],
    });
    var matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix1");
    expect(
      matrix.bindings.getValueNameByPropertyName("rowCount"),
      "bindable properties serialized successful"
    ).toBe("q1");
    expect(matrix.rowCount, "bindable question has default value").toBe(3);
    survey.setValue("q1", 4);
    expect(matrix.rowCount, "bindable question value is 4").toBe(4);
    matrix.addRow();
    matrix.addRow();
    expect(survey.getValue("q1"), "We added two rows").toBe(6);
    matrix.removeRow(0);
    expect(survey.getValue("q1"), "We removed one row").toBe(5);
    survey.clearValue("q1");
    expect(matrix.rowCount, "bindable question value is cleared").toBe(0);
    survey.setValue("q1", 6);
    expect(matrix.rowCount, "bindable question value is 4").toBe(6);
  });

  test("BindingsTester, getNames()", () => {
    expect(
      new BindingsTester().bindings.getNames(),
      "One bindable property"
    ).toEqual(["strProperty"]);
    Serializer.findProperty("bindingstester", "strProperty").visible = false;
    expect(
      new BindingsTester().bindings.getNames(),
      "Made bindable property invisible"
    ).toEqual([]);
    Serializer.findProperty("bindingstester", "strProperty").visible = true;
    expect(
      new BindingsTester().bindings.getNames(),
      "Made bindable property visible again"
    ).toEqual(["strProperty"]);
  });

  test("Dynamic Panel, getNames()", () => {
    expect(
      new QuestionPanelDynamicModel("q1").bindings.getNames(),
      "One bindable property"
    ).toEqual(["panelCount"]);
  });

  test("onPropertyValueChangedCallback is not changed on changing bindings", () => {
    const survey = new SurveyModel({
      elements: [
        { name: "q1", type: "text", defaultValue: 3 },
        {
          name: "matrix1",
          type: "matrixdynamic",
          columns: [{ name: "col1" }],
        },
      ],
    });
    let e_name, e_oldValue, e_newValue, e_sender;
    let counter = 0;
    survey.onPropertyValueChangedCallback = (
      name: string,
      oldValue: any,
      newValue: any,
      sender: Base,
      arrayChanges: ArrayChanges
    ) => {
      e_name = name;
      e_oldValue = oldValue;
      e_newValue = newValue;
      e_sender = sender;
      counter++;
    };
    var matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix1");
    const bindingJSON = {
      rowCount: "q1",
    };
    matrix.bindings.setBinding("rowCount", "q1");
    expect(counter, "#1, Binding is changed").toBe(1);
    expect(e_name, "#1, name").toBe("bindings");
    expect(e_oldValue, "#1, oldValue").toBeFalsy();
    expect(e_newValue, "#1, newValue").toEqual(bindingJSON);
    expect(e_sender.name, "#1, sender").toBe("matrix1");
    matrix.bindings.setBinding("rowCount", "");
    expect(counter, "#2, Binding is changed").toBe(2);
    expect(e_name, "#2, name").toBe("bindings");
    expect(e_oldValue, "#2, oldValue").toEqual(bindingJSON);
    expect(e_newValue, "#2, newValue").toEqual(undefined);
    expect(e_sender.name, "#2, sender").toBe("matrix1");
    matrix.bindings.setJson(bindingJSON);
    expect(counter, "#3, Binding is changed").toBe(3);
    expect(e_name, "#3, name").toBe("bindings");
    expect(e_oldValue, "#3, oldValue").toEqual(undefined);
    expect(e_newValue, "#3, newValue").toEqual(bindingJSON);
    expect(e_sender.name, "#3, sender").toBe("matrix1");
  });

  test("Dynamic Matrix, bind rowCount and expression column", () => {
    var survey = new SurveyModel({
      elements: [
        { name: "q1", type: "text" },
        {
          name: "matrix1",
          type: "matrixdynamic",
          columns: [
            { name: "col1", cellType: "expression", expression: "'Row ' + {rowIndex}" },
          ],
          rowCount: 0,
          bindings: {
            rowCount: "q1",
          },
        },
      ],
    });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix1");
    expect(matrix.rowCount, "row count is 0 by default").toBe(0);
    survey.setValue("q1", 3);
    expect(matrix.rowCount, "bindable question value is 3").toBe(3);
    expect(matrix.visibleRows.length, "visible rows is 3").toBe(3);
    expect(matrix.value, "expression set correct value").toEqual([
      { col1: "Row 1" },
      { col1: "Row 2" },
      { col1: "Row 3" },
    ]);
  });

  test("Bindings - do not store incorrect values", () => {
    var survey = new SurveyModel({
      elements: [
        { name: "q1", type: "text" },
        {
          name: "q2",
          type: "matrixdynamic",
          bindings: {
            rowCount: "q1",
            pos: {
              pos: {
                start: 1,
                end: 10,
              },
              start: 20,
              end: 30,
            },
          },
        },
      ],
    });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("q2");
    expect(matrix.toJSON(), "toJSON #1").toEqual({
      name: "q2",
      bindings: { rowCount: "q1" },
    });
    matrix.bindings.setBinding("dummy", "val1");
    expect(matrix.toJSON(), "toJSON #2").toEqual({
      name: "q2",
      bindings: { rowCount: "q1" },
    });
  });
  test("bindings.panelCount: the value change of the Dynamic Panel is announced, Issue#12585", () => {
    const survey = createCountSurvey(boundPanelJson);
    checkCountChanges(survey, panelCountTarget(survey));
  });
  test("bindings.rowCount: the value change of the Dynamic Matrix is announced, Issue#12585", () => {
    const survey = createCountSurvey(boundMatrixJson);
    checkCountChanges(survey, matrixCountTarget(survey));
  });
  test("bindings.panelCount: onValueChanged corrects the count, Issue#12585", () => {
    const survey = createCountSurvey(boundPanelJson);
    checkCountCorrectedByHandler(survey, panelCountTarget(survey));
  });
  test("bindings.rowCount: onValueChanged corrects the count, Issue#12585", () => {
    const survey = createCountSurvey(boundMatrixJson);
    checkCountCorrectedByHandler(survey, matrixCountTarget(survey));
  });
  test("bindings.panelCount: onValueChanged lowers the count while a panel is removed, Issue#12585", () => {
    const survey = createCountSurvey(boundPanelJson);
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("q");
    const target = panelCountTarget(survey);
    survey.setValue("count", 3);
    target.answer(["a", "b", "c"]);
    // The removal writes the count down, the handler lowers it once more
    survey.onValueChanged.add((sender, options) => {
      if (options.name === "count" && options.value === 2) sender.setValue("count", 1);
    });
    target.remove(0);
    expect(survey.getValue("count"), "count is lowered").toBe(1);
    expect(target.count(), "the bound count follows the lowered value").toBe(1);
    expect(panel.panels[0].getQuestionByName("answer").value, "the panel left shows its record").toBe("b");
    expect(survey.getValue("q"), "the removed record is gone, the records follow the lowered count").toEqual([{ answer: "b" }]);
    expect(survey.getValue("len"), "expression question").toBe(1);
  });
  test("bindings.rowCount: the row onValueChanged adds while a row is removed shows no answer, Issue#12585", () => {
    const survey = createCountSurvey(boundMatrixJson);
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("q");
    const target = matrixCountTarget(survey);
    survey.setValue("count", 2);
    target.answer(["a", "b"]);
    // The removal writes the count down, the handler raises it again
    survey.onValueChanged.add((sender, options) => {
      if (options.name === "count" && options.value < 2) sender.setValue("count", 2);
    });
    target.remove(0);
    expect(survey.getValue("q"), "the removed record is gone, the added row has its record").toEqual([{ answer: "b" }, {}]);
    expect(matrix.visibleRows[0].cells[0].question.value, "the row left shows its record").toBe("b");
    expect(matrix.visibleRows[1].cells[0].question.value, "the added row shows its empty record").toBeUndefined();
  });
  test("bindings.rowCount: onValueChanged lowers the count while a row is removed, Issue#12585", () => {
    const survey = createCountSurvey(boundMatrixJson);
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("q");
    const target = matrixCountTarget(survey);
    survey.setValue("count", 3);
    target.answer(["a", "b", "c"]);
    // The removal writes the count down, the handler lowers it once more
    survey.onValueChanged.add((sender, options) => {
      if (options.name === "count" && options.value === 2) sender.setValue("count", 1);
    });
    target.remove(0);
    expect(survey.getValue("count"), "count is lowered").toBe(1);
    expect(target.count(), "the bound count follows the lowered value").toBe(1);
    expect(survey.getValue("q"), "the removed record is gone, the records follow the lowered count").toEqual([{ answer: "b" }]);
    expect(matrix.visibleRows.map(row => row.cells[0].question.value), "the row left shows its record").toEqual(["b"]);
    expect(survey.getValue("len"), "expression question").toBe(1);
  });
  test("bindings.panelCount: the bound count follows a removal under paging, Issue#12585", () => {
    const survey = createCountSurvey({ ...boundPanelJson, pageSize: 2 });
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("q");
    survey.setValue("count", 4);
    survey.setValue("q", [{ answer: "a" }, { answer: "b" }, { answer: "c" }, { answer: "d" }]);
    panel.removePanel(1);
    expect(survey.getValue("count"), "the bound question follows").toBe(3);
    expect(panel.panelCount, "the count").toBe(3);
    expect(survey.getValue("q"), "the others keep their answers").toEqual([{ answer: "a" }, { answer: "c" }, { answer: "d" }]);
    expect(panel.panels.map(p => p.getQuestionByName("answer").value), "the page shows the next record").toEqual(["a", "c"]);
    expect(survey.getValue("len"), "expression question").toBe(3);
  });
  [0, 2].forEach(pageSize => {
    test("bindings.panelCount: the bound count follows a removal after the count was changed, pageSize: " + pageSize + ", Issue#12585", () => {
      const survey = createCountSurvey({ ...boundPanelJson, pageSize: pageSize });
      const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("q");
      survey.setValue("count", 3);
      survey.setValue("q", [{ answer: "a" }, { answer: "b" }, { answer: "c" }]);
      panel.removePanel(0);
      expect(survey.getValue("count"), "the first removal").toBe(2);
      panel.addPanel();
      expect(survey.getValue("count"), "the add").toBe(3);
      expect(panel.panelCount, "the add: one panel").toBe(3);
      expect(survey.getValue("q"), "the add: one record").toEqual([{ answer: "b" }, { answer: "c" }, {}]);
      panel.removePanel(0);
      expect(survey.getValue("count"), "the second removal").toBe(2);
      expect(panel.panelCount, "the second removal: the count").toBe(2);
      expect(survey.getValue("q"), "the second removal: the records").toEqual([{ answer: "c" }, {}]);
      expect(survey.getValue("len"), "expression question").toBe(2);
    });
    test("bindings.panelCount: a removal down to the authored panelCount reaches the bound question, pageSize: " + pageSize + ", Issue#12585", () => {
      const survey = createCountSurvey({ ...boundPanelJson, panelCount: 2, pageSize: pageSize });
      const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("q");
      survey.setValue("count", 3);
      survey.setValue("q", [{ answer: "a" }, { answer: "b" }, { answer: "c" }]);
      panel.removePanel(0);
      expect(survey.getValue("count"), "the bound question follows").toBe(2);
      expect(survey.getValue("q"), "the others keep their answers").toEqual([{ answer: "b" }, { answer: "c" }]);
    });
    test("bindings.panelCount: the removal of the only panel reaches the bound question, pageSize: " + pageSize + ", Issue#12585", () => {
      const survey = createCountSurvey({ ...boundPanelJson, pageSize: pageSize });
      const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("q");
      survey.setValue("count", 1);
      panel.removePanel(0);
      expect(panel.panelCount, "no panels").toBe(0);
      expect(survey.getValue("count"), "the bound question follows").toBe(0);
    });
  });
  test("bindings.panelCount: an add under paging adds one record, Issue#12585", () => {
    const survey = createCountSurvey({ ...boundPanelJson, pageSize: 2 });
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("q");
    survey.setValue("count", 3);
    survey.setValue("q", [{ answer: "a" }, { answer: "b" }, { answer: "c" }]);
    panel.addPanel();
    expect(survey.getValue("count"), "the bound question follows").toBe(4);
    expect(panel.panelCount, "the count").toBe(4);
    expect(survey.getValue("q"), "one record is added").toEqual([{ answer: "a" }, { answer: "b" }, { answer: "c" }, {}]);
    expect(survey.getValue("len"), "expression question").toBe(4);
  });
});
