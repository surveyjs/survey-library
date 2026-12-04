import { describe, test, expect, vi } from "vitest";
import { SurveyModel } from "../../src/survey";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { QuestionMatrixDynamicModel } from "../../src/question_matrixdynamic";
import { QuestionMatrixDropdownModel } from "../../src/question_matrixdropdown";
import { QuestionItemValueGetterContext } from "../../src/question";
import "../../src/question_text";
import "../../src/question_expression";

const orderColumns = (prefix: string, typeKey: string, discountFirst: boolean = false): Array<any> => {
  const field = (name: string, type: string, extra: any = {}): any => Object.assign({ name: name, [typeKey]: type }, extra);
  const total = field("total", "expression", { expression: "{" + prefix + ".qty} * {" + prefix + ".price}" });
  const discount = field("discount", "text", { visibleIf: "{" + prefix + ".total} > 1000" });
  const res = [field("qty", "text", { inputType: "number" }), field("price", "text", { inputType: "number" })];
  return res.concat(discountFirst ? [discount, total] : [total, discount]);
};
const ordersPanelPage = { name: "panelPage", elements: [{ type: "paneldynamic", name: "ordersPanel", valueName: "orders",
  templateElements: orderColumns("panel", "type") }] };
const orders = [{ qty: 2, price: 10 }, { qty: 20, price: 100 }, { qty: 3, price: 7 }];

// Counts the dynamic panel's panels built while the callback runs. The count is read before mockRestore(): restoring
// clears the recorded calls.
function countPanelsBuilt(callback: () => void): number {
  const spy = vi.spyOn(QuestionPanelDynamicModel.prototype, "createNewPanel");
  try {
    callback();
    return spy.mock.calls.length;
  } finally {
    spy.mockRestore();
  }
}

describe("a matrix row's cells find each other while the row builds them", () => {
  test("a dynamic matrix's expression cell reads the row's earlier cells, not the bound dynamic panel", () => {
    const survey = new SurveyModel({ pages: [
      { name: "matrixPage", elements: [{ type: "matrixdynamic", name: "orders", rowCount: 0, columns: orderColumns("row", "cellType") }] },
      ordersPanelPage] });
    survey.data = { orders: orders.map(o => Object.assign({}, o)) };
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("orders");
    expect(survey.currentPage.name).toBe("matrixPage");
    let rows: Array<any> = [];
    expect(countPanelsBuilt(() => { rows = matrix.visibleRows; })).toBe(0);
    expect(rows.map(r => r.getQuestionByColumnName("total").value)).toEqual([20, 2000, 21]);
  });
  test("a dropdown matrix's expression cell reads the row's earlier cells, not the questions bound to its value", () => {
    const survey = new SurveyModel({ pages: [
      { name: "matrixPage", elements: [{ type: "matrixdropdown", name: "orders", rows: ["a", "b"], columns: orderColumns("row", "cellType") }] },
      { name: "panelPage", elements: [{ type: "panel", name: "ordersPanel", valueName: "orders", elements: [
        { type: "panel", name: "a", elements: orderColumns("panel", "type") }] }] }] });
    survey.data = { orders: { a: { qty: 2, price: 10 }, b: { qty: 20, price: 100 } } };
    const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("orders");
    expect(survey.currentPage.name).toBe("matrixPage");
    // A bound panel builds nothing when it is asked, so the test counts the row's lookups that miss its own cells
    // and go to the questions bound to the same value.
    const spy = vi.spyOn(<any>QuestionItemValueGetterContext.prototype, "getValueFromBindedQuestions");
    let rows: Array<any> = [];
    let boundLookups: number;
    try {
      rows = matrix.visibleRows;
      boundLookups = spy.mock.calls.length;
    } finally {
      spy.mockRestore();
    }
    expect(boundLookups).toBe(0);
    expect(rows.map(r => r.getQuestionByColumnName("total").value)).toEqual([20, 2000]);
  });
  test("a cell's condition on a cell built after it is right once the row is built", () => {
    const survey = new SurveyModel({ pages: [
      { name: "matrixPage", elements: [{ type: "matrixdynamic", name: "orders", rowCount: 0, columns: orderColumns("row", "cellType", true) }] },
      ordersPanelPage] });
    survey.data = { orders: orders.map(o => Object.assign({}, o)) };
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("orders");
    const rows = matrix.visibleRows;
    expect(rows.map(r => r.getQuestionByColumnName("total").value)).toEqual([20, 2000, 21]);
    expect(rows.map(r => r.getQuestionByColumnName("discount").isVisible)).toEqual([false, true, false]);
  });
});
