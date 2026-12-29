import { describe, expect, test, afterEach } from "vitest";
import { SurveyModel } from "../../src/survey";
import { Question } from "../../src/question";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { QuestionMatrixDynamicModel } from "../../src/question_matrixdynamic";
import "../../src/question_checkbox";
import { containerNames, fixedNames, titles, prefixes, createContainer, clearContainers } from "./container-kit";

// A container finds its question by a value name as the survey does: an exact name wins, and only without one does letter
// case not matter. The reads without an exact name are in container-expressions-display.tests.ts.

const allNames = containerNames.concat(fixedNames);

describe("two value names that differ in letter case only: an expression reads the exact one", () => {
  afterEach(() => { clearContainers(); });
  [["Q", "q"], ["q", "Q"]].forEach(order => {
    allNames.forEach(name => {
      test(titles[name] + ", " + order.join(" then "), () => {
        const prefix = prefixes[name];
        const elements: Array<any> = order.map(n => ({ type: "text", name: n }));
        elements.push({ type: "expression", name: "upper", expression: "{" + prefix + "Q}" });
        elements.push({ type: "expression", name: "lower", expression: "{" + prefix + "q}" });
        const c = createContainer(name, elements);
        c.q("Q").value = "big";
        c.q("q").value = "small";
        expect([c.q("upper").value, c.q("lower").value]).toEqual(["big", "small"]);
      });
    });
  });
  test("a matrix row: a column Q and a detail question q", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", rowCount: 1, detailPanelMode: "underRow",
      columns: [{ name: "Q", cellType: "text" }, { name: "upper", cellType: "expression", expression: "{row.Q}" },
        { name: "lower", cellType: "expression", expression: "{row.q}" }],
      detailElements: [{ type: "text", name: "q" }] }] });
    const row = (<QuestionMatrixDynamicModel>survey.getQuestionByName("m")).visibleRows[0];
    row.showDetailPanel();
    row.cells[0].question.value = "big";
    row.detailPanel.getQuestionByName("q").value = "small";
    expect([row.cells[1].question.value, row.cells[2].question.value]).toEqual(["big", "small"]);
  });
  // A field without a question of its own is read as its template question reads it: a checkbox without its valuePropertyName.
  [["Q", "q"], ["q", "Q"]].forEach(order => {
    test("a detail panel that was never opened, " + order.join(" then "), () => {
      const types: { [name: string]: any } = { Q: { type: "text", name: "Q" }, q: { type: "checkbox", name: "q", choices: ["a", "b"], valuePropertyName: "id" } };
      const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", rowCount: 0, detailPanelMode: "underRow",
        columns: [{ name: "has", cellType: "expression", expression: "iif({row.q} contains 'a', 'yes', 'no')" }],
        detailElements: order.map(n => types[n]) }] });
      survey.data = { m: [{ Q: "big", q: [{ id: "a" }] }] };
      const row = (<QuestionMatrixDynamicModel>survey.getQuestionByName("m")).visibleRows[0];
      expect(row.cells[0].question.value, "#1").toBe("yes");
      expect(row.detailPanel, "#2: still not built").toBeNull();
    });
  });
  const records = ["no", "yes", "no", "yes"].map((val, i) => ({ Q: "B" + i, q: val }));
  [0, 2].forEach(pageSize => {
    test("the records a condition shows, " + (pageSize ? "paged" : "not paged"), () => {
      const survey = new SurveyModel({ elements: [
        { type: "paneldynamic", name: "pd", pageSize, templateVisibleIf: "{panel.q} = 'yes'", templateElements: [{ type: "text", name: "Q" }, { type: "text", name: "q" }] },
        { type: "matrixdynamic", name: "m", rowCount: 0, pageSize, rowsVisibleIf: "{row.q} = 'yes'", columns: [{ name: "Q", cellType: "text" }, { name: "q", cellType: "text" }] }] });
      survey.data = { pd: records, m: records };
      const pd = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
      const m = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
      expect(pd.visiblePanels.map(p => p.getQuestionByName("Q").value), "#1").toEqual(["B1", "B3"]);
      expect(m.visibleRows.map(row => row.cells[0].question.value), "#2").toEqual(["B1", "B3"]);
    });
  });
  test("a detail panel that was never opened: a question named as a member of Object.prototype has no answer", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", rowCount: 0, detailPanelMode: "underRow",
      columns: [{ name: "a", cellType: "expression", expression: "iif({row.toString} empty, 'empty', 'answered')" }],
      detailElements: [{ type: "text", name: "toString" }] }] });
    survey.data = { m: [{ b: 1 }] };
    expect((<QuestionMatrixDynamicModel>survey.getQuestionByName("m")).visibleRows[0].cells[0].question.value).toBe("empty");
  });
});

describe("getQuestionsByValueName", () => {
  test("a page: a single question found in another letter case comes in a new array", () => {
    const survey = new SurveyModel({ elements: [{ type: "text", name: "q" }] });
    survey.pages[0].getQuestionsByValueName("Q", true).pop();
    expect(survey.pages[0].getQuestionsByValueName("Q", true).map(q => q.name)).toEqual(["q"]);
  });
  test("a row: an exact name in the columns or in the detail panel wins over any other in the row", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", rowCount: 1, detailPanelMode: "underRow",
      columns: [{ name: "c1", valueName: "ab", cellType: "text" }, { name: "c2", valueName: "X", cellType: "text" }],
      detailElements: [{ type: "text", name: "d1", valueName: "AB" }, { type: "text", name: "d2", valueName: "x" }] }] });
    const row = (<QuestionMatrixDynamicModel>survey.getQuestionByName("m")).visibleRows[0];
    row.showDetailPanel();
    const inRow = (key: string): Array<string> => row.getQuestionsByValueName(key, true).map(q => q.name);
    expect([inRow("ab"), inRow("AB"), inRow("Ab")], "#1").toEqual([["c1"], ["d1"], ["c1", "d1"]]);
    expect([inRow("X"), inRow("x")], "#2").toEqual([["c2"], ["d2"]]);
  });
});

describe("a template or a row follows its questions", () => {
  const find = (owner: Question, key: string): string => (<any>owner).getRecordTemplateQuestion(key, true)?.name;
  test("a template question of a Dynamic Panel, in a nested panel too: a value name set, changed and cleared", () => {
    const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "pd", panelCount: 1, templateElements: [
      { type: "text", name: "a" }, { type: "panel", name: "p", elements: [{ type: "text", name: "b" }] }] }] });
    const pd = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
    ["a", "b"].forEach(name => {
      const q = <Question>pd.template.getQuestionByName(name);
      expect(find(pd, name), name + ": before").toBe(name);
      q.valueName = "V1";
      expect([find(pd, name), find(pd, "v1")], name + ": set").toEqual([undefined, name]);
      q.valueName = "v2";
      expect([find(pd, "v1"), find(pd, "v2")], name + ": changed").toEqual([undefined, name]);
      q.valueName = "";
      expect([find(pd, "v2"), find(pd, name)], name + ": cleared").toEqual([undefined, name]);
    });
  });
  test("a template question renamed by fromJSON is not found under its old name", () => {
    const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "pd", panelCount: 1, templateElements: [{ type: "text", name: "a" }] }] });
    const pd = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
    expect(find(pd, "a"), "#1").toBe("a");
    pd.template.questions[0].fromJSON({ name: "b" });
    expect(find(pd, "a"), "#2").toBeUndefined();
  });
  test("a matrix column: its template question and the cell of a built row", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", rowCount: 1, columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "text" }] }] });
    const m = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    const row = m.visibleRows[0];
    const inRow = (key: string): Array<string> => row.getQuestionsByValueName(key, true).map(q => q.name);
    expect([find(m, "a"), inRow("a")], "before").toEqual(["a", ["a"]]);
    m.columns[0].valueName = "V1";
    expect([find(m, "a"), inRow("a")], "the old name").toEqual([undefined, []]);
    expect([find(m, "v1"), inRow("v1")], "the new name").toEqual(["a", ["a"]]);
  });
  test("a row finds a detail question after its detail panel is created", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", rowCount: 1, detailPanelMode: "underRow",
      columns: [{ name: "a", cellType: "text" }, { name: "b", valueName: "v", cellType: "text" }],
      detailElements: [{ type: "text", name: "d" }, { type: "text", name: "e", valueName: "v" }] }] });
    const row = (<QuestionMatrixDynamicModel>survey.getQuestionByName("m")).visibleRows[0];
    const inRow = (key: string): Array<string> => row.getQuestionsByValueName(key).map(q => q.name);
    expect([inRow("d"), inRow("v")], "#1: not created").toEqual([[], ["b"]]);
    row.showDetailPanel();
    expect([inRow("d"), inRow("v")], "#2: the columns first").toEqual([["d"], ["b", "e"]]);
  });
});

describe("a matrix row finds its questions by value name with an index", () => {
  const createRow = (columns: Array<any>, json?: any): any => {
    const survey = new SurveyModel({ elements: [Object.assign({ type: "matrixdynamic", name: "m", rowCount: 1, columns }, json)] });
    return (<any>survey.getQuestionByName("m")).visibleRows[0];
  };
  const names = (row: any, valueName: string, caseInsensitive?: boolean): Array<string> => row.getQuestionsByValueName(valueName, caseInsensitive).map((q: any) => q.name);
  test("the clean-up of incorrect answers asks each cell for its value name a number of times that doesn't grow with the columns", () => {
    const countPerColumn = (count: number): number => {
      const columns = Array.from({ length: count }, (_, i) => ({ name: "c" + i, cellType: "dropdown", choices: [1, 2] }));
      const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", rowCount: 0, columns }] });
      const record: any = {};
      columns.forEach(column => { record[column.name] = 1; });
      survey.data = { m: [record] };
      expect((<any>survey.getQuestionByName("m")).visibleRows).toHaveLength(1);
      const getValueName = Question.prototype.getValueName;
      let calls = 0;
      Question.prototype.getValueName = function (): string { calls++; return getValueName.call(this); };
      try {
        survey.clearIncorrectValues();
      } finally {
        Question.prototype.getValueName = getValueName;
      }
      expect(survey.data).toEqual({ m: [record] });
      return calls / count;
    };
    expect(countPerColumn(40)).toBeLessThan(countPerColumn(10) * 1.5);
  });
  test("a renamed cell question is found under its new value name only", () => {
    const row = createRow([{ name: "a", cellType: "text" }, { name: "b", cellType: "text" }]);
    expect(names(row, "a"), "#1").toEqual(["a"]);
    row.cells[0].question.valueName = "b";
    expect(names(row, "a"), "#2").toEqual([]);
    expect(names(row, "b"), "#3").toEqual(["a", "b"]);
    row.cells[0].question.valueName = "";
    expect(names(row, "a"), "#4").toEqual(["a"]);
    row.cells[1].question.name = "c";
    expect(names(row, "b"), "#5").toEqual([]);
    expect(names(row, "c"), "#6").toEqual(["c"]);
  });
  test("the questions of a detail panel are found once it is created, after the cells", () => {
    const row = createRow([{ name: "a", cellType: "text" }], { detailPanelMode: "underRow", detailElements: [{ type: "text", name: "d", valueName: "a" }, { type: "text", name: "A" }] });
    expect(names(row, "a"), "#1").toEqual(["a"]);
    row.showDetailPanel();
    expect(names(row, "a"), "#2").toEqual(["a", "d"]);
    expect(names(row, "A", true), "#3: the exact name wins, wherever the question is").toEqual(["A"]);
    row.hideDetailPanel(true);
    expect(names(row, "a"), "#4").toEqual(["a"]);
    expect(names(row, "A", true), "#5").toEqual(["a"]);
  });
});
