import { describe, test, expect } from "vitest";
import { SurveyModel } from "../../src/survey";
import { Question } from "../../src/question";
import { PanelModel } from "../../src/panel";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { QuestionMatrixDynamicModel } from "../../src/question_matrixdynamic";
import { ComponentCollection } from "../../src/question_custom";
import { hasRecordKeyLevel, hasRecordDataNesting } from "../../src/nested-data/record-key-level";
import "../../src/question_checkbox";
import "../../src/question_text";

// A choice panel's questions are keys of the level that holds the select question, and so names of its name scope:
// the survey's, a nesting container's, a record's and a records template's.

const choices = (inner: Array<any> = [{ type: "text", name: "inner" }]): any =>
  ({ type: "checkbox", name: "c", choices: [{ value: 1, elements: inner }, 2] });
// The question inside the first choice panel of the select question c.
const innerOf = (owner: { getQuestionByName(name: string): Question }): Question =>
  (<any>owner.getQuestionByName("c")).choices[0].panel.questions[0];
const checkPath = (survey: SurveyModel, q: Question, path: string): void => {
  expect(survey.getElementNamePath(q), "the path of " + path).toBe(path);
  expect(survey.getQuestionByName(path), "found by " + path).toBe(q);
};

describe("nested data: a name inside a choice panel, by the survey and inside a records question", () => {
  test("at the survey root and inside a nesting container", () => {
    const root = new SurveyModel({ dataNesting: "auto", elements: [choices()] });
    checkPath(root, innerOf(root), "inner");
    const survey = new SurveyModel({ dataNesting: "auto", elements: [{ type: "panel", name: "box", valueName: "box", elements: [choices()] }] });
    checkPath(survey, innerOf(<PanelModel>survey.getPanelByName("box")), "box.inner");
  });
  test("a dynamic panel's template and a built panel", () => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [
      { type: "paneldynamic", name: "pd", panelCount: 1, templateElements: [choices()] }
    ] });
    const pd = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
    checkPath(survey, innerOf(pd.template), "pd.inner");
    expect(survey.getQuestionByName("PD.INNER", true), "letter case ignored").toBe(innerOf(pd.template));
    const built = innerOf(pd.panels[0]);
    expect((<any>pd.panels[0].data).findQuestionByName("inner"), "the built panel's record").toBe(built);
  });
  test("a dynamic panel's template: through a panel that holds no data, and inside a nesting panel", () => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [
      { type: "paneldynamic", name: "pd", panelCount: 1, templateElements: [
        { type: "panel", name: "plain", elements: [choices()] },
        { type: "panel", name: "np", valueName: "addr", elements: [{ type: "checkbox", name: "c2", choices: [{ value: 1, elements: [{ type: "text", name: "deep" }] }] }] }
      ] }
    ] });
    const pd = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
    checkPath(survey, innerOf(<PanelModel>pd.template.getElementByName("plain")), "pd.inner");
    const deep = (<any>pd.template.getQuestionByName("c2")).choices[0].panel.questions[0];
    checkPath(survey, deep, "pd.np.deep");
    expect(survey.getQuestionByName("pd.deep"), "a nesting panel's name stays in its scope").toBeNull();
  });
  test("a dynamic panel's template: a nesting panel and a plain panel inside a choice panel", () => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [
      { type: "paneldynamic", name: "pd", panelCount: 1, templateElements: [choices([
        { type: "panel", name: "cnp", valueName: "cn", elements: [{ type: "text", name: "cd" }] },
        { type: "panel", name: "pp", elements: [{ type: "text", name: "pq" }] }
      ])] }
    ] });
    const pd = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
    const cp: PanelModel = (<any>pd.template.getQuestionByName("c")).choices[0].panel;
    checkPath(survey, cp.getQuestionByName("cd"), "pd.cnp.cd");
    checkPath(survey, cp.getQuestionByName("pq"), "pd.pq");
    expect(survey.getElementNamePath(cp.getElementByName("cnp"))).toBe("pd.cnp");
    expect(survey.getPanelByName("pd.cnp"), "a nesting panel by its path").toBe(cp.getElementByName("cnp"));
    expect(survey.getPanelByName("pd.pp"), "a plain panel by its path").toBe(cp.getElementByName("pp"));
  });
  test("a dynamic panel's template: a choice panel's question comes before a later question of the same name, as in a built panel", () => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [
      { type: "paneldynamic", name: "pd", panelCount: 1, templateElements: [choices([{ type: "text", name: "x" }]), { type: "text", name: "x" }] }
    ] });
    const pd = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
    const choiceX = (owner: PanelModel): Question => (<any>owner.getQuestionByName("c")).choices[0].panel.questions[0];
    expect(survey.getQuestionByName("pd.x")).toBe(choiceX(pd.template));
    expect((<any>pd.panels[0].data).findQuestionByName("x")).toBe(choiceX(pd.panels[0]));
  });
  test("a dynamic panel's template: a custom question's choice panel", () => {
    ComponentCollection.Instance.add({ name: "choicescustom", questionJSON: choices() });
    try {
      const survey = new SurveyModel({ dataNesting: "auto", elements: [
        { type: "paneldynamic", name: "pd", panelCount: 1, templateElements: [{ type: "choicescustom", name: "cc" }] }
      ] });
      const pd = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
      const cc: any = pd.template.getQuestionByName("cc");
      checkPath(survey, cc.contentQuestion.choices[0].panel.questions[0], "pd.inner");
    } finally {
      ComponentCollection.Instance.clear();
    }
  });
  test("a matrix's detail panel template and a row's detail panel", () => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [
      { type: "matrixdynamic", name: "m", rowCount: 1, detailPanelMode: "underRow", columns: [{ name: "c1" }], detailElements: [choices()] }
    ] });
    const m = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    checkPath(survey, innerOf(m.detailPanel), "m.inner");
    const row: any = m.visibleRows[0];
    row.showDetailPanel();
    expect(row.findQuestionByName("inner"), "the row's record").toBe(innerOf(row.detailPanel));
  });
});

describe("nested data: a records template whose only nesting panel is inside a choice panel", () => {
  const json = { dataNesting: "auto", elements: [{ type: "paneldynamic", name: "pd", panelCount: 1, templateElements: [
    { type: "text", name: "a" },
    choices([{ type: "panel", name: "np", valueName: "addr", elements: [{ type: "text", name: "street" }] }])
  ] }] };
  test("its records need a key level, and a panel of it nests", () => {
    const pd = <QuestionPanelDynamicModel>new SurveyModel(json).getQuestionByName("pd");
    expect(hasRecordKeyLevel(pd.template.elements)).toBe(true);
    expect(hasRecordDataNesting(pd.template.elements)).toBe(true);
  });
  test("the record's fields stay the template's questions, the nesting panel's question is none of them", () => {
    const survey = new SurveyModel(json);
    const pd = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
    expect((<any>pd).getRecordTemplateFieldQuestions(pd.template).map((q: Question) => q.name)).toEqual(["a", "c"]);
    const c = pd.panels[0].getQuestionByName("c");
    c.value = [1];
    (<any>c).choices[0].panel.getQuestionByName("street").value = "Main 5";
    expect(survey.data).toEqual({ pd: [{ c: [1], addr: { street: "Main 5" } }] });
    expect(pd.getRecordNestedUnknownPaths({ c: [1], addr: { street: "x", foo: 1 } })).toEqual([["addr", "foo"]]);
  });
});
