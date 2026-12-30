import { SurveyModel } from "../../src/survey";
import { ComponentCollection } from "../../src/question_custom";
import { FunctionFactory } from "../../src/functionsfactory";
import { describe, test, expect, afterEach } from "vitest";

// {panel.x} reads x from the panel that holds the question. An expression or a text with it has to follow an edit of x.
const city = { type: "text", name: "city" };
const componentName = "panelprefixcomponent";

interface IContainer {
  json: (elements: Array<any>) => Array<any>;
  panel: (survey: SurveyModel) => any;
}
const detailPanel = (survey: any): any => {
  const row = survey.getQuestionByName("m").visibleRows[0];
  row.showDetailPanel();
  return row.detailPanel;
};
const containers: { [name: string]: IContainer } = {
  "a panel": {
    json: els => [{ type: "panel", name: "p", elements: [city, ...els] }],
    panel: survey => survey.getPanelByName("p")
  },
  "a panel, x in its nested panel": {
    json: els => [{ type: "panel", name: "p", elements: [{ type: "panel", name: "inner", elements: [city] }, ...els] }],
    panel: survey => survey.getPanelByName("p")
  },
  "a dynamic panel": {
    json: els => [{ type: "paneldynamic", name: "d", panelCount: 1, templateElements: [city, ...els] }],
    panel: survey => (<any>survey.getQuestionByName("d")).panels[0]
  },
  "a detail panel": {
    json: els => [{ type: "matrixdynamic", name: "m", rowCount: 1, columns: [{ name: "c", cellType: "text" }],
      detailPanelMode: "underRow", detailElements: [city, ...els] }],
    panel: detailPanel
  },
  "a composite": {
    json: els => {
      ComponentCollection.Instance.add(<any>{ name: componentName, elementsJSON: [city, ...els] });
      return [{ type: componentName, name: "k" }];
    },
    panel: survey => (<any>survey.getQuestionByName("k")).contentPanel
  }
};
function create(name: string, elements: Array<any>, others: Array<any> = []): { survey: SurveyModel, get: (name: string) => any } {
  const container = containers[name];
  const survey = new SurveyModel({ elements: container.json(JSON.parse(JSON.stringify(elements))).concat(others) });
  const get = (qName: string): any => container.panel(survey).questions.filter((q: any) => q.name === qName)[0];
  get("city");
  return { survey, get };
}

describe("{panel.x} follows an edit of x", () => {
  afterEach(() => {
    ComponentCollection.Instance.clear();
    FunctionFactory.Instance.unregister("panelPrefixCount");
  });

  const equalsA = "{panel.city} = 'a'";
  const conditions: Array<[string, any, (q: any) => any, any, any]> = [
    ["visibleIf", { type: "text", visibleIf: equalsA }, q => q.isVisible, false, true],
    ["enableIf", { type: "text", enableIf: equalsA }, q => q.isReadOnly, true, false],
    ["requiredIf", { type: "text", requiredIf: equalsA }, q => q.isRequired, false, true],
    ["a choice's visibleIf", { type: "dropdown", choices: [{ value: 1, visibleIf: equalsA }, 2] }, q => q.visibleChoices.length, 1, 2],
    ["choicesVisibleIf", { type: "dropdown", choices: [1, 2], choicesVisibleIf: equalsA }, q => q.visibleChoices.length, 0, 2],
    ["expression", { type: "expression", expression: "{panel.city}" }, q => q.value, undefined, "a"],
    ["defaultValueExpression", { type: "text", defaultValueExpression: "{panel.city}" }, q => q.value, undefined, "a"],
    ["the letter case of x", { type: "text", visibleIf: "{panel.CITY} = 'a'" }, q => q.isVisible, false, true],
    ["the unwrap postfix", { type: "text", visibleIf: "{panel.city-unwrapped} = 'a'" }, q => q.isVisible, false, true]
  ];
  Object.keys(containers).forEach(name => {
    conditions.forEach(([title, json, read, before, after]) => {
      test(title + " in " + name, () => {
        const { get } = create(name, [Object.assign({ name: "t" }, json)]);
        expect(read(get("t")), "before the edit").toBe(before);
        get("city").value = "a";
        expect(read(get("t")), "after the edit").toBe(after);
        get("city").clearValue();
        if (title !== "defaultValueExpression") {
          expect(read(get("t")), "after x is cleared").toBe(before);
        }
      });
    });

    const texts: Array<[string, any, (q: any) => any]> = [
      ["a title", { type: "text", title: "T {panel.city}" }, q => q.locTitle],
      ["a choice text", { type: "radiogroup", choices: [{ value: 1, text: "T {panel.city}" }] }, q => q.choices[0].locText],
      ["an html question", { type: "html", html: "T {panel.city}" }, q => q.locHtml]
    ];
    texts.forEach(([title, json, getString]) => {
      test(title + " in " + name + " tells the UI", () => {
        const { get } = create(name, [Object.assign({ name: "t" }, json)]);
        const str = getString(get("t"));
        expect(str.renderedHtml).toBeDefined();
        let counter = 0;
        str.onStringChanged.add(() => { counter++; });
        get("city").value = "a";
        expect(counter).toBe(1);
        expect(str.renderedHtml).toBe("T a");
      });
    });
  });

  test("a matrix cell in a dynamic panel", () => {
    const { get } = create("a dynamic panel", [{ type: "matrixdynamic", name: "t", rowCount: 1,
      columns: [{ name: "x", cellType: "text", visibleIf: equalsA }, { name: "y", cellType: "radiogroup", choices: [{ value: 1, text: "T {panel.city}" }] }] }]);
    const cells = get("t").visibleRows[0].cells;
    const str = cells[1].question.choices[0].locText;
    expect(str.renderedHtml).toBeDefined();
    let counter = 0;
    str.onStringChanged.add(() => { counter++; });
    expect(cells[0].question.isVisible).toBe(false);
    get("city").value = "a";
    expect(cells[0].question.isVisible).toBe(true);
    expect(counter).toBe(1);
    expect(str.renderedHtml).toBe("T a");
  });

  test("a cell of a matrix in a plain panel keeps its answer, a question in its detail panel follows its own x", () => {
    const survey = new SurveyModel({ clearInvisibleValues: "onHidden", elements: [{ type: "panel", name: "p", elements: [city,
      { type: "matrixdynamic", name: "m", rowCount: 1, detailPanelMode: "underRow",
        columns: [{ name: "c", cellType: "text", visibleIf: "{panel.city} empty" }, { name: "d", cellType: "text" }],
        detailElements: [{ type: "text", name: "zip" }, { type: "text", name: "t", visibleIf: "{panel.zip} = 'a'" }] }] }] });
    survey.setValue("city", "a");
    const row = (<any>survey.getQuestionByName("m")).visibleRows[0];
    row.cells[0].question.value = "typed";
    row.cells[1].question.value = 1;
    expect(survey.getValue("m")).toEqual([{ c: "typed", d: 1 }]);
    row.showDetailPanel();
    const [zip, t] = row.detailPanel.questions;
    expect(t.isVisible).toBe(false);
    zip.value = "a";
    expect(t.isVisible).toBe(true);
  });

  test("a composite in a dynamic panel reads x of the dynamic panel", () => {
    ComponentCollection.Instance.add(<any>{ name: componentName, elementsJSON: [{ type: "text", name: "q", visibleIf: equalsA }] });
    const { get } = create("a dynamic panel", [{ type: componentName, name: "t" }]);
    const q = get("t").contentPanel.getQuestionByName("q");
    expect(q.isVisible).toBe(false);
    get("city").value = "a";
    expect(q.isVisible).toBe(true);
  });

  test("setValueExpression, setValueIf and resetValueIf in a panel", () => {
    const { get } = create("a panel", [
      { type: "text", name: "copy", setValueExpression: "{panel.city}" },
      { type: "text", name: "cleared", setValueIf: equalsA },
      { type: "text", name: "reset", defaultValue: "x", resetValueIf: equalsA }]);
    get("cleared").value = 1;
    get("reset").value = "y";
    get("city").value = "b";
    expect([get("copy").value, get("cleared").value, get("reset").value]).toEqual(["b", 1, "y"]);
    get("city").value = "a";
    expect([get("copy").value, get("cleared").value, get("reset").value]).toEqual(["a", undefined, "x"]);
  });

  test("a trigger in a record doesn't run when the survey's question with the same name changes", () => {
    ["a dynamic panel", "a detail panel", "a composite"].forEach(name => {
      const { survey, get } = create(name, [{ type: "text", name: "copy", setValueExpression: "{panel.city}" }], [city]);
      get("city").value = "a";
      get("copy").value = "typed";
      survey.setValue("city", "b");
      expect(get("copy").value, name).toBe("typed");
      ComponentCollection.Instance.clear();
    });
  });

  test("a trigger keeps the answer of a question that can't read {panel.x}", () => {
    const columns = [{ name: "c", cellType: "text" }];
    const readers: Array<[any, any]> = [
      [{ type: "matrix", columns: [1, 2], rows: ["r"] }, { r: 2 }],
      [{ type: "matrixdropdown", columns, rows: ["r"] }, { r: { c: "typed" } }],
      [{ type: "multipletext", items: [{ name: "i" }] }, { i: "typed" }],
      [{ type: componentName }, { q: "typed" }],
      [{ type: "matrixdynamic", columns, rowCount: 0 }, undefined],
      [{ type: "paneldynamic", templateElements: [{ type: "text", name: "c" }] }, undefined],
      [{ type: "matrixdynamic", columns, rowCount: 0 }, [{ c: "typed" }]],
      [{ type: "paneldynamic", templateElements: [{ type: "text", name: "c" }] }, [{ c: "typed" }]]
    ];
    const triggers = [
      { setValueIf: "{panel.city} empty" }, { resetValueIf: "{panel.city} empty" }, { setValueExpression: "iif({panel.city} empty, 'other', {t})" }];
    ComponentCollection.Instance.add(<any>{ name: componentName, elementsJSON: [{ type: "text", name: "q" }] });
    readers.forEach(([json, answer]) => triggers.forEach(trigger => {
      const survey = new SurveyModel({ elements: [{ type: "panel", name: "p", elements: [city, Object.assign({ name: "t" }, json, trigger)] }] });
      survey.data = answer ? { city: "a", t: answer } : { city: "a" };
      survey.getQuestionByName("city").value = "b";
      expect(survey.getValue("t"), json.type + JSON.stringify(trigger)).toEqual(answer);
    }));
  });

  test("a matrix without rows can't read {panel.x} and keeps its last visibility", () => {
    const { survey, get } = create("a panel", [
      { type: "matrixdynamic", name: "t", rowCount: 0, columns: [{ name: "c", cellType: "text" }], visibleIf: "{panel.city} notempty" }]);
    survey.data = { city: "a", t: [{ c: 1 }] };
    expect(get("t").isVisible).toBe(true);
    get("t").removeRow(0);
    get("city").value = "b";
    expect(get("t").isVisible).toBe(true);
  });

  test("an edit of x runs nothing for a question on a page, in every page mode", () => {
    ["standard", "singlePage", "questionPerPage", "inputPerPage"].forEach(mode => {
      const survey = new SurveyModel({ questionsOnPageMode: mode, pages: [
        { elements: [city, { type: "text", name: "t", setValueIf: "{panel.city} empty" }, { type: "text", name: "copy", setValueExpression: "{panel.city}" }] },
        { elements: [{ type: "text", name: "last" }] }] });
      survey.data = { t: "typed", copy: "typed" };
      survey.setValue("city", "a");
      expect(survey.data, mode).toEqual({ city: "a", t: "typed", copy: "typed" });
      survey.clearValue("city");
      expect(survey.data, mode).toEqual({ t: "typed", copy: "typed" });
    });
  });

  test("x named as a built-in variable changes with its own answer only", () => {
    ["locale", "pageno"].forEach(name => {
      const { survey, get } = create("a panel", [{ type: "text", name },
        { type: "text", name: "copy", setValueExpression: "{panel." + name + "}" }], [{ type: "text", name: "other" }]);
      get(name).value = "a";
      expect(get("copy").value, name).toBe("a");
      get("copy").value = "typed";
      survey.setValue("other", 1);
      expect(get("copy").value, name).toBe("typed");
    });
  });

  test("setValueExpression in a panel when survey.data is assigned gives what {city} gives", () => {
    const getData = (expression: string): Array<any> => {
      const { survey } = create("a panel", [{ type: "text", name: "copy", setValueExpression: expression }]);
      const res: Array<any> = [];
      [{ city: "a" }, { city: "b", copy: "saved" }, { copy: "saved" }, {}].forEach(data => {
        survey.data = data;
        res.push(survey.data);
      });
      survey.mergeData({ city: "c" });
      res.push(survey.data);
      return res;
    };
    expect(getData("{panel.city}")).toEqual(getData("{city}"));
  });

  test("the panel has no x: an edit of an x elsewhere runs nothing", () => {
    let counter = 0;
    FunctionFactory.Instance.register("panelPrefixCount", (params: Array<any>): any => { counter++; return params[0]; });
    const questions = [
      { type: "text", name: "copy", setValueExpression: "{panel.city}" },
      { type: "text", name: "cleared", setValueIf: "{panel.city} empty" },
      { type: "text", name: "reset", resetValueIf: "{panel.city} empty" },
      { type: "expression", name: "count", expression: "panelPrefixCount({panel.city})" }];
    const places: { [name: string]: Array<any> } = {
      "on the page": [city, { type: "panel", name: "p", elements: questions }],
      "in the outer panel": [{ type: "panel", name: "o", elements: [city, { type: "panel", name: "p", elements: questions }] }],
      "in another panel": [{ type: "panel", name: "o", elements: [city] }, { type: "panel", name: "p", elements: questions }]
    };
    Object.keys(places).forEach(name => {
      const survey = new SurveyModel({ elements: places[name] });
      ["copy", "cleared", "reset"].forEach(key => { survey.getQuestionByName(key).value = "typed"; });
      counter = 0;
      survey.getQuestionByName("city").value = "a";
      expect(survey.data, name).toEqual({ city: "a", copy: "typed", cleared: "typed", reset: "typed" });
      expect(counter, name).toBe(0);
    });
  });

  test("x stored under a valueName", () => {
    const { get } = create("a panel", [{ type: "text", name: "v", valueName: "stored" }, { type: "text", name: "t", visibleIf: "{panel.stored} = 'a'" }]);
    get("v").value = "a";
    expect(get("t").isVisible).toBe(true);
  });

  test("a path into x runs when {x.path} does", () => {
    const runs = { bare: 0, prefix: 0 };
    FunctionFactory.Instance.register("panelPrefixCount", (params: Array<any>): any => { runs[params[1]]++; return params[0]; });
    const { get } = create("a panel", [
      { type: "matrix", name: "grid", columns: [1, 2], rows: ["r1", "r2"] },
      { type: "expression", name: "bare", expression: "panelPrefixCount({grid.r1}, 'bare')" },
      { type: "expression", name: "prefix", expression: "panelPrefixCount({panel.grid.r1}, 'prefix')" }]);
    get("grid").value = { r2: 1 };
    const [bare, prefix] = [runs.bare, runs.prefix];
    expect(prefix).toBe(bare);
    get("city").value = "other";
    expect([runs.bare, runs.prefix], "another question").toEqual([bare, prefix]);
    [{ r2: 2 }, { r2: 2, r1: 2 }, { r1: 2 }, undefined].forEach(value => {
      get("grid").value = value;
      expect(runs.prefix, JSON.stringify(value)).toBe(runs.bare);
      expect(get("prefix").value, JSON.stringify(value)).toBe(get("bare").value);
    });
    expect(runs.prefix).toBeGreaterThan(prefix);
  });

  test("x with a dot in its name", () => {
    const { get } = create("a panel", [{ type: "text", name: "home.zip" }, { type: "text", name: "t", visibleIf: "{panel.home.zip} = 'a'" }]);
    get("home.zip").value = "a";
    expect(get("t").isVisible).toBe(true);
  });

  test("a choice's visibleIf with a path into x when x is cleared", () => {
    const { get } = create("a panel", [
      { type: "matrix", name: "grid", columns: [1, 2], rows: ["r1", "r2"] },
      { type: "dropdown", name: "t", choices: [{ value: 1, visibleIf: "{panel.grid.r1} = 1" }, 2] }]);
    get("grid").value = { r1: 1 };
    expect(get("t").visibleChoices.length).toBe(2);
    get("grid").clearValue();
    expect(get("t").visibleChoices.length).toBe(1);
  });

  test("a name without the prefix doesn't follow x", () => {
    ["{panel_city}", "{other.city}"].forEach(expression => {
      const { get } = create("a panel", [{ type: "text", name: "copy", setValueExpression: expression }]);
      get("copy").value = "typed";
      get("city").value = "a";
      expect(get("copy").value, expression).toBe("typed");
    });
  });

  test("a text with the display value of x, which has names of its own, tells the UI", () => {
    const { survey, get } = create("a panel", [
      { type: "dropdown", name: "d", choices: [{ value: 1, text: "for {o}" }], defaultValue: 1 },
      { type: "text", name: "t", title: "T {panel.d}" }], [{ type: "text", name: "o" }]);
    const str = get("t").locTitle;
    expect(str.renderedHtml).toBeDefined();
    let counter = 0;
    str.onStringChanged.add(() => { counter++; });
    survey.setValue("o", "me");
    expect(counter).toBeGreaterThan(0);
    expect(str.renderedHtml).toBe("T for me");
  });
});
