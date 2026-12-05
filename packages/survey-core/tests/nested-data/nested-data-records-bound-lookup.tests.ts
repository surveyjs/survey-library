import { describe, test, expect, vi } from "vitest";
import { SurveyModel } from "../../src/survey";
import { Question } from "../../src/question";
import { PanelModel } from "../../src/panel";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { QuestionMatrixDynamicModel } from "../../src/question_matrixdynamic";
import { QuestionRecordItemGetterContext } from "../../src/question_records";
import { SurveyRootDataScope } from "../../src/nested-data/survey-root-data-scope";
import "../../src/question_text";
import "../../src/question_expression";

// A records question's row or panel that does not find a name in its own keys asks the questions bound to the same
// value (getValueFromBindedQuestions). These pin which questions it asks and in what order, and count the steps
// a record read as a value (a record with no row or panel) used to make for nothing.

const names = (qs: Array<Question>): Array<string> => qs.map(q => q.name + (!!q.parent ? "@" + q.parent.name : ""));
// Every question that holds the question's value, the question included: the value scope answers.
const sharers = (q: Question): Array<string> => names((<any>q.getValueScope()).getQuestionsSharingValue(q));
// The questions a row's or a panel's expression falls back to: the other questions bound to the records' value.
const boundTo = (item: any): Array<string> => names((<any>item.getValueGetterContext()).getQuestionsBySameValueNames());

describe("the questions bound to a records question's value, in the order its rows ask them", () => {
  test("at the root: two questions on one value name, and a matrix with a dynamic panel bound to another", () => {
    const survey = new SurveyModel({ pages: [
      { name: "p1", elements: [
        { type: "text", name: "r1", valueName: "v" },
        { type: "matrixdynamic", name: "orders", rowCount: 1, columns: [{ name: "qty", cellType: "text" }] }] },
      { name: "p2", elements: [
        { type: "text", name: "r2", valueName: "v" },
        { type: "paneldynamic", name: "ordersPanel", valueName: "orders", templateElements: [{ type: "text", name: "qty" }] },
        { type: "paneldynamic", name: "ordersPanel2", valueName: "orders", templateElements: [{ type: "text", name: "qty" }] }] }] });
    const q = (name: string): Question => survey.getQuestionByName(name);
    expect(sharers(q("r1")), "r1").toEqual(["r1@p1", "r2@p2"]);
    expect(sharers(q("orders")), "the matrix").toEqual(["orders@p1", "ordersPanel@p2", "ordersPanel2@p2"]);
    expect(sharers(q("ordersPanel")), "the dynamic panel").toEqual(["orders@p1", "ordersPanel@p2", "ordersPanel2@p2"]);
    const matrix = <QuestionMatrixDynamicModel>q("orders");
    expect(boundTo(matrix.visibleRows[0]), "the matrix's row").toEqual(["ordersPanel@p2", "ordersPanel2@p2"]);
    survey.data = { orders: [{ qty: 1 }] };
    const panel = (<QuestionPanelDynamicModel>q("ordersPanel")).panels[0];
    // A page is no panel (isPanel): the survey answers, in document order.
    expect(boundTo(panel.getQuestionByName("qty").data), "the dynamic panel's record").toEqual(["orders@p1", "ordersPanel2@p2"]);
  });
  test("inside a nesting container: the container's questions on the key, not the root's on the same key", () => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [
      { type: "text", name: "r1", valueName: "v" },
      { type: "paneldynamic", name: "rootOrders", valueName: "orders", templateElements: [{ type: "text", name: "qty" }] },
      { type: "panel", name: "box", valueName: "box", elements: [
        { type: "text", name: "c1", valueName: "v" },
        { type: "panel", name: "inner", elements: [
          { type: "matrixdynamic", name: "orders", rowCount: 1, columns: [{ name: "qty", cellType: "text" }] }] },
        { type: "text", name: "c2", valueName: "v" },
        { type: "paneldynamic", name: "boxOrders", valueName: "orders", templateElements: [{ type: "text", name: "qty" }] }] }] });
    const q = (name: string): Question => survey.getQuestionByName(name);
    expect(sharers(q("r1")), "the root's v").toEqual(["r1@page1"]);
    expect(sharers(q("box.c1")), "the container's v").toEqual(["c1@box", "c2@box"]);
    const matrix = <QuestionMatrixDynamicModel>q("box.orders");
    expect(sharers(matrix), "the container's orders").toEqual(["orders@inner", "boxOrders@box"]);
    expect(boundTo(matrix.visibleRows[0]), "the matrix's row asks the container's dynamic panel").toEqual(["boxOrders@box"]);
  });
  test("inside a dynamic panel's record: a record's question is looked up at the root", () => {
    const survey = new SurveyModel({ elements: [
      { type: "text", name: "m" },
      { type: "paneldynamic", name: "list", panelCount: 1, templateElements: [
        { type: "text", name: "d1", valueName: "x" },
        { type: "text", name: "d2", valueName: "x" },
        { type: "panel", name: "inner", elements: [
          { type: "matrixdynamic", name: "m", rowCount: 1, columns: [{ name: "qty", cellType: "text" }] }] },
        { type: "paneldynamic", name: "mp", valueName: "m", templateElements: [{ type: "text", name: "qty" }] }] }] });
    const item = (<QuestionPanelDynamicModel>survey.getQuestionByName("list")).panels[0];
    expect(sharers(<Question>item.getQuestionByName("d1")), "a record's x is no root key").toEqual([]);
    const matrix = <QuestionMatrixDynamicModel>item.getQuestionByName("m");
    expect(sharers(matrix), "a record's m reads the root's m").toEqual(["m@page1"]);
    expect(boundTo(matrix.visibleRows[0]), "the matrix's row asks the root's m").toEqual(["m@page1"]);
    expect((<PanelModel>item).getQuestionsByValueName("m").map(q => q.name), "the record's panel").toEqual(["m", "mp"]);
  });
});

describe("a record read as a value asks the bound questions without the nested-data steps", () => {
  // A matrix with an expression column on one page and a dynamic panel bound to its value on another: the filter
  // computes total for each of the 100 records, most of them without a row, through the record read as a value.
  const filterOrders = (): { kept: Array<any>, matrix: QuestionMatrixDynamicModel, filter: () => void } => {
    const orders = Array.from({ length: 100 }, (_, i) => ({ id: i, qty: i % 7 + 1, price: 10 + i, status: i % 2 ? "open" : "shipped" }));
    const survey = new SurveyModel({ pages: [
      { elements: [{ type: "matrixdynamic", name: "orders", pageSize: 5, cellType: "text", columns: [
        { name: "id" }, { name: "qty" }, { name: "price" }, { name: "status" },
        { name: "total", cellType: "expression", expression: "{row.qty} * {row.price}" }] }] },
      { elements: [{ type: "paneldynamic", name: "ordersPanel", valueName: "orders", pageSize: 5,
        templateElements: [{ type: "text", name: "id" }, { type: "text", name: "qty" }, { type: "text", name: "price" }] }] }] });
    survey.data = { orders: orders };
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("orders");
    matrix.visibleRows;
    const kept = orders.filter(o => o.status === "open" && o.qty * o.price > 500);
    return { kept, matrix, filter: () => { matrix.filterExpression = "{status} = 'open' and {total} > 500"; } };
  };
  const count = (proto: any, method: string, callback: () => void, isCounted: (self: any) => boolean = () => true): number => {
    let res = 0;
    const original = proto[method];
    const spy = vi.spyOn(proto, method).mockImplementation(function (this: any, ...args: Array<any>): any {
      if (isCounted(this)) res++;
      return original.apply(this, args);
    });
    try {
      callback();
      return res;
    } finally {
      spy.mockRestore();
    }
  };
  const expectFiltered = (kept: Array<any>, matrix: QuestionMatrixDynamicModel): void => {
    expect(matrix.pageCount, "the filtered pages").toBe(Math.ceil(kept.length / 5));
    expect(matrix.visibleRows[0].getValue("total"), "the first row's total").toBe(kept[0].qty * kept[0].price);
  };
  test("a record with no row or panel looks for no element of its own", () => {
    const { kept, matrix, filter } = filterOrders();
    // The finder's steps for a record read as a value: it holds no elements, so no key answers.
    const steps = count(QuestionRecordItemGetterContext.prototype, "findInnerContext", filter,
      (ctx: any) => ctx.item.getDataKeyIndex().elements.length === 0);
    expectFiltered(kept, matrix);
    expect(steps, "finder steps on records without elements").toBe(0);
  });
  test("the bound questions of a root records question come without a data path walk", () => {
    const { kept, matrix, filter } = filterOrders();
    const walks = count(SurveyRootDataScope.prototype, "getScopesByPath", filter);
    expectFiltered(kept, matrix);
    expect(walks, "data path walks").toBe(0);
  });
});
