import { describe, test, expect } from "vitest";
import { SurveyModel } from "../src/survey";
import { QuestionMatrixDynamicModel } from "../src/question_matrixdynamic";
import { QuestionMatrixDropdownModel } from "../src/question_matrixdropdown";

/* A column with a valueName: its cells write their answer under the valueName, so a new cell reads it
   there too, and so do the progress count and the default record of a new row. */

function createSurvey(columns: Array<any>, data?: any, json?: any): SurveyModel {
  const survey = new SurveyModel({
    elements: [Object.assign({ type: "matrixdynamic", name: "m", rowCount: 0, columns: columns }, json)]
  });
  if (data !== undefined) survey.data = JSON.parse(JSON.stringify(data));
  return survey;
}
function matrixOf(survey: SurveyModel): QuestionMatrixDynamicModel {
  return <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
}
function cellValues(matrix: QuestionMatrixDynamicModel | QuestionMatrixDropdownModel, colIndex: number): Array<any> {
  return matrix.visibleRows.map(row => row.cells[colIndex].question.value);
}
function countValueChanged(survey: SurveyModel): () => number {
  let counter = 0;
  survey.onValueChanged.add(() => { counter++; });
  return () => counter;
}
const columns = [{ name: "key", cellType: "text" }, { name: "a", valueName: "b", cellType: "text" }];

describe("A matrix cell reads its record by the column's valueName", () => {
  test("a built row shows the answer stored under the valueName and keeps it", () => {
    const data = { m: [{ key: 1, b: "stored" }, { key: 2, b: "second" }] };
    const survey = createSurvey(columns, data);
    const changed = countValueChanged(survey);
    const matrix = matrixOf(survey);
    expect(cellValues(matrix, 1), "#1: the cells").toEqual(["stored", "second"]);
    expect(survey.data, "#2: the data are unchanged").toEqual(data);
    expect(changed(), "#3: no value-changed event").toBe(0);
    matrix.renderedTable;
    expect(survey.data, "#4: the render does not change the data").toEqual(data);
    matrix.visibleRows[0].cells[0].question.value = 5;
    expect(survey.data, "#5: an edit of another cell keeps b").toEqual({ m: [{ key: 5, b: "stored" }, { key: 2, b: "second" }] });
    matrix.visibleRows[0].cells[1].question.value = "edited";
    expect(survey.data.m[0], "#6: an edit of the cell writes b").toEqual({ key: 5, b: "edited" });
  });
  test("a dropdown cell reads its other comment under the valueName", () => {
    const cols = [{ name: "key", cellType: "text" },
      { name: "a", valueName: "b", cellType: "dropdown", choices: [1, 2], showOtherItem: true }];
    const data = { m: [{ key: 1, b: "other", "b-Comment": "txt" }] };
    const survey = createSurvey(cols, data);
    const changed = countValueChanged(survey);
    const cell = matrixOf(survey).visibleRows[0].cells[1].question;
    expect(cell.value, "#1: the value").toBe("other");
    expect(cell.comment, "#2: the comment").toBe("txt");
    expect(survey.data, "#3: the data are unchanged").toEqual(data);
    expect(changed(), "#4: no value-changed event").toBe(0);
  });
  test("a checkbox cell reads its value and other comment under the valueName", () => {
    const cols = [{ name: "key", cellType: "text" },
      { name: "a", valueName: "b", cellType: "checkbox", choices: [1, 2], showOtherItem: true }];
    const data = { m: [{ key: 1, b: [1, "other"], "b-Comment": "txt" }] };
    const survey = createSurvey(cols, data);
    const cell = matrixOf(survey).visibleRows[0].cells[1].question;
    expect(cell.value, "#1: the value").toEqual([1, "other"]);
    expect(cell.comment, "#2: the comment").toBe("txt");
    expect(survey.data, "#3: the data are unchanged").toEqual(data);
  });
  test("the valueName wins over the column name, and the build does not overwrite it", () => {
    const data = { m: [{ key: 1, a: "old", b: "new" }] };
    const survey = createSurvey(columns, data);
    expect(cellValues(matrixOf(survey), 1), "#1: the cell").toEqual(["new"]);
    expect(survey.data, "#2: the data are unchanged").toEqual(data);
  });
  test("cross names: each cell reads its own valueName", () => {
    const cols = [{ name: "a", valueName: "b", cellType: "text" }, { name: "c", valueName: "a", cellType: "text" }];
    const data = { m: [{ a: "forC", b: "forA" }] };
    const survey = createSurvey(cols, data);
    const changed = countValueChanged(survey);
    const matrix = matrixOf(survey);
    expect(cellValues(matrix, 0), "#1: cell a").toEqual(["forA"]);
    expect(cellValues(matrix, 1), "#2: cell c").toEqual(["forC"]);
    expect(survey.data, "#3: the data are unchanged").toEqual(data);
    expect(changed(), "#4: no value-changed event").toBe(0);
  });
  test("a built row and a row updated by matrix.value show the same cells", () => {
    const records = [{ key: 1, b: "stored" }, { key: 2, a: "byName" }];
    const built = matrixOf(createSurvey(columns, { m: records }));
    const updated = matrixOf(createSurvey(columns, { m: [{ key: 1 }, { key: 2 }] }));
    updated.visibleRows;
    updated.value = JSON.parse(JSON.stringify(records));
    expect(cellValues(built, 1), "#1: built").toEqual(["stored", undefined]);
    expect(cellValues(updated, 1), "#2: updated").toEqual(cellValues(built, 1));
  });
  test("{row.<valueName>} in another column sees the stored answer on build", () => {
    const survey = createSurvey([{ name: "a", valueName: "b", cellType: "text" },
      { name: "c", cellType: "text", visibleIf: "{row.b} = 'x'" }], { m: [{ b: "x" }] });
    const row = matrixOf(survey).visibleRows[0];
    expect(row.cells[1].question.isVisible, "#1: visible on build").toBe(true);
    row.cells[0].question.value = "y";
    expect(row.cells[1].question.isVisible, "#2: hidden after an edit").toBe(false);
    expect(survey.data, "#3: the data").toEqual({ m: [{ b: "y" }] });
  });
  test("getPlainData reports the answer stored under the valueName", () => {
    const survey = createSurvey(columns, { m: [{ key: 1, b: "stored" }] });
    const plain = survey.getPlainData().filter(item => item.name === "m")[0];
    const cell = plain.data[0].data.filter((item: any) => item.name === "b" || item.name === "a")[0];
    expect(cell.value).toBe("stored");
  });
  test("a matrixdropdown builds its cells the same way", () => {
    const survey = new SurveyModel({
      elements: [{ type: "matrixdropdown", name: "m", rows: ["r1"], columns: columns }]
    });
    const data = { m: { r1: { key: 1, b: "stored" } } };
    survey.data = JSON.parse(JSON.stringify(data));
    const changed = countValueChanged(survey);
    const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("m");
    expect(cellValues(matrix, 1), "#1: the cell").toEqual(["stored"]);
    expect(survey.data, "#2: the data are unchanged").toEqual(data);
    expect(changed(), "#3: no value-changed event").toBe(0);
  });
  test("a record with the answer under the column name only shows an empty cell and is not moved", () => {
    const data = { m: [{ key: 1, a: "byName" }] };
    const survey = createSurvey(columns, data);
    const changed = countValueChanged(survey);
    const matrix = matrixOf(survey);
    expect(cellValues(matrix, 1), "#1: the cell").toEqual([undefined]);
    expect(survey.data, "#2: the build writes nothing").toEqual(data);
    expect(changed(), "#3: no value-changed event").toBe(0);
    survey.clearIncorrectValues(true);
    expect(survey.data, "#4: clearIncorrectValues(true) drops the unknown key").toEqual({ m: [{ key: 1 }] });
  });
  test("the progress counts an answer stored under the valueName before the rows are built", () => {
    const survey = createSurvey([{ name: "a", valueName: "b", cellType: "text", isRequired: true }], { m: [{ b: "x" }] });
    const matrix = matrixOf(survey);
    const before = matrix.getProgressInfo();
    expect(before.requiredAnsweredQuestionCount, "#1: before the rows are built").toBe(1);
    matrix.visibleRows;
    expect(matrix.getProgressInfo().requiredAnsweredQuestionCount, "#2: after").toBe(1);
  });
  test("a new row keys a column defaultValue by the valueName", () => {
    const cols = [{ name: "a", valueName: "b", cellType: "text", defaultValue: "d" }];
    const survey = createSurvey(cols);
    const matrix = matrixOf(survey);
    matrix.visibleRows;
    matrix.addRow();
    expect(survey.data, "#1: addRow").toEqual({ m: [{ b: "d" }] });
    expect(cellValues(matrix, 0), "#2: the cell").toEqual(["d"]);
    survey.clearIncorrectValues(true);
    expect(survey.data, "#3: the default is kept").toEqual({ m: [{ b: "d" }] });
    const survey2 = createSurvey(cols, undefined, { rowCount: 1 });
    const matrix2 = matrixOf(survey2);
    expect(cellValues(matrix2, 0), "#4: rowCount: 1, the cell").toEqual(["d"]);
    matrix2.visibleRows[0].cells[0].question.value = "e";
    expect(survey2.data, "#5: rowCount: 1, the data").toEqual({ m: [{ b: "e" }] });
  });
  test("defaultRowValue merges over a column defaultValue by the valueName", () => {
    const survey = createSurvey([{ name: "a", valueName: "b", cellType: "text", defaultValue: "d" }], undefined,
      { defaultRowValue: { b: "drv" } });
    const matrix = matrixOf(survey);
    matrix.visibleRows;
    matrix.addRow();
    expect(survey.data).toEqual({ m: [{ b: "drv" }] });
  });
  test("a column that becomes a file column takes its valueName key out of defaultRowValue", () => {
    const survey = createSurvey(columns, undefined, { defaultRowValue: { key: 1, b: "x" } });
    const matrix = matrixOf(survey);
    matrix.columns[1].cellType = "file";
    expect(matrix.defaultRowValue).toEqual({ key: 1 });
  });
});
