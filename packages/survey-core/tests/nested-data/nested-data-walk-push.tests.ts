import { describe, test, expect, afterEach } from "vitest";
import { SurveyModel } from "../../src/survey";
import { Question } from "../../src/question";
import { PanelModel } from "../../src/panel";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { QuestionMatrixDynamicModel } from "../../src/question_matrixdynamic";
import { QuestionMatrixDropdownModel } from "../../src/question_matrixdropdown";
import { MatrixDropdownRowModelBase } from "../../src/question_matrixdropdownbase";
import { ComponentCollection, QuestionCompositeModel } from "../../src/question_custom";
import "../../src/question_text";
import "../../src/question_dropdown";
import "../../src/question_radiogroup";

// The kind of a value holder, asked through the scope chain; the one walk of a scope's questions; one rule for the
// stored object that goes into the questions, in a push and in a build.

describe("nested data: the kind of a holder", () => {
  afterEach(() => { ComponentCollection.Instance.clear(); });
  test("a title inside a record or a composite reads a root name through the survey", () => {
    ComponentCollection.Instance.add({ name: "titled", elementsJSON: [{ type: "text", name: "inner", title: "C: {rootq}" }] });
    const survey = new SurveyModel({ dataNesting: "auto", elements: [
      { type: "text", name: "rootq" },
      { type: "paneldynamic", name: "pd", panelCount: 1, templateElements: [{ type: "text", name: "t", title: "P: {rootq}" }] },
      { type: "matrixdynamic", name: "m", rowCount: 1, detailPanelMode: "underRow", columns: [{ name: "c", cellType: "text" }],
        detailElements: [{ type: "text", name: "d", title: "M: {rootq}" }] },
      { type: "titled", name: "cq" }
    ] });
    survey.setValue("rootq", "R");
    const pd = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
    expect(pd.panels[0].getQuestionByName("t").locTitle.renderedHtml, "#1: a dynamic panel's record").toBe("P: R");
    const row = (<QuestionMatrixDynamicModel>survey.getQuestionByName("m")).visibleRows[0];
    row.showDetailPanel();
    expect(row.detailPanel.getQuestionByName("d").locTitle.renderedHtml, "#2: a matrix row").toBe("M: R");
    const cq = <QuestionCompositeModel>survey.getQuestionByName("cq");
    expect(cq.contentPanel.getQuestionByName("inner").locTitle.renderedHtml, "#3: a composite's content").toBe("C: R");
  });
  test("a valueName change of a panel inside a composite's content: the questions read the composite's value again", () => {
    ComponentCollection.Instance.add({ name: "twoboxes", elementsJSON: [
      { type: "panel", name: "inner", valueName: "box", elements: [{ type: "text", name: "w" }] },
      { type: "panel", name: "second", valueName: "other", elements: [{ type: "text", name: "w" }] }
    ] });
    const survey = new SurveyModel({ elements: [{ type: "twoboxes", name: "cq" }] });
    survey.data = { cq: { box: { w: "B" }, other: { w: "O" } } };
    const cq = <QuestionCompositeModel>survey.getQuestionByName("cq");
    const inner = <PanelModel>cq.contentPanel.getElementByName("inner");
    expect(inner.getQuestionByName("w").value, "#1").toBe("B");
    inner.valueName = "other";
    expect(inner.getQuestionByName("w").getDataPath(), "#2").toEqual(["other", "w"]);
    expect(inner.getQuestionByName("w").value, "#3: the new key's value").toBe("O");
  });
  // The added panel is attached before its parent is set: its data is the outer panel's scope, which passes everything
  // on to the record. It is placed as on the survey, so under "none" it gets no scope and never nests.
  test("a panel added directly into a panel with valueName inside a record that does not nest under \"none\"", () => {
    const survey = new SurveyModel({ dataNesting: "none", elements: [
      { type: "paneldynamic", name: "pd", panelCount: 1, templateElements: [
        { type: "panel", name: "outer", valueName: "o", elements: [{ type: "text", name: "a" }] }
      ] }
    ] });
    const pd = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
    const outer = <PanelModel>pd.panels[0].getElementByName("outer");
    const added = new PanelModel("added");
    added.valueName = "i";
    added.addNewQuestion("text", "q");
    outer.addElement(added);
    const q = <Question>added.getQuestionByName("q");
    q.value = "x";
    expect(q.getDataPath(), "#1: no key nests under \"none\"").toEqual(["q"]);
    expect(survey.data, "#2").toEqual({ pd: [{ q: "x" }] });
    survey.dataNesting = "auto";
    expect(q.getDataPath(), "#3: only the outer key nests once the mode does").toEqual(["o", "q"]);
  });
});

describe("nested data: a stored record goes into its questions by one rule", () => {
  const inner = [
    { type: "text", name: "t" },
    { type: "text", name: "b", defaultValue: "def" },
    { type: "dropdown", name: "c", choices: ["a"], showCommentArea: true },
    { type: "dropdown", name: "s", choices: ["a"], showOtherItem: true }
  ];
  const toColumn = (el: any): any => {
    const res = Object.assign({}, el);
    res.cellType = el.type;
    delete res.type;
    return res;
  };
  const createMatrix = (json: any): QuestionMatrixDynamicModel => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [Object.assign({ type: "matrixdynamic", name: "m" }, json)] });
    return <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
  };
  const cellsJson = { columns: inner.map(toColumn) };
  const detailJson = { detailPanelMode: "underRow", columns: [{ name: "col1", cellType: "text" }], detailElements: inner };
  const cell = (row: MatrixDropdownRowModelBase, name: string): Question => row.getQuestionByColumnName(name);
  const detail = (row: MatrixDropdownRowModelBase, name: string): Question => {
    row.showDetailPanel();
    return <Question>row.detailPanel.getQuestionByName(name);
  };
  const getters: Array<{ name: string, json: any, q: (row: MatrixDropdownRowModelBase, name: string) => Question }> = [
    { name: "a cell", json: cellsJson, q: cell },
    { name: "a detail question", json: detailJson, q: detail }
  ];
  getters.forEach(item => {
    test(item.name + " built from a stored record without the key: no default", () => {
      const m = createMatrix(item.json);
      m.survey.data = { m: [{ t: "x" }] };
      const row = m.visibleRows[0];
      expect(item.q(row, "t").value, "#1").toBe("x");
      expect(item.q(row, "b").value, "#2: the default does not apply").toBeUndefined();
      expect(m.survey.data, "#3: nothing written").toEqual({ m: [{ t: "x" }] });
    });
    test(item.name + " built from a stored record: every comment arrives, with a value or without one", () => {
      const m = createMatrix(item.json);
      m.survey.data = { m: [{ "c-Comment": "note", "s-Comment": "other text" }, { c: "a", "c-Comment": "note2", s: "other", "s-Comment": "other2" }] };
      const rows = m.visibleRows;
      expect(item.q(rows[0], "c").comment, "#1: without a value").toBe("note");
      expect(item.q(rows[0], "s").comment, "#2: without a value").toBe("other text");
      expect(item.q(rows[0], "s").isEmpty(), "#3").toBe(true);
      expect(item.q(rows[1], "c").value, "#4").toBe("a");
      expect(item.q(rows[1], "c").comment, "#5: with a value").toBe("note2");
      expect(item.q(rows[1], "s").value, "#6").toBe("other");
      expect(item.q(rows[1], "s").comment, "#7: with a value").toBe("other2");
    });
    test(item.name + " of a row added by addRow keeps its default", () => {
      const m = createMatrix(Object.assign({ rowCount: 0 }, item.json));
      m.survey.data = { m: [{ t: "x" }] };
      m.addRow();
      const rows = m.visibleRows;
      expect(item.q(rows[1], "b").value, "#1: the new row").toBe("def");
      expect(item.q(rows[0], "b").value, "#2: the stored row").toBeUndefined();
    });
    test(item.name + " of a row of rowCount with nothing stored keeps its default", () => {
      const m = createMatrix(Object.assign({ rowCount: 2 }, item.json));
      const rows = m.visibleRows;
      expect(item.q(rows[0], "b").value, "#1").toBe("def");
      expect(item.q(rows[1], "b").value, "#2").toBe("def");
    });
  });
  test("a detail panel built after a value set into a new row: no default", () => {
    const m = createMatrix(Object.assign({ rowCount: 1 }, detailJson));
    const row = m.visibleRows[0];
    m.survey.setValue("m", [{ t: "x" }]);
    expect(detail(row, "t").value, "#1").toBe("x");
    expect(detail(row, "b").value, "#2").toBeUndefined();
  });
  test("a fixed matrixdropdown row: a stored row without the key has no default, a row with nothing stored keeps it", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdropdown", name: "m", rows: ["r1", "r2"],
      columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "text", defaultValue: "def" }] }] });
    survey.data = { m: { r1: { a: "x" } } };
    const rows = (<QuestionMatrixDropdownModel>survey.getQuestionByName("m")).visibleRows;
    expect(rows[0].getQuestionByColumnName("b").value, "#1: the stored row").toBeUndefined();
    expect(rows[1].getQuestionByColumnName("b").value, "#2: nothing stored").toBe("def");
  });
  test("a fixed matrixdropdown row pushed from outside: a row with nothing stored still keeps its detail default", () => {
    const create = (): { survey: SurveyModel, rows: Array<MatrixDropdownRowModelBase> } => {
      const survey = new SurveyModel({ elements: [{ type: "matrixdropdown", name: "m", rows: ["r1", "r2"], detailPanelMode: "underRow",
        columns: [{ name: "a", cellType: "text" }], detailElements: [{ type: "text", name: "b", defaultValue: "def" }] }] });
      return { survey: survey, rows: (<QuestionMatrixDropdownModel>survey.getQuestionByName("m")).visibleRows };
    };
    let { survey, rows } = create();
    survey.data = { m: { r1: { a: "x" } } };
    expect(detail(rows[0], "b").value, "#1: the stored row").toBeUndefined();
    expect(detail(rows[1], "b").value, "#2: nothing stored").toBe("def");
    ({ survey, rows } = create());
    survey.setValue("m", { r1: { a: "x" } });
    rows[1].getQuestionByColumnName("a").value = "typed";
    expect(detail(rows[1], "b").value, "#3: a row typed into after the push, before its detail panel").toBe("def");
    ({ survey, rows } = create());
    survey.clear();
    expect(detail(rows[0], "b").value, "#4: after clear").toBe("def");
  });
  test("a new dynamic panel keeps its defaults, a stored one gets none", () => {
    const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "pd", templateElements: inner }] });
    survey.data = { pd: [{ t: "x", "c-Comment": "note" }] };
    const pd = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
    expect(pd.panels[0].getQuestionByName("b").value, "#1: the stored panel").toBeUndefined();
    expect(pd.panels[0].getQuestionByName("c").comment, "#2").toBe("note");
    pd.addPanel();
    expect(pd.panels[1].getQuestionByName("b").value, "#3: the new panel").toBe("def");
  });
  test("a sort gives a cell the record's comment without a value, as a fresh build does", () => {
    const columns = [{ name: "key", cellType: "text", inputType: "number" },
      { name: "s", cellType: "dropdown", choices: ["a"], showOtherItem: true }];
    const data = [{ key: 1, s: "a" }, { key: 2, "s-Comment": "alone" }];
    const m = createMatrix({ rowCount: 0, allowSort: true, columns: columns });
    m.survey.data = { m: data };
    const rows = m.visibleRows.slice();
    expect(rows[1].getQuestionByColumnName("s").comment, "#1: built").toBe("alone");
    m.sort([{ field: "key", direction: "desc" }]);
    expect(m.visibleRows[0], "#2: the rows are rebound").toBe(rows[0]);
    expect(m.visibleRows[0].getQuestionByColumnName("s").comment, "#3: the rebound row").toBe("alone");
    expect(m.visibleRows[0].getQuestionByColumnName("s").isEmpty(), "#4").toBe(true);
    expect(m.visibleRows[1].getQuestionByColumnName("s").comment, "#5").toBe("");
    expect(m.visibleRows[1].getQuestionByColumnName("s").value, "#6").toBe("a");
  });
  test("a page move gives a dynamic panel's question the record's comment without a value, as a fresh build does", () => {
    const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "pd", pageSize: 1,
      templateElements: [{ type: "dropdown", name: "s", choices: ["a"], showOtherItem: true }] }] });
    survey.data = { pd: [{ s: "a" }, { "s-Comment": "alone" }] };
    const pd = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
    const panel = pd.visiblePanels[0];
    expect(panel.getQuestionByName("s").value, "#1").toBe("a");
    pd.nextPage();
    expect(pd.visiblePanels[0], "#2: the panel is rebound").toBe(panel);
    expect(panel.getQuestionByName("s").comment, "#3").toBe("alone");
    expect(panel.getQuestionByName("s").isEmpty(), "#4").toBe(true);
  });
});

describe("nested data: a comment the question keeps when the pushed record has none", () => {
  // The question puts its other text into the comment while it takes the value; the record has no comment.
  const select = { type: "dropdown", name: "s", choices: ["a"], showOtherItem: true };
  test("in a matrix row", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", rowCount: 1,
      columns: [Object.assign({ cellType: "dropdown" }, select, { type: undefined })] }] });
    const row = (<QuestionMatrixDynamicModel>survey.getQuestionByName("m")).visibleRows[0];
    survey.setValue("m", [{ s: "free text" }]);
    const q = row.getQuestionByColumnName("s");
    expect(q.value, "#1").toBe("other");
    expect(q.comment, "#2").toBe("free text");
  });
  test("in a nesting panel", () => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [{ type: "panel", name: "p", valueName: "obj", elements: [select] }] });
    const q = survey.getQuestionByName("p.s");
    survey.setValue("obj", { s: "free text" });
    expect(q.value, "#1").toBe("other");
    expect(q.comment, "#2").toBe("free text");
  });
  test("in the survey", () => {
    const survey = new SurveyModel({ elements: [select] });
    const q = survey.getQuestionByName("s");
    survey.data = { s: "free text" };
    expect(q.value, "#1").toBe("other");
    expect(q.comment, "#2").toBe("free text");
  });
});

describe("nested data: a composite's undefined key and a question that is still empty", () => {
  afterEach(() => { ComponentCollection.Instance.clear(); });
  const elements = [{ type: "text", name: "t" }, { type: "text", name: "b", defaultValue: "def" }];
  test("a composite: an undefined key leaves an empty question as it is", () => {
    ComponentCollection.Instance.add({ name: "pinned", elementsJSON: elements });
    const survey = new SurveyModel({ elements: [{ type: "pinned", name: "cq" }] });
    const cq = <QuestionCompositeModel>survey.getQuestionByName("cq");
    const b = <Question>cq.contentPanel.getQuestionByName("b");
    expect(b.value, "#1: the default").toBe("def");
    survey.setValue("cq", { t: "x" });
    expect(b.value, "#2: a missing key clears the default").toBeUndefined();
    const t = <Question>cq.contentPanel.getQuestionByName("t");
    survey.setValue("cq", { b: "y" });
    t.defaultValue = "later";
    expect(t.value, "#3: an undefined key into an empty question: a default set later applies").toBe("later");
  });
  test("a nesting panel: an undefined key clears the question", () => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [{ type: "panel", name: "p", valueName: "obj", elements: elements }] });
    const b = survey.getQuestionByName("p.b");
    expect(b.value, "#1: the default").toBe("def");
    survey.setValue("obj", { t: "x" });
    expect(b.value, "#2: a missing key clears the default").toBeUndefined();
    const t = survey.getQuestionByName("p.t");
    survey.setValue("obj", { b: "y" });
    t.defaultValue = "later";
    expect(t.value, "#3: an undefined key into an empty question: a default set later applies").toBe("later");
  });
});

// RD2: the records the question created itself keep their defaults, kept per record (not by object identity).
describe("nested data: the records a question created", () => {
  test("padding to the count marks only the padded records", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", rowCount: 0,
      columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "text", defaultValue: "def" }] }] });
    const m = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    m.onFirstRendering();
    survey.data = { m: [{ a: "x" }] };
    m.visibleRows;
    m.rowCount = 2;
    m.addColumn("z");
    expect(m.visibleRows[0].getQuestionByColumnName("b").value, "#1: the stored record wins").toBeUndefined();
    expect(m.visibleRows[1].getQuestionByColumnName("b").value, "#2: the padded record keeps its default").toBe("def");
    expect(survey.data.m, "#3").toEqual([{ a: "x" }, { b: "def" }]);
  });
  test("the expression pass inside an add marks no stored record", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", rowCount: 0,
      columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "text", defaultValue: "bdef" },
        { name: "e", cellType: "expression", expression: "{rowIndex} + {m.length}" }] }] });
    const m = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    survey.data = { m: [{ a: "1" }, { a: "2" }] };
    m.visibleRows;
    m.addRow();
    m.addColumn("z");
    const rows = m.visibleRows;
    expect(rows.map(row => row.getQuestionByColumnName("b").value), "#1: only the added record keeps its default").toEqual([undefined, undefined, "bdef"]);
  });
  test("a matrixdropdown's own default value keeps the column defaults", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdropdown", name: "m", rows: ["r1", "r2"],
      columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "text", defaultValue: "def" }],
      defaultValue: { r1: { a: "x" } } }] });
    const m = <QuestionMatrixDropdownModel>survey.getQuestionByName("m");
    expect(m.visibleRows[0].getQuestionByColumnName("b").value, "#1").toBe("def");
    expect(survey.data.m, "#2").toEqual({ r1: { a: "x", b: "def" }, r2: { b: "def" } });
  });
  test("an added row keeps its detail default after a cell edit", () => {
    const json = { elements: [{ type: "matrixdynamic", name: "m", rowCount: 0, detailPanelMode: "underRow",
      columns: [{ name: "a", cellType: "text" }], detailElements: [{ type: "text", name: "d", defaultValue: "def" }] }] };
    const survey = new SurveyModel(json);
    const m = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    survey.data = { m: [{ a: "1" }] };
    m.visibleRows;
    m.addRow();
    m.visibleRows[1].getQuestionByColumnName("a").value = "typed";
    m.addColumn("z");
    const row = m.visibleRows[1];
    row.showDetailPanel();
    expect(row.detailPanel.getQuestionByName("d").value, "#1: after a cell edit").toBe("def");
    const row0 = m.visibleRows[0];
    row0.showDetailPanel();
    expect(row0.detailPanel.getQuestionByName("d").value, "#2: the stored record wins").toBeUndefined();
  });
  test("records user code assigns inside an add are not created by the question", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", rowCount: 0,
      columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "text", defaultValue: "bdef" }] }] });
    const m = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    m.visibleRows;
    survey.onMatrixRowAdded.add((_, options) => { options.question.value = [{ a: "p" }, { a: "q" }]; });
    m.addRow();
    m.addColumn("z");
    expect(m.visibleRows.map(row => row.getQuestionByColumnName("b").value), "#1").toEqual([undefined, undefined]);
  });
});

describe("nested data: a hidden answer goes with the comment the question takes (RD8)", () => {
  test("a record with a built question and one without clear the same keys, as the survey does", () => {
    const complete = (pageSize: number): any => {
      const survey = new SurveyModel({ elements: [{ type: "text", name: "hide" },
        { type: "paneldynamic", name: "pd", pageSize: pageSize, templateElements: [
          { type: "radiogroup", name: "r", choices: ["a", "b"], showCommentArea: true, visibleIf: "{hide} != 1" },
          { type: "text", name: "t", showCommentArea: true, visibleIf: "{hide} != 1" }] }] });
      survey.data = { pd: [{ r: "a", "r-Comment": "c", t: "x", "t-Comment": "tc" }, { r: "b", "r-Comment": "d", t: "y", "t-Comment": "td" }] };
      (<QuestionPanelDynamicModel>survey.getQuestionByName("pd")).panels;
      survey.setValue("hide", 1);
      survey.completeLastPage();
      return survey.data.pd;
    };
    const unpaged = complete(0);
    expect(unpaged, "#1: a text question takes no comment: its key stays").toEqual([{ "t-Comment": "tc" }, { "t-Comment": "td" }]);
    expect(complete(1), "#2: paged").toEqual(unpaged);
  });
});
