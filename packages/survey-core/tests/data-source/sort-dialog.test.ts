import { describe, test, expect, afterEach, beforeEach, vi } from "vitest";
import { SurveyModel } from "../../src/survey";
import { QuestionMatrixDynamicModel } from "../../src/question_matrixdynamic";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { QuestionRecordsModel } from "../../src/question_records";
import { MatrixDropdownRowModelBase } from "../../src/question_matrixdropdownbase";
import { QuestionDropdownModel } from "../../src/question_dropdown";
import { FunctionFactory } from "../../src/functionsfactory";
import { surveyLocalization } from "../../src/surveyStrings";
import { settings } from "../../src/settings";
import { Action } from "../../src/actions/action";
import { ListModel } from "../../src/list";
import { ActionContainer } from "../../src/actions/container";
import { UpdateResponsivenessMode } from "../../src/actions/adaptive-container";
import { PopupModalManager } from "../../src/popup-modal-manager";
import { PopupBaseViewModel } from "../../src/popup-view-model";
import { IDialogOptions } from "../../src/popup";
import { RecordsSortBarContainer } from "../../src/records/records-sort-bar";
import { RecordsSortDialogModel } from "../../src/records/records-sort-dialog";

const productColumns = [
  { name: "product", title: "Product", cellType: "text" },
  { name: "category", title: "Category", cellType: "dropdown", choices: ["tools", "toys"] },
  { name: "price", title: "Price", cellType: "text", inputType: "number" },
  { name: "discontinued", title: "Discontinued", cellType: "boolean" }
];
const productRows = [
  { product: "b", category: "toys", price: 20, discontinued: false },
  { product: "a", category: "tools", price: 30, discontinued: true },
  { product: "c", category: "toys", price: 10, discontinued: false }
];
function createMatrix(json?: any): QuestionMatrixDynamicModel {
  const survey = new SurveyModel({ elements: [Object.assign({
    type: "matrixdynamic", name: "matrix", title: "Products", rowCount: 0, allowSort: true, showSortBar: "always", maxSortLevel: 4, columns: productColumns
  }, json)] });
  survey.data = { matrix: productRows.map((row: any): any => Object.assign({}, row)) };
  return <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix");
}
function createPanel(json?: any): QuestionPanelDynamicModel {
  const survey = new SurveyModel({ elements: [Object.assign({
    type: "paneldynamic", name: "panel", title: "Products", allowSort: true, maxSortLevel: 4,
    templateElements: productColumns.map((column: any): any => {
      const res: any = Object.assign({}, column, { type: column.cellType });
      delete res.cellType;
      return res;
    })
  }, json)] });
  survey.data = { panel: productRows.map((row: any): any => Object.assign({}, row)) };
  return <QuestionPanelDynamicModel>survey.getQuestionByName("panel");
}
const threeLevels: Array<any> = [{ field: "product", direction: "asc" }, { field: "category", direction: "desc" }, { field: "price", direction: "asc" }];
const barOf = (q: QuestionRecordsModel): RecordsSortBarContainer => <RecordsSortBarContainer>q.recordsBar.sortActions;
const barAction = (q: QuestionRecordsModel, id: string): Action => barOf(q).getActionById(id);
const moreOf = (q: QuestionRecordsModel): Action => barAction(q, "sv-sort-more");
function sortOf(q: QuestionRecordsModel): Array<any> {
  return q.sortCriteria.map((item: any): any => ({ field: item.field, direction: item.direction }));
}
function columnValues(matrix: QuestionMatrixDynamicModel, name: string): Array<any> {
  return matrix.visibleRows.map((row: any): any => row.getQuestionByName(name).value);
}
// The items the bar shows, as fit() leaves them.
const shownIds = (q: QuestionRecordsModel): Array<string> => barOf(q).visibleActions.filter((item: Action): boolean => item.isVisible).map((item: Action): string => item.id);
const sizes: { [id: string]: number } = { "sv-sort-by": 50, "sv-sort-level": 200, "sv-sort-level-2": 200, "sv-sort-level-3": 200, "sv-sort-more": 32, "sv-sort-add": 32 };
// The sizes a renderer's manager would measure; own sizes replace some of them.
function measure(q: QuestionRecordsModel, own?: { [id: string]: number }): void {
  const res = Object.assign({}, sizes, own);
  barOf(q).actions.forEach((item: Action): void => {
    item.maxDimension = res[item.id];
    item.minDimension = res[item.id];
  });
}
const gap = 12;
// "Sort by", the three levels and "+", with the gaps between them.
const allLevelsWidth = 50 + 3 * 200 + 32 + 4 * gap;

let manager: PopupModalManager;
let savedShowDialog: any;
let dialogOptions: Array<IDialogOptions>;
beforeEach(() => {
  savedShowDialog = settings.showDialog;
  manager = new PopupModalManager();
  dialogOptions = [];
  settings.showDialog = (options: IDialogOptions, rootElement?: HTMLElement): any => {
    dialogOptions.push(options);
    return manager.addDialog(options, rootElement);
  };
});
afterEach(() => {
  manager.clear();
  settings.showDialog = savedShowDialog;
});
// The modal's content is the dialog's survey ({ model: survey }); the dialog model itself is a private field of the bar.
interface IOpenDialog { dialog: RecordsSortDialogModel, popup: PopupBaseViewModel, survey: SurveyModel, levels: QuestionMatrixDynamicModel }
function toOpenDialog(dialog: RecordsSortDialogModel, popup: PopupBaseViewModel): IOpenDialog {
  const survey = <SurveyModel>popup.model.contentComponentData.model;
  return { dialog: dialog, popup: popup, survey: survey, levels: <QuestionMatrixDynamicModel>survey.getQuestionByName("levels") };
}
function openDialog(q: QuestionRecordsModel): IOpenDialog {
  moreOf(q).action();
  const modals = manager.getModals();
  return toOpenDialog((<any>q.recordsBar).sortActionsValue.dialog, modals[modals.length - 1]);
}
const rowAt = (open: IOpenDialog, index: number): MatrixDropdownRowModelBase => open.levels.visibleRows[index];
const fieldOf = (open: IOpenDialog, index: number): QuestionDropdownModel => <QuestionDropdownModel>rowAt(open, index).getQuestionByName("field");
const directionOf = (open: IOpenDialog, index: number): QuestionDropdownModel => <QuestionDropdownModel>rowAt(open, index).getQuestionByName("direction");
const numberOf = (open: IOpenDialog, index: number): any => rowAt(open, index).getQuestionByName("number").value;
// The accessible name of a cell's editor.
const labelOf = (question: QuestionDropdownModel): string => question.a11y_input_ariaLabel;
const titlesOf = (question: QuestionDropdownModel): Array<string> => question.visibleChoices.map((item: any): string => item.text);
const shownText = (question: QuestionDropdownModel): string => !!question.selectedItem ? question.selectedItem.text : undefined;
// A row action the table renders: "drag-drop" (the handle) or "remove-row".
const rowAction = (open: IOpenDialog, index: number, id: string): Action => open.levels.renderedTable.getRowAction(rowAt(open, index), id);
// Each row as the respondent sees it: the field, the direction and whether it has a remove button.
const rowsOf = (open: IOpenDialog): Array<Array<any>> => open.levels.visibleRows.map((_: any, index: number): Array<any> =>
  [shownText(fieldOf(open, index)), shownText(directionOf(open, index)), !!rowAction(open, index, "remove-row")]);
function pick(question: QuestionDropdownModel, title: string): void {
  const item = question.visibleChoices.filter((choice: any): boolean => choice.text === title)[0];
  expect(item, "no item " + title).toBeTruthy();
  question.value = item.value;
}
const footerAction = (popup: PopupBaseViewModel, id: string): Action => popup.footerToolbar.getActionById(id);
const addNew = (popup: PopupBaseViewModel): Action => footerAction(popup, "sv-sort-dialog-add");
const removeRow = (open: IOpenDialog, index: number): void => { rowAction(open, index, "remove-row").action(); };
const hasRemoveButtons = (open: IOpenDialog): Array<boolean> => rowsOf(open).map((row: Array<any>): boolean => row[2]);
const apply = (popup: PopupBaseViewModel): void => { footerAction(popup, "apply").action(); };
// The handle's ArrowUp / ArrowDown (prompt 10a's model method); returns whether the key was taken.
function pressOnHandle(open: IOpenDialog, index: number, key: string): boolean {
  let isPrevented = false;
  open.levels.onDragHandleKeyDown(<any>{ key: key, preventDefault: (): void => { isPrevented = true; } }, rowAt(open, index));
  return isPrevented;
}
// Moves the row at a position to another one, a step at a time.
function moveRow(open: IOpenDialog, from: number, to: number): void {
  const step = from > to ? -1 : 1;
  for (let i = from; i !== to; i += step) {
    pressOnHandle(open, i, step < 0 ? "ArrowUp" : "ArrowDown");
  }
}

describe("Sort dialog: \"...\" in the bar", () => {
  test("fit() shows every level and \"+\" while they fit; otherwise levels leave from the last one and \"...\" takes the place of \"+\"", () => {
    const matrix = createMatrix();
    matrix.sort(threeLevels);
    const bar = barOf(matrix);
    measure(matrix);
    expect(shownIds(matrix), "#0: before a fit, \"...\" is out of sight").toEqual(["sv-sort-by", "sv-sort-level", "sv-sort-level-2", "sv-sort-level-3", "sv-sort-add"]);
    bar.fit({ availableSpace: allLevelsWidth, gap: gap });
    expect(shownIds(matrix), "#1: every level and \"+\" fit").toEqual(["sv-sort-by", "sv-sort-level", "sv-sort-level-2", "sv-sort-level-3", "sv-sort-add"]);
    bar.fit({ availableSpace: allLevelsWidth - 1, gap: gap });
    expect(shownIds(matrix), "#2: the last level and \"+\" leave, \"...\" shows")
      .toEqual(["sv-sort-by", "sv-sort-level", "sv-sort-level-2", "sv-sort-more"]);
    expect(barAction(matrix, "sv-sort-add").mode, "#2a").toBe("removed");
    bar.fit({ availableSpace: 50 + 200 + 32 + 2 * gap, gap: gap });
    expect(shownIds(matrix), "#3: room for level 1 only").toEqual(["sv-sort-by", "sv-sort-level", "sv-sort-more"]);
    const level2 = barAction(matrix, "sv-sort-level-2");
    expect([level2.mode, level2.isVisible, level2.getActionRootCss().indexOf("sd-action-bar__item--hidden") > -1], "#4: level 2 is out whole")
      .toEqual(["removed", false, true]);
    expect((<ActionContainer>level2.data).actions.map((item: Action): string => item.id), "#5: with its field, direction and remove button")
      .toEqual(["sv-sort-field-2", "sv-sort-direction-2", "sv-sort-remove-2"]);
    bar.fit({ availableSpace: 10, gap: gap });
    expect(["sv-sort-by", "sv-sort-level"].map((id: string): string => barAction(matrix, id).mode), "#6: never out").toEqual(["large", "large"]);
    expect(shownIds(matrix), "#6a").toEqual(["sv-sort-by", "sv-sort-level", "sv-sort-more"]);
    expect([moreOf(matrix).needSeparator, barAction(matrix, "sv-sort-add").needSeparator], "#7: after a separator").toEqual([true, true]);
    expect(bar.renderedActions.indexOf(bar.dotsItem), "#8: no dots menu").toBe(-1);
    const more = moreOf(matrix);
    expect([more.title, more.ariaLabel, more.getTooltip(), more.hasTitle, more.iconName, more.getActionBarItemCss() === barAction(matrix, "sv-sort-add").getActionBarItemCss()], "#9: an icon button with the box of \"+\"")
      .toEqual(["Show all sort levels", "Show all sort levels", "Show all sort levels", false, "icon-more-16x16", true]);
    expect(bar.visibleActions.map((item: Action): string => item.id).slice(-2), "#10: the order").toEqual(["sv-sort-more", "sv-sort-add"]);
  });
  test("a single level that does not fit keeps \"+\" and no \"...\"", () => {
    const matrix = createMatrix();
    matrix.sort([threeLevels[0]]);
    const bar = barOf(matrix);
    measure(matrix);
    bar.fit({ availableSpace: 100, gap: gap });
    expect(shownIds(matrix), "#1").toEqual(["sv-sort-by", "sv-sort-level", "sv-sort-add"]);
    expect(moreOf(matrix).mode, "#2").toBe("removed");
    matrix.sort([]);
    bar.fit({ availableSpace: 100, gap: gap });
    expect(shownIds(matrix), "#3: nothing sorted").toEqual(["sv-sort-by", "sv-sort-level", "sv-sort-add"]);
  });
  test("\"...\" and \"+\" are measured each: once the bar overflows, a level leaves even when every level and \"...\" would fit", () => {
    const matrix = createMatrix();
    matrix.sort(threeLevels);
    const bar = barOf(matrix);
    measure(matrix, { "sv-sort-more": 32, "sv-sort-add": 40 });
    // Every level with "+" needs 738, every level with "..." 730.
    bar.fit({ availableSpace: 735, gap: gap });
    expect(shownIds(matrix), "#1").toEqual(["sv-sort-by", "sv-sort-level", "sv-sort-level-2", "sv-sort-more"]);
    bar.fit({ availableSpace: 738, gap: gap });
    expect(shownIds(matrix), "#2").toEqual(["sv-sort-by", "sv-sort-level", "sv-sort-level-2", "sv-sort-level-3", "sv-sort-add"]);
    measure(matrix, { "sv-sort-more": 60, "sv-sort-add": 32 });
    // Levels 1 and 2 with a wider "..." need 546.
    bar.fit({ availableSpace: 545, gap: gap });
    expect(shownIds(matrix), "#3: a wider \"...\" takes one more level out").toEqual(["sv-sort-by", "sv-sort-level", "sv-sort-more"]);
  });
  test("with one level allowed, a longer sort from code that does not fit shows \"...\" and never \"+\"", () => {
    const matrix = createMatrix({ maxSortLevel: 1 });
    matrix.sort(threeLevels);
    const bar = barOf(matrix);
    measure(matrix);
    expect(barAction(matrix, "sv-sort-add").visible, "#1").toBe(false);
    // The levels alone: "Sort by" and three levels.
    bar.fit({ availableSpace: 50 + 3 * 200 + 3 * gap, gap: gap });
    expect(shownIds(matrix), "#2: every level fits").toEqual(["sv-sort-by", "sv-sort-level", "sv-sort-level-2", "sv-sort-level-3"]);
    bar.fit({ availableSpace: 300, gap: gap });
    expect(shownIds(matrix), "#3").toEqual(["sv-sort-by", "sv-sort-level", "sv-sort-more"]);
    moreOf(matrix).action();
    expect(dialogOptions.length, "#4: \"...\" opens the dialog").toBe(1);
  });
  test("a new title inside a level marks the level's sizes stale and fits the bar again", () => {
    const matrix = createMatrix();
    matrix.sort(threeLevels);
    const bar = barOf(matrix);
    measure(matrix);
    bar.fit({ availableSpace: allLevelsWidth - 1, gap: gap });
    const raiseUpdate = vi.spyOn(<any>bar, "raiseUpdate");
    const level2 = barAction(matrix, "sv-sort-level-2");
    matrix.sort([threeLevels[0], { field: "category", direction: "asc" }, threeLevels[2]]);
    expect([level2.needUpdateMaxDimension, level2.needUpdateMinDimension], "#1: a direction title").toEqual([true, true]);
    expect(raiseUpdate.mock.calls.map((call: any): number => call[0].updateResponsivenessMode), "#2: a light update").toEqual([UpdateResponsivenessMode.Light]);
    raiseUpdate.mockClear();
    const level3 = barAction(matrix, "sv-sort-level-3");
    matrix.sort([threeLevels[0], { field: "category", direction: "asc" }, { field: "discontinued", direction: "asc" }]);
    expect([level3.mode, level3.needUpdateMaxDimension], "#3: a field title of a level out of the bar").toEqual(["removed", true]);
    expect(raiseUpdate.mock.calls.map((call: any): number => call[0].updateResponsivenessMode), "#4: a hard update").toEqual([UpdateResponsivenessMode.Hard]);
    raiseUpdate.mockClear();
    matrix.sort([threeLevels[0], { field: "category", direction: "asc" }, { field: "discontinued", direction: "asc" }]);
    expect(raiseUpdate, "#5: nothing changed").not.toHaveBeenCalled();
    raiseUpdate.mockRestore();
  });
  test("on a phone no level is hidden, \"+\" shows and \"...\" does not; a runtime switch works both ways", () => {
    const matrix = createMatrix();
    matrix.sort(threeLevels);
    const bar = barOf(matrix);
    measure(matrix);
    bar.fit({ availableSpace: 300, gap: gap });
    expect(shownIds(matrix), "#1: desktop").toEqual(["sv-sort-by", "sv-sort-level", "sv-sort-more"]);
    matrix.survey.setIsMobile(true);
    expect([bar.isResponsivenessDisabled, bar.getRootStyle()], "#2").toEqual([true, undefined]);
    expect(shownIds(matrix), "#3: every level").toEqual(["sv-sort-by", "sv-sort-level", "sv-sort-level-2", "sv-sort-level-3", "sv-sort-add"]);
    bar.fit({ availableSpace: 100, gap: gap });
    expect(shownIds(matrix), "#4: whatever the width").toEqual(["sv-sort-by", "sv-sort-level", "sv-sort-level-2", "sv-sort-level-3", "sv-sort-add"]);
    expect(moreOf(matrix).visible, "#5").toBe(false);
    const raiseUpdate = vi.spyOn(<any>bar, "raiseUpdate");
    matrix.survey.setIsMobile(false);
    expect([bar.isResponsivenessDisabled, moreOf(matrix).visible], "#6").toEqual([false, true]);
    expect(raiseUpdate.mock.calls.some((call: any): boolean => call[0].updateResponsivenessMode === UpdateResponsivenessMode.Hard), "#7: measured again").toBe(true);
    raiseUpdate.mockRestore();
    bar.fit({ availableSpace: 300, gap: gap });
    expect(shownIds(matrix), "#8").toEqual(["sv-sort-by", "sv-sort-level", "sv-sort-more"]);
  });
});

describe("Sort dialog: the rows", () => {
  test("it opens with one matrix row per level, through settings.showDialog and the survey component", () => {
    const matrix = createMatrix();
    matrix.sort(threeLevels);
    const open = openDialog(matrix);
    const options = dialogOptions[0];
    expect([options.componentName, options.title, options.showCloseButton, options.displayMode, options.isFocusedContent, options.cssClass], "#1")
      .toEqual(["survey", "Sort by", true, "popup", true, "sv-popup--records-sort"]);
    expect([options.data.model === open.dialog.survey, options.data.survey === open.dialog.survey], "#1a: the dialog's survey").toEqual([true, true]);
    expect([open.popup.isVisible, open.popup.model.isModal], "#2").toEqual([true, true]);
    expect(rowsOf(open), "#3").toEqual([["Product", "Alphabet, A - Z", false], ["Category", "Alphabet, Z - A", true], ["Price", "Low - High", true]]);
    expect(titlesOf(directionOf(open, 0)), "#4: row 1 starts with Default").toEqual(["Default", "Alphabet, A - Z", "Alphabet, Z - A"]);
    expect(titlesOf(directionOf(open, 1)), "#5: a later row has the directions only").toEqual(["Alphabet, A - Z", "Alphabet, Z - A"]);
    const levels = open.levels;
    expect([levels.showHeader, levels.hasTitle, levels.allowRowReorder, levels.canAddRow, levels.minRowCount, open.survey.showNavigationButtons, open.survey.showQuestionNumbers],
      "#6: no header, title, own add button or navigation").toEqual([false, false, true, false, 0, false, "off"]);
    expect([rowAction(open, 1, "remove-row").iconName, rowAction(open, 1, "drag-drop").iconName], "#7: the 24px icons").toEqual(["icon-delete-24x24", "icon-drag-24x24"]);
    expect([labelOf(fieldOf(open, 1)), labelOf(directionOf(open, 1)), rowAction(open, 1, "remove-row").ariaLabel, rowAction(open, 1, "remove-row").tooltip, rowAction(open, 1, "drag-drop").ariaLabel], "#8")
      .toEqual(["Sort field 2", "Sort order 2", "Remove sort level 2", "Remove sort level 2", "Move sort level 2"]);
    expect([labelOf(fieldOf(open, 0)), labelOf(directionOf(open, 0)), [0, 1, 2].map((index: number): any => numberOf(open, index))], "#9: the first row's labels; the numbers")
      .toEqual(["Sort field", "Sort order", [1, 2, 3]]);
    expect([fieldOf(open, 0).allowClear, fieldOf(open, 0).searchEnabled, directionOf(open, 0).allowClear], "#10").toEqual([false, false, false]);
  });
  test("with nothing sorted it opens with one row: the shown field and Default", () => {
    const matrix = createMatrix();
    const open = openDialog(matrix);
    expect(rowsOf(open), "#1: the single row has no remove button").toEqual([["Product", "Default", false]]);
    expect(directionOf(open, 0).value, "#2").toBe("none");
  });
  test("a direction list: Default is one choice of every row, hidden after row 1", () => {
    const matrix = createMatrix();
    matrix.sort(threeLevels);
    const open = openDialog(matrix);
    expect([titlesOf(directionOf(open, 0)), titlesOf(directionOf(open, 1)), titlesOf(directionOf(open, 2))], "#1")
      .toEqual([["Default", "Alphabet, A - Z", "Alphabet, Z - A"], ["Alphabet, A - Z", "Alphabet, Z - A"], ["High - Low", "Low - High"]]);
    [0, 1, 2].forEach((index: number): void => {
      const item = directionOf(open, index).choices[0];
      expect([item.value, item.text, item.visibleIf], "#2: row " + (index + 1)).toEqual(["none", "Default", "{rowIndex} = 1"]);
    });
  });
  test("update() keeps the items of an unchanged list, so an open list keeps them too", () => {
    const matrix = createMatrix();
    matrix.sort(threeLevels);
    const open = openDialog(matrix);
    const directions = [].concat(directionOf(open, 0).choices);
    const fields = [].concat(fieldOf(open, 0).choices);
    open.dialog.update();
    open.dialog.update();
    expect(directionOf(open, 0).choices.every((item: any, index: number): boolean => item === directions[index]), "#1: the directions").toBe(true);
    expect(fieldOf(open, 0).choices.every((item: any, index: number): boolean => item === fields[index]), "#2: the fields").toBe(true);
    expect([directionOf(open, 0).choices.length, fieldOf(open, 0).choices.length], "#3").toEqual([directions.length, fields.length]);
  });
  test("a field list leaves out the other rows' fields; Add New adds the next unused field in its first direction", () => {
    const matrix = createMatrix({ maxSortLevel: 3 });
    matrix.sort([{ field: "category", direction: "asc" }]);
    const open = openDialog(matrix);
    const { popup } = open;
    expect(titlesOf(fieldOf(open, 0)), "#1").toEqual(["Product", "Category", "Price", "Discontinued"]);
    expect([addNew(popup).visible, addNew(popup).enabled, addNew(popup).title, addNew(popup).visibleIndex], "#2").toEqual([true, true, "Add New", 0]);
    addNew(popup).action();
    expect(rowsOf(open), "#3").toEqual([["Category", "Alphabet, A - Z", false], ["Product", "Alphabet, A - Z", true]]);
    expect(titlesOf(fieldOf(open, 0)), "#4").toEqual(["Category", "Price", "Discontinued"]);
    expect(titlesOf(fieldOf(open, 1)), "#5").toEqual(["Product", "Price", "Discontinued"]);
    addNew(popup).action();
    expect(rowsOf(open).map((row: Array<any>): Array<string> => [row[0], row[1]]), "#6: a number field starts with High - Low")
      .toEqual([["Category", "Alphabet, A - Z"], ["Product", "Alphabet, A - Z"], ["Price", "High - Low"]]);
    expect([open.dialog.canAddRow, addNew(popup).visible, addNew(popup).enabled], "#7: maxSortLevel rows: disabled, not hidden").toEqual([false, true, false]);
    expect(sortOf(matrix), "#8: the draft sorts nothing").toEqual([{ field: "category", direction: "asc" }]);
  });
  test("Add New is disabled while row 1 is Default, as \"+\" is while nothing is sorted", () => {
    const matrix = createMatrix();
    const open = openDialog(matrix);
    const { popup } = open;
    expect([open.dialog.canAddRow, addNew(popup).visible, addNew(popup).enabled], "#1").toEqual([false, true, false]);
    open.dialog.addRow();
    expect(open.levels.rowCount, "#2: addRow adds nothing").toBe(1);
    pick(directionOf(open, 0), "Alphabet, Z - A");
    expect([open.dialog.canAddRow, addNew(popup).enabled], "#3: row 1 has a direction").toEqual([true, true]);
    pick(directionOf(open, 0), "Default");
    expect([open.dialog.canAddRow, addNew(popup).enabled], "#4: Default again").toEqual([false, false]);
  });
  test("Add New is disabled when no field is left", () => {
    const matrix = createMatrix({ maxSortLevel: 10 });
    matrix.sort([{ field: "product" }, { field: "category" }, { field: "price" }]);
    const open = openDialog(matrix);
    expect(addNew(open.popup).enabled, "#1").toBe(true);
    addNew(open.popup).action();
    expect([rowsOf(open)[3][0], addNew(open.popup).enabled], "#2").toEqual(["Discontinued", false]);
    removeRow(open, 3);
    expect(addNew(open.popup).enabled, "#3").toBe(true);
  });
  test("the footer: Cancel is hidden, Add New comes first and Apply stays primary", () => {
    const matrix = createMatrix();
    const open = openDialog(matrix);
    const { popup } = open;
    expect(popup.footerToolbar.visibleActions.map((item: Action): string => item.id), "#1").toEqual(["sv-sort-dialog-add", "apply"]);
    expect([footerAction(popup, "apply").title, footerAction(popup, "apply").getActionBarItemCss().indexOf("sd-action--primary") > -1], "#2")
      .toEqual(["Apply", true]);
    expect(popup.model.focusFirstInputSelector, "#3: the first row's field takes the focus, not the handle before it").toBe("#" + fieldOf(open, 0).inputId);
  });
  test("the dialog's ids do not repeat the outer survey's: the modal is rendered under its root", () => {
    const matrix = createMatrix();
    const actionIds = (actions: Array<Action>): Array<string> => actions.map((item: Action): string => item.renderedId);
    const rowActionIds = (m: QuestionMatrixDynamicModel): Array<string> => m.visibleRows.reduce((res: Array<string>, row: MatrixDropdownRowModelBase): Array<string> =>
      res.concat(actionIds(["drag-drop", "remove-row"].map((id: string): Action => m.renderedTable.getRowAction(row, id)).filter((item: Action): boolean => !!item))), []);
    const inputIds = (m: QuestionMatrixDynamicModel): Array<string> => m.visibleRows.reduce((res: Array<string>, row: MatrixDropdownRowModelBase): Array<string> =>
      res.concat(row.cells.map((cell: any): string => cell.question.inputId)), []);
    const outerIds = actionIds(barOf(matrix).actions).concat(rowActionIds(matrix), inputIds(matrix));
    const open = openDialog(matrix);
    addNew(open.popup).action();
    const dialogIds = actionIds(open.popup.footerToolbar.actions).concat(rowActionIds(open.levels), inputIds(open.levels));
    expect(dialogIds.length > 0, "#1").toBe(true);
    expect(dialogIds.filter((id: string): boolean => outerIds.indexOf(id) > -1), "#2").toEqual([]);
  });
});

describe("Sort dialog: Apply", () => {
  test("every row becomes the sort, in order", () => {
    const matrix = createMatrix();
    matrix.sort([{ field: "product", direction: "asc" }, { field: "category", direction: "asc" }]);
    const open = openDialog(matrix);
    pick(directionOf(open, 0), "Alphabet, Z - A");
    addNew(open.popup).action();
    expect(rowsOf(open)[2], "#1").toEqual(["Price", "High - Low", true]);
    apply(open.popup);
    expect(sortOf(matrix), "#2").toEqual([{ field: "product", direction: "desc" }, { field: "category", direction: "asc" }, { field: "price", direction: "desc" }]);
    expect(open.popup.isVisible, "#3: closed").toBe(false);
    expect(columnValues(matrix, "product"), "#4").toEqual(["c", "b", "a"]);
  });
  test("a pick of Default in row 1 takes the later rows out of the draft: Apply clears the sort, the close button brings them back", () => {
    const matrix = createMatrix();
    matrix.sort(threeLevels);
    let open = openDialog(matrix);
    pick(directionOf(open, 0), "Default");
    expect(rowsOf(open), "#1: one row is left").toEqual([["Product", "Default", false]]);
    expect(open.levels.value.map((item: any): Array<string> => [item.field, item.direction]), "#2: the draft").toEqual([["product", "none"]]);
    expect([open.levels.visibleRows.length, open.levels.rowCount, addNew(open.popup).enabled], "#3").toEqual([1, 1, false]);
    expect(open.dialog.getCriteria(), "#4").toEqual([]);
    expect(sortOf(matrix), "#5: still a draft").toEqual(threeLevels);
    open.popup.clickClose();
    expect(sortOf(matrix), "#6: the close button keeps every level").toEqual(threeLevels);
    open = openDialog(matrix);
    expect(rowsOf(open).length, "#7: the next open shows them").toBe(3);
    pick(directionOf(open, 0), "Default");
    apply(open.popup);
    expect(sortOf(matrix), "#8: Apply clears the sort").toEqual([]);
    expect(barAction(matrix, "sv-sort-level").data.getActionById("sv-sort-direction").title, "#9: the bar shows Default").toBe("Default");
  });
  test("a removed row leaves the sort; a draft equal to the sort calls nothing", () => {
    const matrix = createMatrix();
    matrix.sort(threeLevels);
    const sortByUser = vi.spyOn(matrix.paging, "sortByUser");
    let open = openDialog(matrix);
    removeRow(open, 1);
    expect(rowsOf(open).map((row: Array<any>): string => row[0]), "#1").toEqual(["Product", "Price"]);
    expect(rowsOf(open)[1][1], "#2: the row keeps its direction").toBe("Low - High");
    apply(open.popup);
    expect(sortOf(matrix), "#3").toEqual([threeLevels[0], threeLevels[2]]);
    sortByUser.mockClear();
    open = openDialog(matrix);
    apply(open.popup);
    expect(sortByUser, "#4: unchanged").not.toHaveBeenCalled();
    expect(open.popup.isVisible, "#5: closed").toBe(false);
    sortByUser.mockRestore();
  });
  test("an omitted direction opens as ascending, and an unchanged Apply keeps every level", () => {
    const matrix = createMatrix();
    matrix.sortCriteria = <any>[{ field: "product" }, { field: "category", direction: "desc" }];
    const sortByUser = vi.spyOn(matrix.paging, "sortByUser");
    const open = openDialog(matrix);
    expect(rowsOf(open), "#1").toEqual([["Product", "Alphabet, A - Z", false], ["Category", "Alphabet, Z - A", true]]);
    expect(open.dialog.getCriteria(), "#2").toEqual([{ field: "product", direction: "asc" }, { field: "category", direction: "desc" }]);
    apply(open.popup);
    expect(sortByUser, "#3").not.toHaveBeenCalled();
    expect(matrix.sortCriteria.length, "#4").toBe(2);
    sortByUser.mockRestore();
  });
  test("a field pick takes the field's first direction, in a sorting row and in a Default row", () => {
    const matrix = createMatrix();
    matrix.sort([{ field: "product", direction: "asc" }]);
    let open = openDialog(matrix);
    pick(fieldOf(open, 0), "Price");
    expect(rowsOf(open)[0], "#1").toEqual(["Price", "High - Low", false]);
    addNew(open.popup).action();
    pick(directionOf(open, 1), "Alphabet, Z - A");
    pick(fieldOf(open, 1), "Discontinued");
    expect(rowsOf(open)[1], "#2").toEqual(["Discontinued", "Alphabet, A - Z", true]);
    expect(titlesOf(fieldOf(open, 0)), "#3: the other row's new field leaves the list").toEqual(["Product", "Category", "Price"]);
    expect(sortOf(matrix), "#4: still a draft").toEqual([{ field: "product", direction: "asc" }]);
    open.popup.clickClose();
    matrix.sort([]);
    open = openDialog(matrix);
    expect([rowsOf(open), addNew(open.popup).enabled], "#5: a Default row").toEqual([[["Product", "Default", false]], false]);
    pick(fieldOf(open, 0), "Price");
    expect([rowsOf(open), addNew(open.popup).enabled], "#6: it sorts, and Add New is enabled").toEqual([[["Price", "High - Low", false]], true]);
    expect(titlesOf(directionOf(open, 0)), "#7").toEqual(["Default", "High - Low", "Low - High"]);
  });
  test("the dynamic panel: the dialog sorts its panels", () => {
    const panel = createPanel();
    const open = openDialog(panel);
    pick(fieldOf(open, 0), "Price");
    pick(directionOf(open, 0), "Low - High");
    apply(open.popup);
    expect(sortOf(panel), "#1").toEqual([{ field: "price", direction: "asc" }]);
    expect(panel.visiblePanels.map((item: any): any => item.getQuestionByName("price").value), "#2").toEqual([10, 20, 30]);
  });
});

describe("Sort dialog: numbers and moves", () => {
  const fiveLevels: Array<any> = [{ field: "product", direction: "asc" }, { field: "category", direction: "desc" }, { field: "price", direction: "asc" },
    { field: "discontinued", direction: "desc" }, { field: "code", direction: "asc" }];
  const fiveColumns = productColumns.concat([{ name: "code", title: "Code", cellType: "text" }]);
  test("five rows are numbered 1-5; a row moved to position 1 keeps its direction and gains Default, the old row 1 keeps its own and loses Default, and the labels follow", () => {
    const matrix = createMatrix({ maxSortLevel: 5, columns: fiveColumns });
    matrix.sort(fiveLevels);
    const open = openDialog(matrix);
    expect([0, 1, 2, 3, 4].map((index: number): any => numberOf(open, index)), "#1").toEqual([1, 2, 3, 4, 5]);
    moveRow(open, 2, 0);
    expect(rowsOf(open).map((row: Array<any>): Array<string> => [row[0], row[1]]), "#2: no row shows an empty dropdown").toEqual([["Price", "Low - High"], ["Product", "Alphabet, A - Z"],
      ["Category", "Alphabet, Z - A"], ["Discontinued", "Alphabet, Z - A"], ["Code", "Alphabet, A - Z"]]);
    expect([0, 1, 2, 3, 4].map((index: number): any => numberOf(open, index)), "#3: the numbers by position").toEqual([1, 2, 3, 4, 5]);
    expect([titlesOf(directionOf(open, 0)), titlesOf(directionOf(open, 1))], "#4: Default follows the position")
      .toEqual([["Default", "High - Low", "Low - High"], ["Alphabet, A - Z", "Alphabet, Z - A"]]);
    expect([labelOf(fieldOf(open, 0)), labelOf(fieldOf(open, 1)), labelOf(directionOf(open, 1))], "#5: the labels by position").toEqual(["Sort field", "Sort field 2", "Sort order 2"]);
    expect([0, 1, 4].map((index: number): string => rowAction(open, index, "drag-drop").ariaLabel), "#6").toEqual(["Move sort level 1", "Move sort level 2", "Move sort level 5"]);
    expect([1, 4].map((index: number): string => rowAction(open, index, "remove-row").ariaLabel), "#7").toEqual(["Remove sort level 2", "Remove sort level 5"]);
    expect(open.dialog.getCriteria().map((item: any): string => item.field), "#8").toEqual(["price", "product", "category", "discontinued", "code"]);
    removeRow(open, 1);
    expect(rowsOf(open).map((row: Array<any>): Array<string> => [row[0], row[1]]), "#9: the row after a removed row keeps its direction").toEqual([["Price", "Low - High"],
      ["Category", "Alphabet, Z - A"], ["Discontinued", "Alphabet, Z - A"], ["Code", "Alphabet, A - Z"]]);
    expect(titlesOf(directionOf(open, 1)), "#10").toEqual(["Alphabet, A - Z", "Alphabet, Z - A"]);
  });
  test("a move, then Apply, sorts in the new order; a move and a move back applies nothing", () => {
    const matrix = createMatrix();
    matrix.sort([{ field: "product", direction: "desc" }, { field: "category", direction: "asc" }]);
    const sortByUser = vi.spyOn(matrix.paging, "sortByUser");
    let open = openDialog(matrix);
    moveRow(open, 0, 1);
    expect(open.levels.value.map((item: any): string => item.field), "#0").toEqual(["category", "product"]);
    pressOnHandle(open, 1, "ArrowUp");
    apply(open.popup);
    expect(sortByUser, "#1: a move and a move back").not.toHaveBeenCalled();
    open = openDialog(matrix);
    moveRow(open, 1, 0);
    expect(open.levels.value.map((item: any): any => [item.number, item.field, item.direction]), "#2: the matrix value holds the draft").toEqual([[1, "category", "asc"], [2, "product", "desc"]]);
    apply(open.popup);
    expect(sortOf(matrix), "#3").toEqual([{ field: "category", direction: "asc" }, { field: "product", direction: "desc" }]);
    expect(columnValues(matrix, "product"), "#4").toEqual(["a", "c", "b"]);
    sortByUser.mockRestore();
  });
  test("the field lists leave out the other rows' fields after a move, an add and a removal", () => {
    const matrix = createMatrix();
    matrix.sort([{ field: "product", direction: "asc" }, { field: "category", direction: "desc" }]);
    const open = openDialog(matrix);
    moveRow(open, 1, 0);
    expect([titlesOf(fieldOf(open, 0)), titlesOf(fieldOf(open, 1))], "#1: a move").toEqual([["Category", "Price", "Discontinued"], ["Product", "Price", "Discontinued"]]);
    addNew(open.popup).action();
    expect([titlesOf(fieldOf(open, 0)), titlesOf(fieldOf(open, 1)), titlesOf(fieldOf(open, 2))], "#2: an add")
      .toEqual([["Category", "Discontinued"], ["Product", "Discontinued"], ["Price", "Discontinued"]]);
    removeRow(open, 1);
    expect([titlesOf(fieldOf(open, 0)), titlesOf(fieldOf(open, 1))], "#3: a removal").toEqual([["Product", "Category", "Discontinued"], ["Product", "Price", "Discontinued"]]);
  });
  test("row 1 has no remove button: on opening, after a move, a removal and an add, and with a single row", () => {
    const matrix = createMatrix();
    matrix.sort(threeLevels);
    const open = openDialog(matrix);
    expect(hasRemoveButtons(open), "#1: on opening").toEqual([false, true, true]);
    moveRow(open, 2, 0);
    expect(hasRemoveButtons(open), "#2: a keyboard move").toEqual([false, true, true]);
    expect(rowsOf(open).map((row: Array<any>): string => row[0]), "#3").toEqual(["Price", "Product", "Category"]);
    const table = open.levels.renderedTable;
    removeRow(open, 2);
    expect(hasRemoveButtons(open), "#4: a removal").toEqual([false, true]);
    removeRow(open, 1);
    expect([open.levels.rowCount, hasRemoveButtons(open)], "#5: a single row").toEqual([1, [false]]);
    expect(open.levels.renderedTable === table, "#6: the table and its remove column are kept").toBe(true);
    open.dialog.removeRow(0);
    expect(open.levels.rowCount, "#7: row 1 is not removed").toBe(1);
    addNew(open.popup).action();
    expect(hasRemoveButtons(open), "#8: an add").toEqual([false, true]);
    expect([numberOf(open, 0), numberOf(open, 1), rowAction(open, 0, "drag-drop").ariaLabel, labelOf(fieldOf(open, 0))], "#9").toEqual([1, 2, "Move sort level 1", "Sort field"]);
  });
  test("a mouse drop rebuilds the table: row 1 has no remove button, and the lists and labels follow the position", () => {
    const matrix = createMatrix();
    matrix.sort(threeLevels);
    const open = openDialog(matrix);
    const table = open.levels.renderedTable;
    open.levels.moveRowByIndex(2, 0);
    open.levels.clearOnDrop();
    expect(open.levels.renderedTable === table, "#1").toBe(false);
    expect(rowsOf(open), "#2").toEqual([["Price", "Low - High", false], ["Product", "Alphabet, A - Z", true], ["Category", "Alphabet, Z - A", true]]);
    expect([titlesOf(directionOf(open, 0)), titlesOf(directionOf(open, 1))], "#3").toEqual([["Default", "High - Low", "Low - High"], ["Alphabet, A - Z", "Alphabet, Z - A"]]);
    expect([rowAction(open, 0, "drag-drop").ariaLabel, rowAction(open, 2, "remove-row").ariaLabel], "#4").toEqual(["Move sort level 1", "Remove sort level 3"]);
  });
  test("Add New is disabled at maxSortLevel rows and with no free field, and enabled again after a removal", () => {
    const matrix = createMatrix({ maxSortLevel: 2 });
    matrix.sort([{ field: "product", direction: "asc" }]);
    let open = openDialog(matrix);
    addNew(open.popup).action();
    expect([open.levels.rowCount, addNew(open.popup).enabled], "#1: maxSortLevel rows").toEqual([2, false]);
    addNew(open.popup).action();
    expect(open.levels.rowCount, "#2: a disabled Add New adds nothing").toBe(2);
    removeRow(open, 1);
    expect(addNew(open.popup).enabled, "#3: enabled after a removal").toBe(true);
    open.popup.clickClose();
    matrix.maxSortLevel = 10;
    matrix.sort([{ field: "product" }, { field: "category" }, { field: "price" }, { field: "discontinued" }]);
    open = openDialog(matrix);
    expect(addNew(open.popup).enabled, "#4: no free field").toBe(false);
    removeRow(open, 1);
    expect(addNew(open.popup).enabled, "#5").toBe(true);
  });
  test("ArrowUp and ArrowDown on a handle move the level, not past the first or the last row", () => {
    const matrix = createMatrix();
    matrix.sort(threeLevels);
    const open = openDialog(matrix);
    const fields = (): Array<string> => open.levels.value.map((item: any): string => item.field);
    expect(pressOnHandle(open, 0, "ArrowUp"), "#1: the first row").toBe(false);
    expect(pressOnHandle(open, 2, "ArrowDown"), "#2: the last row").toBe(false);
    expect(fields(), "#3").toEqual(["product", "category", "price"]);
    expect(pressOnHandle(open, 1, "ArrowDown"), "#4").toBe(true);
    expect(fields(), "#5").toEqual(["product", "price", "category"]);
    expect(pressOnHandle(open, 1, "ArrowUp"), "#6").toBe(true);
    expect([fields(), rowsOf(open).map((row: Array<any>): string => row[1])], "#7: a row keeps its direction")
      .toEqual([["price", "product", "category"], ["Low - High", "Alphabet, A - Z", "Alphabet, Z - A"]]);
    expect(titlesOf(directionOf(open, 0)), "#8").toEqual(["Default", "High - Low", "Low - High"]);
    expect(sortOf(matrix), "#9: a move is a draft change").toEqual(threeLevels);
  });
});

describe("Sort dialog: the bar's rules", () => {
  const levelSuffix = (index: number): string => index === 0 ? "" : "-" + (index + 1);
  const levelAction = (q: QuestionRecordsModel, name: string, index: number): Action =>
    barAction(q, "sv-sort-level" + levelSuffix(index)).data.getActionById("sv-sort-" + name + levelSuffix(index));
  function pickInBar(q: QuestionRecordsModel, name: string, index: number, title: string): void {
    const list = <ListModel>levelAction(q, name, index).data;
    list.onItemClick(list.actions.filter((item: Action): boolean => item.title === title)[0]);
  }
  test("the same steps through the bar and through the dialog with Apply end in the same sort", () => {
    const steps: Array<{ name: string, bar: (q: QuestionRecordsModel) => void, dialog: (open: IOpenDialog) => void }> = [
      { name: "change a direction", bar: q => pickInBar(q, "direction", 1, "Alphabet, A - Z"), dialog: open => pick(directionOf(open, 1), "Alphabet, A - Z") },
      { name: "change a field", bar: q => pickInBar(q, "field", 1, "Discontinued"), dialog: open => pick(fieldOf(open, 1), "Discontinued") },
      { name: "change the first field", bar: q => pickInBar(q, "field", 0, "Discontinued"), dialog: open => pick(fieldOf(open, 0), "Discontinued") },
      { name: "add a level", bar: q => barAction(q, "sv-sort-add").action(), dialog: open => addNew(open.popup).action() },
      { name: "remove a level", bar: q => levelAction(q, "remove", 1).action(), dialog: open => removeRow(open, 1) },
      { name: "Default on the first level", bar: q => pickInBar(q, "direction", 0, "Default"), dialog: open => pick(directionOf(open, 0), "Default") }
    ];
    steps.forEach((step): void => {
      const viaBar = createMatrix();
      viaBar.sort(threeLevels);
      step.bar(viaBar);
      expect(sortOf(viaBar), step.name + ": the step changes the sort").not.toEqual(threeLevels);
      const viaDialog = createMatrix();
      viaDialog.sort(threeLevels);
      const open = openDialog(viaDialog);
      step.dialog(open);
      apply(open.popup);
      expect(sortOf(viaDialog), step.name).toEqual(sortOf(viaBar));
    });
  });
});

describe("Sort dialog: Delete and Backspace", () => {
  const press = (question: QuestionDropdownModel, keyCode: number): void => {
    question.dropdownListModel.keyHandler(<any>{ keyCode: keyCode, which: keyCode, preventDefault: () => { }, stopPropagation: () => { } });
  };
  test("they clear no dropdown of a row: a row keeps its field and direction, and Apply sorts by every row", () => {
    const matrix = createMatrix();
    matrix.sort(threeLevels);
    const open = openDialog(matrix);
    const rows = rowsOf(open);
    [46, 8].forEach((keyCode: number): void => {
      press(directionOf(open, 1), keyCode);
      press(directionOf(open, 0), keyCode);
      press(fieldOf(open, 2), keyCode);
      expect(rowsOf(open), "#1: key " + keyCode).toEqual(rows);
    });
    apply(open.popup);
    expect(sortOf(matrix), "#2").toEqual(threeLevels);
  });
  test("Add New stays disabled after Delete on a Default row", () => {
    const matrix = createMatrix();
    const open = openDialog(matrix);
    press(directionOf(open, 0), 46);
    expect([rowsOf(open), addNew(open.popup).enabled], "#1").toEqual([[["Product", "Default", false]], false]);
  });
});

describe("Sort dialog: the dialog's survey", () => {
  test("it is not mobile at the dialog's width while the outer survey is not, and follows the outer survey's isMobile", () => {
    const matrix = createMatrix();
    matrix.sort(threeLevels);
    const open = openDialog(matrix);
    expect([matrix.survey.isMobile, open.survey.isMobile, open.levels.isMobile], "#1").toEqual([false, false, false]);
    expect(open.survey.themeVariables["--sd-mobile-width"], "#2: its own width never makes it mobile").toBe("0px");
    expect(!!rowAction(open, 0, "drag-drop"), "#3: the handle shows").toBe(true);
    (<SurveyModel>matrix.survey).setIsMobile(true);
    expect([open.survey.isMobile, open.levels.isMobile], "#4").toEqual([true, true]);
    (<SurveyModel>matrix.survey).setIsMobile(false);
    expect(open.survey.isMobile, "#5").toBe(false);
  });
  test("it takes the outer survey's theme: its root has no theme root class and its box-shadow resets inherit", () => {
    const matrix = createMatrix();
    matrix.survey.applyTheme({ cssVariables: { "--sjs2-border-effect-component-formbox-default": "inset 0 0 0 2px red" } });
    const open = openDialog(matrix);
    const rootCss = open.survey.getRootCss();
    expect([rootCss.indexOf("sd-root-modern") > -1, rootCss.indexOf("sd-theme-root") > -1, rootCss.indexOf("sjs-theme-overrides") > -1], "#1").toEqual([true, false, false]);
    const variables = open.survey.themeVariables;
    const resets = Object.keys(variables).filter((name: string): boolean => name.slice(-6) === "-reset");
    expect([resets.length, resets.every((name: string): boolean => variables[name] === "inherit")], "#2").toEqual([4, true]);
    expect(Object.keys(variables).length, "#3: nothing else is set on its root").toBe(5);
    expect(open.survey.css.matrixdynamic.row, "#4: the rows have the dialog's class, its drag shortcut too").toBe("sd-table__row sd-sort-dialog__row");
    expect(matrix.survey.getRootCss().indexOf("sd-theme-root") > -1, "#5: the outer survey keeps its theme root").toBe(true);
  });
});

describe("Sort dialog: closing without Apply", () => {
  test("the close button and Esc drop the draft; the bar, headers and rows keep the old sort", () => {
    const matrix = createMatrix();
    matrix.sort([{ field: "product", direction: "asc" }]);
    let open = openDialog(matrix);
    pick(directionOf(open, 0), "Alphabet, Z - A");
    addNew(open.popup).action();
    pick(directionOf(open, 1), "Alphabet, A - Z");
    expect(sortOf(matrix), "#1: a draft change writes nothing").toEqual([{ field: "product", direction: "asc" }]);
    open.popup.clickClose();
    expect([open.popup.isVisible, sortOf(matrix)], "#2: the close button").toEqual([false, [{ field: "product", direction: "asc" }]]);
    expect(columnValues(matrix, "product"), "#3").toEqual(["a", "b", "c"]);
    const header = matrix.renderedTable.headerRow.cells.filter((cell: any): boolean => !!cell.column && cell.column.name === "product")[0];
    expect(header.sortDirection, "#4").toBe("asc");
    expect(barAction(matrix, "sv-sort-level").data.getActionById("sv-sort-direction").title, "#5").toBe("Alphabet, A - Z");
    open = openDialog(matrix);
    expect(rowsOf(open), "#6: the next open starts from the sort").toEqual([["Product", "Alphabet, A - Z", false]]);
    pick(directionOf(open, 0), "Default");
    open.popup.onKeyDown({ key: "Escape", preventDefault: () => { }, stopPropagation: () => { } });
    expect([open.popup.isVisible, sortOf(matrix)], "#7: Esc").toEqual([false, [{ field: "product", direction: "asc" }]]);
  });
});

describe("Sort dialog: validation", () => {
  test("Apply that would leave an empty required cell is refused, and the dialog closes", () => {
    const matrix = createMatrix({ pageSize: 2, columns: productColumns.map((column: any): any =>
      column.name === "product" ? Object.assign({ isRequired: true }, column) : column) });
    matrix.value = [{ price: 1 }, { product: "x", price: 2 }, { product: "y", price: 3 }];
    matrix.visibleRows;
    const open = openDialog(matrix);
    pick(fieldOf(open, 0), "Price");
    pick(directionOf(open, 0), "Low - High");
    apply(open.popup);
    expect([sortOf(matrix), open.popup.isVisible], "#1").toEqual([[], false]);
    expect(barAction(matrix, "sv-sort-level").data.getActionById("sv-sort-direction").title, "#2: the bar keeps the old sort").toBe("Default");
  });
  test("an asynchronous validator: the sort applies when it passes; Apply is disabled while it runs", () => {
    const results: Array<(res: any) => void> = [];
    FunctionFactory.Instance.register("sortDialogAsyncFunc", function (this: any) { results.push(this.returnResult); return false; }, true);
    try {
      const matrix = createMatrix({ pageSize: 2, columns: productColumns.map((column: any): any =>
        column.name === "product" ? Object.assign({ validators: [{ type: "expression", expression: "sortDialogAsyncFunc({row.product}) = 1" }] }, column) : column) });
      matrix.visibleRows;
      let open = openDialog(matrix);
      pick(fieldOf(open, 0), "Price");
      pick(directionOf(open, 0), "High - Low");
      apply(open.popup);
      expect([matrix.isPageMovePending, open.popup.isVisible, sortOf(matrix)], "#1: waits, closed").toEqual([true, false, []]);
      open = openDialog(matrix);
      expect([open.dialog.canApply, footerAction(open.popup, "apply").enabled], "#2: Apply is disabled").toEqual([false, false]);
      results.forEach(setResult => setResult(1));
      expect(sortOf(matrix), "#3").toEqual([{ field: "price", direction: "desc" }]);
      expect(footerAction(open.popup, "apply").enabled, "#4").toBe(true);
    } finally {
      FunctionFactory.Instance.unregister("sortDialogAsyncFunc");
    }
  });
});

describe("Sort dialog: the object", () => {
  test("closing the dialog disposes its model and its survey", () => {
    const matrix = createMatrix();
    matrix.sort(threeLevels);
    const open = openDialog(matrix);
    const field = fieldOf(open, 1);
    open.popup.clickClose();
    expect([open.dialog.isDisposed, open.survey.isDisposed, open.levels.isDisposed, field.isDisposed], "#1").toEqual([true, true, true, true]);
    expect(openDialog(matrix).dialog === open.dialog, "#2: a new draft on the next open").toBe(false);
  });
  test("a removed row leaves the matrix: its cells are disposed", () => {
    const matrix = createMatrix();
    matrix.sort(threeLevels);
    const open = openDialog(matrix);
    const field = fieldOf(open, 1);
    removeRow(open, 1);
    expect([field.isDisposed, open.levels.visibleRows.length, open.levels.value.length], "#1").toEqual([true, 2, 2]);
  });
  test("disposing the question while the dialog is open closes it and does not throw", () => {
    const matrix = createMatrix();
    matrix.sort(threeLevels);
    const open = openDialog(matrix);
    expect(() => matrix.dispose(), "#1").not.toThrow();
    expect([open.dialog.isDisposed, open.survey.isDisposed, open.popup.isVisible], "#2").toEqual([true, true, false]);
  });
  test("\"...\" with no renderer to show a dialog does nothing", () => {
    const matrix = createMatrix();
    settings.showDialog = undefined;
    expect(() => moreOf(matrix).action(), "#1").not.toThrow();
  });
});

describe("Sort dialog: the locale", () => {
  const testLocale = "sort-dialog-test";
  afterEach(() => { delete surveyLocalization.locales[testLocale]; });
  test("the dialog's texts follow a locale change while it is open", () => {
    surveyLocalization.locales[testLocale] = { sortByText: "Order", sortDefaultText: "Stored", sortAddNewText: "New level",
      modalApplyButtonText: "Use", sortAZText: "A first", sortMoreAriaLabel: "All levels", sortMoveLevelAriaLabel: "Drag {0}", sortLevelFieldAriaLabel: "Key {0}" };
    const matrix = createMatrix();
    matrix.sort([{ field: "product", direction: "asc" }]);
    const open = openDialog(matrix);
    const { popup } = open;
    addNew(popup).action();
    matrix.survey.locale = testLocale;
    expect([popup.title, addNew(popup).title, footerAction(popup, "apply").title, moreOf(matrix).title, moreOf(matrix).ariaLabel], "#1")
      .toEqual(["Order", "New level", "Use", "All levels", "All levels"]);
    expect(rowsOf(open), "#2").toEqual([["Product", "A first", false], ["Category", "A first", true]]);
    expect(titlesOf(directionOf(open, 0))[0], "#3").toBe("Stored");
    expect(titlesOf(directionOf(open, 1)), "#3a: a later row's new list has no Default").toEqual(["A first", "Alphabet, Z - A"]);
    expect([open.survey.locale, rowAction(open, 1, "drag-drop").ariaLabel, labelOf(fieldOf(open, 1))], "#4: the matrix's texts").toEqual([testLocale, "Drag 2", "Key 2"]);
    matrix.survey.locale = "";
    expect([popup.title, open.survey.locale, rowAction(open, 1, "drag-drop").ariaLabel], "#5").toEqual(["Sort by", "", "Move sort level 2"]);
  });
});
describe("Sort dialog: the fields of the detail panel", () => {
  test("the dialog offers the detail fields after the columns, and Apply sorts by them", () => {
    const matrix = createMatrix({ maxSortLevel: 2, columns: [{ name: "product", title: "Product", cellType: "text" }], detailPanelMode: "underRow",
      detailElements: [{ type: "text", name: "qty", title: "Quantity", inputType: "number" }] });
    (<SurveyModel>matrix.survey).data = { matrix: [{ product: "b", qty: 5 }, { product: "a", qty: 30 }, { product: "c", qty: 10 }] };
    matrix.sort([{ field: "product", direction: "asc" }, { field: "qty", direction: "asc" }]);
    const open = openDialog(matrix);
    expect(titlesOf(fieldOf(open, 1)), "#1: the second row").toEqual(["Quantity"]);
    expect(titlesOf(directionOf(open, 1)), "#2: its type's directions").toEqual(["High - Low", "Low - High"]);
    pick(directionOf(open, 1), "High - Low");
    moveRow(open, 1, 0);
    removeRow(open, 1);
    apply(open.popup);
    expect(sortOf(matrix), "#3").toEqual([{ field: "qty", direction: "desc" }]);
    expect(columnValues(matrix, "product"), "#4").toEqual(["a", "c", "b"]);
  });
});
