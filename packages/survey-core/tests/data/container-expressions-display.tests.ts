import { describe, expect, test, afterEach } from "vitest";
import { SurveyModel } from "../../src/survey";
import { Question } from "../../src/question";
import { ExpressionRunner } from "../../src/expressions/expressionRunner";
import { FunctionFactory } from "../../src/functionsfactory";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { QuestionMatrixDynamicModel } from "../../src/question_matrixdynamic";
import { QuestionMatrixDropdownModelBase } from "../../src/question_matrixdropdownbase";
import { QuestionDropdownModel } from "../../src/question_dropdown";
import { QuestionMatrixDropdownModel } from "../../src/question_matrixdropdown";
import { ItemValue } from "../../src/itemvalue";
import "../../src/question_checkbox";
import "../../src/question_boolean";
import "../../src/mask/mask_numeric";
import { ComponentCollection } from "../../src/question_custom";
import { ContainerName, IContainer, containerNames, fixedNames, titles, prefixes, createContainer, clearContainers, plain } from "./container-kit";

// An expression inside each container, its display values and the filtered values of records: the survey's rules, and
// the matrix's {matrix} filter.

const allNames = containerNames.concat(fixedNames);
// The given value in the owner's shape: [val] for a dynamic list, { r1: val } for fixed rows, val for the composite.
const inOwnerShape = (c: IContainer, val: any): any => c.wrap(val)[c.owner.name];
const recordOf = (c: IContainer, ownerValue: any): any => {
  if (c.name === "composite") return ownerValue;
  return fixedNames.indexOf(c.name) > -1 ? ownerValue.r1 : ownerValue[0];
};
// The container's display value: the survey's page, the record of a Dynamic Panel or matrix, the composite's value.
// The survey's container-level display is its page's, which lists its questions only.
const displayOf = (c: IContainer, keysAsText: boolean, val?: any): any => {
  if (c.name === "survey") return plain((<any>c.survey.pages[0]).getDisplayValue(keysAsText, val));
  const given = val === undefined ? undefined : inOwnerShape(c, val);
  return plain(recordOf(c, c.owner.getDisplayValue(keysAsText, given)));
};
const pick = (base: any, changes: any): any => Object.assign({}, base, changes);

describe("an expression inside the container reads a name of the container", () => {
  afterEach(() => { clearContainers(); });
  // Each expression reads a name with the container's prefix: {panel.t}, {row.t}, {composite.t}, {t} in the survey.
  const reads: { [key: string]: string } = { plain: "t", unwrapped: "t-unwrapped", comment: "c-Comment", commentByValueName: "kv-Comment",
    commentByName: "k-Comment", unownedComment: "x-Comment", unownedKey: "raw", valueNameOtherCase: "tv" };
  const surveyReads = { plain: "abc", unwrapped: "abc", comment: "note", commentByValueName: "knote", commentByName: undefined,
    unownedComment: "orphan", unownedKey: "rawval", valueNameOtherCase: "up" };
  // Every container reads a name as the survey does.
  const expected: { [name in ContainerName]: any } = {
    survey: surveyReads,
    dynamicPanel: surveyReads,
    matrixCell: surveyReads,
    matrixDetail: surveyReads,
    fixedCell: surveyReads,
    fixedDetail: surveyReads,
    composite: surveyReads
  };
  allNames.forEach(name => {
    test(titles[name] + ": the plain name, the unwrap postfix, comment keys and keys no question owns", () => {
      const prefix = prefixes[name];
      const elements: Array<any> = [
        { type: "text", name: "t" },
        { type: "dropdown", name: "c", choices: ["a"], showCommentArea: true },
        { type: "dropdown", name: "k", valueName: "kv", choices: ["a"], showCommentArea: true },
        { type: "text", name: "u", valueName: "TV" }
      ];
      Object.keys(reads).forEach(key => elements.push({ type: "expression", name: "e_" + key, expression: "{" + prefix + reads[key] + "}" }));
      const c = createContainer(name, elements);
      // Built first, then pushed: a matrix detail panel built from a record drops its comments.
      c.q("t");
      c.setValue({ t: "abc", c: "a", "c-Comment": "note", kv: "a", "kv-Comment": "knote", "x-Comment": "orphan", raw: "rawval", TV: "up" });
      expect(c.q("k").comment, "#1: the question shows its comment").toBe("knote");
      const actual: any = {};
      Object.keys(reads).forEach(key => { actual[key] = c.q("e_" + key).value; });
      expect(actual, "#2").toEqual(expected[name]);
    });
  });
});

describe("display values: titles or keys, a question looked up by its value name", () => {
  afterEach(() => { clearContainers(); });
  const elements = [
    { type: "text", name: "t", title: "T" },
    { type: "dropdown", name: "c", title: "C", choices: [{ value: "a", text: "A" }] },
    { type: "dropdown", name: "k", valueName: "kv", title: "K", choices: [{ value: "a", text: "A" }] },
    { type: "text", name: "n" }
  ];
  const value = { t: "x", c: "a", kv: "a", n: "y", raw: "r" };
  // The survey's column is its page's display.
  const surveyDisplay = { keysAsText: { T: "x", C: "A", K: "A", n: "y" }, values: { t: "x", c: "A", kv: "A", n: "y" } };
  // A record's display also lists a key no question owns.
  const dynamicPanelDisplay = { keysAsText: pick(surveyDisplay.keysAsText, { raw: "r" }), values: pick(surveyDisplay.values, { raw: "r" }) };
  // Every container but the page formats its value: a key by its question's value name, a key no question owns as given.
  const matrixDisplay = dynamicPanelDisplay;
  const expected: { [name in ContainerName]: any } = {
    survey: surveyDisplay,
    dynamicPanel: dynamicPanelDisplay,
    matrixCell: matrixDisplay,
    matrixDetail: matrixDisplay,
    fixedCell: matrixDisplay,
    fixedDetail: matrixDisplay,
    composite: dynamicPanelDisplay
  };
  allNames.forEach(name => {
    test(titles[name] + ": getDisplayValue(true) and getDisplayValue(false)", () => {
      const c = createContainer(name, elements);
      c.setValue(Object.assign({}, value));
      expect(c.q("k").value, "#1: the question holds the value under its value name").toBe("a");
      expect(displayOf(c, true), "#2: keysAsText").toEqual(expected[name].keysAsText);
      expect(displayOf(c, false), "#3").toEqual(expected[name].values);
    });
  });
  // A detail panel that is not built is reached through the template, and formatting builds nothing.
  (<Array<ContainerName>>["matrixDetail", "fixedDetail"]).forEach(name => {
    test(titles[name] + " that was never opened shows every detail key as stored, under its key", () => {
      const c = createContainer(name, elements);
      c.setValue(Object.assign({}, value));
      const row = (<any>c.owner).visibleRows[0];
      expect((<any>c.owner).visibleRows.length, "#1: the row is built").toBe(1);
      expect(displayOf(c, true), "#2: keysAsText").toEqual(matrixDisplay.keysAsText);
      expect(displayOf(c, false), "#3").toEqual(matrixDisplay.values);
      expect(row.detailPanel, "#3a: the detail panel is still not built").toBeNull();
      c.q("t");
      expect(displayOf(c, true), "#4: opened").toEqual(matrixDisplay.keysAsText);
    });
  });
});

describe("display values of a given value that differs from the current one", () => {
  afterEach(() => { clearContainers(); });
  const elements = [{ type: "dropdown", name: "c", choices: [{ value: "a", text: "A" }, { value: "b", text: "B" }] }];
  // The page formats its questions' live values; a record and the composite format the given value.
  const expected: { [name in ContainerName]: string } = {
    survey: "A", dynamicPanel: "B", matrixCell: "B", matrixDetail: "B", fixedCell: "B", fixedDetail: "B", composite: "B"
  };
  allNames.forEach(name => {
    test(titles[name] + ": the value is \"a\", the container's display of the given value \"b\"", () => {
      const c = createContainer(name, elements);
      c.setValue({ c: "a" });
      expect(c.q("c").value, "#1").toBe("a");
      expect(displayOf(c, false, { c: "b" }).c, "#2").toBe(expected[name]);
    });
    test(titles[name] + ": the value is \"a\", the question's display of the given value \"b\"", () => {
      const c = createContainer(name, elements);
      c.setValue({ c: "a" });
      expect(c.q("c").getDisplayValue(false, "b")).toBe("B");
    });
  });
});

describe("display values of a Dynamic Panel record that holds a composite", () => {
  afterEach(() => { ComponentCollection.Instance.clear(); });
  const choices = [{ value: "a", text: "A" }, { value: "b", text: "B" }];
  const createPanel = (json: any): QuestionPanelDynamicModel => {
    ComponentCollection.Instance.add({ name: "pindisplay", elementsJSON: [{ type: "dropdown", name: "c", title: "C", choices: choices }] });
    const survey = new SurveyModel({ elements: [Object.assign({ type: "paneldynamic", name: "pd",
      templateElements: [{ type: "pindisplay", name: "cq", title: "CQ" }, { type: "dropdown", name: "d", title: "D", choices: choices }] }, json)] });
    survey.data = { pd: [{ cq: { c: "a" }, d: "a" }, { cq: { c: "b" }, d: "b" }] };
    return <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
  };
  test("a record off the page, whose panel is not built, shows the template composite's empty content", () => {
    const pd = createPanel({ pageSize: 1 });
    expect(pd.panels.length, "#1: only the first record has a panel").toBe(1);
    // The template composite formats the record's value.
    expect(plain(pd.getDisplayValue(false)), "#2").toEqual([{ cq: { c: "A" }, d: "A" }, { cq: { c: "B" }, d: "B" }]);
    expect(plain(pd.getDisplayValue(true)), "#3: keysAsText").toEqual([{ CQ: { C: "A" }, D: "A" }, { CQ: { C: "B" }, D: "B" }]);
    expect(pd.panels.length, "#4: nothing is built").toBe(1);
  });
  test("a record with a built panel shows the composite's live content, not the given value", () => {
    const pd = createPanel({});
    expect(pd.panels.length, "#1").toBe(2);
    expect(plain(pd.getDisplayValue(false)), "#2").toEqual([{ cq: { c: "A" }, d: "A" }, { cq: { c: "B" }, d: "B" }]);
    const given = [{ cq: { c: "b" }, d: "b" }, { cq: { c: "a" }, d: "a" }];
    expect(plain(pd.getDisplayValue(false, given)), "#3: the dropdown and the composite format the given value")
      .toEqual([{ cq: { c: "B" }, d: "B" }, { cq: { c: "A" }, d: "A" }]);
  });
});

describe("the filtered values of records", () => {
  // The second record is hidden by the owner, the third is empty, the fourth holds only a key no question owns.
  const records = [{ a: "x", raw: "r" }, { a: "hide", raw: "h" }, {}, { raw: "only" }];
  // second: the path of the hidden second record.
  const owners: Array<{ name: string, json: any, data: any, filtered: any, second: string }> = [
    { name: "a Dynamic Panel", data: records, filtered: records, second: "m[1]",
      json: { type: "paneldynamic", name: "m", templateVisibleIf: "{panel.a} != 'hide'", templateElements: [{ type: "text", name: "a" }] } },
    // The visible, non-empty rows, each as stored: a row holding only a key no question owns is one of them.
    { name: "a matrixdynamic", data: records, filtered: [records[0], records[3]], second: "m[1]",
      json: { type: "matrixdynamic", name: "m", rowCount: 0, rowsVisibleIf: "{row.a} != 'hide'", columns: [{ name: "a", cellType: "text" }] } },
    { name: "a matrixdropdown", data: { r1: records[0], r2: records[1], r3: records[2], r4: records[3] }, filtered: { r1: records[0], r4: records[3] }, second: "m.r2",
      json: { type: "matrixdropdown", name: "m", rows: ["r1", "r2", "r3", "r4"], rowsVisibleIf: "{item} != 'r2'", columns: [{ name: "a", cellType: "text" }] } }
  ];
  const run = (expression: string, q: Question): any => plain(new ExpressionRunner(expression).runContext(q.getValueGetterContext()));
  owners.forEach(owner => {
    test(owner.name + ": what a trigger, an expression outside and one inside a record read", () => {
      const survey = new SurveyModel({ elements: [owner.json, { type: "text", name: "outer" }] });
      survey.data = { m: owner.data };
      const q: any = survey.getQuestionByName("m");
      const outer = survey.getQuestionByName("outer");
      expect(plain(q.getFilteredData()), "#1: before the records are built").toEqual(owner.filtered);
      const isPanel = owner.json.type === "paneldynamic";
      if (!isPanel) expect(q.areObjectsBuilt(), "#1a: the rows are not built for it").toBe(false);
      const inner: Question = isPanel ? q.panels[0].getQuestionByName("a") : q.visibleRows[0].getQuestionByColumnName("a");
      // survey.getFilteredValues() is what the triggers are checked with.
      expect(plain(survey.getFilteredValues().m), "#2: the triggers").toEqual(owner.data);
      expect(run("{m}", outer), "#3: {m} outside").toEqual(owner.data);
      expect(run("{m}", inner), "#4: {m} inside a record").toEqual(owner.data);
      expect(plain(q.getFilteredData()), "#5: once built").toEqual(owner.filtered);
      // A matrix row reads its matrix's filtered data as {matrix}; a Dynamic Panel has no such variable.
      expect(run("{matrix}", inner), "#6: {matrix} inside a record").toEqual(isPanel ? null : owner.filtered);
    });
    test(owner.name + ": a trigger and a visibleIf read the hidden record's stored keys", () => {
      const condition = "{" + owner.second + ".raw} = 'h' and {" + owner.second + ".a} = 'hide'";
      const survey = new SurveyModel({ elements: [owner.json, { type: "text", name: "outer", visibleIf: condition }],
        triggers: [{ type: "setvalue", expression: condition, setToName: "fired", setValue: true }] });
      expect(survey.getQuestionByName("outer").isVisible, "#1").toBe(false);
      survey.setValue("m", owner.data);
      expect(survey.getValue("fired"), "#2: the trigger").toBe(true);
      expect(survey.getQuestionByName("outer").isVisible, "#3: the visibleIf").toBe(true);
    });
  });
});

describe("an expression inside the container reads a checkbox with valuePropertyName as the survey does", () => {
  afterEach(() => { clearContainers(); });
  const elements = [
    { type: "checkbox", name: "t", valuePropertyName: "v", choices: ["a", "b"] },
    { type: "expression", name: "e_plain", expression: "" },
    { type: "expression", name: "e_unwrapped", expression: "" }
  ];
  allNames.forEach(name => {
    test(titles[name] + ": {t} and {t-unwrapped} read the unwrapped values", () => {
      const prefix = prefixes[name];
      const json = JSON.parse(JSON.stringify(elements));
      json[1].expression = "{" + prefix + "t}";
      json[2].expression = "{" + prefix + "t-unwrapped}";
      const c = createContainer(name, json);
      c.q("t");
      c.setValue({ t: [{ v: "a" }, { v: "b" }] });
      expect(c.q("e_plain").value, "#1").toEqual(["a", "b"]);
      expect(c.q("e_unwrapped").value, "#2").toEqual(["a", "b"]);
    });
  });
  test("a record without an object, a paged matrixdynamic: {prevRow.t} and {prevRow.t-unwrapped} from the first row of page 2", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", rowCount: 0, pageSize: 2, columns: [
      { name: "t", cellType: "checkbox", valuePropertyName: "v", choices: ["a", "b"] },
      { name: "p", cellType: "expression", expression: "{prevRow.t}" },
      { name: "u", cellType: "expression", expression: "{prevRow.t-unwrapped}" }] }] });
    survey.data = { m: [{ t: [{ v: "a" }] }, { t: [{ v: "b" }] }, { t: [{ v: "a" }] }] };
    const m = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    m.visibleRows;
    m.paging.nextPage();
    const row = m.visibleRows[0];
    expect(row.rowIndex, "#1: the first row of page 2").toBe(3);
    expect(row.getQuestionByColumnName("p").value, "#2: {prevRow.t}").toEqual(["b"]);
    expect(row.getQuestionByColumnName("u").value, "#3: {prevRow.t-unwrapped}").toEqual(["b"]);
  });
});

describe("an expression inside a composite reads its stored value", () => {
  afterEach(() => { clearContainers(); });
  test("{composite.raw} after an inner write, and {composite.C-comment} in another letter case", () => {
    const c = createContainer("composite", [
      { type: "text", name: "t" },
      { type: "dropdown", name: "c", choices: ["a"], showCommentArea: true },
      { type: "expression", name: "e_raw", expression: "{composite.raw}" },
      { type: "expression", name: "e_comment", expression: "{composite.C-comment}" }
    ]);
    c.setValue({ c: "a", "c-Comment": "note", raw: "r" });
    c.q("t").value = "typed";
    expect(plain(c.stored()), "#1: the inner write keeps the key").toMatchObject({ c: "a", "c-Comment": "note", raw: "r", t: "typed" });
    expect(c.q("e_raw").value, "#2").toBe("r");
    expect(c.q("e_comment").value, "#3").toBe("note");
  });
});

describe("display values formatted by value name, through the template, nothing built", () => {
  afterEach(() => { clearContainers(); });
  const choices = [{ value: "a", text: "A" }, { value: "b", text: "B" }];
  test("a matrix detail question with its own valueName, displayed with and without its panel", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", rowCount: 0, detailPanelMode: "underRow",
      columns: [{ name: "col", cellType: "dropdown", choices: choices }],
      detailElements: [{ type: "dropdown", name: "k", valueName: "kv", title: "K", choices: choices }] }] });
    survey.data = { m: [{ col: "a", kv: "b" }, { col: "b", kv: "a" }] };
    const m = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    expect(plain(m.getDisplayValue(true)), "#1: no panel").toEqual([{ col: "A", K: "B" }, { col: "B", K: "A" }]);
    expect(m.visibleRows[0].detailPanel, "#2: no panel is built").toBeNull();
    m.visibleRows[0].showDetailPanel();
    expect(plain(m.getDisplayValue(true)), "#3: one panel").toEqual([{ col: "A", K: "B" }, { col: "B", K: "A" }]);
    expect(plain(m.getDisplayValue(false)), "#4").toEqual([{ col: "A", kv: "B" }, { col: "B", kv: "A" }]);
  });
  test("a paged Dynamic Panel: a record off the page is formatted through the template, and nothing is built", () => {
    const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "pd", pageSize: 1,
      templateElements: [{ type: "dropdown", name: "k", valueName: "kv", title: "K", choices: choices }] }] });
    survey.data = { pd: [{ kv: "a" }, { kv: "b", raw: "r" }] };
    const pd = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
    expect(pd.panels.length, "#1").toBe(1);
    expect(plain(pd.getDisplayValue(true)), "#2").toEqual([{ K: "A" }, { K: "B", raw: "r" }]);
    expect(pd.panels.length, "#3: nothing is built").toBe(1);
  });
  test("a paged matrixdynamic: a record off the page is formatted through the template, and nothing is built", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", rowCount: 0, pageSize: 1,
      columns: [{ name: "k", valueName: "kv", title: "K", cellType: "dropdown", choices: choices }] }] });
    survey.data = { m: [{ kv: "a" }, { kv: "b", raw: "r" }] };
    const m = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    expect(m.visibleRows.length, "#1").toBe(1);
    expect(plain(m.getDisplayValue(true)), "#2").toEqual([{ K: "A" }, { K: "B", raw: "r" }]);
    expect(m.visibleRows.length, "#3: nothing is built").toBe(1);
  });
  test("a matrixdynamic whose rows were never built: formatted through the template, and no row is built", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", rowCount: 0,
      columns: [{ name: "k", valueName: "kv", title: "K", cellType: "dropdown", choices: choices }] }] });
    survey.data = { m: [{ kv: "a" }, { kv: "b", raw: "r" }] };
    const m = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    expect(plain(m.getDisplayValue(true)), "#1").toEqual([{ K: "A" }, { K: "B", raw: "r" }]);
    expect(m["areObjectsBuilt"](), "#2: no row is built").toBe(false);
  });
  test("the composite given a value with a key no question owns", () => {
    const c = createContainer("composite", [{ type: "dropdown", name: "c", title: "C", choices: choices }]);
    c.setValue({ c: "a" });
    expect(plain(c.owner.getDisplayValue(false, { c: "b", raw: "r" })), "#1").toEqual({ c: "B", raw: "r" });
    expect(plain(c.owner.getDisplayValue(true, { c: "b", raw: "r" })), "#2").toEqual({ C: "B", raw: "r" });
    expect(plain(c.owner.getDisplayValue(false)), "#3: its own value").toEqual({ c: "A" });
  });
  test("a component with a JSON getDisplayValue: it is still used", () => {
    ComponentCollection.Instance.add({ name: "pinjsondisplay", elementsJSON: [{ type: "dropdown", name: "c", choices: choices }],
      getDisplayValue: (): any => "custom" });
    const survey = new SurveyModel({ elements: [{ type: "pinjsondisplay", name: "cq" }] });
    survey.setValue("cq", { c: "a" });
    const cq = survey.getQuestionByName("cq");
    expect(cq.getDisplayValue(false), "#1").toBe("custom");
    expect(cq.getDisplayValue(false, { c: "b" }), "#2").toBe("custom");
  });
});

describe("the totals read the visible, non-empty rows as stored", () => {
  // The second row is hidden, the third is empty, the fourth holds only a key no question owns, the fifth only a comment.
  const createMatrix = (column: any, data: Array<any>): QuestionMatrixDynamicModel => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", rowCount: 0, rowsVisibleIf: "{row.h} != true",
      columns: [Object.assign({ name: "a", totalType: "sum" }, column), { name: "h", cellType: "boolean" },
        { name: "s", cellType: "dropdown", choices: ["x"], showCommentArea: true }] }] });
    survey.data = { m: data };
    return <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
  };
  const rows = (a1: any, a2: any): Array<any> => [{ a: a1 }, { a: a2, h: true }, {}, { raw: "r" }, { "s-Comment": "note" }];
  // A cell edit runs the totals again.
  const total = (m: QuestionMatrixDynamicModel): any => {
    m.visibleRows[0].getQuestionByColumnName("s").value = "x";
    return m.visibleTotalRow.getQuestionByColumnName("a").value;
  };
  test("a numeric column", () => {
    const m = createMatrix({ cellType: "text", inputType: "number" }, rows(1, 10));
    expect(total(m), "#1").toBe(1);
    m.visibleRows[0].getQuestionByColumnName("a").value = 3;
    expect(m.visibleTotalRow.getQuestionByColumnName("a").value, "#2").toBe(3);
  });
  test("a numeric column: the total of the rows as they are loaded leaves the hidden row out", () => {
    const m = createMatrix({ cellType: "text", inputType: "number" }, rows(1, 10));
    expect(m.visibleTotalRow.getQuestionByColumnName("a").value, "#1").toBe(1);
  });
  test("a masked numeric column with saveMaskedValue: the values are unmasked", () => {
    const m = createMatrix({ cellType: "text", maskType: "numeric", maskSettings: { saveMaskedValue: true } }, rows("1,000", "10,000"));
    expect(total(m), "#1").toBe(1000);
  });
  test("a matrixdropdown: a row added or removed without a view runs the totals again", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdropdown", name: "m", rows: ["r1", "r2"],
      columns: [{ name: "a", cellType: "text", inputType: "number", totalType: "sum" }] }] });
    survey.data = { m: { r1: { a: 2 }, r2: { a: 1 }, r3: { a: 5 } } };
    const m = <QuestionMatrixDropdownModel>survey.getQuestionByName("m");
    m.visibleRows;
    expect(m.totalValue, "#1: r3 is no row").toEqual({ a: 3 });
    m.rows.push(new ItemValue("r3"));
    expect(m.totalValue, "#2: r3 added").toEqual({ a: 8 });
    m.rows.splice(0, 1);
    expect(m.totalValue, "#3: r1 removed").toEqual({ a: 6 });
  });
  // A plain read unwraps the values, as {t} reads the checkbox itself.
  test("a checkbox column with valuePropertyName read by a {matrix} expression", () => {
    FunctionFactory.Instance.register("pinColumnA", (params: Array<any>): string => JSON.stringify(params[0].map((row: any) => row.a)));
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", rowCount: 0, rowsVisibleIf: "{row.h} != true",
      columns: [{ name: "a", cellType: "checkbox", valuePropertyName: "v", choices: ["x", "y"] }, { name: "h", cellType: "boolean" },
        { name: "e", cellType: "expression", expression: "pinColumnA({matrix})" }] }] });
    survey.data = { m: [{ a: [{ v: "x" }] }, { a: [{ v: "y" }], h: true }, { a: [{ v: "y" }], raw: "r" }] };
    const m = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    m.visibleRows[0].getQuestionByColumnName("h").value = false;
    expect(m.visibleRows[0].getQuestionByColumnName("e").value, "#1").toBe("[[\"x\"],[\"y\"]]");
    FunctionFactory.Instance.unregister("pinColumnA");
  });
});

describe("clearing hidden rows keeps the other rows as stored", () => {
  const owners = [
    { name: "a matrixdynamic", json: { type: "matrixdynamic", name: "m", rowCount: 0, rowsVisibleIf: "{row.a} != 'hide'" },
      data: [{ a: "x", raw: "r" }, { a: "x" }, { "a-Comment": "lone" }], expected: [{ a: "x", raw: "r" }, { "a-Comment": "lone" }] },
    { name: "a matrixdropdown", json: { type: "matrixdropdown", name: "m", rows: ["r1", "r2", "r3"], rowsVisibleIf: "{row.a} != 'hide'" },
      data: { r1: { a: "x", raw: "r" }, r2: { a: "x" }, r3: { "a-Comment": "lone" } }, expected: { r1: { a: "x", raw: "r" }, r3: { "a-Comment": "lone" } } }
  ];
  const column = { name: "a", cellType: "dropdown", choices: ["x", "hide"], showCommentArea: true };
  owners.forEach(owner => {
    (<Array<"onHidden" | "onComplete">>["onHidden", "onComplete"]).forEach(mode => {
      test(owner.name + ", " + mode + ": the visible rows keep their keys no question owns and their lone comments", () => {
        const survey = new SurveyModel({ clearInvisibleValues: mode, elements: [Object.assign({ columns: [column] }, owner.json)] });
        survey.data = { m: owner.data };
        const m = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("m");
        m.visibleRows;
        if (mode === "onComplete") m.visibleRows[1].getQuestionByColumnName("a").value = "hide";
        if (mode === "onHidden") {
          m.visibleRows[1].getQuestionByColumnName("a").value = "hide";
        } else {
          survey.doComplete();
        }
        expect(plain(survey.data.m), "#1").toEqual(owner.expected);
      });
    });
  });
  test("a paged matrixdynamic, onComplete: a row without an object keeps its key no question owns", () => {
    const survey = new SurveyModel({ clearInvisibleValues: "onComplete", elements: [{ type: "matrixdynamic", name: "m", rowCount: 0, pageSize: 1,
      rowsVisibleIf: "{row.a} != 'hide'", columns: [column] }] });
    survey.data = { m: [{ a: "x" }, { a: "hide" }, { a: "x", raw: "r" }, { "a-Comment": "lone" }] };
    const m = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    expect(m.visibleRows.length, "#1").toBe(1);
    survey.doComplete();
    expect(plain(survey.data.m), "#2").toEqual([{ a: "x" }, { a: "x", raw: "r" }, { "a-Comment": "lone" }]);
  });
});

describe("{matrix} in a matrix that edits a survey element", () => {
  test("the value as it is", () => {
    const edited = new QuestionDropdownModel("q1");
    edited.choices = [1, 2];
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "choices", rowCount: 0,
      columns: [{ name: "value", cellType: "text" }, { name: "e", cellType: "expression", expression: "{matrix}" }] }] });
    survey.editingObj = edited;
    const m = <QuestionMatrixDynamicModel>survey.getQuestionByName("choices");
    expect(m.visibleRows.length, "#1").toBe(2);
    expect(m.getFilteredData(), "#2").toBe(m.value);
    expect(plain(m.visibleRows[0].getQuestionByColumnName("e").value), "#3").toEqual([{ value: 1 }, { value: 2 }]);
  });
});

describe("step 06 review: {matrix} and the totals read each row's own record", () => {
  afterEach(() => { FunctionFactory.Instance.unregister("pinCountRuns"); });
  const createSum = (data: Array<any>): { survey: SurveyModel, m: QuestionMatrixDynamicModel } => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", rowCount: 0,
      columns: [{ name: "a", cellType: "text", inputType: "number", totalType: "sum" },
        { name: "s", cellType: "expression", expression: "sumInArray({matrix}, 'a')" }] }] });
    survey.data = { m: data };
    const m = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    m.visibleRows;
    return { survey, m };
  };
  const cellsS = (m: QuestionMatrixDynamicModel): Array<any> => m.visibleRows.map(row => row.getQuestionByColumnName("s").value);
  test("removeRow(1) and removeRow(0): the total and the {matrix} cells", () => {
    let res = createSum([{ a: 1 }, { a: 2 }, { a: 4 }, { a: 8 }]);
    res.m.removeRow(1);
    expect(res.survey.data["m-total"], "#1").toEqual({ a: 13 });
    expect(cellsS(res.m), "#2").toEqual([13, 13, 13]);
    res = createSum([{ a: 1 }, { a: 2 }, { a: 4 }]);
    res.m.removeRow(0);
    expect(res.survey.data["m-total"], "#3").toEqual({ a: 6 });
    expect(cellsS(res.m), "#4").toEqual([6, 6]);
  });
  test("a matrixdropdown row removed and inserted again: every {matrix} cell, the new row's too", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdropdown", name: "m", rows: ["r1", "r2", "r3"],
      columns: [{ name: "a", cellType: "text", inputType: "number", totalType: "sum" },
        { name: "s", cellType: "expression", expression: "sumInArray({matrix}, 'a')" }] }] });
    survey.data = { m: { r1: { a: 1 }, r2: { a: 2 }, r3: { a: 4 } } };
    const m = <QuestionMatrixDropdownModel>survey.getQuestionByName("m");
    m.visibleRows;
    m.rows.splice(0, 1);
    expect(m.visibleRows.map(row => row.getQuestionByColumnName("s").value), "#1").toEqual([6, 6]);
    m.rows.splice(0, 0, new ItemValue("r1"));
    expect(m.visibleRows.map(row => row.getQuestionByColumnName("s").value), "#2: r1 comes back empty").toEqual([6, 6, 6]);
    expect(m.totalValue, "#3").toEqual({ a: 6 });
  });
  test("under paging a read runs no visibility condition: the list's flags are it", () => {
    let runs = 0;
    FunctionFactory.Instance.register("pinCountRuns", (params: Array<any>): any => { runs++; return params[0]; });
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", rowCount: 0, pageSize: 2,
      rowsVisibleIf: "pinCountRuns({row.a}) != 'hide'", columns: [{ name: "a", cellType: "text" }] }] });
    survey.data = { m: [{ a: "x" }, { a: "hide" }, { a: "y" }, { a: "z" }] };
    const m = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    m.visibleRows;
    runs = 0;
    expect(plain(m.getFilteredData()), "#1").toEqual([{ a: "x" }, { a: "y" }, { a: "z" }]);
    expect(runs, "#2").toBe(0);
  });
  test("a total read before the rows are built creates no record list", () => {
    const { survey } = { survey: new SurveyModel({ elements: [{ type: "text", name: "q" }, { type: "matrixdynamic", name: "m", rowCount: 0,
      columns: [{ name: "a", cellType: "text", inputType: "number", totalType: "sum" }] }] }) };
    survey.data = { m: [{ a: 1 }, { a: 2 }] };
    const m: any = survey.getQuestionByName("m");
    expect(plain(m.getFilteredData()), "#1").toEqual([{ a: 1 }, { a: 2 }]);
    expect(m.areObjectsBuilt(), "#2").toBe(false);
    expect(m.dataListValue, "#3: no list").toBeFalsy();
  });
});

describe("step 06 review: named behaviour changes", () => {
  afterEach(() => { clearContainers(); });
  test("clearing a hidden row keeps an empty visible row of a matrixdynamic, as stored", () => {
    const survey = new SurveyModel({ clearInvisibleValues: "onHidden", elements: [{ type: "matrixdynamic", name: "m", rowCount: 0,
      rowsVisibleIf: "{row.a} != 'hide'", columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "text" }] }] });
    survey.data = { m: [{ a: "x" }, { b: "1" }, { a: "y" }] };
    const m = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    m.visibleRows;
    m.addRow();
    m.visibleRows[0].getQuestionByColumnName("a").value = "hide";
    expect(plain(survey.data.m), "#1").toEqual([{ b: "1" }, { a: "y" }, {}]);
    expect(m.rowCount, "#2").toBe(3);
  });
  test("the composite's display lists a comment key, as a record's does", () => {
    const c = createContainer("composite", [{ type: "dropdown", name: "c", title: "C", choices: ["a"], showOtherItem: true }]);
    c.setValue({ c: "other", "c-Comment": "my" });
    expect(plain(c.owner.getDisplayValue(true)), "#1").toEqual({ "c-Comment": "my", C: "my" });
  });
  test("a matrixdynamic never built is formatted by its column templates: a cell's own choices are not read", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", rowCount: 0,
      columns: [{ name: "c", cellType: "dropdown", choices: [1, 2] }] }] });
    survey.onMatrixCellCreated.add((_, options: any) => { options.cellQuestion.choices = [{ value: 1, text: "One" }, { value: 2, text: "Two" }]; });
    survey.data = { m: [{ c: 1 }, { c: 2 }] };
    const m = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    expect(plain(m.getDisplayValue(false)), "#1: the template").toEqual([{ c: "1" }, { c: "2" }]);
    m.visibleRows;
    expect(plain(m.getDisplayValue(false)), "#2: the rows' cells").toEqual([{ c: "One" }, { c: "Two" }]);
  });
});

describe("the display of a composite with converters (valueToQuestion / valueFromQuestion)", () => {
  afterEach(() => { ComponentCollection.Instance.clear(); });
  test("the stored value is formatted in the content panel's shape, the given one too", () => {
    ComponentCollection.Instance.add(<any>{ name: "pinconverted", elementsJSON: [
      { type: "dropdown", name: "item1", title: "Item 1", choices: [{ value: "a", text: "A" }] }, { type: "text", name: "item2" }],
    valueToQuestion: (val: any): any => !val ? "" : (val.item1 || "") + "," + (val.item2 || ""),
    valueFromQuestion: (val: any): any => { if (!val) return {}; const res = val.split(","); return { item1: res[0], item2: res[1] || "" }; } });
    const survey = new SurveyModel({ elements: [{ type: "pinconverted", name: "q1" }] });
    const q1 = survey.getQuestionByName("q1");
    q1.value = "a,b";
    expect(survey.data, "#1: stored through valueToQuestion").toEqual({ q1: "a,b" });
    expect(plain(q1.getDisplayValue(false)), "#2").toEqual({ item1: "A", item2: "b" });
    expect(plain(q1.getDisplayValue(true)), "#3: keysAsText").toEqual({ "Item 1": "A", item2: "b" });
    expect(plain(q1.getDisplayValue(false, "a,z")), "#4: the given value").toEqual({ item1: "A", item2: "z" });
    expect(plain(survey.getPlainData()[0].displayValue), "#5").toEqual({ "Item 1": "A", item2: "b" });
  });
});
