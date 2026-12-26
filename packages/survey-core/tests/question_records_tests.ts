import { describe, test, expect, vi, afterEach } from "vitest";
import { SurveyModel } from "../src/survey";
import { QuestionMatrixDropdownModelBase } from "../src/question_matrixdropdownbase";
import { QuestionMatrixDropdownModel } from "../src/question_matrixdropdown";
import { QuestionMatrixDynamicModel } from "../src/question_matrixdynamic";
import { QuestionPanelDynamicModel } from "../src/question_paneldynamic";
import { FunctionFactory } from "../src/functionsfactory";
import { settings } from "../src/settings";
import { CustomError } from "../src/error";
import { ArrayDataSource } from "../src/data-source/data-sources";
import { ItemValue } from "../src/itemvalue";
import { SurveyElement } from "../src/survey-element";
import { Serializer, JsonRequiredPropertyError } from "../src/jsonobject";
import { SortCriterion } from "../src/records/records-sort-criterion";

/* The record list and its helpers are created on demand. A matrix whose rows are fixed creates its
   list on the first cell edit, when the list is asked for and when it pages, sorts or filters - and on no other
   path; the dynamic questions create the list at the points that need it. Every records question
   coordinates its value assignments and its disposal with the list. */

// The current sort of a records question, as plain { field, direction } criteria.
function getSort(q: any): Array<any> {
  return q.sortCriteria.map((c: any) => ({ field: c.field, direction: c.direction }));
}
function hasNoRecordList(q: any): boolean {
  return q._dataList === undefined && q._paging === undefined && q._pageValidation === undefined;
}

describe("Records question: fixed matrix", () => {
  test("fixed matrix: the first cell edit creates the record list, nothing before it does", () => {
    const survey = new SurveyModel({
      clearInvisibleValues: "none",
      elements: [{
        type: "matrixdropdown", name: "q",
        columns: [{ name: "a", cellType: "text", isRequired: true }, { name: "b", cellType: "text", isUnique: true }],
        rows: ["r1", "r2", "r3"],
        rowsVisibleIf: "{item} != 'r3' or {showAll} = true",
        defaultValue: { r1: { a: "1" } }
      }]
    });
    const q = <QuestionMatrixDropdownModel>survey.getQuestionByName("q");
    expect(hasNoRecordList(q), "#1: after the load").toBe(true);
    expect(q.value, "#1: the default value").toEqual({ r1: { a: "1" } });

    survey.setValue("q", { r1: { a: "1" }, r3: { a: "3" } });
    expect(hasNoRecordList(q), "#2: survey.setValue").toBe(true);
    expect(q.value, "#2: a keyed answer").toEqual({ r1: { a: "1" }, r3: { a: "3" } });

    q.visibleRows[1].cells[0].question.value = "2";
    expect(!!(<any>q)._dataList, "#3: a cell edit writes through the record list it creates").toBe(true);
    expect((<any>q)._pageValidation, "#3: no page validation without paging").toBeUndefined();
    expect(q.value, "#3: the edited row joins the keyed answer").toEqual({ r1: { a: "1" }, r2: { a: "2" }, r3: { a: "3" } });

    survey.setValue("showAll", true);
    expect(q.visibleRows.length, "#4: the third row is visible").toBe(3);
    survey.setValue("showAll", false);
    expect(q.visibleRows.length, "#4: the third row is hidden again").toBe(2);

    survey.validate();
    expect((<any>q)._pageValidation, "#5: validate").toBeUndefined();

    survey.clearInvisibleValues = "onComplete";
    survey.doComplete();
    expect((<any>q)._pageValidation, "#6: complete").toBeUndefined();
    expect(q.value, "#6: the hidden row's answer is cleared, nothing is padded").toEqual({ r1: { a: "1" }, r2: { a: "2" } });
    expect(Array.isArray(q.value), "#6: never an array").toBe(false);

    q.dispose();
    expect((<any>q)._pageValidation, "#7: dispose").toBeUndefined();
  });
  // The base generates no rows of its own (generateRows returns null; visibleRows and validate()
  // throw on it), so it is driven through its value only.
  test("the concrete matrix base creates no record list", () => {
    const q = new QuestionMatrixDropdownModelBase("q");
    q.addColumn("a");
    q.rows = ["r1", "r2"];
    q.value = { r1: { a: 1 } };
    expect(hasNoRecordList(q), "#1: value").toBe(true);
    q.value = { r1: { a: 1 }, r2: { a: 2 } };
    expect(q.value, "#2: a keyed answer").toEqual({ r1: { a: 1 }, r2: { a: 2 } });
    expect(hasNoRecordList(q), "#2").toBe(true);
    q.dispose();
    expect(hasNoRecordList(q), "#3: dispose").toBe(true);
  });
  test("the concrete matrix base has an empty record list whose membership is fixed", () => {
    const q = new QuestionMatrixDropdownModelBase("q");
    q.addColumn("a");
    q.rows = ["r1", "r2"];
    const list = q["dataList"];
    expect(list.loadedCount, "#1: no records").toBe(0);
    expect(list.add({ a: 1 }), "#2: add is refused").toBe(-1);
    expect(list.loadedCount, "#3: still none").toBe(0);
    expect(q.value, "#4: nothing is written").toBeUndefined();
    q.dispose();
  });
  test("fixed matrix: building, reading, assigning, validating and completing create no record list", () => {
    const survey = new SurveyModel({
      elements: [{
        type: "matrixdropdown", name: "q", isRequired: true,
        columns: [{ name: "a", cellType: "text", isRequired: true, totalType: "count" }, { name: "b", cellType: "text", isUnique: true }],
        rows: ["r1", "r2", "r3"], detailPanelMode: "underRow", detailElements: [{ type: "text", name: "d" }]
      }]
    });
    const q = <QuestionMatrixDropdownModel>survey.getQuestionByName("q");
    expect(hasNoRecordList(q), "#1: the load").toBe(true);
    expect(q.visibleRows.length, "#2: the rows").toBe(3);
    expect(q.renderedTable.rows.length > 0, "#2: the rendered table").toBe(true);
    expect(hasNoRecordList(q), "#2").toBe(true);
    survey.setValue("q", { r1: { a: "1", b: "x" }, r2: { a: "2", b: "y" }, r3: { a: "3", b: "z" } });
    expect(hasNoRecordList(q), "#3: survey.setValue").toBe(true);
    q.getFilteredData();
    q.getDisplayValue(true);
    q.getPlainData();
    q.getProgressInfo();
    expect(hasNoRecordList(q), "#4: the value-level reads").toBe(true);
    expect(survey.validate(), "#5: validate").toBe(true);
    expect(hasNoRecordList(q), "#5").toBe(true);
    survey.doComplete();
    expect(hasNoRecordList(q), "#6: complete").toBe(true);
  });
  test("fixed matrix: the paging seams answer as a matrix without a list", () => {
    const survey = new SurveyModel({
      elements: [{
        type: "matrixdropdown", name: "q",
        columns: [{ name: "a", cellType: "text", isRequired: true }, { name: "b", cellType: "text" }],
        rows: ["r1", "r2", "r3", "r4"],
        rowsVisibleIf: "{item} != 'r2'",
        defaultValue: { r1: { a: "1", b: "2" }, r3: { a: "3" } }
      }]
    });
    const q = <QuestionMatrixDropdownModel>survey.getQuestionByName("q");
    const rows = q.visibleRows;
    expect(rows.length, "#1: the second row is hidden").toBe(3);
    expect(rows.map(row => row.visibleIndex), "#2: visible indexes start at 0").toEqual([0, 1, 2]);
    expect(q.getRecordNumberOffset(), "#3: no window offset").toBe(0);
    expect(q.getProgressInfo(), "#4: three visible rows of two cells").toEqual({ questionCount: 6, answeredQuestionCount: 3, requiredQuestionCount: 3, requiredAnsweredQuestionCount: 2 });
    expect(hasNoRecordList(q), "#5").toBe(true);
  });
  test("fixed matrix: a matrix without paging answers page 0 of 1 and creates no record list", () => {
    const survey = new SurveyModel({
      elements: [{ type: "matrixdropdown", name: "q", rows: ["r1", "r2", "r3"], columns: [{ name: "a", cellType: "text" }] }]
    });
    const q = <QuestionMatrixDropdownModel>survey.getQuestionByName("q");
    expect(q.visibleRows.length, "#1: every row").toBe(3);
    expect(q.pageIndex, "#2: page 0").toBe(0);
    expect(q.pageCount, "#3: of 1").toBe(1);
    expect(q.pageSize, "#4: no paging").toBe(0);
    expect(q.canGoNextPage, "#5: nothing to move to").toBe(false);
    expect(q.nextPage(), "#6: the move does not happen").toBe(false);
    expect(q.pageIndex, "#7: still page 0").toBe(0);
    expect(getSort(q), "#8: no sort").toEqual([]);
    expect(q.filterExpression, "#9: no filter").toBe("");
    expect((<any>q).dataListValue, "#10: no record list").toBeUndefined();
  });
  /* The panel keeps the page states of the questions nested in its records while it rebuilds its
     panels (the matrix that pages: page-window-touched-records.test.ts). The fixed matrix next to it
     is walked as well and has none. */
  test("nested page state: a fixed matrix in a rebuilt dynamic panel has none and creates no list", () => {
    const survey = new SurveyModel({
      elements: [{
        type: "paneldynamic", name: "outer", pageSize: 1,
        templateElements: [{ type: "text", name: "id" }, {
          type: "matrixdynamic", name: "paged", rowCount: 0, pageSize: 1,
          columns: [{ name: "a", cellType: "text" }]
        }, {
          type: "matrixdropdown", name: "fixed", rows: ["r1", "r2"],
          columns: [{ name: "a", cellType: "text" }]
        }]
      }]
    });
    survey.data = { outer: [{ id: 0, paged: [{ a: "0" }, { a: "1" }, { a: "2" }] }, { id: 1 }] };
    const outer = <QuestionPanelDynamicModel>survey.getQuestionByName("outer");
    const questionOf = (name: string): any => outer.panels[0].getQuestionByName(name);
    const getPageState = (q: any): any => q.getPageState();
    const paged = <QuestionMatrixDynamicModel>questionOf("paged");
    const fixed = <QuestionMatrixDropdownModel>questionOf("fixed");
    paged.pageIndex = 1;
    paged.visibleRows[0].cells[0].question.value = "x";
    paged.pageIndex = 0;
    expect(getPageState(paged).edited, "#1: the paged matrix keeps an edited record off its page").toEqual([1]);
    expect(getPageState(fixed), "#2: the fixed matrix has no page state").toBeUndefined();
    expect(hasNoRecordList(fixed), "#3").toBe(true);

    outer.sort([{ field: "id", direction: "desc" }]);
    outer.sort([{ field: "id", direction: "asc" }]);
    const newFixed = <QuestionMatrixDropdownModel>questionOf("fixed");
    expect(newFixed === fixed, "#4: the panel was rebuilt").toBe(false);
    expect(questionOf("id").value, "#5: for the same record").toBe(0);
    expect(getPageState(newFixed), "#6: the new fixed matrix has no page state").toBeUndefined();
    expect(hasNoRecordList(newFixed), "#7: and no list").toBe(true);
    expect(newFixed.value, "#8: its answer is untouched").toBeUndefined();
  });
});

/* An assignment refreshes the objects whose record changed. A row of the fixed matrix whose record the
   assigned answer does not hold is refreshed too: a row added at runtime has no record before or after
   the assignment, and its expressions still have to write. */
describe("Records question: the objects an assignment refreshes", () => {
  test("fixed matrix: a row added at runtime writes its expression when the answer is assigned", () => {
    const survey = new SurveyModel({
      elements: [{ type: "matrixdropdown", name: "m", rows: ["r1", "r2", "r3"],
        columns: [{ name: "a", cellType: "text" }, { name: "e", cellType: "expression", expression: "{row.n} + 1" }] }]
    });
    const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("m");
    matrix.visibleRows;
    matrix.rows.push(new ItemValue("r4"));
    matrix.value = { r3: { a: "z" } };
    expect(survey.data.m.r4, "#1").toEqual({ e: 1 });
    expect(survey.data.m.r3, "#2").toEqual({ a: "z", e: 1 });
  });
  test("fixed matrix: a row without a record is refreshed by an assignment, and nothing is written for it", () => {
    const survey = new SurveyModel({
      elements: [{ type: "matrixdropdown", name: "m", rows: ["r1", "r2", "r3"], columns: [{ name: "a", cellType: "text" }] }]
    });
    const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("m");
    matrix.value = { r1: { a: "1" } };
    const spies = matrix.visibleRows.map(row => vi.spyOn(row, "updateFromRecord"));
    matrix.value = { r1: { a: "1" }, r2: { a: "2" } };
    expect(spies.map(spy => spy.mock.calls.length), "#1: r2 changed, r3 has no record").toEqual([0, 1, 1]);
    expect(matrix.value, "#2").toEqual({ r1: { a: "1" }, r2: { a: "2" } });
  });
});

describe("Records question: value assignment", () => {
  function createPagedMatrix(): QuestionMatrixDynamicModel {
    const survey = new SurveyModel({
      elements: [{ type: "matrixdynamic", name: "q", rowCount: 3, pageSize: 2, columns: [{ name: "a", cellType: "text" }] }]
    });
    const q = <QuestionMatrixDynamicModel>survey.getQuestionByName("q");
    expect(q.visibleRows.length, "the page is built").toBe(2);
    return q;
  }
  test("matrix: an assignment refreshes only the row whose record changed", () => {
    const q = createPagedMatrix();
    q.value = [{ a: "1" }, { a: "2" }, { a: "3" }];
    const rowUpdates = q.visibleRows.map(row => vi.spyOn(row, "updateFromRecord"));
    q.value = [{ a: "1" }, { a: "x" }, { a: "3" }];
    expect(rowUpdates.map(spy => spy.mock.calls.length), "#3: only the row whose record changed").toEqual([0, 1]);
    expect(q.visibleRows[1].getQuestionByName("a").value, "#5").toBe("x");
  });
  test("panel: an assignment sets the panel count", () => {
    const survey = new SurveyModel({
      elements: [{ type: "paneldynamic", name: "q", pageSize: 2, templateElements: [{ type: "text", name: "a" }] }]
    });
    const q = <QuestionPanelDynamicModel>survey.getQuestionByName("q");
    q.value = [{ a: "1" }];
    q.value = [{ a: "1" }, { a: "2" }, { a: "3" }];
    expect(q.panelCount, "#5").toBe(3);
  });
  test("an assignment made from inside another one wins", () => {
    const q = createPagedMatrix();
    let isReassigned = false;
    q.valueChangedCallback = (): void => {
      if (isReassigned) return;
      isReassigned = true;
      q.value = [{ a: "x" }, { a: "y" }, { a: "z" }];
    };
    q.value = [{ a: "1" }, { a: "2" }, { a: "3" }];
    expect(q.value, "#4").toEqual([{ a: "x" }, { a: "y" }, { a: "z" }]);
  });
});

describe("Records question: dispose", () => {
  test("matrix: dispose disposes the questions of the rows", () => {
    const survey = new SurveyModel({
      elements: [{ type: "matrixdynamic", name: "q", rowCount: 3, pageSize: 2, columns: [{ name: "a", cellType: "text" }] }]
    });
    const q = <QuestionMatrixDynamicModel>survey.getQuestionByName("q");
    expect(q.visibleRows.length, "the rows are built").toBe(2);
    const rows = q.visibleRows;
    q.dispose();
    expect(rows.every(row => row.cells.every(cell => cell.question.isDisposed)), "#1: the questions of every row").toBe(true);
  });
  test("panel: dispose disposes the template", () => {
    const survey = new SurveyModel({
      elements: [{ type: "paneldynamic", name: "q", pageSize: 2, templateElements: [{ type: "text", name: "a" }] }]
    });
    const q = <QuestionPanelDynamicModel>survey.getQuestionByName("q");
    q.value = [{ a: "1" }, { a: "2" }, { a: "3" }];
    const templateDispose = vi.spyOn(q.template, "dispose");
    q.dispose();
    expect(templateDispose, "#2").toHaveBeenCalledTimes(1);
  });
});

describe("Records question: dispose of the pager", () => {
  test("dispose disposes the pager actions of the matrix and the panel", () => {
    const survey = new SurveyModel({ elements: [
      { type: "matrixdynamic", name: "m", rowCount: 3, pageSize: 2, columns: [{ name: "a", cellType: "text" }] },
      { type: "paneldynamic", name: "p", panelCount: 3, pageSize: 2, templateElements: [{ type: "text", name: "a" }] }] });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("p");
    const matrixPager = matrix.recordsBar.pagerActions;
    const panelPager = panel.recordsBar.pagerActions;
    matrix.dispose();
    panel.dispose();
    expect(matrixPager.isDisposed, "#1: matrix").toBe(true);
    expect(panelPager.isDisposed, "#2: panel").toBe(true);
  });
});

describe("Records questions: one API across the three types", () => {
  interface IKind {
    type: string;
    json: any;
    data: any;
    // The record the filter below hides, read from the value.
    hiddenRecord(value: any): any;
    shown(q: any): Array<any>;
  }
  const kinds: Array<IKind> = [
    {
      type: "matrixdropdown",
      json: { rows: ["r1", "r2", "r3"], columns: [{ name: "a", cellType: "text" }] },
      data: { r1: { a: "1" }, r2: { a: "2" }, r3: { a: "3" } },
      hiddenRecord: (value: any): any => value.r2,
      shown: (q: any): Array<any> => q.visibleRows.map((row: any) => row.getQuestionByName("a").value)
    },
    {
      type: "matrixdynamic",
      json: { rowCount: 3, columns: [{ name: "a", cellType: "text" }] },
      data: [{ a: "1" }, { a: "2" }, { a: "3" }],
      hiddenRecord: (value: any): any => value[1],
      shown: (q: any): Array<any> => q.visibleRows.map((row: any) => row.getQuestionByName("a").value)
    },
    {
      type: "paneldynamic",
      json: { templateElements: [{ type: "text", name: "a" }] },
      data: [{ a: "1" }, { a: "2" }, { a: "3" }],
      hiddenRecord: (value: any): any => value[1],
      shown: (q: any): Array<any> => q.panels.map((panel: any) => panel.getQuestionByName("a").value)
    }
  ];
  const create = (kind: IKind, extra?: any): any => {
    const survey = new SurveyModel({ elements: [Object.assign({ type: kind.type, name: "q" }, kind.json, extra)] });
    survey.data = { q: kind.data };
    return survey.getQuestionByName("q");
  };
  kinds.forEach(kind => {
    test("paging, sorting, filtering and the record list, " + kind.type, () => {
      const q = create(kind, { pageSize: 2 });
      expect(q.pageSize, "#1: from JSON").toBe(2);
      q.pageSize = 1;
      expect(q.pageSize, "#1: set through pageSize").toBe(1);
      expect(q["dataList"].loadedCount, "#2: the record list").toBe(3);
      expect(q.pageCount, "#3").toBe(3);
      q.pageIndex = 1;
      expect([q.pageIndex, kind.shown(q)], "#4: the page moves").toEqual([1, ["2"]]);
      const sorted = create(kind, { sortCriteria: [{ field: "a", direction: "desc" }] });
      expect(sorted.toJSON().sortCriteria, "#5: sortCriteria round-trips through JSON").toEqual([{ field: "a", direction: "desc" }]);
      expect(kind.shown(sorted), "#5: applied").toEqual(["3", "2", "1"]);
      const filtered = create(kind, { filterExpression: "{a} != '2'" });
      expect(kind.shown(filtered), "#6: the filter hides a record").toEqual(["1", "3"]);
      expect(kind.hiddenRecord(filtered.value), "#6: the value keeps it").toEqual({ a: "2" });
    });
  });
  /* A page move swaps the shown records at once: the question blocks its animations for the move
     and releases them after it, whatever the move answers. */
  const recordAnimationsInMoves = (q: any): Array<string> => {
    const log: Array<string> = [];
    const paging = q["paging"];
    ["goToPage", "nextPage", "prevPage"].forEach(name => {
      const original = paging[name].bind(paging);
      vi.spyOn(paging, name).mockImplementation((...args: Array<any>) => {
        log.push(name + ":" + q.animationAllowed);
        return original(...args);
      });
    });
    return log;
  };
  kinds.forEach(kind => {
    test("a page move runs without animations, " + kind.type, () => {
      settings.animationEnabled = true;
      const q = create(kind, { pageSize: 1 });
      q.enableOnElementRerenderedEvent();
      expect(q.animationAllowed, "#1: animations are on before the moves").toBe(true);
      const log = recordAnimationsInMoves(q);
      expect([q.nextPage(), q.pageIndex, kind.shown(q)], "#2: next").toEqual([true, 1, ["2"]]);
      expect(q.animationAllowed, "#2: released after next").toBe(true);
      expect([q.goToPage(2), q.pageIndex, kind.shown(q)], "#3: go to").toEqual([true, 2, ["3"]]);
      expect(q.animationAllowed, "#3: released after go to").toBe(true);
      expect([q.prevPage(), q.pageIndex, kind.shown(q)], "#4: prev").toEqual([true, 1, ["2"]]);
      expect(q.animationAllowed, "#4: released after prev").toBe(true);
      expect(log, "#5: blocked during every move").toEqual(["nextPage:false", "goToPage:false", "prevPage:false"]);
    });
  });
  test("a page move that does not happen releases the animations", () => {
    settings.animationEnabled = true;
    const survey = new SurveyModel({
      elements: [{ type: "paneldynamic", name: "q", pageSize: 1, panelCount: 2, templateElements: [{ type: "text", name: "a", isRequired: true }] }]
    });
    const q = <QuestionPanelDynamicModel>survey.getQuestionByName("q");
    q.enableOnElementRerenderedEvent();
    const log = recordAnimationsInMoves(q);
    expect(q.prevPage(), "#1: no page before the first").toBe(false);
    expect(q.nextPage(), "#2: the first page has an error").toBe(false);
    expect(q.pageIndex, "#3: still the first page").toBe(0);
    expect(log, "#4: blocked during both moves").toEqual(["prevPage:false", "nextPage:false"]);
    expect(q.animationAllowed, "#5: released").toBe(true);
  });
  test("a page move keeps a block the question already had", () => {
    settings.animationEnabled = true;
    const q = create(kinds[2], { pageSize: 1 });
    q.enableOnElementRerenderedEvent();
    q.blockAnimations();
    q.nextPage();
    expect(q.animationAllowed, "#1: the outer block holds").toBe(false);
    q.releaseAnimations();
    expect(q.animationAllowed, "#2: released by its owner").toBe(true);
  });
  /* A sort and a filter rebuild the panels for the new view: the shown panels are swapped at once,
     so the question blocks its animations for the rebuild and releases them after it. */
  test("paneldynamic: sorting and filtering run without animations", () => {
    settings.animationEnabled = true;
    const q = create(kinds[2]);
    q.enableOnElementRerenderedEvent();
    expect(q.animationAllowed, "#1: animations are on before the changes").toBe(true);
    const log: Array<boolean> = [];
    const rebuild = q["rebuildPanelsFromDataListCore"].bind(q);
    vi.spyOn(q, "rebuildPanelsFromDataListCore").mockImplementation((...args: Array<any>) => {
      log.push(q.animationAllowed);
      return rebuild(...args);
    });
    q.sort([{ field: "a", direction: "desc" }]);
    expect(kinds[2].shown(q), "#2: sorted").toEqual(["3", "2", "1"]);
    expect(q.animationAllowed, "#2: released after the sort").toBe(true);
    q.filterExpression = "{a} != '2'";
    expect(kinds[2].shown(q), "#3: filtered").toEqual(["3", "1"]);
    expect(q.animationAllowed, "#3: released after the filter").toBe(true);
    expect(log, "#4: blocked during both rebuilds").toEqual([false, false]);
  });
  test("the single-select matrix has none of these members, and its answer, rows and JSON are its own", () => {
    const json = { type: "matrix", name: "m", columns: ["c1", "c2"], rows: ["r1", "r2"] };
    const survey = new SurveyModel({ elements: [json] });
    survey.data = { m: { r1: "c2" } };
    const m: any = survey.getQuestionByName("m");
    ["pageSize", "sortCriteria", "sort", "filterExpression", "getDataList", "pagerActions", "recordsBar", "pageIndex"].forEach(name => {
      expect(name in m, "#1: " + name).toBe(false);
    });
    expect(m.value, "#2: the answer").toEqual({ r1: "c2" });
    expect(m.visibleRows.map((row: any) => row.name), "#3: the rows").toEqual(["r1", "r2"]);
    expect(m.toJSON(), "#4: the JSON").toEqual({ name: "m", columns: ["c1", "c2"], rows: ["r1", "r2"] });
  });
});

describe("Records questions: the serialized page size", () => {
  const recordJsons: Array<any> = [
    { type: "matrixdropdown", rows: ["r1", "r2", "r3"], columns: [{ name: "a", cellType: "text" }] },
    { type: "matrixdynamic", rowCount: 3, columns: [{ name: "a", cellType: "text" }] },
    { type: "paneldynamic", panelCount: 3, templateElements: [{ type: "text", name: "a" }] }
  ];
  recordJsons.forEach(json => {
    test("pageSize is the serialized page size, " + json.type, () => {
      const prop = Serializer.findProperty(json.type, "pageSize");
      expect([prop.defaultValue, prop.minValue, prop.visible], "#1: the property").toEqual([0, 0, true]);
      const survey = new SurveyModel({ elements: [Object.assign({ name: "q", pageSize: 2 }, json)] });
      const q: any = survey.getQuestionByName("q");
      expect([q.pageSize, q.pageCount], "#2: it pages").toEqual([2, 2]);
      expect(q.toJSON().pageSize, "#3: it is saved").toBe(2);
    });
  });
});

/* settings.maxPageSize caps the page size of every records question while it pages; the type settings
   (settings.matrix.maxRowCount, settings.panel.maxPanelCount) limit the total without paging only. */
describe("Records questions: settings.maxPageSize caps the page size", () => {
  interface IPagedKind {
    type: string;
    create(count: number, json?: any): any;
    // The rows or panels built on the page.
    shown(q: any): number;
  }
  interface IDynamicKind extends IPagedKind {
    count(q: any): number;
    add(q: any): void;
    canAdd(q: any): boolean;
    setTypeSetting(val: number): void;
  }
  const createQuestion = (json: any, data?: Array<any>): any => {
    const survey = new SurveyModel({ elements: [Object.assign({ name: "q" }, json)] });
    if (!!data) survey.data = { q: data };
    return survey.getQuestionByName("q");
  };
  const records = (count: number): Array<any> => {
    const res: Array<any> = [];
    for (let i = 0; i < count; i++) res.push({ a: String(i) });
    return res;
  };
  const fixedMatrix: IPagedKind = {
    type: "matrixdropdown",
    create: (count: number, json?: any): any => createQuestion(Object.assign({ type: "matrixdropdown",
      rows: records(count).map((rec: any) => "r" + rec.a), columns: [{ name: "a", cellType: "text" }] }, json)),
    shown: (q: any): number => q.visibleRows.length
  };
  const dynamicMatrix: IDynamicKind = {
    type: "matrixdynamic",
    create: (count: number, json?: any): any => createQuestion(Object.assign({ type: "matrixdynamic", rowCount: 0,
      columns: [{ name: "a", cellType: "text" }] }, json), records(count)),
    shown: (q: any): number => q.visibleRows.length,
    count: (q: any): number => q.rowCount,
    add: (q: any): void => q.addRow(),
    canAdd: (q: any): boolean => q.canAddRow,
    setTypeSetting: (val: number): void => { settings.matrix.maxRowCount = val; }
  };
  const dynamicPanel: IDynamicKind = {
    type: "paneldynamic",
    create: (count: number, json?: any): any => createQuestion(Object.assign({ type: "paneldynamic",
      templateElements: [{ type: "text", name: "a" }] }, json), records(count)),
    shown: (q: any): number => q.panels.length,
    count: (q: any): number => q.panelCount,
    add: (q: any): void => q.addPanel(),
    canAdd: (q: any): boolean => q.canAddPanel,
    setTypeSetting: (val: number): void => { settings.panel.maxPanelCount = val; }
  };
  const allKinds: Array<IPagedKind> = [fixedMatrix, dynamicMatrix, dynamicPanel];
  const dynamicKinds: Array<IDynamicKind> = [dynamicMatrix, dynamicPanel];
  const maxPageSize = settings.maxPageSize;
  const maxRowCount = settings.matrix.maxRowCount;
  const maxPanelCount = settings.panel.maxPanelCount;
  afterEach(() => {
    settings.maxPageSize = maxPageSize;
    settings.matrix.maxRowCount = maxRowCount;
    settings.panel.maxPanelCount = maxPanelCount;
  });
  test("settings.maxPageSize defaults to 100", () => {
    expect(settings.maxPageSize).toBe(100);
  });
  allKinds.forEach(kind => {
    test("pageSize above settings.maxPageSize pages by settings.maxPageSize and keeps its own value, " + kind.type, () => {
      settings.maxPageSize = 3;
      const q = kind.create(7, { pageSize: 5 });
      expect(q.listPageSize, "#1: the size the list pages by").toBe(3);
      expect(kind.shown(q), "#2: built on page 0").toBe(3);
      expect(q.pageCount, "#3").toBe(3);
      expect(q.pageSize, "#4: the property keeps the authored value").toBe(5);
      expect(q.toJSON().pageSize, "#5: and so does its JSON").toBe(5);
    });
    test("the type setting does not cap the page while paging is on, " + kind.type, () => {
      settings.matrix.maxRowCount = 2;
      settings.panel.maxPanelCount = 2;
      const q = kind.create(6, { pageSize: 4 });
      expect(q.listPageSize, "#1").toBe(4);
      expect(kind.shown(q), "#2: the page holds pageSize objects").toBe(4);
    });
    test("settings.maxPageSize is ignored without paging, " + kind.type, () => {
      settings.maxPageSize = 2;
      const q = kind.create(5);
      expect(q.listPageSize, "#1: no paging").toBe(0);
      expect(kind.shown(q), "#2: every object is built on the one page").toBe(5);
    });
    test.each([0, -1, NaN, "3"])("settings.maxPageSize %o is no cap, " + kind.type, (val: any) => {
      settings.maxPageSize = val;
      settings.matrix.maxRowCount = 2;
      settings.panel.maxPanelCount = 2;
      const q = kind.create(6, { pageSize: 4 });
      expect(q.listPageSize, "#1: the authored pageSize").toBe(4);
      expect(kind.shown(q), "#2").toBe(4);
    });
  });
  dynamicKinds.forEach(kind => {
    test("settings.maxPageSize does not limit the total, " + kind.type, () => {
      settings.maxPageSize = 2;
      const q = kind.create(5, { pageSize: 2 });
      kind.add(q);
      expect(kind.count(q), "#1: the add is not blocked").toBe(6);
      expect(q.pageCount, "#2").toBe(3);
    });
    test("without paging the type setting still limits the total, " + kind.type, () => {
      kind.setTypeSetting(4);
      const q = kind.create(4);
      expect(kind.canAdd(q), "#1: 4 of 4").toBe(false);
    });
  });
});

describe("Records questions: value-change notifications", () => {
  const ownerJsons: Array<any> = [
    { type: "matrixdynamic", rowCount: 1, columns: [{ name: "a", cellType: "text" }] },
    { type: "matrixdropdown", rows: ["r1"], columns: [{ name: "a", cellType: "text" }] },
    { type: "paneldynamic", panelCount: 1, templateElements: [{ type: "text", name: "a" }] }
  ];
  ownerJsons.forEach(json => {
    // A matrix has never checked its own validators again on another question's change; the panel has.
    const isCheckedAgain = json.type === "paneldynamic";
    const name = isCheckedAgain ? "the question's own validator that reads another question is checked again when that question changes, "
      : "a matrix's own validator that reads another question is not checked again when that question changes, ";
    test(name + json.type, () => {
      const survey = new SurveyModel({
        elements: [
          { type: "text", name: "t" },
          Object.assign({ name: "q", validators: [{ type: "expression", expression: "{t} = 1" }] }, json)
        ]
      });
      const q = survey.getQuestionByName("q");
      expect(q.validate(true), "#1: t is empty").toBe(false);
      expect(q.errors.length, "#1: the error is shown").toBe(1);
      survey.setValue("t", 1);
      if (isCheckedAgain) {
        expect(q.errors.length, "#2: t = 1 clears it").toBe(0);
        return;
      }
      expect(q.errors.length, "#2: the error stays until the matrix is validated").toBe(1);
      expect(q.validate(true), "#3").toBe(true);
      expect(q.errors.length, "#3: validated, it is gone").toBe(0);
    });
  });
  test("dynamic panel: a write in a panel re-checks the {panel.x} validator of that panel only", () => {
    const survey = new SurveyModel({
      elements: [{
        type: "paneldynamic", name: "q", panelCount: 2,
        templateElements: [
          { type: "text", name: "q1" },
          { type: "text", name: "q2", validators: [{ type: "expression", expression: "{panel.q1} + {panel.q2} <= 10" }] }
        ]
      }]
    });
    const q = <QuestionPanelDynamicModel>survey.getQuestionByName("q");
    const first = q.panels[0];
    const second = q.panels[1];
    first.getQuestionByName("q1").value = 5;
    first.getQuestionByName("q2").value = 8;
    const firstQ2 = first.getQuestionByName("q2");
    expect(firstQ2.validate(true), "#1").toBe(false);
    const spy = vi.spyOn(firstQ2, "onAnyValueChanged");
    second.getQuestionByName("q1").value = 1;
    expect(spy.mock.calls.filter(call => call[0] === "panel").length, "#2: another panel's write does not reach it").toBe(0);
    expect(firstQ2.errors.length, "#2: the error stays").toBe(1);
    first.getQuestionByName("q1").value = 1;
    expect(spy.mock.calls.filter(call => call[0] === "panel").length, "#3: its own panel's write does, once").toBe(1);
    expect(firstQ2.errors.length, "#3: 1 + 8 <= 10").toBe(0);
  });
  [
    { type: "matrixdynamic", rowCount: 2 },
    { type: "matrixdropdown", rows: ["r1", "r2"] }
  ].forEach(json => {
    test("a write in a row re-checks the {row.x} validators of that row only, detail panel included, " + json.type, () => {
      const survey = new SurveyModel({
        elements: [Object.assign({
          name: "q", detailPanelMode: "underRow",
          columns: [
            { name: "a", cellType: "text" },
            { name: "b", cellType: "text", validators: [{ type: "expression", expression: "{row.a} + {row.b} <= 10" }] }
          ],
          detailElements: [
            { type: "text", name: "d", validators: [{ type: "expression", expression: "{row.a} + {row.d} <= 10" }] }
          ]
        }, json)]
      });
      const q = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("q");
      const first = q.visibleRows[0];
      const second = q.visibleRows[1];
      first.showDetailPanel();
      first.getQuestionByName("a").value = 5;
      first.getQuestionByName("b").value = 8;
      first.getQuestionByName("d").value = 9;
      const b = first.getQuestionByName("b");
      const d = first.getQuestionByName("d");
      expect(b.validate(true), "#1: b").toBe(false);
      expect(d.validate(true), "#1: d").toBe(false);
      const spy = vi.spyOn(d, "onAnyValueChanged");
      second.getQuestionByName("a").value = 1;
      expect(spy.mock.calls.filter(call => call[0] === "row").length, "#2: another row's write does not reach it").toBe(0);
      expect([b.errors.length, d.errors.length], "#2: the errors stay").toEqual([1, 1]);
      first.getQuestionByName("a").value = 1;
      expect(spy.mock.calls.filter(call => call[0] === "row").length, "#3: its own row's write does, once").toBe(1);
      expect([b.errors.length, d.errors.length], "#3: both are valid now").toEqual([0, 0]);
    });
  });
  [
    { type: "matrixdynamic", rowCount: 0, columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "text", setValueIf: "{row.a} = 1", setValueExpression: "'set'" }] },
    { type: "paneldynamic", templateElements: [{ type: "text", name: "a" }, { type: "text", name: "b", setValueIf: "{panel.a} = 1", setValueExpression: "'set'" }] }
  ].forEach(json => {
    test("a value assigned before the objects are built runs their triggers on the first build, " + json.type, () => {
      // On the second page: nothing renders the question before the value is assigned.
      const survey = new SurveyModel({ pages: [{ elements: [{ type: "text", name: "t" }] }, { elements: [Object.assign({ name: "q" }, json)] }] });
      const q: any = survey.getQuestionByName("q");
      expect(!!q.areObjectsBuilt(), "#1: nothing is built yet").toBe(false);
      survey.setValue("q", [{ a: 1 }, { a: 2 }]);
      expect(!!q.areObjectsBuilt(), "#2: the assignment builds nothing").toBe(false);
      if (json.type === "paneldynamic") {
        q.onFirstRendering();
      } else {
        q.visibleRows;
      }
      expect(q.value, "#3: the first build ran the triggers of the record whose a = 1").toEqual([{ a: 1, b: "set" }, { a: 2 }]);
    });
  });
});

describe("Records questions: writes through an item", () => {
  interface IWriteKind {
    type: string;
    variable: string;
    // elements: the cells or template questions, a text question by default.
    create(elements: Array<any>, extra?: any): any;
    items(q: any): Array<any>;
    question(q: any, index: number, name: string): any;
    record(q: any, index: number): any;
    value(records: Array<any>): any;
  }
  const writeKinds: Array<IWriteKind> = [
    {
      type: "matrixdynamic", variable: "row",
      create: (elements, extra) => Object.assign({ type: "matrixdynamic", rowCount: 2, columns: elements.map(e => Object.assign({ cellType: "text" }, e)) }, extra),
      items: q => q.visibleRows,
      question: (q, index, name) => q.visibleRows[index].getQuestionByName(name),
      record: (q, index) => Array.isArray(q.value) ? q.value[index] : undefined,
      value: records => records
    },
    {
      type: "matrixdropdown", variable: "row",
      create: (elements, extra) => Object.assign({ type: "matrixdropdown", rows: ["r0", "r1"], columns: elements.map(e => Object.assign({ cellType: "text" }, e)) }, extra),
      items: q => q.visibleRows,
      question: (q, index, name) => q.visibleRows[index].getQuestionByName(name),
      record: (q, index) => !!q.value ? q.value["r" + index] : undefined,
      value: records => {
        const res: any = {};
        records.forEach((record, index) => { res["r" + index] = record; });
        return res;
      }
    },
    {
      type: "paneldynamic", variable: "panel",
      create: (elements, extra) => Object.assign({ type: "paneldynamic", panelCount: 2, templateElements: elements.map(e => Object.assign({ type: "text" }, e)) }, extra),
      items: q => q.panels.map((panel: any) => panel.data),
      question: (q, index, name) => q.panels[index].getQuestionByName(name),
      record: (q, index) => Array.isArray(q.value) ? q.value[index] : undefined,
      value: records => records
    }
  ];
  const createSurvey = (kind: IWriteKind, elements: Array<any>, surveyJson?: any, extra?: any): SurveyModel =>
    new SurveyModel(Object.assign({ elements: [Object.assign({ name: "q" }, kind.create(elements, extra))] }, surveyJson));
  // The trigger of b logs the value of a it ran with.
  const withTrigger = (kind: IWriteKind): Array<any> => [{ name: "a" },
    { name: "b", setValueIf: "{" + kind.variable + ".a} notempty", setValueExpression: "logRecordTrigger({" + kind.variable + ".a})" }];
  function logEvents(survey: SurveyModel, transform?: (value: any) => any): Array<string> {
    const log: Array<string> = [];
    FunctionFactory.Instance.register("logRecordTrigger", (params: Array<any>): any => {
      log.push("trigger:" + params[0]);
      return "t:" + params[0];
    });
    survey.onValueChanging.add((_, options) => { log.push("changing:" + options.name); });
    survey.onValueChanged.add((_, options) => { log.push("changed:" + options.name); });
    survey.onMatrixCellValueChanging.add((_, options) => {
      log.push("cellChanging:" + options.columnName + "=" + options.value);
      if (!!transform) options.value = transform(options.value);
    });
    survey.onMatrixCellValueChanged.add((_, options) => { log.push("cellChanged:" + options.columnName + "=" + options.value); });
    survey.onDynamicPanelValueChanged.add((_, options) => { log.push("panelChanged:" + options.name + "=" + options.value); });
    return log;
  }
  const matrixEditLog = ["cellChanging:a=x", "changing:q", "changed:q", "cellChanged:a=x", "trigger:x",
    "cellChanging:b=t:x", "changing:q", "changed:q", "cellChanged:b=t:x"];
  const editLogs: { [type: string]: Array<string> } = {
    matrixdynamic: matrixEditLog,
    matrixdropdown: matrixEditLog,
    paneldynamic: ["changing:q", "changed:q", "panelChanged:a=x", "trigger:x", "changing:q", "changed:q", "panelChanged:b=t:x"]
  };
  writeKinds.forEach(kind => {
    test("a child edit stores the record and runs the callbacks and the trigger in their order, " + kind.type, () => {
      const survey = createSurvey(kind, withTrigger(kind));
      const q = survey.getQuestionByName("q");
      const log = logEvents(survey);
      try {
        kind.question(q, 0, "a").value = "x";
        expect(log, "#1").toEqual(editLogs[kind.type]);
        expect(kind.record(q, 0), "#2").toEqual({ a: "x", b: "t:x" });
        expect(kind.question(q, 0, "b").value, "#3").toBe("t:x");
      } finally {
        FunctionFactory.Instance.unregister("logRecordTrigger");
      }
    });
    test("a write that does not change the stored field fires no value change and no trigger, " + kind.type, () => {
      const survey = createSurvey(kind, withTrigger(kind));
      const q = survey.getQuestionByName("q");
      const log = logEvents(survey);
      try {
        kind.question(q, 0, "a").value = "x";
        log.length = 0;
        kind.items(q)[0].setValue("a", "x");
        expect(log.filter(entry => entry.indexOf("cellChanging") !== 0), "#1").toEqual([]);
        expect(kind.record(q, 0), "#2").toEqual({ a: "x", b: "t:x" });
      } finally {
        FunctionFactory.Instance.unregister("logRecordTrigger");
      }
    });
    test("comments: a custom comment suffix, a value name, and record fields no question owns, " + kind.type, () => {
      const prevSuffix = settings.commentSuffix;
      settings.commentSuffix = "_note";
      try {
        // A template question stores under its value name; a matrix column under its name.
        const element = kind.type === "paneldynamic" ? { name: "a", valueName: "va" } : { name: "va" };
        const survey = createSurvey(kind, [Object.assign({ showCommentArea: true }, element), { name: "b" }]);
        const q = survey.getQuestionByName("q");
        survey.setValue("q", kind.value([{ va: "1", extra: "kept" }, { b: "2" }]));
        const a = kind.question(q, 0, element.name);
        a.comment = "c1";
        expect(kind.record(q, 0), "#1: the comment field").toEqual({ va: "1", va_note: "c1", extra: "kept" });
        a.value = "x";
        expect(kind.record(q, 0), "#2: the value name").toEqual({ va: "x", va_note: "c1", extra: "kept" });
        a.comment = "";
        expect(kind.record(q, 0), "#3: an empty comment is removed").toEqual({ va: "x", extra: "kept" });
        expect(kind.record(q, 1), "#4: the other record").toEqual({ b: "2" });
      } finally {
        settings.commentSuffix = prevSuffix;
      }
    });
    test("survey.setValue on the question refreshes exactly the items whose record changed, " + kind.type, () => {
      const survey = createSurvey(kind, [{ name: "a" }]);
      const q = survey.getQuestionByName("q");
      survey.setValue("q", kind.value([{ a: "1" }, { a: "2" }]));
      const spies = kind.items(q).map(item => vi.spyOn(item, "updateFromRecord"));
      survey.setValue("q", kind.value([{ a: "1" }, { a: "y" }]));
      expect(spies.map(spy => spy.mock.calls.length), "#1").toEqual([0, 1]);
      expect([kind.question(q, 0, "a").value, kind.question(q, 1, "a").value], "#2").toEqual(["1", "y"]);
    });
    test("a callback that throws during a child write leaves later assignments refreshing the items, " + kind.type, () => {
      const survey = createSurvey(kind, [{ name: "a" }]);
      const q = survey.getQuestionByName("q");
      let isThrowing = true;
      survey.onValueChanged.add(() => {
        if (isThrowing) throw new Error("callback");
      });
      // A matrix cell write does not pass the exception on to the cell (as before); the panel's does.
      try {
        kind.question(q, 0, "a").value = "x";
      } catch(e) {
        expect((<any>e).message, "#1").toBe("callback");
      }
      isThrowing = false;
      survey.setValue("q", kind.value([{ a: "1" }, { a: "2" }]));
      expect([kind.question(q, 0, "a").value, kind.question(q, 1, "a").value], "#2").toEqual(["1", "2"]);
    });
  });
  [writeKinds[0], writeKinds[1]].forEach(kind => {
    test("an edit the cell-changing callback transforms is stored, triggered and reported transformed, " + kind.type, () => {
      const survey = createSurvey(kind, withTrigger(kind));
      const q = survey.getQuestionByName("q");
      const log = logEvents(survey, (value: any): any => String(value).toUpperCase());
      try {
        kind.question(q, 0, "a").value = "x";
        expect(log, "#1").toEqual(["cellChanging:a=x", "changing:q", "changed:q", "cellChanged:a=X", "trigger:X",
          "cellChanging:b=t:X", "changing:q", "changed:q", "cellChanged:b=T:X"]);
        expect(kind.record(q, 0), "#2").toEqual({ a: "X", b: "T:X" });
        expect(kind.question(q, 0, "a").value, "#3").toBe("X");
      } finally {
        FunctionFactory.Instance.unregister("logRecordTrigger");
      }
    });
    test("an edit the cell rejects when the survey validates on value changing is not stored, " + kind.type, () => {
      const survey = createSurvey(kind, [{ name: "a", validators: [{ type: "regex", regex: "^x" }] }], { checkErrorsMode: "onValueChanging" });
      const q = survey.getQuestionByName("q");
      const log = logEvents(survey);
      try {
        const a = kind.question(q, 0, "a");
        a.value = "bad";
        expect(log, "#1: only the cell-changing callback").toEqual(["cellChanging:a=bad"]);
        // The matrix holds the empty records of its untouched rows (Bug#12147), not the rejected edit.
        expect(q.value, "#2: nothing is stored").toEqual(kind.type === "matrixdynamic" ? [{}, {}] : undefined);
        expect([a.value, a.errors.length], "#3: the cell keeps the value and shows the error").toEqual(["bad", 1]);
        a.value = "x1";
        expect(kind.record(q, 0), "#4: a valid edit is stored").toEqual({ a: "x1" });
      } finally {
        FunctionFactory.Instance.unregister("logRecordTrigger");
      }
    });
    test("two questions on one value name in a row: either one writes the record and the other follows, " + kind.type, () => {
      const survey = createSurvey(kind, [{ name: "a" }], undefined, {
        detailPanelMode: "underRow", detailElements: [{ type: "text", name: "d", valueName: "a" }]
      });
      const q = survey.getQuestionByName("q");
      q.visibleRows[0].showDetailPanel();
      const a = kind.question(q, 0, "a");
      const d = kind.question(q, 0, "d");
      a.value = "1";
      expect([d.value, kind.record(q, 0)], "#1").toEqual(["1", { a: "1" }]);
      d.value = "2";
      expect([a.value, kind.record(q, 0)], "#2").toEqual(["2", { a: "2" }]);
    });
  });
  test("two questions on one value name in a panel: either one writes the record and the other follows", () => {
    const kind = writeKinds[2];
    const survey = createSurvey(kind, [{ name: "a" }, { name: "a2", valueName: "a" }]);
    const q = survey.getQuestionByName("q");
    kind.question(q, 0, "a").value = "1";
    expect([kind.question(q, 0, "a2").value, kind.record(q, 0)], "#1").toEqual(["1", { a: "1" }]);
    kind.question(q, 0, "a2").value = "2";
    expect([kind.question(q, 0, "a").value, kind.record(q, 0)], "#2").toEqual(["2", { a: "2" }]);
  });
  test("a write from a bound sibling refreshes the item of the same record under another sort and page, and runs its trigger once", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "paneldynamic", name: "pd", valueName: "rec", templateElements: [{ type: "text", name: "a" }] },
        {
          type: "matrixdynamic", name: "md", valueName: "rec", sortCriteria: [{ field: "s", direction: "desc" }],
          columns: [{ name: "a", cellType: "text" }, { name: "s", cellType: "text", inputType: "number" },
            { name: "b", cellType: "text", setValueIf: "{row.a} = 'z'", setValueExpression: "logRecordTrigger({row.a})" }]
        },
        { type: "paneldynamic", name: "paged", valueName: "rec", pageSize: 1, templateElements: [{ type: "text", name: "a" }] }
      ]
    });
    const log: Array<string> = [];
    FunctionFactory.Instance.register("logRecordTrigger", (params: Array<any>): any => {
      log.push("trigger:" + params[0]);
      return "t:" + params[0];
    });
    try {
      survey.data = { rec: [{ a: "1", s: 1 }, { a: "2", s: 2 }, { a: "3", s: 3 }] };
      const pd = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
      const md = <QuestionMatrixDynamicModel>survey.getQuestionByName("md");
      const paged = <QuestionPanelDynamicModel>survey.getQuestionByName("paged");
      paged.pageIndex = 1;
      expect(md.visibleRows.map(row => row.getQuestionByName("a").value), "#1: sorted").toEqual(["3", "2", "1"]);
      expect(paged.panels.map(panel => panel.getQuestionByName("a").value), "#1: the second page").toEqual(["2"]);
      const mdSpies = md.visibleRows.map(row => vi.spyOn(row, "updateFromRecord"));
      const pagedSpy = vi.spyOn(<any>paged.panels[0].data, "updateFromRecord");
      pd.panels[0].getQuestionByName("a").value = "z";
      expect(mdSpies.map(spy => spy.mock.calls.length > 0), "#2: the row of record 0 only").toEqual([false, false, true]);
      expect(pagedSpy.mock.calls.length, "#3: the page shows another record").toBe(0);
      expect(md.visibleRows[2].getQuestionByName("a").value, "#4").toBe("z");
      expect(log, "#5: the trigger of the row of record 0, once").toEqual(["trigger:z"]);
      expect(survey.data.rec, "#6").toEqual([{ a: "z", s: 1, b: "t:z" }, { a: "2", s: 2 }, { a: "3", s: 3 }]);
    } finally {
      FunctionFactory.Instance.unregister("logRecordTrigger");
    }
  });
  writeKinds.forEach(kind => {
    test("assigning a value of N records refreshes each item once, " + kind.type, () => {
      const measure = (count: number): number => {
        const records: Array<any> = [];
        const rows: Array<string> = [];
        for (let i = 0; i < count; i++) {
          records.push({ a: "v" + i });
          rows.push("r" + i);
        }
        const survey = createSurvey(kind, [{ name: "a" }], undefined, kind.type === "matrixdropdown" ? { rows: rows } : { rowCount: count, panelCount: count });
        const q = survey.getQuestionByName("q");
        const items = kind.items(q);
        expect(items.length, "built: " + count).toBe(count);
        const spy = vi.spyOn(Object.getPrototypeOf(items[0]), "updateFromRecord");
        try {
          survey.setValue("q", kind.value(records));
          return spy.mock.calls.length;
        } finally {
          spy.mockRestore();
        }
      };
      expect(measure(20), "#1").toBe(20);
      expect(measure(40), "#2").toBe(40);
    });
  });
});

describe("Records questions: an override of updateItemValue", () => {
  class CountingMatrix extends QuestionMatrixDynamicModel {
    public calls: number = 0;
    public updateItemValue(row: any, columnName: string, newRowValue: any, isDeletingValue: boolean): void {
      this.calls++;
      super.updateItemValue(row, columnName, newRowValue, isDeletingValue);
    }
  }
  class CountingPanel extends QuestionPanelDynamicModel {
    public calls: number = 0;
    public updateItemValue(item: any, name: string, val: any, isDeletingValue: boolean): void {
      this.calls++;
      super.updateItemValue(item, name, val, isDeletingValue);
    }
  }
  const readOnlySource = (): any => ({ keyField: "id", read: (): Array<any> => [{ id: 1, a: "r" }] });
  test("matrix: the override is called for a cell write, and not for an edit a source without update refuses", () => {
    const survey = new SurveyModel({});
    const page = survey.addNewPage("p");
    const matrix = new CountingMatrix("m");
    matrix.rowCount = 1;
    matrix.addColumn("a");
    page.addElement(matrix);
    matrix.visibleRows[0].getQuestionByColumnName("a").value = "x";
    expect(matrix.calls, "#1").toBe(1);
    expect(matrix.value, "#2").toEqual([{ a: "x" }]);
    matrix.dataSource = readOnlySource();
    matrix.calls = 0;
    matrix.visibleRows[0].getQuestionByColumnName("a").value = "y";
    expect(matrix.calls, "#3: refused before the override").toBe(0);
    expect(matrix.visibleRows[0].getQuestionByColumnName("a").value, "#4: the cell shows the record again").toBe("r");
  });
  test("panel: the override is called for a question write, and not for an edit a source without update refuses", () => {
    const survey = new SurveyModel({});
    const page = survey.addNewPage("p");
    const panel = new CountingPanel("p");
    panel.template.addNewQuestion("text", "a");
    page.addElement(panel);
    panel.panelCount = 1;
    panel.panels[0].getQuestionByName("a").value = "x";
    expect(panel.calls, "#1").toBe(1);
    expect(panel.value, "#2").toEqual([{ a: "x" }]);
    panel.dataSource = readOnlySource();
    panel.calls = 0;
    panel.panels[0].getQuestionByName("a").value = "y";
    expect(panel.calls, "#3: refused before the override").toBe(0);
    expect(panel.panels[0].getQuestionByName("a").value, "#4: the question shows the record again").toBe("r");
  });
});

describe("Records questions: error walks", () => {
  interface IErrorKind {
    type: string;
    variable: string;
    create(elements: Array<any>, extra?: any): any;
    items(q: any): Array<any>;
    question(q: any, index: number, name: string): any;
    value(records: Array<any>): any;
  }
  const errorKinds: Array<IErrorKind> = [
    {
      type: "matrixdynamic", variable: "row",
      create: (elements, extra) => Object.assign({ type: "matrixdynamic", rowCount: 3, columns: elements.map(e => Object.assign({ cellType: "text" }, e)) }, extra),
      items: q => q.allRows,
      question: (q, index, name) => q.allRows[index].getQuestionByName(name),
      value: records => records
    },
    {
      type: "matrixdropdown", variable: "row",
      create: (elements, extra) => Object.assign({ type: "matrixdropdown", rows: ["r0", "r1", "r2"], columns: elements.map(e => Object.assign({ cellType: "text" }, e)) }, extra),
      items: q => q.allRows,
      question: (q, index, name) => q.allRows[index].getQuestionByName(name),
      value: records => {
        const res: any = {};
        records.forEach((record, index) => { res["r" + index] = record; });
        return res;
      }
    },
    {
      type: "paneldynamic", variable: "panel",
      create: (elements, extra) => Object.assign({ type: "paneldynamic", panelCount: 3, templateElements: elements.map(e => Object.assign({ type: "text" }, e)) }, extra),
      items: q => q.panels.map((panel: any) => panel.data),
      question: (q, index, name) => q.panels[index].getQuestionByName(name),
      value: records => records
    }
  ];
  const createSurvey = (kind: IErrorKind, elements: Array<any>, extra?: any): SurveyModel =>
    new SurveyModel({ elements: [Object.assign({ name: "q" }, kind.create(elements, extra))] });
  const hiddenIf = (kind: IErrorKind): any => kind.type === "paneldynamic" ? { templateVisibleIf: "{panel.h} empty" } : { rowsVisibleIf: "{row.h} empty" };
  errorKinds.forEach(kind => {
    /* Without paging a matrix reports the errors of every row's cells, a hidden row's included, as it
       always has; the panel reports its visible panels. */
    const isHiddenReported = kind.type !== "paneldynamic";
    const name = isHiddenReported ? "getAllErrors still reports an item that was hidden after it showed an error, "
      : "getAllErrors does not report an item that was hidden after it showed an error, ";
    test(name + kind.type, () => {
      const survey = createSurvey(kind, [{ name: "a", isRequired: true }, { name: "h" }], hiddenIf(kind));
      const q = survey.getQuestionByName("q");
      kind.question(q, 2, "a").value = "valid";
      expect(q.validate(true), "#1").toBe(false);
      expect(q.getAllErrors().length, "#1: two items show an error").toBe(2);
      kind.question(q, 1, "h").value = "hide";
      expect(kind.question(q, 1, "a").errors.length, "#2: the hidden item keeps its error").toBe(1);
      expect(q.getAllErrors().length, "#2: reported or not").toBe(isHiddenReported ? 2 : 1);
      expect(q.validate(true), "#3: the question is still invalid").toBe(false);
    });
  });
  [errorKinds[0], errorKinds[1]].forEach(kind => {
    const detail = {
      detailPanelMode: "underRow",
      detailElements: [{ type: "text", name: "q2", validators: [{ type: "expression", expression: "{row.q1} + {row.q2} <= 10" }] }]
    };
    [false, true].forEach(isPaged => {
      // With paging or without, getAllErrors walks the rows, detail panels included.
      test("a detail-panel error is reported and goes away when survey.setValue makes the row valid, paged: " + isPaged + ", " + kind.type, () => {
        const survey = createSurvey(kind, [{ name: "q1", cellType: "text", inputType: "number" }],
          Object.assign({ pageSize: isPaged ? 3 : 0 }, detail));
        const q = survey.getQuestionByName("q");
        const row = q.visibleRows[0];
        row.showDetailPanel();
        row.getQuestionByName("q1").value = 5;
        row.getQuestionByName("q2").value = 8;
        expect(q.validate(true), "#1").toBe(false);
        expect(row.getQuestionByName("q2").errors.length, "#1: the detail question shows it").toBe(1);
        expect(q.getAllErrors().length, "#2: reported").toBe(1);
        survey.setValue("q", kind.value([{ q1: 1, q2: 8 }, {}, {}]));
        expect(row.getQuestionByName("q2").errors.length, "#3: re-validated").toBe(0);
        expect(q.getAllErrors().length, "#4").toBe(0);
      });
    });
    test("without paging, clearErrors clears the cells and the detail panels of every row, a hidden row's included, " + kind.type, () => {
      const survey = createSurvey(kind, [{ name: "a", isRequired: true }, { name: "h" }], Object.assign({
        detailPanelMode: "underRow",
        detailElements: [{ type: "text", name: "d", isRequired: true }]
      }, hiddenIf(kind)));
      const q = survey.getQuestionByName("q");
      kind.question(q, 2, "h").value = "hidden from the start";
      q.visibleRows[0].showDetailPanel();
      const detailPanel = q.allRows[0].detailPanel;
      expect(q.validate(true), "#1").toBe(false);
      expect(kind.question(q, 0, "a").errors.length, "#1: row 0").toBe(1);
      expect(kind.question(q, 1, "a").errors.length, "#1: row 1").toBe(1);
      expect(detailPanel.getQuestionByName("d").errors.length, "#1: the detail question").toBe(1);
      kind.question(q, 1, "h").value = "hide";
      detailPanel.getQuestionByName("d").errors = [new CustomError("the detail question")];
      q.clearErrors();
      expect(kind.question(q, 0, "a").errors.length, "#2: a visible row").toBe(0);
      expect(kind.question(q, 1, "a").errors.length, "#3: the hidden row").toBe(0);
      expect(detailPanel.getQuestionByName("d").errors.length, "#4: the detail question").toBe(0);
      expect(q.getAllErrors().length, "#5: nothing reported").toBe(0);
      expect(q.allRows[2].detailPanel === null, "#6: no detail panel is created").toBe(true);
    });
    test("with paging, clearErrors clears the rows of the page and their detail panels, the panel's own error included, and creates no detail panel, " + kind.type, () => {
      const survey = createSurvey(kind, [{ name: "a", isRequired: true }], {
        pageSize: 3,
        detailPanelMode: "underRow",
        detailElements: [{ type: "text", name: "d", isRequired: true }]
      });
      const q = survey.getQuestionByName("q");
      q.visibleRows[0].showDetailPanel();
      const detailPanel = q.allRows[0].detailPanel;
      expect(q.validate(true), "#1").toBe(false);
      expect(kind.question(q, 1, "a").errors.length, "#1: row 1").toBe(1);
      expect(detailPanel.getQuestionByName("d").errors.length, "#1: the detail question").toBe(1);
      detailPanel.errors = [new CustomError("the detail panel")];
      const detailPanels = (): Array<boolean> => q.allRows.map((row: any): boolean => row.detailPanel !== null);
      const createdBefore = detailPanels();
      q.clearErrors();
      expect(kind.question(q, 1, "a").errors.length, "#2: row 1").toBe(0);
      expect(detailPanel.getQuestionByName("d").errors.length, "#3: the detail question").toBe(0);
      expect(detailPanel.errors.length, "#4: the detail panel").toBe(0);
      expect(detailPanels(), "#5: clearErrors creates no detail panel").toEqual(createdBefore);
    });

    test("an asynchronous validator of a detail question keeps the question running validators until it answers, " + kind.type, () => {
      const results: Array<(res: any) => void> = [];
      FunctionFactory.Instance.register("recordsAsyncFunc", function (this: any) { results.push(this.returnResult); return false; }, true);
      try {
        const survey = createSurvey(kind, [{ name: "a" }], {
          detailPanelMode: "underRow",
          detailElements: [{ type: "text", name: "d", validators: [{ type: "expression", expression: "recordsAsyncFunc({row.d}) = 1" }] }]
        });
        const q = survey.getQuestionByName("q");
        q.visibleRows[0].showDetailPanel();
        q.visibleRows[0].getQuestionByName("d").value = "v";
        q.validate(true);
        expect(results.length > 0, "#1: the validator is waiting").toBe(true);
        expect(q.isRunningValidators, "#1").toBe(true);
        results.forEach(res => res(1));
        expect(q.isRunningValidators, "#2: answered").toBe(false);
      } finally {
        FunctionFactory.Instance.unregister("recordsAsyncFunc");
      }
    });
  });
  test("clearErrors clears the own error of a panel nested in a dynamic panel", () => {
    const survey = new SurveyModel({
      elements: [{ type: "paneldynamic", name: "q", panelCount: 1, templateElements: [
        { type: "panel", name: "nested", isRequired: true, elements: [{ type: "text", name: "t" }] }
      ] }]
    });
    const q = <QuestionPanelDynamicModel>survey.getQuestionByName("q");
    const nested = <any>q.panels[0].getElementByName("nested");
    expect(q.validate(true), "#1").toBe(false);
    expect(nested.errors.length, "#1").toBe(1);
    q.clearErrors();
    expect(nested.errors.length, "#2").toBe(0);
  });
  [true, false].forEach(isMatrix => {
    test("paging: the walks create no object for an edited record off the page, and leaving the page still finds its error, " + (isMatrix ? "matrix" : "panel"), () => {
      const records: Array<any> = [];
      for (let i = 0; i < 12; i++) records.push({ id: "id" + i, name: "n" + i });
      const elements = [{ name: "id" }, { name: "name", isRequired: true }];
      const survey = new SurveyModel({
        elements: [isMatrix
          ? { type: "matrixdynamic", name: "q", pageSize: 5, columns: elements.map(e => Object.assign({ cellType: "text" }, e)) }
          : { type: "paneldynamic", name: "q", pageSize: 5, templateElements: elements.map(e => Object.assign({ type: "text" }, e)) }]
      });
      survey.data = { q: records };
      const q: any = survey.getQuestionByName("q");
      const objects = (): Array<any> => isMatrix ? q.visibleRows : q.panels;
      q.pageIndex = 1;
      objects()[1].getQuestionByName("name").value = "";
      q.pageIndex = 0;
      q.clearErrors();
      expect(q.getAllErrors().length, "#1").toBe(0);
      expect(q.isRunningValidators, "#1").toBe(false);
      expect(objects().length, "#2: the page only").toBe(5);
      expect(q.getQuestionFromRecord("name", 6), "#2: no object for the edited record").toBeNull();
      expect(q.validate(true), "#3: a full validation finds the edited record").toBe(false);
      expect(q.pageIndex, "#3: on its page").toBe(1);
    });
  });
});

describe("Records questions: the object of a record", () => {
  function createDynamic(isMatrix: boolean, records: Array<any>, props: any = {}): any {
    const survey = new SurveyModel({
      elements: [isMatrix
        ? Object.assign({ type: "matrixdynamic", name: "q", columns: [{ name: "a", cellType: "text" }] }, props)
        : Object.assign({ type: "paneldynamic", name: "q", templateElements: [{ type: "text", name: "a" }] }, props)]
    });
    survey.data = { q: records };
    return survey.getQuestionByName("q");
  }
  // The objects a lookup by record answers: the rows, or the panels.
  function getObjects(q: any, isMatrix: boolean): Array<any> {
    return isMatrix ? q.visibleRows : q.panels;
  }
  // The object of a record, through its question "a": getQuestionFromRecord answers null for a record without one.
  const isObjectOf = (q: any, recordIndex: number, object: any): boolean => q.getQuestionFromRecord("a", recordIndex) === object.getQuestionByName("a");
  test("fixed matrix without a list: a record's row is found, a missing one is not, and no list is created", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdropdown", name: "q", rows: ["r1", "r2"], columns: [{ name: "a" }] }] });
    const q: any = survey.getQuestionByName("q");
    const rows = q.visibleRows;
    expect(isObjectOf(q, 1, rows[1]), "#1: the row of the second record").toBe(true);
    expect(q.getQuestionFromRecord("a", 2), "#2: past the rows").toBeFalsy();
    expect(q.getQuestionFromRecord("a", -1), "#3: a negative index").toBeNull();
    expect(hasNoRecordList(q), "#4: no list").toBe(true);
  });
  [true, false].forEach((isMatrix: boolean) => {
    const name = isMatrix ? "dynamic matrix" : "dynamic panel";
    test(name + ": with a list but no view, the record index is the object position", () => {
      const q = createDynamic(isMatrix, [{ a: "1" }, { a: "2" }, { a: "3" }]);
      q["dataList"];
      const objects = getObjects(q, isMatrix);
      expect(isObjectOf(q, 2, objects[2]), "#1: the object of the last record").toBe(true);
      expect(q.getQuestionFromRecord("a", 3), "#2: past the records").toBeFalsy();
      expect(q.getQuestionFromRecord("a", -1), "#3: a negative index").toBeNull();
    });
    test(name + ": under a sort, a record is found at the position the sort gave it", () => {
      const q = createDynamic(isMatrix, [{ a: "1" }, { a: "3" }, { a: "2" }]);
      q.sort([{ field: "a", direction: "desc" }]);
      const objects = getObjects(q, isMatrix);
      expect(isObjectOf(q, 1, objects[0]), "#1: the largest value is first").toBe(true);
      expect(isObjectOf(q, 2, objects[1]), "#2: then the middle one").toBe(true);
      expect(isObjectOf(q, 0, objects[2]), "#3: the smallest value is last").toBe(true);
    });
    test(name + ": under paging, a record off the page has no object and the lookup builds none", () => {
      const records: Array<any> = [];
      for (let i = 0; i < 12; i++) records.push({ a: "v" + i });
      const q = createDynamic(isMatrix, records, { pageSize: 5 });
      q.pageIndex = 1;
      const objects = getObjects(q, isMatrix);
      expect(objects.length, "#1: the page only").toBe(5);
      expect(isObjectOf(q, 7, objects[2]), "#2: a record on the page").toBe(true);
      expect(q.getQuestionFromRecord("a", 2), "#3: a record on another page").toBeNull();
      expect(q.getQuestionFromRecord("a", 12), "#4: past the records").toBeNull();
      const after = getObjects(q, isMatrix);
      expect(after.length === objects.length && after.every((o: any, i: number) => o === objects[i]), "#5: no object was built").toBe(true);
    });
  });
});
/* A survey handler is not a data source: what it throws reaches the caller, as it does without a
   record list, and the question is left able to go on - the next edit and removal work. */
describe("Records questions: a survey handler's exception reaches the caller", () => {
  const createSurvey = (): SurveyModel => new SurveyModel({
    elements: [
      { type: "matrixdynamic", name: "m", rowCount: 2, columns: [{ name: "a", cellType: "text" }] },
      { type: "paneldynamic", name: "p", panelCount: 2, templateElements: [{ type: "text", name: "t" }] }
    ]
  });
  const throwOnce = (survey: SurveyModel): void => {
    let isThrowing = true;
    survey.onValueChanged.add(() => {
      if (!isThrowing) return;
      isThrowing = false;
      throw new Error("handler");
    });
  };
  test("matrix: a cell edit and removeRow", () => {
    const survey = createSurvey();
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    throwOnce(survey);
    expect(() => matrix.visibleRows[0].getQuestionByName("a").value = "x", "#1: a cell edit").toThrow("handler");
    expect(matrix["dataList"].isWriting, "#2: no write scope is left open").toBe(false);
    matrix.visibleRows[1].getQuestionByName("a").value = "y";
    expect(survey.data.m, "#3: the next edit works").toEqual([{ a: "x" }, { a: "y" }]);
    throwOnce(survey);
    expect(() => matrix.removeRow(0), "#4: removeRow").toThrow("handler");
    expect(survey.data.m, "#5: the record is removed").toEqual([{ a: "y" }]);
    matrix.addRow();
    matrix.visibleRows[1].getQuestionByName("a").value = "z";
    expect(survey.data.m, "#6: the next add and edit work").toEqual([{ a: "y" }, { a: "z" }]);
  });
  test("panel: a field edit and removePanel", () => {
    const survey = createSurvey();
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("p");
    throwOnce(survey);
    expect(() => panel.panels[0].getQuestionByName("t").value = "x", "#1: a field edit").toThrow("handler");
    panel.panels[1].getQuestionByName("t").value = "y";
    expect(survey.data.p, "#2: the next edit works").toEqual([{ t: "x" }, { t: "y" }]);
    throwOnce(survey);
    expect(() => panel.removePanel(0), "#3: removePanel").toThrow("handler");
    expect(survey.data.p, "#4: the record is removed").toEqual([{ t: "y" }]);
    expect(panel.panels.length, "#5").toBe(1);
    panel.addPanel();
    panel.panels[1].getQuestionByName("t").value = "z";
    expect(survey.data.p, "#6: the next add and edit work").toEqual([{ t: "y" }, { t: "z" }]);
  });
});
/* The public face of the records questions: a compatible rows property on the dynamic matrix, one
   method that reads a data source again, a record list nobody outside can repoint, and JSON property
   names that round-trip - a sort made at runtime included. */
describe("Records questions: public surface", () => {
  test("matrixdynamic.rows is the empty array it has always been, and is not serialized", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", columns: [{ name: "a" }] }] });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    expect(Array.isArray(matrix.rows), "#1").toBe(true);
    expect(matrix.rows.length, "#2").toBe(0);
    expect(matrix.toJSON().rows, "#3").toBeUndefined();
  });
  test("refreshDataSource reads an assigned source again with the request in force, and does nothing without one", async () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", rowCount: 0, pageSize: 2, columns: [{ name: "a", cellType: "text" }] }] });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    matrix.value = [{ a: 1 }, { a: 2 }];
    expect(matrix.refreshDataSource(), "#1: question.value is read through: nothing to read").toBeUndefined();
    const stored = [{ a: 1 }, { a: 2 }, { a: 3 }];
    const source = ArrayDataSource.fromArray(stored);
    matrix.dataSource = source;
    stored.push({ a: 4 });
    expect(matrix.rowCount, "#2: an assigned array is read, not watched").toBe(3);
    matrix.refreshDataSource();
    expect(matrix.rowCount, "#3: read again").toBe(4);
    const requests: Array<any> = [];
    const paged = new SurveyModel({ elements: [{ type: "paneldynamic", name: "p", panelCount: 0, pageSize: 2, templateElements: [{ type: "text", name: "id" }] }] });
    const panel = <QuestionPanelDynamicModel>paged.getQuestionByName("p");
    panel.dataSource = {
      capabilities: { paging: true, sorting: true, filtering: true },
      read: (request: any): any => { requests.push(request); return { records: [{ id: request.skip }, { id: request.skip + 1 }], total: 10 }; }
    };
    panel.sort([{ field: "id", direction: "desc" }]);
    panel.pageIndex = 2;
    const before = requests.length;
    await panel.refreshDataSource();
    expect(requests.length - before, "#4: one read").toBe(1);
    expect(requests[requests.length - 1], "#5: the page, the filter and the sort in force").toEqual({ skip: 4, take: 2, filter: "", sort: [{ field: "id", direction: "desc" }] });
  });
  test("the read-through switch of a question's list cannot be set from outside", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", columns: [{ name: "a" }] }] });
    const list = survey.getQuestionByName("m")["dataList"];
    expect(list.isReadThrough, "#1").toBe(true);
    expect(() => { (<any>list).isReadThrough = false; }, "#2: it has no setter").toThrow();
    expect(list.isReadThrough, "#3").toBe(true);
  });
  test("the records of the Multi-Select Matrix cannot be replaced through its list, and a refused swap changes nothing", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdropdown", name: "m", rows: ["r1", "r2"], columns: [{ name: "a", cellType: "text" }] }] });
    const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("m");
    matrix.value = { r1: { a: "x" } };
    const list = matrix["dataList"];
    const source = list.source;
    const other = ArrayDataSource.fromArray([{ a: "y" }]);
    expect(() => { list.source = other; }, "#1: the source setter").toThrow();
    expect(() => list.assignSource(other), "#2: assignSource").toThrow();
    expect(list.source === source, "#3: the source is the matrix's own").toBe(true);
    expect(list.isRemote, "#4").toBe(false);
    expect(matrix.value, "#5: the answer is as it was").toEqual({ r1: { a: "x" } });
    expect(matrix.visibleRows[0].getQuestionByName("a").value, "#6").toBe("x");
  });
  test("the property names round-trip on every records question, a sort made at runtime included", () => {
    const json = { elements: [
      { type: "matrixdynamic", name: "md", pageSize: 5, sortCriteria: [{ field: "a", direction: "desc" }], filterExpression: "{a} > 1", allowSort: true,
        columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "text", allowSort: false }] },
      { type: "matrixdropdown", name: "dd", pageSize: 2, sortCriteria: [{ field: "a" }], filterExpression: "{a} > 1",
        rows: ["r1", "r2"], columns: [{ name: "a", cellType: "text" }] },
      { type: "paneldynamic", name: "pd", pageSize: 3, sortCriteria: [{ field: "q" }, { field: "a", direction: "desc" }], filterExpression: "{q} notempty",
        templateElements: [{ type: "text", name: "q" }, { type: "text", name: "a" }] }] };
    const survey = new SurveyModel(json);
    expect(survey.toJSON().pages[0].elements, "#1: as authored").toEqual(json.elements);
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("md");
    matrix.toggleSort("b");
    expect(matrix.toJSON().sortCriteria, "#2: the sort made at runtime is saved").toEqual([{ field: "b" }]);
    const loaded = new SurveyModel(survey.toJSON());
    expect(getSort(loaded.getQuestionByName("md")), "#3: and loads back").toEqual([{ field: "b", direction: "asc" }]);
  });
});

/* "Add" moves the focus into the new record: to its first question a respondent can answer - visible,
   with an input and not read-only. The panel and the matrix pick it by the same rule, and a paged add
   focuses the new record on the page it lands on. */
describe("Records questions: the focus after an add", () => {
  function trackFocus(func: (focused: Array<string>) => void): void {
    const focused: Array<string> = [];
    const oldFunc = SurveyElement.FocusElement;
    SurveyElement.FocusElement = function (elId: any): boolean {
      focused.push(typeof elId === "string" ? elId : "<function>");
      return true;
    };
    try {
      func(focused);
    } finally {
      SurveyElement.FocusElement = oldFunc;
    }
  }
  const panelJSON = (props: any): any => ({ elements: [Object.assign({
    type: "paneldynamic", name: "q", panelCount: 1,
    templateElements: [
      { type: "html", name: "info" },
      { type: "text", name: "id", readOnly: true },
      { type: "text", name: "hidden", visible: false },
      { type: "text", name: "name" }, { type: "text", name: "city" }]
  }, props)] });
  const matrixJSON = (props: any): any => ({ elements: [Object.assign({
    type: "matrixdynamic", name: "q", rowCount: 1,
    columns: [
      { name: "id", cellType: "text", readOnly: true },
      { name: "hidden", cellType: "text", visible: false },
      { name: "name", cellType: "text" }, { name: "city", cellType: "text" }]
  }, props)] });

  test("panel: a read-only first question is skipped, the first answerable question is focused", () => {
    trackFocus((focused) => {
      const survey = new SurveyModel(panelJSON({}));
      const q = <QuestionPanelDynamicModel>survey.getQuestionByName("q");
      const panel = q.addPanelUI();
      expect(focused, "#1").toEqual([panel.getQuestionByName("name").inputId]);
    });
  });
  test("panel: a question inside a nested panel is found, a question of a hidden nested panel is not", () => {
    trackFocus((focused) => {
      const survey = new SurveyModel({ elements: [{
        type: "paneldynamic", name: "q", panelCount: 1,
        templateElements: [
          { type: "text", name: "id", readOnly: true },
          { type: "panel", name: "hiddenPanel", visible: false, elements: [{ type: "text", name: "skipped" }] },
          { type: "panel", name: "inner", elements: [{ type: "text", name: "ro", readOnly: true }, { type: "text", name: "name" }] }]
      }] });
      const q = <QuestionPanelDynamicModel>survey.getQuestionByName("q");
      const panel = q.addPanelUI();
      expect(focused, "#1").toEqual([panel.getQuestionByName("name").inputId]);
    });
  });
  test("panel: nothing is focused when every question is read-only", () => {
    trackFocus((focused) => {
      const survey = new SurveyModel({ elements: [{
        type: "paneldynamic", name: "q", panelCount: 1,
        templateElements: [{ type: "text", name: "id", readOnly: true }, { type: "text", name: "name", enableIf: "{panel.id} = 'x'" }]
      }] });
      const q = <QuestionPanelDynamicModel>survey.getQuestionByName("q");
      q.addPanelUI();
      expect(q.panelCount, "#1: the panel is added").toBe(2);
      expect(focused, "#2").toEqual([]);
    });
  });
  test("panel in carousel mode: a read-only first question is skipped", () => {
    trackFocus((focused) => {
      const survey = new SurveyModel(panelJSON({ displayMode: "carousel" }));
      const q = <QuestionPanelDynamicModel>survey.getQuestionByName("q");
      const panel = q.addPanelUI();
      expect(q.currentPanel === panel, "#1: the new panel is shown").toBe(true);
      expect(focused, "#2").toEqual([panel.getQuestionByName("name").inputId]);
    });
  });
  test("matrix: a read-only first cell is skipped, the first answerable cell is focused", () => {
    trackFocus((focused) => {
      const survey = new SurveyModel(matrixJSON({}));
      const q = <QuestionMatrixDynamicModel>survey.getQuestionByName("q");
      q.addRowUI();
      const row = q.visibleRows[1];
      expect(focused, "#1").toEqual([row.getQuestionByName("name").inputId]);
    });
  });
  test("matrix: nothing is focused when every cell is read-only", () => {
    trackFocus((focused) => {
      const survey = new SurveyModel({ elements: [{
        type: "matrixdynamic", name: "q", rowCount: 1,
        columns: [{ name: "id", cellType: "text", readOnly: true }, { name: "total", cellType: "expression", expression: "1" }]
      }] });
      const q = <QuestionMatrixDynamicModel>survey.getQuestionByName("q");
      q.addRowUI();
      expect(q.visibleRows.length, "#1: the row is added").toBe(2);
      expect(focused, "#2").toEqual([]);
    });
  });
  test("matrix: the detail panel of a row shown on adding is searched after the cells", () => {
    trackFocus((focused) => {
      const survey = new SurveyModel({ elements: [{
        type: "matrixdynamic", name: "q", rowCount: 1, detailPanelMode: "underRow", detailPanelShowOnAdding: true,
        columns: [{ name: "id", cellType: "text", readOnly: true }],
        detailElements: [{ type: "text", name: "ro", readOnly: true }, { type: "text", name: "name" }]
      }] });
      const q = <QuestionMatrixDynamicModel>survey.getQuestionByName("q");
      q.addRowUI();
      const row = q.visibleRows[1];
      expect(row.isDetailPanelShowing, "#1").toBe(true);
      expect(focused, "#2").toEqual([row.detailPanel.getQuestionByName("name").inputId]);
    });
  });
  test("matrix: the detail panel of a row that does not show it is not searched", () => {
    trackFocus((focused) => {
      const survey = new SurveyModel({ elements: [{
        type: "matrixdynamic", name: "q", rowCount: 1, detailPanelMode: "underRow",
        columns: [{ name: "id", cellType: "text", readOnly: true }],
        detailElements: [{ type: "text", name: "name" }]
      }] });
      const q = <QuestionMatrixDynamicModel>survey.getQuestionByName("q");
      q.addRowUI();
      expect(q.visibleRows[1].isDetailPanelShowing, "#1").toBe(false);
      expect(focused, "#2").toEqual([]);
    });
  });
  test("paged panel: the new record lands on the next page and its first answerable question is focused", () => {
    trackFocus((focused) => {
      const survey = new SurveyModel(panelJSON({ pageSize: 1 }));
      const q = <QuestionPanelDynamicModel>survey.getQuestionByName("q");
      expect(q.pageIndex, "#1").toBe(0);
      const panel = q.addPanelUI();
      expect(q.pageIndex, "#2: the page of the new record").toBe(1);
      expect(q.renderedPanels.length, "#3").toBe(1);
      expect(q.renderedPanels[0] === panel, "#4: the new panel is rendered").toBe(true);
      expect(focused, "#5").toEqual([panel.getQuestionByName("name").inputId]);
    });
  });
  test("paged panel in carousel mode: the new record is shown and focused", () => {
    trackFocus((focused) => {
      const survey = new SurveyModel(panelJSON({ displayMode: "carousel", pageSize: 1 }));
      const q = <QuestionPanelDynamicModel>survey.getQuestionByName("q");
      const panel = q.addPanelUI();
      expect(q.pageIndex, "#1").toBe(1);
      expect(q.currentPanel === panel, "#2").toBe(true);
      expect(focused, "#3").toEqual([panel.getQuestionByName("name").inputId]);
    });
  });
  test("paged matrix: the new row lands on the next page and its first answerable cell is focused", () => {
    trackFocus((focused) => {
      const survey = new SurveyModel(matrixJSON({ pageSize: 1 }));
      const q = <QuestionMatrixDynamicModel>survey.getQuestionByName("q");
      expect(q.pageIndex, "#1").toBe(0);
      q.addRowUI();
      expect(q.pageIndex, "#2: the page of the new row").toBe(1);
      const rows = q.visibleRows;
      expect(rows.length, "#3: the page shows the new row only").toBe(1);
      expect(focused, "#4").toEqual([rows[0].getQuestionByName("name").inputId]);
    });
  });
});

// The questions the sort tests run on: "Records sort: sortCriteria" and "Records sort: plain criteria".
interface ISortKind {
  type: string;
  json: any;
  prefix: string;
  shown(q: any): Array<any>;
}
const sortKinds: Array<ISortKind> = [
  {
    type: "matrixdynamic", prefix: "row",
    json: { columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "text" }] },
    shown: (q: any): Array<any> => q.visibleRows.map((row: any) => row.getQuestionByName("a").value)
  },
  {
    type: "paneldynamic", prefix: "panel",
    json: { templateElements: [{ type: "text", name: "a" }, { type: "text", name: "b" }] },
    shown: (q: any): Array<any> => q.panels.map((panel: any) => panel.getQuestionByName("a").value)
  }
];
// Storage order 2, 1, 3; by b ascending: 2, 3 (x), then 1 (y).
const sortRecords = (): Array<any> => [{ a: "2", b: "x" }, { a: "1", b: "y" }, { a: "3", b: "x" }];
const createSorted = (kind: ISortKind, extra?: any, isDesign: boolean = false): any => {
  const survey = new SurveyModel();
  if (isDesign) {
    survey.setDesignMode(true);
  }
  survey.fromJSON({ elements: [Object.assign({ type: kind.type, name: "q" }, kind.json, extra)] });
  const q: any = survey.getQuestionByName("q");
  q.value = sortRecords();
  return q;
};
const listSort = (q: any): Array<any> => q["dataList"].sort;

/* The sort is a live array of SortCriterion items: sort(), an assignment, a push or a splice on it and an
   edit of an item all re-apply it. In design mode and while the question loads it is only stored; at
   runtime the list holds a normalized copy and sortCriteria mirrors it. */
describe("Records sort: sortCriteria", () => {
  const records = sortRecords;
  const create = createSorted;
  sortKinds.forEach(kind => {
    test("sort(), sort with append, a sort that replaces, sort(criteria) and clearSort, " + kind.type, () => {
      const q = create(kind);
      q.sort("a");
      expect(getSort(q), "#1").toEqual([{ field: "a", direction: "asc" }]);
      expect(kind.shown(q), "#1: sorted").toEqual(["1", "2", "3"]);
      q.sort("b", "desc", true);
      expect(getSort(q), "#2: appended").toEqual([{ field: "a", direction: "asc" }, { field: "b", direction: "desc" }]);
      q.sort("b");
      expect(getSort(q), "#3: replaced").toEqual([{ field: "b", direction: "asc" }]);
      expect(kind.shown(q), "#3: sorted").toEqual(["2", "3", "1"]);
      q.sort([{ field: "b", direction: "desc" }, { field: "a", direction: "desc" }]);
      expect(getSort(q), "#4: criteria").toEqual([{ field: "b", direction: "desc" }, { field: "a", direction: "desc" }]);
      expect(kind.shown(q), "#4: sorted").toEqual(["1", "3", "2"]);
      q.clearSort();
      expect(getSort(q), "#5: cleared").toEqual([]);
      expect(kind.shown(q), "#5: the storage order").toEqual(["2", "1", "3"]);
    });
    test("sort with append on a field already in the sort keeps its place, " + kind.type, () => {
      const q = create(kind);
      q.sort([{ field: "a", direction: "asc" }, { field: "b", direction: "asc" }]);
      q.sort("a", "desc", true);
      expect(getSort(q), "#1: a keeps its place and takes the direction").toEqual([{ field: "a", direction: "desc" }, { field: "b", direction: "asc" }]);
      expect(kind.shown(q), "#2").toEqual(["3", "2", "1"]);
      q.sort("b", <any>"up", true);
      expect(getSort(q), "#3: a direction that is not desc is ascending").toEqual([{ field: "a", direction: "desc" }, { field: "b", direction: "asc" }]);
      q.sort("");
      expect(getSort(q), "#4: an empty field does nothing").toEqual([{ field: "a", direction: "desc" }, { field: "b", direction: "asc" }]);
    });
    test("sortCriteria round-trips through JSON, " + kind.type, () => {
      const q = create(kind, { sortCriteria: [{ field: "b", direction: "desc" }, { field: "a" }] });
      expect(getSort(q), "#1: loaded").toEqual([{ field: "b", direction: "desc" }, { field: "a", direction: "asc" }]);
      expect(kind.shown(q), "#2: and applied").toEqual(["1", "2", "3"]);
      expect(q.toJSON().sortCriteria, "#3: an ascending item has no direction").toEqual([{ field: "b", direction: "desc" }, { field: "a" }]);
      q.clearSort();
      expect("sortCriteria" in q.toJSON(), "#4: an empty sort is not written").toBe(false);
    });
    test("a sort made at runtime is what toJSON writes, " + kind.type, () => {
      const q = create(kind);
      expect("sortCriteria" in q.toJSON(), "#1").toBe(false);
      q.sort("a", "desc");
      expect(q.toJSON().sortCriteria, "#2").toEqual([{ field: "a", direction: "desc" }]);
    });
    test("push, splice and an item edit re-sort at runtime, " + kind.type, () => {
      const q = create(kind);
      q.sort("b");
      expect(kind.shown(q), "#1").toEqual(["2", "3", "1"]);
      q.sortCriteria.push({ field: "a", direction: "desc" });
      expect(listSort(q), "#2: a push reaches the list").toEqual([{ field: "b", direction: "asc" }, { field: "a", direction: "desc" }]);
      expect(kind.shown(q), "#2").toEqual(["3", "2", "1"]);
      q.sortCriteria[0].direction = "desc";
      expect(listSort(q), "#3: an item edit").toEqual([{ field: "b", direction: "desc" }, { field: "a", direction: "desc" }]);
      expect(kind.shown(q), "#3").toEqual(["1", "3", "2"]);
      q.sortCriteria.splice(0, 1);
      expect(listSort(q), "#4: a splice").toEqual([{ field: "a", direction: "desc" }]);
      expect(kind.shown(q), "#4").toEqual(["3", "2", "1"]);
    });
    test("push, splice and an item edit in design mode only change the stored sort, and reach the list at runtime, " + kind.type, () => {
      const q = create(kind, undefined, true);
      q.sort("b");
      q.sortCriteria.push({ field: "a", direction: "asc" });
      q.sortCriteria[1].direction = "desc";
      q.sortCriteria.splice(0, 1);
      expect(getSort(q), "#1: stored").toEqual([{ field: "a", direction: "desc" }]);
      expect(listSort(q), "#2: not applied").toEqual([]);
      q.survey.setDesignMode(false);
      q.refreshView();
      expect(listSort(q), "#3: the edited sort reaches the list").toEqual([{ field: "a", direction: "desc" }]);
      expect(getSort(q), "#4").toEqual([{ field: "a", direction: "desc" }]);
    });
    test("an assignment copies the items of another question and leaves them alone, " + kind.type, () => {
      const source = create(kind);
      source.sort([{ field: "a", direction: "asc" }, { field: "b", direction: "desc" }]);
      const items = source.sortCriteria.slice();
      const q = create(kind);
      q.sortCriteria = source.sortCriteria;
      expect(getSort(q), "#1").toEqual([{ field: "a", direction: "asc" }, { field: "b", direction: "desc" }]);
      expect(q.sortCriteria[0] === items[0], "#2: its own items").toBe(false);
      expect(source.sortCriteria[0] === items[0], "#3: the source keeps its items").toBe(true);
      items[0].direction = "desc";
      expect(getSort(q), "#4: an edit of the source's item does not reach the copy").toEqual([{ field: "a", direction: "asc" }, { field: "b", direction: "desc" }]);
      expect(kind.shown(source), "#5: it re-sorts the source").toEqual(["3", "2", "1"]);
    });
    test("an empty field is dropped at runtime and kept in design mode, " + kind.type, () => {
      const q = create(kind);
      q.sortCriteria = [{ field: "", direction: "asc" }, { field: "a", direction: "desc" }];
      expect(getSort(q), "#1: runtime").toEqual([{ field: "a", direction: "desc" }]);
      const design = create(kind, undefined, true);
      design.sortCriteria = [{ field: "", direction: "asc" }, { field: "a", direction: "desc" }];
      expect(getSort(design), "#2: design mode keeps what was authored").toEqual([{ field: "", direction: "asc" }, { field: "a", direction: "desc" }]);
      // What a Creator editor does: an item is added, and its field is typed afterwards.
      design.sortCriteria.push({});
      design.sortCriteria[2].field = "b";
      expect(getSort(design), "#3").toEqual([{ field: "", direction: "asc" }, { field: "a", direction: "desc" }, { field: "b", direction: "asc" }]);
    });
    test("a repeated field at runtime: the first occurrence wins and sortCriteria takes the normalized sort, " + kind.type, () => {
      const q = create(kind);
      q.sort([{ field: "a", direction: "desc" }, { field: "b", direction: "asc" }, { field: "a", direction: "asc" }]);
      expect(getSort(q), "#1").toEqual([{ field: "a", direction: "desc" }, { field: "b", direction: "asc" }]);
      expect(listSort(q), "#2").toEqual([{ field: "a", direction: "desc" }, { field: "b", direction: "asc" }]);
      q.sortCriteria.push({ field: "b", direction: "desc" });
      expect(getSort(q), "#3: a pushed repeat is normalized away").toEqual([{ field: "a", direction: "desc" }, { field: "b", direction: "asc" }]);
    });
    test("a data source receives plain criteria, normalized, " + kind.type, () => {
      const requests: Array<any> = [];
      const survey = new SurveyModel({ elements: [Object.assign({ type: kind.type, name: "q", pageSize: 2 }, kind.json)] });
      const q: any = survey.getQuestionByName("q");
      q.dataSource = {
        capabilities: { paging: true, sorting: true, filtering: true },
        read: (request: any): any => { requests.push(request); return { records: records().slice(0, 2), total: 3 }; }
      };
      q.sort("a", "desc");
      const sort = requests[requests.length - 1].sort;
      expect(sort, "#1").toEqual([{ field: "a", direction: "desc" }]);
      expect(sort[0] instanceof SortCriterion, "#2: not a SortCriterion").toBe(false);
      expect(Object.keys(sort[0]), "#3: a plain object").toEqual(["field", "direction"]);
      q.sortCriteria = [{ field: "b", direction: "asc" }, { field: "", direction: "asc" }, { field: "b", direction: "desc" }, { field: "a", direction: "asc" }];
      expect(requests[requests.length - 1].sort, "#4: no empty and no repeated field").toEqual([{ field: "b", direction: "asc" }, { field: "a", direction: "asc" }]);
    });
    test("an authored sort survives a sync before the first render, " + kind.type, () => {
      const survey = new SurveyModel({ elements: [Object.assign({ type: kind.type, name: "q", sortCriteria: [{ field: "a", direction: "desc" }] }, kind.json)] });
      const q: any = survey.getQuestionByName("q");
      q["paging"].syncState();
      expect(getSort(q), "#1: the authored sort").toEqual([{ field: "a", direction: "desc" }]);
      q.value = records();
      expect(kind.shown(q), "#2: and it sorts").toEqual(["3", "2", "1"]);
      const loaded: any = new SurveyModel().addNewPage("p").addNewQuestion(kind.type, "q");
      loaded.fromJSON(Object.assign({ sortCriteria: [{ field: "a", direction: "desc" }] }, kind.json));
      loaded["paging"].syncState();
      expect(getSort(loaded), "#3: a question loaded on its own").toEqual([{ field: "a", direction: "desc" }]);
    });
    test("a plain string in the JSON is not a criterion, " + kind.type, () => {
      const survey = new SurveyModel({ elements: [Object.assign({ type: kind.type, name: "q", sortCriteria: ["a"] }, kind.json)] });
      const q: any = survey.getQuestionByName("q");
      q.value = records();
      expect(getSort(q), "#1: no sort at runtime").toEqual([]);
      expect(kind.shown(q), "#2: the storage order").toEqual(["2", "1", "3"]);
      expect("sortCriteria" in q.toJSON(), "#3").toBe(false);
      expect(survey.jsonErrors.some((error: any) => error instanceof JsonRequiredPropertyError), "#4: the required field is reported").toBe(true);
      const design = new SurveyModel();
      design.setDesignMode(true);
      design.fromJSON({ elements: [Object.assign({ type: kind.type, name: "q", sortCriteria: ["a"] }, kind.json)] });
      expect(getSort(design.getQuestionByName("q")), "#5: design mode keeps an item with no field").toEqual([{ field: "", direction: "asc" }]);
    });
    test("an item that left the sort changes nothing and does not drop a pending page move, " + kind.type, () => {
      const results: Array<(res: any) => void> = [];
      FunctionFactory.Instance.register("sortAsyncFunc", function (this: any) { results.push(this.returnResult); return false; }, true);
      try {
        const json = JSON.parse(JSON.stringify(kind.json));
        (json.columns || json.templateElements)[0].validators = [{ type: "expression", expression: "sortAsyncFunc({" + kind.prefix + ".a}) = 1" }];
        const q = create(kind, Object.assign(json, { pageSize: 2 }));
        q.sort("a");
        const cleared = q.sortCriteria[0];
        q.clearSort();
        q.sort("b");
        const replaced = q.sortCriteria[0];
        q.sortCriteria = [{ field: "b", direction: "desc" }];
        expect(kind.shown(q), "#0: the page that is validated").toEqual(["1", "2"]);
        q.nextPage();
        expect(q.isPageMovePending, "#1: the move waits").toBe(true);
        cleared.direction = "desc";
        replaced.direction = "desc";
        expect(q.isPageMovePending, "#2: still waits").toBe(true);
        expect(getSort(q), "#3: the sort is untouched").toEqual([{ field: "b", direction: "desc" }]);
        expect(kind.shown(q), "#4: and so are the objects").toEqual(["1", "2"]);
        q.sortCriteria[0].direction = "asc";
        expect(q.isPageMovePending, "#5: an item of the sort is a sort from code: it drops the move").toBe(false);
      } finally {
        FunctionFactory.Instance.unregister("sortAsyncFunc");
      }
    });
  });
});

/* A developer works with the sort as plain { field, direction } objects: an assignment, a push, an
   unshift and a splice all convert what they are given, and every element of the array is the
   question's own SortCriterion - which is what makes an item edit live. A missing direction is
   ascending. */
describe("Records sort: plain criteria", () => {
  const create = createSorted;
  sortKinds.forEach(kind => {
    test("a plain push re-sorts and the question holds its own SortCriterion, " + kind.type, () => {
      const q = create(kind);
      const pushed: any = { field: "a" };
      q.sortCriteria.push(pushed);
      expect(kind.shown(q), "#1: sorted").toEqual(["1", "2", "3"]);
      const item = q.sortCriteria[0];
      expect(item instanceof SortCriterion, "#2: a SortCriterion").toBe(true);
      expect(item.direction, "#3: ascending").toBe("asc");
      expect(item === pushed, "#4: not the pushed object").toBe(false);
    });
    test("unshift and splice convert plain objects at their positions, " + kind.type, () => {
      const q = create(kind);
      q.sort("b");
      q.sortCriteria.unshift({ field: "a", direction: "desc" });
      expect(listSort(q), "#1: an unshift reaches the list").toEqual([{ field: "a", direction: "desc" }, { field: "b", direction: "asc" }]);
      expect(kind.shown(q), "#1").toEqual(["3", "2", "1"]);
      q.sortCriteria.splice(0, 1, { field: "b", direction: "desc" });
      expect(listSort(q), "#2: a splice reaches the list").toEqual([{ field: "b", direction: "desc" }]);
      expect(kind.shown(q), "#2").toEqual(["1", "2", "3"]);
      expect(q.sortCriteria[0] instanceof SortCriterion, "#3").toBe(true);

      const design = create(kind, undefined, true);
      design.sortCriteria = [{ field: "a" }, { field: "b" }];
      const twice: any = { field: "c", direction: "desc" };
      design.sortCriteria.unshift({ field: "x" });
      design.sortCriteria.splice(-1, 0, { field: "y", direction: "desc" });
      design.sortCriteria.splice(1, 0, twice, twice);
      expect(getSort(design), "#4: every item at its position").toEqual([{ field: "x", direction: "asc" }, { field: "c", direction: "desc" },
        { field: "c", direction: "desc" }, { field: "a", direction: "asc" }, { field: "y", direction: "desc" }, { field: "b", direction: "asc" }]);
      const items: Array<any> = design.sortCriteria;
      expect(items.every((item: any) => item instanceof SortCriterion), "#5: every one a SortCriterion").toBe(true);
      expect(items.filter((item: any, index: number) => items.indexOf(item) === index).length, "#6: every one its own instance").toBe(6);
      expect(items.indexOf(twice), "#7: not the caller's object").toBe(-1);
    });
    test("an edit of the item re-sorts, an edit of the pushed object changes nothing, " + kind.type, () => {
      const q = create(kind);
      const pushed: any = { field: "a" };
      q.sortCriteria.push(pushed);
      pushed.direction = "desc";
      expect(getSort(q), "#1: the pushed object is not the sort").toEqual([{ field: "a", direction: "asc" }]);
      expect(kind.shown(q), "#1").toEqual(["1", "2", "3"]);
      q.sortCriteria[0].direction = "desc";
      expect(listSort(q), "#2: an item edit").toEqual([{ field: "a", direction: "desc" }]);
      expect(kind.shown(q), "#2").toEqual(["3", "2", "1"]);
    });
    test("an item of another question's sort is copied, " + kind.type, () => {
      const q1 = create(kind);
      q1.sort("a");
      const item = q1.sortCriteria[0];
      const q2 = create(kind);
      q2.sortCriteria.push(item);
      expect(q2.sortCriteria[0] === item, "#1: a copy").toBe(false);
      expect(q2.sortCriteria[0] instanceof SortCriterion, "#2").toBe(true);
      expect(q1.sortCriteria[0] === item, "#3: q1 keeps its item").toBe(true);
      expect(kind.shown(q2), "#4: q2 sorts").toEqual(["1", "2", "3"]);
      item.direction = "desc";
      expect(kind.shown(q1), "#5: q1 re-sorts").toEqual(["3", "2", "1"]);
      expect(getSort(q2), "#6: q2 does not").toEqual([{ field: "a", direction: "asc" }]);
      expect(kind.shown(q2), "#6").toEqual(["1", "2", "3"]);
    });
    test("an item pushed into its own sort a second time is copied, " + kind.type, () => {
      const q = create(kind, undefined, true);
      q.sortCriteria = [{ field: "a" }];
      q.sortCriteria.push(q.sortCriteria[0]);
      expect(q.sortCriteria.length, "#1").toBe(2);
      expect(q.sortCriteria[0] === q.sortCriteria[1], "#2: two instances").toBe(false);
      q.sortCriteria[1].direction = "desc";
      expect(getSort(q), "#3: an edit of one").toEqual([{ field: "a", direction: "asc" }, { field: "a", direction: "desc" }]);
      q.sortCriteria[0].field = "b";
      expect(getSort(q), "#4: an edit of the other").toEqual([{ field: "b", direction: "asc" }, { field: "a", direction: "desc" }]);
    });
    test("design mode: a pushed {} keeps its place while a field is typed into it, and reaches the list at runtime, " + kind.type, () => {
      const q = create(kind, undefined, true);
      q.sortCriteria.push({});
      q.sortCriteria.push({});
      expect(getSort(q), "#1: the empty items are stored").toEqual([{ field: "", direction: "asc" }, { field: "", direction: "asc" }]);
      q.sortCriteria[0].field = "a";
      q.sortCriteria[0].direction = "desc";
      expect(getSort(q), "#2: the empty one is kept").toEqual([{ field: "a", direction: "desc" }, { field: "", direction: "asc" }]);
      expect(listSort(q), "#3: not applied").toEqual([]);
      q.survey.setDesignMode(false);
      q.refreshView();
      expect(listSort(q), "#4: the edited sort reaches the list").toEqual([{ field: "a", direction: "desc" }]);
    });
    test("a sort without a direction is the same sort as the items it became, " + kind.type, () => {
      const q = create(kind);
      q.sortCriteria = [{ field: "a" }];
      expect(q.toJSON().sortCriteria, "#1: an assignment").toEqual([{ field: "a" }]);
      q.sort([{ field: "a" }]);
      expect(q.toJSON().sortCriteria, "#2: sort(criteria)").toEqual([{ field: "a" }]);
      const design = create(kind, undefined, true);
      design.sortCriteria = [{ field: "a" }];
      const item = design.sortCriteria[0];
      design.sortCriteria = [{ field: "a" }];
      design.sort([{ field: "a" }]);
      expect(design.sortCriteria[0] === item, "#3: the same sort is not written again").toBe(true);
      expect(design.toJSON().sortCriteria, "#4").toEqual([{ field: "a" }]);
    });
    test("an edit of a loaded item re-sorts, " + kind.type, () => {
      const q = create(kind, { sortCriteria: [{ field: "a" }] });
      expect(kind.shown(q), "#1: loaded").toEqual(["1", "2", "3"]);
      const item = q.sortCriteria[0];
      expect(item instanceof SortCriterion, "#2").toBe(true);
      item.direction = "desc";
      expect(kind.shown(q), "#3: the edit re-sorts").toEqual(["3", "2", "1"]);
    });
    test("a data source receives plain criteria with a direction after a plain push, " + kind.type, () => {
      const requests: Array<any> = [];
      const survey = new SurveyModel({ elements: [Object.assign({ type: kind.type, name: "q", pageSize: 2 }, kind.json)] });
      const q: any = survey.getQuestionByName("q");
      q.dataSource = {
        capabilities: { paging: true, sorting: true, filtering: true },
        read: (request: any): any => { requests.push(request); return { records: sortRecords().slice(0, 2), total: 3 }; }
      };
      q.sortCriteria.push({ field: "a" });
      const sort = requests[requests.length - 1].sort;
      expect(sort, "#1").toEqual([{ field: "a", direction: "asc" }]);
      expect(sort[0] instanceof SortCriterion, "#2: not a SortCriterion").toBe(false);
      expect(Object.keys(sort[0]), "#3: a plain object").toEqual(["field", "direction"]);
    });
  });
});

/* Creator edits sortCriteria in its property grid as a dynamic matrix bound to the live array, a row per item:
   an item reports its question's survey, so an edit of its field or direction is an undo step, its field offers
   the designer's fields as choices, and the item a row holds stays the same object when the row moves or an undo
   puts it back. */
describe("Records sort: the items Creator's property grid edits", () => {
  const create = createSorted;
  type PropertyChange = { name: string, oldValue: any, newValue: any, target: any };
  function trackChanges(survey: SurveyModel): Array<PropertyChange> {
    const res: Array<PropertyChange> = [];
    survey.onPropertyValueChangedCallback = (name: string, oldValue: any, newValue: any, target: any): void => {
      res.push({ name: name, oldValue: oldValue, newValue: newValue, target: target });
    };
    return res;
  }
  const itemChanges = (changes: Array<PropertyChange>): Array<PropertyChange> =>
    changes.filter((change: PropertyChange) => change.target instanceof SortCriterion);
  sortKinds.forEach(kind => {
    test("every item reports the question's survey, a loaded, pushed or created one; a new one has none, " + kind.type, () => {
      const survey = new SurveyModel({ elements: [Object.assign({ type: kind.type, name: "q", sortCriteria: [{ field: "a", direction: "desc" }] }, kind.json)] });
      const q: any = survey.getQuestionByName("q");
      expect(q.sortCriteria.map((item: SortCriterion) => item.getSurvey() === survey), "#1: loaded").toEqual([true]);
      q.sortCriteria.push({ field: "b" });
      const created = Serializer.createClass("sortcriterion");
      created.field = "a";
      q.sortCriteria.splice(0, 1, created);
      expect(getSort(q), "#2").toEqual([{ field: "a", direction: "asc" }, { field: "b", direction: "asc" }]);
      expect(q.sortCriteria.map((item: SortCriterion) => item.getSurvey() === survey), "#2: pushed and created").toEqual([true, true]);
      expect(Serializer.createClass("sortcriterion").getSurvey(), "#3: no owner, no survey").toBeNull();
    });
    test("design mode: an edit of field and direction notifies the survey once each and keeps the items, " + kind.type, () => {
      const q = create(kind, { sortCriteria: [{ field: "a" }, { field: "b" }] }, true);
      const items = [].concat(q.sortCriteria);
      const changes = trackChanges(q.survey);
      items[0].field = "b";
      items[1].direction = "desc";
      expect(changes, "#1").toEqual([{ name: "field", oldValue: "a", newValue: "b", target: items[0] },
        { name: "direction", oldValue: "asc", newValue: "desc", target: items[1] }]);
      expect(q.sortCriteria.every((item: any, index: number) => item === items[index]), "#2: the same objects").toBe(true);
      expect(getSort(q), "#3").toEqual([{ field: "b", direction: "asc" }, { field: "b", direction: "desc" }]);
    });
    test("runtime: toggleSort, sort() and an assignment notify the survey of no item, " + kind.type, () => {
      const q = create(kind);
      const changes = trackChanges(q.survey);
      q.toggleSort("a");
      q.toggleSort("a");
      q.sort("b", "desc", true);
      q.sortCriteria = [{ field: "b" }, { field: "a", direction: "desc" }];
      q.sortCriteria.push({ field: "x" });
      expect(itemChanges(changes), "#1").toEqual([]);
      // An edit of an item from code is an edit of an object of the survey: it is reported, as any other one.
      q.sortCriteria[0].direction = "desc";
      expect(itemChanges(changes).map((change: PropertyChange) => change.name), "#2").toEqual(["direction"]);
    });
    test("design mode: a move by splice and a removed item put back keep the same object, " + kind.type, () => {
      const q = create(kind, { sortCriteria: [{ field: "a" }, { field: "b" }, { field: "c" }] }, true);
      const [a, b, c] = q.sortCriteria;
      q.sortCriteria.splice(0, 1);
      q.sortCriteria.splice(2, 0, a);
      expect(q.sortCriteria[2] === a, "#1: moved, the same object").toBe(true);
      expect(getSort(q).map((item: any) => item.field), "#1").toEqual(["b", "c", "a"]);
      q.sortCriteria.splice(1, 1);
      q.sortCriteria.splice(1, 0, c);
      expect(q.sortCriteria.every((item: any, index: number) => item === [b, c, a][index]), "#2: put back, the same object").toBe(true);
      const changes = trackChanges(q.survey);
      c.direction = "desc";
      expect(itemChanges(changes).length, "#3: the item is still the sort's").toBe(1);
      expect(getSort(q)[1], "#3").toEqual({ field: "c", direction: "desc" });
    });
  });
  test("a property grid matrix moves a row and keeps the item it edits", () => {
    const design = new SurveyModel();
    design.setDesignMode(true);
    design.fromJSON({ elements: [{ type: "matrixdynamic", name: "q", columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "text" }],
      sortCriteria: [{ field: "a" }, { field: "b", direction: "desc" }] }] });
    const question: any = design.getQuestionByName("q");
    const items = [].concat(question.sortCriteria);
    const grid = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "sortCriteria", allowRowReorder: true,
      columns: [{ cellType: "dropdown", name: "field" }, { cellType: "dropdown", name: "direction" }] }] });
    const matrix = <QuestionMatrixDynamicModel>grid.getQuestionByName("sortCriteria");
    grid.editingObj = question;
    expect(matrix.visibleRows.map((row: any) => row.editingObj === items[row.rowIndex - 1]), "#1").toEqual([true, true]);
    matrix.moveRowByIndex(0, 1);
    expect(question.sortCriteria[0] === items[1] && question.sortCriteria[1] === items[0], "#2: the same objects, moved").toBe(true);
    expect(matrix.visibleRows.map((row: any) => row.editingObj === question.sortCriteria[matrix.visibleRows.indexOf(row)]), "#3: rows edit them").toEqual([true, true]);
    expect(getSort(question), "#4").toEqual([{ field: "b", direction: "desc" }, { field: "a", direction: "asc" }]);
  });
  test("getDesignSortFields: the matrix offers every value-sortable column, whatever allowSort, and follows the columns", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "q", allowSort: false, columns: [
      { name: "a", title: "Alpha", cellType: "text", allowSort: false },
      { name: "b", cellType: "text", visible: false },
      { name: "tags", cellType: "checkbox", choices: ["x"] },
      { name: "n", title: "Number", cellType: "text", inputType: "number" }] }] });
    const q: any = survey.getQuestionByName("q");
    const fields = (): Array<any> => q.getDesignSortFields().map((f: any) => ({ field: f.field, title: f.title }));
    expect(fields(), "#1").toEqual([{ field: "a", title: "Alpha" }, { field: "b", title: "b" }, { field: "n", title: "Number" }]);
    expect(q.getDesignSortFields().map((f: any) => f.dataType), "#2: the data type the list registered").toEqual(["any", "any", "number"]);
    q.addColumn("c", "Gamma");
    q.getColumnByName("a").title = "A";
    expect(fields(), "#3").toEqual([{ field: "a", title: "A" }, { field: "b", title: "b" }, { field: "n", title: "Number" }, { field: "c", title: "Gamma" }]);
  });
  test("getDesignSortFields: the matrix lists the detail questions after the columns, and an invisible column keeps its place", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "q", allowSort: false, detailPanelMode: "underRow",
      columns: [
        { name: "a", title: "Alpha", cellType: "text" },
        { name: "b", cellType: "text", visible: false }
      ],
      detailElements: [
        { type: "text", name: "n", title: "Number", inputType: "number" },
        { type: "text", name: "b", title: "Same key" },
        { type: "panel", name: "box", elements: [{ type: "text", name: "c", title: "Nested {row.a}" }] },
        { type: "expression", name: "e", expression: "1" }
      ] }] });
    const q = <QuestionMatrixDynamicModel>survey.getAllQuestions()[0];
    expect(q.getDesignSortFields()).toEqual([{ field: "a", title: "Alpha", dataType: "any" }, { field: "b", title: "b", dataType: "any" },
      { field: "n", title: "Number", dataType: "number" }, { field: "c", title: "Nested", dataType: "any" }]);
    q.detailPanelMode = "none";
    expect(q.getDesignSortFields().map((f: any) => f.field), "#2").toEqual(["a", "b"]);
  });
  test("getDesignSortFields: the dynamic panel offers its template's value-sortable questions once each", () => {
    const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "q", templateElements: [
      { type: "text", name: "a", title: "Alpha" },
      { type: "checkbox", name: "tags", choices: ["x"] },
      { type: "panel", name: "p", elements: [{ type: "text", name: "b" }, { type: "text", name: "b2", valueName: "a" }] }] }] });
    const q: any = survey.getQuestionByName("q");
    expect(q.getDesignSortFields().map((f: any) => ({ field: f.field, title: f.title })), "#1").toEqual([{ field: "a", title: "Alpha" }, { field: "b", title: "b" }]);
  });
  test("the choices of field: the item's question's design fields; none without an item or an owner", () => {
    const survey = new SurveyModel({ elements: [
      { type: "matrixdynamic", name: "m", columns: [{ name: "a", title: "Alpha", cellType: "text" }, { name: "b", cellType: "text", visible: false }], sortCriteria: [{ field: "a" }] },
      { type: "paneldynamic", name: "p", templateElements: [{ type: "text", name: "x", title: "X" }], sortCriteria: [{ field: "stale" }] }] });
    const prop = Serializer.findProperty("sortcriterion", "field");
    const m: any = survey.getQuestionByName("m");
    const p: any = survey.getQuestionByName("p");
    expect(prop.getChoices(m.sortCriteria[0]), "#1: matrix").toEqual([{ value: "a", text: "Alpha" }, { value: "b", text: "b" }]);
    expect(prop.getChoices(p.sortCriteria[0]), "#2: dynamic panel").toEqual([{ value: "x", text: "X" }]);
    expect(p.sortCriteria[0].field, "#3: a field that is not offered stays").toBe("stale");
    expect(prop.getChoices(Serializer.createClass("sortcriterion")), "#4: no owner").toEqual([]);
    expect(prop.getChoices(null), "#5: no object").toEqual([]);
    expect(prop.getChoices(m), "#6: not an item").toEqual([]);
  });
  test("sortCriteria marks field as its unique property; the JSON round trip is unchanged", () => {
    ["matrixdynamic", "paneldynamic", "matrixdropdown"].forEach((type: string) => {
      expect(Serializer.findProperty(type, "sortCriteria").uniquePropertyName, type).toBe("field");
    });
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "q", columns: [{ name: "a" }, { name: "b" }],
      sortCriteria: [{ field: "a" }, { field: "b", direction: "desc" }] }] });
    expect(survey.getQuestionByName("q").toJSON().sortCriteria, "#1").toEqual([{ field: "a" }, { field: "b", direction: "desc" }]);
  });
});

/* What a respondent can sort: allowSort and maxSortLevel are on every records question, showSortBar on the
   matrices. The property grid shows them on the dynamic types only. */
describe("Records sort: what a respondent can sort", () => {
  interface ISortUIKind {
    type: string;
    json: any;
    hasHeaders: boolean;
    inPropertyGrid: boolean;
  }
  const columns = ["a", "b", "c", "d"].map(name => ({ name: name, cellType: "text" }));
  const sortUIKinds: Array<ISortUIKind> = [
    { type: "matrixdropdown", json: { rows: ["r1", "r2"], columns: columns }, hasHeaders: true, inPropertyGrid: false },
    { type: "matrixdynamic", json: { rowCount: 2, columns: columns }, hasHeaders: true, inPropertyGrid: true },
    { type: "paneldynamic", json: { panelCount: 2, templateElements: ["a", "b", "c", "d"].map(name => ({ type: "text", name: name })) }, hasHeaders: false,
      inPropertyGrid: true }
  ];
  const create = (kind: ISortUIKind, extra?: any): any => {
    const survey = new SurveyModel({ elements: [Object.assign({ type: kind.type, name: "q" }, kind.json, extra)] });
    return survey.getQuestionByName("q");
  };
  const asc = (field: string): any => ({ field: field, direction: "asc" });
  sortUIKinds.forEach(kind => {
    test("the defaults, a JSON round trip, the defaults not written and the property grid, " + kind.type, () => {
      const q = create(kind);
      expect([q.allowSort, q.maxSortLevel], "#1: the defaults").toEqual([false, 1]);
      const json = q.toJSON();
      expect(["allowSort" in json, "maxSortLevel" in json, "showSortBar" in json], "#2: the defaults are not written").toEqual([false, false, false]);
      const loaded = create(kind, { allowSort: true, maxSortLevel: 3 });
      expect([loaded.allowSort, loaded.maxSortLevel], "#3: loaded").toEqual([true, 3]);
      const saved = loaded.toJSON();
      expect([saved.allowSort, saved.maxSortLevel], "#4: saved").toEqual([true, 3]);
      expect(["allowSort", "maxSortLevel"].map(name => Serializer.findProperty(kind.type, name).visible), "#5: the property grid")
        .toEqual([kind.inPropertyGrid, kind.inPropertyGrid]);
      expect(Serializer.findProperty(kind.type, "maxSortLevel").minValue, "#6").toBe(1);
    });
    test("maxSortLevel caps the append of toggleSort and replaces the last level, " + kind.type, () => {
      const q = create(kind);
      expect(q.allowSort, "#0: allowSort does not gate the code API").toBe(false);
      q.toggleSort("a");
      q.toggleSort("b", true);
      expect(getSort(q), "#1: at the default of 1 an append is a plain click").toEqual([asc("b")]);
      q.maxSortLevel = 2;
      q.toggleSort("a", true);
      expect(getSort(q), "#2: under the limit the field joins").toEqual([asc("b"), asc("a")]);
      q.toggleSort("c", true);
      expect(getSort(q), "#3: a third field replaces the second").toEqual([asc("b"), asc("c")]);
      q.sort([asc("a"), asc("b"), asc("c")]);
      q.toggleSort("d", true);
      expect(getSort(q), "#4: a longer sort from code trims to the limit").toEqual([asc("a"), asc("d")]);
      q.sort([asc("a"), asc("b"), asc("c")]);
      q.toggleSort("b", true);
      expect(getSort(q), "#5: cycling a field already in the sort trims nothing")
        .toEqual([asc("a"), { field: "b", direction: "desc" }, asc("c")]);
      q.toggleSort("b", true);
      expect(getSort(q), "#6: and neither does cycling it off").toEqual([asc("a"), asc("c")]);
      q.clearSort();
      expect(getSort(q), "#7").toEqual([]);
    });
    test("sort(), sortCriteria and JSON are not capped by maxSortLevel, " + kind.type, () => {
      const three = [asc("a"), asc("b"), asc("c")];
      const q = create(kind);
      q.sort(three);
      expect(getSort(q), "#1: sort()").toEqual(three);
      q.sortCriteria = [asc("d"), asc("c"), asc("b")];
      expect(getSort(q), "#2: sortCriteria").toEqual([asc("d"), asc("c"), asc("b")]);
      q.sort("a", "asc", true);
      expect(getSort(q).length, "#3: sort with append").toBe(4);
      const loaded = create(kind, { sortCriteria: three });
      expect(getSort(loaded), "#4: JSON").toEqual(three);
    });
    test.each([0, -3, "x", undefined, null])("maxSortLevel %o reads as 1, " + kind.type, (val: any) => {
      const q = create(kind, { maxSortLevel: 2 });
      q.maxSortLevel = val;
      expect(q.maxSortLevel, "#1: assigned").toBe(1);
      expect(create(kind, { maxSortLevel: val }).maxSortLevel, "#2: from JSON").toBe(1);
    });
    test("maxSortLevel has no upper bound and reads a number in a string, " + kind.type, () => {
      const q = create(kind);
      q.maxSortLevel = 100;
      expect(q.maxSortLevel, "#1").toBe(100);
      q.maxSortLevel = <any>"3";
      expect(q.maxSortLevel, "#2").toBe(3);
      q.maxSortLevel = 2.7;
      expect(q.maxSortLevel, "#3: a fraction is rounded down").toBe(2);
    });
    test("isSortBarVisible needs allowSort, " + kind.type, () => {
      const q = create(kind, { showSortBar: "always" });
      expect(q.isSortBarVisible, "#1").toBe(false);
      q.allowSort = true;
      expect(q.isSortBarVisible, "#2").toBe(true);
    });
  });
  sortUIKinds.filter(kind => kind.hasHeaders).forEach(kind => {
    test("isSortBarVisible with showSortBar \"auto\" follows whether the table renders a sortable header row; \"always\" does not, " + kind.type, () => {
      const visible = (extra: any): Array<boolean> => ["auto", "always"].map(show =>
        create(kind, Object.assign({ allowSort: true, showSortBar: show }, extra)).isSortBarVisible);
      expect(visible({}), "#1: the headers sort").toEqual([false, true]);
      expect(visible({ showHeader: false }), "#2: no header row").toEqual([true, true]);
      expect(visible({ transposeData: true }), "#3: transposed").toEqual([true, true]);
      expect(visible({ displayMode: "list" }), "#4: mobile").toEqual([true, true]);
    });
    test("column.isSortable needs allowSort on the matrix and on the column, " + kind.type, () => {
      const q = create(kind, { columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "text", allowSort: false }] });
      expect(q.columns.map((column: any) => column.isSortable), "#1: allowSort false").toEqual([false, false]);
      q.allowSort = true;
      expect(q.columns.map((column: any) => column.isSortable), "#2: the column opted out").toEqual([true, false]);
    });
  });
});

/* A records question tells the survey about its value once per operation: its assignment and its trigger walk write
   the value many times inside (the objects normalize their records, every setValueExpression of the walk writes one),
   and the survey gets one write at the end, with the value the operation left. */
describe("Records questions: one survey write per operation", () => {
  interface ICounts { [key: string]: number }
  function countPasses(func: () => void): number {
    const spy = vi.spyOn(SurveyModel.prototype as any, "runConditionsCore");
    try {
      func();
      return spy.mock.calls.length;
    } finally {
      spy.mockRestore();
    }
  }
  const eventNames = ["onValueChanging", "onValueChanged", "onDynamicPanelValueChanged", "onMatrixCellValueChanged"];
  // The events fired while func runs: "event:name" -> count.
  function countEvents(survey: SurveyModel, func: () => void): ICounts {
    const res: ICounts = {};
    const removers = eventNames.map((event: string) => {
      const handler = (_: SurveyModel, options: any): void => {
        const key = event + ":" + (options.name || options.columnName);
        res[key] = (res[key] || 0) + 1;
      };
      (<any>survey)[event].add(handler);
      return (): void => (<any>survey)[event].remove(handler);
    });
    try {
      func();
    } finally {
      removers.forEach((remove: () => void) => remove());
    }
    return res;
  }
  const copy = (val: any): any => JSON.parse(JSON.stringify(val));
  const nestedJson = {
    calculatedValues: [{ name: "deep", expression: "{outer[0].inner[0].x}" }],
    elements: [{
      type: "paneldynamic", name: "outer", templateElements: [
        { type: "text", name: "a" },
        { type: "paneldynamic", name: "inner", minPanelCount: 1, templateElements: [
          { type: "text", name: "x" },
          { type: "expression", name: "e", expression: "{parentPanel.a}" }] }]
    }]
  };
  const nestedData = { outer: [{ a: 1, inner: [{ x: "x0" }] }, { a: 2 }, { a: 3 }] };
  const nestedResult = [{ a: 1, inner: [{ x: "x0", e: 1 }] }, { a: 2, inner: [{ e: 2 }] }, { a: 3, inner: [{ e: 3 }] }];
  // The data's assignment writes the panel once: its nested panels normalize and write their records back inside it.
  test("survey.data: the write-backs of the nested panels reach the survey once", () => {
    const survey = new SurveyModel(nestedJson);
    let events: ICounts = {};
    const passes = countPasses(() => { events = countEvents(survey, () => { survey.data = copy(nestedData); }); });
    expect(passes, "#1: the conditions passes").toBe(2);
    expect(events["onValueChanged:outer"], "#1: onValueChanged for the panel").toBe(1);
    expect(survey.getValue("outer"), "#1: the normalized records").toEqual(nestedResult);
    expect(survey.getVariable("deep"), "#1: the calculated value").toBe("x0");
    const passesAgain = countPasses(() => { events = countEvents(survey, () => { survey.data = copy(nestedData); }); });
    expect(passesAgain, "#2: the same data again, the conditions passes").toBe(2);
    expect(events["onValueChanged:outer"], "#2: onValueChanged for the panel").toBe(1);
    expect(survey.getValue("outer"), "#2: the records").toEqual(nestedResult);
  });
  const panelsJson = {
    elements: [{ type: "text", name: "src" }, {
      type: "paneldynamic", name: "outer", panelCount: 10, templateElements: [
        { type: "text", name: "b", setValueIf: "{src} notempty", setValueExpression: "{src} + '-' + {panelIndex}" }]
    }]
  };
  const panelsResult = (src: string): Array<any> => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i: number) => ({ b: src + "-" + i }));
  test("ten panels: the setValueExpression writes of one trigger walk reach the survey in one cycle", () => {
    const survey = new SurveyModel(panelsJson);
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("outer");
    let events: ICounts = {};
    const passes = countPasses(() => { events = countEvents(survey, () => { survey.setValue("src", "v"); }); });
    expect(passes, "the change's pass and the panel's cycle").toBe(2);
    expect(events["onValueChanged:outer"], "onValueChanged for the panel").toBe(1);
    expect(survey.getValue("outer"), "the survey holds every panel's value").toEqual(panelsResult("v"));
    expect(panel.panels.map((p: any) => p.getQuestionByName("b").value), "every panel holds its value").toEqual(panelsResult("v").map((r: any) => r.b));
  });
  const rowNames = ["r0", "r1", "r2", "r3", "r4", "r5", "r6", "r7", "r8", "r9"];
  const rowsJson = (rows: Array<string>): any => ({
    elements: [{ type: "text", name: "src" }, {
      type: "matrixdropdown", name: "m", rows: rows, columns: [
        { name: "b", cellType: "text", setValueIf: "{src} notempty", setValueExpression: "{src} + '-' + {rowName}" }]
    }]
  });
  test("ten rows: the column setValueExpression writes of one trigger walk reach the survey in one cycle, matrixdropdown", () => {
    const survey = new SurveyModel(rowsJson(rowNames));
    const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("m");
    expect(matrix.visibleRows.length, "the rows are built").toBe(10);
    let events: ICounts = {};
    const passes = countPasses(() => { events = countEvents(survey, () => { survey.setValue("src", "v"); }); });
    const expected: any = {};
    rowNames.forEach((r: string) => { expected[r] = { b: "v-" + r }; });
    expect(passes, "the change's pass and the matrix's cycle").toBe(2);
    expect(events["onValueChanged:m"], "onValueChanged for the matrix").toBe(1);
    expect(survey.getValue("m"), "the survey holds every row's value").toEqual(expected);
    expect(matrix.visibleRows.map((r: any) => r.cells[0].question.value), "every row holds its value").toEqual(rowNames.map((r: string) => "v-" + r));
  });
  test("the events of an operation: the item events per item write, the survey's once", () => {
    const survey = new SurveyModel(panelsJson);
    expect(countEvents(survey, () => { survey.setValue("src", "v"); }), "#1: ten setValueExpression writes").toEqual({
      "onValueChanging:src": 1, "onValueChanged:src": 1, "onDynamicPanelValueChanged:b": 10, "onValueChanging:outer": 1, "onValueChanged:outer": 1
    });
    const nested = new SurveyModel(nestedJson);
    expect(countEvents(nested, () => { nested.data = copy(nestedData); }), "#2: a data load of the nested panels").toEqual({
      // The nested panels' builds write no record event: the first record's computed e is written in its build too.
      "onDynamicPanelValueChanged:inner": 3, "onValueChanging:outer": 1, "onValueChanged:outer": 1
    });
    const matrix = new SurveyModel(rowsJson(["r0", "r1", "r2"]));
    matrix.getQuestionByName("m").visibleRows;
    expect(countEvents(matrix, () => { matrix.setValue("src", "v"); }), "#3: three column setValueExpression writes").toEqual({
      "onValueChanging:src": 1, "onValueChanged:src": 1, "onMatrixCellValueChanged:b": 3, "onValueChanging:m": 1, "onValueChanged:m": 1
    });
  });
  test("options.reason of the one write is 'expression' when every write of the walk was a setValueExpression", () => {
    const survey = new SurveyModel(panelsJson);
    const reasons: Array<any> = [];
    survey.onValueChanging.add((_: SurveyModel, options: any) => { if (options.name === "outer") reasons.push("changing: " + options.reason); });
    survey.onValueChanged.add((_: SurveyModel, options: any) => { if (options.name === "outer") reasons.push("changed: " + options.reason); });
    survey.setValue("src", "v");
    survey.getQuestionByName("outer").value = [{ b: "typed" }];
    expect(reasons).toEqual(["changing: expression", "changed: expression", "changing: undefined", "changed: undefined"]);
  });
  test("a handler inside the operation reads the value from before it in the survey, and the new one in the question", () => {
    const survey = new SurveyModel(panelsJson);
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("outer");
    const reads: Array<any> = [];
    survey.onDynamicPanelValueChanged.add((sender: SurveyModel, options: any) => {
      if (options.panelIndex === 2) reads.push({ survey: sender.getValue("outer")[2].b, data: sender.data.outer[2].b, question: panel.value[2].b });
    });
    survey.setValue("src", "v");
    expect(reads, "the survey holds the value from before the operation").toEqual([{ survey: undefined, data: undefined, question: "v-2" }]);
    expect(survey.getValue("outer"), "after it, the survey holds the new value").toEqual(panelsResult("v"));
  });
  test("an expression over a record field no question holds reads the survey: the value from before the operation inside it", () => {
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "src" }, {
        type: "paneldynamic", name: "outer", templateElements: [
          { type: "text", name: "b", setValueIf: "{src} notempty", setValueExpression: "{src}" }]
      }]
    });
    survey.data = { outer: [{ extra: "old" }, { extra: "old" }] };
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("outer");
    const reads: Array<any> = [];
    survey.onDynamicPanelValueChanged.add((sender: SurveyModel, options: any) => {
      if (options.panelIndex === 1) reads.push(sender.runExpression("{outer[1].extra} + '/' + {outer[0].b}"));
    });
    survey.setValue("src", "v");
    expect(reads, "#1: the field no question holds, and a panel's question").toEqual(["old/v"]);
    reads.length = 0;
    survey.setValue("src", "");
    panel.value = [{ extra: "new" }, { extra: "new" }];
    expect(survey.getValue("outer"), "#2: the assignment").toEqual([{ extra: "new" }, { extra: "new" }]);
    // The assignment changes extra and b of panel 1: its two events read the assigned value.
    survey.setValue("src", "w");
    expect(reads, "#3").toEqual(["new/", "new/", "new/w"]);
    expect(survey.runExpression("{outer[1].extra} + '/' + {outer[1].b}"), "#3: after the operation").toBe("new/w");
  });
  [
    { kind: "survey.setValue", assign: (survey: SurveyModel, val: any): void => survey.setValue("outer", val) },
    { kind: "question.value", assign: (survey: SurveyModel, val: any): void => { survey.getQuestionByName("outer").value = val; } }
  ].forEach(({ kind, assign }) => {
    test("a handler inside the operation assigns the value with " + kind + ": the operation's write does not overwrite it", () => {
      const survey = new SurveyModel(panelsJson);
      const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("outer");
      let isAssigned = false;
      survey.onDynamicPanelValueChanged.add((sender: SurveyModel, options: any) => {
        if (options.panelIndex !== 4 || isAssigned) return;
        isAssigned = true;
        assign(sender, [{ b: "by handler" }]);
      });
      survey.setValue("src", "v");
      expect(isAssigned, "the handler ran").toBe(true);
      expect(panel.panels.length, "the panels follow the handler's assignment").toBe(1);
      expect(survey.getValue("outer"), "the survey holds the question's value").toEqual(panel.value);
    });
  });
  test("onValueChanging changes the value of the one write: the survey stores it and the question follows", () => {
    const survey = new SurveyModel(panelsJson);
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("outer");
    let calls = 0;
    survey.onValueChanging.add((_: SurveyModel, options: any) => {
      if (options.name !== "outer") return;
      calls++;
      options.value = [{ b: "changed" }].concat(options.value.slice(1));
    });
    survey.setValue("src", "v");
    const expected = panelsResult("v");
    expected[0].b = "changed";
    expect(calls, "one onValueChanging for the panel").toBe(1);
    expect(survey.getValue("outer"), "the survey stores the handler's value").toEqual(expected);
    expect(panel.value, "the question follows it").toEqual(expected);
    expect(panel.panels[0].getQuestionByName("b").value, "and so does its panel").toBe("changed");
  });
  test("checkErrorsMode onValueChanging: a refused write refuses the operation's whole value", () => {
    const survey = new SurveyModel({
      checkErrorsMode: "onValueChanging",
      elements: [{ type: "text", name: "src" }, {
        type: "paneldynamic", name: "outer", panelCount: 3, templateElements: [
          { type: "text", name: "b", setValueIf: "{src} notempty", setValueExpression: "{src} + '-' + {panelIndex}" }],
        validators: [{ type: "expression", expression: "{outer[2].b} empty" }]
      }]
    });
    const events = countEvents(survey, () => { survey.setValue("src", "v"); });
    expect(events["onValueChanged:outer"], "the survey refused the write").toBeUndefined();
    expect(survey.getValue("outer"), "the survey keeps the value from before the operation").toEqual([{}, {}, {}]);
    expect(survey.getQuestionByName("outer").value, "the question holds what the operation left").toEqual([{ b: "v-0" }, { b: "v-1" }, { b: "v-2" }]);
  });
  test("an exception inside the operation: the value still reaches the survey, and the next write goes at once", () => {
    const survey = new SurveyModel(panelsJson);
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("outer");
    let isThrown = false;
    survey.onDynamicPanelValueChanged.add((_: SurveyModel, options: any) => {
      if (options.panelIndex === 3 && !isThrown) {
        isThrown = true;
        throw new Error("handler");
      }
    });
    expect(() => survey.setValue("src", "v"), "the handler's error reaches the caller").toThrow("handler");
    expect(survey.getValue("outer"), "the survey holds the question's value").toEqual(panel.value);
    expect(survey.getValue("outer")[3].b, "the write that threw").toBe("v-3");
    const events = countEvents(survey, () => { panel.panels[9].getQuestionByName("b").value = "typed"; });
    expect(events["onValueChanged:outer"], "an edit afterwards is written at once").toBe(1);
    expect(survey.getValue("outer")[9].b).toBe("typed");
  });
  test("a value another question shares is written at once: the other question follows each write", () => {
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "src" },
        { type: "paneldynamic", name: "outer", valueName: "shared", panelCount: 3, templateElements: [
          { type: "text", name: "b", setValueIf: "{src} notempty", setValueExpression: "{src} + '-' + {panelIndex}" }] },
        { type: "paneldynamic", name: "other", valueName: "shared", templateElements: [{ type: "text", name: "b" }] }]
    });
    const other = <QuestionPanelDynamicModel>survey.getQuestionByName("other");
    const reads: Array<any> = [];
    survey.onDynamicPanelValueChanged.add((_: SurveyModel, options: any) => {
      if (options.question.name === "outer" && options.panelIndex === 1) reads.push(copy(other.value));
    });
    survey.setValue("src", "v");
    expect(reads, "the other question holds the first two panels' writes").toEqual([[{ b: "v-0" }, { b: "v-1" }, {}]]);
    expect(other.value, "the other question").toEqual([{ b: "v-0" }, { b: "v-1" }, { b: "v-2" }]);
  });
  [
    { kind: "resetValueIf", props: { resetValueIf: "{src} = 'clr'" } },
    { kind: "setValueExpression", props: { setValueIf: "{src} = 'clr'", setValueExpression: "''" } }
  ].forEach(({ kind, props }) => {
    test("checkErrorsMode onValueChanged: a " + kind + " that clears a required question of a panel shows its error", () => {
      const survey = new SurveyModel({
        checkErrorsMode: "onValueChanged",
        elements: [{ type: "text", name: "src" }, {
          type: "paneldynamic", name: "outer", templateElements: [Object.assign({ type: "text", name: "c", isRequired: true }, props)]
        }]
      });
      survey.data = { outer: [{ c: "1" }] };
      survey.setValue("src", "clr");
      const c = (<QuestionPanelDynamicModel>survey.getQuestionByName("outer")).panels[0].getQuestionByName("c");
      expect(c.isEmpty(), "cleared").toBe(true);
      expect(c.errors.length, "the required error").toBe(1);
    });
  });
  test("the question's own triggers do not run on the one write of its trigger walk, dynamic panel", () => {
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "src" }, {
        type: "paneldynamic", name: "outer", panelCount: 3, resetValueIf: "{outer[0].b} = 'v-0'", templateElements: [
          { type: "text", name: "b", setValueIf: "{src} notempty", setValueExpression: "{src} + '-' + {panelIndex}" }]
      }]
    });
    survey.setValue("src", "v");
    expect(survey.getValue("outer"), "the walk's values stay").toEqual([{ b: "v-0" }, { b: "v-1" }, { b: "v-2" }]);
  });
  test("the question's own triggers do not run on the one write of its trigger walk, matrixdropdown", () => {
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "src" }, {
        type: "matrixdropdown", name: "m", rows: ["r0", "r1"], resetValueIf: "{m.r0.b} = 'v'", columns: [
          { name: "b", cellType: "text", setValueIf: "{src} notempty", setValueExpression: "{src}" }]
      }]
    });
    survey.getQuestionByName("m").visibleRows;
    survey.setValue("src", "v");
    expect(survey.getValue("m"), "the walk's values stay").toEqual({ r0: { b: "v" }, r1: { b: "v" } });
  });
  test("a setValueIf of the panel over its own value that would cut the panels runs no more after its walk", () => {
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "src" }, {
        type: "paneldynamic", name: "outer", panelCount: 2, setValueIf: "{outer[1].b} = 'v-1'", setValueExpression: "[{b: 'self'}]",
        templateElements: [{ type: "text", name: "b", setValueIf: "{src} notempty", setValueExpression: "{src} + '-' + {panelIndex}" }]
      }]
    });
    expect(() => survey.setValue("src", "v"), "no error").not.toThrow();
    expect(survey.getValue("outer")).toEqual([{ b: "v-0" }, { b: "v-1" }]);
  });
  [false, true].forEach((isKeepOn: boolean) => {
    test("a resetValueIf clears the panel in its trigger walk: the key goes, keepEmptyValues " + isKeepOn, () => {
      const survey = new SurveyModel({
        elements: [{ type: "text", name: "src" }, {
          type: "paneldynamic", name: "outer", resetValueIf: "{src} = 'clear'", templateElements: [{ type: "text", name: "b" }]
        }]
      }, isKeepOn ? { runtimeSettings: { keepEmptyValues: true } } : undefined);
      survey.setValue("outer", [{ b: "1" }, { b: "2" }]);
      survey.setValue("src", "clear");
      expect(survey.getQuestionByName("outer").isEmpty(), "the question is empty").toBe(true);
      expect("outer" in survey.data, "the key is removed").toBe(false);
    });
  });
  // A trigger walk that clears answered questions: a and b follow src to empty, c to src.
  const clearTemplate = (aProps?: any): Array<any> => [
    Object.assign({ type: "text", name: "a", setValueIf: "{src} notempty", setValueExpression: "''" }, aProps),
    { type: "text", name: "b", setValueIf: "{src} notempty", setValueExpression: "''" },
    { type: "text", name: "c", setValueIf: "{src} notempty", setValueExpression: "{src}" }
  ];
  const clearPanelsJson = (props?: any, aProps?: any, extraElements?: Array<any>): any => Object.assign({
    elements: [{ type: "text", name: "src" }, {
      type: "paneldynamic", name: "outer", templateElements: clearTemplate(aProps).concat(extraElements || [])
    }]
  }, props);
  const clearRowsJson = (props?: any, aProps?: any): any => Object.assign({
    elements: [{ type: "text", name: "src" }, {
      type: "matrixdropdown", name: "m", rows: ["r0", "r1", "r2"],
      columns: clearTemplate(aProps).map((col: any) => { const res = Object.assign({ cellType: "text" }, col); delete res.type; return res; })
    }]
  }, props);
  const answered = (): any => ({ a: "1", b: "2" });
  const clearOwners = [
    {
      kind: "dynamic panel", name: "outer", itemName: "onDynamicPanelValueChanged",
      create: (props?: any, aProps?: any, options?: any): SurveyModel => {
        const survey = new SurveyModel(clearPanelsJson(props, aProps), options);
        survey.data = { outer: [answered(), answered(), answered()] };
        return survey;
      },
      items: (survey: SurveyModel): Array<any> => (<QuestionPanelDynamicModel>survey.getQuestionByName("outer")).panels,
      result: [{ c: "v" }, { c: "v" }, { c: "v" }], prefix: "panel", clearError: 1,
      // The writes of the walk with each clear at once; in onValueChanging the last owed write is refused.
      atOnceWrites: 7, refusedData: [{ c: "v" }, { c: "v" }, {}]
    },
    {
      kind: "matrixdropdown", name: "m", itemName: "onMatrixCellValueChanged",
      create: (props?: any, aProps?: any, options?: any): SurveyModel => {
        const survey = new SurveyModel(clearRowsJson(props, aProps), options);
        survey.data = { m: { r0: answered(), r1: answered(), r2: answered() } };
        (<QuestionMatrixDropdownModel>survey.getQuestionByName("m")).visibleRows;
        return survey;
      },
      items: (survey: SurveyModel): Array<any> => (<QuestionMatrixDropdownModel>survey.getQuestionByName("m")).visibleRows,
      // A matrix cell shows no required error on a value change: neither does a cell the respondent clears.
      result: { r0: { c: "v" }, r1: { c: "v" }, r2: { c: "v" } }, prefix: "row", clearError: 0,
      /* A row refuses a cell write that fails its validation on value changing (prepareRecordWrite). A row writes the
         cleared field, as a panel does, so each clear goes at once. */
      atOnceWrites: 7, refusedData: { r0: answered(), r1: answered(), r2: answered() }
    }
  ];
  const errorsOf = (items: Array<any>, name: string): Array<number> => items.map((item: any) => item.getQuestionByName(name).errors.length);
  // The keys of each record (an array of panels, or the rows of a matrixdropdown value).
  const recordKeys = (val: any): Array<Array<string>> => (Array.isArray(val) ? val : Object.keys(val).map((key: string) => val[key])).map((rec: any) => Object.keys(rec));
  clearOwners.forEach((owner) => {
    test("a trigger walk that clears answered questions writes the survey once, " + owner.kind, () => {
      const survey = owner.create();
      let events: ICounts = {};
      const passes = countPasses(() => { events = countEvents(survey, () => { survey.setValue("src", "v"); }); });
      expect(passes, "the change's pass and the owner's cycle").toBe(2);
      expect(events, "the item events per write, the survey's once").toEqual({
        "onValueChanging:src": 1, "onValueChanged:src": 1,
        [owner.itemName + ":a"]: 3, [owner.itemName + ":b"]: 3, [owner.itemName + ":c"]: 3,
        ["onValueChanging:" + owner.name]: 1, ["onValueChanged:" + owner.name]: 1
      });
      expect(survey.data[owner.name], "the values").toEqual(owner.result);
      expect(recordKeys(survey.data[owner.name]), "the cleared keys are removed").toEqual([["c"], ["c"], ["c"]]);
    });
    [false, true].forEach((isKeepOn: boolean) => {
      test("a trigger walk that clears answered questions removes their keys, keepEmptyValues " + isKeepOn + ", " + owner.kind, () => {
        const survey = owner.create(undefined, undefined, isKeepOn ? { runtimeSettings: { keepEmptyValues: true } } : undefined);
        survey.setValue("src", "v");
        expect(survey.data[owner.name], "the values").toEqual(owner.result);
        expect(recordKeys(survey.data[owner.name]), "the cleared keys are removed").toEqual([["c"], ["c"], ["c"]]);
      });
    });
    [
      { rule: "isRequired", aProps: { isRequired: true } },
      { rule: "requiredIf", aProps: { requiredIf: "{src} notempty" } }
    ].forEach(({ rule, aProps }) => {
      test("checkErrorsMode onValueChanged: the cleared question with " + rule + " gives the errors of a respondent's clear, " + owner.kind, () => {
        const survey = owner.create({ checkErrorsMode: "onValueChanged" }, aProps);
        survey.setValue("src", "v");
        const items = owner.items(survey);
        expect(errorsOf(items, "a"), "a: the required error").toEqual([owner.clearError, owner.clearError, owner.clearError]);
        expect(errorsOf(items, "b"), "b: no rule, no error").toEqual([0, 0, 0]);
        expect(survey.data[owner.name], "the values").toEqual(owner.result);
      });
    });
    test("checkErrorsMode onValueChanged: the survey validates each clear, so it goes at once, " + owner.kind, () => {
      const survey = owner.create({ checkErrorsMode: "onValueChanged" }, { isRequired: true });
      const events = countEvents(survey, () => { survey.setValue("src", "v"); });
      expect(events["onValueChanged:" + owner.name]).toBe(owner.atOnceWrites);
    });
    test("checkErrorsMode onValueChanging: the cleared required question shows its error, " + owner.kind, () => {
      const survey = owner.create({ checkErrorsMode: "onValueChanging" }, { isRequired: true });
      survey.setValue("src", "v");
      expect(errorsOf(owner.items(survey), "a"), "a: the required error").toEqual([1, 1, 1]);
      expect(survey.data[owner.name], "the survey keeps what the accepted writes left").toEqual(owner.refusedData);
    });
    test("checkErrorsMode onComplete: the cleared required question shows no error, one write, " + owner.kind, () => {
      const survey = owner.create(undefined, { isRequired: true });
      const events = countEvents(survey, () => { survey.setValue("src", "v"); });
      expect(errorsOf(owner.items(survey), "a"), "no error").toEqual([0, 0, 0]);
      expect(events["onValueChanged:" + owner.name], "one write").toBe(1);
      expect(survey.data[owner.name]).toEqual(owner.result);
    });
    test("checkErrorsMode onComplete, the owner shows errors: the cleared required question gives the errors of a respondent's clear, " + owner.kind, () => {
      const survey = owner.create(undefined, { isRequired: true });
      const c = owner.items(survey)[1].getQuestionByName("c");
      c.isRequired = true;
      survey.validate(true);
      expect(errorsOf(owner.items(survey), "c"), "c shows its error").toEqual([0, 1, 0]);
      survey.setValue("src", "v");
      expect(errorsOf(owner.items(survey), "a"), "a: the required error").toEqual([owner.clearError, owner.clearError, owner.clearError]);
      expect(errorsOf(owner.items(survey), "c"), "c is answered").toEqual([0, 0, 0]);
    });
    test("checkErrorsMode onValueChanged: a validator of the cleared question checks the value the walk leaves, " + owner.kind, () => {
      const survey = owner.create({ checkErrorsMode: "onValueChanged" },
        { validators: [{ type: "expression", expression: "{" + owner.prefix + ".c} notempty" }] });
      survey.setValue("src", "v");
      expect(errorsOf(owner.items(survey), "a")).toEqual([0, 0, 0]);
    });
    test("a walk that clears and sets the same required question: no error, " + owner.kind, () => {
      const survey = owner.create({ checkErrorsMode: "onValueChanged" },
        { isRequired: true, resetValueIf: "{src} notempty", setValueExpression: "{src} + '!'" });
      survey.setValue("src", "v");
      expect(errorsOf(owner.items(survey), "a")).toEqual([0, 0, 0]);
      expect(owner.items(survey).map((item: any) => item.getQuestionByName("a").value)).toEqual(["v!", "v!", "v!"]);
    });
  });
  // The survey validates an at-once clear as the panel's changing question only; the walk's owed write validates
  // every panel. A clear goes at once whenever the survey validates on it, so the questions the walk did not touch keep
  // their state.
  ["onValueChanged", "onValueChanging", "onComplete"].forEach((mode: string) => {
    test("checkErrorsMode " + mode + ": a walk that only clears validates no question it did not touch, dynamic panel", () => {
      const survey = new SurveyModel({
        checkErrorsMode: mode,
        elements: [{ type: "text", name: "src" }, {
          type: "paneldynamic", name: "outer", templateElements: [
            { type: "panel", name: "p", isRequired: true, elements: [clearTemplate()[0], { type: "text", name: "d" }] },
            { type: "text", name: "r", isRequired: true },
            { type: "text", name: "v", validators: [{ type: "expression", expression: "{panel.v} = 'ok'" }] }]
        }]
      });
      survey.data = { outer: [{ a: "1", v: "bad" }, { a: "2", v: "bad" }] };
      survey.setValue("src", "v");
      const panels = (<QuestionPanelDynamicModel>survey.getQuestionByName("outer")).panels;
      expect(panels.map((p: any) => p.getElementByName("p").errors.length), "the required panel").toEqual([0, 0]);
      expect(errorsOf(panels, "r"), "an untouched required question").toEqual([0, 0]);
      expect(errorsOf(panels, "v"), "an untouched invalid question").toEqual([0, 0]);
      expect(survey.data.outer, "the cleared values").toEqual([{ v: "bad" }, { v: "bad" }]);
    });
  });
});
