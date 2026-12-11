import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { SurveyModel } from "../../src/survey";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { QuestionMatrixDynamicModel } from "../../src/question_matrixdynamic";
import { QuestionMatrixDropdownModel } from "../../src/question_matrixdropdown";
import { FunctionFactory } from "../../src/functionsfactory";
import { settings } from "../../src/settings";

/* With paging, the records without an object - the ones the visibility condition hides and the ones on
   other pages - have their visibility condition (templateVisibleIf / rowsVisibleIf) and their expression
   fields evaluated over the stored records. A value-change pass that changes nothing they read runs
   neither of them; a pass that does, and a full pass, run them as before. */
describe("Paging: the records without an object cost nothing in a pass that changes nothing they read", () => {
  let counts: { vis: number, expr: number };
  beforeEach(() => {
    counts = { vis: 0, expr: 0 };
    FunctionFactory.Instance.register("countVis", (params: Array<any>): any => { counts.vis++; return params[0]; });
    FunctionFactory.Instance.register("countExpr", (params: Array<any>): any => { counts.expr++; return params[0]; });
  });
  afterEach(() => {
    FunctionFactory.Instance.unregister("countVis");
    FunctionFactory.Instance.unregister("countExpr");
  });
  const resetCounts = (): void => { counts.vis = 0; counts.expr = 0; };
  const slots = (): Array<any> => [{ k: "a", n: 1 }, { k: "b", n: 2 }, { k: "a", n: 3 }, { k: "b", n: 4 }, { k: "b", n: 5 }];
  const createPanelSurvey = (json?: any, surveyJson?: any): { survey: SurveyModel, q: QuestionPanelDynamicModel } => {
    const survey = new SurveyModel(Object.assign({ elements: [
      { type: "text", name: "other" },
      { type: "boolean", name: "show_b" },
      Object.assign({ type: "paneldynamic", name: "pd", pageSize: 10,
        templateVisibleIf: "countVis({panel.k}) = 'a' or {show_b} = true",
        templateElements: [
          { type: "text", name: "k" },
          { type: "text", name: "n" },
          { type: "expression", name: "e", expression: "countExpr({panel.n})" }] }, json)
    ] }, surveyJson));
    survey.data = { pd: slots() };
    return { survey: survey, q: <QuestionPanelDynamicModel>survey.getQuestionByName("pd") };
  };
  const createMatrixSurvey = (json?: any): { survey: SurveyModel, q: QuestionMatrixDynamicModel } => {
    const survey = new SurveyModel({ elements: [
      { type: "text", name: "other" },
      { type: "boolean", name: "show_b" },
      Object.assign({ type: "matrixdynamic", name: "md", pageSize: 10, rowCount: 0,
        rowsVisibleIf: "countVis({row.k}) = 'a' or {show_b} = true",
        columns: [
          { name: "k", cellType: "text" },
          { name: "n", cellType: "text" },
          { name: "e", cellType: "expression", expression: "countExpr({row.n})" }] }, json)
    ] });
    survey.data = { md: slots() };
    const q = <QuestionMatrixDynamicModel>survey.getQuestionByName("md");
    q.visibleRows;
    return { survey: survey, q: q };
  };
  const panelKeys = (q: QuestionPanelDynamicModel): Array<any> => q.panels.map(p => p.getQuestionByName("n").value);
  const rowKeys = (q: QuestionMatrixDynamicModel): Array<any> => q.visibleRows.map(r => r.getQuestionByColumnName("n").value);
  const fields = (survey: SurveyModel, name: string): Array<any> => survey.getValue(name).map((r: any) => r.e);

  test("dynamic panel: an unrelated change runs neither; a change they read runs them", () => {
    const { survey, q } = createPanelSurvey();
    expect(panelKeys(q), "#1: the visible records").toEqual([1, 3]);
    expect(fields(survey, "pd"), "#2: every record has its field").toEqual([1, 2, 3, 4, 5]);
    resetCounts();
    survey.setValue("other", "x");
    survey.setValue("other", "y");
    expect(counts, "#3: an unrelated change").toEqual({ vis: 0, expr: 0 });
    survey.setValue("show_b", true);
    expect(counts.vis > 0, "#4: the condition runs when a name it reads changes").toBe(true);
    expect(panelKeys(q), "#5: the newly visible records get a panel").toEqual([1, 2, 3, 4, 5]);
    survey.setValue("show_b", false);
    expect(panelKeys(q), "#6").toEqual([1, 3]);
    resetCounts();
    const records = slots();
    records[3].n = 40;
    survey.setValue("pd", records);
    expect(counts.expr > 0, "#7: a record's field changed: the expression field runs").toBe(true);
    expect(fields(survey, "pd"), "#8").toEqual([1, 2, 3, 40, 5]);
    resetCounts();
    survey.setValue("other", "z");
    expect(counts, "#9: an unrelated change again").toEqual({ vis: 0, expr: 0 });
  });
  test("dynamic matrix: the same through rowsVisibleIf", () => {
    const { survey, q } = createMatrixSurvey();
    expect(rowKeys(q), "#1: the visible records").toEqual([1, 3]);
    expect(fields(survey, "md"), "#2").toEqual([1, 2, 3, 4, 5]);
    resetCounts();
    survey.setValue("other", "x");
    survey.setValue("other", "y");
    expect(counts, "#3: an unrelated change").toEqual({ vis: 0, expr: 0 });
    survey.setValue("show_b", true);
    expect(counts.vis > 0, "#4").toBe(true);
    expect(rowKeys(q), "#5").toEqual([1, 2, 3, 4, 5]);
    survey.setValue("show_b", false);
    expect(rowKeys(q), "#6").toEqual([1, 3]);
    resetCounts();
    const records = slots();
    records[1].n = 20;
    survey.setValue("md", records);
    expect(counts.expr > 0, "#7").toBe(true);
    expect(fields(survey, "md"), "#8").toEqual([1, 20, 3, 4, 5]);
  });
  test("a full pass (survey.data) runs both as before", () => {
    const { survey } = createPanelSurvey();
    resetCounts();
    survey.data = { pd: slots(), other: "x" };
    expect(counts.vis >= 5, "#1: the condition over every record, was " + counts.vis).toBe(true);
    expect(counts.expr >= 3, "#2: the field of every record without an object, was " + counts.expr).toBe(true);
    expect(fields(survey, "pd"), "#3").toEqual([1, 2, 3, 4, 5]);
  });
  test("an edit in a visible record's panel runs its field, not the walk of the others", () => {
    const { survey, q } = createPanelSurvey();
    resetCounts();
    q.panels[1].getQuestionByName("n").value = 30;
    expect(fields(survey, "pd"), "#1").toEqual([1, 2, 30, 4, 5]);
    expect(panelKeys(q), "#2").toEqual([1, 30]);
  });
  /* A survey value an object reacts to - a setValueIf of a template question - writes the answers of the
     records with an object: the next pass has the key of the question value, so the walk is not skipped
     whole. The records without an object are the objects of the last walk and nothing else their field
     reads changed: their fields are not computed again. */
  test("an object writes its record in a pass: the fields of the records without an object are not computed again", () => {
    const { survey, q } = createPanelSurvey({ templateElements: [
      { type: "text", name: "k" }, { type: "text", name: "n" },
      { type: "text", name: "w", setValueIf: "{other} = 'go'", setValueExpression: "'set'" },
      { type: "expression", name: "e", expression: "countExpr({panel.n})" }] });
    expect(panelKeys(q), "#1").toEqual([1, 3]);
    resetCounts();
    survey.setValue("other", "go");
    expect(survey.getValue("pd").map((r: any) => r.w), "#2: the records with an object").toEqual(["set", undefined, "set", undefined, undefined]);
    expect(counts.expr, "#3: the expression questions of the two panels; none of the three records without an object (was 5)").toBe(2);
    expect(fields(survey, "pd"), "#4").toEqual([1, 2, 3, 4, 5]);
    resetCounts();
    survey.setValue("other", "x");
    expect(counts, "#5: an unrelated change after it").toEqual({ vis: 0, expr: 0 });
    const records = survey.getValue("pd");
    records[3] = Object.assign({}, records[3], { n: 40 });
    survey.setValue("pd", records);
    expect(fields(survey, "pd"), "#6: a record replaced from outside gets its field").toEqual([1, 2, 3, 40, 5]);
  });
  test("dynamic matrix: an object writes its row in a pass: the fields of the rows without an object are not computed again", () => {
    const { survey, q } = createMatrixSurvey({ columns: [
      { name: "k", cellType: "text" }, { name: "n", cellType: "text" },
      { name: "w", cellType: "text", setValueIf: "{other} = 'go'", setValueExpression: "'set'" },
      { name: "e", cellType: "expression", expression: "countExpr({row.n})" }] });
    expect(rowKeys(q), "#1").toEqual([1, 3]);
    resetCounts();
    survey.setValue("other", "go");
    expect(survey.getValue("md").map((r: any) => r.w), "#2: the rows with an object").toEqual(["set", undefined, "set", undefined, undefined]);
    expect(counts.expr, "#3: the expression cells of the two rows; none of the three rows without an object (was 5)").toBe(2);
    expect(fields(survey, "md"), "#4").toEqual([1, 2, 3, 4, 5]);
  });
  test("a field that reads the question value or another record follows an object's write in a pass", () => {
    const survey = new SurveyModel({ elements: [
      { type: "text", name: "other" },
      { type: "paneldynamic", name: "pd", pageSize: 10, templateVisibleIf: "{panel.k} = 'a'",
        templateElements: [
          { type: "text", name: "k" },
          { type: "text", name: "n", setValueIf: "{other} = 'go'", setValueExpression: "10" },
          { type: "expression", name: "sum", expression: "sumInArray({pd}, 'n')" },
          { type: "expression", name: "first", expression: "{pd[0].n}" }] }
    ] });
    survey.data = { pd: [{ k: "a", n: 1 }, { k: "b", n: 2 }, { k: "b", n: 3 }] };
    const q = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
    expect(q.panels.length, "#1").toBe(1);
    expect(survey.getValue("pd").map((r: any) => [r.sum, r.first]), "#2").toEqual([[6, 1], [6, 1], [6, 1]]);
    survey.setValue("other", "go");
    expect(survey.getValue("pd").map((r: any) => [r.n, r.sum, r.first]), "#3: the records without an object follow").toEqual([[10, 15, 10], [2, 15, 10], [3, 15, 10]]);
  });
  const createPagedOfOne = (kind: "panel" | "matrix", expression: string): { survey: SurveyModel, q: any } => {
    const question = kind === "panel" ?
      { type: "paneldynamic", name: "q", pageSize: 1, templateElements: [{ type: "text", name: "n" }, { type: "expression", name: "e", expression: expression }] } :
      { type: "matrixdynamic", name: "q", pageSize: 1, columns: [{ name: "n" }, { name: "e", cellType: "expression", expression: expression.replace("{panel.", "{row.") }] };
    const survey = new SurveyModel({ elements: [{ type: "text", name: "other" }, question] });
    survey.data = { q: [{ n: 1 }, { n: 2 }, { n: 3 }], other: "a" };
    const q = survey.getQuestionByName("q");
    if (kind === "panel") q.panels; else q.visibleRows;
    return { survey: survey, q: q };
  };
  (["panel", "matrix"] as Array<"panel" | "matrix">).forEach((kind) => {
    test(kind + ": a record changed in place and assigned back gets its field", () => {
      let { survey, q } = createPagedOfOne(kind, "{panel.n} * 2");
      let value = q.value;
      value[2].n = 40;
      q.value = value;
      expect(survey.getValue("q").map((r: any) => r.e), "#1: question.value").toEqual([2, 4, 80]);
      ({ survey, q } = createPagedOfOne(kind, "{panel.n} * 2"));
      value = q.value;
      value[1].n = 20;
      survey.setValue("q", value);
      expect(survey.getValue("q").map((r: any) => r.e), "#2: survey.setValue").toEqual([2, 40, 6]);
    });
    test(kind + ": a survey.onValueChanging handler changes a record the field walk writes: the record gets its field", () => {
      const { survey } = createPagedOfOne(kind, "{other} + {panel.n}");
      survey.onValueChanging.add((_, options) => {
        if (options.name === "q" && options.value[2].n !== 98) options.value[2].n = 98;
      });
      survey.setValue("other", "go");
      expect(survey.getValue("q").map((r: any) => r.e), "#1").toEqual(["go1", "go2", "go98"]);
      survey.setValue("other", "x");
      expect(survey.getValue("q").map((r: any) => r.e), "#2").toEqual(["x1", "x2", "x98"]);
    });
    // The records are compared by identity when the walk is skipped whole: their text is not built.
    test(kind + ": an unrelated change does not serialize the records", () => {
      const { survey } = createPagedOfOne(kind, "{panel.n} * 2");
      survey.setValue("other", "b");
      const spy = vi.spyOn(JSON, "stringify");
      survey.setValue("other", "c");
      const recordCalls = spy.mock.calls.filter((args: Array<any>) => !!args[0] && args[0].n !== undefined);
      spy.mockRestore();
      expect(recordCalls.length, "#1").toBe(0);
      expect(survey.getValue("q").map((r: any) => r.e), "#2").toEqual([2, 4, 6]);
    });
  });
  test("a record that loses its object gets its field in the same pass", () => {
    const survey = new SurveyModel({ elements: [
      { type: "boolean", name: "show" },
      { type: "text", name: "other" },
      { type: "paneldynamic", name: "pd", pageSize: 10, templateVisibleIf: "{panel.k} <> 'm' or {show} = true",
        templateElements: [
          { type: "text", name: "k" }, { type: "text", name: "a" }, { type: "text", name: "b" },
          { type: "expression", name: "e", expression: "{panel.a} + ' ' + {panel.b}" }] }
    ] });
    survey.data = { show: true, pd: [{ k: "x" }, { k: "m" }] };
    const q = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
    expect(q.panels.length, "#1: both records have a panel").toBe(2);
    survey.setValue("show", false);
    expect(q.panels.length, "#2").toBe(1);
    expect(survey.getValue("pd")[1].e, "#3: computed value-only once the panel is gone").toBe(" ");
    survey.setValue("other", "x");
    expect(survey.getValue("pd")[1].e, "#4").toBe(" ");
  });
  test("a calculated value the condition reads flips in the pass: the record shows with its conditions run", () => {
    const survey = new SurveyModel({
      calculatedValues: [{ name: "active_b", expression: "{count} > 1" }],
      elements: [
        { type: "text", name: "count", inputType: "number" },
        { type: "text", name: "other" },
        { type: "paneldynamic", name: "pd", pageSize: 10, templateVisibleIf: "{panel.k} = 'a' or {active_b} = true",
          templateElements: [
            { type: "text", name: "k" },
            { type: "text", name: "x", visibleIf: "{panel.k} = 'b'" }] }
      ] });
    survey.data = { count: 1, pd: [{ k: "a" }, { k: "b", x: "keep" }] };
    const q = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
    expect(q.panels.length, "#1").toBe(1);
    survey.setValue("other", "o");
    survey.setValue("count", 2);
    expect(q.panels.length, "#2: the record becomes visible in the same pass").toBe(2);
    expect(q.panels[0].getQuestionByName("x").isVisible, "#3: the conditions of the new objects run").toBe(false);
    expect(q.panels[1].getQuestionByName("x").isVisible, "#4").toBe(true);
    expect(q.panels[1].getQuestionByName("x").value, "#5").toBe("keep");
    survey.setValue("count", 0);
    expect(q.panels.length, "#6").toBe(1);
  });
  test("a field that reads the visible index is never skipped", () => {
    const survey = new SurveyModel({ elements: [
      { type: "boolean", name: "show" },
      { type: "text", name: "other" },
      { type: "paneldynamic", name: "pd", pageSize: 2, templateVisibleIf: "{panel.k} <> 'h' or {show} = true",
        templateElements: [{ type: "text", name: "k" }, { type: "expression", name: "e", expression: "countExpr({visiblePanelIndex})" }] }
    ] });
    survey.data = { pd: [{ k: "a" }, { k: "b" }, { k: "c" }, { k: "d" }] };
    resetCounts();
    survey.setValue("other", "x");
    expect(counts.expr > 0, "#1: {visiblePanelIndex} is not a key").toBe(true);
  });
  test("a change of the expressions or of the page size is seen without a key", () => {
    const { survey, q } = createPanelSurvey();
    survey.setValue("other", "x");
    q.templateVisibleIf = "{panel.k} = 'b'";
    survey.setValue("other", "y");
    expect(panelKeys(q), "#1: the new condition").toEqual([2, 4, 5]);
    q.template.getQuestionByName("e").expression = "{panel.n} * 10";
    survey.setValue("other", "z");
    expect(fields(survey, "pd"), "#2: the new expression").toEqual([10, 20, 30, 40, 50]);
    q.pageSize = 2;
    survey.setValue("other", "w");
    expect([panelKeys(q), q.pageCount], "#3").toEqual([[2, 4], 2]);
  });
  test("a sibling sharing the value edits a hidden record: the condition and the field follow", () => {
    const survey = new SurveyModel({ elements: [
      { type: "text", name: "other" },
      { type: "paneldynamic", name: "A", valueName: "rec", pageSize: 10, templateVisibleIf: "{panel.hide} != true",
        templateElements: [{ type: "text", name: "n" }, { type: "boolean", name: "hide" },
          { type: "expression", name: "e", expression: "{panel.n} * 2" }] },
      { type: "paneldynamic", name: "B", valueName: "rec",
        templateElements: [{ type: "text", name: "n" }, { type: "boolean", name: "hide" }] }
    ] });
    survey.data = { rec: [{ n: 1 }, { n: 2, hide: true }, { n: 3 }] };
    const a = <QuestionPanelDynamicModel>survey.getQuestionByName("A");
    const b = <QuestionPanelDynamicModel>survey.getQuestionByName("B");
    expect(a.panels.length, "#1").toBe(2);
    survey.setValue("other", "x");
    b.panels[1].getQuestionByName("n").value = 5;
    expect(survey.getValue("rec")[1].e, "#2: the field of the hidden record").toBe(10);
    b.panels[2].getQuestionByName("hide").value = true;
    expect(a.panels.length, "#3: the condition of the record").toBe(1);
    b.panels[1].getQuestionByName("hide").value = false;
    expect(a.panels.map(p => p.getQuestionByName("n").value), "#4").toEqual([1, 5]);
  });
  test("clearInvisibleValues onHidden: an answer hidden in a record without an object is cleared as before", () => {
    const { survey } = createPanelSurvey({
      templateElements: [
        { type: "text", name: "k" },
        { type: "text", name: "n" },
        { type: "text", name: "x", visibleIf: "{flag} = true" },
        { type: "expression", name: "e", expression: "countExpr({panel.n})" }]
    }, { clearInvisibleValues: "onHidden" });
    survey.setValue("flag", true);
    const records = slots().map((r: any) => Object.assign({ x: "v" + r.n }, r));
    survey.setValue("pd", records);
    survey.setValue("other", "x");
    expect(survey.getValue("pd").map((r: any) => r.x), "#1: kept while shown").toEqual(["v1", "v2", "v3", "v4", "v5"]);
    survey.setValue("flag", false);
    expect(survey.getValue("pd").map((r: any) => r.x), "#2: cleared in every record").toEqual([undefined, undefined, undefined, undefined, undefined]);
  });
  test("tab mode with one page: the tabs list the visible records, no pager", () => {
    const { q } = createPanelSurvey({ displayMode: "tab" });
    expect(q.pageCount, "#1").toBe(1);
    expect(q.tabbedMenu.actions.length, "#2: a tab per visible record").toBe(2);
    expect(q.showPager, "#3: no pager").toBe(false);
  });
  test("a walk that did not run while read-only runs again: the values it missed are read", () => {
    const panel = new SurveyModel({ elements: [{ type: "boolean", name: "lock" }, { type: "text", name: "mult" },
      { type: "paneldynamic", name: "pd", pageSize: 2, enableIf: "{lock} != true",
        templateElements: [{ type: "text", name: "n" }, { type: "expression", name: "e", expression: "{panel.n} * {mult}" }] }] });
    panel.data = { mult: 1, pd: slots() };
    panel.setValue("lock", true);
    panel.setValue("mult", 10);
    panel.setValue("lock", false);
    expect(fields(panel, "pd"), "#1: enableIf, dynamic panel").toEqual([10, 20, 30, 40, 50]);
    const matrix = new SurveyModel({ elements: [{ type: "boolean", name: "lock" }, { type: "text", name: "mult" },
      { type: "matrixdynamic", name: "md", pageSize: 2, rowCount: 0, enableIf: "{lock} != true",
        columns: [{ name: "n", cellType: "text" }, { name: "e", cellType: "expression", expression: "{row.n} * {mult}" }] }] });
    matrix.data = { mult: 1, md: slots() };
    (<QuestionMatrixDynamicModel>matrix.getQuestionByName("md")).visibleRows;
    matrix.setValue("lock", true);
    matrix.setValue("mult", 10);
    matrix.setValue("lock", false);
    expect(fields(matrix, "md"), "#2: enableIf, dynamic matrix").toEqual([10, 20, 30, 40, 50]);
    const display = new SurveyModel({ elements: [{ type: "text", name: "other" }, { type: "text", name: "mult" },
      { type: "paneldynamic", name: "pd", pageSize: 2,
        templateElements: [{ type: "text", name: "n" }, { type: "expression", name: "e", expression: "{panel.n} * {mult}" }] }] });
    display.data = { mult: 1, pd: slots() };
    display.mode = "display";
    display.setValue("mult", 10);
    display.mode = "edit";
    display.setValue("other", "x");
    expect(fields(display, "pd"), "#3: display mode").toEqual([10, 20, 30, 40, 50]);
  });
  test("dynamic matrix: {totalRow.x} changes inside the pass, so it is never skipped", () => {
    const columns = [{ name: "n", cellType: "text", inputType: "number" }, { name: "t", cellType: "text", totalType: "none", totalExpression: "{lim}" }];
    const visibility = new SurveyModel({ elements: [{ type: "text", name: "lim", inputType: "number" },
      { type: "matrixdynamic", name: "md", pageSize: 2, rowCount: 0, rowsVisibleIf: "{row.n} * {totalRow.t} > 10", columns: columns }] });
    visibility.data = { lim: 1, md: slots() };
    const q = <QuestionMatrixDynamicModel>visibility.getQuestionByName("md");
    expect(q.visibleRows.length, "#1").toBe(0);
    visibility.setValue("lim", 3);
    expect(q.visibleRows.map(r => r.getQuestionByColumnName("n").value), "#2: rowsVisibleIf").toEqual([4, 5]);
    const field = new SurveyModel({ elements: [{ type: "text", name: "lim", inputType: "number" },
      { type: "matrixdynamic", name: "md", pageSize: 2, rowCount: 0,
        columns: columns.concat([{ name: "e", cellType: "expression", expression: "{row.n} * {totalRow.t}" } as any]) }] });
    field.data = { lim: 1, md: slots() };
    (<QuestionMatrixDynamicModel>field.getQuestionByName("md")).visibleRows;
    field.setValue("lim", 3);
    expect(fields(field, "md"), "#3: an expression column").toEqual([3, 6, 9, 12, 15]);
  });
  test("fixed matrix: a row visibleIf removed at runtime, then an unrelated change", () => {
    const survey = new SurveyModel({ elements: [{ type: "text", name: "other" }, { type: "text", name: "other2" }, { type: "text", name: "showk" },
      { type: "matrixdropdown", name: "m", pageSize: 2, rowsVisibleIf: "{row.k} = {showk}",
        rows: ["r1", "r2", "r3", { value: "r4", visibleIf: "{other} = 'q'" }, "r5"],
        columns: [{ name: "k", cellType: "text" }, { name: "n", cellType: "text" }] }] });
    survey.data = { showk: "b", m: { r1: { k: "a" }, r2: { k: "b" }, r3: { k: "a" }, r4: { k: "b" }, r5: { k: "b" } } };
    const m = <QuestionMatrixDropdownModel>survey.getQuestionByName("m");
    expect(m.visibleRows.map(r => r.rowName), "#1").toEqual(["r2", "r5"]);
    m.rows[3].visibleIf = "";
    survey.setValue("other2", 2);
    expect(m.visibleRows.map(r => r.rowName), "#2").toEqual(["r2", "r4"]);
    expect(m.pageCount, "#3").toBe(2);
  });
  test("fixed matrix: a row visibleIf added at runtime hides its row on the next pass", () => {
    const survey = new SurveyModel({ elements: [{ type: "text", name: "showk" }, { type: "boolean", name: "flag" },
      { type: "matrixdropdown", name: "m", pageSize: 2, rowsVisibleIf: "{row.k} = {showk}",
        rows: ["r1", "r2", "r3", "r4", "r5"],
        columns: [{ name: "k", cellType: "text" }] }] });
    survey.data = { showk: "b", m: { r1: { k: "a" }, r2: { k: "b" }, r3: { k: "a" }, r4: { k: "b" }, r5: { k: "b" } } };
    const m = <QuestionMatrixDropdownModel>survey.getQuestionByName("m");
    expect(m.visibleRows.map(r => r.rowName), "#1").toEqual(["r2", "r4"]);
    expect(m.pageCount, "#2").toBe(2);
    m.rows[1].visibleIf = "{flag} = true";
    survey.setValue("flag", false);
    expect(m.visibleRows.map(r => r.rowName), "#3: the row's own condition hides r2").toEqual(["r4", "r5"]);
    expect(m.pageCount, "#4").toBe(1);
  });
  test("fixed matrix with a row visibleIf: the record condition is not skipped", () => {
    const survey = new SurveyModel({ elements: [
      { type: "text", name: "other" },
      { type: "boolean", name: "flag" },
      { type: "matrixdropdown", name: "m", pageSize: 5, rowsVisibleIf: "countVis({row.a}) <> 'h'",
        rows: ["r1", { value: "r2", visibleIf: "{flag} = true" }, "r3"],
        columns: [{ name: "a", cellType: "text" }] }
    ] });
    survey.data = { m: { r1: { a: "x" }, r3: { a: "h" } }, flag: false };
    const m = <QuestionMatrixDropdownModel>survey.getQuestionByName("m");
    expect(m.visibleRows.map(r => r.rowName), "#1").toEqual(["r1"]);
    survey.setValue("flag", true);
    expect(m.visibleRows.map(r => r.rowName), "#2").toEqual(["r1", "r2"]);
    resetCounts();
    survey.setValue("other", "x");
    expect(counts.vis > 0, "#3: a row's own condition has no key").toBe(true);
    expect(m.visibleRows.map(r => r.rowName), "#4").toEqual(["r1", "r2"]);
  });
  test("{matrix} in an expression column follows a record rowsVisibleIf hides on another page", () => {
    const survey = new SurveyModel({ elements: [
      { type: "text", name: "other" },
      { type: "text", name: "hideQty", inputType: "number" },
      { type: "matrixdynamic", name: "md", pageSize: 2, rowCount: 0, rowsVisibleIf: "{row.qty} <> {hideQty}",
        columns: [{ name: "qty", cellType: "text", inputType: "number" },
          { name: "tot", cellType: "expression", expression: "sumInArray({matrix}, 'qty')" }] }
    ] });
    survey.data = { hideQty: 0, md: [{ qty: 1 }, { qty: 2 }, { qty: 3 }, { qty: 4 }] };
    const q = <QuestionMatrixDynamicModel>survey.getQuestionByName("md");
    q.visibleRows;
    survey.setValue("other", "a");
    expect(survey.getValue("md").map((r: any) => r.tot), "#1").toEqual([10, 10, 10, 10]);
    survey.setValue("hideQty", 4);
    survey.setValue("other", "b");
    expect(survey.getValue("md").map((r: any) => r.tot), "#2").toEqual([6, 6, 6, 6]);
  });
  test("an expression field follows its precision changed at runtime", () => {
    const survey = new SurveyModel({ elements: [
      { type: "text", name: "other" },
      { type: "paneldynamic", name: "pd", pageSize: 1,
        templateElements: [{ type: "text", name: "n" }, { type: "expression", name: "e", expression: "{panel.n} / 3", precision: 4 }] }
    ] });
    survey.data = { pd: [{ n: 1 }, { n: 2 }, { n: 4 }] };
    survey.setValue("other", "a");
    expect(survey.getValue("pd").map((r: any) => r.e), "#1").toEqual([0.3333, 0.6667, 1.3333]);
    const q = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
    (<any>q.template.getQuestionByName("e")).precision = 1;
    survey.setValue("other", "b");
    expect(survey.getValue("pd").map((r: any) => r.e), "#2").toEqual([0.3, 0.7, 1.3]);
  });
  test("expressionQuestionTrackDependencies = false: the records without an object run their fields on every pass", () => {
    let rate = 1;
    // The records of the first page (n <= 2) keep their value: the visible panels write nothing, so the pass has no key of pd.
    FunctionFactory.Instance.register({ name: "rateOf", func: (params: Array<any>): any => params[0] <= 2 ? params[0] : params[0] * rate, resultDependsOn: "parameters" });
    const prev = settings.expressionQuestionTrackDependencies;
    settings.expressionQuestionTrackDependencies = false;
    try {
      const survey = new SurveyModel({ elements: [
        { type: "text", name: "other" },
        { type: "paneldynamic", name: "pd", pageSize: 2,
          templateElements: [
            { type: "text", name: "n" },
            { type: "expression", name: "e", expression: "rateOf({panel.n})" }] }] });
      survey.data = { pd: [{ n: 1 }, { n: 2 }, { n: 3 }, { n: 4 }, { n: 5 }] };
      survey.setValue("other", "a");
      expect(fields(survey, "pd"), "#1").toEqual([1, 2, 3, 4, 5]);
      rate = 10;
      survey.setValue("other", "b");
      expect(fields(survey, "pd"), "#2: the records on the other pages run their field").toEqual([1, 2, 30, 40, 50]);
    } finally {
      settings.expressionQuestionTrackDependencies = prev;
      FunctionFactory.Instance.unregister("rateOf");
    }
  });
  test("a field calling a function that may read element state follows a visibility change", () => {
    let survey: SurveyModel;
    // Registered without resultDependsOn: it may read element state (isExpressionReadingElements).
    FunctionFactory.Instance.register("shownOf", (params: Array<any>): any => {
      const q = survey.getQuestionByName(params[0]);
      return !!q && q.isVisible;
    });
    try {
      survey = new SurveyModel({ elements: [
        { type: "boolean", name: "show" },
        { type: "text", name: "other" },
        { type: "text", name: "flagq", visibleIf: "{show} = true" },
        { type: "paneldynamic", name: "pd", pageSize: 2,
          templateElements: [
            { type: "text", name: "qname" },
            { type: "expression", name: "e", expression: "shownOf({panel.qname})" }] }] });
      survey.data = { pd: [{ qname: "flagq" }, { qname: "flagq" }, { qname: "flagq" }, { qname: "flagq" }, { qname: "flagq" }] };
      survey.setValue("other", "a");
      expect(fields(survey, "pd"), "#1").toEqual([false, false, false, false, false]);
      survey.setValue("show", true);
      survey.setValue("other", "b");
      expect(fields(survey, "pd"), "#2: the records on the other pages follow flagq").toEqual([true, true, true, true, true]);
    } finally {
      FunctionFactory.Instance.unregister("shownOf");
    }
  });
});
