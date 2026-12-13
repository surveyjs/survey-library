import { describe, expect, test, afterEach } from "vitest";
import { SurveyModel } from "../../src/survey";
import { Question } from "../../src/question";
import { ExpressionRunner } from "../../src/expressions/expressionRunner";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { ComponentCollection } from "../../src/question_custom";
import { ContainerName, IContainer, containerNames, fixedNames, titles, prefixes, createContainer, clearContainers, plain } from "./container-kit";

// What master does today: an expression inside each container, its display values and the filtered values of records.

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
  const recordReads = pick(surveyReads, { unwrapped: undefined });
  const expected: { [name in ContainerName]: any } = {
    survey: surveyReads,
    dynamicPanel: recordReads,
    matrixCell: recordReads,
    matrixDetail: recordReads,
    fixedCell: recordReads,
    fixedDetail: recordReads,
    // The stored keys are there: the composite's lookup does not read them.
    composite: pick(recordReads, { comment: undefined, commentByValueName: undefined, unownedComment: undefined, unownedKey: undefined })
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
  // A matrix row finds a question by name: the key kv keeps its name and its raw value.
  const matrixDisplay = { keysAsText: { T: "x", C: "A", kv: "a", n: "y", raw: "r" }, values: { t: "x", c: "A", kv: "a", n: "y", raw: "r" } };
  const expected: { [name in ContainerName]: any } = {
    survey: surveyDisplay,
    dynamicPanel: dynamicPanelDisplay,
    matrixCell: matrixDisplay,
    matrixDetail: matrixDisplay,
    fixedCell: matrixDisplay,
    fixedDetail: matrixDisplay,
    composite: surveyDisplay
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
  // The row looks a key up among its detail questions only while its detail panel exists.
  (<Array<ContainerName>>["matrixDetail", "fixedDetail"]).forEach(name => {
    test(titles[name] + " that was never opened shows every detail key as stored, under its key", () => {
      const c = createContainer(name, elements);
      c.setValue(Object.assign({}, value));
      expect((<any>c.owner).visibleRows.length, "#1: the row is built").toBe(1);
      expect(displayOf(c, true), "#2: keysAsText").toEqual(value);
      expect(displayOf(c, false), "#3").toEqual(value);
      c.q("t");
      expect(displayOf(c, true), "#4: opened").toEqual(matrixDisplay.keysAsText);
    });
  });
});

describe("display values of a given value that differs from the current one", () => {
  afterEach(() => { clearContainers(); });
  const elements = [{ type: "dropdown", name: "c", choices: [{ value: "a", text: "A" }, { value: "b", text: "B" }] }];
  // The page and the composite format their questions' live values; a record formats the given value.
  const expected: { [name in ContainerName]: string } = {
    survey: "A", dynamicPanel: "B", matrixCell: "B", matrixDetail: "B", fixedCell: "B", fixedDetail: "B", composite: "A"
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
    // data loss: the second record's composite answer is not in its display value; its dropdown is.
    expect(plain(pd.getDisplayValue(false)), "#2").toEqual([{ cq: { c: "A" }, d: "A" }, { cq: {}, d: "B" }]);
    expect(plain(pd.getDisplayValue(true)), "#3: keysAsText").toEqual([{ CQ: { C: "A" }, D: "A" }, { CQ: {}, D: "B" }]);
  });
  test("a record with a built panel shows the composite's live content, not the given value", () => {
    const pd = createPanel({});
    expect(pd.panels.length, "#1").toBe(2);
    expect(plain(pd.getDisplayValue(false)), "#2").toEqual([{ cq: { c: "A" }, d: "A" }, { cq: { c: "B" }, d: "B" }]);
    const given = [{ cq: { c: "b" }, d: "b" }, { cq: { c: "a" }, d: "a" }];
    expect(plain(pd.getDisplayValue(false, given)), "#3: the dropdown formats the given value, the composite does not")
      .toEqual([{ cq: { c: "A" }, d: "B" }, { cq: { c: "B" }, d: "A" }]);
  });
});

describe("the filtered values of records", () => {
  // The second record is hidden by the owner, the third is empty, the fourth holds only a key no question owns.
  const records = [{ a: "x", raw: "r" }, { a: "hide", raw: "h" }, {}, { raw: "only" }];
  // second: the path of the hidden second record.
  const owners: Array<{ name: string, json: any, data: any, filtered: any, second: string }> = [
    { name: "a Dynamic Panel", data: records, filtered: records, second: "m[1]",
      json: { type: "paneldynamic", name: "m", templateVisibleIf: "{panel.a} != 'hide'", templateElements: [{ type: "text", name: "a" }] } },
    // Visible rows with an answer, each with the keys its questions store.
    { name: "a matrixdynamic", data: records, filtered: [{ a: "x" }], second: "m[1]",
      json: { type: "matrixdynamic", name: "m", rowCount: 0, rowsVisibleIf: "{row.a} != 'hide'", columns: [{ name: "a", cellType: "text" }] } },
    { name: "a matrixdropdown", data: { r1: records[0], r2: records[1], r3: records[2], r4: records[3] }, filtered: { r1: { a: "x" } }, second: "m.r2",
      json: { type: "matrixdropdown", name: "m", rows: ["r1", "r2", "r3", "r4"], rowsVisibleIf: "{item} != 'r2'", columns: [{ name: "a", cellType: "text" }] } }
  ];
  const run = (expression: string, q: Question): any => plain(new ExpressionRunner(expression).runContext(q.getValueGetterContext()));
  owners.forEach(owner => {
    test(owner.name + ": what a trigger, an expression outside and one inside a record read", () => {
      const survey = new SurveyModel({ elements: [owner.json, { type: "text", name: "outer" }] });
      survey.data = { m: owner.data };
      const q: any = survey.getQuestionByName("m");
      const outer = survey.getQuestionByName("outer");
      expect(plain(q.getFilteredData()), "#1: before the records are built, the stored value").toEqual(owner.data);
      const isPanel = owner.json.type === "paneldynamic";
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
