import { describe, test, expect } from "vitest";
import { SurveyModel } from "../src/survey";
import "../src/question_text";
import "../src/question_expression";
import { QuestionPanelDynamicModel } from "../src/question_paneldynamic";
import { QuestionMatrixDynamicModel } from "../src/question_matrixdynamic";

function createSurvey(element: any): SurveyModel {
  return new SurveyModel({
    calculatedValues: [{ name: "yesCount", expression: "countInArray({q}, 'answer', \"{answer} = 'yes'\")" }],
    elements: [{ type: "text", name: "count", inputType: "number" }, element,
      { type: "expression", name: "len", expression: "{q.length}" }]
  });
}
function checkCountChanges(survey: SurveyModel, answerAll: () => void, removeFirst: () => void): void {
  const changed: Array<string> = [];
  survey.onValueChanged.add((_, options) => changed.push(options.name));

  survey.setValue("count", 3);
  expect(changed.filter(name => name === "q"), "count goes up: the value change is announced once").toHaveLength(1);
  expect(survey.getValue("len"), "count goes up").toBe(3);

  answerAll();
  expect(survey.getVariable("yesCount"), "every item is answered").toBe(3);

  changed.length = 0;
  survey.setValue("count", 1);
  expect(changed.filter(name => name === "q"), "count goes down: the value change is announced once").toHaveLength(1);
  expect(survey.getVariable("yesCount"), "count goes down: calculated value").toBe(1);
  expect(survey.getValue("len"), "count goes down: expression question").toBe(1);

  survey.setValue("count", 2);
  answerAll();
  removeFirst();
  expect(survey.getValue("q"), "removal: the other item keeps its answer").toEqual([{ answer: "yes" }]);
  expect(survey.getValue("count"), "removal: the bound question follows").toBe(1);
  expect(survey.getVariable("yesCount"), "removal: calculated value").toBe(1);
  expect(survey.getValue("len"), "removal: expression question").toBe(1);
}

describe("Issue#12585: a value changed by a count binding is announced", () => {
  test("Dynamic Panel, bindings.panelCount", () => {
    const survey = createSurvey({ type: "paneldynamic", name: "q", bindings: { panelCount: "count" },
      templateElements: [{ type: "text", name: "answer" }] });
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("q");
    checkCountChanges(survey,
      () => panel.panels.forEach(p => { p.getQuestionByName("answer").value = "yes"; }),
      () => panel.removePanel(0));
  });
  test("Dynamic Matrix, bindings.rowCount", () => {
    const survey = createSurvey({ type: "matrixdynamic", name: "q", rowCount: 0, bindings: { rowCount: "count" },
      columns: [{ name: "answer", cellType: "text" }] });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("q");
    checkCountChanges(survey,
      () => matrix.visibleRows.forEach(row => { row.cells[0].question.value = "yes"; }),
      () => matrix.removeRow(0));
  });
});
