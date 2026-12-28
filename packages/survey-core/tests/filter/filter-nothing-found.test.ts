import { describe, test, expect } from "vitest";
import { SurveyModel } from "../../src/survey";
import { QuestionFilterModel } from "../../src/question_filter";
import { QuestionMatrixDynamicModel } from "../../src/question_matrixdynamic";
import { QuestionMatrixDropdownModel } from "../../src/question_matrixdropdown";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { surveyLocalization } from "../../src/surveyStrings";
import { FakeServerSource, serverRecords, flush } from "../data-source/remote-source-integration-helpers";

const NOTHING_FOUND = "Nothing found, try different filters or keywords";
const records = [{ name: "Ann", age: 30 }, { name: "Bob", age: 12 }];
const columns = [{ name: "name", cellType: "text" }, { name: "age", cellType: "text", inputType: "number" }];

// A Filter Control "f" that searches by name over a matrixdynamic "m" holding the records given (none: an empty list).
function matrixSurvey(matrix: any = {}, value: Array<any> = records): SurveyModel {
  const target: any = Object.assign({ type: "matrixdynamic", name: "m", rowCount: 0, columns: columns }, matrix);
  if (value.length > 0) {
    target.defaultValue = value;
  }
  return new SurveyModel({ elements: [{ type: "filter", name: "f", targetQuestion: "m", searchFields: ["name"] }, target] });
}
function panelSurvey(panel: any = {}): SurveyModel {
  return new SurveyModel({ elements: [
    { type: "filter", name: "f", targetQuestion: "p", searchFields: ["name"] },
    Object.assign({ type: "paneldynamic", name: "p", templateElements: [{ type: "text", name: "name" }], defaultValue: records }, panel)] });
}
function controlOf(survey: SurveyModel, name: string = "f"): QuestionFilterModel {
  return <QuestionFilterModel>survey.getQuestionByName(name);
}
function matrixOf(survey: SurveyModel): QuestionMatrixDynamicModel {
  return <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
}
function panelOf(survey: SurveyModel): QuestionPanelDynamicModel {
  return <QuestionPanelDynamicModel>survey.getQuestionByName("p");
}

describe("Filter Control: Nothing found in the target", () => {
  test("T1 matrixdynamic: a search that finds nothing keeps the table and shows Nothing found", () => {
    const survey = matrixSurvey();
    const m = matrixOf(survey);
    expect([m.visibleRows.length, m.showNothingFound], "#1").toEqual([2, false]);
    controlOf(survey).searchString = "zzz";
    expect(m.visibleRows.length, "#2").toBe(0);
    expect([m.showNothingFound, m.showRowsTable, m.showNoRowsPlaceholder], "#3").toEqual([true, true, false]);
    controlOf(survey).searchString = "";
    expect([m.visibleRows.length, m.showNothingFound], "#4").toEqual([2, false]);
  });
  test("T2 hideColumnsIfEmpty: the headers stay while a control filter is active", () => {
    const survey = matrixSurvey({ hideColumnsIfEmpty: true });
    const m = matrixOf(survey);
    controlOf(survey).searchString = "zzz";
    expect([m.renderedTable.showTable, m.showNoRowsPlaceholder, m.showNothingFound], "#1").toEqual([true, false, true]);
    controlOf(survey).searchString = "";
    m.value = [];
    expect([m.renderedTable.showTable, m.showNoRowsPlaceholder, m.showNothingFound], "#2: no filter, no rows").toEqual([false, true, false]);
  });
  test("T3 an empty list: Nothing found under a control filter, the usual placeholder without one", () => {
    const survey = matrixSurvey({ hideColumnsIfEmpty: true }, []);
    const m = matrixOf(survey);
    expect([m.showNothingFound, m.showNoRowsPlaceholder], "#1: no filter").toEqual([false, true]);
    controlOf(survey).searchString = "zzz";
    expect([m.showNothingFound, m.showNoRowsPlaceholder, m.renderedTable.showTable], "#2").toEqual([true, false, true]);
    controlOf(survey).searchString = "";
    expect([m.showNothingFound, m.showNoRowsPlaceholder], "#3").toEqual([false, true]);
  });
  test("T4 records the authored filterExpression cuts off alone are not 'nothing found'", () => {
    const survey = matrixSurvey({ filterExpression: "{age} > 100" });
    const m = matrixOf(survey);
    expect([m.visibleRows.length, m.showNothingFound], "#1").toEqual([0, false]);
  });
  test("T5 paneldynamic: Nothing found replaces No entries, and Add stays under it", () => {
    const survey = panelSurvey();
    const p = panelOf(survey);
    controlOf(survey).searchString = "zzz";
    expect([p.visiblePanelCount, p.showNothingFound, p.getShowNoEntriesPlaceholder()], "#1").toEqual([0, true, false]);
    expect([p.getShowPlaceholderToolbar(), p.footerToolbar.getActionById("sv-pd-add-btn").visible], "#2: Add").toEqual([true, true]);
    expect(p.getRootCss().indexOf("sd-question--empty"), "#3: not the empty look").toBe(-1);
    controlOf(survey).searchString = "";
    expect([p.visiblePanelCount, p.showNothingFound], "#4").toEqual([2, false]);
  });
  test("T5b paneldynamic in a carousel: no progress text over Nothing found", () => {
    const survey = panelSurvey({ displayMode: "carousel" });
    const p = panelOf(survey);
    const progress = p.footerToolbar.getActionById("sv-pd-progress-text");
    expect(progress.visible, "#1: two panels").toBe(true);
    controlOf(survey).searchString = "zzz";
    expect([p.showNothingFound, progress.visible], "#2").toEqual([true, false]);
  });
  test("T6 matrixdropdown: Nothing found under the headers, in the records container", () => {
    const survey = new SurveyModel({ elements: [
      { type: "filter", name: "f", targetQuestion: "m", searchFields: ["name"] },
      { type: "matrixdropdown", name: "m", rows: ["r1", "r2"], columns: [{ name: "name", cellType: "text" }],
        defaultValue: { r1: { name: "Ann" }, r2: { name: "Bob" } } }] });
    const m = <QuestionMatrixDropdownModel>survey.getQuestionByName("m");
    expect([m.showNothingFound, m.hasRecordsContent], "#1").toEqual([false, true]);
    controlOf(survey).searchString = "zzz";
    expect([m.visibleRows.length, m.showNothingFound, m.renderedTable.showTable], "#2").toEqual([0, true, true]);
    expect(m.recordsStatusText, "#3").toBe(NOTHING_FOUND);
  });
  test("T7 a remote source: not during the first read, once nothing came, and under a reload", async () => {
    const survey = new SurveyModel({ elements: [
      { type: "filter", name: "f", targetQuestion: "m", presets: [{ name: "none", expression: "{col1} = 'none'" }], defaultPreset: "none" },
      { type: "matrixdynamic", name: "m", rowCount: 0, pageSize: 5, columns: [{ name: "col1" }] }] });
    const m = matrixOf(survey);
    const source = new FakeServerSource(serverRecords(12));
    source.auto = false;
    m.dataSource = source;
    expect([m.isDataLoading, m.showNothingFound, m.recordsStatusText], "#1: the first read").toEqual([true, false, "Loading..."]);
    source.auto = true;
    source.settleAll();
    await flush();
    expect([m.isDataLoading, m.visibleRows.length, m.showNothingFound, m.recordsStatusText], "#2").toEqual([false, 0, true, NOTHING_FOUND]);
    source.auto = false;
    m.refreshDataSource();
    expect([m.isDataLoading, m.showNothingFound, m.recordsStatusText], "#3: under the overlay").toEqual([true, true, "Loading..."]);
    source.auto = true;
    source.settleAll();
    await flush();
    expect([m.isDataLoading, m.recordsStatusText], "#4").toEqual([false, NOTHING_FOUND]);
  });
  test("T8 the designer shows no Nothing found", () => {
    const survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON({ elements: [{ type: "matrixdynamic", name: "m", rowCount: 0, columns: columns, defaultValue: records }] });
    const m = matrixOf(survey);
    m.setControlFilter("filterControl:test", "{name} = 'zzz'");
    expect(m.showNothingFound).toBe(false);
  });
  test("T9 recordsStatusText: the Nothing found text while it shows, empty otherwise", () => {
    const survey = matrixSurvey();
    const m = matrixOf(survey);
    expect([m.recordsStatusText, m.loadingStatusText], "#1").toEqual(["", ""]);
    controlOf(survey).searchString = "zzz";
    expect([m.recordsStatusText, m.loadingStatusText], "#2: loadingStatusText stays the loading text").toEqual([NOTHING_FOUND, ""]);
    expect(m.nothingFoundText, "#3").toBe(NOTHING_FOUND);
    controlOf(survey).searchString = "";
    expect(m.recordsStatusText, "#4").toBe("");
  });
  test("T10 hasRecordsContent: a target without a source has the container while a control is bound", () => {
    const survey = new SurveyModel({ elements: [
      { type: "filter", name: "f", targetQuestion: "m" },
      { type: "matrixdynamic", name: "m", columns: [{ name: "name" }] },
      { type: "matrixdynamic", name: "other", columns: [{ name: "name" }] }] });
    const m = matrixOf(survey);
    const other = <QuestionMatrixDynamicModel>survey.getQuestionByName("other");
    expect([m.hasRecordsContent, other.hasRecordsContent], "#1").toEqual([true, false]);
    controlOf(survey).targetQuestion = "other";
    expect([m.hasRecordsContent, other.hasRecordsContent], "#2: re-pointed").toEqual([false, true]);
    survey.pages[0].removeElement(controlOf(survey));
    expect(other.hasRecordsContent, "#3: the control is gone").toBe(false);
  });
  test("T11 the text comes from the survey's locale", () => {
    surveyLocalization.locales["filternf"] = { filterNoRecordsFound: "Nichts gefunden" };
    try {
      const survey = matrixSurvey();
      const m = matrixOf(survey);
      controlOf(survey).searchString = "zzz";
      expect(m.nothingFoundText, "#1").toBe(NOTHING_FOUND);
      survey.locale = "filternf";
      expect([m.nothingFoundText, m.recordsStatusText], "#2").toEqual(["Nichts gefunden", "Nichts gefunden"]);
    } finally {
      delete surveyLocalization.locales["filternf"];
    }
  });
  test("T12 a row added under Nothing found is shown, and the state goes", () => {
    const survey = matrixSurvey();
    const m = matrixOf(survey);
    controlOf(survey).searchString = "zzz";
    expect(m.showNothingFound, "#1").toBe(true);
    m.addRow();
    expect([m.visibleRows.length, m.showNothingFound], "#2").toEqual([1, false]);
  });
  test("T13 removing the last row the filter shows turns Nothing found on", () => {
    const survey = matrixSurvey();
    const m = matrixOf(survey);
    controlOf(survey).searchString = "Ann";
    expect([m.visibleRows.length, m.showNothingFound], "#1").toEqual([1, false]);
    m.removeRow(0);
    expect([m.visibleRows.length, m.showNothingFound, m.renderedTable.showTable], "#2").toEqual([0, true, true]);
  });
  test("T14 two controls on one target: Nothing found stays while either filters", () => {
    const survey = new SurveyModel({ elements: [
      { type: "filter", name: "f", targetQuestion: "m", searchFields: ["name"] },
      { type: "filter", name: "g", targetQuestion: "m", searchFields: ["name"] },
      { type: "matrixdynamic", name: "m", rowCount: 0, columns: columns, defaultValue: records }] });
    const m = matrixOf(survey);
    controlOf(survey, "f").searchString = "zzz";
    controlOf(survey, "g").searchString = "Ann";
    expect(m.showNothingFound, "#1").toBe(true);
    controlOf(survey, "f").searchString = "";
    expect([m.visibleRows.length, m.showNothingFound], "#2: g still filters").toEqual([1, false]);
    controlOf(survey, "g").searchString = "yyy";
    expect(m.showNothingFound, "#3").toBe(true);
    controlOf(survey, "g").searchString = "";
    expect([m.visibleRows.length, m.showNothingFound], "#4").toEqual([2, false]);
    survey.pages[0].removeElement(controlOf(survey, "f"));
    expect(m.hasRecordsContent, "#5: g is still bound").toBe(true);
  });
  test("T15 a transposed matrix counts its records, not its rendered rows", () => {
    const survey = matrixSurvey({ transposeData: true });
    const m = matrixOf(survey);
    controlOf(survey).searchString = "zzz";
    expect([m.visibleRows.length, m.renderedTable.rows.length > 0, m.showNothingFound], "#1").toEqual([0, true, true]);
  });
  test("T16 a control taken away while Nothing found shows takes the state and the container with it", () => {
    const survey = matrixSurvey();
    const m = matrixOf(survey);
    const control = controlOf(survey);
    control.searchString = "zzz";
    expect([m.showNothingFound, m.hasRecordsContent], "#1").toEqual([true, true]);
    survey.pages[0].removeElement(control);
    expect([m.visibleRows.length, m.showNothingFound, m.hasRecordsContent], "#2").toEqual([2, false, false]);
  });
  test("T17 the CSS classes of Nothing found, and the records container of a matrixdropdown", () => {
    const survey = new SurveyModel({ elements: [
      { type: "matrixdynamic", name: "md", columns: columns },
      { type: "matrixdropdown", name: "mf", rows: ["r1"], columns: columns },
      { type: "paneldynamic", name: "pd", templateElements: [{ type: "text", name: "name" }] }] });
    ["md", "mf", "pd"].forEach((name: string): void => {
      const css = survey.getQuestionByName(name).cssClasses;
      expect([css.nothingFound, css.nothingFoundIcon], name).toEqual(["sd-records__nothing-found", "sd-records__nothing-found-icon"]);
    });
    const css = survey.getQuestionByName("mf").cssClasses;
    expect([css.recordsContent, css.recordsBody, css.recordsLoadingStatus], "mf: the container")
      .toEqual(["sd-records__content", "sd-records__body", "sd-records__loading-status sd-visuallyhidden"]);
  });
  test("T18 a matrix without a control: its elements update under an update lock", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", rowCount: 2, columns: columns }] });
    const m = matrixOf(survey);
    expect(m.renderedTable.showTable, "#1").toBe(true);
    m.beginUpdate();
    expect(() => m.updateElementVisibility(), "#2").not.toThrow();
    m.endUpdate();
    expect([m.visibleRows.length, m.renderedTable.showTable, m.showNothingFound], "#3").toEqual([2, true, false]);
  });
  test("T19 a row that comes or goes under a filter changes a property of the question itself", () => {
    // A renderer observes the question it renders, not always its rendered table (Vue 3 does not): a row added
    // or removed without a rebuild (onAddedRow, onRemovedRow) has to reach it through the question.
    const survey = matrixSurvey();
    const m = matrixOf(survey);
    const changes: Array<boolean> = [];
    m.registerPropertyChangedHandlers(["hasVisibleRows"], () => { changes.push(m.showNothingFound); });
    controlOf(survey).searchString = "zzz";
    expect(m.showNothingFound, "#1").toBe(true);
    changes.length = 0;
    m.addRow();
    expect([m.showNothingFound, changes], "#2: added").toEqual([false, [false]]);
    controlOf(survey).searchString = "Ann";
    expect(m.visibleRows.length, "#3").toBe(1);
    changes.length = 0;
    m.removeRow(0);
    expect([m.showNothingFound, changes], "#4: removed").toEqual([true, [true]]);
  });
});
