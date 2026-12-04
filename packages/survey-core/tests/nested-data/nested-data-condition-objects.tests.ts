import { describe, test, expect } from "vitest";
import { SurveyModel } from "../../src/survey";
import { Question } from "../../src/question";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { QuestionMatrixDropdownModel } from "../../src/question_matrixdropdown";
import "../../src/question_text";

function conditionNames(question: Question, context: any): Array<string> {
  const objs: Array<any> = [];
  question.addConditionObjectsByContext(objs, context);
  return objs.map(obj => obj.name);
}
function findQuestion(survey: SurveyModel, name: string): Question {
  return survey.getAllQuestions(false, true).filter(q => q.name === name)[0];
}
const recordsJson = (dataNesting: string): any => ({
  dataNesting: dataNesting,
  elements: [
    { type: "paneldynamic", name: "pd", panelCount: 1, templateElements: [
      { type: "text", name: "t1" },
      { type: "panel", name: "ap", valueName: "address", elements: [{ type: "text", name: "street" }] }] },
    { type: "matrixdropdown", name: "m", rows: ["r1"], columns: [{ name: "c1" }], detailPanelMode: "underRow", detailElements: [
      { type: "panel", name: "dp", valueName: "address", elements: [{ type: "text", name: "zip" }] },
      { type: "text", name: "d1" }] },
    { type: "panel", name: "outer", valueName: "address", elements: [
      { type: "paneldynamic", name: "pd2", valueName: "pdv", panelCount: 1, templateElements: [{ type: "text", name: "x", valueName: "xv" }] },
      { type: "matrixdropdown", name: "m2", rows: ["r1"], columns: [{ name: "c1" }] }] }
  ]
});

describe("the condition entries of a records question follow the data nesting (nested data, survey-library #12233)", () => {
  test("a dynamic panel: the key of a nesting panel inside the template comes after the index", () => {
    const survey = new SurveyModel(recordsJson("auto"));
    const pd = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
    expect(conditionNames(pd, false)).toEqual(["pd[0].t1", "pd[0].address.street"]);
    survey.data = { pd: [{ address: { street: "S" } }] };
    expect(survey.runExpression("{pd[0].address.street}")).toBe("S");
  });
  test("a dynamic panel: the record's own entries keep {panel.street}, which reads the value", () => {
    const survey = new SurveyModel(recordsJson("auto"));
    const pd = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
    const t1 = pd.template.getQuestionByName("t1");
    expect(conditionNames(pd, t1)).toEqual(["pd[0].t1", "pd[0].address.street", "panel.street"]);
    expect(conditionNames(pd, true)).toEqual(["pd[0].t1", "pd[0].address.street", "pd.panel.t1", "pd.panel.street"]);
    survey.data = { pd: [{ address: { street: "S" } }] };
    const record = pd.panels[0];
    const q = record.getQuestionByName("t1");
    q.visibleIf = "{panel.street} = 'S'";
    expect(q.isVisible).toBe(true);
    q.visibleIf = "{panel.street} = 'X'";
    expect(q.isVisible).toBe(false);
  });
  test("a matrix with a detail panel: the key of a nesting panel comes after the row, for a row and for row.", () => {
    const survey = new SurveyModel(recordsJson("auto"));
    const m = <QuestionMatrixDropdownModel>survey.getQuestionByName("m");
    expect(conditionNames(m, false)).toEqual(["m.r1.c1", "m.r1.address.zip", "m.r1.d1"]);
    const d1 = m.detailPanel.getQuestionByName("d1");
    expect(conditionNames(m, d1)).toEqual(["m.r1.c1", "m.r1.address.zip", "m.r1.d1", "row.c1", "row.address.zip"]);
    survey.data = { m: { r1: { address: { zip: "Z" } } } };
    expect(survey.runExpression("{m.r1.address.zip}")).toBe("Z");
    const row = m.visibleRows[0];
    row.showDetailPanel();
    const rowD1 = row.detailPanel.getQuestionByName("d1");
    rowD1.visibleIf = "{row.address.zip} = 'Z'";
    expect(rowD1.isVisible).toBe(true);
    rowD1.visibleIf = "{row.address.zip} = 'X'";
    expect(rowD1.isVisible).toBe(false);
  });
  test("a records question inside a nesting panel is listed by its variable from the root", () => {
    const survey = new SurveyModel(recordsJson("auto"));
    const pd2 = <QuestionPanelDynamicModel>findQuestion(survey, "pd2");
    const m2 = findQuestion(survey, "m2");
    expect(conditionNames(pd2, false)).toEqual(["address.pdv[0].xv"]);
    expect(conditionNames(pd2, true)).toEqual(["address.pdv[0].xv", "address.pdv.panel.xv"]);
    expect(conditionNames(m2, false)).toEqual(["address.m2.r1.c1"]);
    survey.data = { address: { pdv: [{ xv: "X" }], m2: { r1: { c1: "C" } } } };
    expect(survey.runExpression("{address.pdv[0].xv}")).toBe("X");
    expect(survey.runExpression("{address.m2.r1.c1}")).toBe("C");
  });
  test("a dynamic panel in a template's nesting panel: the outer index, the key, then the inner records", () => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [
      { type: "paneldynamic", name: "pd", panelCount: 1, templateElements: [
        { type: "panel", name: "ap", valueName: "address", elements: [
          { type: "paneldynamic", name: "inner", valueName: "iv", panelCount: 1, templateElements: [{ type: "text", name: "y" }] }] }] }] });
    const pd = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
    expect(conditionNames(pd, false)).toEqual(["pd[0].address.iv[0].y"]);
    survey.data = { pd: [{ address: { iv: [{ y: "Y" }] } }] };
    expect(survey.runExpression("{pd[0].address.iv[0].y}")).toBe("Y");
  });
  test("\"none\": the entries as before", () => {
    const survey = new SurveyModel(recordsJson("none"));
    const pd = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
    const m = <QuestionMatrixDropdownModel>survey.getQuestionByName("m");
    expect(conditionNames(pd, true)).toEqual(["pd[0].t1", "pd[0].street", "pd.panel.t1", "pd.panel.street"]);
    expect(conditionNames(m, m.detailPanel.getQuestionByName("d1"))).toEqual(["m.r1.c1", "m.r1.zip", "m.r1.d1", "row.c1", "row.zip"]);
    expect(conditionNames(survey.getQuestionByName("pd2"), false)).toEqual(["pdv[0].xv"]);
    expect(conditionNames(survey.getQuestionByName("m2"), false)).toEqual(["m2.r1.c1"]);
  });
});
