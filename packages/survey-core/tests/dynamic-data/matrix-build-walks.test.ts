import { describe, test, expect, beforeEach, afterEach } from "vitest";
import { SurveyModel } from "../../src/survey";
import { QuestionMatrixDynamicModel } from "../../src/question_matrixdynamic";
import { FunctionFactory } from "../../src/functionsfactory";

/* A count change of a dynamic matrix whose records are stored right after it - the rowCount setter, addRow -
   walks only the new rows before the store, as a dynamic panel build walks its new panels, and every row
   again when the totals change (a cell may read {totalRow}): the matrix below has a total. After the store
   the whole matrix runs its conditions again only when the store's pass did not walk the rows, or when an
   expression calls a function that may read element state: the keyed pass skips such a condition, and the
   run after the store keeps what it computes. The run after addRow follows the same rule. */

let runs: number;
function registerFunctions(readerDependsOn?: "parameters"): void {
  runs = 0;
  // Counts the runs of the condition that calls it: one per row and walk.
  FunctionFactory.Instance.register({
    name: "countRuns",
    func: (params: Array<any>): any => { runs++; return params[0]; },
    resultDependsOn: "parameters"
  });
  // Reads how many rows a matrix shows: the result depends on element state, not on its parameters.
  FunctionFactory.Instance.register({
    name: "shownRowCount",
    func: function (params: Array<any>): any {
      const question = this.survey.getQuestionByName(params[0]);
      return !!question ? question.visibleRows.length : -1;
    },
    resultDependsOn: readerDependsOn
  });
}
function unregisterFunctions(): void {
  ["countRuns", "shownRowCount"].forEach((name: string): void => { FunctionFactory.Instance.unregister(name); });
}

// b's condition counts the walks; the others compute and write what the store's pass and its echoes must keep.
const computingColumns = [
  { name: "a", cellType: "text", defaultValue: 1 },
  { name: "b", cellType: "text", visibleIf: "countRuns({row.a}) > 1" },
  { name: "e", cellType: "text", inputType: "number", defaultValueExpression: "{row.a} * 2 + {outer}" },
  { name: "x", cellType: "expression", expression: "{row.a} + {outer}", totalType: "sum" },
  { name: "d", cellType: "dropdown", choices: [{ value: 1, visibleIf: "{outer} > 0" }, { value: 2, visibleIf: "{row.a} > 1" }, 3] },
  { name: "ri", cellType: "text", visibleIf: "{rowIndex} > 1" }
];
const plainColumns = [
  { name: "a", cellType: "text" },
  { name: "b", cellType: "text", visibleIf: "countRuns({row.a}) > 1" }
];
// A kept row's g shows once the matrix has more than two rows: a function reads the row count.
const readerColumn = { name: "g", cellType: "text", visibleIf: "shownRowCount('m', {outer}) > 2" };
function createMatrix(question: any = {}, isRendered: boolean = true): { survey: SurveyModel, matrix: QuestionMatrixDynamicModel } {
  const survey = new SurveyModel({
    elements: [
      { type: "text", name: "outer", defaultValue: 1 },
      Object.assign({ type: "matrixdynamic", name: "m", rowCount: 2, columns: computingColumns }, question)
    ]
  });
  const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
  matrix.visibleRows;
  if (isRendered) {
    matrix.onFirstRendering();
  }
  runs = 0;
  return { survey, matrix };
}
// The cells of the rows shown: name=value, "!" when hidden, the visible choices of the dropdown.
function cells(matrix: QuestionMatrixDynamicModel): Array<string> {
  return matrix.visibleRows.map((row: any): string => row.cells.map((cell: any): string => {
    const q = cell.question;
    const choices = q.getType() === "dropdown" ? "[" + q.visibleChoices.map((ch: any) => ch.value).join(",") + "]" : "";
    return q.name + (q.isVisible ? "" : "!") + "=" + (q.value === undefined ? "" : q.value) + choices;
  }).join(" "));
}
const computedRow = "a=1 b!= e=3 x=2 d=[1,3] ri!=";
const computedRecord = { a: 1, e: 3, x: 2 };

describe("a dynamic matrix count change walks the rows once fewer", () => {
  beforeEach(() => { registerFunctions(); });
  afterEach(() => { unregisterFunctions(); });

  test("the rowCount setter: the new row is walked before the store, the store's pass walks the rest", () => {
    const { survey, matrix } = createMatrix();
    matrix.rowCount = 3;
    expect(runs, "#1 (master: 15)").toBe(13);
    expect(survey.data, "#2").toEqual({ outer: 1, "m-total": { x: 6 }, m: [computedRecord, computedRecord, computedRecord] });
    expect(cells(matrix), "#3").toEqual([computedRow, "a=1 b!= e=3 x=2 d=[1,3] ri=", "a=1 b!= e=3 x=2 d=[1,3] ri="]);
  });
  test("the rowCount setter before the first rendering", () => {
    const { survey, matrix } = createMatrix({}, false);
    matrix.rowCount = 3;
    expect(runs, "#1 (master: 15)").toBe(13);
    expect(survey.data, "#2").toEqual({ outer: 1, "m-total": { x: 6 }, m: [computedRecord, computedRecord, computedRecord] });
  });
  test("the rowCount setter, columns that compute nothing", () => {
    const { survey, matrix } = createMatrix({ columns: plainColumns });
    matrix.rowCount = 3;
    expect(runs, "#1 (master: 7)").toBe(5);
    expect(survey.data, "#2").toEqual({ outer: 1, m: [{}, {}, {}] });
  });
  test("addRow: the run after the add is skipped when the store's pass walked the rows", () => {
    const { survey, matrix } = createMatrix();
    matrix.addRow();
    expect(runs, "#1 (master: 22)").toBe(13);
    expect(survey.data, "#2").toEqual({ outer: 1, "m-total": { x: 6 }, m: [computedRecord, computedRecord, computedRecord] });
    expect(cells(matrix), "#3").toEqual([computedRow, "a=1 b!= e=3 x=2 d=[1,3] ri=", "a=1 b!= e=3 x=2 d=[1,3] ri="]);
  });
  test("addRow with defaultRowValue", () => {
    const { survey, matrix } = createMatrix({ defaultRowValue: { a: 5 } });
    matrix.addRow();
    expect(runs, "#1 (master: 22)").toBe(13);
    const record = { a: 5, e: 11, x: 6 };
    expect(survey.data, "#2").toEqual({ outer: 1, "m-total": { x: 18 }, m: [record, record, record] });
    expect(cells(matrix)[2], "#3").toBe("a=5 b= e=11 x=6 d=[1,2,3] ri=");
  });
  test("addRow, columns that compute nothing: the store's pass walks after the run, nothing is skipped after it", () => {
    const { survey, matrix } = createMatrix({ columns: plainColumns });
    matrix.addRow();
    expect(runs, "#1 (master: 10)").toBe(5);
    expect(survey.data, "#2").toEqual({ outer: 1, m: [{}, {}, {}] });
  });
  test("addRow under paging: the count change walks the page as before, the run after the add is skipped", () => {
    const { survey, matrix } = createMatrix({ pageSize: 2, rowCount: 3 }, false);
    matrix.pageIndex = 1;
    matrix.visibleRows;
    matrix.onFirstRendering();
    runs = 0;
    matrix.addRow();
    expect(runs, "#1 (master: 17)").toBe(12);
    expect(survey.data.m, "#2").toEqual([computedRecord, computedRecord, computedRecord, computedRecord]);
    expect(cells(matrix), "#3").toEqual(["a=1 b!= e=3 x=2 d=[1,3] ri=", "a=1 b!= e=3 x=2 d=[1,3] ri="]);
  });
});

describe("a dynamic matrix walks its rows as before where no store follows a count change", () => {
  beforeEach(() => { registerFunctions(); });
  afterEach(() => { unregisterFunctions(); });

  test("the first build", () => {
    const survey = new SurveyModel({ elements: [{ type: "text", name: "outer", defaultValue: 1 },
      { type: "matrixdynamic", name: "m", rowCount: 2, columns: computingColumns }] });
    runs = 0;
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    matrix.visibleRows;
    expect(runs, "#1").toBe(12);
    expect(survey.data, "#2").toEqual({ outer: 1, "m-total": { x: 4 }, m: [computedRecord, computedRecord] });
  });
  test("a value assigned, survey.data, addRowByIndex, a removal, a smaller rowCount, an outside change", () => {
    let res = createMatrix({}, false);
    res.matrix.value = [{ a: 2 }, { a: 3 }, { a: 4 }];
    expect(runs, "#1 value").toBe(14);
    expect(res.survey.data.m, "#2").toEqual([{ a: 2, e: 5, x: 3 }, { a: 3, e: 7, x: 4 }, { a: 4, e: 9, x: 5 }]);
    res = createMatrix({}, false);
    res.survey.data = { outer: 2, m: [{ a: 2 }, { a: 3 }, { a: 4 }] };
    expect(runs, "#3 survey.data").toBe(14);
    expect(res.survey.data.m, "#4").toEqual([{ a: 2, e: 6, x: 4 }, { a: 3, e: 8, x: 5 }, { a: 4, e: 10, x: 6 }]);
    res = createMatrix();
    res.matrix.addRowByIndex({ a: 7 }, 0);
    expect(runs, "#5 addRowByIndex").toBe(18);
    expect(res.survey.data.m, "#6").toEqual([{ a: 7, e: 15, x: 8 }, computedRecord, computedRecord]);
    expect(res.survey.data["m-total"], "#6a").toEqual({ x: 12 });
    res = createMatrix({ rowCount: 3 });
    res.matrix.removeRow(0);
    expect(runs, "#7 removeRow").toBe(8);
    expect(res.survey.data.m, "#8").toEqual([computedRecord, computedRecord]);
    expect(res.survey.data["m-total"], "#8a").toEqual({ x: 4 });
    res = createMatrix();
    res.matrix.rowCount = 1;
    expect(runs, "#9 rowCount down").toBe(10);
    expect(res.survey.data, "#10").toEqual({ outer: 1, "m-total": { x: 2 }, m: [computedRecord] });
    res = createMatrix({}, false);
    res.survey.setValue("outer", 5);
    expect(runs, "#11 outer").toBe(9);
    expect(res.survey.data.m, "#12").toEqual([{ a: 1, e: 7, x: 6 }, { a: 1, e: 7, x: 6 }]);
  });
});

describe("a dynamic matrix count change runs the whole matrix after the store when a function may read elements", () => {
  afterEach(() => { unregisterFunctions(); });

  test("addRow: a kept row's condition reads the row count through a function", () => {
    registerFunctions();
    const { matrix } = createMatrix({ columns: [].concat(computingColumns, [readerColumn]) });
    matrix.addRow();
    expect(runs, "#1 (master: 22)").toBe(18);
    expect(cells(matrix).map((row: string): string => row.split(" ").pop()), "#2 g shows in every row").toEqual(["g=", "g=", "g="]);
  });
  test("the rowCount setter: a kept row's condition reads the row count through a function", () => {
    registerFunctions();
    const { matrix } = createMatrix({ columns: [].concat(computingColumns, [readerColumn]) });
    matrix.rowCount = 3;
    expect(runs, "#1 as master").toBe(15);
    expect(cells(matrix).map((row: string): string => row.split(" ").pop()), "#2 g shows in every row").toEqual(["g=", "g=", "g="]);
  });
  test("the rowCount setter, columns that compute nothing", () => {
    registerFunctions();
    const { matrix } = createMatrix({ columns: [plainColumns[1], readerColumn] });
    matrix.rowCount = 3;
    expect(runs, "#1 as master").toBe(7);
    expect(cells(matrix), "#2 g shows in every row").toEqual(["b!= g=", "b!= g=", "b!= g="]);
  });
  test("control: the same function registered as reading its parameters only skips", () => {
    registerFunctions("parameters");
    const { matrix } = createMatrix({ columns: [].concat(computingColumns, [readerColumn]) });
    matrix.addRow();
    expect(runs, "#1").toBe(13);
  });
});

describe("a dynamic matrix count change: the store's handlers read the matrix up to date", () => {
  const json = {
    elements: [
      { type: "matrixdynamic", name: "m", rowCount: 1, defaultRowValue: { a: 2 }, columns: [
        { name: "a", cellType: "text", totalType: "sum" },
        { name: "b", cellType: "text", visibleIf: "{row.a} = 2" },
        { name: "c", cellType: "expression", expression: "{rowIndex}" }
      ] },
      { type: "expression", name: "e", expression: "{m-total.a}" },
      { type: "text", name: "t", visibleIf: "{m-total.a} >= 2" }
    ]
  };
  function readInHandler(change: (matrix: QuestionMatrixDynamicModel) => void): Array<string> {
    const survey = new SurveyModel(json);
    survey.setValue("m", [{ a: 1 }]);
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    matrix.visibleRows;
    const read: Array<string> = [];
    survey.onValueChanged.add((_, options) => {
      if (options.name !== "m") return;
      read.push("columns=" + matrix.visibleColumns.map((column) => column.name).join(","));
      read.push("total=" + JSON.stringify(survey.getValue("m-total")));
      read.push("e=" + survey.getValue("e"));
      read.push("t=" + survey.getQuestionByName("t").isVisible);
    });
    change(matrix);
    return read;
  }
  test("addRow: the totals, the column a new row shows and the questions that read the totals", () => {
    expect(readInHandler((matrix) => matrix.addRow())).toEqual(["columns=a,b,c", "total={\"a\":3}", "e=3", "t=true"]);
  });
  test("the rowCount setter: the totals and the questions that read them", () => {
    const read = readInHandler((matrix) => { matrix.rowCount = 2; });
    expect(read.slice(1), "#1").toEqual(["total={\"a\":3}", "e=3", "t=true"]);
  });
  test("a cell that reads a total shows the new total in the kept rows", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", rowCount: 2, columns: [
      { name: "a", cellType: "text", defaultValue: 2, totalType: "sum" },
      { name: "b", cellType: "expression", expression: "{row.a} / {totalRow.a}" }] }] });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    matrix.visibleRows;
    const read: Array<any> = [];
    survey.onValueChanged.add((_, options) => {
      if (options.name === "m") read.push(matrix.visibleRows.map((row) => row.getQuestionByColumnName("b").value));
    });
    matrix.addRow();
    expect(read[0].slice(0, 2), "#1 the kept rows").toEqual([1 / 3, 1 / 3]);
    expect(survey.data.m.map((record: any) => record.b), "#2").toEqual([1 / 3, 1 / 3, 1 / 3]);
  });
  test("a handler that assigns more records: the row built for the added record stores what it computes", () => {
    const columns = [
      { name: "a", cellType: "expression", expression: "{rowIndex} + {x}" },
      { name: "d", cellType: "text", defaultValueExpression: "{rowIndex} * 10" }
    ];
    ["addRow", "rowCount"].forEach((change: string): void => {
      const survey = new SurveyModel({ elements: [{ type: "text", name: "x", defaultValue: 1 }, { type: "matrixdynamic", name: "m", rowCount: 1, columns }] });
      const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
      matrix.visibleRows;
      survey.onValueChanged.add((_, options) => {
        if (options.name === "m" && options.value.length === 2) survey.setValue("m", options.value.concat([{ c: 3 }]));
      });
      if (change === "addRow") matrix.addRow(); else matrix.rowCount = 2;
      expect(survey.data.m[2], change).toEqual({ c: 3, a: 4, d: 30 });
    });
  });
});
