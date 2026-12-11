import type { Base } from "../base";
import type { SurveyError } from "../survey-error";
import type { CreateCustomChoiceItemEvent } from "../survey-events-api";
import type { DataSourceErrorOperation } from "../data-source/data-source-interfaces";
import type { FilterAIRequestEvent } from "./ai-interfaces";
import type {
  IElement,
  IPage,
  IPanel,
  IQuestion,
  ISurveyElement,
  IValueItemCustomPropValues,
} from "../base-interfaces";

// The transport a survey uses to load choices from a web service. It is a property of one model -
// survey.webProvider - and not a global setting, so an application that has to serve those requests
// itself (an offline client, a test run that must not touch the network, a server that proxies them)
// replaces the transport of that model alone and leaves every other survey in the process on the
// real one. Absent by default: nothing changes for a survey that does not carry a provider.
export interface ISurveyWebRequest {
  // The url the survey asks for, after text piping resolved the placeholders in it.
  url: string;
}
export interface ISurveyWebResponse {
  // The HTTP status the survey behaves as if it received. 200 loads the choices; anything else goes
  // down the same path a failing service does.
  status: number;
  statusText?: string;
  // The body. A string is parsed exactly as a real response is - JSON, XML or a plain list of lines -
  // and an object or an array is taken as the already parsed body.
  response?: any;
}
export interface ISurveyWebProvider {
  // Optional. Return false to let the survey send this request through its default XMLHttpRequest or
  // fetch transport. A provider without this callback handles every request for backward compatibility.
  canHandleRequest?: (request: ISurveyWebRequest) => boolean;
  // Called once per request. The survey is waiting from the moment this is entered until onResponse
  // is called, and it is called exactly once.
  sendRequest(request: ISurveyWebRequest, onResponse: (response: ISurveyWebResponse) => void): void;
}

export interface ISurveyElementLifecycle {
  questionCreated(question: IQuestion): any;
  // A question or a panel without a name gets a generated one ("question1", "panel1"). questionAdded and panelAdded
  // call it; a container calls it for a panel before attaching it.
  ensureElementName(element: IElement): void;
  questionAdded(
    question: IQuestion,
    index: number,
    parentPanel: any,
    rootPanel: any
  ): any;
  panelAdded(
    panel: IElement,
    index: number,
    parentPanel: any,
    rootPanel: any
  ): any;
  questionRemoved(question: IQuestion): any;
  panelRemoved(panel: IElement): any;
  questionRenamed(
    question: IQuestion,
    oldName: string,
    oldValueName: string
  ): any;
  // A panel or a page may have a new name (a question reports questionRenamed)
  elementRenamed(element: ISurveyElement): void;
  onDataKeyChangingCallback?: (element: Base, oldKey: string, newKey: string) => void;
  // A trigger property of a question changed, or the question order changed without an add or a remove
  questionTriggersChanged(): void;
  pageVisibilityChanged(page: IPage, newValue: boolean): any;
  panelVisibilityChanged(panel: IPanel, newValue: boolean): any;
  questionVisibilityChanged(question: IQuestion, newValue: boolean, resetIndexes: boolean): any;
  elementContentVisibilityChanged(element: ISurveyElement): void;
  // MERGE(V3): keep `pageShown`; master (V2) names this callback `pagePassed`. Keep V3 on merge.
  pageShown(page: IPage): void;
}
export interface ISurveyFileCallbacks {
  uploadFiles(
    question: IQuestion,
    name: string,
    files: File[],
    uploadingCallback: (data: any | Array<any>, errors?: any | Array<any>) => any,
    sourceType?: string
  ): any;
  downloadFile(
    question: IQuestion,
    name: string,
    content: string,
    callback: (status: string, data: any) => any
  ): any;
  clearFiles(
    question: IQuestion,
    name: string,
    value: any,
    fileName: string,
    clearCallback: (status: string, data: any) => any
  ): any;
  chooseFiles(input: HTMLInputElement, callback: (files: File[]) => void, context?: { element: Base, item?: any, elementType?: string, propertyName?: string }): void;
}
/* The events about a row or a panel get their options from the question (row/panel, the indexes,
   allow, getRecord); the survey sets options.question and fires the event. */
export interface ISurveyMatrixCallbacks {
  matrixRowAdded(question: IQuestion, options: any): any;
  matrixColumnAdded(question: IQuestion, column: any): void;
  matrixBeforeRowAdded(options: {
    question: IQuestion,
    canAddRow: boolean,
  }): any;
  matrixRowRemoved(question: IQuestion, options: any): any;
  matrixRowRemoving(question: IQuestion, options: any): boolean;
  matrixAllowRemoveRow(question: IQuestion, options: any): boolean;
  matrixDetailPanelVisibleChanged(question: IQuestion, options: any): void;
  matrixCellCreating(question: IQuestion, options: any): any;
  matrixCellCreated(question: IQuestion, options: any): any;
  updateMatrixCellCss(question: IQuestion, options: any): void;
  updateMatrixRowCss(question: IQuestion, options: any): void;
  matrixAfterCellRender(options: any): any;
  matrixCellValueChanged(question: IQuestion, options: any): any;
  matrixCellValueChanging(question: IQuestion, options: any): any;
  matrixCellValidate(question: IQuestion, options: any): SurveyError;
  matrixDragHandleArea: string;
}
export interface ISurveyDynamicPanelCallbacks {
  dynamicPanelAdded(question: IQuestion, options: any, updateIndexes: boolean): void;
  dynamicPanelRemoved(question: IQuestion, options: any, updateIndexes: boolean): void;
  dynamicPanelRemoving(question: IQuestion, options: any): boolean;
  dynamicPanelGetTabTitle(question: IQuestion, options: any): any;
  dynamicPanelCurrentIndexChanged(question: IQuestion, options: any): void;
}
// A dynamic question whose records come from a caller-provided data source reports every failure of
// that source here - a page that could not be read, an edit the server rejected. The operation names
// are the source method names, and "count" for the record count (DataSourceErrorOperation).
export interface ISurveyDataSourceCallbacks {
  dataSourceError(question: IQuestion, operation: DataSourceErrorOperation, error: any): void;
}
/* What a records question tells the survey about the writes its data source has not answered, so
   that a completion waits for them. Not part of ISurvey and not exported by the entries: a survey
   that does not implement it is never asked to wait (see getSurveyDataSourceWrites in
   question_records.ts). hasPendingWrites is true when the question's first unanswered write starts,
   and false when its writes have settled, when it is disposed and when it leaves the survey. isFailed:
   the source rejected one of the writes that settled. */
export interface ISurveyDataSourceWrites {
  dataSourceWritesChanged(question: IQuestion, hasPendingWrites: boolean, isFailed?: boolean): void;
}
/* Whether questionValueChanged passes the old value of a question on to a handler, so that the question
   needs a copy of it. Not part of ISurvey and not exported by the entries: SurveyModel keeps it private,
   and a records question asks a survey for it by its member (getOldValueOnSetNewValue) - a custom ISurvey
   without it gets the copy, as released. */
export interface ISurveyOldValueReads {
  isQuestionOldValueRead(question: IQuestion): boolean;
}
/* How many times an element of the survey changed its visibility (SurveyModel.visibilityChangeCount). Not
   part of ISurvey and not exported by the entries: SurveyModel keeps it private, and a records question
   asks a survey for it by its member (getSurveyVisibilityChangeInput) - a custom ISurvey without it gets
   the record fields walk on every pass, as released. */
export interface ISurveyVisibilityChanges {
  getVisibilityChangeCount(): number;
}
// The Filter Control reports every end-user change of its own UI state here, so the survey can raise
// onUIStateChanged with the "filter" reason and a host that persists uiState knows it has to save.
export interface ISurveyFilterCallbacks {
  filterStateChanged(question: IQuestion): void;
  // Whether the application answers AI requests of a Filter Control: onAIFilterRequest has a handler.
  isAIFilterRequestAvailable(): boolean;
  aiFilterRequest(options: FilterAIRequestEvent): void;
}
export interface ISurveyChoiceCallbacks {
  storeOthersAsComment: boolean;
  /**
   * @deprecated Use `clearDisabledChoices` instead.
   */
  clearValueOnDisableItems: boolean;
  clearDisabledChoices: boolean;
  canChangeChoiceItemsVisibility(): boolean;
  getChoiceItemVisibility(question: IQuestion, item: any, val: boolean): boolean;
  loadQuestionChoices(options: { question: IQuestion, filter: string, skip: number, take: number, setItems: (items: Array<any>, totalCount: number) => void }): void;
  getChoiceDisplayValue(options: { question: IQuestion, values: Array<any>, setItems: (displayValues: Array<string>, ...customValues: Array<IValueItemCustomPropValues>) => void }): void;
  updateChoicesFromServer(
    question: IQuestion,
    choices: Array<any>,
    serverResult: any
  ): Array<any>;
  loadedChoicesFromServer(question: IQuestion): void;
  createCustomChoiceItem(options: CreateCustomChoiceItemEvent);
}
export interface ISurveyCssCallbacks {
  updateQuestionCssClasses(question: IQuestion, cssClasses: any): any;
  updatePanelCssClasses(panel: IPanel, cssClasses: any): any;
  updatePageCssClasses(panel: IPanel, cssClasses: any): any;
  updateChoiceItemCss(question: IQuestion, options: any): any;
}
export interface ISurveyAfterRenderCallbacks {
  afterRenderQuestion(question: IQuestion, htmlElement: HTMLElement): any;
  afterRenderQuestionInput(question: IQuestion, htmlElement: HTMLElement): any;
  afterRenderPanel(panel: IElement, htmlElement: HTMLElement): any;
  afterRenderPage(htmlElement: HTMLElement): any;
}
