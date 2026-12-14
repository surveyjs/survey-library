import { describe, test, expect, beforeEach, afterEach } from "vitest";
import { SurveyModel } from "../../src/survey";
import { QuestionMatrixDropdownModel } from "../../src/question_matrixdropdown";
import { FunctionFactory } from "../../src/functionsfactory";

export * from "../../src/question_text";
export * from "../../src/question_expression";

/* A row of a fixed matrix keeps its name: {item}, {rowName} and {rowValue} read the row's value, which
   does not change while the row exists (new rows are built when the rows change). A value change does
   not count them as changed, so a cell expression that reads only them keeps its result. The index
   names and {rowTitle} (a locale or a text change) still count as changed on every change. */
describe("Fixed matrix: the row name variables are not changed by a value change", () => {
  let runs: number;
  beforeEach(() => {
    runs = 0;
    FunctionFactory.Instance.register("countRow", (params: Array<any>): any => { runs++; return params[0]; });
  });
  afterEach(() => {
    FunctionFactory.Instance.unregister("countRow");
  });
  const createSurvey = (expression: string): { survey: SurveyModel, q: QuestionMatrixDropdownModel } => {
    const survey = new SurveyModel({ elements: [
      { type: "text", name: "other" },
      { type: "matrixdropdown", name: "m", rows: ["a", "b"],
        columns: [{ name: "x", cellType: "text" }, { name: "e", cellType: "expression", expression: expression }] }
    ] });
    const q = <QuestionMatrixDropdownModel>survey.getQuestionByName("m");
    q.visibleRows;
    return { survey: survey, q: q };
  };
  const cells = (q: QuestionMatrixDropdownModel): Array<any> => q.visibleRows.map(r => r.getQuestionByColumnName("e").value);
  test("{rowName}, {rowValue}, {item}: an unrelated change does not run the cell expression", () => {
    ["rowName", "rowValue", "item"].forEach((name: string) => {
      const { survey, q } = createSurvey("countRow({" + name + "})");
      expect(cells(q), "#1 " + name).toEqual(["a", "b"]);
      runs = 0;
      survey.setValue("other", "x");
      expect(runs, "#2 " + name).toBe(0);
    });
  });
  test("{rowIndex} and {rowTitle} still run on every change", () => {
    ["rowIndex", "rowTitle"].forEach((name: string) => {
      const { survey } = createSurvey("countRow({" + name + "})");
      runs = 0;
      survey.setValue("other", "x");
      expect(runs > 0, "#1 " + name).toBe(true);
    });
  });
  test("a row value changed at runtime: the cell reads the new name", () => {
    const { survey, q } = createSurvey("countRow({rowName})");
    q.rows[1].value = "c";
    survey.setValue("other", "x");
    expect(cells(q), "#1").toEqual(["a", "c"]);
    q.rows = ["d", "a"];
    expect(cells(q), "#2").toEqual(["d", "a"]);
  });
  test("a row title changed at runtime: {rowTitle} follows", () => {
    const { survey, q } = createSurvey("countRow({rowTitle})");
    q.rows[0].text = "A";
    survey.setValue("other", "x");
    expect(cells(q), "#1").toEqual(["A", "b"]);
  });
});
