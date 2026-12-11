import { describe, test, expect, afterEach, vi } from "vitest";
import { SurveyModel } from "../../src/survey";
import { Question } from "../../src/question";
import { PanelModel } from "../../src/panel";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { QuestionMatrixDynamicModel } from "../../src/question_matrixdynamic";
import { ComponentCollection } from "../../src/question_custom";
import { DataKeysScope } from "../../src/nested-data/panel-data-scope";
import "../../src/question_text";
import "../../src/question_dropdown";

// Each issue with its path and the question that reports it, in the order setData() gives them.
function issues(survey: SurveyModel, data: any): Array<string> {
  return survey.setData(data).map(i => i.type + " " + i.path + " " + (!!i.question ? i.question.name : "-"));
}
// Two nesting panels, one inside the other: an unknown key at each depth.
const addressElements = [
  { type: "text", name: "street" },
  { type: "panel", name: "pGeo", valueName: "geo", elements: [{ type: "text", name: "lat" }] }
];

describe("records and composites report the unknown keys inside nesting panels", () => {
  afterEach(() => {
    ComponentCollection.Instance.clear();
  });
  test("a dynamic panel's record: its own keys first, then the nested keys in the record's order", () => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [{ type: "paneldynamic", name: "items", templateElements: [
      { type: "text", name: "title" },
      { type: "panel", name: "pAddr", valueName: "address", elements: addressElements }] }] });
    expect(issues(survey, { items: [
      { address: { foo: 1, geo: { lat: 1, bar: 2 }, street: "s" }, own: 3 },
      { title: "B", address: { geo: { baz: 4 }, qux: 5 } }
    ] })).toEqual([
      "unknownProperty items[0].own items",
      "unknownProperty items[0].address.foo items",
      "unknownProperty items[0].address.geo.bar items",
      "unknownProperty items[1].address.geo.baz items",
      "unknownProperty items[1].address.qux items"
    ]);
  });
  test("a matrix row with a detail panel: its own keys first, then the nested keys in the record's order", () => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [{ type: "matrixdynamic", name: "rows", rowCount: 0,
      detailPanelMode: "underRow", columns: [{ name: "col1", cellType: "text" }],
      detailElements: [{ type: "panel", name: "pAddr", valueName: "address", elements: addressElements }] }] });
    expect(issues(survey, { rows: [{ address: { foo: 1, geo: { bar: 2 } }, col1: "a", own: 3 }] })).toEqual([
      "unknownProperty rows[0].own rows",
      "unknownProperty rows[0].address.foo rows",
      "unknownProperty rows[0].address.geo.bar rows"
    ]);
  });
  test("a composite: the nested keys in the value's order, its own keys are not reported", () => {
    ComponentCollection.Instance.add({ name: "boxed", elementsJSON: [
      { type: "text", name: "top" },
      { type: "panel", name: "pAddr", valueName: "address", elements: addressElements }] });
    const survey = new SurveyModel({ elements: [{ type: "boxed", name: "c" }] });
    expect(issues(survey, { c: { address: { geo: { bar: 2, lat: 1 }, foo: 1 }, own: 3 } })).toEqual([
      "unknownProperty c.address.geo.bar c",
      "unknownProperty c.address.foo c"
    ]);
  });
});

describe("a record's panel nests where its template does not", () => {
  const json = { dataNesting: "auto", elements: [{ type: "paneldynamic", name: "items", panelCount: 1, templateElements: [
    { type: "panel", name: "p1", elements: [{ type: "dropdown", name: "kind", choices: [{ value: 1, text: "One" }] }] }] }] };
  const kindOf = (pd: QuestionPanelDynamicModel): Question => <Question>pd.panels[0].getQuestionByName("kind");
  test("the display value: the template's keys before, the built panel's after a valueName is set on it", () => {
    const survey = new SurveyModel(json);
    const pd = <QuestionPanelDynamicModel>survey.getQuestionByName("items");
    kindOf(pd).value = 1;
    expect(pd.getDisplayValue(false), "#1 before").toEqual([{ kind: "One" }]);
    (<PanelModel>pd.panels[0].getElementByName("p1")).valueName = "address";
    kindOf(pd).value = 1;
    expect(survey.data, "#2 the record nests, the old key stays").toEqual({ items: [{ kind: 1, address: { kind: 1 } }] });
    // With the panel's level the old key is no key of the record: the panel's question doesn't format it.
    expect(pd.getDisplayValue(false), "#3 after: the built panel formats its object").toEqual([{ kind: 1, address: { kind: "One" } }]);
    expect(pd.getDisplayValue(true), "#4 keys as text").toEqual([{ kind: 1, address: { kind: "One" } }]);
  });
});

describe("a question of a record nesting panel keeps its path in the record", () => {
  test("a matrix row's default value paths and a record loaded into a built row", () => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [{ type: "matrixdynamic", name: "rows", rowCount: 1,
      detailPanelMode: "underRow", columns: [{ name: "col1", cellType: "text", defaultValue: "c" }],
      detailElements: [{ type: "panel", name: "pAddr", valueName: "address", elements: [
        { type: "text", name: "street", defaultValue: "s" }, { type: "panel", name: "pGeo", valueName: "geo", elements: [
          { type: "text", name: "lat", defaultValue: "l" }] }] }] }] });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("rows");
    const row = matrix.visibleRows[0];
    row.showDetailPanel();
    expect(row.getDefaultValuePaths(), "#1").toEqual([["col1"], ["address", "street"], ["address", "geo", "lat"]]);
    survey.data = { rows: [{ col1: "x", address: { street: "y", geo: { lat: "z" } } }] };
    const detail = matrix.visibleRows[0].detailPanel;
    expect([matrix.visibleRows[0].getQuestionByColumnName("col1").value, detail.getQuestionByName("street").value,
      detail.getQuestionByName("lat").value], "#2").toEqual(["x", "y", "z"]);
  });
});
describe("a record read as a value builds no key index", () => {
  // A matrix row's expression falls back to a dynamic panel bound to the same value; the panel answers a record
  // that has no panel on its page with the record read as a value, which holds no elements and so no keys.
  test("a filter over the records of a matrix that shares its value with a paged dynamic panel", () => {
    const orders = Array.from({ length: 100 }, (_, i) => ({ id: i, qty: i % 7 + 1, price: 10 + i, status: i % 2 ? "open" : "shipped" }));
    const survey = new SurveyModel({ pages: [
      { elements: [{ type: "matrixdynamic", name: "orders", pageSize: 5, cellType: "text", columns: [
        { name: "id" }, { name: "qty" }, { name: "price" }, { name: "status" },
        { name: "total", cellType: "expression", expression: "{row.qty} * {row.price}" }] }] },
      { elements: [{ type: "paneldynamic", name: "ordersPanel", valueName: "orders", pageSize: 5,
        templateElements: [{ type: "text", name: "id" }, { type: "text", name: "qty" }] }] }] });
    survey.data = { orders: orders };
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("orders");
    matrix.visibleRows;
    const builds = vi.spyOn(DataKeysScope.prototype as any, "buildDataKeyIndex");
    matrix.filterExpression = "{status} = 'open' and {total} > 500";
    const buildCount = builds.mock.calls.length;
    builds.mockRestore();
    const kept = orders.filter(o => o.status === "open" && o.qty * o.price > 500);
    expect(matrix.pageCount, "the filtered pages").toBe(Math.ceil(kept.length / 5));
    expect(matrix.visibleRows[0].getValue("total"), "the first row's total").toBe(kept[0].qty * kept[0].price);
    expect(buildCount < 20, "builds: " + buildCount + ", not one per record").toBe(true);
  });
});
