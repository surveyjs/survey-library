import { QuestionMatrixDropdownModel } from "../src/question_matrixdropdown";
import { QuestionMatrixDropdownModelBase } from "../src/question_matrixdropdownbase";
import { QuestionMatrixModel } from "../src/question_matrix";
import { QuestionMatrixDynamicModel } from "../src/question_matrixdynamic";
import { describe, test, expect } from "vitest";
export * from "../src/localization/german";
import { SurveyModel } from "../src/survey";

function setTableCssClasses(matrix: any): void {
  matrix.cssClasses.root = "rootClass";
  matrix.cssClasses.noHeader = "noHeaderClass";
  matrix.cssClasses.columnsAutoWidth = "";
  matrix.cssClasses.rootVerticalAlignTop = "rootVerticalAlignTopClass";
  matrix.cssClasses.rootVerticalAlignMiddle = "rootVerticalAlignMiddleClass";
  matrix.cssClasses.hasFooter = "hasFooterClass";
  matrix.cssClasses.body = "bodyClass";
  matrix.cssClasses.bodyAlternativeRows = "bodyAlternativeRowsClass";
}

describe("Matrix table CSS and cell aria labels", () => {
  test("check getCellAriaLabel method", () => {
    const rowTitle = "RowTitle";
    const columnTitle = "ColumnTitle";
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdropdown",
          name: "q1",
          columns: [{ name: columnTitle }],
          rows: [rowTitle]
        },
      ],
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("q1");

    let row = matrix.visibleRows[0];
    let column = matrix.visibleColumns[0];
    expect(matrix.getCellAriaLabel(row, column), "en").toBe("row RowTitle, column ColumnTitle");
    survey.locale = "de";
    expect(matrix.getCellAriaLabel(row, column), "de").toBe("zeile RowTitle, spalte ColumnTitle");
    expect(matrix.getCellAriaLabel({ locText: null }, {}), "check if locText is null").toBe("zeile , spalte ");
  });

  test("check getTableWrapper css for different title locations", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "matrixdropdown", name: "q1", titleLocation: "top" },
        { type: "matrixdropdown", name: "q2", titleLocation: "bottom" },
        { type: "matrixdropdown", name: "q3", titleLocation: "left" },
      ],
    });
    const matrix1 = <QuestionMatrixDropdownModel>survey.getQuestionByName("q1");
    const matrix2 = <QuestionMatrixDropdownModel>survey.getQuestionByName("q2");
    const matrix3 = <QuestionMatrixDropdownModel>survey.getQuestionByName("q3");
    expect(matrix1.getTableWrapperCss(), "titleLocation top").toBe("sd-table-wrapper");
    expect(matrix2.getTableWrapperCss(), "titleLocation bottom").toBe("sd-table-wrapper");
    expect(matrix3.getTableWrapperCss(), "titleLocation left").toBe("sd-table-wrapper sd-table-wrapper--left");
  });
  test("check getCellAriaLabel method for a single-select matrix", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "matrix", name: "q1", columns: ["ColumnTitle"], rows: ["RowTitle"] },
      ],
    });
    const matrix = <QuestionMatrixModel>survey.getQuestionByName("q1");
    const row = matrix.visibleRows[0];
    const column = matrix.visibleColumns[0];
    expect(matrix.getCellAriaLabel(row, column), "en").toBe("row RowTitle, column ColumnTitle");
    expect(matrix.getCellAriaLabel(row, column, "Direct"), "en, direct row title").toBe("row Direct, column ColumnTitle");
    survey.locale = "de";
    expect(matrix.getCellAriaLabel(row, column), "de").toBe("zeile RowTitle, spalte ColumnTitle");
    expect(matrix.getCellAriaLabel({ locText: null }, {}), "check if locText is null").toBe("zeile , spalte ");
  });
  test("check getTableWrapper css for different title locations in a single-select matrix", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "matrix", name: "q1", titleLocation: "top" },
        { type: "matrix", name: "q2", titleLocation: "bottom" },
        { type: "matrix", name: "q3", titleLocation: "left" },
      ],
    });
    const matrix1 = <QuestionMatrixModel>survey.getQuestionByName("q1");
    const matrix2 = <QuestionMatrixModel>survey.getQuestionByName("q2");
    const matrix3 = <QuestionMatrixModel>survey.getQuestionByName("q3");
    expect(matrix1.getTableWrapperCss(), "titleLocation top").toBe("sd-matrix sd-table-wrapper");
    expect(matrix2.getTableWrapperCss(), "titleLocation bottom").toBe("sd-matrix sd-table-wrapper");
    expect(matrix3.getTableWrapperCss(), "titleLocation left").toBe("sd-matrix sd-table-wrapper sd-table-wrapper--left");
  });
  test("table css reflects showHeader, verticalAlign and alternateRows in a single-select matrix", () => {
    const survey = new SurveyModel({
      elements: [{ type: "matrix", name: "q1", columns: ["col1"], rows: ["row1"] }],
    });
    const matrix = <QuestionMatrixModel>survey.getQuestionByName("q1");
    setTableCssClasses(matrix);
    expect(matrix.getTableCss(), "default").toBe("rootClass rootVerticalAlignMiddleClass");
    expect(matrix.getTableBodyCss(), "default body").toBe("bodyClass");
    matrix.showHeader = false;
    expect(matrix.getTableCss(), "no header").toBe("rootClass noHeaderClass rootVerticalAlignMiddleClass");
    matrix.verticalAlign = "top";
    expect(matrix.getTableCss(), "no header, align top").toBe("rootClass noHeaderClass rootVerticalAlignTopClass");
    matrix.alternateRows = true;
    expect(matrix.getTableBodyCss(), "alternate rows").toBe("bodyClass bodyAlternativeRowsClass");
    survey.setIsMobile(true);
    expect(matrix.getTableBodyCss(), "alternate rows are not applied on mobile").toBe("bodyClass");
  });
  test("renderTableColCount is off by default", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "matrixdropdown", name: "q1", columns: ["col1", "col2"], rows: ["row1"] },
        { type: "matrixdynamic", name: "q2", columns: [{ name: "col1" }], rowCount: 1 },
      ],
    });
    const matrixdropdown = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("q1");
    const matrixdynamic = <QuestionMatrixDynamicModel>survey.getQuestionByName("q2");
    expect(matrixdropdown.renderTableColCount, "dropdown default").toBe(false);
    expect(matrixdynamic.renderTableColCount, "dynamic default").toBe(false);
    expect(matrixdropdown.getRootStyle(), "dropdown root style is unchanged").toEqual({});
    expect(matrixdynamic.getRootStyle(), "dynamic root style is unchanged").toEqual({});
    matrixdropdown.renderTableColCount = true;
    expect(matrixdropdown.getRootStyle(), "dropdown writes the column count").toEqual({ "--sd-table-col-count": 2 });
  });
  test("root style sets --sd-table-col-count from the data columns", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "matrixdropdown", name: "q3", columns: ["col1", "col2"], rows: ["row1"] },
        { type: "matrixdynamic", name: "q4", columns: [{ name: "col1" }, { name: "col2" }], rowCount: 1 },
        { type: "matrixdynamic", name: "q5", columns: [{ name: "col1" }, { name: "col2" }], rowCount: 1, allowRowReorder: true },
        {
          type: "matrixdropdown",
          name: "q6",
          columns: ["col1", "col2"],
          rows: ["row1"],
          detailPanelMode: "underRow"
        },
        {
          type: "matrixdropdown",
          name: "q7",
          rows: ["row1"],
          columns: [{ name: "col1", cellType: "checkbox", showInMultipleColumns: true, choices: ["a", "b", "c"] }]
        },
      ],
    });
    const matrixdropdown = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("q3");
    const matrixdynamic = <QuestionMatrixDynamicModel>survey.getQuestionByName("q4");
    const matrixdynamicReorder = <QuestionMatrixDynamicModel>survey.getQuestionByName("q5");
    const matrixdropdownDetail = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("q6");
    const matrixdropdownChoices = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("q7");
    matrixdropdown.renderTableColCount = true;
    matrixdynamic.renderTableColCount = true;
    matrixdynamicReorder.renderTableColCount = true;
    matrixdropdownDetail.renderTableColCount = true;
    matrixdropdownChoices.renderTableColCount = true;
    expect(matrixdropdown.getRootStyle(), "dropdown matrix counts data columns").toEqual({ "--sd-table-col-count": 2 });
    expect(matrixdynamic.getRootStyle(), "dynamic matrix does not count the remove column").toEqual({ "--sd-table-col-count": 2 });
    expect(matrixdynamicReorder.getRootStyle(), "dynamic matrix does not count the drag-drop column").toEqual({ "--sd-table-col-count": 2 });
    expect(matrixdropdownDetail.getRootStyle(), "dropdown matrix does not count the detail action column").toEqual({ "--sd-table-col-count": 2 });
    expect(matrixdropdownChoices.getRootStyle(), "choices shown as columns are data columns").toEqual({ "--sd-table-col-count": 3 });
    matrixdropdown.columns[0].visible = false;
    expect(matrixdropdown.getRootStyle(), "hidden column is not counted").toEqual({ "--sd-table-col-count": 1 });
  });
  test("root style of a disposed dropdown or dynamic matrix", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "matrixdropdown", name: "q1", columns: ["col1", "col2"], rows: ["row1"] },
        { type: "matrixdynamic", name: "q2", columns: [{ name: "col1" }], rowCount: 1 },
      ],
    });
    const matrixdropdown = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("q1");
    const matrixdynamic = <QuestionMatrixDynamicModel>survey.getQuestionByName("q2");
    matrixdropdown.renderTableColCount = true;
    matrixdynamic.renderTableColCount = true;
    matrixdropdown.dispose();
    matrixdynamic.dispose();
    expect(matrixdropdown.getRootStyle(), "disposed dropdown matrix has no rendered table").toEqual({});
    expect(matrixdynamic.getRootStyle(), "disposed dynamic matrix has no rendered table").toEqual({});
  });
  test("root style counts the matrix choices of a column shown in multiple columns", () => {
    const column = { name: "col1", cellType: "checkbox", showInMultipleColumns: true };
    const survey = new SurveyModel({
      elements: [
        { type: "matrixdropdown", name: "q1", rows: ["row1"], choices: ["a", "b", "c"], columns: [column] },
        { type: "matrixdropdown", name: "q2", showHeader: false, rows: [], choices: ["a", "b", "c"], columns: [column] },
      ],
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("q1");
    const matrixWithoutHeaderAndRows = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("q2");
    matrix.renderTableColCount = true;
    matrixWithoutHeaderAndRows.renderTableColCount = true;
    expect(matrix.getRootStyle(), "the column takes its choices from the matrix").toEqual({ "--sd-table-col-count": 3 });
    expect(matrixWithoutHeaderAndRows.getRootStyle(), "no header and no rows: counted from the columns").toEqual({ "--sd-table-col-count": 3 });
  });
  test("root style counts the choice header cells next to other columns", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdropdown",
          name: "q1",
          rows: ["row1"],
          columns: [{ name: "col1" }, { name: "col2", cellType: "checkbox", showInMultipleColumns: true, choices: [1, 2, 3] }]
        },
      ],
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("q1");
    matrix.renderTableColCount = true;
    expect(matrix.getRootStyle(), "one column and three choices").toEqual({ "--sd-table-col-count": 4 });
  });
  test("root style of a transposed dynamic matrix counts its rows", () => {
    const columns = [{ name: "col1" }, { name: "col2" }];
    const survey = new SurveyModel({
      elements: [
        { type: "matrixdynamic", name: "q1", transposeData: true, columns: columns, rowCount: 2 },
        { type: "matrixdynamic", name: "q2", transposeData: true, columns: columns, rowCount: 0 },
        { type: "matrixdropdown", name: "q3", showHeader: false, columns: ["col1", "col2"], rows: ["row1"] },
      ],
    });
    const transposed = <QuestionMatrixDynamicModel>survey.getQuestionByName("q1");
    const transposedWithoutRows = <QuestionMatrixDynamicModel>survey.getQuestionByName("q2");
    const withoutHeader = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("q3");
    transposed.renderTableColCount = true;
    transposedWithoutRows.renderTableColCount = true;
    withoutHeader.renderTableColCount = true;
    expect(transposed.getRootStyle(), "two rows are two data columns").toEqual({ "--sd-table-col-count": 2 });
    expect(transposedWithoutRows.getRootStyle(), "no rows").toEqual({ "--sd-table-col-count": 0 });
    expect(withoutHeader.getRootStyle(), "a horizontal table without a header counts the cells of its first row").toEqual({ "--sd-table-col-count": 2 });
  });
  test("table css reflects showHeader, verticalAlign, alternateRows and the footer in a dynamic matrix", () => {
    const survey = new SurveyModel({
      elements: [{ type: "matrixdynamic", name: "q1", columns: [{ name: "col1" }], rowCount: 1 }],
    });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("q1");
    setTableCssClasses(matrix);
    expect(matrix.getTableCss(), "default, the add row button is in the footer").toBe("rootClass rootVerticalAlignMiddleClass hasFooterClass");
    matrix.showHeader = false;
    expect(matrix.getTableCss(), "no header").toBe("rootClass noHeaderClass rootVerticalAlignMiddleClass hasFooterClass");
    matrix.verticalAlign = "top";
    expect(matrix.getTableCss(), "no header, align top").toBe("rootClass noHeaderClass rootVerticalAlignTopClass hasFooterClass");
    matrix.allowAddRows = false;
    expect(matrix.getTableCss(), "no footer").toBe("rootClass noHeaderClass rootVerticalAlignTopClass");
    expect(matrix.getTableBodyCss(), "default body").toBe("bodyClass");
    matrix.alternateRows = true;
    expect(matrix.getTableBodyCss(), "alternate rows").toBe("bodyClass bodyAlternativeRowsClass");
  });
});
