import { describe, test, expect } from "vitest";
import { SurveyModel } from "../../src/survey";
import { QuestionMatrixDynamicModel } from "../../src/question_matrixdynamic";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import "../../src/question_text";
import "../../src/question_checkbox";
import "../../src/question_tagbox";
import "../../src/question_ranking";
import "../../src/question_radiogroup";
import "../../src/question_expression";

type BoundPanel = "none" | "unpaged" | "paged";
interface IFieldCase {
  name: string;
  question: any;
  data: Array<any>;
  expression: string;
  expected: Array<any>;
}

const maskedQty = { type: "text", name: "qty", maskType: "numeric", maskSettings: { saveMaskedValue: true } };
const cases: Array<IFieldCase> = [
  { name: "a numeric mask that saves the masked value", question: maskedQty,
    data: ["1", "2,000", "3,000"], expression: "{row.qty} * 2", expected: [2, 4000, 6000] },
  { name: "a currency mask that saves the masked value",
    question: { type: "text", name: "qty", maskType: "currency", maskSettings: { prefix: "$", saveMaskedValue: true } },
    data: ["$1", "$2,000", "$3,000"], expression: "{row.qty} * 2", expected: [2, 4000, 6000] },
  { name: "a checkbox with valuePropertyName",
    question: { type: "checkbox", name: "qty", valuePropertyName: "tag", choices: ["a", "b"] },
    data: [[{ tag: "a" }], [{ tag: "b" }], [{ tag: "a" }, { tag: "b" }]], expression: "{row.qty} contains 'a'", expected: [true, false, true] },
  { name: "a checkbox with valuePropertyName and Other",
    question: { type: "checkbox", name: "qty", valuePropertyName: "tag", choices: ["a", "b"], showOtherItem: true },
    data: [[{ tag: "zzz" }], [{ tag: "a" }], [{ tag: "b" }, { tag: "zzz" }]], expression: "{row.qty} contains 'other'", expected: [true, false, true] },
  { name: "a tagbox with valuePropertyName",
    question: { type: "tagbox", name: "qty", valuePropertyName: "tag", choices: ["a", "b"] },
    data: [[{ tag: "a" }], [{ tag: "b" }], [{ tag: "a" }, { tag: "b" }]], expression: "{row.qty} contains 'a'", expected: [true, false, true] },
  { name: "a ranking (strict compare)",
    question: { type: "ranking", name: "qty", choices: ["a", "b"] },
    data: [["a", "b"], ["b", "a"], ["a", "b"]], expression: "{row.qty} = ['a', 'b']", expected: [true, false, true] },
  { name: "a radiogroup choice with a comment",
    question: { type: "radiogroup", name: "qty", choices: [{ value: "a", showCommentArea: true }, "b"] },
    data: [{ value: "a", comment: "x" }, "b", { value: "a", comment: "y" }], expression: "{row.qty} = 'a'", expected: [true, false, true] }
];

function asColumn(question: any): any {
  const res = Object.assign({}, question);
  res.cellType = res.type;
  delete res.type;
  return res;
}
function createSurvey(qtyColumn: any, panel: BoundPanel, panelQty: any, expression: string, matrixPageSize: number = 1): SurveyModel {
  const columns = [];
  if (!!qtyColumn) columns.push(qtyColumn);
  columns.push({ cellType: "expression", name: "total", expression: expression });
  const pages: Array<any> = [{ elements: [{ type: "matrixdynamic", name: "orders", pageSize: matrixPageSize, columns: columns }] }];
  if (panel !== "none") {
    const json: any = { type: "paneldynamic", name: "ordersPanel", valueName: "orders", templateElements: [panelQty] };
    if (panel === "paged") json.pageSize = 1;
    pages.push({ elements: [json] });
  }
  return new SurveyModel({ pages: pages });
}
// The totals of every record on each page of the matrix: the record with a row and the records without one.
function getTotalsOnEveryPage(survey: SurveyModel, data: Array<any>): Array<Array<any>> {
  survey.data = { orders: data.map((val: any) => ({ qty: val })) };
  const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("orders");
  const res: Array<Array<any>> = [];
  const read = (): void => {
    matrix.visibleRows;
    res.push(survey.data.orders.map((record: any) => record.total));
  };
  read();
  matrix.goToPage(1);
  read();
  matrix.goToPage(2);
  read();
  return res;
}

describe("A record without a row or a panel reads a field through its owner's template question", () => {
  cases.forEach((c: IFieldCase) => {
    test("the matrix's own column is " + c.name + ": every record reads what its row's cell gives, on every page", () => {
      const allRows = createSurvey(asColumn(c.question), "none", undefined, c.expression, 0);
      expect(getTotalsOnEveryPage(allRows, c.data)[0], "every row built").toEqual(c.expected);
      (["none", "unpaged", "paged"] as Array<BoundPanel>).forEach((panel: BoundPanel) => {
        const survey = createSurvey(asColumn(c.question), panel, c.question, c.expression);
        expect(getTotalsOnEveryPage(survey, c.data), "bound panel: " + panel).toEqual([c.expected, c.expected, c.expected]);
      });
    });
  });
  test("a matrix without the column reads a bound dynamic panel that builds every panel, on every page", () => {
    const expected = [2, 4000, 6000];
    const survey = createSurvey(undefined, "unpaged", maskedQty, "{row.qty} * 2");
    expect(getTotalsOnEveryPage(survey, ["1", "2,000", "3,000"])).toEqual([expected, expected, expected]);
  });
  test("a field name in another letter case reads the column too", () => {
    const expected = [2, 4000, 6000];
    const survey = createSurvey(asColumn(maskedQty), "none", undefined, "{row.QTY} * 2");
    expect(getTotalsOnEveryPage(survey, ["1", "2,000", "3,000"])).toEqual([expected, expected, expected]);
  });
  test("a detail panel question is read for a record without a row and for a row whose detail panel is not shown yet", () => {
    const expected = [2, 4000, 6000];
    const createDetailSurvey = (pageSize: number): SurveyModel => new SurveyModel({ elements: [{ type: "matrixdynamic", name: "orders",
      pageSize: pageSize, detailPanelMode: "underRow", detailElements: [maskedQty],
      columns: [{ cellType: "expression", name: "total", expression: "{row.qty} * 2" }] }] });
    expect(getTotalsOnEveryPage(createDetailSurvey(1), ["1", "2,000", "3,000"]), "paged").toEqual([expected, expected, expected]);
    const survey = createDetailSurvey(0);
    survey.data = { orders: [{ qty: "1" }, { qty: "2,000" }, { qty: "3,000" }] };
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("orders");
    const rows = matrix.visibleRows;
    expect(rows[1].detailPanel, "no detail panel yet").toBeFalsy();
    expect(survey.data.orders.map((record: any) => record.total), "detail panels not shown").toEqual(expected);
    rows[1].showDetailPanel();
    matrix.runCondition({});
    expect(survey.data.orders.map((record: any) => record.total), "one detail panel shown").toEqual(expected);
  });
  test("a template question added or renamed after a read is used by the next read", () => {
    const data = ["1", "2,000", "3,000"];
    const raw = [2, 4, 6];
    const masked = [2, 4000, 6000];
    const survey = createSurvey(undefined, "none", undefined, "{row.qty} * 2");
    expect(getTotalsOnEveryPage(survey, data), "no question for the field").toEqual([raw, raw, raw]);
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("orders");
    matrix.detailPanelMode = "underRow";
    const question: any = matrix.detailPanel.addNewQuestion("text", "qty");
    question.maskType = "numeric";
    question.maskSettings.saveMaskedValue = true;
    expect(getTotalsOnEveryPage(survey, data), "a detail question added").toEqual([masked, masked, masked]);
    question.name = "qty2";
    expect(getTotalsOnEveryPage(survey, data), "the detail question renamed").toEqual([raw, raw, raw]);
    matrix.addColumn("qty").cellType = "text";
    const column: any = matrix.getColumnByName("qty").templateQuestion;
    expect(getTotalsOnEveryPage(survey, data), "a plain text column added").toEqual([raw, raw, raw]);
    column.maskType = "numeric";
    column.maskSettings.saveMaskedValue = true;
    expect(getTotalsOnEveryPage(survey, data), "the column masked").toEqual([masked, masked, masked]);
  });
  test("a paged dynamic panel reads a record without a panel through its own template question, with or without a bound matrix", () => {
    const expected = [2, 4000, 6000];
    [false, true].forEach((withMatrix: boolean) => {
      const pages: Array<any> = [{ elements: [{ type: "paneldynamic", name: "orders", pageSize: 1,
        templateElements: [maskedQty, { type: "expression", name: "total", expression: "{panel.qty} * 2" }] }] }];
      if (withMatrix) {
        pages.push({ elements: [{ type: "matrixdynamic", name: "ordersMatrix", valueName: "orders", columns: [asColumn(maskedQty)] }] });
      }
      const survey = new SurveyModel({ pages: pages });
      survey.data = { orders: [{ qty: "1" }, { qty: "2,000" }, { qty: "3,000" }] };
      const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("orders");
      const totals: Array<Array<any>> = [];
      for (let i = 0; i < 3; i++) {
        panel.goToPage(i);
        panel.panels;
        totals.push(survey.data.orders.map((record: any) => record.total));
      }
      expect(totals, "bound matrix: " + withMatrix).toEqual([expected, expected, expected]);
    });
  });
  test("a plain text column reads the record's text whether or not a bound dynamic panel has a panel for it", () => {
    (["unpaged", "paged"] as Array<BoundPanel>).forEach((panel: BoundPanel) => {
      const survey = createSurvey({ cellType: "text", name: "qty" }, panel, maskedQty, "{row.qty} * 2");
      survey.data = { orders: [{ qty: "1" }, { qty: "2,000" }, { qty: "3,000" }] };
      const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("orders");
      matrix.visibleRows;
      const panelQuestion = <QuestionPanelDynamicModel>survey.getQuestionByName("ordersPanel");
      expect(panelQuestion.panels.length, "panels built: " + panel).toBe(panel === "paged" ? 1 : 3);
      expect(survey.data.orders.map((record: any) => record.total), "bound panel: " + panel).toEqual([2, 4, 6]);
    });
  });
});
