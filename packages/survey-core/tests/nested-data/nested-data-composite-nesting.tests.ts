import { describe, test, expect, afterEach } from "vitest";
import { SurveyModel } from "../../src/survey";
import { Question } from "../../src/question";
import { ComponentCollection, QuestionCompositeModel } from "../../src/question_custom";
import "../../src/question_text";
import "../../src/question_dropdown";
import "../../src/question_paneldynamic";
import "../../src/question_matrixdynamic";
import "../../src/question_expression";
import { FunctionFactory } from "../../src/functionsfactory";

const modes = ["none", "auto", "panel", "panelAndPage"];

function addBoxComponent(extraElements: Array<any> = []): void {
  ComponentCollection.Instance.add({
    name: "boxed",
    elementsJSON: [
      { type: "text", name: "top" },
      { type: "panel", name: "inner", valueName: "box", elements: [{ type: "text", name: "w" }, { type: "text", name: "w2" }] },
      ...extraElements
    ]
  });
}
// By a walk, not by name: in "panelAndPage" the page nests and its questions are found inside it only.
function composite(survey: SurveyModel): QuestionCompositeModel {
  return <QuestionCompositeModel>survey.getAllQuestions().filter(q => q.name === "c")[0];
}
function content(survey: SurveyModel, name: string): Question {
  return composite(survey).contentPanel.getQuestionByName(name);
}
function issues(survey: SurveyModel, data: any): Array<string> {
  return survey.setData(data).map(i => i.type + " " + i.path);
}

describe("a panel with valueName inside a composite question nests", () => {
  afterEach(() => {
    ComponentCollection.Instance.clear();
  });
  modes.forEach(mode => {
    test("writes and loads the panel's object inside the composite's value, dataNesting: " + mode, () => {
      addBoxComponent();
      const survey = new SurveyModel({ dataNesting: mode, elements: [{ type: "boxed", name: "c" }] });
      // The page nests in "panelAndPage": the composite's value is the same, one level deeper.
      const wrap = (val: any): any => mode === "panelAndPage" ? { page1: val } : val;
      const w = content(survey, "w");
      w.value = "v";
      expect(survey.data).toEqual(wrap({ c: { box: { w: "v" } } }));
      expect(composite(survey).value).toEqual({ box: { w: "v" } });
      content(survey, "top").value = "t";
      expect(survey.data).toEqual(wrap({ c: { top: "t", box: { w: "v" } } }));
      survey.data = wrap({ c: { box: { w: "x" } } });
      expect(w.value).toBe("x");
      expect(content(survey, "top").isEmpty()).toBe(true);
      expect(composite(survey).value).toEqual({ box: { w: "x" } });
      content(survey, "w2").value = "y";
      expect(survey.data).toEqual(wrap({ c: { box: { w: "x", w2: "y" } } }));
      w.clearValue();
      content(survey, "w2").clearValue();
      expect(survey.data).toEqual({});
    });
  });
  test("the composite's value set in code and survey.setValue reach the panel's questions", () => {
    addBoxComponent();
    const survey = new SurveyModel({ elements: [{ type: "boxed", name: "c" }] });
    const q = survey.getQuestionByName("c");
    q.value = { top: "t", box: { w: "a" } };
    expect(content(survey, "w").value).toBe("a");
    expect(content(survey, "top").value).toBe("t");
    survey.setValue("c", { box: { w2: "b" } });
    expect(content(survey, "w").isEmpty()).toBe(true);
    expect(content(survey, "w2").value).toBe("b");
    expect(q.value).toEqual({ box: { w2: "b" } });
    q.clearValue();
    expect(content(survey, "w2").isEmpty()).toBe(true);
    expect(survey.data).toEqual({});
  });
  test("the survey's onValueChanged fires once, with the composite's name and its whole value", () => {
    addBoxComponent();
    const survey = new SurveyModel({ elements: [{ type: "boxed", name: "c" }] });
    const events: Array<string> = [];
    survey.onValueChanged.add((_, o) => events.push(o.name + " " + JSON.stringify(o.value)));
    content(survey, "top").value = "t";
    content(survey, "w").value = "v";
    expect(events).toEqual(["c {\"top\":\"t\"}", "c {\"top\":\"t\",\"box\":{\"w\":\"v\"}}"]);
  });
  test("the component's onValueChanged hook gets the panel's key and its object", () => {
    const calls: Array<string> = [];
    ComponentCollection.Instance.add({
      name: "boxed",
      elementsJSON: [{ type: "panel", name: "inner", valueName: "box", elements: [{ type: "text", name: "w" }] }],
      onValueChanged: (_: any, name: string, newValue: any): void => { calls.push(name + " " + JSON.stringify(newValue)); }
    });
    const survey = new SurveyModel({ elements: [{ type: "boxed", name: "c" }] });
    content(survey, "w").value = "v";
    expect(calls).toEqual(["box {\"w\":\"v\"}"]);
  });
  test("valueToQuestion / valueFromQuestion: the panel's object is read in the content's form", () => {
    const rename = (v: any, from: string, to: string): any => {
      if (!v || typeof v !== "object" || !(from in v)) return v;
      const res = Object.assign({}, v);
      res[to] = res[from];
      delete res[from];
      return res;
    };
    ComponentCollection.Instance.add({
      name: "boxed",
      elementsJSON: [{ type: "text", name: "top" }, { type: "panel", name: "inner", valueName: "box", elements: [{ type: "text", name: "w" }, { type: "text", name: "w2" }] }],
      valueToQuestion: (v: any): any => rename(v, "box", "B"),
      valueFromQuestion: (v: any): any => rename(v, "B", "box")
    });
    const survey = new SurveyModel({ elements: [{ type: "boxed", name: "c" }] });
    content(survey, "w").value = "v";
    content(survey, "w2").value = "y";
    expect(survey.data).toEqual({ c: { B: { w: "v", w2: "y" } } });
    survey.data = { c: { top: "t", B: { w: "x", w2: "z" } } };
    expect(content(survey, "w").value).toBe("x");
    content(survey, "top").value = "t2";
    expect(survey.data).toEqual({ c: { top: "t2", B: { w: "x", w2: "z" } } });
    content(survey, "w2").value = "q";
    expect(survey.data).toEqual({ c: { top: "t2", B: { w: "x", w2: "q" } } });
  });
  test("an onValueChanging hook that changes the panel's object changes its questions", () => {
    ComponentCollection.Instance.add({
      name: "boxed",
      elementsJSON: [{ type: "panel", name: "inner", valueName: "box", elements: [{ type: "text", name: "w" }, { type: "text", name: "w2" }] }],
      onValueChanging: (_: any, name: string, newValue: any): any => name === "box" && newValue?.w === "bad" ? Object.assign({}, newValue, { w: "good" }) : newValue
    });
    const survey = new SurveyModel({ elements: [{ type: "boxed", name: "c" }] });
    const events: Array<string> = [];
    survey.onValueChanged.add((_, o) => events.push(o.name + " " + JSON.stringify(o.value)));
    content(survey, "w").value = "bad";
    expect(content(survey, "w").value).toBe("good");
    expect(survey.data).toEqual({ c: { box: { w: "good" } } });
    expect(events).toEqual(["c {\"box\":{\"w\":\"good\"}}"]);
  });
  test("a dynamic panel's {panel.x} and a matrix's {row.x} inside the panel rerun", () => {
    ComponentCollection.Instance.add({
      name: "boxed",
      elementsJSON: [{ type: "panel", name: "inner", valueName: "box", elements: [
        { type: "paneldynamic", name: "pd", panelCount: 1, templateElements: [
          { type: "text", name: "t" }, { type: "text", name: "t2", visibleIf: "{panel.t} = 'a'" }
        ] },
        { type: "matrixdynamic", name: "m", rowCount: 1, columns: [
          { name: "a", cellType: "text" }, { name: "b", cellType: "expression", expression: "{row.a} + '!'" }
        ] }
      ] }]
    });
    const survey = new SurveyModel({ elements: [{ type: "boxed", name: "c" }] });
    const panel = (<any>content(survey, "pd")).panels[0];
    expect(panel.getQuestionByName("t2").isVisible).toBe(false);
    panel.getQuestionByName("t").value = "a";
    expect(panel.getQuestionByName("t2").isVisible).toBe(true);
    const row = (<any>content(survey, "m")).visibleRows[0];
    row.getQuestionByColumnName("a").value = "x";
    expect(row.getQuestionByColumnName("b").value).toBe("x!");
  });
  test("a dynamic panel's {panel.x} inside a nesting panel of a record reruns", () => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [
      { type: "paneldynamic", name: "outer", panelCount: 1, templateElements: [
        { type: "panel", name: "inner", valueName: "box", elements: [
          { type: "paneldynamic", name: "pd", panelCount: 1, templateElements: [
            { type: "text", name: "t" }, { type: "text", name: "t2", visibleIf: "{panel.t} = 'a'" }
          ] }
        ] }
      ] }
    ] });
    const panel = (<any>survey.getQuestionByName("outer")).panels[0].getQuestionByName("pd").panels[0];
    panel.getQuestionByName("t").value = "a";
    expect(panel.getQuestionByName("t2").isVisible).toBe(true);
  });
  test("an expression inside the panel does not rerun on a write outside the composite", () => {
    let runs = 0;
    FunctionFactory.Instance.register("zzCountRuns", (params: Array<any>): any => { runs++; return true; });
    try {
      addBoxComponent([{ type: "panel", name: "inner2", valueName: "box", elements: [
        { type: "text", name: "x", visibleIf: "zzCountRuns({w})" }
      ] }]);
      const survey = new SurveyModel({ elements: [{ type: "boxed", name: "c" }, { type: "text", name: "other" }] });
      runs = 0;
      for (let i = 0; i < 5; i++) survey.setValue("other", i);
      expect(runs, "a write outside").toBe(0);
      content(survey, "w").value = "v";
      expect(runs > 0, "a write of the composite").toBe(true);
    } finally {
      FunctionFactory.Instance.unregister("zzCountRuns");
    }
  });
  test("a hook that sets a question of the panel while the composite writes keeps it in the value", () => {
    ComponentCollection.Instance.add({
      name: "boxed",
      elementsJSON: [{ type: "panel", name: "inner", valueName: "box", elements: [{ type: "text", name: "w" }, { type: "text", name: "w2" }] }],
      onValueChanged: (q: any, name: string, newValue: any): void => {
        if (name === "box" && newValue?.w === "go") q.contentPanel.getQuestionByName("w2").value = "set";
      }
    });
    const survey = new SurveyModel({ elements: [{ type: "boxed", name: "c" }] });
    content(survey, "w").value = "go";
    expect(content(survey, "w2").value).toBe("set");
    expect(survey.data).toEqual({ c: { box: { w: "go", w2: "set" } } });
  });
  test("a question of the panel hidden by a write of the composite is cleared, clearInvisibleValues: onHidden", () => {
    addBoxComponent([{ type: "panel", name: "inner2", valueName: "box", elements: [
      { type: "text", name: "h", visibleIf: "{composite.top} = 'show'" }
    ] }]);
    const survey = new SurveyModel({ clearInvisibleValues: "onHidden", elements: [{ type: "boxed", name: "c" }] });
    content(survey, "top").value = "show";
    content(survey, "h").value = "x";
    content(survey, "w").value = "y";
    expect(survey.data).toEqual({ c: { top: "show", box: { h: "x", w: "y" } } });
    content(survey, "top").value = "hide";
    expect(content(survey, "h").isEmpty()).toBe(true);
    expect(survey.data).toEqual({ c: { top: "hide", box: { w: "y" } } });
  });
  ["none", "auto"].forEach(mode => {
    test("content expressions: {box.w} and {w} inside the panel, {composite.box.w} in and outside it, dataNesting: " + mode, () => {
      ComponentCollection.Instance.add({
        name: "boxed",
        elementsJSON: [
          { type: "panel", name: "inner", valueName: "box", elements: [
            { type: "text", name: "w" },
            { type: "text", name: "byPath", visibleIf: "{box.w} = 'v'" },
            { type: "text", name: "byName", visibleIf: "{w} = 'v'" },
            { type: "text", name: "byComposite", visibleIf: "{composite.box.w} = 'v'" }
          ] },
          { type: "text", name: "outside", visibleIf: "{composite.box.w} = 'v'" }
        ]
      });
      const survey = new SurveyModel({ dataNesting: mode, elements: [{ type: "boxed", name: "c" }] });
      const names = ["byPath", "byName", "byComposite", "outside"];
      names.forEach(name => expect(content(survey, name).isVisible, name + " before").toBe(false));
      content(survey, "w").value = "v";
      names.forEach(name => expect(content(survey, name).isVisible, name + " after").toBe(true));
      survey.data = { c: { box: { w: "x" } } };
      names.forEach(name => expect(content(survey, name).isVisible, name + " loaded").toBe(false));
    });
  });
  test("a condition inside the panel reruns on a write of a content question outside it", () => {
    addBoxComponent([
      { type: "panel", name: "inner2", valueName: "box", elements: [
        { type: "text", name: "byTop", visibleIf: "{composite.top} = 't'" }
      ] }
    ]);
    const survey = new SurveyModel({ elements: [{ type: "boxed", name: "c" }] });
    const byTop = content(survey, "byTop");
    expect(byTop.isVisible).toBe(false);
    content(survey, "top").value = "t";
    expect(byTop.isVisible).toBe(true);
    content(survey, "top").value = "u";
    expect(byTop.isVisible).toBe(false);
  });
  test("a survey expression reads the panel's question by its path in the composite's value", () => {
    addBoxComponent();
    const survey = new SurveyModel({ elements: [
      { type: "boxed", name: "c" },
      { type: "text", name: "out", visibleIf: "{c.box.w} = 'v'" }
    ] });
    const out = survey.getQuestionByName("out");
    expect(out.isVisible).toBe(false);
    content(survey, "w").value = "v";
    expect(out.isVisible).toBe(true);
  });
  test("unknown keys inside the panel's object: kept by writes, reported by setData with the path, removed by clearIncorrectValues", () => {
    addBoxComponent();
    const survey = new SurveyModel({ elements: [{ type: "boxed", name: "c" }] });
    expect(issues(survey, { c: { box: { w: "x", zz: 1 } } })).toEqual(["unknownProperty c.box.zz"]);
    expect(content(survey, "w").value).toBe("x");
    content(survey, "w2").value = "y";
    expect(survey.data).toEqual({ c: { box: { w: "x", w2: "y", zz: 1 } } });
    content(survey, "top").value = "t";
    expect(survey.data).toEqual({ c: { top: "t", box: { w: "x", w2: "y", zz: 1 } } });
    expect(survey.getQuestionByName("c").isValueCorrect()).toBe(false);
    survey.clearIncorrectValues(true);
    expect(survey.data).toEqual({ c: { top: "t", box: { w: "x", w2: "y" } } });
    expect(content(survey, "w").value).toBe("x");
    survey.data = { c: { box: { zz: 1 } } };
    survey.getQuestionByName("c").clearIncorrectValues();
    expect(survey.data).toEqual({});
  });
  test("getValueScope() and getDataPath() of a content question", () => {
    addBoxComponent();
    const survey = new SurveyModel({ elements: [{ type: "boxed", name: "c" }] });
    const q = <QuestionCompositeModel>survey.getQuestionByName("c");
    const top = content(survey, "top");
    const w = content(survey, "w");
    const inner: any = q.contentPanel.elements[1];
    expect(top.getValueScope(), "the content's scope").toBe(q.getDataScope());
    expect(top.getDataPath()).toEqual(["top"]);
    expect(w.getValueScope()).toBe(inner.getNestingScope());
    expect(w.getDataPath()).toEqual(["box", "w"]);
    expect(inner.getDataPath()).toEqual(["box"]);
    expect(inner.isDataNestingIgnored()).toBe(false);
    expect(inner.getDataScopeKey()).toBe("box");
  });
  test("a content question inside the panel answers auto-advance and the sharing questions as one directly in the content", () => {
    addBoxComponent();
    const survey = new SurveyModel({ elements: [{ type: "boxed", name: "c" }, { type: "text", name: "w" }, { type: "text", name: "top" }] });
    const w: any = content(survey, "w");
    const top: any = content(survey, "top");
    expect(w.isAutoAdvanceOwner).toBe(top.isAutoAdvanceOwner);
    expect(w.getQuestionsSharingValue().indexOf(w) > -1).toBe(top.getQuestionsSharingValue().indexOf(top) > -1);
  });
  test("a composite inside a nesting panel and inside a dynamic panel keeps its panel's object", () => {
    addBoxComponent();
    const survey = new SurveyModel({ dataNesting: "auto", elements: [
      { type: "panel", name: "outer", valueName: "o", elements: [{ type: "boxed", name: "c" }] },
      { type: "paneldynamic", name: "dp", panelCount: 1, templateElements: [{ type: "boxed", name: "c" }] }
    ] });
    content(survey, "w").value = "v";
    const dpContent = (<any>survey.getQuestionByName("dp")).panels[0].getQuestionByName("c").contentPanel;
    dpContent.getQuestionByName("w").value = "d";
    expect(survey.data).toEqual({ o: { c: { box: { w: "v" } } }, dp: [{ c: { box: { w: "d" } } }] });
    survey.data = { o: { c: { box: { w: "x" } } }, dp: [{ c: { box: { w: "y" } } }] };
    expect(content(survey, "w").value).toBe("x");
    expect((<any>survey.getQuestionByName("dp")).panels[0].getQuestionByName("c").contentPanel.getQuestionByName("w").value).toBe("y");
  });
  test("a composite without a nesting panel and a single-question component are unchanged", () => {
    ComponentCollection.Instance.add({
      name: "flat",
      elementsJSON: [{ type: "text", name: "a" }, { type: "panel", name: "p", elements: [{ type: "text", name: "b" }] }]
    });
    ComponentCollection.Instance.add({ name: "single", questionJSON: { type: "dropdown", choices: [1, 2] } });
    const survey = new SurveyModel({ dataNesting: "panel", elements: [{ type: "flat", name: "f" }, { type: "single", name: "s" }] });
    const f = <QuestionCompositeModel>survey.getQuestionByName("f");
    f.contentPanel.getQuestionByName("a").value = "1";
    f.contentPanel.getQuestionByName("b").value = "2";
    survey.getQuestionByName("s").value = 2;
    expect(survey.data).toEqual({ f: { a: "1", b: "2" }, s: 2 });
    expect(f.contentPanel.getQuestionByName("b").getDataPath()).toEqual(["b"]);
    expect(issues(survey, { f: { a: "x", zz: 1 }, s: 1 })).toEqual([]);
  });
});
