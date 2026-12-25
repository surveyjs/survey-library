import { describe, test, expect, beforeEach, afterEach } from "vitest";
import { SurveyModel } from "../../src/survey";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { FunctionFactory } from "../../src/functionsfactory";

/* A dynamic panel build whose new panels write a value runs the panels' conditions in the light walk
   (the new panels, before the store) and in the survey pass the store starts. When that pass walked
   the panels, the build does not run them a third time, unless an expression of the question or its
   template calls a function that may read element state: the keyed pass skips such a condition, and
   the run after the build keeps what it computes at build time. */

let runs: number;
function registerFunctions(readerDependsOn?: "parameters"): void {
  runs = 0;
  // Counts the runs of the condition that calls it: one per panel and walk.
  FunctionFactory.Instance.register({
    name: "countRuns",
    func: (params: Array<any>): any => { runs++; return params[0]; },
    resultDependsOn: "parameters"
  });
  // Reads a sibling's visibility: the result depends on element state, not on its parameters.
  FunctionFactory.Instance.register({
    name: "siblingVisible",
    func: function (params: Array<any>): any {
      const panel = this.question && this.question.parent;
      const sibling = !!panel && panel.getQuestionByName(params[0]);
      return !!sibling && sibling.isVisible;
    },
    resultDependsOn: readerDependsOn
  });
  FunctionFactory.Instance.register({
    name: "visiblePanelCount",
    func: function (params: Array<any>): any {
      const question = this.survey.getQuestionByName(params[0]);
      return !!question ? question.visiblePanels.length : -1;
    },
    resultDependsOn: readerDependsOn
  });
  FunctionFactory.Instance.register({
    name: "hiddenInPanels",
    func: function (params: Array<any>): any {
      const question = this.survey.getQuestionByName(params[0]);
      if (!question) return 0;
      let res = 0;
      question.panels.forEach((panel: any): void => { res += panel.questions.filter((q: any): boolean => !q.isVisible).length; });
      return res;
    },
    resultDependsOn: readerDependsOn
  });
}
function unregisterFunctions(): void {
  ["countRuns", "siblingVisible", "visiblePanelCount", "hiddenInPanels"].forEach((name: string): void => {
    FunctionFactory.Instance.unregister(name);
  });
}

// b's condition counts the walks; the others compute and write what the store's pass and its echoes must keep.
const commonTemplate = [
  { type: "text", name: "a", defaultValue: 1 },
  { type: "text", name: "b", visibleIf: "countRuns({panel.a}) > 1" },
  { type: "text", name: "e", inputType: "number", defaultValueExpression: "{panel.a} * 2 + {outer}" },
  { type: "expression", name: "x", expression: "{panel.a} + {outer}" },
  { type: "dropdown", name: "d", choices: [{ value: 1, visibleIf: "{outer} > 0" }, { value: 2, visibleIf: "{panel.a} > 1" }, 3] },
  { type: "text", name: "pi", visibleIf: "{panelIndex} > 0" }
];
function createJson(question: any, elements: Array<any> = commonTemplate): any {
  return {
    elements: [
      { type: "text", name: "outer", defaultValue: 1 },
      Object.assign({ type: "paneldynamic", name: "pd", templateElements: elements }, question),
      { type: "text", name: "after", visibleIf: "{total} > 4" }
    ],
    calculatedValues: [{ name: "total", expression: "sumInArray({pd}, 'x')" }]
  };
}
function render(survey: SurveyModel): SurveyModel {
  survey.pages.forEach(page => page.onFirstRendering());
  return survey;
}
function create(question: any, elements?: Array<any>): SurveyModel {
  return render(new SurveyModel(createJson(question, elements)));
}
function getPd(survey: SurveyModel): QuestionPanelDynamicModel {
  return <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
}
function countRuns(func: () => void): number {
  const start = runs;
  func();
  return runs - start;
}
// The state the conditions and the store's echoes set, panel by panel.
function describePanels(survey: SurveyModel): Array<string> {
  return getPd(survey).panels.map((panel: any): string => {
    const q = (name: string): any => panel.getQuestionByName(name);
    return [
      "a=" + q("a").value, "b=" + q("b").isVisible, "e=" + q("e").value, "x=" + q("x").value,
      "d=" + q("d").visibleChoices.map((c: any): any => c.value).join(","), "pi=" + q("pi").isVisible
    ].join(" ");
  });
}

describe("a dynamic panel build walks the built panels' conditions twice", () => {
  beforeEach(() => registerFunctions());
  afterEach(() => unregisterFunctions());

  test("the first render of a list walks each new panel twice", () => {
    let survey: SurveyModel;
    const count = countRuns(() => { survey = create({ panelCount: 2 }); });
    expect(count, "the light walk and the store's pass").toBe(4);
    expect(describePanels(survey)).toEqual([
      "a=1 b=false e=3 x=2 d=1,3 pi=false",
      "a=1 b=false e=3 x=2 d=1,3 pi=true"
    ]);
    expect(survey.data).toEqual({ outer: 1, pd: [{ a: 1, e: 3, x: 2 }, { a: 1, e: 3, x: 2 }] });
    expect(survey.getQuestionByName("after").isVisible, "the calculated value sees the stored records").toBe(false);
  });
  test("the first render of tabs walks each new panel twice", () => {
    let survey: SurveyModel;
    const count = countRuns(() => { survey = create({ panelCount: 3, displayMode: "tab" }); });
    expect(count).toBe(6);
    expect(survey.data.pd).toEqual([{ a: 1, e: 3, x: 2 }, { a: 1, e: 3, x: 2 }, { a: 1, e: 3, x: 2 }]);
    expect(survey.getQuestionByName("after").isVisible).toBe(true);
  });
  test("the panelCount setter walks the new panels twice", () => {
    const survey = create({ panelCount: 0 });
    const count = countRuns(() => { getPd(survey).panelCount = 3; });
    expect(count).toBe(6);
    expect(describePanels(survey)[2]).toBe("a=1 b=false e=3 x=2 d=1,3 pi=true");
    expect(survey.data.pd.length).toBe(3);
    expect(survey.getQuestionByName("after").isVisible).toBe(true);
  });
  test("addPanel walks the new panel twice and the kept one once", () => {
    const survey = create({ panelCount: 1 });
    const count = countRuns(() => { getPd(survey).addPanel(); });
    expect(count, "new panel: light walk + store's pass; kept panel: store's pass").toBe(3);
    expect(describePanels(survey)).toEqual([
      "a=1 b=false e=3 x=2 d=1,3 pi=false",
      "a=1 b=false e=3 x=2 d=1,3 pi=true"
    ]);
  });
  test("addPanel with defaultPanelValue walks the new panel twice: the panel is built for its default record", () => {
    const survey = create({ panelCount: 0, defaultPanelValue: { a: 2 } });
    const count = countRuns(() => { getPd(survey).addPanel(); });
    expect(count, "the light walk and the add's one write: 4 runs before, the record value was stored in a pass of its own").toBe(2);
    expect(describePanels(survey)).toEqual(["a=2 b=true e=5 x=3 d=1,2,3 pi=false"]);
    expect(survey.data.pd).toEqual([{ a: 2, e: 5, x: 3 }]);
  });
  test("addPanel on a page appends one panel and walks the page once fewer", () => {
    const survey = create({ panelCount: 3, pageSize: 5 });
    const count = countRuns(() => { getPd(survey).addPanel(); });
    expect(count, "12 runs before: the third walk of the four panels is gone").toBe(8);
    expect(describePanels(survey)[3]).toBe("a=1 b=false e=3 x=2 d=1,3 pi=true");
    expect(survey.data.pd.length).toBe(4);
  });
  test("a page move builds the next page's panels and walks them twice", () => {
    const survey = create({ panelCount: 4, pageSize: 2 });
    const count = countRuns(() => { getPd(survey).pageIndex = 1; });
    expect(count).toBe(4);
    expect(describePanels(survey)).toEqual([
      "a=1 b=false e=3 x=2 d=1,3 pi=true",
      "a=1 b=false e=3 x=2 d=1,3 pi=true"
    ]);
    expect(survey.data.pd.length).toBe(4);
  });
  test("a filter set by code builds the panels it shows and walks them twice", () => {
    const survey = new SurveyModel(createJson({ filterExpression: "{a} > 3" }));
    survey.data = { pd: [{ a: 1 }, { a: 5 }, { a: 3 }] };
    render(survey);
    const count = countRuns(() => { getPd(survey).filterExpression = "{a} > 0"; });
    expect(count, "9 runs before: the third walk of the three panels is gone").toBe(6);
    expect(describePanels(survey)).toEqual([
      "a=1 b=false e=2 x=1 d=3 pi=false",
      "a=5 b=true e=10 x=5 d=2,3 pi=true",
      "a=3 b=true e=6 x=3 d=2,3 pi=true"
    ]);
  });
  test("a template change rebuilds the panels and walks them twice", () => {
    const survey = create({ panelCount: 2 });
    const count = countRuns(() => { getPd(survey).template.addNewQuestion("text", "added"); });
    expect(count).toBe(4);
    expect(describePanels(survey)).toEqual([
      "a=1 b=false e=3 x=2 d=1,3 pi=false",
      "a=1 b=false e=3 x=2 d=1,3 pi=true"
    ]);
  });
  test("an outer value change after the build reaches the built panels", () => {
    const survey = create({ panelCount: 2 });
    survey.setValue("outer", 3);
    expect(describePanels(survey)).toEqual([
      "a=1 b=false e=5 x=4 d=1,3 pi=false",
      "a=1 b=false e=5 x=4 d=1,3 pi=true"
    ]);
    expect(survey.getQuestionByName("after").isVisible).toBe(true);
  });
});

describe("a dynamic panel build without a walking store pass runs its conditions after the build", () => {
  beforeEach(() => registerFunctions());
  afterEach(() => unregisterFunctions());

  test("a value assigned to the question", () => {
    const survey = create({ panelCount: 1 });
    const count = countRuns(() => { survey.setValue("pd", [{ a: 2 }, { a: 3 }, {}]); });
    // The kept panel and the two new ones write what they compute in three survey writes (master: six writes, 11 runs).
    expect(count).toBe(14);
    expect(describePanels(survey).map(s => s.split(" ").slice(0, 2).join(" "))).toEqual(["a=2 b=true", "a=3 b=true", "a=undefined b=false"]);
  });
  test("survey.data", () => {
    const survey = create({ panelCount: 1 });
    const count = countRuns(() => { survey.data = { outer: 2, pd: [{ a: 2 }, { a: 1 }] }; });
    expect(count).toBe(7);
    expect(describePanels(survey)).toEqual([
      "a=2 b=true e=4 x=4 d=1,2,3 pi=false",
      "a=1 b=false e=4 x=3 d=1,3 pi=true"
    ]);
  });
  test("panelCountExpression", () => {
    const survey = create({ panelCountExpression: "{outer} + 1" });
    const count = countRuns(() => { survey.setValue("outer", 3); });
    expect(count).toBe(14);
    expect(getPd(survey).panels.length).toBe(4);
    expect(survey.data.pd.length).toBe(4);
  });
});

describe("a function that may read element state keeps the run after the build", () => {
  afterEach(() => unregisterFunctions());

  const siblingTemplate = [
    { type: "text", name: "c", visibleIf: "siblingVisible('b', {outer})" },
    { type: "text", name: "a", defaultValue: 1 },
    { type: "text", name: "b", visibleIf: "countRuns({panel.a}) > 1" }
  ];
  test("a template condition reading a sibling's visibility", () => {
    registerFunctions();
    let survey: SurveyModel;
    const count = countRuns(() => { survey = create({ panelCount: 2 }, siblingTemplate); });
    expect(getPd(survey).panels.map(p => p.getQuestionByName("c").isVisible), "c follows b, hidden after the build").toEqual([false, false]);
    expect(count, "three walks").toBe(6);
  });
  test("a function registered as depending on its parameters only does not keep the run", () => {
    registerFunctions("parameters");
    const count = countRuns(() => { create({ panelCount: 2 }, siblingTemplate); });
    expect(count, "two walks").toBe(4);
  });
  test("a kept panel's condition reading the other panels, on addPanel", () => {
    registerFunctions();
    const survey = create({ panelCount: 2 }, [
      { type: "text", name: "a", defaultValue: 1 },
      { type: "text", name: "c", visibleIf: "visiblePanelCount('pd', {outer}) > 2" }
    ]);
    expect(getPd(survey).panels.map(p => p.getQuestionByName("c").isVisible)).toEqual([false, false]);
    getPd(survey).addPanel();
    expect(getPd(survey).panels.map(p => p.getQuestionByName("c").isVisible), "the kept panels count the new one").toEqual([true, true, true]);
  });
  test("the question's own requiredIf reading its panels", () => {
    registerFunctions();
    const survey = create({ panelCount: 0, requiredIf: "hiddenInPanels('pd', {outer}) > 0" }, [
      { type: "text", name: "a", defaultValue: 1 },
      { type: "text", name: "b", visibleIf: "{panel.a} > 1" }
    ]);
    expect(getPd(survey).isRequired).toBe(false);
    getPd(survey).panelCount = 2;
    expect(getPd(survey).isRequired, "the new panels hide b").toBe(true);
  });
});

describe("a dynamic panel build whose store's handler assigns more records", () => {
  const json = {
    elements: [
      { type: "text", name: "x", defaultValue: 1 },
      { type: "paneldynamic", name: "p", panelCount: 1, templateElements: [
        { type: "expression", name: "a", expression: "{panelIndex} + {x}" },
        { type: "text", name: "d", defaultValueExpression: "{panelIndex} * 10" },
        { type: "text", name: "h", visibleIf: "{panel.a} = 3" }
      ] }
    ]
  };
  test("the panel built for the added record stores what it computes: addPanel, the panelCount setter, onValueChanging", () => {
    ["addPanel", "panelCount", "changing"].forEach((change: string): void => {
      const survey = new SurveyModel(json);
      const question = <QuestionPanelDynamicModel>survey.getQuestionByName("p");
      question.panels;
      if (change === "changing") {
        survey.onValueChanging.add((_, options) => {
          if (options.name === "p" && options.value.length === 2) options.value = options.value.concat([{ c: 3 }]);
        });
      } else {
        survey.onValueChanged.add((_, options) => {
          if (options.name === "p" && options.value.length === 2) survey.setValue("p", options.value.concat([{ c: 3 }]));
        });
      }
      if (change === "panelCount") question.panelCount = 2; else question.addPanel();
      expect(survey.data.p[2], change + " #1").toEqual({ c: 3, a: 3, d: 20 });
      const panel = question.panels[2];
      expect([panel.getQuestionByName("a").value, panel.getQuestionByName("h").isVisible], change + " #2").toEqual([3, true]);
    });
  });
});
