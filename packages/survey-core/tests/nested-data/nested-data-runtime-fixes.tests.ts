import { describe, test, expect, afterEach } from "vitest";
import { SurveyModel } from "../../src/survey";
import { PanelModel } from "../../src/panel";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { ComponentCollection } from "../../src/question_custom";
import { lintSurvey } from "../../src/linter/index";

describe("nested data: a design-mode dataNesting change with a built dynamic panel", () => {
  test("a dynamic panel inside a panel with valueName", () => {
    const survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON({ elements: [{ type: "panel", name: "p", valueName: "v", elements: [{ type: "paneldynamic", name:
      "pd", panelCount: 1, templateElements: [{ type: "text", name: "a" }] }] }] });
    const pd = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
    expect(pd.panels.length, "the template panel is shown").toBe(1);
    survey.dataNesting = "auto";
    survey.dataNesting = "none";
    survey.dataNesting = "panel";
    survey.dataNesting = "page";
    expect(pd.panels[0].getQuestionByName("a"), "the shown panel keeps its question").toBeTruthy();
  });
  test("outside design mode the built panels keep showing their values", () => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [{ type: "panel", name: "p", valueName: "v", elements: [
      { type: "paneldynamic", name: "pd", templateElements: [{ type: "text", name: "a" }] }] }] });
    survey.data = { v: { pd: [{ a: "x" }] } };
    const pd = <QuestionPanelDynamicModel>survey.getQuestionByName("p.pd");
    expect(pd.panels[0].getQuestionByName("a").value).toBe("x");
    survey.dataNesting = "panel";
    survey.dataNesting = "auto";
    expect(pd.panels[0].getQuestionByName("a").value).toBe("x");
    pd.panels[0].getQuestionByName("a").value = "y";
    expect(survey.data).toEqual({ v: { pd: [{ a: "y" }] } });
  });
  test("a top-level dynamic panel through every mode", () => {
    const survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON({ elements: [{ type: "paneldynamic", name: "pd", panelCount: 1, templateElements: [{ type: "text", name: "a" }] }] });
    const pd = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
    expect(pd.panels.length).toBe(1);
    ["auto", "none", "panel", "none", "auto", "page", "none"].forEach(mode => { survey.dataNesting = <any>mode; });
    expect(pd.panels[0].getQuestionByName("a")).toBeTruthy();
  });
});

describe("nested data: a number as a valueName or as a name to look up", () => {
  test("a numeric panel valueName in JSON nests under its string key", () => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [{ type: "panel", name: "p", valueName: 7, elements: [{ type: "text", name: "i" }] }] });
    survey.getQuestionByName("p.i").value = "v";
    expect(survey.data).toEqual({ "7": { i: "v" } });
    const survey2 = new SurveyModel(survey.toJSON());
    survey2.data = { "7": { i: "w" } };
    expect(survey2.getQuestionByName("p.i").value).toBe("w");
  });
  test("a numeric valueName set at runtime is stored as a string", () => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [
      { type: "text", name: "q" },
      { type: "panel", name: "p", elements: [{ type: "text", name: "i" }] }
    ] });
    const q = survey.getQuestionByName("q");
    const panel = <PanelModel>survey.getPanelByName("p");
    q.valueName = <any>7;
    panel.valueName = <any>8;
    expect(q.valueName).toBe("7");
    expect(panel.valueName).toBe("8");
    q.value = "x";
    panel.getQuestionByName("i").value = "y";
    expect(survey.data).toEqual({ "7": "x", "8": { i: "y" } });
  });
  test("a numeric name set at runtime is stored as a string", () => {
    const survey = new SurveyModel({ elements: [{ type: "text", name: "q" }] });
    const q = survey.getQuestionByName("q");
    q.name = <any>7;
    expect(q.name).toBe("7");
    expect(survey.getQuestionByName("7")).toBe(q);
  });
  ["none", "auto"].forEach(mode => {
    [false, true].forEach(caseInsensitive => {
      test(`lookups by a number in "${mode}", ${caseInsensitive ? "case-insensitive" : "exact"}`, () => {
        const survey = new SurveyModel({ dataNesting: mode, elements: [
          { type: "text", name: "7" },
          { type: "panel", name: "p", valueName: "p", elements: [{ type: "text", name: "inner" }] },
          { type: "panel", name: "9" }
        ] });
        const q7 = survey.getQuestionByName("7");
        const inner = survey.getQuestionByName(mode === "none" ? "inner" : "p.inner");
        expect(survey.getQuestionByName(<any>7, caseInsensitive)).toBe(q7);
        expect(survey.getQuestionByName(<any>8, caseInsensitive)).toBeNull();
        expect(survey.getPanelByName(<any>9, caseInsensitive)).toBe(survey.getPanelByName("9"));
        expect(survey.getPanelByName(<any>8, caseInsensitive)).toBeNull();
        expect(survey.getElementByName(<any>7)).toBe(q7);
        expect(survey.getElementByName(<any>8)).toBeNull();
        expect(survey.getQuestionsByNames(<any>[7, 8], caseInsensitive)).toEqual([q7]);
        expect(inner.data.findQuestionByName(<any>7)).toBe(q7);
        expect(inner.data.findQuestionByName(<any>8)).toBeFalsy();
        expect(survey.getQuestionByVariable(<any>7)?.question).toBe(q7);
        expect(survey.getQuestionByVariable(<any>8)).toBeNull();
      });
    });
  });
});

describe("nested data: a blank panel valueName loaded from JSON", () => {
  const json = (): any => ({ dataNesting: "panel", elements: [
    { type: "panel", name: "p", valueName: "   ", elements: [{ type: "text", name: "a" }] },
    { type: "text", name: "b", visibleIf: "{p.a} = 'x'" }
  ] });
  test("the panel nests under its name, as with no valueName", () => {
    const survey = new SurveyModel(json());
    survey.getQuestionByName("p.a").value = "x";
    expect(survey.data).toEqual({ p: { a: "x" } });
    expect(survey.runExpression("{p.a}")).toBe("x");
    expect(survey.getQuestionByName("b").isVisible).toBe(true);
    survey.data = { p: { a: "y" } };
    expect(survey.getQuestionByName("p.a").value).toBe("y");
  });
  test("inside a record a blank valueName does not nest", () => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [{ type: "paneldynamic", name: "pd", panelCount: 1, templateElements: [
      { type: "panel", name: "p", valueName: "   ", elements: [{ type: "text", name: "a" }] }
    ] }] });
    const pd = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
    pd.panels[0].getQuestionByName("a").value = "x";
    expect(survey.data).toEqual({ pd: [{ a: "x" }] });
  });
  test("a padded valueName nests under the trimmed key", () => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [
      { type: "panel", name: "p", valueName: " addr ", elements: [{ type: "text", name: "a" }] }
    ] });
    survey.getQuestionByName("p.a").value = "x";
    expect(survey.data).toEqual({ addr: { a: "x" } });
  });
  test("the linter reads {p.a} as the runtime does", () => {
    expect(lintSurvey(json()).findings.filter(f => f.ruleId === "reference/unknown")).toEqual([]);
  });
});

describe("nested data: a single-question component's write inside a nesting container", () => {
  afterEach(() => { ComponentCollection.Instance.clear(); });
  const reported = (survey: SurveyModel): Array<string> => {
    const res: Array<string> = [];
    survey.onValueChanging.add((_, options) => { res.push("changing:" + options.name + ":" + options.question?.name); });
    survey.onValueChanged.add((_, options) => { res.push("changed:" + options.name + ":" + options.question?.name); });
    return res;
  };
  test("the events report the component question", () => {
    ComponentCollection.Instance.add({ name: "probetext", questionJSON: { type: "text" } });
    const survey = new SurveyModel({ dataNesting: "auto", elements: [
      { type: "panel", name: "p", valueName: "addr", elements: [{ type: "probetext", name: "c" }] }
    ] });
    const events = reported(survey);
    (<any>survey.getQuestionByName("p.c")).contentQuestion.value = "x";
    expect(survey.data).toEqual({ addr: { c: "x" } });
    expect(events).toEqual(["changing:addr:c", "changed:addr:c"]);
  });
  test("at the root the events report the component question", () => {
    ComponentCollection.Instance.add({ name: "probetext", questionJSON: { type: "text" } });
    const survey = new SurveyModel({ dataNesting: "auto", elements: [{ type: "probetext", name: "c" }] });
    const events = reported(survey);
    (<any>survey.getQuestionByName("c")).contentQuestion.value = "x";
    expect(events).toEqual(["changing:c:c", "changed:c:c"]);
  });
});

describe("nested data: an inner defaultValue after a key change", () => {
  const json = (dataNesting: string, panel: any): any => ({ dataNesting: dataNesting, elements: [
    Object.assign({ type: "panel", name: "p", elements: [{ type: "text", name: "q", defaultValue: "d" }] }, panel)
  ] });
  test("a valueName change", () => {
    const survey = new SurveyModel(json("auto", { valueName: "a" }));
    expect(survey.data).toEqual({ a: { q: "d" } });
    (<PanelModel>survey.getPanelByName("p")).valueName = "b";
    expect(survey.getQuestionByName("p.q").value).toBe("d");
    expect(survey.data.b).toEqual({ q: "d" });
  });
  test("a rename of a panel that nests by its name", () => {
    const survey = new SurveyModel(json("panel", {}));
    expect(survey.data).toEqual({ p: { q: "d" } });
    (<PanelModel>survey.getPanelByName("p")).name = "p2";
    expect(survey.getQuestionByName("p2.q").value).toBe("d");
    expect(survey.data.p2).toEqual({ q: "d" });
  });
  test("a dataNesting change", () => {
    const survey = new SurveyModel(json("none", { valueName: "a" }));
    expect(survey.data).toEqual({ q: "d" });
    survey.dataNesting = "auto";
    expect(survey.getQuestionByName("p.q").value).toBe("d");
    expect(survey.data).toEqual({ q: "d", a: { q: "d" } });
  });
  test("a dataNesting change that ends a panel's nesting", () => {
    const survey = new SurveyModel(json("panel", {}));
    expect(survey.data).toEqual({ p: { q: "d" } });
    survey.dataNesting = "auto";
    expect(survey.getQuestionByName("q").value).toBe("d");
    expect(survey.data).toEqual({ p: { q: "d" }, q: "d" });
    survey.dataNesting = "panel";
    expect(survey.data).toEqual({ p: { q: "d" }, q: "d" });
  });
  test("a move into a nesting panel", () => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [
      { type: "panel", name: "p", valueName: "a", elements: [{ type: "text", name: "q", defaultValue: "d" }] },
      { type: "panel", name: "o", valueName: "o" }
    ] });
    const p = <PanelModel>survey.getPanelByName("p");
    (<PanelModel>survey.getPanelByName("o")).addElement(p);
    expect(survey.getQuestionByName("o.p.q").value).toBe("d");
    expect(survey.data.o).toEqual({ a: { q: "d" } });
  });
  test("a valueName change of a panel inside a record", () => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [{ type: "paneldynamic", name: "pd", panelCount: 1, templateElements: [
      { type: "panel", name: "p", valueName: "a", elements: [{ type: "text", name: "q", defaultValue: "d" }] }
    ] }] });
    const pd = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
    expect(survey.data).toEqual({ pd: [{ a: { q: "d" } }] });
    (<PanelModel>pd.panels[0].getElementByName("p")).valueName = "b";
    expect(pd.panels[0].getQuestionByName("q").value).toBe("d");
    expect(survey.data.pd[0].b).toEqual({ q: "d" });
  });
  test("an answer cleared by the respondent is not replaced", () => {
    const survey = new SurveyModel(json("auto", { valueName: "a" }));
    survey.getQuestionByName("p.q").clearValue(false, true);
    (<PanelModel>survey.getPanelByName("p")).valueName = "b";
    expect(survey.getQuestionByName("p.q").isEmpty()).toBe(true);
    expect(survey.data).toEqual({});
  });
  test("a question whose key did not change gets no default", () => {
    const survey = new SurveyModel({ elements: [
      { type: "text", name: "r", defaultValue: "d" },
      { type: "panel", name: "p", valueName: "a", elements: [{ type: "text", name: "q" }] }
    ] });
    survey.getQuestionByName("r").clearValue();
    survey.dataNesting = "auto";
    expect(survey.data).toEqual({});
    survey.dataNesting = "panel";
    expect(survey.data).toEqual({});
  });
  test("a hidden question cleared on complete gets no default from a mode change", () => {
    const survey = new SurveyModel({ elements: [
      { type: "text", name: "r", defaultValue: "d", visible: false },
      { type: "panel", name: "p", valueName: "a", elements: [{ type: "text", name: "q" }] }
    ] });
    survey.doComplete();
    expect(survey.data).toEqual({});
    survey.dataNesting = "auto";
    expect(survey.data).toEqual({});
  });
  test("a rename that keeps the valueName key applies no default", () => {
    const survey = new SurveyModel(json("auto", { valueName: "a" }));
    survey.getQuestionByName("p.q").clearValue();
    (<PanelModel>survey.getPanelByName("p")).name = "p2";
    expect(survey.data).toEqual({});
    survey.dataNesting = "panel";
    expect(survey.data).toEqual({});
  });
  test("design mode writes no default into the data", () => {
    const survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON(json("none", { valueName: "a" }));
    const loaded = survey.data;
    survey.dataNesting = "auto";
    const panel = <PanelModel>survey.getPanelByName("p");
    panel.valueName = "b";
    panel.name = "p2";
    survey.dataNesting = "panel";
    expect(survey.data).toEqual(loaded);
  });
});
