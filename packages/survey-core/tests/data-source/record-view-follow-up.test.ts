import { describe, test, expect } from "vitest";
import { SurveyModel } from "../../src/survey";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { QuestionMatrixDynamicModel } from "../../src/question_matrixdynamic";
import { QuestionMatrixDropdownModel } from "../../src/question_matrixdropdown";
import { ItemValue } from "../../src/itemvalue";
import {
  IDataSourceReadRequest, IDataSourceReadResult, IDataSource, IDataSourceCapabilities
} from "../../src/data-source/data-source-interfaces";

/* What follows a change of the view or of the records: a stale page is rebuilt, a record flag reaches
   the pager, the counts that navigation, progress and the filtered data use come from one place. */

function createMatrix(json: any, data?: Array<any>): QuestionMatrixDynamicModel {
  const survey = new SurveyModel({ elements: [Object.assign({ type: "matrixdynamic", name: "m", rowCount: 0,
    columns: [{ name: "a", cellType: "text" }] }, json)] });
  if (!!data) survey.data = { m: data };
  return <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
}
function records(count: number): Array<any> {
  const res = [];
  for (let i = 0; i < count; i++) res.push({ a: i });
  return res;
}
const rowValues = (matrix: QuestionMatrixDynamicModel): Array<any> => matrix.visibleRows.map(row => row.value.a);

// A keyed source that pages and answers at once, with or without a total.
class Source implements IDataSource {
  public keyField = "id";
  public capabilities: IDataSourceCapabilities = { paging: true, filtering: false, sorting: false };
  constructor(public records: Array<any>, public hasTotal: boolean = true) { }
  public read(request: IDataSourceReadRequest): IDataSourceReadResult {
    const take = request.take > 0 ? request.take : this.records.length;
    const page = this.records.slice(request.skip, request.skip + take).map(r => Object.assign({}, r));
    if (this.hasTotal) return { records: page, total: this.records.length };
    return { records: page, hasMore: request.skip + page.length < this.records.length };
  }
}

describe("a stale page is rebuilt once", () => {
  test("matrix: a record a condition hides leaves the page and the next one takes its slot", () => {
    const survey = new SurveyModel({ elements: [
      { type: "text", name: "hide" },
      { type: "matrixdynamic", name: "m", rowCount: 0, pageSize: 2, rowsVisibleIf: "{row.a} != {hide}", columns: [{ name: "a", cellType: "text" }] }
    ] });
    survey.data = { m: records(4) };
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    expect(rowValues(matrix), "#1").toEqual([0, 1]);
    survey.setValue("hide", 0);
    expect(rowValues(matrix), "#2").toEqual([1, 2]);
    expect(matrix.pageCount, "#4").toBe(2);
  });
  test("matrix: a grown rowCount appends rows to the page while the page has room", () => {
    const matrix = createMatrix({ pageSize: 3 }, records(1));
    const rows = matrix.visibleRows;
    matrix.rowCount = 3;
    expect(matrix.visibleRows[0], "#1: the row that was there stays").toBe(rows[0]);
    expect(matrix.visibleRows.length, "#2").toBe(3);
  });
});

describe("a row's visibility reaches its record and syncs the pager only on a change", () => {
  test("a hidden row leaves the page count", () => {
    const survey = new SurveyModel({ elements: [
      { type: "text", name: "hide" },
      { type: "matrixdynamic", name: "m", rowCount: 0, rowsVisibleIf: "{row.a} != {hide}", columns: [{ name: "a", cellType: "text" }] }
    ] });
    survey.data = { m: records(3) };
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    matrix.visibleRows;
    const list = matrix["dataList"];
    survey.setValue("hide", 1);
    expect(matrix.visibleRows.length, "#1").toBe(2);
    expect(list.visibleCount, "#2: the record follows its row").toBe(2);
  });
  test("panel: a hidden panel leaves the record count", () => {
    const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "p", displayMode: "tab",
      templateVisibleIf: "{panel.a} != 9", templateElements: [{ type: "text", name: "a" }] }] });
    survey.data = { p: records(3) };
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("p");
    expect(panel.visiblePanelCount, "#1").toBe(3);
    panel.panels[1].getQuestionByName("a").value = 9;
    expect(panel.visiblePanelCount, "#2").toBe(2);
    expect(panel["dataList"].visibleCount, "#3").toBe(2);
  });
});

describe("a fixed matrix re-decides its view when the row titles change", () => {
  test("a sort by the row title follows a title edit", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdropdown", name: "m", rows: [{ value: "r1", text: "b" }, { value: "r2", text: "a" }],
      columns: [{ name: "c1", cellType: "text" }] }] });
    const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("m");
    matrix.sort([{ field: "rowTitle", direction: "asc" }]);
    expect(matrix.visibleRows.map(r => r.rowName), "#1").toEqual(["r2", "r1"]);
    matrix.rows[1].text = "c";
    matrix.localeChanged();
    expect(matrix.visibleRows.map(r => r.rowName), "#2").toEqual(["r1", "r2"]);
  });
  test("a rows change keeps the view and the pager in step", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdropdown", name: "m", rows: ["r1", "r2", "r3"], pageSize: 2,
      columns: [{ name: "c1", cellType: "text" }] }] });
    const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("m");
    matrix.visibleRows;
    expect(matrix.pageCount, "#1").toBe(2);
    matrix.rows = ["r1"];
    expect(matrix.pageCount, "#2").toBe(1);
    expect(matrix.visibleRows.map(r => r.rowName), "#3").toEqual(["r1"]);
  });
});

describe("filtered data and progress of a matrix with a filter, before and after its rows are built", () => {
  const json = { filterExpression: "{a} != 2", columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "text", isRequired: true }] };
  const data = [{ a: 1, b: "x" }, { a: 2, b: "y" }, { a: 3 }];
  test("getFilteredData", () => {
    const matrix = createMatrix(json, data);
    expect(matrix.getFilteredData(), "#1: rows not built").toEqual([{ a: 1, b: "x" }, { a: 3 }]);
    matrix.visibleRows;
    expect(matrix.getFilteredData(), "#2: rows built").toEqual([{ a: 1, b: "x" }, { a: 3 }]);
  });
  test("survey.getProgressInfo", () => {
    const matrix = createMatrix(json, data);
    const survey = <SurveyModel>matrix.survey;
    const before = survey.getProgressInfo();
    matrix.visibleRows;
    const after = survey.getProgressInfo();
    expect(before, "#1: rows not built, the records of the view").toEqual(after);
    expect([after.questionCount, after.answeredQuestionCount, after.requiredQuestionCount], "#2").toEqual([4, 3, 2]);
  });
  test("rows built under a sort: an answered hidden cell is not counted", () => {
    const matrix = createMatrix({ sortCriteria: [{ field: "a", direction: "desc" }], columns: [{ name: "a", cellType: "text" },
      { name: "b", cellType: "text", visibleIf: "{row.a} != 1" }] }, [{ a: 1, b: "x" }, { a: 2 }]);
    matrix.visibleRows;
    const res = (<SurveyModel>matrix.survey).getProgressInfo();
    expect([res.questionCount, res.answeredQuestionCount], "#1: the hidden cell b of record 0 does not count").toEqual([3, 2]);
  });
  test("without a filter or a sort: the non-empty records, as once the rows are built", () => {
    const matrix = createMatrix({ columns: [{ name: "a", cellType: "text" }] }, [{ a: 1 }, {}]);
    expect(matrix.getFilteredData(), "#1").toEqual([{ a: 1 }]);
    matrix.visibleRows;
    expect(matrix.getFilteredData(), "#2").toEqual([{ a: 1 }]);
  });
  test("a row reads {matrix} from the rows at completion, when the record of a hidden row is removed", () => {
    const columns = [{ name: "a", cellType: "text" }, { name: "t", cellType: "expression", expression: "sumInArray({matrix}, 'a')" }];
    const complete = (view: any): Array<any> => {
      const matrix = createMatrix(Object.assign({ rowsVisibleIf: "{row.a} != 7", columns: columns }, view), [{ a: 4 }, { a: 7 }, { a: 3 }, { a: 2 }]);
      const survey = <SurveyModel>matrix.survey;
      matrix.visibleRows;
      survey.tryComplete();
      return survey.data.m;
    };
    expect(complete({}), "#1: no view").toEqual([{ a: 4, t: 9 }, { a: 3, t: 9 }, { a: 2, t: 9 }]);
    expect(complete({ sortCriteria: [{ field: "a", direction: "asc" }] }), "#2: a sort").toEqual([{ a: 4, t: 9 }, { a: 3, t: 9 }, { a: 2, t: 9 }]);
    expect(complete({ filterExpression: "{a} != 2" }), "#3: a filter").toEqual([{ a: 4, t: 7 }, { a: 3, t: 7 }, { a: 2, t: 7 }]);
  });
  test("the answer of an invisible cell stays, whether or not its record has a row", () => {
    const columns = [{ name: "a", cellType: "text" }, { name: "b", cellType: "text", visibleIf: "{row.a} != 1" }];
    const records = [{ a: 2, b: "y" }, { a: 1, b: "x" }, { a: 3, b: "z" }];
    const unpaged = createMatrix({ columns: columns }, records);
    expect(unpaged.visibleRows[1].cells[1].question.isVisible, "#1: the cell is invisible").toBe(false);
    expect(unpaged.getFilteredData(), "#2: without paging").toEqual(records);
    const paged = createMatrix({ columns: columns, pageSize: 2 }, records);
    paged.visibleRows;
    expect(paged.getFilteredData(), "#3: the row is on the page").toEqual(records);
    paged.pageIndex = 1;
    expect(paged.getFilteredData(), "#4: the record has no row on the other page").toEqual(records);
  });
});

describe("the Next button on the last known record of a source without a total", () => {
  test("the footer shows Next where goToNextPanel goes on", () => {
    const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "p", displayMode: "carousel", pageSize: 2,
      templateElements: [{ type: "text", name: "a" }] }] });
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("p");
    panel.dataSource = new Source(records(4).map((r, i) => Object.assign({ id: i + 1 }, r)), false);
    panel.panels;
    panel.currentIndex = 1;
    expect(panel.isNextButtonVisible, "#1").toBe(true);
    const next = panel.footerToolbar.getActionById("sv-pd-next-btn");
    panel["updateFooterActions"]();
    expect(next.visible, "#2: the footer agrees").toBe(true);
  });
});

describe("a dynamic panel with an authored filter and a value builds its panels", () => {
  test("filterExpression, no paging, the value set before the first render", () => {
    const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "p", filterExpression: "{a} != 2",
      templateElements: [{ type: "text", name: "a" }] }] });
    survey.data = { p: [{ a: 1 }, { a: 2 }, { a: 3 }] };
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("p");
    expect(panel.panels.map(p => p.getQuestionByName("a").value), "#1").toEqual([1, 3]);
  });
  test("sortCriteria, no paging, the value set before the first render", () => {
    const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "p", sortCriteria: [{ field: "a", direction: "desc" }],
      templateElements: [{ type: "text", name: "a" }] }] });
    survey.data = { p: [{ a: 1 }, { a: 2 }] };
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("p");
    expect(panel.panels.map(p => p.getQuestionByName("a").value), "#1").toEqual([2, 1]);
  });
});

describe("a template element added at runtime rebuilds the panels of the view", () => {
  test("panel with a local filter: the panels are the records the filter shows", () => {
    const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "p", filterExpression: "{a} != 2",
      templateElements: [{ type: "text", name: "a" }] }] });
    survey.data = { p: [{ a: 1 }, { a: 2 }, { a: 3 }] };
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("p");
    expect(panel.panels.map(p => p.getQuestionByName("a").value), "#1").toEqual([1, 3]);
    panel.template.addNewQuestion("text", "b");
    expect(panel.panels.map(p => p.getQuestionByName("a").value), "#2").toEqual([1, 3]);
    expect(panel.panels.every(p => !!p.getQuestionByName("b")), "#3: with the new element").toBe(true);
  });
});

describe("an emptying assignment to a Dynamic Panel with a view", () => {
  test("under a filter without a data source, an emptying assignment keeps minPanelCount panels", () => {
    const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "p", panelCount: 4, minPanelCount: 2,
      filterExpression: "{a} != 5", templateElements: [{ type: "text", name: "a" }] }] });
    survey.data = { p: [{ a: 1 }, { a: 2 }, { a: 3 }] };
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("p");
    expect(panel.panels.length, "#1").toBe(3);
    panel.value = [];
    // The view builds its panels for its records: the stored panelCount is not padded, minPanelCount is.
    expect(panel.panelCount, "#2").toBe(2);
    expect(panel.panels.length, "#3").toBe(2);
  });
});

describe("the progress of a records question under a view", () => {
  test("progress of a dynamic panel under a filter counts the records before the panels are built", () => {
    const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "p", filterExpression: "{a} != 5",
      templateElements: [{ type: "text", name: "a" }, { type: "text", name: "b" }] }] });
    survey.data = { p: [{ a: 1, b: "x" }, { a: 5 }, { a: 2 }] };
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("p");
    const before = panel.getProgressInfo();
    expect(before.questionCount, "#1: two records shown, two inputs each").toBe(4);
    expect(before.answeredQuestionCount, "#2").toBe(3);
    panel.panels;
    const after = panel.getProgressInfo();
    expect(after.questionCount, "#3: the panels count the same").toBe(before.questionCount);
    expect(after.answeredQuestionCount, "#4").toBe(before.answeredQuestionCount);
  });
});

describe("the objects follow a record count change under a view", () => {
  test("under a filter, a record appended by a value assignment keeps the other panels' state", () => {
    const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "p", filterExpression: "{a} != 5", panelsState: "collapsed",
      templateElements: [{ type: "text", name: "a" }] }] });
    survey.data = { p: [{ a: 1 }, { a: 5 }, { a: 2 }] };
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("p");
    const first = panel.panels[0];
    first.expand();
    expect(first.isExpanded, "#1: the respondent expanded it").toBe(true);
    survey.setValue("p", [{ a: 1 }, { a: 5 }, { a: 2 }, { a: 3 }]);
    expect(panel.panels.length, "#2: the appended record has a panel").toBe(3);
    expect(panel.panels[0], "#3: the first panel stays").toBe(first);
    expect(first.isExpanded, "#4: expanded").toBe(true);
  });
});

/* A rows change of a Multi-Select Matrix under a view rebuilds the rows and the totals; without a view the
   new row is added on its own, as released. The value holds r3's answer before r3 is a row. */
describe("the totals of a fixed matrix follow a rows change under a view", () => {
  const createFixed = (json: any, rows: Array<string>): { matrix: QuestionMatrixDropdownModel, cells: () => number } => {
    const survey = new SurveyModel({ elements: [Object.assign({ type: "matrixdropdown", name: "m", rows: rows,
      columns: [{ name: "a", cellType: "text", inputType: "number", totalType: "sum" }] }, json)] });
    survey.data = { m: { r1: { a: 2 }, r2: { a: 1 }, r3: { a: 5 } } };
    let cells = 0;
    survey.onMatrixCellCreated.add((): void => { cells++; });
    const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("m");
    matrix.visibleRows;
    return { matrix: matrix, cells: (): number => cells };
  };
  const rowNames = (matrix: QuestionMatrixDropdownModel): Array<string> => matrix.visibleRows.map((row: any): string => row.rowName);
  const pushR3 = (json: any): QuestionMatrixDropdownModel => {
    const { matrix } = createFixed(json, ["r1", "r2"]);
    matrix.rows.push(new ItemValue("r3"));
    return matrix;
  };
  test("a sort: the total equals the unsorted matrix's, and the view keeps its order", () => {
    const { matrix, cells } = createFixed({ sortCriteria: [{ field: "a" }] }, ["r1", "r2"]);
    const before = cells();
    matrix.rows.push(new ItemValue("r3"));
    expect(rowNames(matrix), "#1: sorted by a: 1, 2, 5").toEqual(["r2", "r1", "r3"]);
    expect(matrix.totalValue, "#2").toEqual(pushR3({}).totalValue);
    expect(matrix.totalValue, "#3").toEqual({ a: 8 });
    expect(cells() - before, "#4: the rows are built once").toBe(3);
  });
  test("a filter: the total is the total of the records it selects, as for a matrix that had the rows from the start", () => {
    const matrix = pushR3({ filterExpression: "{a} > 1" });
    expect(rowNames(matrix), "#1").toEqual(["r1", "r3"]);
    expect(matrix.totalValue, "#2: r1 + r3").toEqual({ a: 7 });
    expect(createFixed({ filterExpression: "{a} > 1" }, ["r1", "r2", "r3"]).matrix.totalValue, "#3: the same rows from the start").toEqual({ a: 7 });
  });
  test("paging: the total equals the same sorted matrix without paging, and page 1 shows its first row", () => {
    const matrix = pushR3({ sortCriteria: [{ field: "a" }], pageSize: 1 });
    expect(matrix.totalValue, "#1").toEqual(pushR3({ sortCriteria: [{ field: "a" }] }).totalValue);
    expect(matrix.totalValue, "#2").toEqual({ a: 8 });
    expect(rowNames(matrix), "#3").toEqual(["r2"]);
  });
  test("without a view the new row is added on its own and the total is 8", () => {
    const { matrix, cells } = createFixed({}, ["r1", "r2"]);
    const before = cells();
    matrix.rows.push(new ItemValue("r3"));
    expect(cells() - before, "#1: one new cell").toBe(1);
    expect(matrix.totalValue, "#2").toEqual({ a: 8 });
  });
});

describe("a nested paged matrix follows its row when the rows of a fixed matrix are reordered", () => {
  // The first show of a detail panel stores the nested matrix's padded records, so the fixed matrix has an answer and a list.
  test("the padded records stored at the first show: the page states move with the rows", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdropdown", name: "m", rows: ["a", "b"], columns: [{ name: "x" }],
      detailPanelMode: "underRow", detailElements: [{ type: "matrixdynamic", name: "inner", rowCount: 3, pageSize: 1, columns: [{ name: "c" }] }] }] });
    const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("m");
    const nested = (rowName: string): QuestionMatrixDynamicModel => {
      const row = matrix.visibleRows.filter((r: any): boolean => r.rowName === rowName)[0];
      row.showDetailPanel();
      const question = <QuestionMatrixDynamicModel>row.detailPanel.getQuestionByName("inner");
      question.visibleRows;
      return question;
    };
    nested("a").pageIndex = 1;
    expect(matrix.value, "#1: row a's padded records").toEqual({ a: { inner: [{}, {}, {}] } });
    matrix.rows = <any>["b", "a"];
    expect(nested("a").pageIndex, "#2: row a keeps page 2").toBe(1);
    expect(nested("b").pageIndex, "#3: row b is on page 1").toBe(0);
    expect(matrix.value, "#4: both rows' padded records").toEqual({ a: { inner: [{}, {}, {}] }, b: { inner: [{}, {}, {}] } });
  });
});

/* An outside assignment replaces the records of a Dynamic Matrix with a view: a row the matrix added
   before it is a record of the old value only. Each scenario runs with the view and without it; the
   view shows the rows of the plain matrix, in its own order, and stores what is typed into any of them. */
describe("an outside assignment to a matrix with a view shows the records of the new value", () => {
  interface IViewCase { name: string, view: any, select: (keys: Array<any>) => Array<any> }
  const byKey = (keys: Array<any>): Array<any> => keys.slice().sort((a: any, b: any): number => a - b);
  const cases: Array<IViewCase> = [
    { name: "a sort", view: { sortCriteria: [{ field: "k" }] }, select: byKey },
    { name: "a filter", view: { filterExpression: "{k} != 9" }, select: (keys: Array<any>): Array<any> => keys.filter((k: any): boolean => k !== 9) }
  ];
  const columns = [{ name: "k", cellType: "text", inputType: "number" }, { name: "t", cellType: "text" }];
  const keysOf = (matrix: QuestionMatrixDynamicModel): Array<any> => matrix.visibleRows.map(row => row.getQuestionByName("k").value);
  interface IRunResult { keys: Array<any>, value: any, rowsAfterClear: number, rowCountAfterClear: number }
  // Shows the rows, runs the change, types into every row it shows and then clears the value.
  const run = (view: any, change: (survey: SurveyModel, matrix: QuestionMatrixDynamicModel) => void, withSibling: boolean = false): IRunResult => {
    const elements: Array<any> = [Object.assign({ type: "matrixdynamic", name: "q1", columns: columns }, view)];
    if (withSibling) elements.push({ type: "matrixdynamic", name: "q2", valueName: "q1", columns: columns });
    const survey = new SurveyModel({ elements: elements });
    survey.data = { q1: [{ k: 1 }, { k: 2 }] };
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("q1");
    matrix.visibleRows;
    change(survey, matrix);
    const keys = keysOf(matrix);
    matrix.visibleRows.forEach((row, index) => { row.getQuestionByName("t").value = "typed" + index; });
    const value = survey.getValue("q1");
    matrix.clearValue();
    return { keys: keys, value: value, rowsAfterClear: matrix.visibleRows.length, rowCountAfterClear: matrix.rowCount };
  };
  const typedValues = (value: Array<any>): Array<any> => (value || []).map((record: any): any => !!record ? record.t : undefined).filter((t: any): boolean => !!t);
  const checkCase = (viewCase: IViewCase, change: (survey: SurveyModel, matrix: QuestionMatrixDynamicModel) => void, withSibling: boolean = false): void => {
    const plain = run({}, change, withSibling);
    const viewed = run(viewCase.view, change, withSibling);
    expect(viewed.keys, "#1: the rows of the plain matrix, in the view's order").toEqual(viewCase.select(plain.keys));
    expect(typedValues(viewed.value).length, "#2: every value typed into a shown row is stored").toBe(viewed.keys.length);
    expect(viewed.rowsAfterClear, "#3: clearValue leaves the rows of the plain matrix").toBe(plain.rowsAfterClear);
    expect(viewed.rowCountAfterClear, "#4").toBe(plain.rowCountAfterClear);
  };
  const addThenAssign = (assign: (survey: SurveyModel) => void) => (survey: SurveyModel, matrix: QuestionMatrixDynamicModel): void => {
    matrix.addRow();
    assign(survey);
  };
  const newValue = (): Array<any> => [{ k: 5 }, { k: 9 }, { k: 0 }];
  cases.forEach(viewCase => {
    test(viewCase.name + ": an added row does not stay after survey.setValue", () => {
      checkCase(viewCase, addThenAssign((survey: SurveyModel): void => { survey.setValue("q1", newValue()); }));
    });
    test(viewCase.name + ": an added row does not stay after survey.data", () => {
      checkCase(viewCase, addThenAssign((survey: SurveyModel): void => { survey.data = { q1: newValue() }; }));
    });
    test(viewCase.name + ": an added row does not stay after mergeData", () => {
      checkCase(viewCase, addThenAssign((survey: SurveyModel): void => { survey.mergeData({ q1: newValue() }); }));
    });
    test(viewCase.name + ": an added and edited row does not stay after survey.setValue", () => {
      checkCase(viewCase, (survey: SurveyModel, matrix: QuestionMatrixDynamicModel): void => {
        matrix.addRow();
        matrix.visibleRows.filter(row => row.getQuestionByName("k").isEmpty())[0].getQuestionByName("t").value = "added";
        survey.setValue("q1", newValue());
      });
    });
    test(viewCase.name + ": an added row does not stay after clearValue", () => {
      checkCase(viewCase, (survey: SurveyModel, matrix: QuestionMatrixDynamicModel): void => {
        matrix.addRow();
        matrix.clearValue();
      });
    });
    test(viewCase.name + ": an added row does not stay after a sibling on the same value name removes records", () => {
      checkCase(viewCase, (survey: SurveyModel, matrix: QuestionMatrixDynamicModel): void => {
        matrix.addRow();
        const sibling = <QuestionMatrixDynamicModel>survey.getQuestionByName("q2");
        sibling.removeRow(0);
        sibling.removeRow(0);
      }, true);
    });
  });
  test("a sort: the new value is shown in key order", () => {
    const result = run({ sortCriteria: [{ field: "k" }] }, addThenAssign((survey: SurveyModel): void => { survey.setValue("q1", newValue()); }));
    expect(result.keys).toEqual([0, 5, 9]);
  });
});
