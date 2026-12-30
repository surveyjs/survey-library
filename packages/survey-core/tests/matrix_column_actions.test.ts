import { describe, test, expect } from "vitest";
import { SurveyModel } from "../src/survey";
import { Action } from "../src/actions/action";
import { QuestionMatrixDynamicModel } from "../src/question_matrixdynamic";
import { QuestionMatrixDropdownRenderedCell } from "../src/question_matrixdropdownrendered";

function createMatrix(onGetActions?: (options: any) => void): QuestionMatrixDynamicModel {
  const survey = new SurveyModel({
    elements: [{
      type: "matrixdynamic", name: "matrix", rowCount: 2, allowSort: true,
      columns: [{ name: "col1", cellType: "text" }, { name: "col2", cellType: "text" }]
    }]
  });
  if (!!onGetActions) {
    survey.onGetMatrixColumnActions.add((_, options) => onGetActions(options));
  }
  return <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix");
}
function header(matrix: QuestionMatrixDynamicModel, name: string): QuestionMatrixDropdownRenderedCell {
  return matrix.renderedTable.headerRow.cells.filter(cell => cell.column?.name === name)[0];
}

describe("onGetMatrixColumnActions", () => {
  test("a handler adds actions to the header of a column", () => {
    const log: Array<any> = [];
    const matrix = createMatrix(options => {
      log.push([options.question.name, options.column.name, options.actions.length]);
      if (options.column.name === "col1") {
        options.actions.push({ id: "hide", title: "Hide", action: () => { options.column.visible = false; } });
      }
    });
    const cell = header(matrix, "col1");
    expect(log, "raised once per column").toEqual([["matrix", "col1", 0], ["matrix", "col2", 0]]);
    expect(cell.headerActions.actions.map(a => a.id), "col1 actions").toEqual(["hide"]);
    expect(cell.className, "col1 css").toContain("sd-table__cell--with-actions");
    expect(header(matrix, "col2").headerActions, "col2 has no actions").toBeUndefined();

    cell.headerActions.actions[0].action();
    expect(header(matrix, "col1"), "the action hides the column").toBeUndefined();
    expect(header(matrix, "col2"), "col2 is shown").toBeTruthy();
  });
  test("options.actions can be replaced", () => {
    const matrix = createMatrix(options => { options.actions = [{ id: "a1" }]; });
    expect(header(matrix, "col2").headerActions.actions.map(a => a.id)).toEqual(["a1"]);
  });
  test("a header without actions is rendered as before", () => {
    const cell = header(createMatrix(), "col1");
    expect(cell.headerActions, "no container").toBeUndefined();
    expect(cell.className, "no css class").not.toContain("with-actions");
  });
  test("a header that is built again keeps its actions", () => {
    const matrix = createMatrix(options => { options.actions.push({ id: "a1" }); });
    const table = matrix.renderedTable;
    const cell = header(matrix, "col1");
    expect(table.updateAfterRowsRebound(), "the table is kept").toBe(true);
    expect(header(matrix, "col1"), "the cell is new").not.toBe(cell);
    expect(header(matrix, "col1").headerActions, "the container is the same").toBe(cell.headerActions);
  });
  test("the table disposes the actions it created, but not an Action the application supplied", () => {
    const supplied = new Action({ id: "supplied" });
    const matrix = createMatrix(options => {
      if (options.column.name === "col1") options.actions.push(supplied, { id: "created" });
    });
    const oldTable = matrix.renderedTable;
    const created = header(matrix, "col1").headerActions.getActionById("created");
    matrix.resetRenderedTable();
    const container = header(matrix, "col1").headerActions;
    oldTable.dispose();
    expect(created.isDisposed, "created").toBe(true);
    expect(supplied.isDisposed, "supplied").toBe(false);
    expect(supplied.owner, "belongs to the new table").toBe(container);
    expect(container.actions.length, "the new table keeps both").toBe(2);
  });
});
