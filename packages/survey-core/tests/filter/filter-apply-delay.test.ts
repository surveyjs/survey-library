import { describe, test, expect, vi, beforeEach, afterEach } from "vitest";
import { SurveyModel } from "../../src/survey";
import { QuestionFilterModel } from "../../src/question_filter";
import { QuestionMatrixDynamicModel } from "../../src/question_matrixdynamic";
import { settings } from "../../src/settings";
import { ArrayDynamicDataSource } from "../../src/dynamic-data/dynamic-data-sources";
import { FakeServerSource, serverRecords, flush } from "../dynamic-data/remote-source-integration-helpers";
import { pickPreset } from "./filter-test-helpers";

const columns = [{ name: "col1", cellType: "text" }, { name: "col2", cellType: "text", inputType: "number" }];
// Each matrix records what is written into it; m reads from a server, local keeps its records in memory.
// "either" is a preset the badges cannot show: selected, it locks them (isLocked).
async function setUp(): Promise<{ survey: SurveyModel, control: QuestionFilterModel,
  writes: { [name: string]: Array<string> }, }> {
  const survey = new SurveyModel({ elements: [
    { type: "matrixdynamic", name: "m", rowCount: 0, pageSize: 5, columns: columns },
    { type: "matrixdynamic", name: "local", rowCount: 0, columns: columns },
    { type: "filter", name: "f", targetQuestion: "m", showSearchBar: true, searchFields: ["col1"],
      presets: [{ name: "small", expression: "{col2} < 3" }, { name: "either", expression: "{col2} < 3 or {col2} > 9" }] }] });
  (<QuestionMatrixDynamicModel>survey.getQuestionByName("m")).dataSource = new FakeServerSource(serverRecords(12));
  await flush();
  const writes: { [name: string]: Array<string> } = {};
  ["m", "local"].forEach(name => {
    const q: any = survey.getQuestionByName(name);
    const original = q.setControlFilter.bind(q);
    writes[name] = [];
    q.setControlFilter = (key: string, expression: string): void => { writes[name].push(expression); original(key, expression); };
  });
  return { survey: survey, control: <QuestionFilterModel>survey.getQuestionByName("f"), writes: writes };
}
// The control's buttons, clicked as a renderer clicks them.
const chip = (control: QuestionFilterModel, id: string): any => control.chipsToolbar.getActionById(id);
// A field's chip popup: an operator and a value, then its Apply.
function applyFieldPopup(control: QuestionFilterModel, name: string, operator: string, value: any): void {
  const popup = control.createFieldPopup(name, (): void => { });
  popup.editor.survey.getQuestionByName("f0_operator").value = operator;
  popup.editor.survey.getQuestionByName("f0_value").value = value;
  popup.footerToolbar.actions[0].action();
  popup.dispose();
}

describe("Filter Control over a remote source: the respondent's changes are debounced", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); settings.filterApplyDelay = 300; });

  test("typing is written once, after the delay; the expression is composed at once", async () => {
    const { control, writes } = await setUp();
    control.onSearchInput("v");
    control.onSearchInput("v1");
    expect(control.searchString, "#0").toBe("v1");
    expect(control.combinedExpression, "#1: composed at once").toBe("{col1} contains 'v1'");
    expect(writes.m, "#2: nothing written yet").toEqual([]);
    vi.advanceTimersByTime(299);
    expect(writes.m, "#3").toEqual([]);
    vi.advanceTimersByTime(1);
    expect(writes.m, "#4: one write for the burst").toEqual(["{col1} contains 'v1'"]);
  });
  test("the search box's clear button is debounced like typing", async () => {
    const { control, writes } = await setUp();
    control.onSearchInput("v1");
    vi.advanceTimersByTime(300);
    control.searchClearAction.action();
    expect(control.searchString, "#1").toBe("");
    expect(writes.m.length, "#2").toBe(1);
    vi.advanceTimersByTime(300);
    expect(writes.m, "#3").toEqual(["{col1} contains 'v1'", ""]);
  });
  test("a pick in the presets' list and the presets' chip cross", async () => {
    const { control, writes } = await setUp();
    pickPreset(control, "small");
    expect(control.selectedPreset, "#1").toBe("small");
    expect(writes.m, "#2").toEqual([]);
    vi.advanceTimersByTime(300);
    expect(writes.m, "#3").toEqual(["{col2} < 3"]);
    chip(control, "sv-filter-presets").clearAction.action();
    expect(control.selectedPreset, "#4").toBe("");
    expect(writes.m.length, "#5").toBe(1);
    vi.advanceTimersByTime(300);
    expect(writes.m, "#6").toEqual(["{col2} < 3", ""]);
  });
  test("a field popup's Apply and the field chip's cross", async () => {
    const { control, writes } = await setUp();
    applyFieldPopup(control, "col2", "greater", 5);
    expect(control.combinedExpression, "#1").toBe("{col2} > 5");
    expect(writes.m, "#2").toEqual([]);
    vi.advanceTimersByTime(300);
    expect(writes.m, "#3").toEqual(["{col2} > 5"]);
    chip(control, "sv-filter-field-col2").clearAction.action();
    expect(control.combinedExpression, "#4").toBe("");
    expect(writes.m.length, "#5").toBe(1);
    vi.advanceTimersByTime(300);
    expect(writes.m, "#6").toEqual(["{col2} > 5", ""]);
  });
  test("the Clear button and a click on a locked field chip", async () => {
    const { control, writes } = await setUp();
    pickPreset(control, "small");
    vi.advanceTimersByTime(300);
    control.clearToolbar.getActionById("sv-filter-clear").action();
    expect(control.selectedPreset, "#1").toBe("");
    expect(writes.m.length, "#2").toBe(1);
    vi.advanceTimersByTime(300);
    expect(writes.m, "#3").toEqual(["{col2} < 3", ""]);
    pickPreset(control, "either");
    vi.advanceTimersByTime(300);
    expect(control.isLocked, "#4").toBe(true);
    chip(control, "sv-filter-field-col2").action();
    expect(control.selectedPreset, "#5: the click clears the locked filter").toBe("");
    expect(writes.m.length, "#6").toBe(3);
    vi.advanceTimersByTime(300);
    expect(writes.m[3], "#7").toBe("");
  });
  test("the dialog's Apply is one deliberate change: written at once, the pending write goes with it", async () => {
    const { control, writes } = await setUp();
    control.onSearchInput("v1");
    control.applyFilterState({ selectedPreset: "", conditions: [{ field: "col2", operator: "less", value: 9 }], searchString: "v1" });
    expect(writes.m, "#1: at once").toEqual(["({col2} < 9) and ({col1} contains 'v1')"]);
    vi.advanceTimersByTime(300);
    expect(writes.m, "#2: nothing follows").toEqual(["({col2} < 9) and ({col1} contains 'v1')"]);
  });
  test("a change undone within the delay writes nothing", async () => {
    const { control, writes } = await setUp();
    control.onSearchInput("x");
    control.onSearchInput("");
    vi.advanceTimersByTime(300);
    expect(writes.m, "#1").toEqual([]);
  });
  test("re-pointing the control writes into the new source at once and drops the pending write", async () => {
    const { control, writes } = await setUp();
    control.onSearchInput("v1");
    control.targetQuestion = "local";
    expect(writes.local, "#1: at once").toEqual(["{col1} contains 'v1'"]);
    expect(writes.m, "#2: the old source is cleared, nothing else").toEqual([""]);
    vi.advanceTimersByTime(300);
    expect(writes.m, "#3: the pending write was dropped").toEqual([""]);
    control.onSearchInput("v2");
    expect(writes.local[1], "#4: a local source is written at once").toBe("{col1} contains 'v2'");
  });
  test("dispose drops the pending write", async () => {
    const { control, writes } = await setUp();
    control.onSearchInput("v1");
    control.dispose();
    vi.advanceTimersByTime(300);
    expect(writes.m, "#1: only the detach").toEqual([""]);
  });
  test("a pending write is dropped when the source question is disposed", async () => {
    const { survey, control, writes } = await setUp();
    control.onSearchInput("v1");
    survey.getQuestionByName("m").dispose();
    vi.advanceTimersByTime(300);
    expect(writes.m, "#1: nothing is written into a disposed question").toEqual([]);
  });
  test("restoring the saved state writes at once: it is not a respondent's change", async () => {
    const { survey, writes } = await setUp();
    survey.uiState = { questions: { f: { filter: { selectedPreset: "small" } } } };
    expect(writes.m, "#1").toEqual(["{col2} < 3"]);
  });
  test("a target over an in-memory source (ArrayDynamicDataSource) is filtered at once: there is no request to save", async () => {
    const survey = new SurveyModel({ elements: [
      { type: "matrixdynamic", name: "m", rowCount: 0, columns: columns },
      { type: "filter", name: "f", targetQuestion: "m", showSearchBar: true, searchFields: ["col1"] }] });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    matrix.dataSource = ArrayDynamicDataSource.fromArray(serverRecords(12));
    const control = <QuestionFilterModel>survey.getQuestionByName("f");
    expect(matrix.visibleRows.length, "#1").toBe(12);
    control.onSearchInput("v1");
    expect(matrix.visibleRows.length, "#2: typing, v1, v10, v11").toBe(3);
    control.onSearchInput("");
    control.applyFilter("{col2} < 2");
    expect(matrix.visibleRows.length, "#3: applyFilter").toBe(2);
  });
  test("a target over a remote source it reads whole (no paging) is filtered at once: the filter asks no request", async () => {
    const survey = new SurveyModel({ elements: [
      { type: "matrixdynamic", name: "m", rowCount: 0, columns: columns },
      { type: "filter", name: "f", targetQuestion: "m", showSearchBar: true, searchFields: ["col1"] }] });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    const source = new FakeServerSource(serverRecords(12), ["insert", "update", "remove"]);
    matrix.dataSource = source;
    await flush();
    const control = <QuestionFilterModel>survey.getQuestionByName("f");
    const callCount = source.calls.length;
    expect(matrix.visibleRows.length, "#1").toBe(12);
    control.onSearchInput("v1");
    expect(matrix.visibleRows.length, "#2: typing, v1, v10, v11").toBe(3);
    expect(source.calls.length, "#3: the list filtered what it holds").toBe(callCount);
  });
  test("a quick filter editor applied in code writes at once: only the field's popup is the respondent's change", async () => {
    const { control, writes } = await setUp();
    const editor = control.createQuickFilterEditor("col2");
    editor.survey.getQuestionByName("f0_operator").value = "greater";
    editor.survey.getQuestionByName("f0_value").value = 5;
    editor.apply();
    expect(writes.m, "#1").toEqual(["{col2} > 5"]);
    editor.dispose();
  });
  test("settings.filterApplyDelay = 0 writes at once", async () => {
    settings.filterApplyDelay = 0;
    const { control, writes } = await setUp();
    control.onSearchInput("v1");
    expect(writes.m, "#1").toEqual(["{col1} contains 'v1'"]);
  });
});

describe("Filter Control over a remote source: a call of its API is written at once", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  test("searchString, setFieldCondition, a preset, applyFilter and clearFilter each write at once", async () => {
    const { control, writes } = await setUp();
    control.searchString = "v1";
    expect(writes.m, "#1: searchString").toEqual(["{col1} contains 'v1'"]);
    control.setFieldCondition("col2", "greater", 5);
    expect(writes.m[1], "#2: setFieldCondition").toBe("({col2} > 5) and ({col1} contains 'v1')");
    control.applyPreset("small");
    expect(writes.m[2], "#3: applyPreset").toBe("({col2} < 3) and ({col1} contains 'v1')");
    control.togglePreset("small");
    expect(writes.m[3], "#4: togglePreset turns it off").toBe("{col1} contains 'v1'");
    control.applyFilter("{col2} < 2");
    expect(writes.m[4], "#5: applyFilter").toBe("({col2} < 2) and ({col1} contains 'v1')");
    control.clearFilter();
    expect(writes.m[5], "#6: clearFilter").toBe("{col1} contains 'v1'");
    vi.advanceTimersByTime(300);
    expect(writes.m.length, "#7: nothing follows").toBe(6);
  });
  test("a call writes the respondent's pending change with its own", async () => {
    const { control, writes } = await setUp();
    control.onSearchInput("v1");
    control.setFieldCondition("col2", "greater", 5);
    expect(writes.m, "#1: at once, with the search").toEqual(["({col2} > 5) and ({col1} contains 'v1')"]);
    vi.advanceTimersByTime(300);
    expect(writes.m.length, "#2: the pending write went with it").toBe(1);
  });
});
