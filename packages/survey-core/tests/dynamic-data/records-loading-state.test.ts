import { describe, test, expect, vi, beforeEach, afterEach } from "vitest";
import { SurveyModel } from "../../src/survey";
import { QuestionMatrixDynamicModel } from "../../src/question_matrixdynamic";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { FakeServerSource, serverRecords, flush } from "./remote-source-integration-helpers";
import { Action } from "../../src/actions/action";
import { ActionContainer } from "../../src/actions/container";
import { ListModel } from "../../src/list";
import { settings } from "../../src/settings";
import { PopupModalManager } from "../../src/popup-modal-manager";
import { IDialogOptions } from "../../src/popup";

function createMatrixWith(source: FakeServerSource, json?: any): QuestionMatrixDynamicModel {
  const survey = new SurveyModel({ elements: [Object.assign({
    type: "matrixdynamic", name: "matrix", rowCount: 0, pageSize: 5, columns: [{ name: "col1" }] }, json)] });
  const question = <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix");
  question.dataSource = source;
  return question;
}
function createPanelWith(source: FakeServerSource, json?: any): QuestionPanelDynamicModel {
  const survey = new SurveyModel({ elements: [Object.assign({
    type: "paneldynamic", name: "panel", panelCount: 0, pageSize: 5,
    templateElements: [{ type: "text", name: "col1" }] }, json)] });
  const question = <QuestionPanelDynamicModel>survey.getQuestionByName("panel");
  question.dataSource = source;
  return question;
}
// A server that answers when the test says so.
function deferred(records: Array<any>): FakeServerSource {
  const source = new FakeServerSource(records);
  source.auto = false;
  return source;
}

describe("Records loading: what the renderers read", () => {
  test("isDataSourceAssigned follows the assigned source and is reactive", async () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "matrix", rowCount: 0, columns: [{ name: "col1" }] }] });
    const question = <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix");
    const changes: Array<boolean> = [];
    question.registerPropertyChangedHandlers(["isDataSourceAssigned"], () => { changes.push(question.isDataSourceAssigned); });
    expect(question.isDataSourceAssigned, "#1").toBe(false);
    question.dataSource = new FakeServerSource(serverRecords(3));
    await flush();
    expect(question.isDataSourceAssigned, "#2").toBe(true);
    question.dataSource = undefined;
    expect(question.isDataSourceAssigned, "#3").toBe(false);
    expect(changes, "#4").toEqual([true, false]);
  });
  test("removing the source while it loads leaves neither the container nor the loading state", () => {
    const question = createMatrixWith(deferred(serverRecords(10)));
    expect([question.isDataSourceAssigned, question.isDataLoading], "#1").toEqual([true, true]);
    question.dataSource = undefined;
    expect([question.isDataSourceAssigned, question.isDataLoading], "#2").toEqual([false, false]);
  });
  test("matrix: the container css, its parts and the status text follow the read", async () => {
    const source = deferred(serverRecords(10));
    const question = createMatrixWith(source);
    expect(question.getRecordsContentCss(), "#1: the first read").toBe("sd-records__content sd-records__content--loading sd-records__content--first-loading");
    expect(question.cssClasses.recordsBody, "#2").toBe("sd-records__body");
    expect(question.cssClasses.recordsLoadingOverlay, "#3").toBe("sd-records__loading-overlay");
    expect(question.cssClasses.recordsLoadingStatus, "#4").toBe("sd-records__loading-status sd-visuallyhidden");
    expect(question.loadingStatusText, "#5: the live region says it while the page is read").toBe("Loading...");
    source.settleAll();
    await flush();
    expect(question.getRecordsContentCss(), "#6").toBe("sd-records__content");
    expect(question.loadingStatusText, "#7: and nothing after").toBe("");
    question.refreshDataSource();
    expect(question.getRecordsContentCss(), "#8: a reload keeps the height of what it shows").toBe("sd-records__content sd-records__content--loading");
    expect(question.loadingStatusText, "#9").toBe("Loading...");
  });
  test("panel: the status region's class", () => {
    const question = createPanelWith(deferred(serverRecords(10)));
    expect(question.cssClasses.recordsLoadingStatus, "#1").toBe("sd-records__loading-status sd-visuallyhidden");
  });
  test("panel: the container css follows the read", async () => {
    const source = deferred(serverRecords(10));
    const question = createPanelWith(source);
    expect(question.getRecordsContentCss(), "#1").toBe("sd-records__content sd-records__content--loading sd-records__content--first-loading");
    source.settleAll();
    await flush();
    expect(question.getRecordsContentCss(), "#2").toBe("sd-records__content");
  });
  test("panel: no 'No entries' placeholder while the first page loads, and no empty root", async () => {
    const source = deferred([]);
    const question = createPanelWith(source);
    expect(question.getShowNoEntriesPlaceholder(), "#1").toBe(false);
    expect(question.getRootCss().indexOf("sd-question--empty"), "#2").toBe(-1);
    source.settleAll();
    await flush();
    expect(question.getShowNoEntriesPlaceholder(), "#3: nothing came").toBe(true);
  });
  test("panel: the Add button stops pointing at the placeholder while loading, and again after", async () => {
    const source = deferred([]);
    const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "panel", panelCount: 0, pageSize: 5,
      templateElements: [{ type: "text", name: "col1" }] }] });
    const question = <QuestionPanelDynamicModel>survey.getQuestionByName("panel");
    const addButton = question.footerToolbar.getActionById("sv-pd-add-btn");
    expect(addButton.ariaDescribedBy, "#1: no source, the placeholder shows").toBe(question.noEntriesTextId);
    question.dataSource = source;
    expect(addButton.ariaDescribedBy, "#2: loading, no placeholder").toBeUndefined();
    source.settleAll();
    await flush();
    expect(addButton.ariaDescribedBy, "#3").toBe(question.noEntriesTextId);
  });
  test("matrix: no 'No rows' placeholder while the first page loads, and no empty root", async () => {
    const source = deferred([]);
    const question = createMatrixWith(source, { hideColumnsIfEmpty: true });
    expect(question.renderedTable.showTable, "#1").toBe(false);
    expect(question.showNoRowsPlaceholder, "#2: loading").toBe(false);
    expect(question.getRootCss().indexOf("sd-question--empty"), "#3").toBe(-1);
    source.settleAll();
    await flush();
    expect(question.showNoRowsPlaceholder, "#4: nothing came").toBe(true);
    expect(question.getRootCss().indexOf("sd-question--empty") > -1, "#5").toBe(true);
  });
  test("panel: a reload of an empty page keeps the 'No entries' placeholder: nothing flickers", async () => {
    const source = deferred([]);
    const question = createPanelWith(source);
    source.settleAll();
    await flush();
    expect(question.getShowNoEntriesPlaceholder(), "#1").toBe(true);
    question.refreshDataSource();
    expect(question.isDataLoading, "#2").toBe(true);
    expect(question.getShowNoEntriesPlaceholder(), "#3: the placeholder stays under the overlay").toBe(true);
  });
  test("matrix: a reload of an empty page keeps the 'No rows' placeholder and the empty root", async () => {
    const source = deferred([]);
    const question = createMatrixWith(source, { hideColumnsIfEmpty: true });
    source.settleAll();
    await flush();
    question.refreshDataSource();
    expect(question.isDataLoading, "#1").toBe(true);
    expect(question.showNoRowsPlaceholder, "#2").toBe(true);
    expect(question.getRootCss().indexOf("sd-question--empty") > -1, "#3").toBe(true);
  });
  /* The read of the question's own records waits for the old source's pending write (remote-source-integration,
     "removing the source while a write is pending"): it is loading, but there is no container and no overlay to
     show it, so the placeholder has to stay. */
  test("matrix: the source removed while a write is pending keeps the 'No rows' placeholder", async () => {
    const source = new FakeServerSource(serverRecords(12));
    const question = createMatrixWith(source, { hideColumnsIfEmpty: true });
    await flush();
    source.auto = false;
    question.visibleRows[0].getQuestionByName("col1").value = "edited";
    question.pageIndex = 1;
    question.dataSource = undefined;
    expect([question.isDataSourceAssigned, question.isDataLoading], "#1").toEqual([false, true]);
    expect(question.showNoRowsPlaceholder, "#2").toBe(true);
    expect(question.getRootCss().indexOf("sd-question--empty") > -1, "#3").toBe(true);
    source.settleAll();
    await flush();
    expect([question.isDataLoading, question.showNoRowsPlaceholder], "#4").toEqual([false, true]);
  });
  test("panel: the source removed while a write is pending keeps the 'No entries' placeholder", async () => {
    const source = new FakeServerSource(serverRecords(12));
    const question = createPanelWith(source);
    await flush();
    source.auto = false;
    question.panels[0].getQuestionByName("col1").value = "edited";
    question.pageIndex = 1;
    question.dataSource = undefined;
    expect([question.isDataSourceAssigned, question.isDataLoading], "#1").toEqual([false, true]);
    expect(question.getShowNoEntriesPlaceholder(), "#2").toBe(true);
    source.settleAll();
    await flush();
    expect([question.isDataLoading, question.getShowNoEntriesPlaceholder()], "#3").toEqual([false, true]);
  });
  test("matrix: no table while the first page loads - no header row over nothing; a reload keeps it", async () => {
    const source = deferred(serverRecords(10));
    const question = createMatrixWith(source);
    expect(question.renderedTable.showTable, "#1: the rendered table would show its header").toBe(true);
    expect([question.showRowsTable, question.showNoRowsPlaceholder], "#2: the first read shows neither").toEqual([false, false]);
    source.settleAll();
    await flush();
    expect(question.showRowsTable, "#3").toBe(true);
    question.refreshDataSource();
    expect(question.isDataLoading, "#4").toBe(true);
    expect(question.showRowsTable, "#5: the rows stay under the overlay").toBe(true);
  });
  test("matrix without a source: showRowsTable is the rendered table's showTable", () => {
    const survey = new SurveyModel({ elements: [
      { type: "matrixdynamic", name: "m1", rowCount: 0, columns: [{ name: "col1" }] },
      { type: "matrixdynamic", name: "m2", rowCount: 0, hideColumnsIfEmpty: true, columns: [{ name: "col1" }] }] });
    const m1 = <QuestionMatrixDynamicModel>survey.getQuestionByName("m1");
    const m2 = <QuestionMatrixDynamicModel>survey.getQuestionByName("m2");
    expect([m1.renderedTable.showTable, m1.showRowsTable], "#1").toEqual([true, true]);
    expect([m2.renderedTable.showTable, m2.showRowsTable], "#2").toEqual([false, false]);
  });
  test("matrix without a source: showNoRowsPlaceholder is the table's absence", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "matrix", rowCount: 0,
      hideColumnsIfEmpty: true, columns: [{ name: "col1" }] }] });
    const question = <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix");
    expect([question.renderedTable.showTable, question.showNoRowsPlaceholder], "#1").toEqual([false, true]);
  });
});

/* While a page is read the records' body is inert and the buttons that move between records are disabled: the
   browser takes the keyboard focus off the element that had it and leaves it on <body>. button.blur() does what
   the browser does; the question gives the focus back once the read is over. */
describe("Records loading: the keyboard focus comes back after the read", () => {
  let wrapper: HTMLElement;
  let button: HTMLButtonElement;
  beforeEach(() => {
    vi.useFakeTimers();
    wrapper = document.createElement("div");
    button = document.createElement("button");
    wrapper.appendChild(button);
    document.body.appendChild(wrapper);
  });
  afterEach(() => {
    vi.useRealTimers();
    wrapper.remove();
  });
  async function startReadFromButton(): Promise<{ question: QuestionMatrixDynamicModel, source: FakeServerSource }> {
    const source = new FakeServerSource(serverRecords(12));
    const question = createMatrixWith(source);
    await flush();
    question.setWrapperElement(wrapper);
    button.focus();
    source.auto = false;
    question.pageIndex = 1;
    expect(question.isDataLoading, "a read is in flight").toBe(true);
    button.blur();
    return { question: question, source: source };
  }
  test("the element focused inside the question is focused again", async () => {
    const { question, source } = await startReadFromButton();
    source.settleAll();
    await flush();
    expect(question.isDataLoading, "#1").toBe(false);
    expect(document.activeElement === button, "#2: not before the records are rendered").toBe(false);
    vi.advanceTimersByTime(10);
    expect(document.activeElement === button, "#3").toBe(true);
  });
  test("the focus the respondent moved elsewhere stays there", async () => {
    const { source } = await startReadFromButton();
    const outside = document.createElement("input");
    document.body.appendChild(outside);
    outside.focus();
    source.settleAll();
    await flush();
    vi.advanceTimersByTime(10);
    expect(document.activeElement === outside, "#1").toBe(true);
    outside.remove();
  });
  test("an element that is gone is not focused", async () => {
    const { source } = await startReadFromButton();
    button.remove();
    source.settleAll();
    await flush();
    vi.advanceTimersByTime(10);
    expect(document.activeElement === document.body, "#1").toBe(true);
  });
  test("a read that starts before the focus comes back keeps it for its own end", async () => {
    const { question, source } = await startReadFromButton();
    source.settleAll();
    await flush();
    question.pageIndex = 2;
    expect(question.isDataLoading, "#1").toBe(true);
    vi.advanceTimersByTime(10);
    expect(document.activeElement === button, "#2: the body is inert again").toBe(false);
    source.settleAll();
    await flush();
    vi.advanceTimersByTime(10);
    expect(document.activeElement === button, "#3").toBe(true);
  });
  // The survey rendered into a shadow root with no settings.environment: document.activeElement is the host.
  test("inside a shadow root the element is found and focused again", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const shadowRoot = host.attachShadow({ mode: "open" });
    shadowRoot.appendChild(wrapper);
    try {
      const { question, source } = await startReadFromButton();
      expect(document.activeElement === document.body, "#1: the focus is gone").toBe(true);
      source.settleAll();
      await flush();
      vi.advanceTimersByTime(10);
      expect(shadowRoot.activeElement === button, "#2").toBe(true);
      expect(question.isDataLoading, "#3").toBe(false);
    } finally {
      host.remove();
    }
  });
  test("nothing is focused after the question is disposed", async () => {
    const { question, source } = await startReadFromButton();
    source.settleAll();
    await flush();
    question.dispose();
    vi.advanceTimersByTime(10);
    expect(document.activeElement === document.body, "#1").toBe(true);
  });
  /* A move from a popup of the records bar: the popup has the focus as the read starts, and gives it back to the
     button that opened it as it hides - a button the read has disabled. The action's element is drawn here as a
     renderer draws it: its renderedId on the root, a button inside. */
  function drawAction(action: Action): HTMLButtonElement {
    const root = document.createElement("div");
    root.id = action.renderedId;
    const actionButton = document.createElement("button");
    root.appendChild(actionButton);
    wrapper.appendChild(root);
    return actionButton;
  }
  /* The popup's list item or dialog, which has the focus: a dropdown's list is rendered inside the question, next
     to its button; a dialog is placed under the survey's root element, outside the question. */
  function focusPopup(container: HTMLElement): HTMLButtonElement {
    const popupItem = document.createElement("button");
    container.appendChild(popupItem);
    popupItem.focus();
    return popupItem;
  }
  // The browser: the popup leaves, and the disabled opener takes no focus until the read ends.
  function hidePopup(popupItem: HTMLElement, opener: HTMLButtonElement): void {
    popupItem.remove();
    opener.disabled = true;
  }
  async function answerRead(source: FakeServerSource, opener: HTMLButtonElement): Promise<void> {
    source.settleAll();
    await flush();
    opener.disabled = false;
    vi.advanceTimersByTime(10);
  }
  test("a page picked from the pager's list: the focus goes back to the page dropdown after the read", async () => {
    const source = new FakeServerSource(serverRecords(12));
    const question = createMatrixWith(source);
    await flush();
    question.setWrapperElement(wrapper);
    const pageAction = question.recordsBar.pagerActions.getActionById("sv-pager-page");
    const pageButton = drawAction(pageAction);
    pageButton.focus();
    pageAction.action();
    expect(pageAction.popupModel.isVisible, "#1").toBe(true);
    const popupItem = focusPopup(wrapper);
    source.auto = false;
    (<ListModel>pageAction.data).onSelectionChanged(<any>{ data: 1 });
    expect(question.isDataLoading, "#2: the picked page is read").toBe(true);
    expect(pageAction.popupModel.isVisible, "#3").toBe(false);
    hidePopup(popupItem, pageButton);
    await answerRead(source, pageButton);
    expect(question.pageIndex, "#4").toBe(1);
    expect(document.activeElement === pageButton, "#5").toBe(true);
  });
  test("a field picked from the sort bar's list: the focus goes back to the field dropdown after the read", async () => {
    const source = new FakeServerSource(serverRecords(12));
    const question = createMatrixWith(source, { allowSort: true, showSortBar: "always", columns: [{ name: "col1" }, { name: "col2" }] });
    await flush();
    question.setWrapperElement(wrapper);
    const fieldAction = (<ActionContainer>question.recordsBar.sortActions.getActionById("sv-sort-level").data).getActionById("sv-sort-field");
    const fieldButton = drawAction(fieldAction);
    fieldButton.focus();
    fieldAction.action();
    const popupItem = focusPopup(wrapper);
    source.auto = false;
    (<ListModel>fieldAction.data).onSelectionChanged(<any>{ data: "col2" });
    expect(question.isDataLoading, "#1: the sorted page is read").toBe(true);
    hidePopup(popupItem, fieldButton);
    await answerRead(source, fieldButton);
    expect(question.sortCriteria.map((item: any): string => item.field), "#2").toEqual(["col2"]);
    expect(document.activeElement === fieldButton, "#3").toBe(true);
  });
  test("Apply in the sort dialog: the focus goes back to the bar after the read", async () => {
    const savedShowDialog = settings.showDialog;
    const manager = new PopupModalManager();
    settings.showDialog = (options: IDialogOptions, rootElement?: HTMLElement): any => manager.addDialog(options, rootElement);
    try {
      const source = new FakeServerSource(serverRecords(12));
      const question = createMatrixWith(source, { allowSort: true, showSortBar: "always", columns: [{ name: "col1" }, { name: "col2" }] });
      question.sort(<any>[{ field: "col1", direction: "asc" }]);
      await flush();
      question.setWrapperElement(wrapper);
      const bar = question.recordsBar.sortActions;
      const more = bar.getActionById("sv-sort-more");
      // No fit runs here: "..." is out of the bar, and the bar focuses the first level's field as the dialog closes.
      expect(more.isVisible, "#1").toBe(false);
      const fieldButton = drawAction((<ActionContainer>bar.getActionById("sv-sort-level").data).getActionById("sv-sort-field"));
      more.action();
      const popup = manager.getModals()[0];
      const popupItem = focusPopup(document.body);
      const levels = <QuestionMatrixDynamicModel>(<SurveyModel>popup.model.contentComponentData.model).getQuestionByName("levels");
      levels.visibleRows[0].getQuestionByName("direction").value = "desc";
      source.auto = false;
      popup.footerToolbar.getActionById("apply").action();
      expect(question.isDataLoading, "#2: the sorted page is read").toBe(true);
      expect(popup.isVisible, "#3").toBe(false);
      hidePopup(popupItem, fieldButton);
      await answerRead(source, fieldButton);
      expect(question.sortCriteria.map((item: any): string => item.direction), "#4").toEqual(["desc"]);
      expect(document.activeElement === fieldButton, "#5").toBe(true);
    } finally {
      manager.clear();
      settings.showDialog = savedShowDialog;
    }
  });
  test("a popup that hands no focus back gets none after the read", async () => {
    const source = new FakeServerSource(serverRecords(12));
    const question = createMatrixWith(source);
    await flush();
    question.setWrapperElement(wrapper);
    const pageAction = question.recordsBar.pagerActions.getActionById("sv-pager-page");
    const pageButton = drawAction(pageAction);
    pageAction.action();
    pageAction.popupModel.isFocusedContent = false;
    const popupItem = focusPopup(wrapper);
    source.auto = false;
    (<ListModel>pageAction.data).onSelectionChanged(<any>{ data: 1 });
    hidePopup(popupItem, pageButton);
    await answerRead(source, pageButton);
    expect(document.activeElement === document.body, "#1").toBe(true);
  });
  test("another element focused inside the question before the focus comes back keeps it", async () => {
    const { source } = await startReadFromButton();
    const other = document.createElement("input");
    wrapper.appendChild(other);
    source.settleAll();
    await flush();
    other.focus();
    vi.advanceTimersByTime(10);
    expect(document.activeElement === other, "#1").toBe(true);
  });
});
