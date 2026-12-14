import { describe, test, expect, vi } from "vitest";
import { SurveyModel } from "../../src/survey";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { QuestionMatrixDynamicModel } from "../../src/question_matrixdynamic";
import { QuestionMatrixDropdownModel } from "../../src/question_matrixdropdown";
import { PanelModel } from "../../src/panel";

/* A Dynamic Matrix inside a panel of a Dynamic Panel builds its rows when the panel is first rendered
   or when its rows are read, not when the panel loads its record. The data is the one the rows used to
   write at load: the hidden expression column is computed over the records without rows. */

const feesMatrix = (extra: any = {}): any => Object.assign({
  type: "matrixdynamic", name: "fees", rowCount: 1,
  columns: [
    { name: "amount", cellType: "text", inputType: "number" },
    { name: "fee_slot", cellType: "expression", visible: false, expression: "{panel.slot}" }
  ]
}, extra);
const createSurvey = (displayMode: string, matrix: any = feesMatrix()): SurveyModel => new SurveyModel({
  elements: [
    { type: "text", name: "outer" },
    { type: "paneldynamic", name: "members", displayMode: displayMode, templateElements: [{ type: "text", name: "slot" }, matrix] }
  ]
});
const membersData = (): any => ({ members: [
  { slot: "s1", fees: [{ amount: 1 }, { amount: 2 }] },
  { slot: "s2", fees: [{ amount: 3 }] },
  { slot: "s3", fees: [{ amount: 5 }] }
] });
const expectedData = (): any => ({ members: [
  { slot: "s1", fees: [{ amount: 1, fee_slot: "s1" }, { amount: 2, fee_slot: "s1" }] },
  { slot: "s2", fees: [{ amount: 3, fee_slot: "s2" }] },
  { slot: "s3", fees: [{ amount: 5, fee_slot: "s3" }] }
] });
const membersOf = (survey: SurveyModel): QuestionPanelDynamicModel => <QuestionPanelDynamicModel>survey.getQuestionByName("members");
const matrixOf = (panel: PanelModel, name: string = "fees"): QuestionMatrixDynamicModel => <QuestionMatrixDynamicModel>panel.getQuestionByName(name);
const hasRows = (matrix: any): boolean => !!matrix.generatedVisibleRows;
const rowsBuilt = (survey: SurveyModel): Array<boolean> => membersOf(survey).panels.map((panel: PanelModel): boolean => hasRows(matrixOf(panel)));

describe("A Dynamic Matrix in a panel of a Dynamic Panel builds its rows on the panel's first render", () => {
  test("tab mode: a tab not rendered has no rows and no values computed by them until it is rendered", () => {
    const survey = createSurvey("tab");
    survey.data = membersData();
    const question = membersOf(survey);
    expect(question.panels.map((panel: PanelModel): boolean => panel.wasRendered), "#1: the first tab is rendered").toEqual([true, false, false]);
    expect(rowsBuilt(survey), "#2: rows of the first tab only").toEqual([true, false, false]);
    expect(survey.data, "#3: after the data assignment").toEqual({ members: [
      { slot: "s1", fees: [{ amount: 1, fee_slot: "s1" }, { amount: 2, fee_slot: "s1" }] },
      { slot: "s2", fees: [{ amount: 3 }] },
      { slot: "s3", fees: [{ amount: 5 }] }
    ] });
    question.currentPanel = question.panels[1];
    expect(rowsBuilt(survey), "#4: the tab switch renders the second panel").toEqual([true, true, false]);
    expect(survey.data.members[1], "#5: the second tab's rows write their expression cells").toEqual({ slot: "s2", fees: [{ amount: 3, fee_slot: "s2" }] });
    question.currentPanel = question.panels[2];
    expect(rowsBuilt(survey), "#6: the third tab").toEqual([true, true, true]);
    expect(survey.data, "#7: after the third tab").toEqual(expectedData());
    survey.doComplete();
    expect(survey.data, "#8: after completion: the hidden expression column is cleared").toEqual(membersData());
  });
  test("the panel's first render or a read of the rows builds them", () => {
    const survey = createSurvey("tab");
    survey.data = membersData();
    const question = membersOf(survey);
    question.panels[1].onFirstRendering();
    expect(rowsBuilt(survey), "#1: panel.onFirstRendering").toEqual([true, true, false]);
    const matrix = matrixOf(question.panels[2]);
    expect(matrix.visibleRows.length, "#2: visibleRows builds the rows").toBe(1);
    expect(matrix.visibleRows[0].cells[1].question.value, "#3: the expression cell").toBe("s3");
    expect(survey.data, "#4").toEqual(expectedData());
  });
  test("the completion validates the matrices of the tabs not rendered", () => {
    const survey = createSurvey("tab", { type: "matrixdynamic", name: "fees", rowCount: 1,
      columns: [{ name: "amount", cellType: "text", isRequired: true }, { name: "fee_slot", cellType: "expression", visible: false, expression: "{panel.slot}" }] });
    survey.data = { members: [{ slot: "s1", fees: [{ amount: 1 }] }, { slot: "s2", fees: [{ amount: "" }] }] };
    const question = membersOf(survey);
    expect(rowsBuilt(survey), "#1").toEqual([true, false]);
    expect(survey.tryComplete(), "#2: the empty cell of the second tab is required").toBe(false);
    expect(question.currentPanel, "#3: the tab with the error is selected").toBe(question.panels[1]);
    expect(matrixOf(question.panels[1]).visibleRows[0].cells[0].question.errors.length, "#4").toBe(1);
    expect(survey.data, "#5").toEqual({ members: [{ slot: "s1", fees: [{ amount: 1, fee_slot: "s1" }] }, { slot: "s2", fees: [{ amount: "", fee_slot: "s2" }] }] });
  });
  test("a matrix of a tab not rendered that a condition hides is cleared and stays cleared (clearInvisibleValues: onHidden)", () => {
    const survey = new SurveyModel({ clearInvisibleValues: "onHidden", elements: [
      { type: "paneldynamic", name: "members", displayMode: "tab", templateElements: [{ type: "text", name: "slot" }, feesMatrix({ visibleIf: "{panel.slot} != 'hide'" })] }
    ] });
    survey.data = membersData();
    const question = membersOf(survey);
    question.panels[1].getQuestionByName("slot").value = "hide";
    expect(hasRows(matrixOf(question.panels[1])), "#1: no rows").toBe(false);
    expect(survey.data.members[1], "#2: the matrix value is cleared").toEqual({ slot: "hide" });
    survey.doComplete();
    expect(survey.data.members[1], "#3: after completion").toEqual({ slot: "hide" });
  });
  test("an empty record: the rows the first render builds store rowCount records with their expression cells", () => {
    const survey = createSurvey("tab");
    survey.data = { members: [{ slot: "s1", fees: [{ amount: 1 }] }, { slot: "s2" }] };
    const question = membersOf(survey);
    expect(rowsBuilt(survey), "#1").toEqual([true, false]);
    expect(survey.data.members[1], "#2: nothing before the render").toEqual({ slot: "s2" });
    question.currentPanel = question.panels[1];
    expect(survey.data.members[1], "#3").toEqual({ slot: "s2", fees: [{ fee_slot: "s2" }] });
  });
  test("a matrix without expression columns and an empty record: the first render stores the minRowCount record", () => {
    const survey = createSurvey("tab", { type: "matrixdynamic", name: "fees", rowCount: 1, minRowCount: 1, columns: [{ name: "amount" }] });
    survey.data = { members: [{ slot: "s1", fees: [{ amount: 1 }] }, { slot: "s2" }] };
    const question = membersOf(survey);
    expect(rowsBuilt(survey), "#1").toEqual([true, false]);
    expect(survey.data, "#2").toEqual({ members: [{ slot: "s1", fees: [{ amount: 1 }] }, { slot: "s2" }] });
    question.currentPanel = question.panels[1];
    expect(rowsBuilt(survey), "#3").toEqual([true, true]);
    expect(survey.data, "#4").toEqual({ members: [{ slot: "s1", fees: [{ amount: 1 }] }, { slot: "s2", fees: [{}] }] });
  });
  test("cell defaults of a tab not rendered are written when the tab is rendered", () => {
    const survey = createSurvey("tab", { type: "matrixdynamic", name: "fees", rowCount: 1,
      columns: [{ name: "amount", cellType: "text", defaultValue: 3 }, { name: "note", cellType: "text", defaultValueExpression: "{panel.slot} + '!'" }] });
    survey.data = { members: [{ slot: "s1", fees: [{ amount: 1 }] }, { slot: "s2" }] };
    const question = membersOf(survey);
    expect(survey.data, "#1").toEqual({ members: [{ slot: "s1", fees: [{ amount: 1, note: "s1!" }] }, { slot: "s2" }] });
    question.currentPanel = question.panels[1];
    expect(survey.data, "#2").toEqual({ members: [{ slot: "s1", fees: [{ amount: 1, note: "s1!" }] }, { slot: "s2", fees: [{ amount: 3, note: "s2!" }] }] });
  });
  test("list mode renders every visible panel: every matrix has rows", () => {
    const survey = createSurvey("list");
    survey.data = membersData();
    expect(rowsBuilt(survey), "#1").toEqual([true, true, true]);
    expect(survey.data, "#2").toEqual(expectedData());
    survey.doComplete();
    expect(survey.data, "#3: after completion: the hidden expression column is cleared").toEqual(membersData());
  });
  test("applyTheme builds no deferred rows and reaches the questions and cells that exist", () => {
    const survey = createSurvey("tab");
    survey.data = membersData();
    const question = membersOf(survey);
    const reached: Array<string> = [];
    const spy = (q: any, label: string): void => { q.themeChanged = (): void => { reached.push(label); }; };
    spy(question.panels[0].getQuestionByName("slot"), "slot 1");
    spy(question.panels[1].getQuestionByName("slot"), "slot 2");
    spy(matrixOf(question.panels[0]).visibleRows[0].cells[0].question, "amount 1");
    survey.applyTheme({ cssVariables: {} });
    expect(rowsBuilt(survey), "#1: the tabs not rendered have no rows").toEqual([true, false, false]);
    expect(reached.sort(), "#2").toEqual(["amount 1", "slot 1", "slot 2"]);
  });
  test("listing the nested questions builds no deferred rows, as it builds no panel of a nested dynamic panel", () => {
    const survey = createSurvey("tab");
    survey.data = membersData();
    const spy = vi.spyOn(<any>survey, "runConditionsCore");
    const names = survey.getAllQuestions(false, false, true).map((q: any): string => q.name);
    expect(spy.mock.calls.length, "#1: nothing is written").toBe(0);
    spy.mockRestore();
    expect(rowsBuilt(survey), "#2").toEqual([true, false, false]);
    expect(names.filter((name: string): boolean => name === "amount").length, "#3: the cells of the rendered tab only").toBe(2);
    expect(membersOf(survey).getNestedQuestions().length, "#4: slot x 3, fees cells of the rendered tab").toBe(3 + 4);
  });
  test("removing the current tab renders its successor after the record has left: the successor writes to its own record", () => {
    const survey = createSurvey("tab");
    survey.data = membersData();
    const question = membersOf(survey);
    question.removePanel(0);
    expect(question.panels.length, "#1").toBe(2);
    expect(question.panelCount, "#2").toBe(2);
    expect(question.currentPanel, "#3").toBe(question.panels[0]);
    expect(rowsBuilt(survey), "#4: the successor is rendered").toEqual([true, false]);
    expect(survey.data, "#5").toEqual({ members: expectedData().members.slice(1, 2).concat([{ slot: "s3", fees: [{ amount: 5 }] }]) });
    question.currentPanel = question.panels[1];
    expect(survey.data, "#6").toEqual({ members: expectedData().members.slice(1) });
  });
  test("removing the current tab: a nested dynamic panel of the successor writes its panel to the successor's record", () => {
    const survey = createSurvey("tab", { type: "paneldynamic", name: "inner", panelCount: 1, templateElements: [{ type: "text", name: "x", defaultValue: 9 }] });
    survey.data = { members: [{ slot: "s1" }, { slot: "s2" }, { slot: "s3" }] };
    const question = membersOf(survey);
    question.removePanel(0);
    expect(question.panels.length, "#1").toBe(2);
    expect(survey.data, "#2").toEqual({ members: [{ slot: "s2", inner: [{ x: 9 }] }, { slot: "s3" }] });
  });
  test("a matrixdropdown in a panel keeps its build", () => {
    const survey = createSurvey("tab", { type: "matrixdropdown", name: "fees", rows: ["r1", "r2"],
      columns: [{ name: "amount", cellType: "text" }, { name: "fee_slot", cellType: "expression", visible: false, expression: "{panel.slot}" }] });
    survey.data = { members: [{ slot: "s1", fees: { r1: { amount: 1 } } }, { slot: "s2", fees: { r2: { amount: 2 } } }] };
    const question = membersOf(survey);
    const expected = { members: [
      { slot: "s1", fees: { r1: { amount: 1, fee_slot: "s1" }, r2: { fee_slot: "s1" } } },
      { slot: "s2", fees: { r1: { fee_slot: "s2" }, r2: { amount: 2, fee_slot: "s2" } } }
    ] };
    expect(survey.data, "#1: the rows are built at load").toEqual(expected);
    question.currentPanel = question.panels[1];
    expect((<QuestionMatrixDropdownModel>question.panels[1].getQuestionByName("fees")).visibleRows.length, "#2").toBe(2);
    expect(survey.data, "#3").toEqual(expected);
  });
  test("a Dynamic Matrix in a matrix detail panel builds its rows when it is read, as before", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "orders", rowCount: 0, detailPanelMode: "underRow",
      columns: [{ name: "slot", cellType: "text" }],
      detailElements: [feesMatrix()] }] });
    survey.data = { orders: [{ slot: "o1", fees: [{ amount: 1 }] }] };
    const orders = <QuestionMatrixDynamicModel>survey.getQuestionByName("orders");
    const row = orders.visibleRows[0];
    row.showDetailPanel();
    const fees = <QuestionMatrixDynamicModel>row.detailPanel.getQuestionByName("fees");
    expect(fees.visibleRows.length, "#1").toBe(1);
    expect(survey.data, "#2").toEqual({ orders: [{ slot: "o1", fees: [{ amount: 1 }] }] });
  });
});
