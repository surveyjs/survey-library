import { describe, test, expect, afterEach } from "vitest";
import { SurveyModel } from "../../src/survey";
import { Question } from "../../src/question";
import { PanelModel } from "../../src/panel";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { QuestionMatrixDynamicModel } from "../../src/question_matrixdynamic";
import { ComponentCollection, QuestionCompositeModel } from "../../src/question_custom";
import "../../src/question_text";

// Every holder of values by key is a data scope with a parent: the survey's root, a nesting panel, a record (a
// dynamic panel's item, a matrix row) and a composite's content. A question's value scope is the holder of its value.

const json = (dataNesting: string = "auto"): any => ({ dataNesting: dataNesting, elements: [
  { type: "text", name: "r", valueName: "rv" },
  { type: "text", name: "street" },
  { type: "text", name: "top" },
  { type: "panel", name: "box", valueName: "box", elements: [{ type: "text", name: "b" }] },
  { type: "paneldynamic", name: "items", panelCount: 1, templateElements: [
    { type: "text", name: "title" },
    { type: "panel", name: "p1", valueName: "address", elements: [{ type: "text", name: "street" }] }
  ] },
  { type: "matrixdynamic", name: "rows", rowCount: 1, detailPanelMode: "underRow", columns: [{ name: "col1", cellType: "text" }],
    detailElements: [
      { type: "text", name: "note" },
      { type: "panel", name: "p2", valueName: "address", elements: [{ type: "text", name: "street" }] }
    ] },
  { type: "boxed", name: "c" }
] });
const data = {
  rv: "root", street: "root street", top: "root top", box: { b: "in box" },
  items: [{ title: "T", address: { street: "S1" } }],
  rows: [{ col1: "C", note: "N", address: { street: "S2" } }],
  c: { top: "CT", box: { w: "W" } }
};
function addBoxComponent(): void {
  ComponentCollection.Instance.add({
    name: "boxed",
    elementsJSON: [
      { type: "text", name: "top" },
      { type: "panel", name: "inner", valueName: "box", elements: [{ type: "text", name: "w" }] }
    ]
  });
}
type Holders = { [name: string]: Question };
function createSurvey(dataNesting?: string): { survey: SurveyModel, qs: Holders } {
  addBoxComponent();
  const survey = new SurveyModel(json(dataNesting));
  survey.data = data;
  const all = (name: string): Question => survey.getAllQuestions(false, true).filter(q => q.name === name)[0];
  const item = <PanelModel>(<QuestionPanelDynamicModel>all("items")).panels[0];
  const row = (<QuestionMatrixDynamicModel>all("rows")).visibleRows[0];
  row.showDetailPanel();
  const content = (<QuestionCompositeModel>all("c")).contentPanel;
  const qs: Holders = {
    "the root": all("r"),
    "a nesting panel": <Question>survey.getAllQuestions().filter(q => q.name === "b")[0],
    "a dynamic panel's record": <Question>item.getQuestionByName("title"),
    "a matrix row's cell": row.getQuestionByColumnName("col1"),
    "a matrix detail question": <Question>row.detailPanel.getQuestionByName("note"),
    "a composite's content question": <Question>content.getQuestionByName("top"),
    "a nesting panel inside a record": <Question>item.getQuestionByName("street"),
    "a nesting panel inside a matrix row": <Question>row.detailPanel.getQuestionByName("street"),
    "a nesting panel inside a composite": <Question>content.getQuestionByName("w")
  };
  return { survey, qs };
}
const paths: { [name: string]: Array<string> } = {
  "the root": ["rv"],
  "a nesting panel": ["box", "b"],
  "a dynamic panel's record": ["title"],
  "a matrix row's cell": ["col1"],
  "a matrix detail question": ["note"],
  "a composite's content question": ["top"],
  "a nesting panel inside a record": ["address", "street"],
  "a nesting panel inside a matrix row": ["address", "street"],
  "a nesting panel inside a composite": ["box", "w"]
};

describe("one scope chain: a question reads its value through its value scope", () => {
  afterEach(() => {
    ComponentCollection.Instance.clear();
  });
  Object.keys(paths).forEach(holder => {
    test("the value scope holds the value: " + holder, () => {
      const q = createSurvey().qs[holder];
      expect(q.isEmpty(), "the question has a value").toBe(false);
      expect(q.getValueScope().getValue(q.getValueName())).toEqual(q.value);
    });
    test("the data path does not change: " + holder, () => {
      expect(createSurvey().qs[holder].getDataPath()).toEqual(paths[holder]);
    });
  });
  test("a panel with valueName inside a record does not nest under \"none\": its question's value scope is the record", () => {
    const { qs } = createSurvey("none");
    const street = qs["a nesting panel inside a record"];
    const title = qs["a dynamic panel's record"];
    expect(street.getValueScope(), "the record item").toBe(title.data);
    expect(title.getValueScope()).toBe(title.data);
    expect(street.getValueScope().getValue("street")).toBeUndefined();
    expect(street.getDataPath()).toEqual(["street"]);
  });
});

describe("one scope chain: the parents", () => {
  afterEach(() => {
    ComponentCollection.Instance.clear();
  });
  test("a data path starts where the chain ends: the root, a record, a composite's content", () => {
    const { survey, qs } = createSurvey();
    const scope = (holder: string): any => qs[holder].getValueScope();
    const root = survey.getRootDataScope();
    expect(scope("the root")).toBe(root);
    expect(root.getParentScope(), "the root").toBeNull();
    expect(root.getDataPath()).toEqual([]);
    expect(scope("a nesting panel").getParentScope(), "a nesting panel at the root").toBe(root);
    ["a dynamic panel's record", "a matrix row's cell", "a composite's content question"].forEach(holder => {
      expect(scope(holder).getParentScope(), holder).toBeNull();
      expect(scope(holder).getDataPath(), holder).toEqual([]);
    });
    expect(scope("a matrix detail question"), "a row's detail question and its cell").toBe(scope("a matrix row's cell"));
    expect(scope("a nesting panel inside a record").getParentScope()).toBe(scope("a dynamic panel's record"));
    expect(scope("a nesting panel inside a matrix row").getParentScope()).toBe(scope("a matrix row's cell"));
    expect(scope("a nesting panel inside a composite").getParentScope()).toBe(scope("a composite's content question"));
  });
});

describe("one scope chain: the questions sharing a value inside a record or a composite are the root's", () => {
  afterEach(() => {
    ComponentCollection.Instance.clear();
  });
  const sharers = (q: Question): Array<string> =>
    (<any>q.getValueScope()).getQuestionsSharingValue(q).map((s: Question) => s.name + (s.parent ? "@" + s.parent.name : ""));
  test("a composite's content question and a root question on its value name", () => {
    const { qs } = createSurvey();
    expect(sharers(qs["a composite's content question"])).toEqual(["top@page1"]);
  });
  test("a question inside a nesting panel inside a record and a root question on its value name", () => {
    const { qs } = createSurvey();
    expect(sharers(qs["a nesting panel inside a record"])).toEqual(["street@page1"]);
    expect(sharers(qs["a nesting panel inside a matrix row"])).toEqual(["street@page1"]);
  });
});

describe("one scope chain: a composite wrapped by a custom question keeps its holder's empty-values rule", () => {
  afterEach(() => {
    ComponentCollection.Instance.clear();
  });
  const keepOn = { runtimeSettings: { keepEmptyValues: true } };
  const addWrappedComponents = (): void => {
    ComponentCollection.Instance.add({ name: "address", elementsJSON: [{ type: "text", name: "street" }, { type: "text", name: "city" }] });
    ComponentCollection.Instance.add({ name: "nbox", elementsJSON: [
      { type: "text", name: "top" },
      { type: "panel", name: "inner", valueName: "box", elements: [{ type: "text", name: "w" }, { type: "text", name: "w2" }] }
    ] });
    ComponentCollection.Instance.add({ name: "wrap", questionJSON: { type: "address" } });
    ComponentCollection.Instance.add({ name: "nwrap", questionJSON: { type: "nbox" } });
  };
  const contentOf = (wrap: any, name: string): Question =>
    (<QuestionCompositeModel>wrap.contentQuestion).contentPanel.questions.filter(q => q.name === name)[0];
  const recordWrap = (survey: SurveyModel): any => (<QuestionPanelDynamicModel>survey.getQuestionByName("pd")).panels[0].getQuestionByName("wr");
  test("inside a record an empty content value is removed", () => {
    addWrappedComponents();
    const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "pd", templateElements: [{ type: "wrap", name: "wr" }] }] }, keepOn);
    survey.data = { pd: [{ wr: { street: "", city: "a" } }] };
    contentOf(recordWrap(survey), "city").value = "b";
    expect(survey.data).toEqual({ pd: [{ wr: { city: "b" } }] });
  });
  test("inside a record an empty value in a nesting panel of the content is removed", () => {
    addWrappedComponents();
    const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "pd", templateElements: [{ type: "nwrap", name: "wr" }] }] }, keepOn);
    survey.data = { pd: [{ wr: { top: "t", box: { w: "x", w2: "y" } } }] };
    contentOf(recordWrap(survey), "w").value = "";
    expect(survey.data).toEqual({ pd: [{ wr: { top: "t", box: { w2: "y" } } }] });
  });
  test("at the root the survey's keepEmptyValues applies", () => {
    addWrappedComponents();
    const survey = new SurveyModel({ elements: [{ type: "wrap", name: "wr" }] }, keepOn);
    survey.data = { wr: { street: "", city: "a" } };
    contentOf(survey.getQuestionByName("wr"), "city").value = "b";
    expect(survey.data).toEqual({ wr: { street: "", city: "b" } });
  });
});
