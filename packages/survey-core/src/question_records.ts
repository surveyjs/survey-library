import type { ChangedKeys } from "./conditions/conditionProcessValue";
import { Base } from "./base";
import { IElement, IPlainDataOptions, IProgressInfo, IQuestion, ISurvey, ISurveyData, ISurveyImpl, ITextProcessor } from "./base-interfaces";
import { property } from "./decorators";
import { toCssClasses } from "./utils/cssClassBuilder";
import { HashTable, Helpers } from "./helpers";
import { INestedElementInfo, IVerifyDataContext, NestedElementVisit, NestedWalkBuild, Question, QuestionItemValueGetterContext, QuestionValueGetterContext, ValidationContext, findInNestedWalk, getNestedElementQuestions } from "./question";
import { ActionContainer } from "./actions/container";
import { settings } from "./settings";
import { findInsideRenderedElement, getFocusOptions, getFocusedElementInside, isFocusIdle, isFocusInsideOrIdle, isInsideRenderedElement } from "./utils/focus-utils";
import { DataSourceRecordList } from "./data-source/data-source-record-list";
import { isDataChangeSilent, isDataValueEqual, isEmptyDataValueRemoved, isKeptEmptyValueRemoved } from "./data/data-compare";
import { isPlainObject } from "./survey-settings";
import { getUnknownDataKeys } from "./data/data-keys";
import { formatDataDisplayValue, getDataQuestionName, setDataQuestion } from "./data/data-questions";
import { normalizeSort } from "./data-source/data-source-view";
import { ArrayDataSource, hasFixedMembership, IArrayDataSourceOptions, isLocalSource, LocalDataSource } from "./data-source/data-sources";
import { IObjectValueContext, IValueGetterContext, IValueGetterContextGetValueParams, IValueGetterInfo, IValueGetterItem, VariableGetterContext, getUnwrappedName } from "./conditions/conditionProcessValue";
import { TextContextProcessor } from "./textPreProcessor";
import { SurveyError } from "./survey-error";
import { KeyDuplicationError } from "./error";
import {
  DataSourceErrorOperation, DataSourceFieldType, DataSourceMethod, IDataSourceField, IDataSourceRecordListChange, IDataSourceRecordListOwner,
  ISortCriterion, IDataSource, SortDirection, IDataSourceFilterTarget
} from "./data-source/data-source-interfaces";
// For its side effect: the "sortcriterion" serializer class, which sortCriteria loads its items with.
import "./records/records-sort-criterion";
import { findDuplicatePages, groupByDuplicateKey } from "./records/records-duplicates";
import { RecordsPageValidation, IRecordsPageValidationOwner, RecordsPageValidationFollower } from "./question_records_page_validation";
import { createIndexes, isRecordEmpty } from "./data-source/data-source-records";
import { RecordsPagingController, IRecordsPageState, IRecordsPagingOwner, pagingStateKeys } from "./records/records-paging";
import { getReplacedRecordsRemap } from "./data-source/data-source-record-remap";
import { IDataSourceFilterField } from "./data-source/data-source-filter-fields";
import {
  IRecordIndexFollower, RecordIndexEvent, RecordRemap, createLazyRemap, getRecordListChangeEvent, isRecordListChange, toKnownRemap
} from "./records/records-index-followers";
import { IDataSourceRecordCondition, IDataSourceRecordScope, createRecordVisibilityPredicate } from "./data-source/data-source-record-visibility";
import { QuestionSingleInputBehavior } from "./question_singleinput_behavior";
import { QuestionSingleInputSummary, QuestionSingleInputSummaryItem } from "./questionSingleInputSummary";
import { Action } from "./actions/action";
import { ILocalizableOwner, LocalizableString } from "./localizablestring";
import { ConsoleWarnings } from "./console-warnings";
import { Scope, ValueScope } from "./utils/scope";
import { RecordsDataWaits } from "./records/records-data-waits";
import { HiddenAnswerTracker, IHiddenAnswerTrackerOwner, isHiddenAnswerContainerVisible } from "./records/records-hidden-answers";
import { IRecordCleanupRunnerOwner, RecordCleanupRunner } from "./records/records-cleanup-runner";
import { IRecordRemoval, IRecordTarget, IRecordTargetResolverOwner, RecordTargetResolver } from "./records/records-target-resolver";
import { IQuestionRecordsBarOwner, IRecordsBarCssClasses, QuestionRecordsBar } from "./question_records_bar";
import { IRecordsSortField } from "./records/records-sort-bar";
import type { PanelModelBase } from "./panel";
import type { SurveyElement } from "./survey-element";
import type { QuestionExpressionModel } from "./question_expression";
import { ExpressionRunner, ExpressionRunnerBase } from "./expressions/expressionRunner";
import { ConditionRunner } from "./conditions/conditionRunner";
import { RecordsWalkInputs, readsRecordPositionVariable, readsRecordsValueByPosition } from "./records/records-walk-inputs";

// Why a rebuild keeps the objects of the records that stay on the page (QuestionRecordsModel.getKeepItemsReason).
export type KeepItemsReason = "visibility" | "assignment";
/* An item of the nested walk of a records question: a matrix row, or a dynamic panel's panel - not its
   QuestionPanelDynamicItem: in design mode the panel shown is the template, which has none. */
export type NestedWalkItem = QuestionRecordItem | PanelModelBase;
// Answers true to stop the walk, as a NestedElementVisit does.
export type NestedWalkItemVisit = (item: NestedWalkItem, position: number, visible: boolean) => boolean | void;
import type { ISurveyVisibilityChanges } from "./interfaces/survey-callbacks";
import { isExpressionReadingElements } from "./functionsfactory";

export interface IDataSourceRecordUniqueness {
  // The record keys whose values have to be unique; empty when none has to be.
  fields: Array<string>;
  // false: strings compare with toLocaleLowerCase.
  caseSensitive: boolean;
  // Owner-hidden records take part too.
  includeHidden: boolean;
  // Records outside the view - the filter excludes them - take part too.
  includeFilteredOut: boolean;
}
// A value the duplicate check compares; item is undefined for a record without an object.
interface IUniquenessEntry {
  item: QuestionRecordItem;
  value: any;
  isEmpty: boolean;
}
/* A value reset back to the authored count. cleared: clearValue(), survey.clear() - the authored records are created and
   stored. absent: no value assigned (undefined, null, survey data without the key) - the question is as created: the
   authored count; records that hold nothing are not stored until it renders or is written. An empty array is a value: it gives no record, or the minimum. */
type RecordsValueReset = "cleared" | "absent";
/* What a value assignment from outside takes before the value is stored and hands back after it (see
   QuestionRecordsModel.beginValueAssignment). created: the created indexes, undefined without a
   view, null when they could not be read - inside a write of the list, whose views are its own until
   it ends. oldRecords: kept by an assignment owed to the end of an open write only (see
   runOwnRecordsChange); the pair hands them over itself. reset: owed only, how the last of them reset the value. */
interface IDataSourceValueAssignment {
  created: Array<number>;
  oldRecords?: any;
  // An owed assignment only: one of the assignments it stands for drops the touched records.
  isTouchedSetDropped?: boolean;
  /* A sibling's write that updated records in place (QuestionRecordsModel.isInPlaceWriteOfSibling): no
     record was inserted, removed or moved. An owed assignment is in place only while every assignment
     it stands for is. */
  isUpdatedInPlace?: boolean;
  reset?: RecordsValueReset;
  // The records of the last of them: the objects built meanwhile may have written past them.
  count?: number;
}
// A write of one record field through an item, as the item prepared it (QuestionRecordItem.prepareRecordWrite).
export interface IRecordItemWrite {
  // The field as it is going to be stored: the write stops when it equals the stored one.
  fieldValue: any;
  // What the owner's updateItemValue receives.
  ownerValue: any;
  isDeleting: boolean;
}
/* One question of the expression-field pass (QuestionRecordsModel.updateRecordsExpressionFields): its
   expression questions, the records it built objects for, and its record scope, created on first use. */
interface IRecordExpressionFields {
  question: QuestionRecordsModel;
  questions: Array<QuestionExpressionModel>;
  built: Set<number>;
  scope?: IDataSourceRecordScope;
}
// One expression of a walk over the stored records, with the question whose keys rule decides its skip.
interface IRecordsWalkRun {
  question: QuestionRecordsModel;
  runner: ExpressionRunnerBase;
}
// The types of the removal flow keep importing these from here.
export type { IRecordTarget, IRecordRemoval } from "./records/records-target-resolver";
/* A field is used for sorting only (the filter is an expression and needs no typing), so a value type
   that does not say how to compare is "any": the local sort then compares the raw values. "string" is
   also what a question that does not know its value type reports (an expression, a select question
   whose choices are not loaded yet), so it is not trusted: the values decide. */
function getFieldType(question: Question): DataSourceFieldType {
  const type = question.getValueType();
  return type === "number" || type === "date" || type === "boolean" ? type : "any";
}
// What the list, the page validation, the paging helper and the records helpers call: one object, see helperOwner.
type RecordsHelperOwner = IDataSourceRecordListOwner & IRecordsPageValidationOwner & IRecordsPagingOwner & IHiddenAnswerTrackerOwner &
  IRecordCleanupRunnerOwner & IRecordTargetResolverOwner;
/* The 0-based number the respondent sees for the record of an object or a record item: its index in
   the whole list - the window offset of a source that pages itself added to the window-local
   getIndex(), which the storage is addressed by. */
function getRecordNumberOf(item: QuestionRecordItem): number {
  return item.getIndex() + (!!item.data ? item.data.getRecordNumberOffset() : 0);
}
// The handlers an object's first render runs that may assign the question (runFirstRenderInOneWrite).
const firstRenderEvents = ["onQuestionCreated", "onDynamicPanelAdded", "onDynamicPanelValueChanged", "onMatrixRowAdded",
  "onMatrixDetailPanelVisibleChanged", "onMatrixCellCreated", "onMatrixCellValueChanging", "onMatrixCellValueChanged"];
// The question types an object rebinds with (canRebindTemplateQuestion): the ones the conformance tests pass.
const rebindableQuestionTypes = ["text", "comment", "dropdown", "checkbox", "radiogroup", "boolean", "expression", "rating", "tagbox"];

/**
 * A base class for questions whose answers contain collections of records. Manages shared data, paging, and validation behavior.
 * @since 3.2.2
 */
export abstract class QuestionRecordsModel extends Question implements IDataSourceFilterTarget {
  private _dataList: DataSourceRecordList;
  private _paging: RecordsPagingController;
  private _pageValidation: RecordsPageValidation;
  private helperOwnerValue: RecordsHelperOwner;
  private builtRecordIndexes: WeakMap<QuestionRecordItem, number>;
  /* The owner the list (IDataSourceRecordListOwner), the page validation (IRecordsPageValidationOwner) and
     the paging helper (IRecordsPagingOwner) talk to. It is built with the first helper, and its
     functions call the question's members when they are called, so an override or a spy on the
     question is honoured. */
  private get helperOwner(): RecordsHelperOwner {
    if (!this.helperOwnerValue) {
      this.helperOwnerValue = this.createHelperOwner();
    }
    return this.helperOwnerValue;
  }
  private createHelperOwner(): RecordsHelperOwner {
    const question = this;
    return {
      // IDataSourceRecordListOwner: the question chooses the questions its records are made of (getFieldsOfQuestions).
      getFields: (): Array<IDataSourceField> => question.getFields(),
      onDataListChanged: (change: IDataSourceRecordListChange): void => { question.onDataListChanged(change); },
      onWriteEnded: (): void => { question.onListWriteEnded(); },
      onDataSettled: (): void => { question.onDataSettled(); },
      onWritesStarted: (): void => { question.dataWaits.onWritesStarted(); },
      onSourceWriterChanged: (): void => { question.onSourceCapabilitiesChanged(); },
      onPendingReadChanged: (): void => { question.updateIsDataLoading(); },
      onDataError: (error: any, operation: DataSourceErrorOperation): void => { question.onSourceError(error, operation); },
      getSurvey: (): ISurvey => question.survey,
      // IRecordsPageValidationOwner: the rules every records question shares; the rest is the question's.
      getDataList: (): DataSourceRecordList => question.dataList,
      isPageLeaveValidated: (): boolean => question.isPageLeaveValidated(),
      canTrackEditedRecords: (): boolean => question.isPagedByList,
      goToPageFromCode: (pageIndex: number): void => { question.paging.pageIndex = pageIndex; },
      isRecordValidQuietly: (recordIndex: number): boolean => question.isRecordValidQuietly(recordIndex),
      validatePageObjects: (context: ValidationContext): boolean => question.validatePageObjects(context),
      setPropertyValue: (name: string, val: any): void => { question.setPropertyValue(name, val); },
      get isDisposed(): boolean { return question.isDisposed; },
      /* IRecordsPagingOwner: the question's paging state never has to be public for the paging
         helper. The state itself stays in the question's property hash (setPropertyValue above serves
         both helpers), which is what the renderers observe. The page moves are leavePage and
         cancelPendingPageMove. */
      getPropertyValue: (name: string): any => question.getPropertyValue(name),
      getArrayPropertyValue: (name: string, onPush: (item: any) => void): Array<any> => question.getArrayPropertyValue(name, onPush),
      setArrayPropertyValue: (name: string, val: Array<any>): void => { question.setArrayPropertyValue(name, val); },
      getLocalizationFormatString: (strName: string, ...args: any[]): string => question.getLocalizationFormatString(strName, ...args),
      get pageSize(): number { return question.pageSize; },
      get listPageSize(): number { return question.listPageSize; },
      get maxSortLevel(): number { return question.maxSortLevel; },
      getFieldDataType: (field: string): DataSourceFieldType => question.getSortFieldDataType(field),
      getDesignSortFields: (): Array<IRecordsSortField> => question.getDesignSortFields(),
      get pageIndex(): number { return question.reportedPageIndex; },
      get pageCount(): number { return question.reportedPageCount; },
      get isDesignMode(): boolean { return question.isDesignMode; },
      get isLoadingFromJson(): boolean { return question.isLoadingFromJson; },
      leavePage: (isForward: boolean, move: () => void): boolean => question.leavePage(isForward, move),
      cancelPendingPageMove: (): void => { question.cancelPendingPageMove(); },
      // The records helpers: the hidden-answer tracker, the clean-up runner and the target resolver.
      get areInvisibleElementsShowing(): boolean { return question.areInvisibleElementsShowing; },
      get isRemoteData(): boolean { return question.isRemoteData; },
      get isPagedByList(): boolean { return question.isPagedByList; },
      get isPagingActive(): boolean { return question.isPagingActive; },
      get hasDataListView(): boolean { return question.hasDataListView; },
      get recordsSource(): LocalDataSource { return question.recordsSource; },
      getStoredRecords: (): any => question.getStoredRecords(),
      asRecords: (value: any): Array<any> => asRecords(value),
      isEmpty: (): boolean => question.isEmpty(),
      getRecordTemplateQuestion: (key: string): Question => question.getRecordTemplateQuestion(key),
      getRecordConditionalInputs: (): Array<Question> => question.getRecordConditionalInputs(),
      canRecordQuestionBeCleared: (q: Question, reason: string): boolean => question.canRecordQuestionBeCleared(q, reason),
      canCleanRecordsWithoutObjects: (): boolean => question.canCleanRecordsWithoutObjects(),
      createRecordVisibilityScope: (properties: HashTable<any>): IDataSourceRecordScope => question.createRecordVisibilityScope(properties),
      collectRecordChangesWithoutObjects: (properties: HashTable<any>, clean: (index: number, record: any, visibility: IRecordElementVisibility) => any,
        onItem?: (index: number, record: any, item: QuestionRecordItem) => void): Array<{ index: number, record: any }> =>
        question.collectRecordChangesWithoutObjects(properties, clean, onItem),
      isRecordInputContainerVisible: (visibility: IRecordElementVisibility, q: Question): boolean => question.isRecordInputContainerVisible(visibility, q),
      removeRecordAnswer: (record: any, cleared: any, name: string): any => question.removeRecordAnswer(record, cleared, name),
      writeRecordChanges: (changes: Array<{ index: number, record: any }>): void => { question.writeRecordChanges(changes); },
      forEachBuiltRecordItem: (func: (key: any, item: QuestionRecordItem) => void): void => { question.forEachBuiltRecordItem(func); },
      forEachRecordItem: (indexes: Array<number>, func: (index: number, item: QuestionRecordItem, position: number) => void): void => {
        question.forEachRecordItem(indexes, func);
      },
      getListRecordAt: (index: number): any => question.getListRecordAt(index),
      getRecordUnknownKeys: (recordIndex: number, record: any): Array<string> => question.getRecordUnknownKeys(recordIndex, record),
      createRecordCleanupObject: (index: number, record: any): IRecordCleanupObject => question.createRecordCleanupObject(index, record),
      getDataFilteredProperties: (): HashTable<any> => question.getDataFilteredProperties(),
      isRecordCleanupSkipped: (q: Question): boolean => question.isRecordCleanupSkipped(q),
      getItem: (position: number): QuestionRecordItem => question.getItem(position),
      getItemPosition: (item: QuestionRecordItem): number => question.getItemPosition(item),
      getItemRecordIndex: (item: ISurveyData): number => question.getItemRecordIndex(item),
      getItemVisibleIndex: (item: ISurveyData): number => question.getItemVisibleIndex(item),
      getItemByRecordIndex: (recordIndex: number): QuestionRecordItem => question.getItemByRecordIndex(recordIndex),
      getRecordViewIndex: (recordIndex: number): number => question.getRecordViewIndex(recordIndex),
      getRecordIndexAtVisibleIndex: (visibleIndex: number): number => question.getRecordIndexAtVisibleIndex(visibleIndex),
      isRecordNotLoaded: (recordIndex: number): boolean => question.isRecordNotLoaded(recordIndex),
      getVisibleNumberEnd: (unpagedCount: number): number => question.getVisibleNumberEnd(unpagedCount),
      refuseOperationOfSource: (operation: DataSourceMethod): boolean => question.refuseOperationOfSource(operation),
      reportRecordNotLoaded: (operation: DataSourceMethod): void => { question.reportRecordNotLoaded(operation); },
      removeResolvedRecord: (removal: IRecordRemoval): void => { question.removeResolvedRecord(removal); },
      keepFocusIndexForRead: (index: number): void => { question.keepFocusIndexForRead(index); },
      getLocale: (): string => question.getLocale(),
      getConfirmDialogCss: (): string => question.cssClasses.confirmDialog
    };
  }
  /* The record an object - a row or a panel - was built for, kept in step with the list's inserts
     and removes. When the page changes the list already names the records of the new page: whether
     the objects are the page is decided by comparing the two, and an object that is about to be
     disposed can no longer be asked for its record through the mapping - a panel's record is where
     the state of the paged questions nested in it is kept. -1: built for no record (a total row, a
     record read as a value, an object whose record is gone). */
  protected getBuiltRecordIndex(item: QuestionRecordItem): number {
    const res = !!this.builtRecordIndexes ? this.builtRecordIndexes.get(item) : undefined;
    return res === undefined ? -1 : res;
  }
  protected setBuiltRecordIndex(item: QuestionRecordItem, recordIndex: number): void {
    if (!this.builtRecordIndexes) {
      this.builtRecordIndexes = new WeakMap<QuestionRecordItem, number>();
    }
    this.builtRecordIndexes.set(item, recordIndex);
    if (this.isPagedBySource) {
      if (!this.builtStateKeys)this.builtStateKeys = new WeakMap<QuestionRecordItem, number | string>();
      this.builtStateKeys.set(item, this.getNestedStateKey(recordIndex));
    }
  }
  /* The name the states of a record's nested paged questions are kept under: the record index, which
     the remaps keep in step. A window of a source that pages itself names another record on every
     page: there it is the record's key, or its index in the whole source - taken when the object is
     built, since the window has changed by the time its states are kept (builtStateKeys). */
  private builtStateKeys: WeakMap<QuestionRecordItem, number | string>;
  private getNestedStateKey(recordIndex: number): number | string {
    if (!this.isPagedBySource || recordIndex < 0) return recordIndex;
    const list = this._dataList;
    const field = list.keyField;
    const key = !!field ? list.getValue(recordIndex, field) : undefined;
    return key !== undefined ? "k" + JSON.stringify(key) : "i" + (list.windowOffset + recordIndex);
  }
  // A peek: it never creates the list.
  protected get dataListValue(): DataSourceRecordList {
    return this._dataList;
  }
  /* Every record-level read and write of the question goes through this list. Its source is the
     question's own (createRecordsSource): it reads the question's storage on demand - never a
     captured array - so that the storage rules of the type are honoured and every write replaces the
     array instead of mutating the one the question currently holds.
     The invariant: the objects - rows, panels - hold the records dataList.getCreatedIndexes() names,
     in that order: the records that pass the list filter, in its sort order, owner-hidden ones
     included. With neither set the created indexes are 0 ... count-1 and the objects, the records and
     question.value are parallel again, which is the state of every question until a filter or a sort
     is assigned. question.value always holds every record in record order: a filter never removes
     from it and a sort never reorders it. The record count (rowCount, panelCount) stops being the
     object count while a filter is active. */
  protected get dataList(): DataSourceRecordList {
    if (!this._dataList) {
      // createReadThrough loads the list, which raises a reset before _dataList is assigned:
      // onDataListChanged drops it.
      this._dataList = DataSourceRecordList.createReadThrough(this.helperOwner,
        (): LocalDataSource => this.recordsSourceValue = !this._dataList && this.recordsSourceValue || this.createRecordsSource());
      // The list is created on demand, so a page size that came from JSON has to be pushed here and
      // not only from its setter.
      this.paging.updatePageSize();
      this.seedItemRecordsVisibility();
    }
    return this._dataList;
  }
  /* A list created after the objects were built starts with their visibility: a hidden object's record
     takes no place in the visible count. Without paging and without a view (a new list has none) the
     objects are in record order. */
  private seedItemRecordsVisibility(): void {
    if (this.isPagingActive) return;
    this._dataList.setRecordsVisible((index: number): boolean => {
      const item = this.getItem(index);
      return !item || this.isItemVisible(item);
    });
  }
  /* The paging helper gets an accessor and not the list: the list is created on demand, and the
     helper is first used while the list is being created. */
  protected get paging(): RecordsPagingController {
    if (!this._paging) {
      this._paging = new RecordsPagingController(this.helperOwner, (): DataSourceRecordList => this.dataList);
    }
    return this._paging;
  }
  // The questions ask for what they need done (leavePage, validateOffPage, ...); _pageValidation is
  // the peek.
  private get pageValidation(): RecordsPageValidation {
    if (!this._pageValidation) {
      this._pageValidation = new RecordsPageValidation(this.helperOwner);
    }
    return this._pageValidation;
  }
  /* The helpers of the records without an object and of the removal flow, created on first use: the
     clearIfInvisible tracking (HiddenAnswerTracker), the clean-up by temporary objects
     (RecordCleanupRunner) and the targets of a removal, a move and an insert (RecordTargetResolver).
     The tracker and the resolver follow the record indexes too (createRecordIndexFollowers). */
  private _hiddenAnswers: HiddenAnswerTracker;
  private get hiddenAnswers(): HiddenAnswerTracker {
    if (!this._hiddenAnswers) {
      this._hiddenAnswers = new HiddenAnswerTracker(this.helperOwner);
    }
    return this._hiddenAnswers;
  }
  private _recordCleanup: RecordCleanupRunner;
  private get recordCleanup(): RecordCleanupRunner {
    if (!this._recordCleanup) {
      this._recordCleanup = new RecordCleanupRunner(this.helperOwner);
    }
    return this._recordCleanup;
  }
  private _recordTargets: RecordTargetResolver;
  private get recordTargets(): RecordTargetResolver {
    if (!this._recordTargets) {
      this._recordTargets = new RecordTargetResolver(this.helperOwner);
    }
    return this._recordTargets;
  }
  public get isContainer(): boolean { return true; }
  public get isAllowTitleLeft(): boolean {
    return false;
  }
  // recordIndex, not an object position: the other question may hold its objects (rows, panels) for
  // another set of records or in another order.
  public getSharedQuestionFromArray(name: string, recordIndex: number): Question {
    return !!this.survey && !!this.valueName ? <Question>(this.survey.getQuestionByValueNameFromRecord(this.valueName, name, recordIndex)) : null;
  }
  /* A key another records question on the same value name can store is known, whether or not that
     question built its rows or panels: its columns, its template or its detail panel decide
     (getRecordTemplateQuestion), so nothing is built for the check. */
  protected isRecordKeyStoredByAnotherQuestion(key: string): boolean {
    if (!this.survey || !this.valueName) return false;
    return this.getQuestionsSharingValue(this.valueName).some((question: IQuestion): boolean =>
      question !== this && question instanceof QuestionRecordsModel && !!question.getRecordTemplateQuestion(key));
  }
  public getBindedQuestions(): Array<IQuestion> {
    if (!this.survey || !this.valueName) return [];
    return this.getQuestionsSharingValue(this.valueName);
  }
  // The survey hashes no question inside a dynamic panel or a matrix detail panel and answers null for it.
  private getQuestionsSharingValue(name: string): Array<IQuestion> {
    return this.survey.getQuestionsByValueName(name) || [];
  }
  /* The record fields the template questions of a dynamic panel, or the column and detail panel questions
     of a matrix, contribute to the list: one per question, under its value name, and one more for a comment,
     which is stored under an ordinary key of the same record. A question with an "other" item and no
     comment stores the other text under the same comment key (storeOthersAsComment): a string field,
     declared after the others. */
  protected getFieldsOfQuestions(questions: Array<Question>): Array<IDataSourceField> {
    const res = new Array<IDataSourceField>();
    (questions || []).forEach((question: Question): void => {
      res.push({ name: question.getValueName(), dataType: getFieldType(question) });
      if (question.hasComment) {
        res.push({ name: Helpers.getCommentKey(question.getValueName()), dataType: "string" });
      }
    });
    (questions || []).forEach((question: Question): void => {
      if (question.hasComment || (<any>question).hasOther !== true) return;
      const name = Helpers.getCommentKey(question.getValueName());
      if (!res.some(f => f.name === name)) {
        res.push({ name: name, dataType: "string" });
      }
    });
    return res;
  }
  /* A reset means the view was re-decided: a filter or a sort was assigned, or refreshView() was
     called. Which records have an object changes with it, so the objects are rebuilt.
     hasMaterializedView remembers that the objects were last built for a view: clearing the filter
     leaves hasView false and still has to rebuild. */
  private hasMaterializedView: boolean = false;
  // Every change the list raises; a walk over the stored records that kept another count runs (RecordsWalkInputs).
  private dataListChangeCount: number = 0;
  /* The changes other than a record write. A write replaces the record (RecordsWalkInputs), so the
     expression-field walk, which compares the records by identity, counts these only. */
  private dataListStructureChangeCount: number = 0;
  /* The assignments of the value from outside (setQuestionValueCore). One made inside the expression-field
     walk's own write - a handler of survey.onValueChanging that changed the records the walk wrote - stores
     records the walk did not compute. */
  protected outsideValueAssignmentCount: number = 0;
  private onDataListChanged(change: IDataSourceRecordListChange): void {
    this.dataListChangeCount++;
    if (change.type !== "recordChanged") {
      this.dataListStructureChangeCount++;
    }
    const list = this._dataList;
    // The reset the list raises while it is being created.
    if (!list) return;
    if (change.type === "loading") {
      this.updateIsDataLoading();
      return;
    }
    if (change.type === "recordAdded" || change.type === "recordRemoved" || change.type === "reset") {
      this.resetSurveyProgressTotal();
    }
    if (change.type === "pageChanged") {
      this.followRecordIndexEvent({ kind: "pageChanged" });
      this.syncPagingState();
      /* The objects that exist are the page: a page the list cuts - from question.value
         or from everything a source without paging answered with - is rebuilt at once, through the path a
         remote read takes. A page of a source that pages itself is rebuilt when its read commits. */
      if (this.isPagedByList) {
        this.rebuildFromDataList(true);
      } else {
        this.refreshRenderedPage();
      }
      return;
    }
    // A list that pages in memory creates the edited set on every change it raises here. An edit
    // renumbers nothing: it marks the record edited.
    const validation = this.isPagedByList ? this.pageValidation : this._pageValidation;
    // The fields the expression-field pass computes are not an edit (updateRecordsExpressionFields).
    if (change.type === "recordChanged" && !!validation && !this.expressionFieldsWriteScope.isActive) validation.markEdited(change.index);
    const listChange = getRecordListChangeEvent(change);
    if (!!listChange)this.followRecordIndexEvent(listChange);
    /* A write the list pushed to a data source: with the array source over question.value the push
       IS the value write, a remote source has no such setter, so the question follows the window
       itself. The objects are not rebuilt - the one that was edited, added or removed is handled by
       the path that made the change. */
    if (list.isRemote && change.type !== "reset") {
      this.storeLoadedRecords();
      if (change.type === "recordChanged" && change.isInsertAnswer) {
        this.showInsertAnswer(change.index);
      }
      this.runConditionsAfterRemoteWrite();
      return;
    }
    if (change.type !== "reset") return;
    this.syncPagingState();
    // An edit of a sortCriteria item re-sorts without writing the array: the sort bar follows the reset.
    this.updateRecordsBar();
    const isRemote = list.isRemote;
    const hasView = list.hasView || isRemote || this.isPagingActive;
    if (!hasView && !this.hasMaterializedView) return;
    this.hasMaterializedView = hasView;
    if (isRemote) {
      this.commitLoadedRecords();
    } else {
      this.rebuildFromDataList(false, change.isSort === true);
    }
  }
  /* An insert answer brought the record the source stored: the merged record reaches the object of
     the new record, if it has one, and nothing else is rebuilt. The respondent's fields are the
     client's in the merged record, so a value typed before the answer arrived is kept. The other
     record writes never push the record back into the object being edited (see storeLoadedRecords). */
  private showInsertAnswer(index: number): void {
    const item = this.getItemByRecordIndex(index);
    if (!!item) {
      item.updateFromRecord(this.dataList.getRecord(index));
    }
  }
  /* A read committed: the loaded window becomes the question value. It is the inbound path - the
     value is stored, the survey hash is not written and no trigger, condition or navigation runs -
     and then the objects are rebuilt for the records the window holds. Nothing else may assign the
     value on a load. The position a refill kept is focused last: the objects it names exist now. */
  private commitLoadedRecords(): void {
    const oldRecords = copyRecords(this.getStoredRecords());
    this.storeLoadedRecords();
    this.followReloadedRecords(oldRecords);
    this.rebuildFromDataList(false);
    const index = this.takeFocusIndexAfterRead();
    if (index > -1) {
      this.focusItemAfterRead(index);
    }
  }
  /* A read that commits again (refresh(), a filter the source answers again) may bring the records
     back at other indexes: another writer moved, added or removed records. What the question keeps by
     record index follows them into the new window - by key when the source names its records, by
     content otherwise (getReplacedRecordsRemap) - as each follower decides. The remap is built once
     per commit, and only when a follower asks for it. Replacing the source starts over (see
     setDataSource). */
  private followReloadedRecords(oldRecords: any): void {
    const list = this._dataList;
    const oldArray = asRecords(oldRecords);
    const newArray = asRecords(this.getStoredRecords());
    this.followRecordIndexEvent({ kind: "reload", oldRecords: oldArray, newRecords: newArray,
      getRemap: createLazyRemap(() => getReplacedRecordsRemap(oldArray, newArray, list.keyField)) });
  }
  /* The followers of the record indexes the question keeps, in the order they follow an event: the
     records its objects were built for, the current record of a type that shows one
     (createCurrentRecordFollower), the hidden-answer states, the held remove targets, the focus kept
     for a read, and the page validation last. Created on the first event. */
  private recordIndexFollowers: Array<IRecordIndexFollower>;
  private followRecordIndexEvent(event: RecordIndexEvent): void {
    if (!this.recordIndexFollowers) {
      this.recordIndexFollowers = this.createRecordIndexFollowers();
    }
    this.recordIndexFollowers.forEach((follower: IRecordIndexFollower): void => { follower.follow(event); });
  }
  private createRecordIndexFollowers(): Array<IRecordIndexFollower> {
    const res: Array<IRecordIndexFollower> = [{ follow: (event: RecordIndexEvent): void => { this.followBuiltItems(event); } }];
    const current = this.createCurrentRecordFollower();
    if (!!current) res.push(current);
    res.push(this.hiddenAnswers, this.recordTargets,
      { follow: (event: RecordIndexEvent): void => { this.followFocusIndex(event); } },
      new RecordsPageValidationFollower((create: boolean): RecordsPageValidation => create ? this.pageValidation : this._pageValidation,
        (): boolean => this.isPagedByList, (): boolean => this.isPagedBySource));
    return res;
  }
  // The record a type that shows one record at a time keeps shown (the dynamic panel's current panel).
  protected createCurrentRecordFollower(): IRecordIndexFollower {
    return undefined;
  }
  /* With the array source over question.value a record write reaches the survey, and the survey then
     re-runs the conditions of every question - which is what recalculates an expression, a {row.x} or
     {panel.x} reference and the totals. A remote write never reaches the survey (canSetValueToSurvey),
     so the question runs its own. Re-entrancy is guarded and not forbidden for a reason: an
     expression writes its result back as a record field, and the nested run would only recompute what
     the outer one has just settled. */
  private remoteWriteConditionsScope: Scope = new Scope();
  private runConditionsAfterRemoteWrite(): void {
    if (this.remoteWriteConditionsScope.isActive || !this.data) return;
    this.remoteWriteConditionsScope.run((): void => this.runRemoteWriteConditions());
  }
  /* "the records are owned by a data source": the survey hash, the write routing, the capabilities
     and the record count (recordCount) ask it. It is deliberately not "the list pages itself": a
     source that returns everything in one read is still a source, and its records are still not the
     question's to grow or truncate - but the list pages them exactly as it pages question.value. Who
     pages is isPagedByList.
     It also decides who owns the records. While it is set, the survey's clean-ups return before any
     record or value work: clearValueIfInvisible (complete, a container hide, the question's own hide),
     clearValueOnHidding, the hidden-record pass under onHidden (clearInvisibleRecords)
     and clearIncorrectValues. Record validation validates without clearing (validateRecordObjects),
     and an assignment of the value from outside is not made (setNewValue, clearValue). The reactions
     inside one record - a question hidden by an edit of its own record under onHidden, the
     choice-driven clean-ups of a select question in a record (choicesVisibleIf, choicesFromQuestion,
     a choicesByUrl answer) - are not survey-level: they follow a change of that record's data or
     choices and write that record only, so they keep writing. */
  protected get isRemoteData(): boolean {
    return !!this.dataListValue && this.dataListValue.isRemote;
  }
  public clearValueIfInvisible(reason: string = "onHidden"): void {
    if (this.isRemoteData) return;
    this.clearObjectsIfInvisible(reason === "onHidden" ? "onHiddenContainer" : reason);
    super.clearValueIfInvisible(reason);
  }
  protected clearValueOnHidding(isClearOnHidden: boolean): void {
    if (!isClearOnHidden && !this.isRemoteData && this.survey?.getQuestionClearIfInvisible("onHidden") !== "none") {
      this.clearObjectsIfInvisible("onHiddenContainer");
    }
    super.clearValueOnHidding(isClearOnHidden);
  }
  // The records' questions, by their own clearIfInvisible; in a hidden record only those hidden on their own (the record is clearInvisibleRecords').
  private clearObjectsIfInvisible(reason: string): void {
    if (this.isEmpty()) return;
    const build: NestedWalkBuild = reason === "onHiddenContainer" ? "none" : "rows";
    this.writeRecordsOnce(build, (): void => this.clearObjectsIfInvisibleCore(reason, build));
  }
  private clearObjectsIfInvisibleCore(reason: string, build: NestedWalkBuild): void {
    this.forEachNestedElement((info: INestedElementInfo): void => {
      if (info.role === "total") return;
      getNestedElementQuestions(info).forEach((q: Question): void => { if (info.visible || !q.visible) q.clearValueIfInvisible(reason); });
    }, { build: build, visibleOnly: false });
    this.clearValueInRecordsWithoutObject(reason);
    // The survey passes "none" at completion when its own setting is "none": a question's clearIfInvisible still decides.
    if (reason === "onComplete" || reason === "none") {
      this.recordCleanup.cleanRecordsWithoutObjectsAtComplete(this.getRecordTemplateQuestions(), (cleanupObject: IRecordCleanupObject): void =>
        cleanupObject.item.questions.forEach((q: Question): void => q.clearValueIfInvisible(reason)));
    }
  }
  protected clearValueIfInvisibleCore(reason: string): void {
    super.clearValueIfInvisibleCore(reason);
    this.clearInvisibleRecords();
  }
  // A record its owner hides goes, as a hidden panel is cleared; a value another question shares stays.
  private clearInvisibleRecords(): void {
    if (this.isRemoteData || this.areInvisibleElementsShowing || this.isEmpty()) return;
    this.decideRecordsVisibility();
    const list = this.dataListValue;
    const isPagedHidden = this.isPagedByList && list.getVisibleIndexes().length !== list.getCreatedIndexes().length;
    if (!isPagedHidden && !this.someItem((item: QuestionRecordItem): boolean => !this.isItemVisible(item))) return;
    if ((this.survey?.questionsByValueName(this.getValueName()) || []).length < 2) {
      this.value = this.getValueWithoutHiddenRecords();
    }
  }
  // A visible record as stored; one without an object is kept unless paging in memory hides it.
  private getValueWithoutHiddenRecords(): any {
    const indexes = this.hasDataListView ? this.getLoadedRecordIndexes() : undefined;
    return this.collectRecordValues((func: (index: number, item: QuestionRecordItem) => void): void => !!indexes ? this.forEachRecordItem(indexes, func) :
      this.forEachItem((item: QuestionRecordItem): void => func(this.getBuiltRecordIndex(item), item)),
    (index: number, item: QuestionRecordItem, add: (value: any) => void): void => {
      if (!!item ? this.isItemVisible(item) : this.isRecordKeptWithoutObject(index)) add(this.getListRecordAt(index));
    });
  }
  protected isRecordKeptWithoutObject(index: number): boolean {
    return !this.isPagedByList || this.dataList.isRecordVisible(index);
  }
  // After a condition run of the objects: under onHidden the records it hid go; the answers it hid in the records without an object.
  protected clearHiddenAfterItemsRun(isRecordVisibilityChanged: boolean, properties: HashTable<any>): void {
    if (isRecordVisibilityChanged && this.isClearValueOnHidden)this.clearInvisibleRecords();
    this.hiddenAnswers.clearHiddenAnswersWithoutObjects(properties);
  }
  /* The survey's clean-up of incorrect answers: nothing for a source-owned question; the answer as a
     whole, then the objects (clearIncorrectValuesInObjects), then the records without one
     (RecordCleanupRunner.clearIncorrectValuesWithoutObjects). */
  public clearIncorrectValues(): void {
    if (this.isRemoteData) return;
    super.clearIncorrectValues();
  }
  protected clearIncorrectOwnValue(): void {
    this.clearIncorrectValueInData();
  }
  // Record-aware: an object judges the record it holds, and a record without one is judged by a temporary object.
  protected clearIncorrectNestedValues(): void {
    this.writeRecordsOnce("rows", (): void => { this.clearIncorrectValuesInObjects(); this.recordCleanup.clearIncorrectValuesWithoutObjects(); });
  }
  /* A clean-up of many records stores the question's value once: one batch of the list, or of the records source while there is no list.
     The objects it reads (build) are built before the batch: a build stores what they compute past the batch, which a padded read
     (minRowCount) does not see, and the commit would write over it. */
  private writeRecordsOnce(build: NestedWalkBuild, run: () => void): void {
    this.forEachNestedWalkItem(build, (): boolean => false);
    const list = this.dataListValue;
    let error: any;
    // A throw stores the writes made before it, as one write each did, and is rethrown after the batch.
    const guarded = (): void => { try { run(); } catch(e) { error = e; } };
    this.writeRecords((): void => !!list ? list.batch(guarded) : this.recordsSource.batch(guarded));
    if (error !== undefined) throw error;
  }
  protected abstract clearIncorrectValuesInObjects(): void;
  // A built record's unknown keys go in one write, after its questions have cleared their own answers.
  protected clearRecordUnknownKeys(index: number, item: QuestionRecordItem): void {
    const keys = index < 0 ? [] : this.getRecordUnknownKeys(index, this.getListRecordAt(index), item);
    if (keys.length > 0)this.writeRecordAt(index, (record: any): void => { keys.forEach((key: string): void => { delete record[key]; }); });
  }
  // keepEmptyValues: the records are added and removed, never cleared by the respondent. An empty
  // list (the last row or panel removed, the records cleaned) removes the key, as without the setting;
  // records that hold only kept empty values ({ r1: { t: "" } }) are no empty list.
  protected canKeepEmptyValue(val?: any): boolean {
    return !!val && (Array.isArray(val) ? val : Object.keys(val)).length > 0;
  }
  public clearValue(keepComment?: boolean, fromUI?: boolean): void {
    if (this.isRemoteData) {
      this.warnOutsideAssignment();
      return;
    }
    this.clearingValueScope.run((): void => super.clearValue(keepComment, fromUI));
  }
  // The records the respondent touched go with the value (isTouchedSetDropped); a matrix pads a cleared value to minRowCount.
  protected clearingValueScope: Scope = new Scope();
  // clearValue() restores the authored count with its records; survey.data = null is an absent value, survey.clear() stores the records after (updateValueOnSurveyClear).
  private getValueReset(newValue: any): RecordsValueReset {
    if (this.clearingValueScope.isActive && !this.isUpdatingValueFromSurvey) return "cleared";
    return !this.isAssigningOwnValue && (newValue === undefined || newValue === null) ? "absent" : undefined;
  }
  public updateValueOnSurveyClear(): void {
    super.updateValueOnSurveyClear();
    // Inside an own write the clear is owed (oweOutsideAssignment): its follow-up restores the count.
    if (!!this.owedAssignment) {
      this.owedAssignment.reset = "cleared";
    } else if (this.isDefaultValueEmpty() && !this.isDesignMode && !this.isRemoteData && !!this.getRecordCountNames()) {
      // The cleared data left the authored records unstored (survey.data = null): the clear creates and stores them.
      this.clearingValueScope.run((): void => this.setQuestionValue(undefined));
    }
  }
  /* An assignment of the value of a source-backed question is made only by the question itself,
     through setOwnRecordsValue. Any other - value =, a default, setValueExpression, a setvalue or
     copyvalue trigger, user code that runs inside one of the question's own writes - returns here,
     before anything is stored: no event fires, a parent's included.
     The mark is one-shot and taken at entry, so an assignment made later inside the same write is an
     outside one.
     The same mark tells the store whose assignment it is (isAssigningOwnValue): an invocation makes
     its own kind the one in force for its whole extent and restores the outer one when it exits,
     however it exits. An assignment nested in it - a handler of survey.onValueChanging, which runs
     before the store - has its own kind while it runs and never changes the outer one's. */
  private isOwnValueAssignment: boolean = false;
  private ownAssignmentKindScope: ValueScope<boolean> = new ValueScope<boolean>(false);
  protected get isAssigningOwnValue(): boolean {
    return this.ownAssignmentKindScope.value;
  }
  protected setNewValue(newValue: any): void {
    const isOwn = this.isOwnValueAssignment;
    this.isOwnValueAssignment = false;
    if (!isOwn && this.isRemoteData) {
      this.warnOutsideAssignment();
      return;
    }
    this.ownAssignmentKindScope.run(isOwn, (): void => { super.setNewValue(newValue); });
  }
  protected setOwnRecordsValue(newValue: any): void {
    this.isOwnValueAssignment = true;
    try {
      this.setNewValue(newValue);
    } finally {
      this.isOwnValueAssignment = false;
    }
  }
  /* An own write that only updates records in place - the values new objects computed into the records
     they were built for: as many records as are stored, none inserted, removed or moved. The records it
     replaces (before) and the ones it stores (after) are held for the extent of that one write. A
     sibling that receives the write through the survey reads them (isInPlaceWriteOfSibling) and keeps
     its objects. */
  private inPlaceWriteScope = new ValueScope<{ before: Array<any>, after: Array<any> }>();
  private get inPlaceWrite(): { before: Array<any>, after: Array<any> } {
    return this.inPlaceWriteScope.value;
  }
  protected setOwnRecordsValueInPlace(newValue: any): void {
    const stored = this.getStoredRecords();
    if (!Array.isArray(newValue) || !Array.isArray(stored) || newValue.length !== stored.length) {
      this.setOwnRecordsValue(newValue);
      return;
    }
    // A copy: the stored array is updated in place when the value is stored (Base.setArrayPropertyDirectly).
    this.inPlaceWriteScope.run({ before: copyRecords(stored), after: newValue }, (): void => this.setOwnRecordsValue(newValue));
  }
  /* The assignment the question receives is a sibling's in-place write: a question bound to the same
     value is making one, the received value equals the records it stores, and the records the question
     held equal the ones it replaces. The survey stores a copy, so the records are compared by content,
     not by identity. An assignment made while the sibling writes - a survey.onValueChanging handler
     that calls survey.setValue, any user code before the store - has other content and stays one from
     outside, and so does the sibling's write that follows it: the question's records are the handler's
     then, not the ones the sibling replaces. One with equal content on both sides is taken as in place,
     which is right for it too. Cost: two comparisons of the records, only while a sibling makes an
     in-place write. */
  private isInPlaceWriteOfSibling(newValue: any, oldRecords: any): boolean {
    if (!Array.isArray(newValue) || !Array.isArray(oldRecords) || newValue.length !== oldRecords.length || !this.survey) return false;
    return this.getQuestionsSharingValue(this.getValueName()).some((question: IQuestion): boolean => {
      if (question === this || !(question instanceof QuestionRecordsModel)) return false;
      const write = question.inPlaceWrite;
      return !!write && write.after.length === newValue.length &&
        isDataValueEqual(newValue, write.after) && isDataValueEqual(oldRecords, write.before);
    });
  }
  // Once per question until its source changes.
  private warnedSource: IDataSource;
  private warnOutsideAssignment(): void {
    const source = this.getDataSource();
    if (this.warnedSource === source) return;
    this.warnedSource = source;
    ConsoleWarnings.warn("The value of the question \"" + this.name + "\" was not changed: a data source owns its records. Change them through the data source or the question's rows and panels.");
  }
  // The question's records are validated, but a source-backed question's are not cleared.
  protected validateRecordObjects<T>(context: ValidationContext, func: () => T): T {
    return this.isRemoteData ? context.runWithoutClearingIncorrectValues(func) : func();
  }
  /* Whether the question pages is decided by three facts, each in one place:
     - pageSize: the authored page size, 0 for none;
     - listPageSize: the size the list is to page by - 0 in single-input mode, which is its own
       paging, for every question of the survey and not only the current one, except in the preview;
       capped by maxRecordsPerPage;
     - list.pageSize: the size the list pages by now; the paging helper sets it from listPageSize at
       every sync, 0 in design mode;
     and by two facts of the list: isRemoteData (a source is assigned) and isPagedBySource (the source
     hands over one window per page). The others are derived from them:
     - isPagingActive: the list pages;
     - isPagedByList: it pages, and not by the source;
     - hasDataListView: the objects are built for the records the list holds - a filter or a sort, a
       source, paging, or objects last built for a view;
     - isRecordCountLimitedByPageMax: the page maximum limits the record count - design mode, or
       listPageSize 0.
                                     pageSize listPageSize PagingActive PagedByList DataListView RemoteData PagedBySource
       no paging                        0         0            no           no          no          no          no
       paging over question.value       >0        >0           yes          yes         yes         no          no
       a source that pages itself       >0        >0           yes          no          yes         yes         yes
       a source the list pages          >0        >0           yes          yes         yes         yes         no
       design mode                      >0        >0           no           no          no          no          no
       single-input mode                >0        0            no           no          no          no          no
       single-input mode, preview       >0        >0           yes          yes         yes         no          no
       a filter or a sort, no paging    0         0            no           no          yes         no          no
     getMaxRecordCount lifts the page maximum whenever pageSize is set, and getRecordCountLimit only
     while the question pages: in design and single-input mode with a pageSize, maxRowCount /
     maxPanelCount report the stored maximum while the count is checked against the page maximum. */
  /* Paging is on: the objects are built for the page, and an incremental update of the rendered
     table would work in page-local terms. Off in design mode and without a list. */
  protected get isPagingActive(): boolean {
    return !this.isDesignMode && !!this._dataList && this._dataList.pageSize > 0;
  }
  // The source hands over one window per page; a peek: nothing is created for it.
  private get isPagedBySource(): boolean {
    return !!this._dataList && this._dataList.isPagedBySource;
  }
  /* The list cuts the page: over question.value, or over the whole storage a source without paging
     answered with - or a paging source, read whole while the list has a filter or a sort it cannot
     run. Every record is in memory, so the page is a slice and layer 2 can track the edited records.
     Its opposite is a paging source (list.isPagedBySource): the window IS the page and the records
     of the other pages are on the server. */
  protected get isPagedByList(): boolean {
    return this.isPagingActive && !this.isPagedBySource;
  }
  /* The objects are built for the records the list holds and not for 0 ... count-1. A remote window
     is a view of its own, because the count is the server total; a question that pages builds its
     objects for the page, so it takes the view path too. */
  protected get hasDataListView(): boolean {
    const list = this._dataList;
    return !!list && (list.hasView || this.hasMaterializedView || this.isRemoteData || this.isPagingActive);
  }
  /* The record-index counterpart of getQuestionFromArray: the question of the object the record has,
     whatever position it took; null for a record without one. Nothing is built for it, except what the
     type builds first (prepareQuestionFromRecord). */
  public getQuestionFromRecord(name: string, recordIndex: number): IQuestion {
    this.prepareQuestionFromRecord();
    const item = this.getItemByRecordIndex(recordIndex);
    return !!item ? this.getItemQuestionByName(item, name) : null;
  }
  protected prepareQuestionFromRecord(): void { }
  protected abstract getItemQuestionByName(item: QuestionRecordItem, name: string): IQuestion;
  /* A created position - an object's position among the built objects, under paging on the page - and
     the record it holds: the materialized set of the list. Without a view the position is the record
     index. A position no record has answers getRecordIndexOfMissingPosition. */
  protected getRecordIndexAtCreatedPosition(position: number): number {
    if (!this.hasDataListView) return position;
    const res = this.dataListValue.materializedIndexToIndex(position);
    return res >= 0 ? res : this.getRecordIndexOfMissingPosition();
  }
  protected getRecordIndexOfMissingPosition(): number {
    return -1;
  }
  /* The object that holds a record, undefined for a record without one. Without a view the objects
     are built in record order, so the record index is the position - also for a panel whose record
     is not stored yet. Nothing is created: neither the list nor an object. */
  protected getItemByRecordIndex(recordIndex: number): QuestionRecordItem {
    const position = this.hasDataListView ? this.dataListValue.indexToMaterializedIndex(recordIndex) : recordIndex;
    return position < 0 ? undefined : this.getItem(position);
  }
  /* The records the objects are built for: the ones the view materialized, without a view one per
     record in record order (getRecordCountWithoutView). */
  protected getObjectRecordIndexes(): Array<number> {
    return this.hasDataListView ? this.dataList.getMaterializedIndexes() : createIndexes(this.getRecordCountWithoutView());
  }
  protected getObjectRecordCount(): number {
    return this.hasDataListView ? this.dataList.getMaterializedIndexes().length : this.getRecordCountWithoutView();
  }
  /* The number of objects without a view: the record count of a type with a count of its own (it runs
     only without a view, so never with a source); the stored records of the fixed matrix. */
  protected getRecordCountWithoutView(): number {
    return !!this.getRecordCountNames() ? this.recordCount : this.getListRecordCount();
  }
  /* The objects hold other records than the page names: a record became hidden or visible ahead of
     them, the page moved under them, or the records were replaced. The objects are read one by one:
     nothing is allocated for the answer. isAppendAllowed: objects that hold the first records of the
     page are not stale - the records after them are appended (the matrix's grown rowCount). */
  protected isPageStale(isAppendAllowed: boolean = false): boolean {
    const list = this._dataList;
    if (!list || !this.areObjectsBuilt()) return false;
    const records = list.getMaterializedIndexes();
    for (let i = 0; i < records.length; i++) {
      const item = this.getItem(i);
      if (!item && isAppendAllowed) return false;
      if (!(item instanceof QuestionRecordItem) || this.getBuiltRecordIndex(item) !== records[i]) return true;
    }
    return !!this.getItem(records.length);
  }
  /* The records the objects were built for follow the list's own insert and remove, and its move as
     the type moves its objects (followRecordMove). A reload, an assignment from outside under paging in
     memory and a redefinition of the records renumber them only while something keeps state under
     their records (isKeepingRecordIndexes); the objects are rebuilt after them anyway. */
  private followBuiltItems(event: RecordIndexEvent): void {
    if (isRecordListChange(event)) {
      if (event.kind === "move") {
        this.followRecordMove(toKnownRemap(event.remap));
      } else if (!this.isAppendedRecord(event)) {
        this.remapBuiltItems(toKnownRemap(event.remap));
      }
    } else if (event.kind === "reload" || event.kind === "assignment" || event.kind === "redefined") {
      if (event.kind !== "redefined" && !this.isPagedByList) return;
      if (this.isKeepingRecordIndexes())this.remapKeptRecordIndexes(toKnownRemap(event.getRemap()));
    }
  }
  /* A record appended at the end renumbers no stored record. An object built for that position before its record was
     stored (a panel a question of which pads the records, ensureItemRecord) keeps its index: the record is its own. */
  private isAppendedRecord(event: RecordIndexEvent): boolean {
    const last = this.storedRecordCount - 1;
    return event.kind === "insert" && last >= 0 && (last === 0 || event.remap(last - 1) === last - 1);
  }
  // Read before the page validation follows the event: the edited set may be empty afterwards.
  private isKeepingRecordIndexes(): boolean {
    const validation = this._pageValidation;
    return !!validation && validation.hasRecords || this.hasKeptRecordIndexes();
  }
  /* Every object is renumbered, also before the first build. An object whose record is gone - not
     found again by a reload - keeps -1: it is being disposed. */
  protected remapBuiltItems(remap: (index: number) => number): void {
    this.forEachItem((item: QuestionRecordItem): void => {
      if (!isRecordItem(item)) return;
      const from = this.getBuiltRecordIndex(item);
      if (from > -1) {
        this.setBuiltRecordIndex(item, remap(from));
      }
    });
  }
  // The objects in created order, up to the first position getItem answers none for.
  private forEachItem(func: (item: QuestionRecordItem, position: number) => void): void {
    for (let i = 0; ; i++) {
      const item = this.getItem(i);
      if (!item) return;
      func(item, i);
    }
  }
  // The same walk, stopped at the first object func answers true for: whether there is one.
  private someItem(func: (item: QuestionRecordItem) => boolean): boolean {
    for (let i = 0; ; i++) {
      const item = this.getItem(i);
      if (!item) return false;
      if (func(item)) return true;
    }
  }
  /* The records of indexes, each with the object that holds it when it has one: the value-level
     results of a question whose objects are a view or a page walk the records, not the objects.
     position is the created position, -1 for a record the objects do not hold; a position past the
     built objects has no object either. */
  protected forEachRecordItem(indexes: Array<number>, func: (index: number, item: QuestionRecordItem, position: number) => void): void {
    const positions = this.dataList.getMaterializedPositions();
    for (let i = 0; i < indexes.length; i++) {
      const index = indexes[i];
      const position = positions[index] !== undefined ? positions[index] : -1;
      func(index, position > -1 ? this.getItem(position) || undefined : undefined, position);
    }
  }
  /* The records of the view in view order, each with its object (undefined for a record without one):
     visibleOnly walks the visible records, otherwise every record the view creates. The built objects
     of a question the list does not page are what is shown, with or without a view: visibleOnly walks
     them all, in created order, func checks each one's visibility, and the list is not created. */
  protected forEachViewRecord(visibleOnly: boolean, func: (index: number, item: QuestionRecordItem) => void): void {
    if (visibleOnly && !this.isPagedByList && this.areObjectsBuilt()) {
      this.forEachItem((item: QuestionRecordItem): void => { func(this.getBuiltRecordIndex(item), item); });
      return;
    }
    this.forEachRecordItem(this.getViewIndexes(visibleOnly), (index: number, item: QuestionRecordItem): void => { func(index, item); });
  }
  protected getViewIndexes(visibleOnly: boolean): Array<number> {
    return visibleOnly ? this.dataList.getVisibleIndexes() : this.dataList.getCreatedIndexes();
  }
  /* The records 0 ... count-1, each with the object that holds it, undefined for a record without one.
     Without a view the objects are built in record order - the panel builds a panel before its record
     exists - so the position is the record index, and the list is not created. */
  protected forEachStoredRecord(count: number, func: (index: number, item: QuestionRecordItem) => void): void {
    if (this.hasDataListView) {
      this.forEachRecordItem(createIndexes(count), (index: number, item: QuestionRecordItem): void => { func(index, item); });
      return;
    }
    for (let i = 0; i < count; i++) {
      func(i, this.getItem(i) || undefined);
    }
  }
  /* The data of the view, what a row reads as {matrix}: the records of the view, not of the page, in the
     answer's shape. A record the list filter excluded is not part of it - the same answer a source that
     filters on its own side gives. The type's hooks decide when the value is the answer, which records
     take part and what each gives. */
  public getFilteredData(): any {
    if (this.isValueFilteredData()) return this.value;
    const visibleOnly = !this.isHiddenRecordInFilteredData();
    // A record without an object runs the condition its object would; under paging the list's flags are that condition.
    let isShown: (index: number) => boolean;
    const isTaken = (index: number, item: QuestionRecordItem): boolean => !visibleOnly || (!!item ? this.isItemVisible(item) :
      this.isPagingActive || (isShown = isShown || this.createRecordShownPredicate())(index));
    // No object and no view: the records are walked as stored, and the list is not created for them.
    const isStoredWalk = !this.hasDataListView && !this.areObjectsBuilt();
    // A key's template question, looked up once in a walk, not once in each record.
    const templates = new Map<string, Question>();
    const getTemplate = (key: string): Question => {
      let question = templates.get(key);
      if (question === undefined) templates.set(key, question = this.getRecordTemplateQuestion(key) || null);
      return question;
    };
    return this.collectRecordValues((func: (index: number, item: QuestionRecordItem) => void): void =>
      isStoredWalk ? this.forEachStoredRecord(this.loadedRecordCount, func) : this.forEachViewRecord(visibleOnly, func),
    (index: number, item: QuestionRecordItem, add: (value: any) => void): void => {
      if (isTaken(index, item))this.addFilteredRecordValue(index, item, add, getTemplate);
    });
  }
  /**
   * Returns the filter and sort criteria currently in effect for the question's records.
   *
   * The `filter` string uses `and` to combine [`filterExpression`](#filterExpression) with all active filters from [Filter](https://surveyjs.io/form-library/documentation/api-reference/questionfiltermodel) controls that target this question. The `sort` array contains copies of the current [`sortCriteria`](#sortCriteria) in priority order.
   *
   * A paged data source that applies filtering and sorting receives these settings in its read requests.
   * @returns An object with `filter` and `sort` properties.`.
   * @since 3.3.0
   */
  public getDataView(): { filter: string, sort: Array<ISortCriterion> } {
    // It reads the list, not the mirror: the control filters are never mirrored.
    const list = this.dataListValue;
    if (!list) return { filter: "", sort: [] };
    return { filter: list.sourceFilter, sort: normalizeSort(list.sort) };
  }
  // There is nothing to walk: without a view every record is in the value.
  protected isValueFilteredData(): boolean {
    return !this.hasDataListView;
  }
  // Whether a record the owner hides (rowsVisibleIf, templateVisibleIf) takes part: it does when its completed value keeps it.
  protected isHiddenRecordInFilteredData(): boolean {
    return false;
  }
  // What a record of the walk gives to the filtered data, through add; item is undefined for a record without an object.
  protected abstract addFilteredRecordValue(index: number, item: QuestionRecordItem, add: (value: any) => void, getTemplate: (key: string) => Question): void;
  /* One walk, the result in the answer's shape, which the own source decides: an array in walk order,
     or keyed by the row value. forEachRecord is the walk, func adds what a record contributes. */
  protected collectRecordValues(forEachRecord: (func: (index: number, item: QuestionRecordItem) => void) => void,
    func: (index: number, item: QuestionRecordItem, add: (value: any) => void) => void): any {
    const source = this.recordsSource;
    const res = source["createEmptyAnswer"]();
    forEachRecord((index: number, item: QuestionRecordItem): void => {
      func(index, item, (value: any): void => { source["addRecordToAnswer"](res, index, value); });
    });
    return res;
  }
  /* The display values of a records value, in record order: getRecordDisplayValue formats each record
     with the object that holds it, or with the question's templates. This is a live path - text piping
     and displayValue() call it - so nothing is built for it. values is a copy the caller owns. */
  protected getRecordsDisplayValue(keysAsText: boolean, values: Array<any>): Array<any> {
    this.forEachStoredRecord(values.length, (index: number, item: QuestionRecordItem): void => {
      const record = values[index];
      if (!!record) {
        values[index] = this.getRecordDisplayValue(keysAsText, item, record, index);
      }
    });
    return values;
  }
  /* The keys of the value that no question of a record stores, for every loaded record, whatever hides
     it - the page, the filter, the owner's visibility: an unknown key is a property of the value, not
     of the view. A source that pages itself checks its window. */
  protected verifyRecordsUnknownKeys(val: any, context: IVerifyDataContext): void {
    const source = this.recordsSource;
    this.forEachStoredRecord(this.loadedRecordCount, (index: number, item: QuestionRecordItem): void => {
      const record = source["readRecordInAnswer"](val, index);
      const keys = this.getRecordUnknownKeys(index, record, item);
      if (keys.length === 0) return;
      context.pushSegment(source["getRecordSegment"](index));
      keys.forEach(key => context.addIssue("unknownProperty", key, record[key], this));
      context.popSegment();
    });
  }
  /* Adds one record's inputs to a progress count. inputs are what a record has questions for (the
     columns, the template questions); a question that is empty in the record and has a visibleIf is
     not counted, since whether it would be shown is not known without its object. */
  protected addRecordProgress<T>(res: IProgressInfo, record: any, inputs: Array<T>, getQuestion: (input: T) => Question,
    getKey: (input: T) => string, isRequired: (input: T) => boolean): void {
    for (let i = 0; i < inputs.length; i++) {
      const input = inputs[i];
      const question = getQuestion(input);
      if (!question || !question.hasInput) continue;
      const hasValue = !Helpers.isValueEmpty(record[getKey(input)]);
      if (!hasValue && !!question.visibleIf) continue;
      const required = isRequired(input) ? 1 : 0;
      res.questionCount += 1;
      res.requiredQuestionCount += required;
      res.answeredQuestionCount += hasValue ? 1 : 0;
      res.requiredAnsweredQuestionCount += hasValue ? required : 0;
    }
  }
  /* Three indexes: the record index names the record, visibleIndex is its position among the visible
     records of the whole list (the list's globalVisibleIndex; what the respondent navigates by),
     pageVisibleIndex its position among the visible objects; visibleIndex = pageStartVisibleIndex +
     pageVisibleIndex. 0 without a list. The questions convert through the two members below. */
  private get pageStartVisibleIndex(): number {
    return !!this.dataListValue ? this.dataListValue.getPageStartGlobalVisibleIndex() : 0;
  }
  // A position among the visible objects of the page -> the visible index of the whole view; -1 for no position.
  protected getVisibleIndexAtPosition(position: number): number {
    return position < 0 ? -1 : this.pageStartVisibleIndex + position;
  }
  // The visible index of the whole view -> a position among the visible objects of the page. Not clamped.
  protected getPositionAtVisibleIndex(visibleIndex: number): number {
    return visibleIndex - this.pageStartVisibleIndex;
  }
  // A filter or a sort is set (the view a question decides); a peek, nothing is created for it.
  protected get hasRecordView(): boolean {
    return !!this.dataListValue && this.dataListValue.hasView;
  }
  // A sort is set; nothing is created for the answer: every sort creates the list.
  protected get hasRecordSort(): boolean {
    return !!this.dataListValue && this.dataListValue.sort.length > 0;
  }
  /* One record as the question reads it without an object: the duplicate scan, the record visibility
     and the record items read through it. A remote source is read through the list - its window;
     the question's own source is read through recordsSource (getStoredRecordAt), which answers from
     the array a batch is building while list.batch() runs, and the list is not created.
     defaultRecord: what a record the source pads reads as (the Dynamic Matrix). */
  protected getListRecordAt(index: number, defaultRecord?: any): any {
    return this.isRemoteData ? this.dataListValue.getRecord(index) : this.getStoredRecordAt(index, defaultRecord);
  }
  /* The index the respondent and the expressions see for an item's record ({panelIndex},
     {rowIndex}) is the record index plus this offset: the position of the loaded window in the whole
     list for a data source that pages itself, 0 otherwise. The record index itself stays
     window-local - it is what the question storage is addressed by. */
  public getRecordNumberOffset(): number {
    return !!this.dataListValue ? this.dataListValue.getRecordNumberOffset() : 0;
  }
  /* A record without an object, read as a value. The record-item lookups create it, and so does the
     record visibility scope (updatePagedRecordsVisibility). */
  private createRecordItem(recordIndex: number): RecordValueItem {
    return new RecordValueItem(this, recordIndex, this.getListRecordAt(recordIndex), this.getRecordItemVariableName(),
      (item: RecordValueItem): IValueGetterContext => this.createRecordItemContext(item));
  }
  /* The record-item halves of getItemVisibleIndex and getItemByVisibleIndex.
     A record the page does not show has no object: its position among the visible records of the
     whole list, and the record at such a position, are the list's to answer. */
  protected getRecordItemVisibleIndex(item: ISurveyData): number {
    if (!(item instanceof RecordValueItem) || !this.dataListValue) return -1;
    return this.dataListValue.getGlobalVisibleIndex(item.getIndex());
  }
  protected getRecordItemByVisibleIndex(visibleIndex: number): QuestionRecordItem {
    if (!this.isPagingActive) return null;
    const recordIndex = this.dataListValue.getIndexAtGlobalVisibleIndex(visibleIndex);
    return recordIndex < 0 ? null : this.createRecordItem(recordIndex);
  }
  /* The view half of getExpressionItem: index names a record, and a record without an object -
     filtered out, off the page or not built - is read as a value. */
  protected getViewExpressionItem(index: number): QuestionRecordItem {
    const item = this.getItemByRecordIndex(index);
    if (!!item) return item;
    return index < this.dataListValue.loadedCount ? this.createRecordItem(index) : null;
  }
  /* The total record count a type allows while its list does not page (settings.matrix.maxRowCount,
     settings.panel.maxPanelCount). A type without a record count of its own has no such limit. */
  protected get maxRecordCountWithoutPaging(): number {
    return Number.MAX_SAFE_INTEGER;
  }
  /* Without paging every object is on the one page, and the type setting (maxRecordCountWithoutPaging)
     limits the total; with paging it does not take part. */
  protected get isRecordCountLimitedBySetting(): boolean {
    return this.isDesignMode || !(this.listPageSize > 0);
  }
  /* The limit the record count is checked against: maxCount and the type setting without paging; with
     paging explicitMaxCount alone - when the question sets it, since the default of maxCount is the
     setting. */
  private getRecordCountLimit(maxCount: number, explicitMaxCount: number): number {
    if (this.isRecordCountLimitedBySetting) return Math.min(maxCount, this.maxRecordCountWithoutPaging);
    return explicitMaxCount > 0 ? explicitMaxCount : Number.MAX_SAFE_INTEGER;
  }
  /* The maximum record count a type stores under propertyName (maxRowCount, maxPanelCount): paging
     lifts the type setting from it; at least 1. The limit the count is checked against follows from it. */
  protected getMaxRecordCount(propertyName: string): number {
    const val = this.getPropertyValue(propertyName);
    return this.pageSize > 0 ? val : Math.min(val, this.maxRecordCountWithoutPaging);
  }
  protected setMaxRecordCount(propertyName: string, val: number): void {
    this.setPropertyValue(propertyName, val <= 0 ? 1 : val);
  }
  /* The core of the add and remove gates of the dynamic types: the type's allow flag, the read-only
     state, the count expression, the capability of the source and the count limit. The released
     clauses of one type stay with it (the panel's design mode and newPanelPosition, the matrix's
     canRemoveRowsCallback). */
  protected canAddRecordCore(isAllowed: boolean, count: number, limit: number): boolean {
    return this.isRecordAddAllowed(isAllowed) && count < limit;
  }
  // The add gate without the count limit: whether adding is possible at all.
  protected isRecordAddAllowed(isAllowed: boolean): boolean {
    return isAllowed && !this.isReadOnly && !this.hasRecordCountExpression && this.canWriteRecords("insert");
  }
  protected canRemoveRecordCore(isAllowed: boolean, count: number, min: number): boolean {
    return isAllowed && !this.isReadOnly && !this.hasRecordCountExpression && this.canWriteRecords("remove") && count > min;
  }
  // The add a respondent makes (the single-input add button): its text while an add is possible, undefined otherwise.
  protected getRecordAddText(): string {
    return undefined;
  }
  protected addRecordFromUI(): void { }
  // Nothing in the records may be edited: the question is read-only, or its source cannot update.
  protected get areRecordsReadOnly(): boolean {
    return this.isReadOnly || !this.canWriteRecords("update");
  }
  /* The value of the array types - the types with a record count of their own (getRecordCountNames):
     every record is a plain object, an empty one may be null. A keyed answer (the fixed matrices) keeps
     the rule of its type. */
  protected isDataValueCorrect(val: any): boolean {
    if (!this.getRecordCountNames()) return super.isDataValueCorrect(val);
    return Array.isArray(val) && val.every((record: any): boolean => Helpers.isValueEmpty(record) || Helpers.isValueObject(record, true));
  }
  // The count properties of a type; undefined: the type has no count of its own (the fixed matrix).
  protected getRecordCountNames(): IRecordCountNames {
    return undefined;
  }
  /* The serializer rule of the count property (rowCount, panelCount): left out while a data source is
     assigned, since the source owns the number of records (recordCount). */
  public static isRecordCountSerializable(obj: QuestionRecordsModel): boolean {
    return !obj.isRemoteData;
  }
  /* The record count of a type with a count of its own (getRecordCountNames): rowCount and panelCount
     delegate to it. Two counts live apart.
     While a data source is assigned, the source owns the number of records: the count is the one
     stored with its window (storedSourceRecordCount), and the question never asks the source to grow
     or shrink - records are added and removed one by one (an insert or a remove the source can
     refuse). The type's count property (getRecordCountNames().count) keeps the authored count then:
     only a JSON load and a binding write it, the survey JSON leaves it out (isRecordCountSerializable),
     and a detach shows it again (restoreValueFromSurveyData).
     Without a source the type keeps its count itself (getRecordCountCore / setRecordCountCore). */
  protected get recordCount(): number {
    return this.isRemoteData ? this.storedSourceRecordCount : this.getRecordCountCore();
  }
  protected set recordCount(val: number) {
    if (this.isLoadingFromJson)this.authoredRecordCountValue = undefined;
    this.writeRecordCount(val, this.isLoadingFromJson ? "authored" : "code");
  }
  protected getRecordCountCore(): number {
    return 0;
  }
  protected setRecordCountCore(val: number): void { }
  // The count write without a source: the type's count, then the records stored to it.
  protected writeRecordCountCore(val: number): void {
    this.setRecordCountCore(val);
    this.storeRecordsToCount();
  }
  /* The type's own writes of its count property (a removal that counts down, a clamp on load): while a
     source is assigned the property holds the authored count, so they leave it alone. */
  protected setRecordCountProperty(val: number): void {
    if (this.isRemoteData) return;
    // Past the property grid's clamp (onSettingValue): a count from code may be below the minimum, as the matrix's rowCount.
    const name = this.getRecordCountNames().count;
    const oldValue = this.getPropertyValue(name);
    if (oldValue === val) return;
    this.setPropertyValueDirectly(name, val);
    this.propertyValueChanged(name, oldValue, val);
  }
  /* The one write of the record count. Without a source it reaches the type. While a source is
     assigned: an authored write (a JSON load, a binding) keeps the count in the type's property and
     does nothing else; a write from code that would change the count is reported once; an internal
     write (the limits, the count expression) is silent. */
  private writeRecordCount(val: number, origin: "code" | "authored" | "internal"): void {
    if (!this.isRemoteData) {
      this.runRecordsOperation(this.recordCountScope, (): void => this.writeRecordCountCore(val));
    } else if (origin === "authored") {
      this.setPropertyValue(this.getRecordCountNames().count, Helpers.getNumber(val));
    } else if (origin === "code" && Helpers.getNumber(val) !== this.recordCount) {
      this.reportDataError(new Error("The data source owns the record count; add or remove records instead"), "count");
    }
  }
  /* The count the expression computes, clamped to the type's limits. A type runs the assignment in its
     own frame (runRecordCountExpressionWrite). */
  protected setRecordCountByExpression(val: any): void {
    const names = this.getRecordCountNames();
    if (!names) return;
    const count = this.getRecordCountByExpressionValue(val, this.getPropertyValue(names.minCount), this.getRecordCountLimitOf(names.maxCount));
    this.runRecordCountExpressionWrite((): void => this.writeRecordCount(count, "internal"));
  }
  protected runRecordCountExpressionWrite(write: () => void): void {
    write();
  }
  /* A change of the minimum or the maximum count (getRecordCountNames): the other limit and the count
     follow, and the count expression runs again over the new limits. */
  protected onPropertyValueChanged(name: string, oldValue: any, newValue: any): void {
    super.onPropertyValueChanged(name, oldValue, newValue);
    if (recordsBarInputs.indexOf(name) > -1) {
      this.updateRecordsBar();
    }
    // A push or a splice on sortCriteria: the array that raised it exists, and so does the helper.
    if (name === pagingStateKeys.sortCriteria && !!this._paging) {
      this._paging.onSortCriteriaChanged();
    }
    const names = this.getRecordCountNames();
    if (!names) return;
    if (name === names.minCount) {
      this.onMinRecordCountChanged(names);
    }
    if (name === names.maxCount) {
      this.onMaxRecordCountChanged(names);
    }
  }
  private onMinRecordCountChanged(names: IRecordCountNames): void {
    const val = this.getPropertyValue(names.minCount);
    if (val > this.getMaxRecordCount(names.maxCount))this.setMaxRecordCount(names.maxCount, val);
    if (this.recordCount < val)this.writeRecordCount(val, "internal");
    this.rerunRecordCountExpression();
  }
  private onMaxRecordCountChanged(names: IRecordCountNames): void {
    const val = this.getMaxRecordCount(names.maxCount);
    if (val < this.getPropertyValue(names.minCount))this.setPropertyValue(names.minCount, val);
    const limit = this.getRecordCountLimitOf(names.maxCount);
    if (this.recordCount > limit)this.writeRecordCount(limit, "internal");
    this.rerunRecordCountExpression();
  }
  /* The count expression of a type (rowCountExpression, panelCountExpression) over the count it sets
     (getRecordCountNames). A data source owns the number of records, so the expression is ignored
     while one is attached - including the add/remove gating it otherwise imposes. No error: a question
     may carry both and only the source decides. The result is clamped by the type's limits, so
     changing a limit runs it again (rerunRecordCountExpression): the raw result is not stored. */
  protected get hasRecordCountExpression(): boolean {
    const names = this.getRecordCountNames();
    return !!names && !!this.getPropertyValue(names.countExpression) && !this.isRemoteData;
  }
  protected rerunRecordCountExpression(): void {
    if (this.isLoadingFromJson || !this.canRunConditions()) return;
    this.runExpressionByProperty(this.getRecordCountNames().countExpression, this.getDataFilteredProperties(),
      (val: any): void => { this.setRecordCountByExpression(val); });
  }
  protected updateBindings(propertyName: string, value: any): void {
    if (this.hasRecordCountExpression && propertyName === this.getRecordCountNames().count) return;
    super.updateBindings(propertyName, value);
  }
  // A bound count is an authored write: while a source is assigned it keeps the authored count only.
  // One that comes while a record is removed waits for the removal to end (recordRemovalScope).
  protected updateBindingProp(propName: string, value: any): void {
    const names = this.getRecordCountNames();
    if (!names || propName !== names.count) {
      super.updateBindingProp(propName, value);
    } else if (!this.hasRecordCountExpression) {
      if (this.recordRemovalScope.isActive) {
        this.boundCountOnRemoval = { value: value };
      } else {
        this.writeRecordCount(value, "authored");
      }
    }
  }
  protected getRecordCountLimitOf(propertyName: string): number {
    return this.getRecordCountLimit(this.getMaxRecordCount(propertyName), this.getPropertyValueWithoutDefault(propertyName));
  }
  /* The page size the list gets: the authored one, capped by settings.maxPageSize - read on each call;
     a value that is not a positive number is no cap. Single-input mode walks every object and lists
     them in its own summary - it is its own paging - so it builds every object and the list does not
     page. That holds for the whole mode, not only while the question is the current one: the mode
     renders the current question only, and code that reads a question that is not current sees every
     object. The preview renders every question and pages. A carousel without pageSize builds every
     panel, as it always has; with it, it pages like list and tab mode and shows one panel of the page. */
  protected get listPageSize(): number {
    if (this.isSingleInputPagingOff) return 0;
    const maxPageSize = settings.maxPageSize;
    if (typeof maxPageSize !== "number" || !(maxPageSize > 0)) return this.pageSize;
    return Math.min(this.pageSize, maxPageSize);
  }
  // The nested elements of the rows or panels a build mode reads, item by item.
  protected forEachNestedElementCore(visit: NestedElementVisit, build: NestedWalkBuild): boolean | void {
    return this.forEachNestedWalkItem(build, (item: NestedWalkItem, position: number, visible: boolean): boolean | void =>
      this.forEachNestedElementOfItem(item, position, visible, build, visit));
  }
  /* The items a build mode reads, each with its position in the list of created items - never an index
     in a visible-only list, so that the segment of the record it holds can be computed - and whether the
     question shows it. */
  protected forEachNestedWalkItem(build: NestedWalkBuild, func: NestedWalkItemVisit): boolean | void { }
  // The nested elements of one item at a position in the list of created items.
  protected forEachNestedElementOfItem(item: NestedWalkItem, position: number, visible: boolean,
    build: NestedWalkBuild, visit: NestedElementVisit): boolean | void { }
  protected isListedAsNestedQuestion(includeItSelf: boolean): boolean {
    return includeItSelf;
  }
  protected runTriggersOnItems(
    items: Array<QuestionRecordItem>,
    getItemValue: (item: QuestionRecordItem) => any,
    variablePrefix: string
  ): void {
    items.forEach(item => {
      const val = getItemValue(item);
      if (!Helpers.isValueEmpty(val)) {
        item.runTriggers("", undefined, Helpers.createCopyWithPrefix(val, variablePrefix + "."));
      }
    });
  }
  /* Converts the result of a panelCountExpression/rowCountExpression into a record count.
     Invalid results (NaN, undefined, negative) become 0 and fractional results are rounded
     down. The clamping is done here, before the count is assigned, because the panelCount
     setter clamps in design mode only and the rowCount setter rejects out-of-range values
     instead of clamping them. */
  protected getRecordCountByExpressionValue(value: any, minCount: number, maxCount: number): number {
    let res = Math.floor(Helpers.getNumber(value));
    if (!(res > 0)) {
      res = 0;
    }
    if (res < minCount) {
      res = minCount;
    }
    if (maxCount >= 0 && res > maxCount) {
      res = maxCount;
    }
    return res;
  }
  /* The record every new row or panel starts from: defaultRowValue, defaultPanelValue. undefined: the
     type has none - the Multi-Select Matrix, whose default value is the question's own. */
  protected getDefaultRecordValue(): any {
    return undefined;
  }
  protected isDefaultValueEmpty(): boolean {
    return super.isDefaultValueEmpty() && this.isValueEmpty(this.getDefaultRecordValue());
  }
  /* The default record: an empty question gets recordCount copies of it. It does not apply when there
     is none, or when defaultValue is set - the question's own default value is applied instead. */
  protected setDefaultValue(): void {
    const defaultRecordValue = this.getDefaultRecordValue();
    if (this.isValueEmpty(defaultRecordValue) || !this.isValueEmpty(this.defaultValue)) {
      super.setDefaultValue();
      return;
    }
    const recordCount = this.recordCount;
    if (!this.isEmpty() || recordCount == 0) return;
    const newValue: Array<any> = [];
    for (let i = 0; i < recordCount; i++) newValue.push(this.composeNewRecord(defaultRecordValue, undefined, i));
    this.value = newValue;
  }
  // The records of the question's own default value are created records too.
  protected setDefaultIntoValue(val: any): void {
    const compose = (record: any, index?: number): any => Helpers.isValueObject(record, true) ? this.composeNewRecord(record, undefined, index) : record;
    if (Array.isArray(val)) val = val.map(compose);
    else if (Helpers.isValueObject(val)) Object.keys(val).forEach((key: string): void => { val[key] = compose(val[key]); });
    super.setDefaultIntoValue(val);
  }
  // With confirmDelete on, a removal asks for a confirmation unless the record is empty or equals the default record.
  protected isRecordToConfirmOnDelete(record: any): boolean {
    const defaultRecordValue = this.getDefaultRecordValue();
    return !this.isValueEmpty(record) &&
      (this.isValueEmpty(defaultRecordValue) || !this.isTwoValueEquals(record, defaultRecordValue));
  }
  /* The records decide the page: their visibility is decided over the records, and when a flag changed
     and the page is not the one the objects hold, the objects are rebuilt - the rebuild runs the
     conditions of the new objects itself. Returns whether a flag changed and whether it rebuilt. */
  protected rebuildStalePage(properties: HashTable<any>): { isChanged: boolean, isRebuilt: boolean } {
    const isViewChanged = this.updateRecordsExpressionFields(properties);
    const isChanged = this.updatePagedRecordsVisibility(properties, /* canSkip */ true);
    const isRebuilt = isViewChanged || isChanged && this.isPageStale();
    if (isRebuilt) {
      this.runKeepingItems("visibility", (): void => this.rebuildFromDataList(false));
    }
    return { isChanged: isChanged, isRebuilt: isRebuilt };
  }
  /* A rebuild for a change of which records the page shows - a record shown or hidden, records assigned
     from outside - keeps the objects of the records that stay on it and builds objects only for the
     others, as the objects of a question without paging stay: an object keeps its state (a checkbox's
     answers its hidden choices took away, a panel's collapsed state), and it is not built again inside
     the change, where its first condition run would read values the change has not recalculated yet.
     Every other rebuild - a sort, a page move, a template or a page size change - builds the page anew.
     A rebuild the change itself starts takes its reason: when carousel or tab mode follows its current
     record to another page (showPageOfRecord), that page move keeps the objects of the records on both
     pages, the current one among them.
     The owner asks it (getKeepItemsReason) and decides which objects it keeps: the reason tells a record
     shown or hidden ("visibility") from records assigned from outside ("assignment"). */
  private keepItemsScope: ValueScope<KeepItemsReason> = new ValueScope<KeepItemsReason>(undefined);
  protected getKeepItemsReason(): KeepItemsReason {
    return this.isRemoteData ? undefined : this.keepItemsScope.value;
  }
  private runKeepingItems(reason: KeepItemsReason, func: () => void): void {
    this.keepItemsScope.run(reason, func);
  }
  /* An object's visibility reaches its record: the owner-visibility layer of the list, which the
     visible count and the page count follow. Under paging the records decide the flags and nothing is
     written. The page state is synced only when the flag changed. Nothing is created for it: a list
     created later starts from the objects (seedItemRecordsVisibility). Returns whether the flag
     changed. */
  protected setItemRecordVisible(recordIndex: number, visible: boolean): boolean {
    const list = this._dataList;
    if (!list || this.isPagingActive || recordIndex < 0) return false;
    if (!list.setRecordVisible(recordIndex, visible)) return false;
    this.syncPagingState();
    return true;
  }
  /* The same for the objects that exist at once (count of them, by position), with one sync for the
     run. */
  protected setItemRecordsVisible(count: number, isVisible: (position: number) => boolean): boolean {
    const list = this._dataList;
    if (!list || this.isPagingActive) return false;
    let isChanged = false;
    for (let i = 0; i < count; i++) {
      const index = list.materializedIndexToIndex(i);
      if (index > -1 && list.setRecordVisible(index, isVisible(i))) {
        isChanged = true;
      }
    }
    // A run that changed no flag changed no page count.
    if (isChanged) {
      this.syncPagingState();
    }
    return isChanged;
  }
  /* The objects follow a change of the record count under a view: the objects that hold the first
     records of the page stay - a panel keeps its state and its errors, a row its open detail panel -
     and the records after them get objects appended (append, the type's way of making one); the page
     is rebuilt only when it is stale: a record added in front of the objects, one the page gives up for
     it, or one that left. */
  protected followRecordsWithObjects(append: (recordIndex: number) => void): void {
    if (this.isPageStale(true)) {
      this.rebuildFromDataList(false);
      return;
    }
    const records = this.dataList.getMaterializedIndexes();
    let count = 0;
    while(!!this.getItem(count)) count++;
    if (count >= records.length) return;
    this.runObjectsAppend((): void => {
      for (let i = count; i < records.length; i++) {
        /* The held conditions keep the page from being rebuilt under the loop. Anything else that
           builds the objects for these positions meanwhile - a handler of a new object that reads
           the objects - leaves nothing to append there: an object appended past the page would
           address a record that does not exist, and its write would add one. */
        if (!!this.getItem(i)) continue;
        append(records[i]);
      }
    });
  }
  /* The record count changed outside a list write - the matrix pads its value up to rowCount, an
     assignment the list did not make: the records that appeared join the view, the ones that are gone
     leave it, and the page state follows. The list does not announce that page count. Nothing is
     created for it. */
  protected followRecordCountChange(): void {
    const list = this.dataListValue;
    if (!list) return;
    list.syncMembershipWithRecordCount();
    this.syncPagingState();
  }
  /* The visible records navigation counts when the list decides them - it pages, or its source pages
     itself and its window may hold hidden records; undefined otherwise: the question counts its
     objects. */
  protected get visibleRecordCount(): number {
    if (!this.isPagingActive && !this.isPagedBySource) return undefined;
    return this.dataListValue.globalVisibleCount;
  }
  /* A record follows the one at a visible index: the next index is below visibleCount (what the question
     navigates by), or the source said there are more and the total is unknown. */
  protected hasRecordAfterVisibleIndex(visibleIndex: number, visibleCount: number): boolean {
    if (visibleIndex < 0) return false;
    if (visibleIndex < visibleCount - 1) return true;
    const list = this.dataListValue;
    return !!list && list.hasRecordBeyondKnown;
  }
  /* The progress of a records question. When the list pages it is counted from the records - every
     input of every visible record (updateProgressInfoByRecord): the objects are one page. A source that
     pages itself counts its window: the other pages are on the server. Otherwise the built objects
     count, each question's own visibility is known there (getProgressInfoOfObjects); before they exist
     a view counts the records it shows, what the objects would be built for, and a question without a
     view answers getProgressInfoWithoutObjects. */
  public getProgressInfo(): IProgressInfo {
    const byRecords = (res: IProgressInfo, record: any): void => this.updateProgressInfoByRecord(res, record);
    if (this.isPagedByList) return this.getProgressInfoByRecords(byRecords);
    this.prepareProgressObjects();
    if (this.areObjectsBuilt()) return this.getProgressInfoOfObjects();
    if (this.hasRecordView) return this.getProgressInfoByRecords(byRecords);
    return this.getProgressInfoWithoutObjects();
  }
  protected prepareProgressObjects(): void { }
  protected abstract getProgressInfoOfObjects(): IProgressInfo;
  protected getProgressInfoWithoutObjects(): IProgressInfo {
    return this.getProgressInfoOfObjects();
  }
  protected abstract updateProgressInfoByRecord(res: IProgressInfo, record: any): void;
  protected getProgressInfoByRecords(updateByRecord: (res: IProgressInfo, record: any) => void): IProgressInfo {
    const res = Base.createProgressInfo();
    this.dataList.getVisibleIndexes().forEach((index: number): void => {
      updateByRecord(res, this.getListRecordAt(index) || {});
    });
    if (res.requiredQuestionCount === 0 && this.isRequired) {
      res.requiredQuestionCount = 1;
      res.requiredAnsweredQuestionCount = !this.isEmpty() ? 1 : 0;
    }
    return res;
  }
  /* The page size is decided by the question's mode as well - the display mode, single-input mode,
     design mode - and none of them tells the list: the points that depend on it re-read it here.
     Returns true when it changed. The list is not created for it. */
  protected syncListPageSize(): boolean {
    if (!this._dataList || this.isLoadingFromJson) return false;
    return this.paging.updatePageSizeIfChanged();
  }

  /* What the question keeps for its records when an ancestor (a dynamic panel that pages) rebuilds
     the object holding it: undefined when the list does not page in memory, since a question that
     does not page validates every object anyway. The ancestor reads it for the questions nested in
     its records (getPageStateOf). */
  private getPageState(): IRecordsPageState {
    if (!this.isPagedByList) return undefined;
    return this.pageValidation.getState(this.paging.pageIndex);
  }
  // The page is kept as well: the respondent comes back to where they were.
  private setPageState(state: IRecordsPageState): void {
    if (!state) return;
    this.pageValidation.setState(state);
    if (state.pageIndex > 0) {
      this.paging.pageIndex = state.pageIndex;
    }
  }
  /* What a question that pages keeps for its records when an ancestor (a dynamic panel that pages)
     rebuilds the object holding it: undefined for a question that is not a records question, and for
     one whose list does not page in memory, since a question that does not page validates every
     object anyway. */
  private static getPageStateOf(question: Question): IRecordsPageState {
    return question instanceof QuestionRecordsModel ? question.getPageState() : undefined;
  }
  protected hasPagedQuestions(questions: Array<Question>): boolean {
    return questions.some((q: Question): boolean => !!QuestionRecordsModel.getPageStateOf(q));
  }
  /* The state a paged question keeps for its records outlives the object that holds it (see
     IRecordsPageState): before the objects are disposed - or an object drops its questions - the
     states of the paged questions of each object are kept under the record the object was built for,
     and the questions the record's next object holds take them back (restorePageStatesOfQuestions).
     getQuestions answers an object's questions: the panel's, a matrix row's detail panel's. undefined
     - a row whose detail panel was never created - hands nothing over and keeps what was kept for the
     record; questions without a paged one hand empty states, which drop it. getRecordIndex names the
     record of an object, by default the one it was built for. */
  protected keepNestedPageStates(items: Array<QuestionRecordItem>,
    getRecordIndex: (item: QuestionRecordItem) => number = (item: QuestionRecordItem): number => this.getBuiltRecordIndex(item)): void {
    items.forEach((item: QuestionRecordItem): void => {
      const recordIndex = !!item ? getRecordIndex(item) : -1;
      if (recordIndex < 0) return;
      const questions = this.getNestedStateQuestions(item);
      if (!!questions) {
        const stateKey = !!this.builtStateKeys ? this.builtStateKeys.get(item) : undefined;
        this.keepPageStatesOfQuestions(stateKey !== undefined ? stateKey : recordIndex, questions);
      }
    });
  }
  /* The ancestor side of the states above: what the paged questions nested in one record keep, by
     value name, while their objects are rebuilt. A record without such a question keeps empty
     states, which clear its entry - and need no page validation to be created for that - while states
     that are not empty create it. */
  protected keepPageStatesOfQuestions(recordIndex: number | string, questions: Array<Question>): void {
    const states: { [valueName: string]: IRecordsPageState } = {};
    questions.forEach((q: Question): void => {
      const state = QuestionRecordsModel.getPageStateOf(q);
      if (!!state) states[q.getValueName()] = state;
    });
    const validation = Object.keys(states).length > 0 ? this.pageValidation : this._pageValidation;
    if (!!validation) {
      validation.keepNestedStates(recordIndex, states);
    }
  }
  // The questions of the object built for a record take what was kept for it; a peek: nothing is
  // created for it.
  protected restorePageStatesOfQuestions(recordIndex: number, questions: Array<Question>): void {
    const states = !!this._pageValidation ? this._pageValidation.getNestedStates(this.getNestedStateKey(recordIndex)) : undefined;
    if (!states) return;
    questions.forEach((q: Question): void => {
      const state = states[q.getValueName()];
      if (!!state && q instanceof QuestionRecordsModel) {
        q.setPageState(state);
      }
    });
  }

  /* The page moves of RecordsPageValidation.leave: validate, clearIncorrectValues and
     validatedRecords are what carousel/tab Next and the panel's add pass instead of the page. */
  protected leavePage(isForward: boolean, move: () => void, validate?: (context: ValidationContext) => boolean,
    clearIncorrectValues?: boolean, validatedRecords?: Array<number>): boolean {
    return this.pageValidation.leave(isForward, move, validate, clearIncorrectValues, validatedRecords);
  }
  // Nothing is created for it: without the page validation no move is pending.
  protected cancelPendingPageMove(): void {
    if (!!this._pageValidation) {
      this._pageValidation.cancelPendingMove();
    }
  }
  // An inserted record is an edit layer 2 tracks (see RecordsPageValidation.markEdited).
  protected markRecordEdited(recordIndex: number): void {
    this.pageValidation.markEdited(recordIndex);
  }
  /* Shows the page that holds a visible position - where an added record is, or the record carousel
     and tab mode keep showing - as a move from code: the add was validated already. prepare runs
     only when the page changes, before the move: the page change rebuilds the objects at once, and
     the rebuild has to find what the question set aside for it. Returns whether the page changed. */
  private showPageOfVisibleIndex(visibleIndex: number, prepare?: () => void): boolean {
    if (this.isVisibleIndexOnPage(visibleIndex)) return false;
    if (!!prepare) prepare();
    this.paging.pageIndex = this.dataList.getPageOfVisibleIndex(visibleIndex);
    return true;
  }
  // The page that holds a visible index of the whole view is the page in force.
  protected isVisibleIndexOnPage(visibleIndex: number): boolean {
    const list = this.dataList;
    return list.getPageOfVisibleIndex(visibleIndex) === list.pageIndex;
  }
  /* Shows the page that holds a record, as a move from code (showPageOfVisibleIndex), under in-memory
     paging. A record the view does not show has no page: the page stays. keepPosition runs with the
     record's visible index before the page changes, and only when it does. Returns whether the page
     changed. */
  protected showPageOfRecord(recordIndex: number, keepPosition?: (visibleIndex: number) => void): boolean {
    if (!this.isPagedByList || recordIndex < 0) return false;
    const visibleIndex = this.dataList.getGlobalVisibleIndex(recordIndex);
    if (visibleIndex < 0) return false;
    return this.showPageOfVisibleIndex(visibleIndex, !!keepPosition ? (): void => keepPosition(visibleIndex) : undefined);
  }
  /* A question that pages validates the page that exists - Complete included - and then what the
     page cannot show: the edited records on other pages (layer 2) and a duplicate pair both of whose
     records are off the page. The question calls it once its page has passed. Returns true when there
     is nothing to visit. A validation on a value change stays on the page, and so does a source that
     pages itself. A full validation visits the other pages and shows the errors there; a quiet one (no
     callback) judges the same records without showing anything or moving the page, so both give the
     same answer.
     A record on a page the respondent never opened, and never edited, is not validated, and its
     computed values are not computed: that is how paging works (Andrew's decision 2026-10-12). */
  protected validateOffPage(context: ValidationContext): boolean {
    if (!this.isPagedByList || context.isOnValueChanged) return true;
    const pages = this.getOffPageDuplicatePages();
    if (this.isEveryPageValidated()) {
      for (let i = 0; i < this.dataList.pageCount; i++) {
        if (pages.indexOf(i) < 0) pages.push(i);
      }
    }
    if (!context.fireCallback) {
      if (this.pageValidation.validateEditedRecordsQuietly(pages)) return true;
      context.setErrorElement(this);
      return false;
    }
    return this.pageValidation.validateEditedRecords(context, pages);
  }
  // IRecordsPageValidationOwner: a record of another page judged by a temporary object (RecordCleanupRunner.cleanRecordWithObject).
  private isRecordValidQuietly(recordIndex: number): boolean {
    const record = this.getListRecordAt(recordIndex);
    let isValid = true;
    this.recordCleanup.cleanRecordWithObject(recordIndex, Helpers.isValueObject(record, true) ? record : {}, (cleanupObject: IRecordCleanupObject): void => {
      isValid = cleanupObject.validate();
    });
    return isValid;
  }
  /* The duplicates are looked for only when they are visited: the scan is O(records) per unique
     field, and a pair whose records both have no object has none the question's own check could put
     the error on. Returns the pages, without repeats; layer 2 walks them together with its own. */
  private getOffPageDuplicatePages(): Array<number> {
    const list = this.dataList;
    const uniqueness = this.getRecordUniqueness();
    const pages: Array<number> = [];
    if (uniqueness.fields.length === 0) return pages;
    // The records that take part, as the check on the page names them; an object takes part as it is shown.
    const indexes: Array<number> = [];
    this.forEachUniquenessRecord((index: number, item: QuestionRecordItem): void => {
      if (!item || this.isItemVisible(item)) indexes.push(index);
    });
    uniqueness.fields.forEach((name: string): void => {
      const readKey = (index: number): any => {
        const record = this.getListRecordAt(index);
        return !!record ? record[name] : undefined;
      };
      findDuplicatePages(list, indexes, readKey, uniqueness.caseSensitive).forEach((page: number): void => {
        if (pages.indexOf(page) < 0) pages.push(page);
      });
    });
    return pages;
  }
  /* The records the duplicate check on the page compares, as getRecordUniqueness names them, so that
     the check on the page and the scan off it agree: the loaded records - a duplicate on a page the
     question has not read is the server's business - or only the visible ones, and of the records
     with no object the owner-hidden ones only when they take part. A record with an object takes
     part when its object is visible (isItemVisible). */
  private forEachUniquenessRecord(func: (index: number, item: QuestionRecordItem, position: number) => void): void {
    const list = this.dataList;
    const uniqueness = this.getRecordUniqueness();
    const indexes = uniqueness.includeFilteredOut ? this.getLoadedRecordIndexes() : list.getVisibleIndexes();
    this.forEachRecordItem(indexes, (index: number, item: QuestionRecordItem, position: number): void => {
      if (!item && !uniqueness.includeHidden && !list.isRecordVisible(index)) return;
      func(index, item, position);
    });
  }
  /* The duplicate check of both types, field by field - the unique fields by default. Every visible
     object of a group of two or more is a duplicate: showErrors adds the error to its question, and
     every other object loses it. A record without an object takes part in the grouping and has
     nothing to mark. onDuplicate gets the question of each duplicate in object order, whether or not
     the error is shown - undefined for an object without the field's question, which is a duplicate
     all the same. Returns the objects that are duplicates in any of the fields. */
  protected checkRecordsUniqueness(showErrors: boolean, fields?: Array<string>, onDuplicate?: (question: Question) => void): Array<QuestionRecordItem> {
    const res: Array<QuestionRecordItem> = [];
    const inRes = new Set<QuestionRecordItem>();
    (fields || this.getUniqueColumnsNames()).forEach((field: string): void => {
      const duplicates = new Set<QuestionRecordItem>();
      groupByDuplicateKey(this.getUniquenessEntries(field), (entry: IUniquenessEntry): any => entry.value,
        this.isRecordUniquenessCaseSensitive(), (entry: IUniquenessEntry): boolean => entry.isEmpty)
        .forEach((group: Array<IUniquenessEntry>): void => {
          if (group.length > 1) group.forEach((entry: IUniquenessEntry): void => { if (!!entry.item) duplicates.add(entry.item); });
        });
      this.forEachItem((item: QuestionRecordItem): void => {
        const isDuplicate = duplicates.has(item);
        const question = this.getUniquenessQuestion(item, field, isDuplicate && showErrors);
        if (!isDuplicate) {
          if (!!question && this.removeDuplicationError(question)) {
            this.onDuplicationErrorRemoved(item, question);
          }
          return;
        }
        if (!inRes.has(item)) {
          inRes.add(item);
          res.push(item);
        }
        if (showErrors && !!question) {
          this.addDuplicationError(question);
        }
        if (!!onDuplicate) onDuplicate(question);
      });
    });
    return res;
  }
  /* The values of field that are compared: under a view the records forEachUniquenessRecord names,
     without one the objects. A visible object gives its question's value when it has the field's
     question, otherwise its stored record value; a hidden object takes no part. A question decides
     itself whether its value is empty (allowSpaceAsAnswer keeps "   "); any other value is empty when
     it is empty once trimmed. */
  private getUniquenessEntries(field: string): Array<IUniquenessEntry> {
    const res: Array<IUniquenessEntry> = [];
    const addValue = (item: QuestionRecordItem, value: any): void => { res.push({ item: item, value: value, isEmpty: this.isValueEmpty(value) }); };
    const addItem = (item: QuestionRecordItem, position: number): void => {
      if (!this.isItemVisible(item)) return;
      const question = this.getUniquenessQuestion(item, field, false);
      if (!!question) {
        res.push({ item: item, value: question.value, isEmpty: question.isEmpty() });
        return;
      }
      const record = this.getListRecordAt(this.getRecordIndexAtCreatedPosition(position));
      addValue(item, !!record ? record[field] : undefined);
    };
    if (!this.hasDataListView) {
      this.forEachItem(addItem);
      return res;
    }
    const read = this.createDuplicationRecordReader();
    this.forEachUniquenessRecord((index: number, item: QuestionRecordItem, position: number): void => {
      if (!!item) {
        addItem(item, position);
        return;
      }
      const record = read(index);
      addValue(undefined, !!record ? record[field] : undefined);
    });
    return res;
  }
  /* The question of an object that holds field and shows its duplication error: the one that writes
     the field. isShowingError: the error is about to be added, so a type may create the question. */
  protected getUniquenessQuestion(item: QuestionRecordItem, field: string, isShowingError: boolean): Question {
    return this.getRecordFieldQuestion(item, field);
  }
  // The duplication error has just left the question of an object that is no longer a duplicate.
  protected onDuplicationErrorRemoved(item: QuestionRecordItem, question: Question): void { }
  // Reads a record without an object for the duplicate checks.
  protected createDuplicationRecordReader(): (index: number) => any {
    return (index: number): any => this.getListRecordAt(index);
  }
  /* What a duplicate is among the records; asked only when the records without an object are scanned.
     A record the visibility expression hides does not take part, as a hidden object does not on the page;
     a filtered-out one does unless the type says otherwise. Strings compare as the on-page check compares
     them; every object of a group gets the error on its page (checkRecordsUniqueness). */
  protected getRecordUniqueness(): IDataSourceRecordUniqueness {
    return { fields: this.getUniqueColumnsNames(), caseSensitive: this.isRecordUniquenessCaseSensitive(), includeHidden: false, includeFilteredOut: true };
  }
  /* The fields whose values must be unique among the records, in the order the check walks them: the key
     of a type with keyName. The matrix puts its isUnique columns before the key. */
  protected getUniqueColumnsNames(): Array<string> {
    const key = this.getRecordKeyName();
    return !!key ? [key] : [];
  }
  // The keyName of the types that have one.
  protected getRecordKeyName(): string {
    return "";
  }
  // The keys of a dynamic panel compare as text, case-sensitively; the matrix says useCaseSensitiveComparison.
  protected isRecordUniquenessCaseSensitive(): boolean {
    return true;
  }
  protected getDuplicationError(question: Question): SurveyError {
    const errors = question.errors;
    for (let i = 0; i < errors.length; i ++) {
      if (errors[i].getErrorType() === "keyduplicationerror") return errors[i];
    }
    return null;
  }
  // A question shows one duplication error, however many times it is found duplicated.
  protected addDuplicationError(question: Question): void {
    if (!this.getDuplicationError(question)) {
      question.addError(new KeyDuplicationError(this.getDuplicationErrorText(), this));
    }
  }
  // The keyDuplicationError of the types that declare it; empty gives the default text.
  protected getDuplicationErrorText(): string {
    return "";
  }
  protected removeDuplicationError(question: Question): boolean {
    return question.removeError(this.getDuplicationError(question));
  }
  // Layer 1 is on: design mode never validates a page leave.
  private isPageLeaveValidated(): boolean {
    if (this.isDesignMode) return false;
    return !this.survey || !this.validationCallbacks.canLeavePageWithErrors;
  }

  /* Bug#12156: an expression column of a matrix and an expression question of a panel template are
     computed by an object - a row or a panel - while sumInArray, the totals, the filter and the sort
     read the stored records. A question that pages builds the objects of one page, and a filter builds
     none for the records it excludes, so the records without an object compute their expression fields
     here, value-only, in the record visibility scope (createRecordVisibilityScope), and the changed
     records are written in one batch as a computed write. It runs with the conditions of the question
     (rebuildStalePage), before the records decide their visibility: a survey value, a record written
     from outside and an earlier computed field are seen there. The value is the one the object computes,
     so an object built later writes nothing. The fields are computed in template order, up to three
     passes per record, so a field that reads another one of the record sees its new value. Not computed:
     an async expression, a question that does not run while read-only (runIfReadOnly), a record that is
     not an object, a question that does not page and has no filter or sort - every record gets an object
     there - and a source that pages itself. Cost: one expression run per expression field per record
     without an object, per condition run; one runner per expression text.
     Questions that share the value (Andrew, 2026-10-29): the first of them that computes fields computes
     them for all - each one's expression questions over the records it has no object for - and writes
     once; the others compute nothing and receive the write as an update in place (storeOwnListRecords).
     A value-change pass that changed nothing the fields read skips the walk (canSkipRecordsWalk), unless
     expression questions do not track their dependencies (settings.expressionQuestionTrackDependencies):
     the records, the objects and the expressions are the ones of the last full walk, and no name the
     expressions read is a key of the pass.
     Returns whether the view - the records with an object, in their order - changed. */
  private recordExpressionRunners: Map<string, ExpressionRunner> = new Map<string, ExpressionRunner>();
  private expressionFieldsInputs: RecordsWalkInputs = new RecordsWalkInputs(true);
  private updateRecordsExpressionFields(properties: HashTable<any>): boolean {
    const group = this.getExpressionFieldsGroupToRun(properties);
    if (!group) {
      // A walk that does not run keeps nothing: what it reads may change until it runs again.
      this.expressionFieldsInputs.reset();
      return false;
    }
    const parts = group.map((question: QuestionRecordsModel): IRecordExpressionFields => {
      const built = new Set<number>();
      question.forEachItem((item: QuestionRecordItem): void => {
        if (isRecordItem(item)) built.add(question.getBuiltRecordIndex(item));
      });
      return { question: question, questions: question.getRecordExpressionFieldQuestions(), built: built };
    });
    const runs: Array<IRecordsWalkRun> = [];
    parts.forEach((part: IRecordExpressionFields): void => {
      part.questions.forEach((q: QuestionExpressionModel): void => {
        if (!!q.expression) runs.push({ question: part.question, runner: this.recordExpressionRunners.get(q.expression) });
      });
    });
    let indexes: Array<number>;
    // Without dependency tracking an expression question runs on every pass (QuestionExpressionModel.canSkipRunningExpression): so does the walk.
    if (settings.expressionQuestionTrackDependencies) {
      if (this.canSkipRecordsWalk(this.expressionFieldsInputs, runs, (): Array<any> => this.getExpressionFieldsInputs(parts))) return false;
      indexes = this.getReplacedRecordsToCompute(parts, runs);
      if (!!indexes && indexes.length === 0) return false;
    }
    const assignments = this.getOutsideValueAssignmentCount(parts);
    const isViewChanged = this.runRecordsExpressionFields(group, parts, properties, indexes);
    // An assignment from outside inside the walk's own write (a handler of survey.onValueChanging) stored
    // records the walk did not compute: nothing is kept, the next walk computes every record.
    if (this.getOutsideValueAssignmentCount(parts) !== assignments) {
      this.expressionFieldsInputs.reset();
    } else {
      this.keepRecordsWalkInputs(this.expressionFieldsInputs, this.getExpressionFieldsInputs(parts));
    }
    return isViewChanged;
  }
  private getOutsideValueAssignmentCount(parts: Array<IRecordExpressionFields>): number {
    let res = 0;
    parts.forEach((part: IRecordExpressionFields): void => { res += part.question.outsideValueAssignmentCount; });
    return res;
  }
  /* An answer in a record with an object writes the question value: the pass has the value's key, so
     the walk is not skipped whole (canSkipItemCondition). The records without an object that are the
     kept objects compute what they computed at the last walk when nothing else a field reads changed:
     only the replaced ones are computed. Not for a question inside a container (its key is the
     container's, which a field reads through {panel.x} of the question's context) nor for a value that
     is not an array (a fixed matrix: a plain name reads another row). A field that reads the value
     itself - by its name ({q}, {q[0].x}: a key of the pass), through {self}, {length} or an index - or a
     position among the records computes them all. A kept record changed in place counts as replaced
     (RecordsWalkInputs.isContentKept). undefined: compute every record. */
  private getReplacedRecordsToCompute(parts: Array<IRecordExpressionFields>, runs: Array<IRecordsWalkRun>): Array<number> {
    const keys = this.getValueChangedKeys();
    if (!keys || runs.length === 0) return undefined;
    for (let i = 0; i < parts.length; i++) {
      const question = parts[i].question;
      if (!question.isValueArray || question.data !== <any>question.survey) return undefined;
    }
    for (let i = 0; i < runs.length; i++) {
      const runner = runs[i].runner;
      if (!runner || runner.isAsync || readsRecordPositionVariable(runner) || readsRecordsValueByPosition(runner) ||
        !runs[i].question.canSkipExpressionByKeys(<ExpressionRunner>runner, keys, undefined, true)) return undefined;
    }
    return this.expressionFieldsInputs.getReplacedRecords(this.getExpressionFieldsInputs(parts), this._dataList.loadedCount,
      (index: number): any => this.getListRecordAt(index));
  }
  // The questions the walk computes the fields of, or undefined when this question does not run it now.
  private getExpressionFieldsGroupToRun(properties: HashTable<any>): Array<QuestionRecordsModel> {
    if (!this.isExpressionFieldsComputed()) return undefined;
    const group = this.getExpressionFieldsQuestions();
    if (group.some((question: QuestionRecordsModel): boolean => question.isRecordsOperationOpen)) {
      group.forEach((question: QuestionRecordsModel): void => { question.owedExpressionFields = properties; });
      return undefined;
    }
    return group[0] === this ? group : undefined;
  }
  /* What the expression-field walk reads besides the records and the survey values: each question of
     the group with its list and the list's change count, the records it has an object for, and its
     expression questions with their texts and the precision the walk rounds the result to, and the
     survey's count of visibility changes when a field may read element state. */
  private getExpressionFieldsInputs(parts: Array<IRecordExpressionFields>): Array<any> {
    const res: Array<any> = [];
    parts.forEach((part: IRecordExpressionFields): void => {
      const question = part.question;
      res.push(question, question._dataList, question.dataListStructureChangeCount, Array.from(part.built).join(","));
      part.questions.forEach((q: QuestionExpressionModel): void => { res.push(q, q.expression, q.precision); });
    });
    if (this.isRecordFieldReadingElements(parts)) {
      res.push(this.getSurveyVisibilityChangeInput());
    }
    return res;
  }
  /* A field that calls a function which may read element state is run again by its question after a
     visibility change (QuestionExpressionModel.runAfterVisibilityChanged), with no key of the pass. The
     records without an object follow it: the survey's count of visibility changes is an input of the walk.
     The runners are the ones of the last walk: before the first one no walk is skipped anyway. */
  private isRecordFieldReadingElements(parts: Array<IRecordExpressionFields>): boolean {
    return parts.some((part: IRecordExpressionFields): boolean => part.questions.some((q: QuestionExpressionModel): boolean => {
      const runner = !!q.expression ? this.recordExpressionRunners.get(q.expression) : undefined;
      return !!runner && isExpressionReadingElements(runner);
    }));
  }
  // A survey without the member (ISurveyVisibilityChanges) gets a new object, never equal to the kept one: the walk runs on every pass.
  private getSurveyVisibilityChangeInput(): any {
    const changes = <ISurveyVisibilityChanges><any>this.survey;
    return !!changes && typeof changes.getVisibilityChangeCount === "function" ? changes.getVisibilityChangeCount() : {};
  }
  // indexes: the records to compute (getReplacedRecordsToCompute); every record when undefined.
  private runRecordsExpressionFields(group: Array<QuestionRecordsModel>, parts: Array<IRecordExpressionFields>, properties: HashTable<any>,
    indexes?: Array<number>): boolean {
    // A walk over some of the records keeps the runners of the others: the expressions are the kept ones.
    const runners = !!indexes ? new Map<string, ExpressionRunner>(this.recordExpressionRunners) : new Map<string, ExpressionRunner>();
    const getRunner = (text: string): ExpressionRunner => {
      if (!text) return undefined;
      let runner = runners.get(text) || this.recordExpressionRunners.get(text);
      if (!runner) runner = new ExpressionRunner(text);
      runners.set(text, runner);
      return runner.isAsync ? undefined : runner;
    };
    const changes: Array<{ index: number, record: any }> = [];
    const count = !!indexes ? indexes.length : this._dataList.loadedCount;
    for (let i = 0; i < count; i++) {
      const index = !!indexes ? indexes[i] : i;
      const record = this.getListRecordAt(index);
      if (!Helpers.isValueObject(record, true)) continue;
      const computed = this.computeRecordExpressionFields(index, record, parts, getRunner, properties);
      if (!!computed) changes.push({ index: index, record: computed });
    }
    this.recordExpressionRunners = runners;
    if (changes.length === 0) return false;
    const views = group.filter((question: QuestionRecordsModel): boolean => question._dataList.hasView)
      .map((question: QuestionRecordsModel) => ({ question: question, created: question._dataList.getCreatedIndexes().slice() }));
    this.expressionFieldsWriteScope.run((): void => this.runComputedWrites((): void => this.writeRecordChanges(changes)));
    let isChanged = false;
    views.forEach((view: { question: QuestionRecordsModel, created: Array<number> }): void => {
      const list = view.question._dataList;
      if (!list || view.question.isDisposed) return;
      // A same-length write is not seen by the list: the filter and the sort read the new fields.
      list.invalidateViews(list.hasTouchedRecords ? (index: number): number => index : undefined);
      if (Helpers.isArraysEqual(view.created, list.getCreatedIndexes())) return;
      if (view.question === this) {
        isChanged = true;
      } else {
        view.question.rebuildFromDataList(false);
      }
    });
    return isChanged;
  }
  // The record with the fields recomputed, or undefined when none changed.
  private computeRecordExpressionFields(index: number, record: any, parts: Array<IRecordExpressionFields>,
    getRunner: (text: string) => ExpressionRunner, properties: HashTable<any>): any {
    let res: any;
    for (let pass = 0; pass < 3; pass++) {
      let isChanged = false;
      parts.forEach((part: IRecordExpressionFields): void => {
        if (part.built.has(index)) return;
        part.questions.forEach((q: QuestionExpressionModel): void => {
          const runner = getRunner(q.expression);
          if (!runner) return;
          if (!part.scope) part.scope = part.question.createRecordVisibilityScope(properties);
          const current = res || record;
          part.scope.item.reset(index, current);
          const value = q["roundValue"](runner.runContext(part.scope.item.getValueGetterContext(), part.scope.properties));
          const name = q.getValueName();
          const isEmpty = Helpers.isValueEmpty(value);
          if (isEmpty ? Helpers.isValueEmpty(current[name]) : this.isTwoValueEqualsInSurvey(current[name], value)) return;
          if (!res) res = Object.assign({}, record);
          if (isEmpty) {
            delete res[name];
          } else {
            res[name] = value;
          }
          isChanged = true;
        });
      });
      if (!isChanged) break;
    }
    return res;
  }
  private isExpressionFieldsComputed(): boolean {
    const list = this._dataList;
    return !!list && !this.isDesignMode && !this.isRemoteData && !!this.survey && (this.isPagingActive || list.hasView) &&
      this.getRecordExpressionFieldQuestions().length > 0;
  }
  private getRecordExpressionFieldQuestions(): Array<QuestionExpressionModel> {
    return this.getRecordExpressionQuestions().filter((q: QuestionExpressionModel): boolean => !this.isReadOnly || q.runIfReadOnly);
  }
  // The questions sharing the value that compute fields, in survey order: the first one computes them for all.
  private getExpressionFieldsQuestions(): Array<QuestionRecordsModel> {
    const res: Array<QuestionRecordsModel> = [];
    const add = (question: IQuestion): void => {
      if (question instanceof QuestionRecordsModel && res.indexOf(question) < 0 && question.isExpressionFieldsComputed()) res.push(question);
    };
    if (!!this.survey) {
      this.getQuestionsSharingValue(this.getValueName()).forEach(add);
    }
    add(this);
    return res;
  }
  /* The pass writes the records, so it does not run inside an operation of the question's own, nor of
     a question sharing the value (Andrew, option A, 2026-10-29): an assignment of the value, an add, a
     count change, a write of the question's own or of the list, a structural store and the objects
     that follow it - the objects are built or written there. A condition run inside one owes the pass,
     with its properties; it runs once, with the latest ones, when the last such operation has ended
     (runOwedExpressionFields). */
  private owedExpressionFields: HashTable<any>;
  private expressionFieldsWriteScope: Scope = new Scope();
  private recordCountScope: Scope = new Scope();
  private get isRecordsOperationOpen(): boolean {
    return this.valueAssignmentScope.isActive || this.recordAddScope.isActive || this.recordCountScope.isActive || this.isOwnWriteOpen ||
      this.structuralStoreScope.isActive || this.followingWriteScope.isActive || this.objectsAppendScope.isActive;
  }
  private runRecordsOperation<T>(scope: Scope, func: () => T): T {
    try {
      return scope.run(func);
    } finally {
      this.runOwedExpressionFields();
    }
  }
  private runOwedExpressionFields(): void {
    const properties = this.owedExpressionFields;
    if (!properties || this.isDisposed) return;
    const group = this.getExpressionFieldsQuestions();
    if (group.some((question: QuestionRecordsModel): boolean => question.isRecordsOperationOpen)) return;
    this.owedExpressionFields = undefined;
    group.forEach((question: QuestionRecordsModel): void => { question.owedExpressionFields = undefined; });
    if (group.length > 0) group[0].rebuildStalePage(properties);
  }
  // The expression questions of a record: the expression columns, the expression questions of the template.
  protected abstract getRecordExpressionQuestions(): Array<QuestionExpressionModel>;
  private recordVisibilityInputs: RecordsWalkInputs = new RecordsWalkInputs();
  private recordVisibilityKeysRunner: ConditionRunner;
  /* rowsVisibleIf / templateVisibleIf under paging (Andrew's decision 2026-09-25): a page is a slice
     of the VISIBLE records, so the condition is evaluated over every record without an object and
     the list's hidden flags are written from it (DataSourceRecordVisibility), without building a
     row or a panel: O(records) expression runs per condition run. The context is value-only -
     {row.x} / {panel.x} is the record's field, {rowIndex} / {panelIndex} its index, survey values
     as usual - and the record item is the {row} / {panel} variable of a copy of the run's
     properties, as a built row or panel is, so a custom function sees it as this.row / this.panel.
     A built object runs no visibility condition of its own (getRowsVisibleIfForRows, createNewPanel):
     a hidden record gets none, and the two cannot disagree. An expression cell or an expression
     question the condition reads is computed before it (updateRecordsExpressionFields).
     The expression is read only past the guards, and before areInvisibleElementsShowing is applied:
     the survey's onExpressionRunning fires in that mode too. A flag that changed changes the page
     count, which the list does not announce: the question syncs it. Returns whether a flag changed.
     canSkip: the condition run of a pass (rebuildStalePage) skips the walk when it changed nothing the
     condition reads (canSkipRecordsWalk); the walks that decide the page (decideRecordsVisibility) always
     run. While a record has a condition of its own (the fixed matrix's row visibleIf and visible flag) the
     walk is never skipped and keeps nothing: the condition has no key, and setting it at runtime makes no
     structural call. Right after it is removed nothing is kept, so that walk runs too. */
  protected updatePagedRecordsVisibility(properties: HashTable<any>, canSkip?: boolean): boolean {
    // isPagingActive is false in design mode.
    if (!this.isPagingActive || this.isLoadingFromJson) {
      this.recordVisibilityInputs.reset();
      return false;
    }
    const expression = this.getExpressionFromSurvey(this.getRecordVisibleIfPropertyName());
    const isShowingAll = this.areInvisibleElementsShowing;
    const readCondition = isShowingAll ? undefined : this.getRecordConditionReader();
    const getInputs = (): Array<any> => [this._dataList, this.dataListChangeCount, expression, isShowingAll];
    if (canSkip && !!expression && !readCondition && this.canSkipRecordsWalk(this.recordVisibilityInputs,
      [{ question: this, runner: this.getRecordVisibilityKeysRunner(expression) }], getInputs)) return false;
    const isChanged = this._dataList.updateRecordsVisibility(isShowingAll ? "" : expression,
      (index: number): any => this.getListRecordAt(index), (): IDataSourceRecordScope => this.createRecordVisibilityScope(properties),
      readCondition);
    if (isChanged) {
      this.syncPagingState();
    }
    if (!readCondition) {
      this.keepRecordsWalkInputs(this.recordVisibilityInputs, getInputs());
    } else {
      this.recordVisibilityInputs.reset();
    }
    return isChanged;
  }
  // The runner the pass keys are checked against: the list keeps the one that runs.
  private getRecordVisibilityKeysRunner(expression: string): ConditionRunner {
    if (!this.recordVisibilityKeysRunner || this.recordVisibilityKeysRunner.expression !== expression) {
      this.recordVisibilityKeysRunner = new ConditionRunner(expression);
    }
    return this.recordVisibilityKeysRunner;
  }
  /* A walk over the stored records - the expression fields, the record visibility - may be skipped in a
     value-change pass when its result cannot have changed since its last full walk: the pass has keys,
     each expression may keep its result by them (Question.canSkipItemCondition: no name it reads changed,
     nor the question's own value or a container's), it reads no position of a record among the visible
     ones (readsRecordPositionVariable), and the inputs - the records by identity, the list's change
     count, the expressions, the objects - are the kept ones. The inputs make every structural call run
     after a change, whatever path reaches the walk: those calls come before the pass sets the key of a
     value written inside it. An async expression is never skipped. */
  private canSkipRecordsWalk(inputs: RecordsWalkInputs, runs: Array<IRecordsWalkRun>, getValues: () => Array<any>): boolean {
    if (runs.length === 0) return false;
    for (let i = 0; i < runs.length; i++) {
      const runner = runs[i].runner;
      if (!runner || runner.isAsync || readsRecordPositionVariable(runner) || !runs[i].question.canSkipItemCondition(runner)) return false;
    }
    return inputs.matches(getValues(), this._dataList.loadedCount, (index: number): any => this.getListRecordAt(index));
  }
  private keepRecordsWalkInputs(inputs: RecordsWalkInputs, values: Array<any>): void {
    inputs.keep(values, this._dataList.loadedCount, (index: number): any => this.getListRecordAt(index));
  }
  // The visibility of template elements in the records without an object (HiddenAnswerTracker).
  protected createRecordElementVisibility(properties: HashTable<any>): IRecordElementVisibility {
    return this.hiddenAnswers.createRecordElementVisibility(properties);
  }
  // The question's clearIfInvisible allows a clear for the reason (Question.clearValueIfInvisible).
  protected canRecordQuestionBeCleared(q: Question, reason: string): boolean {
    const clearIf = this.survey.getQuestionClearIfInvisible(q.clearIfInvisible);
    if (clearIf === "none") return false;
    if (reason === "onHidden" && clearIf === "onComplete") return false;
    return reason !== "onHiddenContainer" || clearIf === reason;
  }
  // Paging in memory: the invisible answers of the visible records without an object, cleared over the stored records and written once.
  private clearValueInRecordsWithoutObject(reason: string): void {
    if (!this.canCleanRecordsWithoutObjects()) return;
    this.decideRecordsVisibility();
    const questions = this.getRecordTemplateQuestions().filter((q: Question): boolean => this.canRecordQuestionBeCleared(q, reason));
    if (questions.length === 0) return;
    const isStartPage = !!this.page && this.page.isStartPage;
    const changes = this.collectRecordChangesWithoutObjects(this.getDataFilteredProperties(), (index: number, record: any, visibility: IRecordElementVisibility): any => {
      const isRecordVisible = this.dataList.isRecordVisible(index);
      let cleared: any;
      questions.forEach((q: Question): void => {
        if (!this.hasRecordQuestionAnswer(cleared || record, q.getValueName())) return;
        const isSelfVisible = visibility.isVisible(q);
        if (isSelfVisible && !isRecordVisible) return;
        const isParentVisible = this.isVisible && isRecordVisible && this.isRecordInputContainerVisible(visibility, q);
        const canClear = reason === "onHiddenContainer" && !isParentVisible ||
          !(isSelfVisible && isParentVisible) && !isStartPage && !this.survey.hasVisibleQuestionByValueName(q);
        if (canClear) cleared = this.removeRecordAnswer(record, cleared, q.getValueName());
      });
      return cleared;
    });
    this.writeRecordChanges(changes);
  }
  /* The records that have no object under paging in memory - the records of the pages never opened or
     visited and left, and the records the visibility condition hides - walked by the clean-ups that work
     over the stored records: the onHidden pass above and the Dynamic Panel's completion pass. Only a
     question the list pages in memory has such records, a source-owned question is skipped as every
     survey clean-up skips it, and nothing runs while the invisible elements are shown
     (canCleanRecordsWithoutObjects). A record that is not an object (a string, an array) is left as it
     is. clean gets each record without an object together with the visibility of the template elements
     in it (createRecordElementVisibility, made once per walk and reset to the record), and returns the
     record without the cleared answers (removeRecordAnswer), or undefined. onItem gets each record that
     has an object, with the object. Returns the changed records, for writeRecordChanges.
     Cost: one condition run per condition per record without an object, one runner per expression text
     - except a condition that reads no record variable, which runs once per walk. */
  protected canCleanRecordsWithoutObjects(): boolean {
    return this.isPagedByList && !this.areInvisibleElementsShowing && !this.isRemoteData && !!this.survey;
  }
  protected collectRecordChangesWithoutObjects(properties: HashTable<any>, clean: (index: number, record: any, visibility: IRecordElementVisibility) => any,
    onItem?: (index: number, record: any, item: QuestionRecordItem) => void): Array<{ index: number, record: any }> {
    const changes: Array<{ index: number, record: any }> = [];
    if (!this.canCleanRecordsWithoutObjects()) return changes;
    let visibility: IRecordElementVisibility;
    this.forEachRecordItem(this.dataList.getCreatedIndexes(), (index: number, item: QuestionRecordItem): void => {
      const record = this.getListRecordAt(index);
      if (!!item) {
        if (!!onItem) onItem(index, record, item);
        return;
      }
      if (!Helpers.isValueObject(record, true)) return;
      if (!visibility) visibility = this.createRecordElementVisibility(properties);
      visibility.reset(index, record);
      const cleared = clean(index, record, visibility);
      if (!!cleared) changes.push({ index: index, record: cleared });
    });
    return changes;
  }
  // Whether the panels around an input in a record without an object, up to getRecordInputContainer(), are visible.
  protected isRecordInputContainerVisible(visibility: IRecordElementVisibility, q: Question): boolean {
    return isHiddenAnswerContainerVisible((el: PanelModelBase): boolean => visibility.isVisible(el), q, this.getRecordInputContainer());
  }
  // The built objects with the key their record's hidden-answer state is kept under.
  private forEachBuiltRecordItem(func: (key: any, item: QuestionRecordItem) => void): void {
    const source = this.recordsSource;
    this.forEachItem((item: QuestionRecordItem): void => {
      if (!isRecordItem(item)) return;
      const index = this.getBuiltRecordIndex(item);
      if (index > -1) func(source["getRecordStateKey"](index, undefined), item);
    });
  }
  /* The record without the answer stored under name and its comment, the keys clearValue() removes.
     cleared: the copy made so far, undefined for none; the result is that copy, made when needed. */
  protected removeRecordAnswer(record: any, cleared: any, name: string): any {
    getRecordAnswerKeys(name).forEach((key: string): void => {
      if ((cleared || record)[key] === undefined) return;
      if (!cleared) cleared = Object.assign({}, record);
      delete cleared[key];
    });
    return cleared;
  }
  // The record holds an answer of the question: one of the keys removeRecordAnswer removes.
  protected hasRecordQuestionAnswer(record: any, name: string): boolean {
    return getRecordAnswerKeys(name).some((key: string): boolean => record[key] !== undefined);
  }
  // The records a clean-up pass changed, written in one batch of the list as the question's own change.
  protected writeRecordChanges(changes: Array<{ index: number, record: any }>): void {
    if (changes.length === 0) return;
    const list = this.dataList;
    this.writeRecords((): void => list.batch((): void => {
      changes.forEach((change: { index: number, record: any }): void => { list.setRecord(change.index, change.record); });
    }));
  }
  /* The template questions whose visibility can differ by record or change while the survey runs: a
     visibleIf of their own or of a panel around them (up to getRecordInputContainer). */
  protected abstract getRecordConditionalInputs(): Array<Question>;
  // The element that holds the questions of a record, where the walk up a question's parents stops.
  protected getRecordInputContainer(): PanelModelBase {
    return undefined;
  }
  /* Under paging the records decide their visibility (updatePagedRecordsVisibility) and a hidden record
     gets no object, so an object runs no visibility condition of its own (rowsVisibleIf,
     templateVisibleIf): the object and its record cannot disagree. */
  protected get areRecordsDecidingVisibility(): boolean {
    return this.isPagingActive;
  }
  /* The records decide their visibility over the stored values (updatePagedRecordsVisibility): before
     the page is cut - it is a slice of the visible records - and before a clean-up over the records,
     where a record the condition hides has no object and its flag says so. */
  protected decideRecordsVisibility(): void {
    if (!!this.data) {
      this.updatePagedRecordsVisibility(this.getDataFilteredProperties());
    }
  }
  // Called only when the expression runs, once per run: one item is reset to every record.
  protected createRecordVisibilityScope(properties: HashTable<any>): IDataSourceRecordScope {
    const item = this.createRecordItem(-1);
    const newProps = Helpers.createCopy(properties);
    newProps[this.getRecordItemVariableName()] = item;
    return { item: item, properties: newProps };
  }

  /* The question of a record's template that stores key: for the value-only clean-ups, and for a record
     field read or converted without the object's question (getRecordFieldByTemplate,
     getRecordFieldValueConverter). caseInsensitive: {row.x} and {panel.x} are. The first template
     question of a value name stores it (getRecordTemplateQuestions). Records are read through it field
     by field, so the questions are indexed by value name; the index is dropped whenever the template may
     have changed (updateRecordsBar), and a hit checks the question's value name. */
  private recordTemplateIndex: Map<string, Array<Question>>;
  protected getRecordTemplateQuestion(key: string, caseInsensitive?: boolean): Question {
    if (!this.recordTemplateIndex) {
      this.recordTemplateIndex = this.createRecordTemplateIndex();
    }
    const name = key.toLowerCase();
    const list = this.recordTemplateIndex.get(name);
    if (!list) return undefined;
    for (let i = 0; i < list.length; i++) {
      const valueName = list[i].getValueName();
      if (caseInsensitive ? valueName.toLowerCase() === name : valueName === key) return list[i];
    }
    return undefined;
  }
  private createRecordTemplateIndex(): Map<string, Array<Question>> {
    const res = new Map<string, Array<Question>>();
    this.getRecordTemplateQuestions().forEach((question: Question): void => {
      const name = question.getValueName().toLowerCase();
      const list = res.get(name);
      if (!!list) {
        list.push(question);
      } else {
        res.set(name, [question]);
      }
    });
    return res;
  }
  // The copy a temporary object of the clean-up reads, and its build (RecordCleanupRunner).
  protected getRecordCleanupCopy(item: ISurveyData, isUnknownItem: boolean): any {
    return this.recordCleanup.getRecordCleanupCopy(item, isUnknownItem);
  }
  protected get isRecordCleanupBuilding(): boolean {
    return this.recordCleanup.isRecordCleanupBuilding;
  }
  /* The temporary object of the records clean-up (RecordCleanupRunner) for the record at index, built and
     loaded as a page build builds one; undefined keeps the record as it is. */
  protected abstract createRecordCleanupObject(index: number, record: any): IRecordCleanupObject;
  protected getRecordCleanupJson(build: () => any): any {
    return this.recordCleanup.getRecordCleanupJson(build);
  }
  protected validateRecordObjectQuietly(validate: (context: ValidationContext) => boolean): boolean {
    return this.recordCleanup.validateRecordObjectQuietly(validate);
  }
  // A template question the clean-up does not judge (see RecordCleanupRunner).
  protected isRecordCleanupSkipped(question: Question): boolean {
    return isRecordCleanupSkipped(question);
  }
  /* The write capabilities of a data source are declared by the presence of its optional methods (its
     read capabilities by flags, see data-source-interfaces.ts), and need a keyField for any source
     that is not an in-memory array (DataSourceRecordList.hasCapability): a source without insert gets no
     add button, one without remove no delete button, and one without update makes every object
     read-only - a silently unsaved edit is worse than a disabled field. A source without keyField is
     read-only as a whole. No data source takes a move, so a question with one has no drag handles. A
     question without a data source has every capability, except the membership operations of a
     question that defines its records itself (isRecordMembershipFixed). The list is not created for
     the answer. */
  protected canWriteRecords(operation: DataSourceMethod): boolean {
    if (this.isRecordMembershipFixed() && (operation === "insert" || operation === "remove" || operation === "move")) return false;
    const list = this._dataList;
    if (!list || !list.isRemote) return true;
    return list.hasCapability(operation);
  }
  /* The source half of canWriteRecords, for an operation the question is about to make: an assigned
     source without the capability refuses it before any other check, event or change, whichever path
     asked - code or UI - and the refusal is reported once, under the operation. The membership rule of
     a question that defines its records itself is not a refusal of the source and stays silent, as
     does every other reason not to make an operation. Returns true when the operation is refused. */
  protected refuseOperationOfSource(operation: DataSourceMethod): boolean {
    if (this.isRecordMembershipFixed() && operation !== "update") return false;
    const list = this._dataList;
    if (!list || !list.isRemote) return false;
    // Before the capability: a source is refused a move whatever methods it has.
    if (operation === "move") {
      this.reportOperationRefused("move", "Rows cannot be reordered while a data source is assigned");
      return true;
    }
    if (!list.hasCapability(operation)) {
      // A local source without keyField has its write methods: it is refused only because another question writes it.
      const source = list.assignedSource;
      const reason = isLocalSource(source) && !list.keyField ?
        "The data source is written by position by another question, so the records of this question are read-only" :
        !list.keyField ? "The data source has no keyField, so its records are read-only" : "The data source does not implement " + operation;
      this.reportOperationRefused(operation, reason);
      return true;
    }
    return false;
  }
  /* The writes the question computes itself - while it builds the objects of its records and while it
     runs the conditions of its objects: default values, expression results, setValueExpression and
     defaultValueExpression. They are not edits, and a source without update does not refuse them:
     they reach the window and question.value, never the source, as they always have. {panel.x} and
     {row.x} read the record, so a computed value has to reach it - an expression that reads another
     one would lose it otherwise. The scopes nest. */
  private computedWritesScope: Scope = new Scope();
  protected runComputedWrites<T>(func: () => T): T {
    return this.computedWritesScope.run(func);
  }
  /* The edit rule both owners' updateItemValue start with: an edit of a record - any write outside
     runComputedWrites - that the source cannot update is refused and reported, nothing is written, and
     the object shows its stored record again; updateFromRecord does not write it back.
     getRecordIndex names the item's record; it is read only for a refusal. Returns true when the edit
     is refused. */
  protected refuseRecordEdit(item: QuestionRecordItem, getRecordIndex: () => number): boolean {
    if (this.computedWritesScope.isActive || !this.refuseOperationOfSource("update")) return false;
    const index = getRecordIndex();
    item.updateFromRecord(index > -1 ? this.dataList.getRecord(index) : undefined);
    return true;
  }
  /* A remove on a page the list cuts leaves it one record short, and the first record of the next
     page belongs on it now: the page is refilled, as a data source's remove refill does. A
     remove that emptied the last page moved the page back, and that page change rebuilt it already.
     pageIndexBefore: the page index the list had before the remove. */
  private refillPageAfterRemove(pageIndexBefore: number): void {
    if (this.isPagedByList && this._dataList.pageIndex === pageIndexBefore) {
      this.rebuildFromDataList(false);
    }
  }
  // The removal of a target and the focus after it (RecordTargetResolver). undefined: nothing was removed.
  protected removeTarget<T extends IRecordRemoval>(target: IRecordTarget, raiseRemoving: (removal: IRecordRemoval) => boolean,
    extend?: (removal: IRecordRemoval) => T): T {
    return this.recordTargets.removeTarget(target, raiseRemoving, extend);
  }
  protected keepFocusForReadAfterRemoval(index: number): void {
    this.recordTargets.keepFocusForReadAfterRemoval(index);
  }
  // The indexes of every loaded record, in record order.
  protected getLoadedRecordIndexes(): Array<number> {
    return createIndexes(this.dataList.loadedCount);
  }
  protected createItemTarget(item: QuestionRecordItem, visibleIndex: number): IRecordTarget {
    return this.recordTargets.createItemTarget(item, visibleIndex);
  }
  /* The removal, in order: the page index is read (the splice and what the type does after it do not
     move the page), the object leaves its array (detachItem), and the storage write runs
     (removeStoredRecord), which calls the refill of the page the list cuts once, where the type
     decides; a second call does nothing. The caller announces the removal afterwards, unless the type
     does inside its write. */
  protected removeResolvedRecord(removal: IRecordRemoval): void {
    const pageIndex = !!this.dataListValue ? this.dataListValue.pageIndex : 0;
    // Not copied: a copy is made only for a handler that calls getRecord (getRemovedRecord).
    removal.record = this.getListRecordAt(removal.recordIndex);
    let boundCount: { value: any } = undefined;
    try {
      this.recordRemovalScope.run((): void => {
        this.detachItem(removal);
        let isRefilled = false;
        this.runObjectsFollowingWrite((): void => {
          this.removeStoredRecord(removal, (): void => {
            if (isRefilled) return;
            isRefilled = true;
            this.refillPageAfterRemove(pageIndex);
          });
        });
      });
    } finally {
      if (!this.recordRemovalScope.isActive) {
        boundCount = this.boundCountOnRemoval;
        this.boundCountOnRemoval = undefined;
      }
    }
    if (!!boundCount) {
      this.writeRecordCount(boundCount.value, "authored");
    }
  }
  /* A removal removes its own record. The count it writes down reaches a bound question and comes back through the
     binding, with what a handler of that question made of it. Applied while the removed record is still in the list,
     it would build or cut the objects and the records against it: cut the last record beside the removed one, give a
     new row the record of the removed one's neighbour. The bound count is applied once the outermost removal ends
     (updateBindingProp), Issue#12585. */
  private recordRemovalScope: Scope = new Scope();
  private boundCountOnRemoval: { value: any };
  /* "Add" is a move the respondent makes when the new record lands on another page than the one shown
     (getVisibleIndex: the place it takes in the view): that page is validated first, and the add
     happens once it has passed (leavePage) - later, when its validators are asynchronous. */
  protected isRecordAddLeavingPage(getVisibleIndex: () => number): boolean {
    return this.isPagedByList && !this.isVisibleIndexOnPage(getVisibleIndex());
  }
  /* The remote add. The local one grows the count first and writes the defaults afterwards, which
     over a data source is a throwing count setter followed by up to three server calls for one
     gesture. Here the type hands the complete record - its defaults and the copy from the last entry
     - and it goes to the list once: one source.insert, no move, no follow-up update; the defaults are
     part of the record because the new object finds them there and writes nothing. recordIndex: the
     record of the window the new one goes in front of, loadedCount to append. The objects follow the
     record (followInsertedRecord), and question.value the window. Returns the record index list.add
     answered and the object that shows it, if any. */
  protected addRecordRemote(record: any, recordIndex: number): { index: number, item: QuestionRecordItem } {
    const list = this.dataList;
    const index = this.runRecordAdd((): number => list.add(record, recordIndex));
    return { index: index, item: this.followInsertedRecord(index, false) };
  }
  /* The objects follow one record the list has just inserted. recordIndex is what list.add returned,
     a record index of the loaded window. In order:
     1. Under in-memory paging the record is marked edited and the page that holds it is shown; a
        page change rebuilds the objects. With select, the position of the record is kept for that
        rebuild, which selects it. A record the view does not show (rowsVisibleIf / templateVisibleIf
        hides it) has no page: the page stays.
     2. When the page did not change, the objects follow by the record's object position: an object
        already at that position - the objects are rebuilt (the record went in front of them); none
        there and the one before exists, or position 0 - one object is appended
        (appendItemForRecord); no position - nothing.
     Objects that were never built (areObjectsBuilt() is false) are not created or rebuilt for the
     record: only step 1 runs. Returns the record's item once that is done, undefined when it has
     none; with select the question selects it, the position kept for a rebuild is gone by then. */
  protected followInsertedRecord(recordIndex: number, select: boolean): QuestionRecordItem {
    const list = this.dataList;
    if (this.showPageOfInsertedRecord(recordIndex, select)) return this.getItemByRecordIndex(recordIndex);
    if (this.areObjectsBuilt()) {
      const position = list.indexToMaterializedIndex(recordIndex);
      if (position > -1 && !!this.getItem(position)) {
        this.rebuildFromDataList(false);
      } else if (position === 0 || position > 0 && !!this.getItem(position - 1)) {
        this.appendItemForRecord(recordIndex);
      }
    }
    if (select) {
      this.takePendingVisibleIndex();
    }
    return this.getItemByRecordIndex(recordIndex);
  }
  /* Step 1 of followInsertedRecord, also for an add whose objects the count setter has built already:
     under in-memory paging the inserted record is marked edited and the page that holds it is shown
     (showPageOfRecord). With select the record's position is kept for the rebuild that follows, a
     page change or not. Returns whether the page changed. */
  protected showPageOfInsertedRecord(recordIndex: number, select: boolean = false): boolean {
    if (!this.isPagedByList || recordIndex < 0) return false;
    this.markRecordEdited(recordIndex);
    if (select) {
      const visibleIndex = this.dataList.getGlobalVisibleIndex(recordIndex);
      if (visibleIndex > -1)this.keepPendingVisibleIndex(visibleIndex);
    }
    return this.insertedRecordPageScope.run((): boolean => this.showPageOfRecord(recordIndex));
  }
  /* The page move of an add is under way: the page holds a record no object was built for, and its
     object has to be a new one - a type that rebinds its objects on a page move rebuilds them. */
  private insertedRecordPageScope: Scope = new Scope();
  protected get isShowingInsertedRecordPage(): boolean {
    return this.insertedRecordPageScope.isActive;
  }
  /* The add of a question whose count setter builds the objects (setRecordCountCore in grow):
     the grow appends the new record at the end, and the record then moves to getIndex() and takes
     getRecord(index) when that answers one - one write, in one list.batch. getIndex runs after the
     grow; undefined keeps the record where the grow appended it. An assignment from outside that the
     grow defers and follows (see runOwnRecordsChange) stops the add. A count that did not grow runs
     onNotGrown: the caller decides what the add does then. Returns the record index the new record
     ended at, or -1: the count did not grow, an outside assignment happened during the grow - the
     assigned value stays, none of its records is the new one - or getIndex answered none.
     storeGrown: a grow that only creates the objects stores their records here, in the same batch as
     the move, so that the add is one write (the Dynamic Panel). */
  protected growAndMoveRecord(grow: () => void, getIndex: () => number, getRecord: (index: number) => any, onNotGrown?: () => void,
    storeGrown?: () => void): number {
    const outsideAssignmentCount = this.outsideAssignmentCount;
    const oldCount = this.getListRecordCount();
    this.runRecordAdd(grow);
    if (this.outsideAssignmentCount !== outsideAssignmentCount) return -1;
    const list = this.dataList;
    let index = -1;
    let isGrown = true;
    this.runAddedRecordWrite((): void => list.batch((): void => {
      if (!!storeGrown)this.runRecordAdd(storeGrown);
      if (list.count === oldCount) {
        isGrown = false;
        return;
      }
      index = getIndex();
      if (index === undefined) index = list.count - 1;
      if (index < 0) return;
      const lastIndex = list.count - 1;
      if (index !== lastIndex) {
        list.move(lastIndex, index);
      }
      const record = getRecord(index);
      if (record !== undefined) {
        list.setRecord(index, record);
      }
    }));
    if (!isGrown && !!onNotGrown) onNotGrown();
    return index;
  }
  // The write of growAndMoveRecord: the Dynamic Panel makes it as a change of its own value.
  protected runAddedRecordWrite(write: () => void): void {
    write();
  }
  /* The objects of a record the list holds are built for it: their questions take no static default and a question
     their first conditions hide keeps its answer (Question.isBuildingChildrenForStoredRecords). A record the question
     creates holds its defaults already (composeNewRecord); remote data counts as new. */
  private storedRecordsBuildScope: ValueScope<boolean> = new ValueScope<boolean>(false);
  protected isBuildingChildrenForStoredRecords(): boolean {
    return this.storedRecordsBuildScope.value;
  }
  protected runBuildForRecords<T>(isStored: boolean, func: () => T): T {
    return this.storedRecordsBuildScope.run(isStored && !this.isRemoteData, func);
  }
  // A falsy record is stored too; a padded position reads the marker.
  protected isRecordStoredAt(index: number): boolean {
    const padded = {};
    const record = index > -1 ? this.getListRecordAt(index, padded) : undefined;
    return record !== undefined && record !== padded;
  }
  // An object is built for its record, stored or created; an enclosing build for stored records keeps it.
  protected buildForRecord<T>(recordIndex: number, build: () => T): T {
    return this.runBuildForRecords(this.isRecordStoredAt(recordIndex) || this.isBuildingChildrenForStoredRecords(), build);
  }
  /* Built objects write in one write what they computed and their records lack (getUnstoredFields); an object with
     nothing stored writes its created record. isPadded: the padded records go with it. A remote window takes them one by one. */
  public writeBuiltRows(rows: Array<QuestionRecordItem>, isPadded?: boolean): void {
    const changes: Array<{ index: number, record: any }> = [];
    let newValue: any = isPadded ? this.createBuiltValue() : undefined;
    rows.forEach((row: QuestionRecordItem): void => {
      const index = this.getBuiltRecordIndex(row);
      if (index < 0 || !this.isBuiltItemWritten(row)) return;
      const isStored = this.isRecordStoredAt(index);
      const stored = this.getListRecordAt(index);
      const record = Helpers.isValueObject(stored, true) ? stored : isStored ? {} : this.composeNewRecord(this.getDefaultRecordValue(), undefined, index);
      const fields = row.getUnstoredFields(record);
      if (isStored && !fields) return;
      changes.push({ index: index, record: Object.assign({}, record, fields) });
      newValue = this.setBuiltRecord(newValue || this.createBuiltValue(), row, index, changes[changes.length - 1].record);
    });
    if (!isPadded && (!newValue || this.isTwoValueEquals(this.createBuiltValue(true), newValue))) return;
    this.runComputedWrites((): void => this.runShowingRecords((): void => {
      if (this.isRemoteData) return this.writeRecordChanges(changes);
      this.storeBuiltValue(newValue);
    }));
  }
  /* The value writeBuiltRows starts from, and the records set into it: copies of the stored records. A record the
     store keeps is then unchanged by content and not pushed back into its object (updateItemsFromRecords), which
     keeps what its questions hold besides the value: the answers a checkbox remembers for its hidden choices. */
  protected createBuiltValue(nullOnEmpty?: boolean): any {
    const res = [];
    for (let i = 0; i < this.storedRecordCount; i++) res.push(this.getListRecordAt(i));
    return copyPlainRecords(res);
  }
  protected setBuiltRecord(value: any, item: QuestionRecordItem, index: number, record: any): any {
    for (let i = value.length; i < index; i++) value.push({});
    value[index] = record;
    return value;
  }
  protected isBuiltItemWritten(item: QuestionRecordItem): boolean { return true; }
  protected storeBuiltValue(value: any): void { this.writeRecords((): void => this.setOwnRecordsValue(value)); }
  /* A new record at index: copyFrom over defaultRecord, then the static defaults of the record's template for the keys
     they don't give (getRecordTemplateQuestions; on a shared key the first question). Everything is unbound: the record
     shares no object with the defaults or with the record it copies. */
  protected composeNewRecord(defaultRecord: any, copyFrom?: any, index: number = -1): any {
    const record: any = {};
    if (!this.isValueEmpty(defaultRecord)) {
      QuestionRecordsModel.copyRecordValues(record, defaultRecord);
    }
    if (!!copyFrom) {
      QuestionRecordsModel.copyRecordValues(record, copyFrom);
    }
    const hidden = new Array<Question>();
    this.getRecordTemplateQuestions().forEach((question: Question): void => {
      const key = question.getValueName();
      const val = question.getDefaultValue();
      if (key in record || this.isValueEmpty(val)) return;
      record[key] = Helpers.getUnbindValue(val);
      if (this.isHiddenDefaultCandidate(question)) hidden.push(question);
    });
    const visibility = hidden.length > 0 ? this.createRecordElementVisibility(this.getDataFilteredProperties()) : undefined;
    visibility?.reset(index, record);
    hidden.forEach((q: Question): void => { if (!visibility.isVisible(q)) delete record[q.getValueName()]; });
    return record;
  }
  /* A template question whose static default a created record leaves out while it is hidden there, as in the survey
     (Question.updateValueWithDefaults). A condition on a key an expression or a defaultValueExpression computes is left to the object. */
  protected isHiddenDefaultCandidate(q: Question): boolean {
    if (!q.visibleIf && q.visible || !this.survey || this.isDesignMode || !(this.getRecordSortTemplate()?.questions.indexOf(q) > -1)) return false;
    const names = !!q.visibleIf ? new ConditionRunner(q.visibleIf).getVariables().map((name: string): string => name.split(".")[1]) : [];
    return this.canRecordQuestionBeCleared(q, "onHidden") && !this.getRecordTemplateQuestions().some((c: Question): boolean =>
      (!!c.defaultValueExpression || c.getType() === "expression") && names.indexOf(c.getValueName()) > -1);
  }
  protected hasHiddenDefaultCandidate(): boolean {
    return this.getRecordTemplateQuestions().some((q: Question): boolean => !this.isValueEmpty(q.getDefaultValue()) && this.isHiddenDefaultCandidate(q));
  }
  private static copyRecordValues(dest: any, src: any): void {
    for (const key in src) {
      dest[key] = Helpers.getUnbindValue(src[key]);
    }
  }
  /**
   * Specifies the number of rows or panels per data page.
   *
   * Default value: 0 (pagination is disabled)
   *
   * The effective page size is limited by the [`settings.maxPageSize`](https://surveyjs.io/form-library/documentation/api-reference/settings#maxPageSize) property.
   *
   * [Demo: Paging in Matrices](https://surveyjs.io/form-library/examples/paging-in-matrices/ (linkStyle))
   *
   * [Demo: Paging in Dynamic Panel](https://surveyjs.io/form-library/examples/paging-in-dynamic-panel/ (linkStyle))
   * @see pageIndex
   * @see pageCount
   * @since 3.2.2
   */
  public get pageSize(): number {
    return this.getPropertyValue(pagingStateKeys.pageSize);
  }
  public set pageSize(val: number) {
    this.paging.setPageSize(val);
    this.onPageSizeAssigned();
  }
  /* The data source is read again with the request in force - the page, the filter and the sort. A
     source is read, not watched: a change made to it elsewhere (another user, an array changed in
     place, a survey value behind a SurveyValueDataSource) shows after this read. It is not
     refreshView(), which re-decides the view of the records in memory. Without a data source there is
     nothing to read: question.value is read through on every access. */
  protected refreshSource(): void | Promise<void> {
    const list = this.dataListValue;
    if (!list || !list.isRemote) return;
    return list.refresh();
  }
  private get isSingleInputPagingOff(): boolean {
    return !!this.singleInput?.isSingleVisibleInput && this.survey.state !== "preview";
  }
  // Single-input mode reads every object, and nothing tells the list that it became active.
  protected syncPageSizeWithMode(): void {
    this.syncListPageSize();
  }
  // The survey's single-input mode or its preview started or ended: the list pages by another size.
  protected onSurveySingleInputModeChanged(): void {
    this.syncPageSizeWithMode();
    super.onSurveySingleInputModeChanged();
  }
  /**
   * Gets or sets the zero-based index of the current data page containing rows or panels. Set this property to switch between data pages.
   *
   * [Demo: Paging in Matrices](https://surveyjs.io/form-library/examples/paging-in-matrices/ (linkStyle))
   *
   * [Demo: Paging in Dynamic Panel](https://surveyjs.io/form-library/examples/paging-in-dynamic-panel/ (linkStyle))
   * @see pageSize
   * @see pageCount
   * @since 3.2.2
   */
  public get pageIndex(): number { return this.reportedPageIndex; }
  public set pageIndex(val: number) { this.paging.pageIndex = val; }
  /**
   * Gets the number of data pages used to display rows or panels. Returns 1 when the question is empty or pagination is disabled.
   *
   * [Demo: Paging in Matrices](https://surveyjs.io/form-library/examples/paging-in-matrices/ (linkStyle))
   *
   * [Demo: Paging in Dynamic Panel](https://surveyjs.io/form-library/examples/paging-in-dynamic-panel/ (linkStyle))
   * @see pageSize
   * @see pageIndex
   * @since 3.2.2
   */
  public get pageCount(): number { return this.reportedPageCount; }
  /* False while the data source answers a read without a total: the record count (rowCount,
     panelCount) is then the number of records known to exist - a lower bound - and pageCount the
     number of pages found so far. Every source that hands over the whole storage leaves it true. */
  public get isCountKnown(): boolean { return this.paging.isCountKnown; }
  public get canGoNextPage(): boolean { return this.paging.canGoNextPage; }
  public get canGoPrevPage(): boolean { return this.paging.canGoPrevPage; }
  private changePageWithoutAnimation(func: () => boolean) {
    return this.runWithoutAnimations(func);
  }
  /* The respondent's page moves: a move forward validates the page it leaves. false = an error was
     found at once; true = moved, or waiting for asynchronous validators (see isPageMovePending). */
  public goToPage(index: number): boolean { return this.changePageWithoutAnimation(() => this.paging.goToPage(index)); }
  public nextPage(): boolean { return this.changePageWithoutAnimation(() => this.paging.nextPage()); }
  public prevPage(): boolean { return this.changePageWithoutAnimation(() => this.paging.prevPage()); }
  /**
   * Specifies the sort order used to display data.
   *
   * Default value: `[]` (no sorting)
   *
   * Each array item is an object with the following properties:
   *
   * - `field` &ndash; The name of the field to sort by.
   * - `direction` &ndash; `"asc"` (default) for ascending order or `"desc"` for descending order.
   *
   * Criteria are applied in array order. Each subsequent field sorts records with equal values in the preceding fields.
   *
   * Assigning an array, adding or removing criteria, or changing an item's `field` or `direction` reapplies sorting. This property reflects the current sort, including changes made by respondents.
   *
   * Sorting changes the display order while preserving the record order in the question's `value`.
   *
   * [Demo: Sorting in Matrices](https://surveyjs.io/form-library/examples/sorting-in-matrices/ (linkStyle))
   *
   * [Demo: Sorting in Dynamic Panel](https://surveyjs.io/form-library/examples/sorting-in-dynamic-panel/ (linkStyle))
   * @see sort
   * @see clearSort
   * @see allowSort
   * @see maxSortLevel
   * @since 3.3.0
   */
  public get sortCriteria(): Array<ISortCriterion> { return this.paging.sortCriteria; }
  public set sortCriteria(val: Array<ISortCriterion>) { this.paging.sortCriteria = val; }
  /**
   * Sorts data by the specified field or criteria.
   *
   * Updates [`sortCriteria`](#sortCriteria) and applies sorting without validating the current data page. Available regardless of the [`allowSort`](#allowSort) and [`maxSortLevel`](#maxSortLevel) settings.
   *
   * When an array of sorting criteria is passed, it replaces all existing criteria, and the `direction` and `append` parameters are ignored.
   *
   * [Demo: Sorting in Matrices](https://surveyjs.io/form-library/examples/sorting-in-matrices/ (linkStyle))
   *
   * [Demo: Sorting in Dynamic Panel](https://surveyjs.io/form-library/examples/sorting-in-dynamic-panel/ (linkStyle))
   * @param fieldOrCriteria A field name or an array of objects with a `field` name and an optional `direction` (`"asc"` or `"desc"`). Criteria are applied in array order; the default direction is `"asc"`.
   * @param direction The sort direction: `"asc"` (default) or `"desc"`. Applies when `fieldOrCriteria` is a field name.
   * @param append Pass `true` to preserve existing criteria and add the field as the last sorting level. If the field is already present, its direction is updated in place. Defaults to `false`, which replaces all existing criteria. Applies when `fieldOrCriteria` is a field name.
   * @see clearSort
   * @since 3.3.0
   */
  public sort(fieldOrCriteria: string | Array<ISortCriterion>, direction?: SortDirection, append?: boolean): void {
    this.paging.sort(fieldOrCriteria, direction, append);
  }
  /**
   * Clears all sorting criteria and displays data in the original order.
   *
   * Equivalent to setting [`sortCriteria`](#sortCriteria) to an empty array.
   *
   * [Demo: Sorting in Matrices](https://surveyjs.io/form-library/examples/sorting-in-matrices/ (linkStyle))
   *
   * [Demo: Sorting in Dynamic Panel](https://surveyjs.io/form-library/examples/sorting-in-dynamic-panel/ (linkStyle))
   * @see sort
   * @since 3.3.0
   */
  public clearSort(): void { this.paging.clearSort(); }
  /* What a click on a sortable header does: the field's first direction - descending for a number
     or a date field, ascending otherwise (getSortFieldDataType) - then the other one, then not sorted. With
     append the field is cycled inside the current sort instead of replacing it, which is the
     multi-field sort a modified header click makes; a new field that would go past maxSortLevel
     replaces the last level. While maxSortLevel is above 1, a field already in the sort is cycled in
     place without append too, and the other levels stay; a field that is not sorted still replaces
     the sort. It validates the page it replaces. For the renderers: code sorts with sort(). */
  public toggleSort(field: string, append?: boolean): boolean { return this.paging.toggleSort(field, append); }
  /* The data type the list knows a record field by (getFields): it decides the direction a field is
     sorted in first and how a direction is labelled. A field the list does not know is "any". */
  public getSortFieldDataType(field: string): DataSourceFieldType {
    const found = this.getFields().filter((item: IDataSourceField): boolean => item.name === field)[0];
    return !!found && !!found.dataType ? found.dataType : "any";
  }
  /**
   * Specifies whether respondents can sort data in the UI.
   *
   * Default value: `false`
   *
   * Sorting in code is available regardless of this property's value.
   *
   * In matrix questions, you can set an individual column's [`allowSort`](/form-library/documentation/api-reference/multi-select-matrix-column-values#allowSort) property to `false` to disable sorting by that column.
   *
   * [Demo: Sorting in Matrices](https://surveyjs.io/form-library/examples/sorting-in-matrices/ (linkStyle))
   *
   * [Demo: Sorting in Dynamic Panel](https://surveyjs.io/form-library/examples/sorting-in-dynamic-panel/ (linkStyle))
   * @see maxSortLevel
   * @see sortCriteria
   * @see sort
   * @since 3.3.0
   */
  @property({ defaultValue: false }) allowSort: boolean;
  /**
   * Specifies the maximum number of fields respondents can add to a sort.
   *
   * Default value: `1`
   *
   * Each field defines a sorting level. Set this property to a value greater than 1 to enable sorting by multiple fields.
   *
   * This limit applies only to respondent sorting. You can specify more fields in code using [`sortCriteria`](#sortCriteria) or the [`sort()`](#sort) method.
   *
   * [Demo: Sorting in Matrices](https://surveyjs.io/form-library/examples/sorting-in-matrices/ (linkStyle))
   *
   * [Demo: Sorting in Dynamic Panel](https://surveyjs.io/form-library/examples/sorting-in-dynamic-panel/ (linkStyle))
   * @see allowSort
   * @since 3.3.0
   */
  public get maxSortLevel(): number {
    return this.getPropertyValue("maxSortLevel", 1);
  }
  public set maxSortLevel(val: number) {
    const num = Helpers.getNumber(val);
    this.setPropertyValue("maxSortLevel", num >= 1 ? Math.floor(num) : 1);
  }
  /* The API's opt-in for the sort bar: allowSort, and on the matrix showSortBar. Design mode, the collapse
     and the offered fields are the bar's (QuestionRecordsBar.showSort). */
  public get isSortBarVisible(): boolean {
    return this.allowSort === true;
  }
  /* Whether the rendered column headers sort. The dynamic panel has no headers, so its sort bar is the only
     sort UI; the matrix's showSortBar "auto" shows the bar while this is false or a detail field is offered. */
  public get canSortByHeaders(): boolean { return false; }
  /**
   * A pre-filter that records must satisfy to appear in the question's view.
   *
   * Default value: `""` (no filtering)
   *
   * Use [SurveyJS expression syntax](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#expressions) to reference fields in the current record. For example, `{price} < 100` matches records with a price below 100.
   *
   * The view displays only records that match the filter, but the question's [`value`](#value) retains any nonmatching records it held before filtering.
   *
   * When a [Filter](https://surveyjs.io/form-library/documentation/api-reference/questionfiltermodel) control targets this question, this pre-filter is combined with the control's active filters using `and`. Use [`getDataView().filter`](#getDataView) to read the combined expression. Assign an empty string to `filterExpression` if you want to clear the pre-filter.
   * @see getDataView
   * @since 3.3.0
   */
  public get filterExpression(): string { return this.paging.filterExpression; }
  public set filterExpression(val: string) { this.paging.filterExpression = val; }
  /* The entrance a Filter Control bound to this question writes through. It is not filterExpression
     and never touches it: the authored expression is what this question serializes, and a control
     must be able to filter without overwriting it. The key is the control's own, so two controls do
     not overwrite each other, and "" removes the filter that control had set. Control filters are
     runtime state and are not serialized. */
  public setControlFilter(key: string, expression: string): void { this.paging.setControlFilter(key, expression); }
  public getControlFilter(key: string): string { return this.paging.getControlFilter(key); }
  // How many records would be shown if the control with this key filtered by expression instead of
  // what it filters by now; undefined when it cannot be known. Nothing is applied.
  public getControlFilterCount(key: string, expression: string): Promise<number | undefined> {
    return this.paging.countControlFilter(key, expression, this.isPagingActive ? undefined : this.createRecordShownPredicate());
  }
  /* Without paging a record's visibility comes from its row or panel, and only the records of the view
     have one: a record without one runs the visibility condition here, as its object would once built.
     Under paging the list's flags are the condition's already, over every record
     (updatePagedRecordsVisibility). */
  private createRecordShownPredicate(): (index: number) => boolean {
    const isShowingAll = this.areInvisibleElementsShowing;
    const byCondition = createRecordVisibilityPredicate(isShowingAll ? "" : this.getExpressionFromSurvey(this.getRecordVisibleIfPropertyName()),
      (index: number): any => this.getListRecordAt(index), (): IDataSourceRecordScope => this.createRecordVisibilityScope(this.getDataFilteredProperties()),
      isShowingAll ? undefined : this.getRecordConditionReader());
    return (index: number): boolean => {
      const item = this.getItemByRecordIndex(index);
      return !!item ? this.isItemVisible(item) : byCondition(index);
    };
  }
  // The fields a Filter Control offers for the records: the matrix columns, the panel template's
  // questions. A records question with no fields of its own offers none.
  public getFilterFields(): Array<IDataSourceFilterField> { return []; }
  public hasRecordField(name: string): boolean { return false; }
  /* A filter write costs a request only when the list answers a change of the view with a read of the source
     (readsSourceOnViewChange): a source that pages and has not been read whole. An in-memory source, and a remote
     one the list reads whole and filters itself, cost none: a Filter Control writes them at once. */
  public shouldDebounceFilter(): boolean {
    const source = this.getDataSource();
    const list = this._dataList;
    return !!source && !isLocalSource(source) && !!list && list.readsSourceOnViewChange;
  }
  public refreshView(): void { this.paging.refreshView(); }
  /* The bar the renderers show: the pager under the records and the sort bar in the header. Created on
     its first read; the question keeps it current through updateRecordsBar(). */
  private recordsBarValue: QuestionRecordsBar;
  public get recordsBar(): QuestionRecordsBar {
    if (!this.recordsBarValue) {
      this.recordsBarValue = new QuestionRecordsBar(this.createRecordsBarOwner());
      this.updateSortBarLocation();
    }
    return this.recordsBarValue;
  }
  /* Nothing to do before the bar is created: it reads the current state when it is. A question that
     allows sorting creates it, because where its sort bar goes is stored on the question
     (sortBarLocation) and the header reads it before anything else reads the bar. */
  protected updateRecordsBar(): void {
    // Every change of the template's questions comes here (getRecordTemplateQuestion).
    this.recordTemplateIndex = undefined;
    if (this.isLoadingFromJson || this.isDisposed) return;
    if (!this.recordsBarValue && this.allowSort !== true) return;
    this.recordsBar.update();
    this.updateSortBarLocation();
  }
  /* Where the renderers mount the sort bar (recordsBar.sortActions): "header" - the header's
     additionalTitleToolbar, at the end of the title row or under the title on a phone and with a left
     title; "top" - above the records, while the header is not on top or on the left; "none" - while
     the bar does not show. Stored, because the header renderers observe the question and not the
     bar: every input of the bar and of the effective title location refreshes it through
     updateRecordsBar(). */
  public get sortBarLocation(): "header" | "top" | "none" {
    return this.getPropertyValue("sortBarLocation", "none");
  }
  private updateSortBarLocation(): void {
    const bar = this.recordsBarValue;
    const location = !bar || !bar.showSort ? "none" : (this.hasTitleOnLeftTop ? "header" : "top");
    if (location === this.sortBarLocation) return;
    this.setPropertyValue("sortBarLocation", location);
    // The header's modifier class follows the location; css is computed once the question renders.
    if (!!this.survey && this.wasRendered) {
      this.setCssHeader(this.getCssHeader(this.cssClasses));
    }
  }
  public get hasAdditionalTitleToolbar(): boolean {
    return this.sortBarLocation === "header";
  }
  protected getAdditionalTitleToolbar(): ActionContainer | null {
    return this.recordsBar.sortActions;
  }
  /* The fields the sort bar offers, in the order the question shows them: the sortable columns of a
     matrix and then the questions of its detail panel, the value-sortable template questions of a
     dynamic panel. Computed on every read from the columns or the template, which notify the bar
     through updateRecordsBar(). The data type is the one the list registered (getFields), so the bar
     and the list agree. */
  protected get sortFields(): Array<IRecordsSortField> {
    return this.toSortFields(this.getSortFieldCandidates());
  }
  private toSortFields(candidates: Array<{ field: string, title: string }>): Array<IRecordsSortField> {
    const res: Array<IRecordsSortField> = [];
    candidates.forEach((item: { field: string, title: string }): void => {
      if (!!item.field && !res.some((f: IRecordsSortField): boolean => f.field === item.field)) {
        res.push({ field: item.field, title: item.title, dataType: this.getSortFieldDataType(item.field) });
      }
    });
    return res;
  }
  protected getSortFieldCandidates(): Array<{ field: string, title: string }> {
    const template = this.getRecordSortTemplate();
    return !!template ? this.getTemplateSortFieldCandidates(template) : [];
  }
  /* The panel whose questions fill a record and are offered by the sort bar: the template of a dynamic
     panel, the detail panel of a matrix. */
  protected getRecordSortTemplate(): PanelModelBase {
    return undefined;
  }
  /* The fields a designer can sort by (getDesignSortFields): every field whose values sort, whatever allowSort
     and a column's allowSort say - they gate the respondent, not sortCriteria. The dynamic panel offers what its
     bar offers. */
  protected getDesignSortFieldCandidates(): Array<{ field: string, title: string }> {
    return this.getSortFieldCandidates();
  }
  /* Every value-sortable question of a record template, nested panels included (their values live in
     the same record), under the value name the list knows it by (getFieldsOfQuestions). A question
     hidden in the template is left out; one a visibleIf hides in some records is not: the sort covers
     those records too. */
  private getTemplateSortFieldCandidates(template: PanelModelBase): Array<{ field: string, title: string }> {
    const res: Array<{ field: string, title: string }> = [];
    template.questions.forEach((q: Question): void => {
      if (!this.isTemplateQuestionSortable(q) || !isVisibleInTemplate(q, template)) return;
      res.push({ field: q.getValueName(), title: getTemplateQuestionSortTitle(q, this) });
    });
    return res;
  }
  protected isTemplateQuestionSortable(q: Question): boolean {
    return q.isValueSortable;
  }
  /* The watch of a record template. One handler for every template element, so that an element is
     subscribed once however often it is walked: onPropertyChanged.add skips a callback it holds. A
     panel brings its elements, and its later ones through the nested callbacks. It ends when the
     element leaves the template, and with the question. */
  private onTemplateElementPropertyChangedHandler = (element: any, options: any): void => {
    this.onTemplateElementPropertyChanged(element, options);
  };
  private onNestedTemplateElementAdded = (element: IElement): void => {
    this.watchRecordTemplateElement(<SurveyElement><any>element);
    this.updateRecordsBar();
  };
  private onNestedTemplateElementRemoved = (element: IElement): void => {
    this.unwatchRecordTemplateElement(<SurveyElement><any>element);
    this.updateRecordsBar();
  };
  protected watchRecordTemplateElement(element: SurveyElement): void {
    this.onRecordTemplateElementWatched(element);
    element.onPropertyChanged.add(this.onTemplateElementPropertyChangedHandler);
    if (element.isPanel) {
      const panel = <PanelModelBase><any>element;
      panel.addElementCallback = this.onNestedTemplateElementAdded;
      panel.removeElementCallback = this.onNestedTemplateElementRemoved;
      panel.elements.forEach((el: IElement): void => { this.watchRecordTemplateElement(<SurveyElement><any>el); });
    }
  }
  protected unwatchRecordTemplateElement(element: SurveyElement): void {
    element.onPropertyChanged.remove(this.onTemplateElementPropertyChangedHandler);
    if (element.isPanel) {
      const panel = <PanelModelBase><any>element;
      if (panel.addElementCallback === this.onNestedTemplateElementAdded) panel.addElementCallback = undefined;
      if (panel.removeElementCallback === this.onNestedTemplateElementRemoved) panel.removeElementCallback = undefined;
      panel.elements.forEach((el: IElement): void => { this.unwatchRecordTemplateElement(<SurveyElement><any>el); });
    }
  }
  protected onRecordTemplateElementWatched(element: SurveyElement): void { }
  protected onTemplateElementPropertyChanged(element: any, options: any): void {
    this.updateRecordsBar();
  }
  // A locale change changes no sort and no property; the bar's texts and the field titles follow it.
  public locStrsChanged(changes?: ChangedKeys): void {
    super.locStrsChanged(changes);
    this.updateRecordsBar();
  }
  public onSurveyLoad(): void {
    const names = this.getRecordCountNames();
    // Once per count the JSON gives: a later fromJSON without it keeps the authored count and the live one.
    if (!!names && this.authoredRecordCountValue === undefined) {
      this.authoredRecordCountValue = this.getPropertyValue(names.count);
      const count = Math.min(Math.max(this.authoredRecordCountValue, this.getPropertyValue(names.minCount)), this.getRecordCountLimitOf(names.maxCount));
      if (count !== this.authoredRecordCountValue)this.setRecordCountProperty(count);
    }
    super.onSurveyLoad();
    this.updateRecordsBar();
  }
  // The count the JSON gives, at least the minimum and at most the maximum; a question never loaded has the type's default count.
  private authoredRecordCountValue: number;
  private get authoredRecordCount(): number {
    const names = this.getRecordCountNames();
    // Within the limits, as the load clamps it: a reset writes the count past the setter's clamps (setRecordCountProperty).
    const count = Math.max(this.authoredRecordCountValue ?? this.getDefaultPropertyValue(names.count), this.getPropertyValue(names.minCount));
    return Math.min(count, this.getRecordCountLimitOf(names.maxCount));
  }
  public endLoadingFromJson(): void {
    super.endLoadingFromJson();
    this.updateRecordsBar();
  }
  /* The inherited title location: the survey, the page and every parent panel call updateElementCss(true)
     down to their questions when their questionTitleLocation changes. */
  public updateElementCss(reNew?: boolean): void {
    super.updateElementCss(reNew);
    this.updateRecordsBar();
  }
  // A new parent changes the title location the question inherits.
  protected onParentChanged(): void {
    super.onParentChanged();
    this.updateRecordsBar();
  }
  /* The survey's updateElementCss walks the visible pages only: a question on a hidden page misses a
     questionTitleLocation change made meanwhile. */
  protected onFirstRenderingCore(): void {
    super.onFirstRenderingCore();
    this.updateRecordsBar();
  }
  // Also for a question rendered before in another survey: a page renders the element added to it once it is registered.
  public onFirstRendering(): void {
    super.onFirstRendering();
    this.sendUnsentRecords();
  }
  public onDesignModeChanged(): void {
    super.onDesignModeChanged();
    this.updateRecordsBar();
  }
  /* The functions call the question's members when they are called, so an override or a spy on the
     question is honoured (see helperOwner). The page index and count are the synced state in the
     property hash, not the reported values: those answer one page without reading the hash while
     the list does not page yet, and a pager updater would then never observe them. */
  private createRecordsBarOwner(): IQuestionRecordsBarOwner {
    const question = this;
    return {
      get pageIndex(): number { return question.paging.pageIndex; },
      get pageCount(): number { return question.paging.pageCount; },
      get isCountKnown(): boolean { return question.isCountKnown; },
      get canGoPrevPage(): boolean { return question.canGoPrevPage; },
      get canGoNextPage(): boolean { return question.canGoNextPage; },
      goToPage: (pageIndex: number): void => { question.goToPage(pageIndex); },
      prevPage: (): void => { question.prevPage(); },
      nextPage: (): void => { question.nextPage(); },
      get isPageMovePending(): boolean { return question.isPageMovePending; },
      get isDataLoading(): boolean { return question.isDataLoading; },
      get isMobile(): boolean { return question.isMobile; },
      get isDisposed(): boolean { return question.isDisposed; },
      get showPager(): boolean { return question.showPager; },
      // The sort bar: plain criteria, the offered fields and the states that hide or disable it.
      get sortCriteria(): Array<ISortCriterion> {
        return question.sortCriteria.map((item: ISortCriterion): ISortCriterion => ({ field: item.field, direction: item.direction }));
      },
      get sortFields(): Array<IRecordsSortField> { return question.sortFields; },
      get isSortBarVisible(): boolean { return question.isSortBarVisible; },
      get isDesignMode(): boolean { return question.isDesignMode; },
      get isCollapsed(): boolean { return question.isCollapsed; },
      get maxSortLevel(): number { return question.maxSortLevel; },
      sortByUser: (criteria: Array<ISortCriterion>): boolean => question.paging.sortByUser(criteria),
      getSortFieldDataType: (field: string): DataSourceFieldType => question.getSortFieldDataType(field),
      getLocalizationString: (strName: string): string => question.getLocalizationString(strName),
      getLocalizationFormatString: (strName: string, ...args: any[]): string => question.getLocalizationFormatString(strName, ...args),
      getLocOwner: (): ILocalizableOwner => question,
      getCssClasses: (): IRecordsBarCssClasses => {
        const css = question.cssClasses;
        return { root: css.recordsBar, pagerPage: css.pagerPage, pagerTotal: css.pagerTotal,
          sortBar: css.sortBar, sortDropdown: css.sortDropdown, sortLabel: css.sortLabel, sortLevel: css.sortLevel };
      },
      createActionContainer: <T extends ActionContainer>(container?: T): T => {
        return !!container ? question.initActionContainer(container) : <T>question.createActionContainer();
      },
      getRootElement: (): HTMLElement => question.survey?.rootElement
    };
  }
  /* The fields a designer can sort by, computed on every call: Creator's property grid offers them as the choices
     of a sortCriteria item's field (SortCriterion.getFieldChoices). */
  public getDesignSortFields(): Array<IRecordsSortField> {
    return this.toSortFields(this.getDesignSortFieldCandidates());
  }
  /* The type's pager rule: the renderers draw the pager under the records while it is true. The bar
     mirrors it (QuestionRecordsBar.showPager). */
  public get showPager(): boolean {
    return false;
  }
  // True while a page move waits for the asynchronous validators of the page it leaves.
  public get isPageMovePending(): boolean { return this.getPropertyValue(pagingStateKeys.isPageMovePending, false); }
  // What the question reports. A zero-based page index; always 0 while paging is off.
  protected get reportedPageIndex(): number {
    return this.isPagingActive ? this.paging.pageIndex : 0;
  }
  // The number of pages; 1 for an empty question and for one that does not page.
  protected get reportedPageCount(): number {
    return this.isPagingActive ? this.paging.pageCount : 1;
  }

  /* A reported index - an event's panelIndex or row index - keeps its released meaning: the record's
     position in the whole view (the unpaged order of the filter and the sort, owner-hidden records
     included), in the whole source for a source that pages itself. Without a view it is the record
     index, which is the object's position when the question does not page. -1: not in the view. */
  protected getRecordViewIndex(recordIndex: number): number {
    const list = this.dataListValue;
    if (!list || !this.hasDataListView || recordIndex < 0) return recordIndex;
    const pos = list.indexToCreatedIndex(recordIndex);
    return pos < 0 ? -1 : pos + list.getRecordNumberOffset();
  }
  /* One entry of the plain data: a record as its object (a row, a panel) gives it, or as the matrix's
     record walk gives it without one. data: the entries of its questions; calcSource: what the
     calculations read - none for a record without an object. */
  protected createRecordPlainData(name: any, title: string, value: any, displayValue: any,
    data: Array<any>, calcSource: any, options: IPlainDataOptions): any {
    const res: any = {
      name: name, title: title, value: value, displayValue: displayValue,
      getString: (val: any): string => this.getValueAsString(val),
      isNode: true,
      data: data.filter((d: any) => !!d)
    };
    if (!!calcSource) {
      (options.calculations || []).forEach((calculation) => { res[calculation.propertyName] = calcSource[calculation.propertyName]; });
    }
    return res;
  }
  /* The object at a visible index of the whole view: the visible object at its position on the page,
     or the record read as a value when the page does not show it. getVisibleItemAt reads the type's
     cached visible objects - no copy per call - and answers null when the type has none built. */
  protected getItemByVisibleIndex(visibleIndex: number): QuestionRecordItem {
    if (visibleIndex < 0) return null;
    const item = this.getVisibleItemAt(this.getPositionAtVisibleIndex(visibleIndex));
    if (item === null) return null;
    return item || this.getRecordItemByVisibleIndex(visibleIndex);
  }
  protected abstract getVisibleItemAt(position: number): QuestionRecordItem;
  // The reported index of an object's record (getRecordViewIndex).
  protected getItemViewIndex(item: QuestionRecordItem): number {
    return this.getRecordViewIndex(this.getItemRecordIndex(item));
  }
  /* The record a number a caller passes - removePanel(n), addPanel(n), removeRow(n) - names under
     paging: a position among the visible records of the whole view, as currentIndex is, also on
     another page. -1 when there is none; isRecordNotLoaded tells whether a source that pages itself
     holds another window. */
  protected getRecordIndexAtVisibleIndex(visibleIndex: number): number {
    return this.dataList.getIndexAtGlobalVisibleIndex(visibleIndex);
  }
  protected isRecordNotLoaded(recordIndex: number): boolean {
    return recordIndex < 0 && this.isPagedBySource;
  }
  // The targets of the numbers a caller passes (RecordTargetResolver).
  protected getRecordTargetAtCreatedIndex(createdIndex: number): IRecordTarget {
    return this.recordTargets.getRecordTargetAtCreatedIndex(createdIndex);
  }
  /* The bound of the visible positions a number may name: unpagedCount without paging; under paging
     the visible records counted, or further where the window holds the records a source that pages
     itself keeps on a page (globalVisibleExtent). The counts stay the source's. */
  protected getVisibleNumberEnd(unpagedCount: number): number {
    return this.isPagingActive ? this.dataList.globalVisibleExtent : unpagedCount;
  }
  protected getRecordIndexForOperation(createdIndex: number, operation: DataSourceMethod): number {
    return this.recordTargets.getRecordIndexForOperation(createdIndex, operation);
  }
  protected getRecordTargetForOperation(createdIndex: number, operation: DataSourceMethod): IRecordTarget {
    return this.recordTargets.getRecordTargetForOperation(createdIndex, operation);
  }
  protected getInsertIndexForOperation(createdIndex: number): number {
    return this.recordTargets.getInsertIndexForOperation(createdIndex);
  }
  /* The record copyDefaultValueFromLastEntry copies in list mode, the last entry, read before the add;
     recordCount: the record count before the add. Without a source the last record, whatever the view
     shows. A source that does not page holds the whole storage: its last loaded record. A source that
     pages itself holds one window: its last record - the record beyond it is on the server. -1: none. */
  protected getLastEntryRecordIndex(recordCount: number): number {
    if (!this.isRemoteData) return recordCount - 1;
    const list = this.dataList;
    return list.isPagedBySource ? this.getLastMaterializedRecordIndex() : list.loadedCount - 1;
  }
  /* The record copyDefaultValueFromLastEntry copies (getLastEntryRecordIndex), read without creating the
     list. A record the storage pads (the matrix's) reads as null and is not copied. undefined: none. */
  protected getLastEntryRecord(recordCount: number): any {
    const index = this.getLastEntryRecordIndex(recordCount);
    return index > -1 ? this.getListRecordAt(index, null) : undefined;
  }
  // The record of the last object of the page: -1 when there is none.
  private getLastMaterializedRecordIndex(): number {
    const created = this.dataList.getMaterializedIndexes();
    return created.length > 0 ? created[created.length - 1] : -1;
  }
  protected getInsertTargetForOperation(createdIndex: number): { at: number, visibleIndex: number } {
    return this.recordTargets.getInsertTargetForOperation(createdIndex);
  }
  protected getMoveTargetsAtCreatedIndexes(fromIndex: number, toIndex: number): { from: IRecordTarget, to: IRecordTarget } {
    return this.recordTargets.getMoveTargetsAtCreatedIndexes(fromIndex, toIndex);
  }
  /* A write by value of a record that has no object - a record on another page. It is an edit: a
     source that cannot update refuses it first, and a record a source that pages itself has not loaded
     is refused; both are reported. merge changes a copy of the stored record; nothing is written when
     it changes nothing. Under in-memory paging the record is marked edited, as an inserted one is. */
  protected writeRecordWithoutItem(target: IRecordTarget, merge: (record: any) => void): void {
    if (this.refuseOperationOfSource("update")) return;
    if (target.isNotLoaded) {
      this.reportRecordNotLoaded("update");
      return;
    }
    this.writeRecordAt(target.recordIndex, merge);
  }
  /* One record written by the question: a copy of the stored record, changed by merge - the stored
     one is never mutated - and written as the question's own change when it differs. A change is
     marked for the page validation: by default the record (markRecordEdited), or as markEdited says
     (the matrix marks the field a row touched). A stored record that is not an object - a string, a
     number, an array - is replaced: the write starts from an empty record. Returns the record written,
     undefined when nothing changed. */
  protected writeRecordAt(index: number, merge: (record: any) => void, markEdited?: () => void): any {
    const list = this.dataList;
    const oldRecord = list.getRecord(index);
    const record = Helpers.isValueObject(oldRecord, true) ? Object.assign({}, oldRecord) : {};
    merge(record);
    if (isDataValueEqual(record, oldRecord)) return undefined;
    if (!!markEdited) {
      markEdited();
    } else if (this.isPagedByList) {
      this.markRecordEdited(index);
    }
    return this.writeRecords((): boolean => list.setRecord(index, record)) ? record : undefined;
  }
  // The removal flow by number, with or without a confirmation (RecordTargetResolver).
  protected getRemoveTarget(resolve: () => IRecordTarget): IRecordTarget {
    return this.recordTargets.getRemoveTarget(resolve);
  }
  protected resolveRecordTarget(index: number, unpagedCount: number, getVisibleItem: (index: number) => QuestionRecordItem): IRecordTarget {
    return this.recordTargets.resolveRecordTarget(index, unpagedCount, getVisibleItem);
  }
  protected runRecordRemoval(target: IRecordTarget, isConfirmed: boolean, message: string, remove: (current: IRecordTarget) => void): void {
    this.recordTargets.runRecordRemoval(target, isConfirmed, message, remove);
  }
  /* The other way to follow a view change (a sort, a page move): the objects stay, and the object at
     each position takes the record indexes names there, read by getRecord - the way a move keeps them.
     An object keeps nothing it held for its old record (QuestionRecordItem.rebindToRecord); the copies
     and the computed writes are a rebuild's. onRebound runs for each object inside the same scopes. A
     confirmation open about one of the objects removes nothing. The owner runs the conditions after. */
  protected rebindItems<T extends QuestionRecordItem>(items: Array<T>, indexes: Array<number>,
    getRecord: (recordIndex: number) => any, onRebound?: (item: T, position: number) => void): void {
    this.recordTargets.onItemsRebound();
    this.runComputedWrites((): void => {
      this.runShowingRecords((): void => {
        items.forEach((item: T, position: number): void => {
          const recordIndex = indexes[position];
          this.setBuiltRecordIndex(item, recordIndex);
          item.rebindToRecord(getRecord(recordIndex));
          if (!!onRebound) {
            onRebound(item, position);
          }
        });
      });
    });
  }
  /* A sort, a cleared sort and a page move the list cuts may keep the objects: the records the objects
     would be built for, when the objects can be rebound to them (rebindItems). undefined: rebuild - for
     any other change, a case canRebindItems refuses, or a record that became visible or hidden ahead of
     the page, which needs another number of objects than there are. */
  protected getRebindRecordIndexes(items: Array<QuestionRecordItem>, isPageMove: boolean, isSort: boolean): Array<number> {
    if (!isPageMove && !isSort || !this.canRebindItems(items, isPageMove)) return undefined;
    this.decideRecordsVisibility();
    const indexes = this.getObjectRecordIndexes();
    return indexes.length === items.length ? indexes : undefined;
  }
  /* Whether objects rebound to other records look as objects built for them would. A rebuild stays the
     path wherever a rebound object would keep, write or announce something a new one would not; the
     owner adds its own reasons (canRebindOwnItems). */
  private canRebindItems(items: Array<QuestionRecordItem>, isPageMove: boolean): boolean {
    if (!Array.isArray(items)) return false;
    // The objects of a remote window are built when its read commits.
    if (this.isRemoteData) return false;
    // An add shows the page of its new record: the record has no object, and a new object is what the add announces.
    if (isPageMove && this.isShowingInsertedRecordPage) return false;
    // Single-input mode walks the objects one input at a time.
    if (!!this.survey && this.survey.isSingleVisibleInput) return false;
    if (!this.canRebindOwnItems()) return false;
    for (let i = 0; i < items.length; i++) {
      // A late validator result would mark the record the object shows when it arrives.
      if (items[i].isRunningValidators()) return false;
      // The same for a condition of the object itself: a panel's visibleIf or a nested panel's.
      if (items[i].isAsyncConditionRunning()) return false;
      const questions = items[i].questions;
      for (let j = 0; j < questions.length; j++) {
        /* An async expression or condition still running (an expression cell, a visibleIf): its result
           would land in the record the question shows when it arrives, and the question would start no
           new run for that record while the old one is pending. */
        if (questions[j].isAsyncExpressionRunning) return false;
        /* clearInvisibleValues: "onHidden": a rebound question a condition hides clears its record's
           answer, while a question built for a stored record keeps it (isBuildingChildrenForStoredRecords). */
        if (questions[j]["isClearValueOnHidden"]) return false;
      }
    }
    return true;
  }
  // The reasons of the owner's own to rebuild on a sort or a page move: its options, its layout, its template.
  protected canRebindOwnItems(): boolean {
    return true;
  }
  // A template question whose objects' questions look, rebound, as built ones would.
  protected canRebindTemplateQuestion(question: Question): boolean {
    if (!question) return false;
    // The types the conformance tests check (matrix-rebind-rows.test.ts); a records question keeps its
    // nested page state under its outer record, and an upload that finishes after a rebind would write a
    // file into another record.
    if (rebindableQuestionTypes.indexOf(question.getType()) < 0) return false;
    /* Choices loaded from a URL or on demand: a load the old record started, and the value it keeps
       for the next load, would reach the record the object shows now. */
    if (!!question["hasChoicesUrl"] || question["choicesLazyLoadEnabled"]) return false;
    /* Choices that follow another question's value (choicesFromQuestion with "selected" or "unselected",
       choiceValuesFromQuestion): while the records are swapped a question can see its source still empty
       or showing the old record, and clear the value it was given - a chain of them clears in any order. */
    if (!!question["choicesFromQuestion"] && (["selected", "unselected"].indexOf(question["choicesFromQuestionMode"]) > -1 ||
      !!question["choiceValuesFromQuestion"])) return false;
    // A custom widget is set up on its element when the element is mounted, for the record shown then.
    if (!!question.customWidget) return false;
    // A choice with elements: the questions of its panel keep their state under the old record.
    if (Array.isArray(question["choices"]) && question["choices"].some((item: any): boolean => !!item.hasElements)) return false;
    // A default is written into a record when its object is first built.
    return this.isValueEmpty(question.defaultValue) && !question.defaultValueExpression;
  }
  /* A survey event with a handler, among events: what a handler configures for the record an object
     was created for would stay with the object. A survey without an event is asked as one with a handler. */
  protected hasSurveyHandlers(events: Array<string>): boolean {
    const survey: any = this.survey;
    if (!survey) return false;
    return events.some((name: string): boolean => !survey[name] || !survey[name].isEmpty);
  }
  /* The visible position a move from code goes to while the objects of its page do not exist yet,
     and the move it belongs to: a move made from inside another one - an event handler - supersedes
     it. A failed read, a replaced source and dispose drop it: the current-record follower of the type
     that shows one record (createCurrentRecordFollower) takes it. */
  private pendingVisibleIndex: number = undefined;
  private visibleMoveId: number = 0;
  /* Shows the page that holds visibleIndex (the list's getPageOfVisibleIndex; a move from code, as
     showPageOfVisibleIndex is). Returns true only when this move completed and the caller has to
     select now: the page could not change (clamped to the page in force), or it changed without a
     rebuild that took the position. Returns false in every other case, and the caller then selects
     nothing: the rebuild of the new page took the position and selected itself; a read of the page
     is pending and the rebuild of its commit takes the position (takePendingVisibleIndex); the read
     failed, synchronously too - the page in force stays and the selection with it; the source was
     replaced or the question disposed during the move; or a newer move started during this one. */
  protected showVisibleIndex(visibleIndex: number): boolean {
    const id = ++this.visibleMoveId;
    this.pendingVisibleIndex = visibleIndex;
    const list = this.dataList;
    this.paging.pageIndex = list.getPageOfVisibleIndex(visibleIndex);
    if (id !== this.visibleMoveId) return false;
    // Taken by the rebuild, dropped by a failed read, a replaced source or dispose.
    if (this.pendingVisibleIndex === undefined) return false;
    if (list.hasPendingRead) return false;
    this.pendingVisibleIndex = undefined;
    return true;
  }
  /* The position is kept for the rebuild the caller runs next, on the same page or on the page a
     move it makes itself shows (the dynamic panel's add, and its rebuild that follows the current
     record to another page). A move that is under way is superseded. */
  protected keepPendingVisibleIndex(visibleIndex: number): void {
    this.visibleMoveId++;
    this.pendingVisibleIndex = visibleIndex;
  }
  protected hasPendingVisibleIndex(): boolean {
    return this.pendingVisibleIndex !== undefined;
  }
  protected peekPendingVisibleIndex(): number {
    return this.pendingVisibleIndex;
  }
  // The position a pending move went to, once; undefined when there is none.
  protected takePendingVisibleIndex(): number {
    const res = this.pendingVisibleIndex;
    this.pendingVisibleIndex = undefined;
    return res;
  }
  /* An operation a number asked for is refused: the record is on a page a source that pages itself
     has not loaded, and acting on any record the window does hold would act on the wrong one. It is
     reported the way a source error is (onDataSourceError), under the operation it refused. */
  protected reportRecordNotLoaded(operation: DataSourceMethod): void {
    this.reportOperationRefused(operation, "The record is not in the loaded page of the data source");
  }
  /* An operation the question refused before it changed anything, reported under that operation. No
     write was made, so none was rejected: a completion that waits for the pending writes keeps waiting. */
  protected reportOperationRefused(operation: DataSourceErrorOperation, reason: string): void {
    this.reportDataError(new Error(reason + "; the " + operation + " was not made."), operation);
  }
  // The assigned data source, read back from the list (assignedSource); nothing is created for it.
  protected getDataSource(): IDataSource {
    return !!this.dataListValue ? this.dataListValue.assignedSource : undefined;
  }
  /* While a source is assigned the list may read it synchronously and settle inside the swap: what
     waits for the settle (onDataSettled) runs once at the end, after the source's capabilities are
     applied. */
  private dataSourceAssignmentScope: Scope = new Scope();
  // The survey-data side of the swap. The question follows the call with its own refresh, also for
  // the same source.
  protected setDataSource(val: IDataSource): void {
    // A source assigned while another one is being assigned (an error handler of its first read) ends
    // inside the outer assignment: the outer one settles the data.
    this.dataSourceAssignmentScope.run((): void => this.setDataSourceCore(val));
    this.isDataSourceAssigned = !!this.getDataSource();
    this.onDataSettled();
  }
  private setDataSourceCore(val: IDataSource): void {
    const newValue = val || undefined;
    /* Another storage: the records layer 2 tracks and the states kept for them name records of the
       old one, and so do the current record, the position a move is going to and the held remove
       targets. Their followers drop them before the swap, whose first read may commit inside it. */
    if (newValue !== (!!this._dataList ? this._dataList.assignedSource : undefined)) {
      this.followRecordIndexEvent({ kind: "source" });
    }
    const list = this.dataList;
    if (list.assignedSource === newValue) {
      // Assigned again: the question claims an in-memory source written by position (DataSourceRecordList.assignSource).
      list.assignSource(newValue);
      this.onSourceCapabilitiesChanged();
      return;
    }
    const wasRemote = list.isRemote;
    /* The list resets its window and starts the first read. The two flags the questions need are
       already on it: isViewFrozenOnEdit (the membership of a view may not be re-decided by an edit
       made through one of the objects it materialized) is set when the list is created and holds for
       a remote source unchanged, and isReadThrough stays on but covers the question's own storage
       only. An assigned source is read, not read through, whatever its class - a local source
       included: the question is not told
       when the developer's array changes, so that change is seen after refreshDataSource() and
       not at once. The list reads through again after a detach. Because of the frozen membership,
       refreshView() on a source that pages has to be a refresh(): the server decides which records
       are in the window, so re-deciding the view means re-reading it (see
       RecordsPagingController.refreshView). */
    list.assignSource(newValue, (): void => {
      if (!!newValue && !wasRemote)this.clearValueInSurveyData();
    });
    if (!newValue) {
      this.restoreValueFromSurveyData();
    } else if (!list.isWindowCommitted) {
      this.showUnreadWindow();
    }
    this.onSourceCapabilitiesChanged();
  }
  /* The capabilities of the source just assigned decide whether the objects are editable and whether
     the add and remove buttons are shown: each type refreshes what it shows from them. */
  protected onSourceCapabilitiesChanged(): void { }
  /* The first read of an attached source is pending, or failed at once: the question shows the
     source's window, which is empty until a read commits, and not the records it held before - they
     belong to no storage any more, and an edit made on them would be dropped. A read that commits
     inside assignSource (a synchronous source) has already done this. */
  private showUnreadWindow(): void {
    this.storeLoadedRecords();
    this.rebuildFromDataList(false);
  }
  /* Attaching a source: the answer the question already holds leaves the survey hash before the
     first read. It is one ordinary value change - attaching is a developer action, not a page load -
     and it is the only way to keep a stale local answer, which nobody can see any more, out of the
     submitted data. The answer stays when another question that has no data source stores the same
     value name: it is that question's answer, and a detach shows it here again. */
  private clearValueInSurveyData(): void {
    if (!this.data || this.isValueEmpty(this.data.getValue(this.getValueName()))) return;
    if (this.isValueStoredByAnotherQuestion()) return;
    this.data.setValue(this.getValueName(), undefined, false, true, this.name);
  }
  private isValueStoredByAnotherQuestion(): boolean {
    if (!this.survey) return false;
    return this.getQuestionsSharingValue(this.getValueName()).some((question: IQuestion): boolean =>
      question !== this && !(question instanceof QuestionRecordsModel && question.isRemoteData));
  }
  /* Detaching: the window is dropped and the question reads the survey hash again. With an answer
     there the count follows its records. With none the question shows the authored count again: the
     type's count property kept it while the source was assigned (recordCount), and its records are
     stored, at least the minimum. It is read before the restore, which can follow the empty answer down (the matrix sets
     rowCount to its length). */
  private restoreValueFromSurveyData(): void {
    const names = this.getRecordCountNames();
    const authoredCount = !!names ? Math.max(this.getPropertyValue(names.count), this.getPropertyValue(names.minCount) || 0) : undefined;
    const value = !!this.data ? this.data.getValue(this.getValueName()) : undefined;
    this.updateValueFromSurvey(value);
    if (!!names && this.isValueEmpty(value)) {
      this.setRecordCountCore(authoredCount);
      this.storeRecordsToCount();
    }
  }
  // An error of the source: a write it rejected releases a completion that waits for the writes.
  private onSourceError(error: any, operation: DataSourceErrorOperation): void {
    if (!!this._dataWaits) {
      this._dataWaits.onSourceError(operation);
    }
    this.reportDataError(error, operation);
  }
  /* A rejected read leaves the short window and its focused item in place: the kept position goes,
     and so does the position a move went to - the current object stays the one of the window in
     force. */
  private reportDataError(error: any, operation: DataSourceErrorOperation): void {
    if (operation === "read") {
      this.followRecordIndexEvent({ kind: "readFailed" });
    }
    if (!!this.survey) {
      this.survey.dataSourceError(this, operation, error);
    }
  }
  // True while a page is asked for and not committed: read by the data source, or waiting for the pending
  // writes (updateIsDataLoading). The UI shows a loading state from it, and question.isReady is false for exactly as long.
  @property({ defaultValue: false, onSet: (val: boolean, q: QuestionRecordsModel): void => { q.updateIsReady(); } }) isDataLoading: boolean;
  /* A read is asked for and not committed yet: in flight (list.isLoading), or waiting in the queue behind the
     pending writes (list.hasPendingRead). The respondent waits for both, so both show as loading. */
  private updateIsDataLoading(): void {
    const list = this._dataList;
    const isLoading = !!list && (list.isLoading || list.hasPendingRead);
    const wasLoading = this.isDataLoading;
    // Before the renderers see the change: they make the records' body inert as it is set.
    if (isLoading && !wasLoading) {
      this.keepFocusForLoading();
    }
    this.isDataLoading = isLoading;
    if (!isLoading && wasLoading) {
      this.restoreFocusAfterLoading();
    }
  }
  /* While a page is read the renderers make the records' body inert and disable the buttons that move between
     records (Prev/Next, the tabs, the page dropdown, the sort bar): the browser takes the keyboard focus off the
     element the respondent works with - a column's sort button, Next - and leaves it on <body>. The element focused
     inside the question when the read starts is focused again after it. A read started from a popup of the records
     bar - the page list, a sort list, the sort dialog - starts with the focus in the popup, which gives it back to
     its button as it hides, while the read has disabled that button: the button is focused after the read. A
     dropdown's list is rendered inside the question, so the popup is asked first. */
  private focusAfterLoading: () => HTMLElement;
  private keepFocusForLoading(): void {
    const getOpener = !!this.recordsBarValue ? this.recordsBarValue.getFocusedPopupOpener() : undefined;
    if (!!getOpener) {
      this.focusAfterLoading = (): HTMLElement => this.getActionButton(getOpener());
      return;
    }
    const el = getFocusedElementInside(this.renderedId, this.getWrapperElement());
    if (!!el) {
      this.focusAfterLoading = (): HTMLElement => el;
    }
  }
  // Every renderer gives an action's root element its renderedId.
  private getActionButton(action: Action): HTMLElement {
    if (!action) return null;
    return findInsideRenderedElement("#" + CSS.escape(action.renderedId) + " button", this.renderedId, this.getWrapperElement());
  }
  /* Through the same timeout as focusItemAfterRead: the body has to be rendered without inert first. Only while
     the focus is on nothing: a remove's refill may have focused a row (focusItemAfterRead), or the respondent
     has moved on. A read that starts in between keeps the element for its own end. */
  private restoreFocusAfterLoading(): void {
    const getElement = this.focusAfterLoading;
    this.focusAfterLoading = undefined;
    if (!getElement) return;
    setTimeout(() => {
      if (this.isDisposed) return;
      if (this.isDataLoading) {
        if (!this.focusAfterLoading) {
          this.focusAfterLoading = getElement;
        }
        return;
      }
      const el = getElement();
      if (!el || !el.isConnected || !isFocusIdle() || !isInsideRenderedElement(el, this.renderedId, this.getWrapperElement())) return;
      el.focus(getFocusOptions(true));
    }, 10);
  }
  // True while a data source is assigned (dataSource). The renderers wrap the records in the loading
  // container only then: a question without a source renders as before.
  @property({ defaultValue: false }) isDataSourceAssigned: boolean;
  // The classes of the container that holds the records and, while a page is read, the loading overlay.
  public getRecordsContentCss(): string {
    return toCssClasses(this.cssClasses.recordsContent, this.isDataLoading && this.cssClasses.recordsContentLoading,
      this.isFirstDataLoading && this.cssClasses.recordsContentFirstLoading);
  }
  /* The first read of a source: no window is committed yet, so there is nothing to show under the overlay - the
     "no records" placeholders give way to it and the container keeps a height (recordsContentFirstLoading). A later
     read keeps what is shown: the overlay dims it, and on a fast answer nothing disappears or changes size.
     Only with a source assigned: without one there is no container and no overlay - the read of the question's
     own records may still wait for a write of the source just removed - and the placeholders stay. */
  protected get isFirstDataLoading(): boolean {
    const isAssigned = this.isDataSourceAssigned;
    const isLoading = this.isDataLoading;
    const list = this._dataList;
    return isAssigned && isLoading && !!list && !list.isWindowCommitted;
  }
  /* The text of the status region (role="status") the renderers keep next to the records while a source is
     assigned: "Loading..." while a page is read, empty otherwise. The region is there before the text, so a screen
     reader announces the change; the overlay itself is only a picture. */
  public get loadingStatusText(): string {
    return this.isDataLoading ? this.getLocalizationString("loadingData") : "";
  }
  /* Read by SurveyModel.getRunningAsyncOperations(). Is the model still waiting for this source? A
     page that has not arrived, a page that is about to be read again once the pending edits are
     acknowledged, and an edit that has not been acknowledged are all asynchronous operations the
     survey has started. */
  public get isDataSourceRunning(): boolean {
    const list = this._dataList;
    return !!list && list.isRemote && (list.isLoading || list.hasPendingRead || list.hasPendingWrites);
  }
  protected getIsQuestionReady(): boolean {
    return !this.isDataLoading && super.getIsQuestionReady();
  }
  /* A remote-backed question is excluded from the survey data: a page load never writes into the
     survey hash - it is not an answer - so an edit that did would leave the hash holding one page of
     a table nobody submitted. The records go to the source instead.
     Known limitation: expressions elsewhere in the survey that name this question ({matrix[0].col},
     {panel.length}) do not update on a remote edit. The {row.x} / {panel.x} contexts inside the
     objects and the question's own validation are unaffected - they read question.value, which is
     the window. */
  protected canSetValueToSurvey(): boolean {
    return !this.isRemoteData && super.canSetValueToSurvey();
  }
  /* The incoming direction of the same rule: while a source is attached, survey.data = ...,
     survey.setValue and mergeData do not reach the question. The survey hash may then hold a value
     the question does not show; that is the caller's doing. A setvalue or copyvalue trigger aimed at
     the question goes through the value setter instead, and setNewValue skips it. */
  public updateValueFromSurvey(newValue: any, clearData: boolean = false): void {
    if (this.isRemoteData || !clearData && !!this.parentQuestion && this.isAbsentValueIgnored(newValue)) return;
    // Always an assignment from outside, also when it runs inside one of the question's own.
    const update = (): void => this.ownAssignmentKindScope.run(false, (): void => { super.updateValueFromSurvey(newValue, clearData); });
    // survey.clear() and survey.data = null clear the value, as clearValue() does.
    if (clearData && Helpers.isValueEmpty(newValue)) {
      this.clearingValueScope.run(update);
    } else {
      update();
    }
  }
  public updateFromSurvey(data: ISurveyData, clearData: boolean = false): void {
    const val = data.getValue(this.getValueName());
    // The survey never got these records: data that does not name the question says nothing about them.
    if (this.areRecordsUnsent && !clearData && (val === undefined || val === null) && !this.isEditingSurveyElement) {
      this.initCommentFromSurvey();
    } else {
      super.updateFromSurvey(data, clearData);
    }
  }
  /* The list side of an assignment is the begin/end pair below: every assignment of the value passes
     through here. The subclasses do their own work in two hooks - inside the list-side pair
     (onRecordsValueStored) and after it (onRecordsValueAssigned) - and update isAnswered there, after
     that work: the value is stored with updateIsAnswered = false, whatever the caller passed. */
  protected setQuestionValue(newValue: any, updateIsAnswered: boolean = true): void {
    this.runOneDataWrite((): void => this.runRecordsOperation(this.valueAssignmentScope, (): void => this.setQuestionValueCore(newValue)));
  }
  protected setValueCore(newValue: any): void {
    this.runOneDataWrite((): void => super.setValueCore(newValue));
  }
  // The objects follow the assignment inside it: their condition runs owe the expression-field pass (runOwedExpressionFields).
  private valueAssignmentScope: Scope = new Scope();
  protected isAssigningRecordsOfChildren(): boolean {
    return this.valueAssignmentScope.isActive;
  }
  private setQuestionValueCore(newValue: any): void {
    const oldRecords = copyRecords(this.getStoredRecords());
    // survey.setValue ran the records' Changing before it stored the value (onSurveyValueChanging).
    if (!this.isUpdatingValueFromSurvey) newValue = this.fireAssignedRecordsChanging(oldRecords, newValue);
    if (!this.isAssigningOwnValue) {
      this.outsideValueAssignmentCount++;
    }
    const reset = this.getValueReset(newValue);
    const assignment = this.beginValueAssignment(newValue, oldRecords);
    const count = this.recordCount;
    super.setQuestionValue(newValue, false);
    this.areRecordsUnsent = !this.data && this.getStoredRecordCount() > 0;
    // Compared as the survey compares before it stores (isDataValueEqual): a value that differs only in case or spaces is stored.
    if (!this.isAssigningOwnValue && !isDataValueEqual(oldRecords, newValue))this.recordsSourceValue?.onArrayAssigned();
    this.onRecordsValueStored(reset);
    // A list write that leaves the count as it is: the type's operation moved the count and the objects itself.
    const isCountKept = this.isAssigningOwnValue && this.recordCount === count;
    this.endValueAssignment(assignment, oldRecords);
    if (!this.isAssigningOwnValue) {
      this.markBuildStoreChanged();
      this.followRecordIndexEvent({ kind: "valueAssigned", oldRecords: asRecords(oldRecords), newRecords: asRecords(this.getStoredRecords()) });
    }
    this.onRecordsValueAssigned(oldRecords, reset, isCountKept);
    this.fireAssignedRecordsEvents(false, oldRecords, this.getStoredRecords());
  }
  /* An assignment from code - not the question's own, not survey.data = or a load - fires the record's events of each
     record at the same index before and after that has an object (fireRecordChanges). Returns whether a Changing
     handler changed a value. */
  public onSurveyValueChanging(newValue: any): any {
    return this.isRemoteData ? newValue : this.fireAssignedRecordsChanging(copyRecords(this.getStoredRecords()), newValue);
  }
  // A Changing handler edits a copy, which is returned; the caller's value stays as it was.
  private fireAssignedRecordsChanging(oldRecords: any, newValue: any): any {
    if (!this.canFireAssignedRecordsEvents(true)) return newValue;
    const changing = copyPlainRecords(newValue);
    return this.fireAssignedRecordsEvents(true, oldRecords, changing) ? changing : newValue;
  }
  private canFireAssignedRecordsEvents(isChanging: boolean): boolean {
    return !this.isAssigningOwnValue && this.hasRecordEventHandler(isChanging) && !this.survey?.isSettingData() && !this.isValueWrittenByOther();
  }
  // A question sharing the value writes it: its write announced the change, the others take it as it is - no loop between them.
  private isValueWrittenByOther(): boolean {
    return !!this.survey && this.getQuestionsSharingValue(this.getValueName()).some((question: IQuestion): boolean =>
      question !== this && !!(<QuestionRecordsModel><any>question).dataWriteScope?.isActive);
  }
  private fireAssignedRecordsEvents(isChanging: boolean, oldRecords: any, newRecords: any): boolean {
    if (!this.canFireAssignedRecordsEvents(isChanging)) return false;
    let isChanged = false;
    this.forEachItem((item: QuestionRecordItem, position: number): void => {
      const index = this.getRecordIndexAtCreatedPosition(position);
      const oldRecord = index > -1 ? this.recordsSource["readRecordInAnswer"](oldRecords, index) : undefined;
      const newRecord = this.recordsSource["readRecordInAnswer"](newRecords, index);
      if (oldRecord !== undefined && newRecord !== undefined) {
        isChanged = this.fireRecordChanges(isChanging, item, oldRecord, newRecord) || isChanged;
      }
    });
    return isChanged;
  }
  /* The list side of a value assignment. Every assignment of the question's value - by the survey,
     a trigger, a default value or one of its own objects - passes through its setQuestionValue, which
     calls beginValueAssignment before it stores the value and endValueAssignment after. The list
     reads the records through the value, so it sees them at once, but the views it cached over them
     it cannot: they are dropped. Three kinds of assignment:
     - The question's own (isAssigningOwnValue: the list's writes, the values its new objects write
       back): the view keeps its membership. Records that appeared join it and records that are gone
       leave it; no other record is decided again.
     - One from outside while one of the question's own writes is open (isOwnWriteOpen): owed. It is
       followed once that write has ended (followOwedAssignment), which decides the view again then.
     - Any other one from outside decides the view again at once: the created indexes are taken
       before it and compared after it, and the objects are rebuilt when it changed which records
       have one.
     Begin also reads whether an assignment from outside is a sibling's in-place write
     (isInPlaceWriteOfSibling), and the answer travels with it - also when it is owed - to
     decideViewAgain.
     Begin answers nothing for the first two and allocates nothing. The list is not created for any
     of this.
     The state is handed back in by setQuestionValue, never kept in a field: an assignment made from
     inside another one - a valueChangedCallback that writes through the list - runs both halves of
     its own in between. */
  private beginValueAssignment(newValue: any, oldRecords: any): IDataSourceValueAssignment {
    if (this.isAssigningOwnValue) return undefined;
    if (this.isOwnWriteOpen) {
      this.oweOutsideAssignment(newValue, oldRecords, this.isInPlaceWriteOfSibling(newValue, oldRecords));
      return undefined;
    }
    const list = this._dataList;
    if (!list) return undefined;
    return { created: list.hasView ? list.getCreatedIndexes() : undefined, isUpdatedInPlace: this.isInPlaceWriteOfSibling(newValue, oldRecords) };
  }
  /* oldRecords: the question's copy of the value it replaced. The new records are read here and not
     passed in: the rebuild of a changed membership can write the value. */
  private endValueAssignment(assignment: IDataSourceValueAssignment, oldRecords: any): void {
    const list = this._dataList;
    if (!list) return;
    if (!assignment) {
      // A write of the list maintains the membership itself, record by record.
      if (list.isWriting) {
        this.syncPagingState();
      } else {
        this.followRecordCountChange();
      }
      return;
    }
    this.decideViewAgain(assignment.created, oldRecords, this.isTouchedSetDropped(), true, assignment.isUpdatedInPlace);
  }
  /* The view is decided again over the records as they are now, and the objects follow: created and
     oldRecords are what the view and the value were before the assignment (see
     IDataSourceValueAssignment). The records the respondent touched keep their places: the list
     gets the remap of the assignment, built once and only when there are touched records, and the
     edited set follows the same remap. areRecordsReplaced: false for a change that replaced no record
     (the row titles of the fixed matrix) - the edited set stays and a pending page move is kept.
     isUpdatedInPlace: a sibling's write that updated records in place (isInPlaceWriteOfSibling). It
     replaced no record either, and every record stays where it was: the remap is the identity, so the
     objects keep their records, the page is not stale, and the objects take the new values from the
     records as they do after a write of their own sibling. Guessed from the content instead, a write
     that changed many records of the page could not be placed and the page was rebuilt - and the new
     objects computed and wrote again, which reached the next sibling. Still checked against the record
     count: an owed assignment is followed after the question's own write, which may have changed it. */
  protected decideViewAgain(created: Array<number>, oldRecords: any, isTouchedSetDropped: boolean, areRecordsReplaced: boolean = true,
    isUpdatedInPlace: boolean = false): void {
    const hiddenAnswers = this.hiddenAnswers.takeHiddenAnswerFlags(oldRecords);
    this.decideViewAgainCore(created, oldRecords, isTouchedSetDropped, areRecordsReplaced, isUpdatedInPlace);
    if (!!hiddenAnswers) {
      this.hiddenAnswers.clearAnswersHiddenInNewObjects(hiddenAnswers);
    }
  }
  private decideViewAgainCore(created: Array<number>, oldRecords: any, isTouchedSetDropped: boolean, areRecordsReplaced: boolean,
    isUpdatedInPlace: boolean): void {
    const isInPlace = isUpdatedInPlace && Array.isArray(oldRecords) && oldRecords.length === this.getStoredRecordCount();
    if (isInPlace) areRecordsReplaced = false;
    const list = this._dataList;
    let remap: (index: number) => number = undefined;
    if (!isTouchedSetDropped && list.hasTouchedRecords) {
      remap = isInPlace ? (index: number): number => index : this.createAssignmentRemap(oldRecords, this.getStoredRecords());
    }
    list.invalidateViews(remap, !!created ? created : undefined);
    this.syncPagingState();
    /* An assignment that replaced records - not a sibling's in-place write, which moved none: the
       held remove targets go, and under paging in memory the edited set, the nested states and the
       records the objects were built for follow the records they name across the insert, remove or
       move the assignment made (RecordsPageValidation.onRecordsReplaced), and a move that waits for
       its validators is dropped. It runs before any rebuild: a rebuild keeps the nested states of the
       objects it replaces under the records they were built for, and the new objects read them under
       their own. */
    if (areRecordsReplaced) {
      this.followRecordIndexEvent({ kind: "assignment", oldRecords: asRecords(oldRecords), newRecords: asRecords(this.getStoredRecords()),
        getRemap: (): RecordRemap => remap || (remap = this.createAssignmentRemap(oldRecords, this.getStoredRecords())) });
    }
    const isMembershipChanged = created === null
      ? list.hasView && this.isPageStale()
      : !!created && !Helpers.isTwoValueEquals(created, list.getCreatedIndexes());
    /* The objects of the records that stay keep their state, as without paging; they take the assigned
       records afterwards (updateItemsFromRecords). */
    this.runKeepingItems("assignment", (): void => {
      if (isMembershipChanged) {
        /* The page is a slice of the visible records, and the assigned records have no flags yet: they
           are decided before the page is read, as a rebuild decides them. Otherwise objects are appended
           for a page the held run then finds stale, and the page is built twice. An own write needs no
           decision here: the condition run that follows it decides the flags. */
        this.decideRecordsVisibility();
        this.followRecordsWithObjects((recordIndex: number): void => { this.appendItemForRecord(recordIndex, true); });
      }
      if (!this.isPagedByList) return;
      // The page is rebuilt when it names other records than its objects hold now - unless the type
      // takes in a record that landed at the end of the page without one (followRecordAppendedToPage).
      if (this.isPageStale() && !this.followRecordAppendedToPage()) {
        this.rebuildFromDataList(false);
      }
    });
  }
  /* An assignment from outside under in-memory paging left the objects one record short of the page:
     the type appends an object for it and returns true, or returns false and the page is rebuilt. The
     default rebuilds. */
  protected followRecordAppendedToPage(): boolean {
    return false;
  }
  /* A reload - survey.data =, setData, mergeData, survey.clear(), each of which assigns under the
     survey's data pass - and clearValue() start over: the records the respondent touched are decided
     again like every other record. */
  private isTouchedSetDropped(): boolean {
    return this.clearingValueScope.isActive || !!this.survey && this.survey.isSettingData();
  }
  /* Where each record of an assignment from outside went: the new index of an old record, -1 for a
     removed one, undefined for one it cannot place. The own source answers for the answer's shape; the
     list adds its keyField. Not asked for a sibling's in-place write: its records did not move
     (decideViewAgain). */
  private createAssignmentRemap(oldRecords: any, newRecords: any): (index: number) => number {
    return this.recordsSource["createAnswerAssignmentRemap"](oldRecords, newRecords, this._dataList?.keyField);
  }
  // The values the objects' setValueExpression and resetValueIf compute are not edits (runComputedWrites).
  public runTriggers(name: string, value: any, keys?: any): void {
    this.runOneDataWrite((): void => {
      // The question's own triggers do not run on its own write, as they do not inside its setNewValue (Question.runTriggers).
      if (!this.owedWriteScope.isActive) super.runTriggers(name, value, keys);
      this.runComputedWrites((): void => { this.runTriggersInObjects(name, value, keys); });
    });
  }
  /* The question tells its data (the survey, or the record item that holds it) about its value once per operation:
     an assignment of the value and a trigger walk. Each of them can write the value many times - the objects
     normalize and write their records back, every setValueExpression of a walk writes one - and every write to the
     survey is a conditions cycle with the triggers, onValueChanging, onValueChanged and auto-advance. Inside the
     operation a write is owed; when the outermost one ends, however it ends, the question writes the value it holds
     then, through the same path (setValueToData). Meanwhile expressions read the question, not the survey's hash
     (SurveyValueGetterContext), so only a read of the hash - survey.getValue, survey.data, a record field no question
     answers - sees the value from before the operation. A value another question shares is written at once: that
     question follows the survey.
     The conditions walk (runCondition) writes at once: a write inside the survey's pass starts no cycle of its own,
     and the item handlers it fires (onMatrixCellValueChanged) may read the survey's value and assign it back.
     A write that clears an answered question of an object goes at once too (answerClearScope) when the survey
     validates on it (isValidatedOnValueChange): the survey checks that question for required, and only that question
     of the object, while it writes. */
  private dataWriteScope: Scope = new Scope();
  private owedWriteScope: Scope = new Scope();
  private answerClearScope: ValueScope<boolean> = new ValueScope<boolean>(false);
  private owedDataWrite: { isOnExpression: boolean } = undefined;
  private runOneDataWrite(func: () => void): void {
    try {
      this.dataWriteScope.run(func);
    } finally {
      if (!this.dataWriteScope.isActive)this.writeOwedValueToData();
    }
  }
  /* A build whose objects write (a nested container's rows) and its store reach the survey as one write: the store's,
     or, when it writes nothing, the one owed after it. Inside an enclosing one write, that one writes. */
  protected runBuildInOneDataWrite(build: () => void, store: () => void): boolean {
    if (this.dataWriteScope.isActive) { build(); return this.runBuildStore(store); }
    try {
      this.dataWriteScope.run(build);
      return this.runBuildStore((): void => { store(); this.writeOwedValueToData(); });
    } finally { this.writeOwedValueToData(); }
  }
  /* The first render of an object outside a build - a tab or a carousel panel selected, a row's detail panel
     shown - writes what its nested containers compute (their defaults, rows and panels) one by one: the survey
     gets them as one write, one conditions pass, also when the render throws. They are defaults, as the
     writes of new objects are (writeItemRecord): a source gets them with the record's next update. A
     handler the render runs that assigns the question from the survey's hash (survey.getValue) would drop
     the writes still owed: with such handlers the render writes as it goes. */
  private firstRenderScope: Scope = new Scope();
  protected runFirstRenderInOneWrite(func: () => void): void {
    if (this.isDesignMode || this.hasSurveyHandlers(firstRenderEvents)) {
      func();
    } else {
      this.firstRenderScope.run((): void => this.runOneDataWrite(func));
    }
  }
  protected setValueToData(newValue: any): void {
    if (!this.dataWriteScope.isActive || this.answerClearScope.value || this.isValueSharedInSurvey()) {
      // The value carries every write owed before it.
      if (this.dataWriteScope.isActive)this.owedDataWrite = undefined;
      super.setValueToData(newValue);
      return;
    }
    // A write a setValueExpression, a resetValueIf or a default value expression made: the survey tells its handlers
    // (options.reason) when every owed write was one.
    const isOnExpression = this.isSurveySettingValueOnExpression();
    this.owedDataWrite = { isOnExpression: isOnExpression && (!this.owedDataWrite || this.owedDataWrite.isOnExpression) };
  }
  /* The survey validates this question when its value is written (SurveyModel.validateOnValueChanging and
     validateQuestionOnValueChanged): in the checkErrorsMode that check on a value change, or while it shows errors. */
  private isValidatedOnValueChange(): boolean {
    const survey = this.validationCallbacks;
    if (!survey) return false;
    return survey.isValidateOnValueChanged || survey.isValidateOnValueChanging || this.getAllErrors().length > 0;
  }
  private writeOwedValueToData(): void {
    const owed = this.owedDataWrite;
    if (!owed) return;
    this.owedDataWrite = undefined;
    if (this.isDisposed || !this.data || !this.canSetValueToSurvey()) return;
    this.owedWriteScope.run((): void => {
      if (!owed.isOnExpression) {
        super.setValueToData(this.valueForSurvey);
        return;
      }
      this.startSetValueOnExpression();
      try {
        super.setValueToData(this.valueForSurvey);
      } finally {
        this.finishSetValueOnExpression();
      }
    });
  }
  private isValueSharedInSurvey(): boolean {
    return !!this.survey && this.getQuestionsSharingValue(this.getValueName()).some((question: IQuestion): boolean => question !== this);
  }
  private isSurveySettingValueOnExpression(): boolean {
    const survey: any = this.survey;
    return !!survey && survey.isSettingValueOnExpression === true;
  }
  // Forwards triggers to the questions of its rows or panels, so the survey always walks it
  public canRunTriggers(): boolean {
    return true;
  }
  protected abstract runTriggersInObjects(name: string, value: any, keys: any): void;
  /* A write of a record by one of its questions. A question the respondent answers (hasInput) touches
     the record - and so does code that assigns it, setValueExpression and a trigger included: the
     write does not say where it came from. A value an expression computes does not, or every record
     with an expression would be touched by its first recalculation. */
  protected markRecordTouchedBy(recordIndex: number, question: Question): void {
    if (!question || !question.hasInput) return;
    this.dataList.markRecordTouched(recordIndex);
  }
  // The question of an object - a cell, a detail or panel question - that writes a record field: a
  // field is a value name, or its comment key.
  protected getRecordFieldQuestion(item: QuestionRecordItem, field: string): Question {
    if (!item || !field) return undefined;
    const name = Helpers.getNameOfCommentKey(field) ?? field;
    return item.getQuestionsByValueName(name)[0] || undefined;
  }
  // The question's add: the records it inserts are touched as they enter the list. Nothing is created
  // for it: without a list there is no view to keep them in.
  protected runRecordAdd<T>(func: () => T): T {
    const list = this.dataListValue;
    return this.runAddOperation((): T => !!list ? list.runAddScope(func) : func());
  }
  // A type's whole add - the insert, the objects that follow it and the values they write back: the
  // expression-field pass waits for its end (runOwedExpressionFields).
  protected runAddOperation<T>(func: () => T): T {
    return this.runRecordsOperation(this.recordAddScope, func);
  }
  private recordAddScope: Scope = new Scope();
  /* Writes that only show the records a data source holds: the values the objects compute while they are
     built go with a record's next update (DataSourceRecordList.runShowingRecords). Nothing is created for it:
     without a list there is nothing to send. */
  protected runShowingRecords<T>(func: () => T): T {
    const list = this.dataListValue;
    return !!list ? list.runShowingRecords(func) : func();
  }
  /* The records were replaced by a change of what defines them - the rows of the fixed matrix - and
     the question knows where each one went: the remap gives the new index of an old record, -1 for
     one that is gone. The edited set, the states kept for nested paged questions and the record
     indexes the question keeps besides them follow ("redefined"), and the list decides its views again
     over the new records - a touched record follows the remap, a removed one leaves the touched set -
     and the page state follows. Nothing is created for it, and the remap is asked for once, only when
     something keeps record indexes. */
  protected followRemappedRecords(createRemap: () => ((index: number) => number)): void {
    const getRemap = createLazyRemap(createRemap);
    this.followRecordIndexEvent({ kind: "redefined", getRemap: getRemap });
    const list = this._dataList;
    if (!list) return;
    list.invalidateViews(list.hasTouchedRecords ? getRemap() : undefined);
    this.syncPagingState();
  }
  /* The value is stored and the list-side pair is still open: the count follows it, as the records source pads up to it -
     the value's length, at least the minimum; a reset value takes the authored count; a count expression keeps its own.
     A data load brings the expression's inputs with the value: the count follows the value, and the load's conditions
     pass runs the expression over the loaded data (SurveyModel.setDataCore). */
  protected onRecordsValueStored(reset?: RecordsValueReset, assignedCount?: number): void {
    if (!this.canCountFollowValue()) return;
    const names = this.getRecordCountNames();
    const isExpressionCount = this.hasRecordCountExpression && !this.survey?.isSettingData();
    const count = isExpressionCount ? this.recordCount : !!reset ? this.authoredRecordCount :
      Math.max(assignedCount ?? this.getStoredRecordCount(), this.getPropertyValue(names.minCount));
    // In design mode a value grows the authored count and never lowers it.
    this.setRecordCountProperty(this.isDesignMode ? Math.max(count, this.recordCount) : count);
  }
  /* At load and when attached, and in a record pushed into an object, a question that stores no records takes no
     absent value: only an assignment of the question's own value empties the count. */
  /* Joining a survey that holds no value is no assignment: the question keeps its count and the records it got without a
     survey. The records of the survey it left are read again, as any question's value. A renamed value is read. */
  protected initDataFromSurvey(): void {
    const val = !!this.data ? this.data.getValue(this.getValueName()) : undefined;
    if (!this.data || val !== undefined && val !== null || this.isLoadingFromJson || this.valueNameChangeScope.isActive ||
      this.getStoredRecordCount() > 0 && !this.areRecordsUnsent) return super.initDataFromSurvey();
    this.initCommentFromSurvey();
  }
  /* The question got its records - a count or a value set from code - before it joined a survey. The survey gets them when
     the question is first rendered, or shown after that: it is registered by then, and its events and the validation find it. */
  private areRecordsUnsent: boolean = false;
  private unsentRecordsScope: Scope = new Scope();
  public updateValueOnShown(): void {
    super.updateValueOnShown();
    this.sendUnsentRecords();
  }
  private sendUnsentRecords(): void {
    if (!this.areRecordsUnsent || !this.data || !this.canStoreRecordsToCount() || this.isClearValueOnHidden && !this.isVisibleInSurvey) return;
    this.areRecordsUnsent = false;
    this.unsentRecordsScope.run((): void => this.runAsDefaultValueChange((): void => this.setValueToData(this.valueForSurvey)));
  }
  // The unsent records are no answer of the respondent: as a text update, their write does not advance the survey.
  protected getDataLocNotification(): any {
    return this.unsentRecordsScope.isActive ? "text" : super.getDataLocNotification();
  }
  private valueNameChangeScope: Scope = new Scope();
  protected onValueNameChanged(oldValue: string): void {
    this.valueNameChangeScope.run((): void => super.onValueNameChanged(oldValue));
  }
  /* An empty value equal to the stored one changes a count the value doesn't hold: an empty array gives the minimum, an
     absent value the authored count. The survey holds no value for the unsent records: an empty one clears them. */
  public isEqualSurveyValueChange(newValue: any): boolean {
    if (this.areRecordsUnsent && !!this.data && this.isValueEmpty(newValue)) return true;
    const names = this.getRecordCountNames();
    if (!names || !this.isValueEmpty(newValue) || this.hasRecordCountExpression || this.isDesignMode || !this.canCountFollowValue() ||
      this.getStoredRecordCount() > 0) return false;
    return this.recordCount !== (Array.isArray(newValue) ? this.getPropertyValue(names.minCount) : this.authoredRecordCount);
  }
  protected isNewValueEqualsToValue(newValue: any): boolean {
    return super.isNewValueEqualsToValue(newValue) && !this.isEqualSurveyValueChange(newValue);
  }
  private isAbsentValueIgnored(value: any): boolean {
    return (value === undefined || value === null) && this.getStoredRecordCount() === 0;
  }
  /* An array type's own writes, its count setter and a remote window leave the count alone. A list write counts; an
     assignment from outside made inside an own write is owed, and its follow-up counts (followOwedAssignment). */
  protected canCountFollowValue(): boolean {
    return !!this.getRecordCountNames() && !this.isRemoteData && !this.isWritingRecords &&
      (!this.isOwnWriteOpen || this.isAssigningOwnValue && !this.recordCountScope.isActive);
  }
  /* The list-side pair is closed. oldRecords: a copy of the value the assignment replaced. reset: the value was reset
     (RecordsValueReset), not assigned. The objects follow the count by position, built anew for a cleared value, and the
     padded records are stored. isShownUnknown: the objects may show other records than oldRecords (followOutsideAssignment). */
  protected onRecordsValueAssigned(oldRecords: any, reset?: RecordsValueReset, isCountKept: boolean = false, isShownUnknown: boolean = false): void {
    if (!isCountKept && this.canCountFollowValue()) {
      /* A clear creates and stores the authored records, unless the question is hidden; an assignment and an absent value
         store the padded ones only when they hold something (a default, a computed field): empty ones leave the value empty. */
      const isCreated = reset === "cleared" && this.isVisibleInSurvey;
      this.followCountWithObjects(isCreated, !!reset, (index: number): boolean => isShownUnknown || this.isAssignedRecordChanged(oldRecords, index));
      if (isCreated || reset !== "cleared" && (this.getStoredRecordCount() > 0 || this.hasPaddedRecordContent()))this.storeRecordsToCount();
    }
    this.updateItemsFromRecords(oldRecords);
  }
  protected followCountWithObjects(isRebuilt: boolean, isReset?: boolean, isRecordChanged?: (recordIndex: number) => boolean): void { }
  // A position the old value did not hold showed a created record, as one the new value does not hold shows.
  private isAssignedRecordChanged(oldRecords: any, recordIndex: number): boolean {
    return QuestionRecordsModel.isRecordChanged(this.getAssignedRecord(oldRecords, recordIndex), this.getAssignedRecord(this.getStoredRecords(), recordIndex));
  }
  // An empty value padded to the minimum with records that hold nothing stays empty, as the matrix's has.
  private hasPaddedRecordContent(): boolean {
    for (let i = this.getStoredRecordCount(); i < this.recordCount; i++) {
      const record = this.getListRecordAt(i);
      if (!this.isValueEmpty(record) || !!this.getItem(i)?.getUnstoredFields(record || {})) return true;
    }
    return false;
  }
  /* The question is writing its records itself - a record on behalf of one of its objects, or what
     its objects hold: the assignment that write makes does not push the records back into the objects
     (updateItemsFromRecords). The scopes nest: one write can run inside another, from a callback. */
  private recordWritesScope: Scope = new Scope();
  protected get isWritingRecords(): boolean {
    return this.recordWritesScope.isActive;
  }
  protected writeRecords<T>(func: () => T): T {
    return this.runOwnRecordsChange((): T => {
      try {
        return this.recordWritesScope.run(func);
      } finally {
        if (!this.recordWritesScope.isActive)this.disposeItemsLeftByWrites();
      }
    });
  }
  /* A change the question makes to its own value or records - writeRecords, the dynamic panel's
     internal value change - suppresses part of the follow-up of an assignment: the count or the
     objects do not follow the value meanwhile. User code runs inside such a change (onValueChanged
     of the question's own write, onDynamicPanelRemoved), and an assignment it makes from outside -
     survey.setValue, a bound question, a trigger - is stored but would not be followed. A write of the
     list is such a write too, also one the question makes outside a change of its own (the matrix's
     add, remove and move): the list's views are its own until the write ends. The assignment is owed
     when it is stored, and it is followed once, when the last open change and the outermost write of
     the list have both ended - also when they end with an exception: the assignment is the last
     write and wins. The steps of the operation that come after the change see the count and the
     objects of the assigned value; one that would write its own record into it checks
     outsideAssignmentCount. */
  private ownRecordsChangeScope: Scope = new Scope();
  private owedAssignment: IDataSourceValueAssignment = undefined;
  private outsideAssignmentCountValue: number = 0;
  protected get outsideAssignmentCount(): number {
    return this.outsideAssignmentCountValue;
  }
  protected runOwnRecordsChange<T>(func: () => T): T {
    try {
      return this.ownRecordsChangeScope.run(func);
    } finally {
      if (!this.ownRecordsChangeScope.isActive && !!this.owedAssignment && !(!!this._dataList && this._dataList.isWriteOpen)) {
        this.followOwedAssignment();
      }
      this.runOwedExpressionFields();
    }
  }
  private get isOwnWriteOpen(): boolean {
    return this.ownRecordsChangeScope.isActive || !!this._dataList && this._dataList.isWriteOpen;
  }
  /* Owed before the value is stored: a handler that throws after storing it still leaves it owed. The
     view and the records before the first owed assignment are what the follow-up compares with.
     isUpdatedInPlace: the assignment is a sibling's in-place write (isInPlaceWriteOfSibling). The owed
     follow-up keeps the objects only while every assignment it stands for is one: an assignment from
     outside merged into it makes the follow-up place the records by their content. */
  private oweOutsideAssignment(newValue: any, oldRecords: any, isUpdatedInPlace: boolean): void {
    const owed = this.owedAssignment;
    const last = { reset: this.getValueReset(newValue), count: Array.isArray(newValue) ? newValue.length : 0 };
    if (isDataValueEqual(this.getStoredRecords(), newValue)) return;
    const isTouchedSetDropped = this.isTouchedSetDropped();
    if (!!owed) {
      owed.isTouchedSetDropped = owed.isTouchedSetDropped || isTouchedSetDropped;
      owed.isUpdatedInPlace = owed.isUpdatedInPlace && isUpdatedInPlace;
      Object.assign(owed, last);
      return;
    }
    const list = this._dataList;
    const canReadView = !!list && !list.isWriting;
    this.owedAssignment = Object.assign({ created: !canReadView ? null : list.hasView ? list.getCreatedIndexes() : undefined, oldRecords: oldRecords,
      isTouchedSetDropped: isTouchedSetDropped, isUpdatedInPlace: isUpdatedInPlace }, last);
  }
  // The outermost write of the list has ended (IDataSourceRecordListOwner.onWriteEnded).
  private onListWriteEnded(): void {
    if (!this.ownRecordsChangeScope.isActive && !!this.owedAssignment)this.followOwedAssignment();
    this.runHeldItemsCondition();
    this.runOwedExpressionFields();
  }
  /* An insert, a removal or a move of the list stores the value before the objects follow it: an
     in-memory source stores it inside the push, and the list notifies the owner after the push. Under
     a view - paging, a sort, a filter - a row or a panel addresses its record by its position until
     then, so the conditions that storing runs would have the objects compute values and write them
     into the records those positions held before. The objects' part of such a run waits until the
     objects have followed the write: when the list's write ends (onListWriteEnded), or - for a removal,
     whose page is refilled after the write, and a count change, whose objects follow it afterwards -
     when that operation ends (runObjectsFollowingWrite). Without a view a position is the record
     index, so nothing is held. */
  private structuralStoreScope: Scope = new Scope();
  private followingWriteScope: Scope = new Scope();
  private heldItemsCondition: { properties: HashTable<any> };
  private storeListRecords(records: Array<any>, operations: Array<DataSourceMethod>): void {
    const isStructural = this.hasDataListView && (operations || []).some((operation: DataSourceMethod): boolean => operation !== "update");
    const store = (): void => this.setListRecords(records, operations);
    if (isStructural) {
      this.runRecordsOperation(this.structuralStoreScope, store);
    } else {
      store();
    }
  }
  /* A build walks its objects' conditions before it stores what they wrote; the store's survey pass walks
     them again. runBuildStore returns whether such a walk of all built objects ran inside the store
     (onBuiltItemsWalked, per call: a build nested in that pass has its own); runConditionAfterBuild then
     skips the run after the build, unless an expression may read element state: the keyed pass skips
     such a condition (its names did not change), and the run after the build keeps what it computes. */
  private buildStoreScope: ValueScope<{ isItemsWalked: boolean, isChanged: boolean }> = new ValueScope<{ isItemsWalked: boolean, isChanged: boolean }>();
  protected runBuildStore(store: () => void): boolean {
    const state = { isItemsWalked: false, isChanged: false };
    this.buildStoreScope.run(state, store);
    return state.isItemsWalked && !state.isChanged;
  }
  protected onBuiltItemsWalked(): void {
    const state = this.buildStoreScope.value;
    if (!!state) state.isItemsWalked = true;
  }
  /* A handler of the store's events assigned the value or made the question create an object: what the
     objects compute in a walk inside that assignment is dropped with its writes, so no walk inside the
     store counts any more and the run after the build stays. */
  protected markBuildStoreChanged(): void {
    const state = this.buildStoreScope.value;
    if (!!state) state.isChanged = true;
  }
  protected runConditionAfterBuild(isItemsWalked: boolean, run: () => void): void {
    if (isItemsWalked && !this.hasExpressionCallingElementReader()) return;
    run();
  }
  protected runConditionCore(properties: HashTable<any>): void {
    super.runConditionCore(properties);
    if (this.structuralStoreScope.isActive || this.objectsAppendScope.isActive) {
      this.heldItemsCondition = { properties: properties };
    } else {
      this.runItemsCondition(properties);
    }
  }
  protected runObjectsFollowingWrite(func: () => void): void {
    let isFollowed = false;
    try {
      this.followingWriteScope.run((): void => {
        func();
        isFollowed = true;
      });
    } finally {
      // A write that threw (a handler's error) left the objects where they were: a held run would
      // have them write into the records their positions held before, so it is dropped.
      if (!isFollowed && !this.followingWriteScope.isActive)this.heldItemsCondition = undefined;
      this.runHeldItemsCondition();
      this.runOwedExpressionFields();
    }
  }
  /* The objects are appended for the records of the page that have none (followRecordsWithObjects).
     The objects' conditions wait until the last one exists: the page names records the objects do
     not hold yet, so a run in between - a new object computes a value and writes it, the write runs
     the conditions, and a flag the records decide changes - would find the page stale and rebuild it
     under the loop, which then appends past the page. The held run runs the conditions of every
     object once they all exist. An append that threw drops it: the objects appended before ran their
     own conditions while they were built, and a run here would call the handlers again while the
     error unwinds. The next condition run completes the page. */
  private objectsAppendScope: Scope = new Scope();
  private runObjectsAppend(func: () => void): void {
    let isAppended = false;
    try {
      this.objectsAppendScope.run((): void => {
        func();
        isAppended = true;
      });
    } finally {
      // Inside a write the objects follow (runObjectsFollowingWrite), that write runs the held run.
      if (!isAppended && !this.followingWriteScope.isActive)this.heldItemsCondition = undefined;
      this.runHeldItemsCondition();
      this.runOwedExpressionFields();
    }
  }
  /* An object's write during the held run can change how many records are stored - a padded record
     it fills in. The run that write makes skips the object that is still computing, so a record count
     that object read before is stale: the objects compute once more when the count changed. */
  private runHeldItemsCondition(): void {
    if (this.followingWriteScope.isActive || this.objectsAppendScope.isActive) return;
    const held = this.heldItemsCondition;
    this.heldItemsCondition = undefined;
    if (!held || this.isDisposed) return;
    const count = this.getStoredRecordCount();
    this.runItemsCondition(held.properties);
    if (!this.isDisposed && this.getStoredRecordCount() !== count) {
      this.runItemsCondition(held.properties);
    }
  }
  protected getStoredRecordCount(): number {
    const records = this.getStoredRecords();
    if (Array.isArray(records)) return records.length;
    return Helpers.isValueObject(records) ? Object.keys(records).length : 0;
  }
  private followOwedAssignment(): void {
    const owed = this.owedAssignment;
    this.owedAssignment = undefined;
    this.outsideAssignmentCountValue++;
    this.followOutsideAssignment((): void => {
      if (!!this._dataList) {
        this.decideViewAgain(owed.created, owed.oldRecords, owed.isTouchedSetDropped, true, owed.isUpdatedInPlace);
      }
    }, owed.reset, owed.count);
    // The survey ran the conditions while the objects showed the records before: they run on the ones they show now.
    if (!this.isDisposed && !!this.data)this.runItemsCondition(this.getDataFilteredProperties());
  }
  /* What an assignment does around the list-side pair, run again with every suppression gone: the
     count follows the stored value, the view is decided again (decideView), and every object is
     refreshed from its record - the records it showed before are unknown, so the changed-record
     shortcut cannot be used. */
  protected followOutsideAssignment(decideView: () => void, reset?: RecordsValueReset, assignedCount?: number): void {
    this.onRecordsValueStored(reset, assignedCount);
    decideView();
    this.onRecordsValueAssigned(undefined, reset, false, true);
  }
  /* An assignment from outside the objects - the survey, a trigger, a bound question - pushes the
     records into the objects that exist, and only into those whose record changed: a question bound
     to the same value receives the whole value on every write a sibling makes to one record field, so
     refreshing every object would make loading N records cost O(N^2). The objects are walked by
     position and each position is mapped to its record through the list: an object never looks up its
     own record here, which would be one more O(N) lookup per object.
     A record that is the same object as before may have been changed in place, and a value that is
     not a collection of records says nothing about them: those objects are refreshed. So is every
     object of a data source - its window is replaced by a read. Without a view the objects are built in
     record order, so the position is the record index - also for an object whose record the value
     does not hold (a panel count above the record count): it shows the record the value has there. */
  private updateItemsFromRecords(oldRecords: any): void {
    if (this.isWritingRecords) return;
    const newRecords = this.getStoredRecords();
    const isEveryChanged = !Helpers.isValueObject(oldRecords) || !Helpers.isValueObject(newRecords) || this.isRemoteData;
    const list = this.hasDataListView ? this.dataListValue : undefined;
    const source = this.recordsSource;
    /* When the rows decide which records exist, an object exists whether or not the answer holds its
       record, and an assignment refreshes it: a row added at runtime runs its expressions only when it
       is refreshed. Otherwise an object without a record is padding. */
    const isRefreshedWithoutRecord = this.isRecordMembershipFixed();
    this.forEachItem((item: QuestionRecordItem, position: number): void => {
      const recordIndex = !!list ? list.materializedIndexToIndex(position) : position;
      const newRecord = this.getAssignedRecord(newRecords, recordIndex);
      if (isEveryChanged || newRecord === undefined && isRefreshedWithoutRecord ||
        QuestionRecordsModel.isRecordChanged(source["readRecordInAnswer"](oldRecords, recordIndex), newRecord)) {
        item.updateFromRecord(newRecord);
      }
    });
  }
  private static isRecordChanged(oldRecord: any, newRecord: any): boolean {
    if (oldRecord === newRecord && oldRecord !== undefined) return true;
    return !isDataValueEqual(newRecord, oldRecord);
  }
  /* The record an object shows after an assignment: the record the value holds there, read in the
     answer's shape by the own source. An object past the value, below the count, shows a created record, as a
     padded record of the storage does; a data source's window is not padded. The record the object showed
     before is compared as the value held it. */
  protected getAssignedRecord(value: any, recordIndex: number): any {
    const record = this.recordsSource["readRecordInAnswer"](value, recordIndex);
    if (record !== undefined || recordIndex < 0 || recordIndex >= this.recordCount || this.isRemoteData || !this.getRecordCountNames()) return record;
    return this.composeNewRecord(this.getDefaultRecordValue(), undefined, recordIndex);
  }
  // The stored value, not the default: the records an assignment or a read replaces.
  protected getStoredRecords(): any {
    return this.getPropertyValueWithoutDefault("value");
  }
  /* A change of the question's value made while its objects did not exist: the first build runs the
     triggers the change would have run in them (takeValueChangedBeforeBuild). */
  private isValueChangedBeforeBuild: boolean = false;
  /* The question's own dependencies first, then every created object. What depends on the object's
     own record ({row.x}, {panel.x}) is re-run by the object that wrote it (notifyRecordWritten), not
     here: this runs on every survey change. */
  onAnyValueChanged(name: string, questionName: string): void {
    super.onAnyValueChanged(name, questionName);
    this.onAnyValueChangedInItems(name, questionName);
  }
  // The objects' half of onAnyValueChanged, without the question's own re-validation.
  protected onAnyValueChangedInItems(name: string, questionName: string): void {
    if (!this.areObjectsBuilt() && name === this.getValueName()) {
      this.isValueChangedBeforeBuild = true;
    }
    this.forEachItem((item: QuestionRecordItem): void => { item.onAnyValueChanged(name, questionName); });
  }
  /* The error walks visit the objects that exist and create none: a record without an object has
     shown no error. Every object is cleared and asked for running validators - a hidden one may
     still hold an error or wait for one - and the visible ones report their errors: a hidden object
     is never validated, so what it holds is stale. */
  public clearErrors(): void {
    super.clearErrors();
    this.clearItemErrors();
  }
  protected clearItemErrors(): void {
    this.forEachItem((item: QuestionRecordItem): void => { item.clearErrors(); });
  }
  public getAllErrors(): Array<SurveyError> {
    return super.getAllErrors().concat(this.getItemErrors());
  }
  protected getItemErrors(): Array<SurveyError> {
    let res: Array<SurveyError> = [];
    this.forEachItem((item: QuestionRecordItem): void => {
      if (this.isItemVisible(item)) {
        res = res.concat(item.getAllErrors());
      }
    });
    /* A nested question sees its owner's own visibility only (isParentVisible), not the panels around the
       owner, so a hidden owner is checked here, once, and only when there are errors. */
    return res.length > 0 && !this.isVisibleInSurvey ? [] : res;
  }
  protected getIsRunningValidators(): boolean {
    return super.getIsRunningValidators() || this.someItem((item: QuestionRecordItem): boolean => item.isRunningValidators());
  }
  // Read once, by the first build of the objects.
  protected takeValueChangedBeforeBuild(): boolean {
    const res = this.isValueChangedBeforeBuild;
    this.isValueChangedBeforeBuild = false;
    return res;
  }
  /* The triggers a value assigned before the first build would have run in the objects, run once they
     exist: items are the objects (the panel's visible ones, all the rows of a matrix), getItemValue the
     record one of them shows, read from the value as it was before the triggers ran. */
  protected runTriggersOnFirstBuild(getItems: () => Array<QuestionRecordItem>, getItemValue: (item: QuestionRecordItem, value: any) => any, variablePrefix: string): void {
    if (!this.data || !this.takeValueChangedBeforeBuild()) return;
    const value = this.value;
    // What the triggers set goes to the survey in one write, not one per item.
    this.runOneDataWrite((): void => this.runTriggersOnItems(getItems(), (item: QuestionRecordItem): any => getItemValue(item, value), variablePrefix));
  }
  /* A remove on a page the source reads again (the refill of a source that pages itself) is answered
     by a rebuild of every item on the page, which disposes the one the question has just focused.
     The position is kept here while that read is pending and taken back when the read commits
     (commitLoadedRecords), to focus the item that is at that position then. A second remove
     overwrites the position; a page change and a rejected read drop it. */
  private focusIndexAfterRead: number;
  private keepFocusIndexForRead(index: number): void {
    const list = this._dataList;
    this.focusIndexAfterRead = !!list && list.isRemote && list.hasPendingRead && index > -1 ? index : undefined;
  }
  private followFocusIndex(event: RecordIndexEvent): void {
    if (event.kind === "pageChanged" || event.kind === "readFailed")this.focusIndexAfterRead = undefined;
  }
  // Returns the kept position, or -1 when there is none, the read is not committed yet, or the focus
  // has moved out of the question by the time the answer arrives.
  private takeFocusIndexAfterRead(): number {
    const index = this.focusIndexAfterRead;
    const list = this._dataList;
    if (index === undefined || !list || list.hasPendingRead) return -1;
    this.focusIndexAfterRead = undefined;
    return isFocusInsideOrIdle(this.renderedId, this.getWrapperElement()) ? index : -1;
  }
  /* The list goes after the question's objects: it drops its pending-request counter, so a page or a
     push that is still in flight cannot write into a question that is gone. */
  public dispose(): void {
    if (!!this._dataWaits) {
      this._dataWaits.release(false);
    }
    this.cancelPendingPageMove();
    this.followRecordIndexEvent({ kind: "dispose" });
    this.owedAssignment = undefined;
    this.focusAfterLoading = undefined;
    super.dispose();
    this.disposeObjectsAwaitingRerender();
    this.disposeItemsLeftByWrites();
    this.disposeRecordObjects();
    if (!!this.recordsBarValue) {
      this.recordsBarValue.dispose();
      this.recordsBarValue = undefined;
    }
    if (!!this._dataList) {
      this._dataList.dispose();
    }
    if (!!this._dataWaits) {
      this._dataWaits.reportPendingWrites();
    }
  }
  // The objects that have to go before the list does.
  protected disposeRecordObjects(): void { }
  /* An object that leaves the question - a row or a panel replaced, removed or cut off, a dropped detail
     panel, a replaced rendered table or tab - can still be in use, and is disposed once it is not:
     - A question of it can still be writing. A rebuild can run inside a write one of the old objects'
       questions is making - the record it edits leaves the page - and that question still finishes its
       own setter after the rebuild returns. The object waits for the question's write to end.
     - It can still be on screen. A UI that renders asynchronously (Angular) checks its components once
       more before it drops them, and the check throws on a disposed object (a disposed dropdown has no
       dropdownListModel). While a UI renders the question, the object waits for the question's next
       rerender, or for the UI to stop rendering it (an isCancel notification).
     Without a UI and outside a write it is disposed at once. A disposed question disposes what waits:
     one disposed inside its own write disposes its objects at once. */
  protected disposeLeftObject(obj: { dispose(): void }, disposeFunc?: () => void): void {
    const func = disposeFunc || ((): void => obj.dispose());
    if (this.isWritingRecords && !this.isDisposed) {
      this.itemsToDisposeAfterWrite.push((): void => this.disposeAfterRerender(obj, func));
      return;
    }
    this.disposeItemsLeftByWrites();
    this.disposeAfterRerender(obj, func);
  }
  private itemsToDisposeAfterWrite: Array<() => void> = [];
  private disposeItemsLeftByWrites(): void {
    const left = this.itemsToDisposeAfterWrite;
    this.itemsToDisposeAfterWrite = [];
    left.forEach((dispose: () => void): void => dispose());
  }
  private disposeAfterRerender(obj: { dispose(): void }, func: () => void): void {
    const rerendered = this.isDisposed ? undefined : this.onElementRerendered;
    if (!rerendered) {
      func();
      return;
    }
    if (this.objectsAwaitingRerender.some(item => item.obj === obj)) return;
    if (this.objectsAwaitingRerender.length === 0) {
      rerendered.add(this.onRerenderedDisposeObjects);
    }
    this.objectsAwaitingRerender.push({ obj: obj, func: func });
  }
  private objectsAwaitingRerender: Array<{ obj: any, func: () => void }> = [];
  private onRerenderedDisposeObjects = (): void => {
    this.disposeObjectsAwaitingRerender();
  };
  private disposeObjectsAwaitingRerender(): void {
    this._onElementRerendered.remove(this.onRerenderedDisposeObjects);
    const items = this.objectsAwaitingRerender;
    this.objectsAwaitingRerender = [];
    items.forEach(item => item.func());
  }
  /* The sort and the filter the JSON authored reach the list once the load is over. An authored one
     created the paging helper when it was set, so a question without one has nothing pending and
     nothing is created for it. */
  protected flushAuthoredView(): void {
    if (!!this._paging) {
      this._paging.flushAuthoredView();
    }
  }
  /* The tail of setSurveyImpl, which the subclasses call last: isDesignMode is known only once the
     survey is attached, and the list may have been created before that - paging is off in the
     Creator, whatever the page size says. */
  protected syncPageSizeWithSurvey(): void {
    if (!!this.dataListValue) {
      this.paging.updatePageSize();
    }
  }

  /* What waits for the question's data operations (RecordsDataWaits): the validations that answer
     through a callback and the survey's completion. Created by the first wait or the first write;
     _dataWaits is the peek. */
  private _dataWaits: RecordsDataWaits;
  private get dataWaits(): RecordsDataWaits {
    if (!this._dataWaits) {
      const question = this;
      this._dataWaits = new RecordsDataWaits({
        question: question,
        get id(): string { return question.id; },
        get isDisposed(): boolean { return question.isDisposed; },
        get survey(): ISurvey { return question.survey; },
        isDataRunning: (): boolean => question.isDataSourceRunning,
        isWriting: (): boolean => {
          const list = question._dataList;
          return !!list && list.isRemote && list.hasPendingWrites;
        },
        validate: (context: ValidationContext): void => { question.validateElement(context); }
      });
    }
    return this._dataWaits;
  }
  /* The question's own objects (validateRecordObjectsOfPage, the type's), then the question, then -
     when both passed - the records off the page (validateOffPage). A validation that answers through
     a callback waits while the data is read or written (RecordsDataWaits.wait). */
  protected validateElementCore(context: ValidationContext): boolean {
    const isObjectsValid = this.validateRecordObjectsOfPage(context);
    const res = super.validateElementCore(context) && isObjectsValid && this.validateOffPage(context);
    if (this.isDataSourceRunning) {
      this.dataWaits.wait(context);
    }
    return res;
  }
  protected validateRecordObjectsOfPage(context: ValidationContext): boolean {
    return true;
  }
  /* IDataSourceRecordListOwner.onDataSettled, and the end of setDataSource. The survey is told too: a
     completion it holds for this question's writes goes on. */
  private onDataSettled(): void {
    if (this.dataSourceAssignmentScope.isActive) return;
    this.dataWaits.onDataSettled();
  }
  protected setSurveyCore(value: ISurvey): void {
    super.setSurveyCore(value);
    if (!!this._dataWaits) {
      this._dataWaits.onSurveyChanged(value);
    }
  }
  // Objects that were never built were never shown: there is nothing the respondent could have left
  // invalid, and validating them would build them.
  protected validatePageObjects(context: ValidationContext): boolean {
    return !this.areObjectsBuilt() || this.validateBuiltPageObjects(context);
  }

  // The specialization hooks: what every records question answers.
  // The conditions of the objects, and of what the type derives from them (the matrix's columns and totals).
  protected abstract runItemsCondition(properties: HashTable<any>): void;
  // The record fields the list knows (see getFieldsOfQuestions).
  protected getFields(): Array<IDataSourceField> {
    return this.getFieldsOfQuestions(this.getRecordTemplateQuestions());
  }
  /* The questions a record's object holds, in the order a field is looked up in: the matrix's column
     cell questions and then its detail panel questions, the dynamic panel's template questions. */
  protected abstract getRecordTemplateQuestions(): Array<Question>;
  /* The objects are re-created for the records the view - under paging, the page - holds now.
     isSort: the reset of a sort or a cleared sort (onDataListChanged); with isPageMove the only
     changes a type may answer by rebinding the objects it has instead of re-creating them. */
  protected abstract rebuildFromDataList(isPageMove: boolean, isSort?: boolean): void;
  // A page of a source that pages itself was asked for: its objects arrive when the read commits.
  protected abstract refreshRenderedPage(): void;
  // The objects exist: generated rows, panels built for the first time. Objects that do not exist
  // are never stale.
  protected abstract areObjectsBuilt(): boolean;
  /* What a write to the survey would have re-run after a write to a data source; guarded by
     runConditionsAfterRemoteWrite, which also returns without survey data. By default the question's
     conditions; the matrices re-run only their cells and totals. */
  protected runRemoteWriteConditions(): void {
    this.runCondition(this.getDataFilteredProperties());
  }
  // The question's own objects on the page, once they are built; the rest of the page validation is shared.
  protected abstract validateBuiltPageObjects(context: ValidationContext): boolean;
  /* One record of getRecordsDisplayValue, formatted in place. A key is formatted by the question that stores it, by value
     name: the object's (item, when the record has one), the template's, then one that shares the value name. */
  protected getRecordDisplayValue(keysAsText: boolean, item: QuestionRecordItem, record: any, recordIndex: number): any {
    return formatDataDisplayValue(keysAsText, record, (key: string): Question => item?.getQuestionsByValueName(key)[0] ||
      this.getRecordTemplateQuestion(key) || (recordIndex > -1 ? this.getSharedQuestionFromArray(key, recordIndex) : undefined));
  }
  /* The keys of one record that no question stores, with or without the record's object (verifyRecordsUnknownKeys and
     the clean-ups). A value name is stored by the template (getRecordTemplateQuestion), the built object (a question
     added to it), another records question on the same value name, a question on the same value name that keeps it in
     the object of its item (hasValueItemKey, a checkbox choice comment) or a question on the same value name that reads
     the record (getSharedQuestionFromArray). */
  protected getRecordUnknownKeys(recordIndex: number, record: any, item?: QuestionRecordItem): Array<string> {
    return getUnknownDataKeys(record, (name: string): boolean => !!this.getRecordTemplateQuestion(name) || !!item?.getQuestionsByValueName(name).length ||
      this.isRecordKeyStoredByAnotherQuestion(name) || this.isRecordKeyOfSharedItem(name) || !!this.getSharedQuestionFromArray(name, recordIndex));
  }
  private isRecordKeyOfSharedItem(key: string): boolean {
    if (!this.survey || !this.valueName) return false;
    return this.getQuestionsSharingValue(this.valueName).some((question: IQuestion): boolean =>
      question !== this && question instanceof Question && question.hasValueItemKey(key));
  }
  /* One record of the question's own storage (see getListRecordAt), as the records source reads it,
     without composing the array: a padded record reads defaultRecord when it is given. */
  protected getStoredRecordAt(index: number, defaultRecord?: any): any {
    return this.recordsSource.readAt(index, defaultRecord);
  }
  // The removal hooks (removeResolvedRecord). The object's created position in its array: the rows, the panels.
  protected abstract getItemPosition(item: QuestionRecordItem): number;
  // The object leaves its array at removal.position, and the type does what it does right after its splice.
  protected abstract detachItem(removal: IRecordRemoval): void;
  // The storage write of a removal, in the type's wrapper; refill runs exactly once, where the type decides.
  protected abstract removeStoredRecord(removal: IRecordRemoval, refill: () => void): void;
  // The property the record visibility expression is stored under (rowsVisibleIf, templateVisibleIf).
  protected abstract getRecordVisibleIfPropertyName(): string;
  // The objects, by created position (getItemByRecordIndex looks them up by record).
  public abstract getItem(index: number): QuestionRecordItem;
  // An object the question shows: a hidden one reports no errors (see getAllErrors).
  protected abstract isItemVisible(item: QuestionRecordItem): boolean;
  // The record an item - a row, a panel - reads and writes.
  public abstract getItemData(item: ISurveyData): any;
  /* QuestionRecordItem.getRecord: the item's record as stored - the fields without a column or a
     question included - as a copy, through the item's own record index (getItemData), so it is right
     on any page, with a filter, a sort and owner-hidden records. The empty results are getItemData's:
     null for a row without a record (a Multi-Select Matrix row without a value, the total row, a
     removed row), {} for a panel without one; a Multi-Select Matrix row reads what getRowValue does. */
  protected getItemRecord(item: QuestionRecordItem): any {
    return this.copyItemRecord(this.getItemData(item));
  }
  // A value of survey elements (Creator) is edited in place: the element itself, as getRowValue gives it.
  protected copyItemRecord(record: any): any {
    return this.isValueSurveyElement(this.value) ? record : Helpers.getUnbindValue(record);
  }
  private readItemRecord(item: QuestionRecordItem): any {
    this.checkItemRecordLoaded(item);
    return this.getItemRecord(item);
  }
  /* A row or a panel is built from a record of the loaded window, so a source that pages itself has
     loaded the record of every object that holds a position. A record outside the window there is a
     defect in the paging, reported rather than read as null without a word. */
  private checkItemRecordLoaded(item: QuestionRecordItem): void {
    if (!this.isRemoteData || this.getItemPosition(item) < 0) return;
    const index = this.getItemRecordIndex(item);
    if (index < 0 || index >= this.dataListValue.loadedCount) {
      ConsoleWarnings.error("The record of a row or a panel of '" + this.name + "' is not loaded: record index " + index + ".");
    }
  }
  /* getRecord of a removed event (onMatrixRowRemoved, onDynamicPanelRemoved): the object has left its
     array and the record the storage, so the record read before the removal, copied when asked. */
  protected getRemovedRecord(removal: IRecordRemoval): any {
    return !!removal && removal.record !== undefined ? this.copyItemRecord(removal.record) : null;
  }
  /* The index of the item record in the question storage. It is the only index two questions bound
     to one value share: they may create objects for a different set of records (a filtered list) or
     in a different order (a sorted one). A temporary object of the records clean-up answers its own
     index; an object at a created position the record there; an object at none
     getRecordIndexOfUnknownItem. */
  protected getItemRecordIndex(item: ISurveyData): number {
    const position = this.getItemPosition(<QuestionRecordItem>item);
    const cleanupIndex = this.recordCleanup.getRecordCleanupIndex(item, position < 0);
    if (cleanupIndex > -1) return cleanupIndex;
    return position < 0 ? this.getRecordIndexOfUnknownItem() : this.getRecordIndexAtCreatedPosition(position);
  }
  // The record of an object that holds no created position: none by default.
  protected getRecordIndexOfUnknownItem(): number {
    return -1;
  }
  /* A write of an item's record: val is the field value, or the whole row of a matrix setRowValue (no name)
     (see QuestionRecordItem.prepareRecordWrite). A refused or ignored write never reaches it
     (writeItemValue). A temporary object of the records clean-up writes its copy; every other write is
     the type's (writeItemRecordValue). */
  public updateItemValue(item: ISurveyData, name: string, val: any, isDeletingValue: boolean): void {
    const recordItem = <QuestionRecordItem>item;
    const position = this.getItemPosition(recordItem);
    if (this.recordCleanup.writeRecordCleanupCopy(item, position < 0, name, isDeletingValue ? undefined : val)) return;
    this.writeItemRecordValue(recordItem, position, name, val, isDeletingValue);
  }
  /* A nested write of a key a write announces (the key, or any key of a whole row; a clear its conditions run, a
     handler's write) leaves the Changed to it, as the survey does: the outer write reports the stored value once. */
  private announcedWriteScope: ValueScope<{ item: QuestionRecordItem, name: string, nested: boolean }> = new ValueScope();
  /* The write of an item at a created position (-1: one being built) into its record: the list write, then the
     record's Changed of the changed key, or of each changed key of a whole row (setRowValue). */
  protected writeItemRecordValue(item: QuestionRecordItem, position: number, name: string, val: any, isDeleting: boolean): { record: any, oldValue: any } {
    const outer = this.announcedWriteScope.value;
    const scope = { item: item, name: name, nested: false };
    const res = this.announcedWriteScope.run(scope, () => this.writeItemRecord(item, position, name, val, isDeleting));
    const isNested = !!res && !!name && outer?.item === item && (!outer.name || outer.name === name);
    if (isNested) outer.nested = true;
    if (!res || isNested) return res;
    if (!name) {
      this.fireRecordChanges(false, item, res.oldValue, res.record);
    } else if (scope.nested || !isDataChangeSilent(res.record[name], res.oldValue)) {
      this.fireRecordEvent(false, item, name, res.record[name], res.oldValue, res.record);
    }
    return res;
  }
  /* The type's survey event of a record write, Changing or Changed (onDynamicPanelValue..., onMatrixCellValue...), and
     its options for the write of name. Built only when the event has a handler. */
  protected abstract getRecordEventName(isChanging: boolean): string;
  protected abstract createRecordEventOptions(isChanging: boolean, item: QuestionRecordItem, name: string, value: any, oldValue: any, record: any): any;
  protected hasRecordEventHandler(isChanging: boolean): boolean {
    return this.hasSurveyHandlers([this.getRecordEventName(isChanging)]);
  }
  /* The record's event of a write into a record, whatever its source: Changing before it, Changed after a change.
     Returns the value to store: a Changing handler's. */
  protected fireRecordEvent(isChanging: boolean, item: QuestionRecordItem, name: string, value: any, oldValue: any, record?: any): any {
    const options = this.hasRecordEventHandler(isChanging) ? this.createRecordEventOptions(isChanging, item, name, value, oldValue, record) : undefined;
    if (!options) return value;
    options.question = this;
    (<any>this.survey)?.[this.getRecordEventName(isChanging)]?.fire(this.survey, options);
    return options.value;
  }
  /* A whole record written from code (the owner's value, setRowValue): the record's events of each changed key. A
     Changing handler's value goes into newRecord; returns whether one changed a value. A record that is not a plain
     object - null, an object of a class - has no keys to announce. */
  protected fireRecordChanges(isChanging: boolean, item: QuestionRecordItem, oldRecord: any, newRecord: any): boolean {
    let isChanged = false;
    if (!isPlainObject(newRecord) || !!oldRecord && !isPlainObject(oldRecord)) return isChanged;
    Object.keys(Object.assign({}, oldRecord, newRecord)).forEach((key: string): void => {
      const value = newRecord[key];
      const oldValue = !!oldRecord ? oldRecord[key] : undefined;
      if (isChanging ? isDataValueEqual(value, oldValue) : isDataChangeSilent(value, oldValue)) return;
      const res = this.fireRecordEvent(isChanging, item, key, value, oldValue, newRecord);
      if (isChanging && !isDataValueEqual(res, value)) {
        newRecord[key] = res;
        isChanged = true;
      }
    });
    return isChanged;
  }
  /* The list write of an item: the record it holds - for an object being built the one
     getRecordIndexOfUnknownItem names - takes the write as mergeItemWrite merges it, as one batch with
     what ensureItemRecord adds before it. The question of the written field touches the record; the
     values new objects write (isAddingNewItems) - their defaults - are not the respondent's and only
     show a record a source holds; so do the ones of a first render (runFirstRenderInOneWrite). Returns the
     record written and the field value it replaced (the whole record for a write without a name); undefined when
     nothing changed. */
  protected writeItemRecord(item: QuestionRecordItem, position: number, name: string, val: any, isDeleting: boolean): { record: any, oldValue: any } {
    const recordIndex = position < 0 ? this.getRecordIndexOfUnknownItem() : this.getRecordIndexAtCreatedPosition(position);
    if (recordIndex < 0) return undefined;
    const question = position < 0 ? undefined : this.getRecordFieldQuestion(item, name);
    const isDefault = this.isAddingNewItems || this.firstRenderScope.isActive;
    let oldValue: any;
    const write = (): any => this.writeRecordAt(recordIndex, (record: any): void => {
      oldValue = !name ? Object.assign({}, record) : record[name];
      this.mergeItemWrite(record, item, name, val, isDeleting);
    }, (): void => {
      if (!isDefault) {
        this.markRecordTouchedBy(recordIndex, question);
      }
    });
    let record: any;
    // A question that clears its answer is checked for required on a value change while it writes
    // (isAnsweredBeforeValueChange): that write goes to the survey at once (setValueToData) when the survey
    // validates on it. Otherwise it is owed like the operation's other writes.
    const isAnswerCleared = !!question && question.isAnsweredBeforeValueChange && (isDeleting || Helpers.isValueEmpty(val)) &&
      this.dataWriteScope.isActive && this.isValidatedOnValueChange();
    this.answerClearScope.run(isAnswerCleared, (): void => this.writeRecords((): void => {
      this.dataList.batch((): void => {
        this.ensureItemRecord(recordIndex);
        record = isDefault ? this.runShowingRecords(write) : write();
      });
    }));
    // A nested write (a clear the write's conditions run) may have stored over it: the record as stored now.
    return record !== undefined ? { record: this.getListRecordAt(recordIndex) || record, oldValue: oldValue } : undefined;
  }
  // The write of one field into a copy of the record.
  protected mergeItemWrite(record: any, item: QuestionRecordItem, name: string, val: any, isDeleting: boolean): void {
    if (isDeleting || isEmptyDataValueRemoved(val, this.survey)) {
      delete record[name];
    } else {
      record[name] = val;
    }
  }
  // The objects being added write their default values.
  protected get isAddingNewItems(): boolean {
    return false;
  }
  // The record an item write goes to may not be stored yet: the type adds it here.
  protected ensureItemRecord(recordIndex: number): void { }
  /* The write of an item - a cell of a row, a question of a panel - into its record. A write the type
     ignores (isItemWriteIgnored) writes nothing and is not refused; a refused edit (refuseItemWrite)
     stops the item's write before its triggers and notification; every other write reaches
     updateItemValue, the released member, which a subclass may override. Returns false for a refusal. */
  protected writeItemValue(item: QuestionRecordItem, name: string, val: any, isDeleting: boolean): boolean {
    if (this.isItemWriteIgnored(item)) return true;
    if (this.refuseItemWrite(item)) return false;
    this.updateItemValue(item, name, val, isDeleting);
    return true;
  }
  protected isItemWriteIgnored(item: QuestionRecordItem): boolean {
    return false;
  }
  protected refuseItemWrite(item: QuestionRecordItem): boolean {
    return this.refuseRecordEdit(item, (): number => this.getItemRecordIndex(item));
  }
  /* The item's position among the visible records of the whole list ({visiblePanelIndex}, the
     row's visibleIndex), and the item at such a position - an object when the record has one, a
     record read as a value when it has not (the question pages). */
  protected abstract getItemVisibleIndex(item: ISurveyData): number;
  /* The item {matrix[index].x} / {panel[index].x} reads. The objects are built first, so that a record
     that has an object is answered by it. Without a view index is a position among the objects; with
     one it is a record index, and a record without a row or a panel - filtered out, off the page or not
     built - is read as a value (getViewExpressionItem). A reader without an object of its own - a
     record read as a value, asking the questions bound to the same value - builds nothing under a view
     (existingObjectsOnly): a page is built for its rendering, not for a lookup. */
  protected getExpressionItem(index: number, existingObjectsOnly?: boolean): QuestionRecordItem {
    if (existingObjectsOnly && this.hasDataListView) return this.getViewExpressionItem(index);
    const item = this.getBuiltItemForExpression(index);
    return this.hasDataListView ? this.getViewExpressionItem(index) : item;
  }
  // The objects built (reading them builds them), and the one at a position: null past them.
  protected abstract getBuiltItemForExpression(position: number): QuestionRecordItem;
  // A record without an object, read as a value: the variable name ({row}, {panel}) and the context
  // the record is read through are the question's.
  protected abstract getRecordItemVariableName(): string;
  protected abstract createRecordItemContext(item: QuestionRecordItem): IValueGetterContext;

  // The specialization hooks with a default.
  /* The item at a position is focused once the objects of a committed read exist. Only a committed read
     of an assigned source reaches it; the default: nothing to focus (the fixed matrix has no source). */
  protected focusItemAfterRead(index: number): void { }
  /* "Add" moves the focus into the new record: to the first question of its nested elements, in walk
     order, a respondent can answer - shown, visible, in a visible container, with an input and not
     read-only (Question.focus refuses a read-only one). position: as forEachNestedWalkItem gives it. */
  protected focusNewRecord(item: NestedWalkItem, position: number, visible: boolean): void {
    if (!item) return;
    const res = findInNestedWalk((visit: NestedElementVisit): void => { this.forEachNestedElementOfItem(item, position, visible, "none", visit); }, (info: INestedElementInfo): Question => {
      if (!this.isNestedElementShown(item, info)) return null;
      return getNestedElementQuestions(info).filter(q => q.isVisible && q.isParentVisible && q.hasInput && !q.isReadOnly)[0];
    });
    if (!!res) {
      res.focus();
    }
  }
  // Does the question render a nested element of an item? The default: whenever it shows the item.
  protected isNestedElementShown(item: NestedWalkItem, info: INestedElementInfo): boolean {
    return info.visible;
  }
  // Item by item: a detail panel is shown by its row, and the total row is outside the items.
  protected forEachNestedElementToFocus(visit: NestedElementVisit): void {
    this.forEachNestedWalkItem("none", (item: NestedWalkItem, position: number, visible: boolean): boolean | void =>
      this.forEachNestedElementOfItem(item, position, visible, "none", (info: INestedElementInfo): boolean | void =>
        this.isNestedElementShown(item, info) && visit(info)));
  }
  /* The question defines which records exist and in what order (the rows of the fixed matrix) when its
     own source has no insert: the list it creates refuses to insert, remove or move one. */
  private isRecordMembershipFixed(): boolean {
    return hasFixedMembership(this.recordsSource);
  }
  /* The local source over the question's own storage, which the list uses while no source is assigned.
     It owns how the storage reads - the padding included, see getRecordsSourceOptions -; the question
     owns how a write is stored (setListRecords). By default an array source over question.value; a type
     whose storage rules are a source class of their own returns its instance. */
  protected createRecordsSource(): LocalDataSource {
    return this.createArrayRecordsSource();
  }
  // An array source over question.value: every record can be inserted, removed and moved.
  protected createArrayRecordsSource(): ArrayDataSource {
    return new ArrayDataSource((): Array<any> => this.value,
      (records: Array<any>, operations?: Array<DataSourceMethod>): void => { this.storeListRecords(records, operations); },
      this.getRecordsSourceOptions());
  }
  /* The array is read padded up to the count property with created records; never truncated: a lower count removes the
     records past it through the list. A read without an index composes no record when a hidden default may be left out. */
  protected getRecordsSourceOptions(): IArrayDataSourceOptions {
    const names = this.getRecordCountNames();
    if (!names) return {};
    return { getMinCount: (): number => this.getPropertyValue(names.count),
      getDefaultRecord: (index?: number): any => index === undefined && this.hasHiddenDefaultCandidate() ? undefined :
        this.composeNewRecord(this.getDefaultRecordValue(), undefined, index) };
  }
  /* The question's own records source: the one the list uses while no source is assigned, created on
     first use - before the list too, for a read without it. The list is created with it, so a batch open
     on it goes on; a detach replaces it: the question reads the instance the list reads. No initializer:
     the base constructors reach the records code before the fields of this class are initialized. */
  private recordsSourceValue: LocalDataSource;
  protected get recordsSource(): LocalDataSource {
    if (!this.recordsSourceValue) {
      this.recordsSourceValue = this.createRecordsSource();
    }
    return this.recordsSourceValue;
  }
  /* The write of the default records source, as a type stores it. operations: the writes the source
     made (DataSourceMethod names), in order. */
  protected setListRecords(records: Array<any>, operations: Array<DataSourceMethod>): void {
    this.storeOwnListRecords(records);
  }
  /* The store of a list write. The write of the expression-field pass only updates records in place:
     the siblings bound to the same value keep their objects (setOwnRecordsValueInPlace). */
  protected storeOwnListRecords(value: any): void {
    if (this.expressionFieldsWriteScope.isActive) {
      this.setOwnRecordsValueInPlace(value);
    } else {
      this.setOwnRecordsValue(value);
    }
  }
  /* A full validation visits every page of the view, not only the pages of the edited records: the
     records exist whether or not the respondent opened their page (the rows of the fixed matrix).
     The pages are visited one at a time, so only one page of objects exists at once. */
  protected isEveryPageValidated(): boolean {
    return false;
  }
  /* The visibility a record has of its own under paging, beside the record visibility expression (the
     fixed matrix: a row's visibleIf and visible flag). undefined: no record has one, which is the
     default; the reader is asked for one record at a time. */
  protected getRecordConditionReader(): (index: number) => IDataSourceRecordCondition {
    return undefined;
  }
  /* Runs after every assignment of the page size, whatever the value - also one that does not change
     it, which onPropertyValueChanged would skip: the question refreshes what it renders. */
  protected onPageSizeAssigned(): void { }
  /* The isEmpty of the array types (the Dynamic Panel, the Dynamic Matrix): every record of the first
     count is empty by the type's rule (isEmptyRecord). A read: the list is not created for it. */
  protected areRecordsEmpty(count: number): boolean {
    for (let i = 0; i < count; i++) {
      if (!this.isEmptyRecord(this.getListRecordAt(i))) return false;
    }
    return true;
  }
  // A record whose answers are all empty, a records question's empty records included.
  protected isEmptyRecord(record: any): boolean {
    return this.isValueEmpty(record, !this.allowSpaceAsAnswer) || isRecordEmpty(record);
  }
  /* The value of the array types holds a record for every row / panel, an empty one as {} (Bug#12147):
     the stored records follow the record count (storeRecordsToCountCore, the type's write). It runs on
     first rendering, after a count change of the setter, the count expression, a binding or a limit
     (writeRecordCount) and after a detach. An add and a removal store their own record instead. The
     write is no answer: it runs as a default value change, so a defaultValueExpression keeps applying. */
  private storeRecordsScope: Scope = new Scope();
  protected storeRecordsToCount(): void {
    if (this.storeRecordsScope.isActive || !this.canStoreRecordsToCount()) return;
    this.storeRecordsScope.run((): void => this.runAsDefaultValueChange((): void => this.storeRecordsToCountCore()));
  }
  /* Not before the question is rendered: its first rendering stores them. The designer writes no value. A question
     without a value built for a record its owner holds stores none, as it takes no static default there: the record
     stays as it was loaded or assigned. */
  protected canStoreRecordsToCount(): boolean {
    return !this.isDesignMode && !this.isRemoteData && !this.isLoadingFromJson && !this.isEditingSurveyElement && !this.isRecordsStoreDeferred &&
      !(this.isBuiltForStoredRecord && this.getStoredRecordCount() === 0 && !this.hasPaddedRecordContent());
  }
  protected get isRecordsStoreDeferred(): boolean {
    return !this.wasRendered && !!this.survey;
  }
  // The padded records are created records: they are stored with what the built objects hold, in one write (writeBuiltRows).
  protected storeRecordsToCountCore(): void {
    const count = this.recordCount;
    if (this.getStoredRecordCount() > count) {
      this.dataList.batch((): void => { this.dataList.truncate(count); });
    } else if (this.getStoredRecordCount() < count) {
      const items = new Array<QuestionRecordItem>();
      for (let i = this.getStoredRecordCount(); !!this.getItem(i); i++) items.push(this.getItem(i));
      this.writeBuiltRows(items, true);
    }
  }
  // The count of the question's own records, as the records source reads it, without composing the array.
  protected getListRecordCount(): number {
    return this.recordsSource.recordCount;
  }
  /* The record counts a read needs, peeked - a read never creates the list. A remote source is counted
     through the list; the question's own source through recordsSource, which has one count for both.
     loadedRecordCount: the records that can be looked at (a source that pages itself holds one window);
     storedRecordCount: the count of the records, the total of such a source. */
  protected get loadedRecordCount(): number {
    return this.isRemoteData ? this.dataListValue.loadedCount : this.getListRecordCount();
  }
  protected get storedRecordCount(): number {
    return this.isRemoteData ? this.dataListValue.count : this.getListRecordCount();
  }
  /* Mirrors the paging state of the list into the question (see RecordsPagingController.syncState).
     The list announces a page index it had to clamp, but not a page count that changed because a
     record became hidden or because the records were replaced: those points call this. */
  protected syncPagingState(): void {
    if (!this.dataListValue) return;
    this.paging.syncState();
  }
  /* A move does not carry the objects: they keep their positions and take the records of their
     positions. The default: the objects follow their records (remap renumbers them). */
  protected followRecordMove(remap: (index: number) => number): void {
    this.remapBuiltItems(remap);
  }
  /* The window of a source becomes the stored value, and the source's count the record count
     (recordCount): it is stored on every transition that stores the window (a committed read, the
     unread window of an attach, each write pushed to the source before it answers) and read from there
     (storedSourceRecordCount) - a live read of the list while a source is being attached counts the
     question's own value, which reads the count back. It can be above settings.matrix.maxRowCount: that
     clamp limits what a caller may ask for. With a source that answers without a total it is the count
     of the records known to exist, a lower bound (isCountKnown says which of the two it is).
     After a write pushed to the source it runs without a rebuild: the object the respondent is typing
     in already holds the new value, and a rebuild would dispose it under the edit (the
     frozen-membership rule). */
  protected storeLoadedRecords(): void {
    this.storeQuestionValue(this.dataList.getLoadedRecords());
    this.storedSourceRecordCount = this.dataList.count;
  }
  /* In the property hash, so that a renderer showing the count follows a read that changes only the
     total. Only onPropertyChanged hears of the count property: a binding or a rendered table reset
     would treat it as an authored rowCount / panelCount change, and the source owns the count. */
  protected get storedSourceRecordCount(): number {
    return this.getPropertyValue("storedSourceRecordCount", 0);
  }
  protected set storedSourceRecordCount(val: number) {
    const oldValue = this.storedSourceRecordCount;
    this.setPropertyValue("storedSourceRecordCount", val);
    const names = this.getRecordCountNames();
    if (oldValue === val || !names || !this.isRemoteData) return;
    this.onPropertyChanged.fire(this, { name: names.count, oldValue: oldValue, newValue: val });
  }
  /* Record indexes the question keeps besides the edited set and the current record: the records its
     objects were built for, while a question nested in one of them pages - its state is kept under that
     record (keepNestedPageStates). A read that commits again renumbers them with its remap, so that the
     states follow their records. */
  protected hasKeptRecordIndexes(): boolean {
    return this.someItem((item: QuestionRecordItem): boolean => {
      const questions = this.getNestedStateQuestions(item);
      return !!questions && this.hasPagedQuestions(questions);
    });
  }
  protected remapKeptRecordIndexes(remap: (index: number) => number): void {
    this.remapBuiltItems(remap);
  }
  // The questions of an object whose page states are kept under its record: undefined for none.
  protected getNestedStateQuestions(item: QuestionRecordItem): Array<Question> {
    return undefined;
  }
  /* One object for the record at the end of the objects (followInsertedRecord): the objects before
     it keep their state. The default rebuilds them, which is correct for a question without an
     incremental path. isStoredRecord: the record came with the value (an assignment), not with an add. */
  protected appendItemForRecord(recordIndex: number, isStoredRecord: boolean = false): void {
    this.rebuildFromDataList(false);
  }
}

// The question-level context of matrixdynamic and paneldynamic: {matrix[2].col1}, {panel[2].q1}.
export abstract class QuestionRecordsValueGetterContext extends QuestionValueGetterContext {
  /* Design mode with an index: whether the design-time answer applies. When it does, its result is
     returned as it is - undefined included. */
  protected hasDesignValue(params: IValueGetterContextGetValueParams): boolean {
    return true;
  }
  protected abstract getDesignValue(params: IValueGetterContextGetValueParams): IValueGetterInfo;
  public getValue(params: IValueGetterContextGetValueParams): IValueGetterInfo {
    const index = params.index;
    if (index > -1 && this.question.isDesignMode && this.hasDesignValue(params)) return this.getDesignValue(params);
    if (index > -1) {
      // The index names a record of the value, and so does the index a bound question passes: the
      // row or panel that holds it, or - when the record has none - the record read as a value.
      const item = (<QuestionRecordsModel>this.question)["getExpressionItem"](index, params.existingObjectsOnly);
      if (!!item) {
        params.isRoot = false;
        return item.getValueGetterContext().getValue(params);
      }
      return { isFound: false, value: undefined, context: this };
    }
    if (this.isNameOutsideValue(params)) return { isFound: false, value: undefined };
    if (!params.createObjects && this.question.isEmpty()) return { isFound: params.path.length === 0, value: undefined };
    return super.getValue(params);
  }
  /* A survey name read inside a record ({x} in a panel's or a row's expression) is not found in the
     record and passes this context on its way to the survey. The value is an array of records, where a
     plain name finds nothing - an array answers "length" and its indexes only - so the read is not found
     whether the question is empty or not, and isEmpty(), a walk of the first record's keys, is not asked.
     The names QuestionValueGetterContext answers before the value ({self}, {panel.x}, a property) and a
     value that is not an array go on as before. */
  private isNameOutsideValue(params: IValueGetterContextGetValueParams): boolean {
    const path = params.path;
    if (params.createObjects || params.isProperty || path.length === 0) return false;
    const name = path[0].name;
    const lowName = name.toLowerCase();
    const vars = settings.expressionVariables;
    if (lowName === "length" || lowName === vars.self.toLowerCase() || lowName === vars.panel.toLowerCase() || /^\d+$/.test(name)) return false;
    const val = this.question.value;
    return val === null || typeof val !== "object" || Array.isArray(val);
  }
  public getFieldValueConverter(name: string): (val: any) => any {
    return getRecordFieldValueConverter(<QuestionRecordsModel>this.question, name);
  }
}

export abstract class QuestionRecordItemGetterContext extends QuestionItemValueGetterContext {
  constructor(protected item: QuestionRecordItem) {
    super();
  }
  protected getIndex(): number { return this.item.getIndex(); }
  protected getQuestionData(): Question { return this.item.data; }
  // A record read as a value has no object: the bound questions are not built for it.
  protected readsExistingObjectsOnly(): boolean {
    return this.item instanceof RecordValueItem;
  }
  protected get questionName(): string {
    return "";
  }
  protected abstract getSpecificValue(params: IValueGetterContextGetValueParams): IValueGetterInfo;
  protected abstract getNextName(): string;
  protected abstract getPrevName(): string;
  protected get variableName(): string {
    return this.item.getVariableName();
  }
  protected abstract getItemValue(name: string): any;
  public getValue(params: IValueGetterContextGetValueParams): IValueGetterInfo {
    const path = params.path;
    if (path.length === 0) return undefined;
    // context variables ({row.col1}, {PANEL.q1}, {prevRow.col1}, ...) are case-insensitive
    const firstName = path[0].name.toLocaleLowerCase();

    if (path.length === 1) {
      const val = this.getItemValue(path[0].name);
      if (val !== undefined) {
        return { isFound: true, value: val, context: this };
      }

      if (this.questionName && firstName === this.questionName.toLocaleLowerCase()) {
        const matrix = this.item.data;
        return { isFound: true, context: matrix.getValueGetterContext(), value: matrix.getFilteredData() };
      }
    }

    if (path.length > 1) {
      const dIndex = firstName === this.getPrevName().toLocaleLowerCase() ? -1 : firstName === this.getNextName().toLocaleLowerCase() ? 1 : 0;
      if (dIndex !== 0) {
        const index = this.visibleIndex + dIndex;
        const item = this.getVisibleItem(index);
        if (!item) return { isFound: true, value: undefined, context: this };
        path[0] = Object.assign({}, path[0], { name: this.variableName });
        return item.getValueGetterContext().getValue(params);
      }
    }

    const res = this.getSpecificValue(params);
    if (res) return res;

    const isVarPrefix = firstName === this.variableName.toLocaleLowerCase();
    if (isVarPrefix || !params.isRoot) {
      if (isVarPrefix) {
        path.shift();
      }
      let res = super.getValue(params);
      if (!!res && res.isFound) return res;
      const allValues = this.item.getAllValues();
      res = this.getRecordFieldByTemplate(path, allValues, params);
      if (!!res) return res;
      if (params.isRoot) {
        res = this.getValueFromBindedQuestions(path, allValues);
        if (!!res) return res;
      }
      return new VariableGetterContext(allValues).getValue(params);
    }
    return undefined;
  }
  /* A field without a question of the object - a record without a row or a panel, or a matrix row whose
     detail panel is not created yet - is read as the question would read it: through the owner's template
     question (an unmasked text, checkbox values without their valuePropertyName, a strict compare). A
     question bound to the same value answers only for a record it has an object for, so the record's
     value would depend on what that question built. A field the record lacks (an expression field a
     sibling has not computed yet) is still looked up as before. */
  private getRecordFieldByTemplate(path: Array<IValueGetterItem>, allValues: any, params: IValueGetterContextGetValueParams): IValueGetterInfo {
    if (path.length !== 1 || path[0].index !== undefined) return undefined;
    const unwrapped = getUnwrappedName(path[0].name);
    const template: Question = this.item.data["getRecordTemplateQuestion"](unwrapped ?? path[0].name, true);
    if (!template) return undefined;
    const res = new VariableGetterContext(allValues).getValue(unwrapped === undefined ? params : Object.assign({}, params, { path: [{ name: unwrapped }] }));
    if (!res || !res.isFound) return undefined;
    return { isFound: true, value: template.getExpressionValue(res.value, params.isOriginalValue), context: res.context, requireStrictCompare: template.requireStrictCompare };
  }
  protected updateValueByItem(name: string, res: IValueGetterInfo): void {
    setDataQuestion(res, this.item.getQuestionsByValueName(getDataQuestionName(name), true)[0]);
  }
  /* The neighbour comes from the view, not from the objects that exist: the first panel or row of a
     page has a previous record, it just has no object. The owner answers with the object's item or
     with the record read as a value. */
  protected getVisibleItem(index: number): QuestionRecordItem {
    const data = this.item.data;
    return !!data ? data["getItemByVisibleIndex"](index) : null;
  }
  // The position among the visible records of the whole list, not among the objects of the page.
  protected get visibleIndex(): number {
    const data = this.item.data;
    return !!data ? data["getItemVisibleIndex"](this.item) : -1;
  }
  /* The RECORD index, so that a stored {panelIndex} / {rowIndex} expression keeps meaning the same
     record when a filter or a sort changes which objects exist - and in the whole list, so that
     "Participant 23" is record 23 on every page of a data source that pages itself. item.getIndex()
     is the window-local index the storage is addressed by; the offset turns it into the number the
     respondent sees. 0-based: the callers add 1 where the variable is 1-based. */
  protected getRecordNumber(): number {
    return getRecordNumberOf(this.item);
  }
  protected abstract getItemVariableNames(): Array<string>;
  public getContextKeys(keys?: any): { [key: string]: any } {
    const res: { [key: string]: any } = {};
    let names = this.getItemVariableNames();
    if (!keys || !this.isItemDependenciesTrackable() || this.isContainerValueChanged(keys)) {
      names = names.concat([this.variableName, this.questionName, this.getPrevName(), this.getNextName()])
        .concat(this.getRelatedItemNames());
    }
    names.forEach((name) => {
      if (name) {
        res[name] = this.item;
        // expressions may reference variables in any case ({parentpanel.q1} vs "parentPanel")
        const lowerName = name.toLowerCase();
        if (lowerName !== name) {
          res[lowerName] = this.item;
        }
      }
    });
    return res;
  }
  protected abstract getRelatedItemNames(): Array<string>;
  /* An item whose expressions calculate over filtered (visible) data - a matrix total row -
     can change on any value change (e.g. row visibility), so its dependencies cannot be
     analyzed statically and its context names are always reported as changed */
  protected isItemDependenciesTrackable(): boolean {
    return true;
  }
  private isContainerValueChanged(keys: any): boolean {
    let container: any = this.item.data;
    while(!!container) {
      const valueName = typeof container.getValueName === "function" ? container.getValueName() : container.name;
      if (!!valueName && Object.prototype.hasOwnProperty.call(keys, valueName)) return true;
      let itemData = container.data;
      if (itemData instanceof QuestionRecordItem) {
        itemData = itemData.data;
      }
      /* Walk up through container questions that store the data (nested matrices/panels via
         their item, custom questions directly) until the survey level is reached */
      container = !!itemData && itemData !== container && typeof itemData.getValueName === "function" ? itemData : undefined;
    }
    return false;
  }
}

export abstract class QuestionRecordItem implements ISurveyData, ISurveyImpl, IObjectValueContext {

  private settingValueScope: Scope = new Scope();
  protected get isSettingValue(): boolean {
    return this.settingValueScope.isActive;
  }
  private textPreProcessor: TextContextProcessor;
  constructor(public data: QuestionRecordsModel) {
    this.textPreProcessor = new TextContextProcessor(this);
  }
  // The record this object holds, and its position among the visible records of the whole view: the
  // question's lookups are protected (see QuestionRecordsModel).
  protected getOwnRecordIndex(): number {
    return this.data["getItemRecordIndex"](this);
  }
  protected getOwnVisibleIndex(): number {
    return this.data["getItemVisibleIndex"](this);
  }
  abstract getValueGetterContext(): IValueGetterContext;
  getSurveyData(): ISurveyData {
    return this;
  }
  getTextProcessor(): ITextProcessor {
    return this.textPreProcessor;
  }

  public abstract getQuestionsByValueName(name: string, caseInsensitive?: boolean): Array<Question>;
  public abstract getVariableName(): string;
  protected abstract getQuestionByName(name: string): IQuestion;

  public abstract getIndex(): number;

  getSurvey(): ISurvey {
    return this.data ? this.data.getSurvey() : null;
  }
  getValue(name: string): any {
    return this.getAllValues()[name];
  }
  public setValue(name: string, newValue: any): void {
    this.writeRecordValue(name, newValue, false);
  }

  getAllValues(): any {
    return this.data.getItemData(this) || {};
  }
  /* The stored record of this row or panel, as a copy (see QuestionRecordsModel.getItemRecord): every field,
     and no index has to be computed for it. */
  public getRecord(): any {
    return !!this.data ? this.data["readItemRecord"](this) : null;
  }

  public getComment(name: string): string {
    return this.getValue(Helpers.getCommentKey(name)) || "";
  }
  public setComment(name: string, newValue: string, locNotification: any): void {
    this.writeRecordValue(name, newValue, true);
  }
  /* One write of a question of the item into the item's record. A comment is the field
     name + commentSuffix of the same record. The other questions on the same value name take the
     value first, as the survey's do. The item prepares the write and may refuse it; a field that would
     not change stops the write before the owner, the triggers and the notification. */
  private writeRecordValue(name: string, newValue: any, isComment: boolean): void {
    if (this.isSettingValue || this.isFieldWriteHeld(name)) return;
    if (!isComment) {
      this.updateSharedQuestionsValue(name, newValue);
    }
    const write = this.prepareRecordWrite(name, newValue, isComment);
    const fieldName = isComment ? Helpers.getCommentKey(name) : name;
    if (!write || !this.isValueChanged(fieldName, write.fieldValue)) return;
    if (!this.data["writeItemValue"](this, fieldName, write.ownerValue, write.isDeleting)) return;
    this.runTriggersOnSetValue(fieldName, newValue);
    this.notifyRecordWritten();
    this.onRecordWritten(name, isComment);
    this.onRecordChanged();
  }
  /* Returns undefined to refuse the write; a matrix row validates the cell, an unchanged value included. The record's
     Changing runs first, for a changed field only: a value its handler changes goes back into the question. The owner
     gets the field value, unbound: it stores it, and the question keeps its own. */
  protected prepareRecordWrite(name: string, newValue: any, isComment: boolean): IRecordItemWrite {
    const fieldName = isComment ? Helpers.getCommentKey(name) : name;
    const val = !this.isValueChanged(fieldName, newValue) ? newValue :
      this.data["fireRecordEvent"](true, this, fieldName, newValue, this.getValue(fieldName));
    const question = <Question>this.getQuestionByName(name);
    if (!!question && !isDataValueEqual(val, newValue)) {
      this.runSettingValue((): void => { if (isComment) question.comment = val; else question.value = val; });
    }
    return { fieldValue: val, ownerValue: Helpers.getUnbindValue(val), isDeleting: isComment && !val };
  }
  // After a write that reached the owner.
  protected onRecordWritten(name: string, isComment: boolean): void { }
  protected isFieldWriteHeld(name: string): boolean { return false; }
  /* The owner's value was assigned from outside the item: the record is pushed into the questions,
     which do not write it back. */
  public updateFromRecord(record: any): void {
    const questions = this.questions;
    for (let i = 0; i < questions.length; i++) {
      this.updateQuestionFromRecord(questions[i], record);
    }
    this.onRecordChanged();
  }
  /* The record changed: assigned from outside the item or written by one of its questions. What a survey
     handler computed from it - the classes of a matrix row and its cells, of a Dynamic Panel's panel -
     is computed again. A rebind is not a change: the object is configured for its new record as a new
     one is (the creation events). */
  protected onRecordChanged(): void { }
  /* The survey's push: the value, then the comment. A comment the value derives (a select's other text) stays, as the
     survey reads back the one the question stores. */
  protected updateQuestionFromRecord(question: Question, record: any): void {
    const name = question.getValueName();
    const stored = (!!record && record[Helpers.getCommentKey(name)]) || "";
    const comment = question.comment;
    question.updateValueFromSurvey(this.getRecordFieldValue(record, name));
    // Nothing to push when neither the record nor the question had a comment: one the value derived stays.
    if ((!!stored || !!comment) && (!question.comment || question.comment === comment)) {
      question.updateCommentFromSurvey(stored);
    }
    question.onSurveyValueChanged(question.value);
  }
  /* The object is kept for another record (QuestionRecordsModel.rebindItems) and has to look like one
     built for it: each of its questions drops what it held for the old record
     (Question.resetForAnotherRecord) and takes the new one by the push. The questions write nothing back. */
  public rebindToRecord(record: any): void {
    this.runSettingValue((): void => {
      const questions = this.questions;
      // Every question drops the old record before any takes the new one: a question filled first would
      // otherwise follow another that still shows the old record, and that one's reset would clear it.
      for (let i = 0; i < questions.length; i++) {
        questions[i]["resetForAnotherRecord"]();
      }
      for (let i = 0; i < questions.length; i++) {
        this.updateQuestionFromRecord(questions[i], record);
      }
    });
  }
  // An async condition of the object itself (not of its questions) is still running: its result would land in another record.
  public isAsyncConditionRunning(): boolean {
    return false;
  }
  // What the questions hold and the record lacks: values they computed, or were given, while they were built.
  public getUnstoredFields(record: any): any {
    let res: any;
    const take = (key: string, val: any): void => { if (this.isFieldUnstored(record, key, val)) (res = res || {})[key] = val; };
    this.questions.forEach((question: Question): void => {
      const valueName = question.getValueName();
      const comment = question.getPropertyValue("comment");
      if (!Helpers.isValueEmpty(question.value)) take(valueName, Helpers.getUnbindValue(question.value));
      if (!!comment) take(Helpers.getCommentKey(valueName), comment);
    });
    return res;
  }
  protected isFieldUnstored(record: any, key: string, val: any): boolean { return !(key in record); }
  // A copy: a question may change what it takes (a checkbox's other value), and the record stays as stored.
  protected getRecordFieldValue(record: any, name: string): any {
    return !!record ? Helpers.getUnbindValue(record[name]) : undefined;
  }
  // The questions receive values the item does not write back; the flag nests.
  protected runSettingValue(func: () => void): void {
    this.settingValueScope.run(func);
  }

  getFilteredProperties(): any {
    return { survey: this.getSurvey(), [this.getVariableName()]: this };
  }
  findQuestionByName(name: string): IQuestion {

    if (!name) return undefined;
    const prefix = this.getVariableName() + ".";
    if (name.indexOf(prefix) === 0) {
      return this.getQuestionByName(name.substring(prefix.length));
    }
    const survey = this.getSurvey();
    return !!survey ? survey.getQuestionByName(name) : null;
  }

  public abstract get questions(): Array<Question>;
  public runTriggers(name: string, value: any, keys?: any): void {
    if (!name && !keys) return;
    this.questions.forEach(q => { if (q.canRunTriggers()) q.runTriggers(name, value, keys); });
  }
  /* The questions of a panel item are the panel's, nested panels included, in the order
     PanelModel.onAnyValueChanged reaches them through its elements. */
  public onAnyValueChanged(name: string, questionName: string): void {
    const questions = this.questions;
    for (let i = 0; i < questions.length; i++) {
      questions[i].onAnyValueChanged(name, questionName);
    }
  }
  /* After a write of this item reached the owner: its own questions re-run what reads the record
     through the item variable ({row.x}, {panel.x}). The other items are not told. */
  private notifyRecordWritten(): void {
    this.onAnyValueChanged(this.getVariableName(), "");
  }
  /* The errors the item's questions show; the owner asks the visible items only. A question out of view
     (in a hidden sub-panel, or in an owner its own visibleIf hides) keeps its errors and is not reported;
     the owner checks the panels around it (getItemErrors). Its visibility is checked only when it has
     errors: the walk runs on every value change while the owner holds an error. */
  public getAllErrors(): Array<SurveyError> {
    let res: Array<SurveyError> = [];
    const questions = this.questions;
    for (let i = 0; i < questions.length; i++) {
      const errors = questions[i].getAllErrors();
      if (errors && errors.length > 0 && questions[i].isVisibleInSurvey) {
        res = res.concat(errors);
      }
    }
    return res;
  }
  public isRunningValidators(): boolean {
    const questions = this.questions;
    for (let i = 0; i < questions.length; i++) {
      if (questions[i].isRunningValidators) return true;
    }
    return false;
  }
  public clearErrors(): void {
    const questions = this.questions;
    for (let i = 0; i < questions.length; i++) {
      questions[i].clearErrors();
    }
  }

  protected runTriggersOnSetValue(name: string, newValue: any): void {
    const questions = this.questions;
    const commentOf = Helpers.getNameOfCommentKey(name);
    if (commentOf !== undefined) {
      name = commentOf;
      const cQ = this.getQuestionByName(name);
      if (!!cQ) {
        newValue = cQ.value;
      }
    }
    const triggerName = this.getVariableName() + "." + name;
    for (var i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (q.getValueName() !== name) {
        q.checkBindings(name, newValue);
      }
      q.runTriggers(triggerName, newValue);
    }
    /* The record index, not the position of this item: a question bound to the same value may have
       created its objects for a different set of records or in a different order. */
    const index = this.getOwnRecordIndex();
    if (index < 0) return;
    const bindedQuestions = this.data.getBindedQuestions();
    bindedQuestions.forEach((q: IQuestion) => {
      if (q === this.data || !(q instanceof QuestionRecordsModel)) return;
      const item = q["getItemByRecordIndex"](index);
      if (!!item) {
        const triggerName = item.getVariableName() + "." + name;
        item.runTriggers(triggerName, newValue);
      }
    });
  }

  protected updateSharedQuestionsValue(name: string, value: any): void {
    const questions = this.getQuestionsByValueName(name);
    if (questions.length > 1) {
      for (let i = 0; i < questions.length; i ++) {
        if (!isDataValueEqual(questions[i].value, value)) {
          this.runSettingValue((): void => questions[i].updateValueFromSurvey(value));
        }
      }
    }
  }

  protected isValueChanged(name: string, newValue: any): boolean {
    const oldItemData = this.data.getItemData(this);
    const oldValue = !!oldItemData ? oldItemData[name] : undefined;
    return !isDataValueEqual(newValue, oldValue) || isKeptEmptyValueRemoved(oldValue, newValue, this.getSurvey());
  }

  // The 0-based number the respondent sees for this object's record (getRecordNumberOf).
  protected getOwnRecordNumber(): number {
    return getRecordNumberOf(this);
  }
}

/* A record that has no object - an owner that pages builds objects for the current page only - seen
   by an expression as a value: {panel.x} / {row.x} is the record's field, the index variables are
   the record's, and nothing inside it is a question. What reads the record this way: the
   {prevPanel.x} / {nextRow.x} neighbours of the first and last object of a page, and
   templateVisibleIf / rowsVisibleIf, which decide the page before any object exists. It is never
   written through. */
class RecordValueItem extends QuestionRecordItem {
  constructor(data: QuestionRecordsModel, private recordIndex: number, private record: any,
    private variableName: string, private createContext: (item: RecordValueItem) => IValueGetterContext) {
    super(data);
  }
  public reset(recordIndex: number, record: any): void {
    this.recordIndex = recordIndex;
    this.record = record;
  }
  public getValueGetterContext(): IValueGetterContext {
    return this.createContext(this);
  }
  public getQuestionsByValueName(name: string, caseInsensitive?: boolean): Array<Question> {
    return [];
  }
  public getVariableName(): string {
    return this.variableName;
  }
  protected getQuestionByName(name: string): IQuestion {
    return null;
  }
  public getIndex(): number {
    return this.recordIndex;
  }
  public getAllValues(): any {
    return this.record || {};
  }
  public setValue(name: string, newValue: any): void { }
  public setComment(name: string, newValue: string, locNotification: boolean): void { }
  public get questions(): Array<Question> {
    return [];
  }
}
/* The converter of a record field for the value getter contexts (getFieldValueConverter): the template
   question that stores the field converts a stored value, so a record without a row or a panel is
   converted too (Bug#12122). */
export function getRecordFieldValueConverter(question: QuestionRecordsModel, name: string): (val: any) => any {
  const template = question["getRecordTemplateQuestion"](name);
  return !!template ? (val: any): any => template.getExpressionValue(val) : undefined;
}
// A records value as an array of records: [] for any other value (an empty answer, a keyed one).
function asRecords(value: any): Array<any> {
  return Array.isArray(value) ? value : [];
}
/* A copy of a records value taken before it is replaced: an array value is updated in place
   (Base.setArrayPropertyDirectly). A value that is not an array is kept as it is - a keyed answer is
   never turned into one. */
function copyRecords(value: any): any {
  return Array.isArray(value) ? [].concat(value) : value;
}
// A value whose plain records are copies of their own, an object of a class kept: a record's edit goes into the copy.
function copyPlainRecords(value: any): any {
  const copy = (record: any): any => isPlainObject(record) ? Object.assign({}, record) : record;
  if (Array.isArray(value)) return value.map(copy);
  if (!isPlainObject(value)) return value;
  const res: any = {};
  Object.keys(value).forEach((key: string): void => { res[key] = copy(value[key]); });
  return res;
}
/* getItem is typed to answer a record item, but the dynamic panel answers its panel's data: in design
   mode the template panel shown takes the survey's data once its survey impl is set again. */
function isRecordItem(item: QuestionRecordItem): boolean {
  return item instanceof QuestionRecordItem;
}
// The keys of a question's answer in a record: its value name and its comment key, the keys clearValue() removes.
function getRecordAnswerKeys(name: string): Array<string> {
  return [name, Helpers.getCommentKey(name)];
}
/* The choices of such a question come from a request: they are not known here, and a temporary
   object would send it. A file question would download its files. A question that holds records of
   its own is not cleaned up without an object either. The select and file questions are recognized
   by their serializer type: this module does not import those classes. */
function isRecordCleanupSkipped(template: Question): boolean {
  if (template instanceof QuestionRecordsModel || template.isDescendantOf("file")) return true;
  if (!template.isDescendantOf("selectbase")) return false;
  const byUrl = template.getPropertyValue("choicesByUrl");
  return !!byUrl && !!byUrl.url || template.getPropertyValue("choicesLazyLoadEnabled") === true;
}
/* The JSON of a panel the records clean-up builds, without the questions it does not judge (names),
   at any depth: they are not created, so they start no request. */
export function removeRecordCleanupSkipped(json: any, names: Array<string>): any {
  if (names.length === 0 || !json) return json;
  ["elements", "questions", "templateElements"].forEach((key: string): void => {
    if (!Array.isArray(json[key])) return;
    json[key] = json[key].filter((el: any): boolean => !el || names.indexOf(el.name) < 0);
    json[key].forEach((el: any): void => { if (!!el && el.type === "panel") removeRecordCleanupSkipped(el, names); });
  });
  return json;
}
/* The serializer entries of the paging, the sort and the filter of a records question.
   pageSize shows in the property grid.
   sortCriteria shows there too, whatever allowSort says - a designer's initial sort applies without
   letting respondents re-sort. Creator edits its items in place, a row per item with field and direction
   (SortCriterion: the survey and the field choices); uniqueProperty marks field as the column whose
   values must not repeat.
   filterExpression stays hidden and only loads from and saves to JSON.
   sortCriteria is an array of sortcriterion objects (the shape of calculatedValues); an element that
   is a plain string is not a criterion and has no shorthand.
   filterExpression is a plain string rather than ":condition"/":expression", because both of those
   make JsonObjectProperty.isExpression true, and everything that discovers expressions by type -
   Base.validateExpressions(), the linter - would then read it with the survey as the variable
   context, while its variables are record fields.
   All three are stored in the hash under their own names (pagingStateKeys). The respondent's sort
   (allowSort, maxSortLevel) follows them; the matrix adds showSortBar.
   The sort properties show on the dynamic types; the Multi-Select Matrix hides them again in its own
   list, for good. */
export function getRecordViewProperties(): Array<any> {
  return [{ name: pagingStateKeys.pageSize + ":number", default: 0, minValue: 0 },
    { name: pagingStateKeys.sortCriteria + ":sortcriteria", className: "sortcriterion", isArray: true, uniqueProperty: "field" },
    { name: pagingStateKeys.filterExpression, default: "", visible: false },
    { name: "allowSort:boolean", default: false },
    { name: "maxSortLevel:number", default: 1, minValue: 1, visibleIf: isSortAllowed, dependsOn: ["allowSort"] }];
}
// The respondent's sort settings show in the property grid while the question allows sorting.
export function isSortAllowed(obj: any): boolean {
  return !!obj && obj.allowSort === true;
}
/* The question properties the records bar shows (updateRecordsBar): the page count of the pager; the
   sort, the opt-in, the level limit of "+", the collapse, the mobile mode and the states that disable the sort bar; and the
   question's own title location and title, which decide where the sort bar goes (sortBarLocation). The matrix
   adds its own: showSortBar and the header row's inputs (QuestionMatrixDropdownModelBase.onPropertyValueChanged). */
const recordsBarInputs = [pagingStateKeys.pageCount, pagingStateKeys.sortCriteria, "allowSort", "maxSortLevel", "state",
  "_isMobile", "isDataLoading", pagingStateKeys.isPageMovePending, "titleLocation", "title"];
export function isVisibleInTemplate(q: Question, template: PanelModelBase): boolean {
  let el: any = q;
  while(!!el && el !== template) {
    if (!el.visible) return false;
    el = el.parent;
  }
  return true;
}
/* The title the sort bar shows for a template question. The template belongs to no record, so the
   record piping ({panel.x}, {panelIndex}, {row.x}, {rowIndex}) has nothing to resolve: the unprocessed
   title is taken with every placeholder stripped, and the name when nothing is left. The title is read
   in the owner's locale: the detail panel of a matrix belongs to no survey, so its questions have none. */
function getTemplateQuestionSortTitle(q: Question, owner: ILocalizableOwner): string {
  const title = new LocalizableString(owner);
  title.sharedData = q.locTitle;
  const res = (title.pureText || "").replace(/\{[^}]*\}/g, "").replace(/\s+/g, " ").trim();
  return res || q.name;
}
/* The count properties of a type with a record count, named after its entity: rowCount, minRowCount,
   maxRowCount and rowCountExpression for "Row". A type makes one (getRecordCountNamesOf), and its
   getRecordCountNames and its Serializer entries both read it. */
export interface IRecordCountNames { entity: string, count: string, minCount: string, maxCount: string, countExpression: string }
export function getRecordCountNamesOf(entity: string): IRecordCountNames {
  const name = entity.charAt(0).toLowerCase() + entity.substring(1);
  return { entity: entity, count: name + "Count", minCount: "min" + entity + "Count", maxCount: "max" + entity + "Count",
    countExpression: name + "CountExpression" };
}
// A temporary row or panel of the records clean-up (createRecordCleanupObject).
export interface IRecordCleanupObject {
  item: QuestionRecordItem;
  runCondition(properties: HashTable<any>): void;
  clearIncorrectValues(): void;
  // A quiet validation: false when a question of the object has an error; nothing is shown.
  validate(): boolean;
  dispose(): void;
}
// The visibility of template elements in one record after another (createRecordElementVisibility).
export interface IRecordElementVisibility {
  reset(index: number, record: any): void;
  isVisible(el: Question | PanelModelBase): boolean;
}
// A record object as the single-input steps see it: a matrix row or a dynamic panel.
interface ISingleInputRecord {
  visibleQuestions: Array<Question>;
  hasValueAnyQuestion(visibleOnly?: boolean): boolean;
}

interface IRecordsSingleInputSummaryOptions<TRecord> {
  noEntriesText: LocalizableString;
  editText: LocalizableString;
  removeText: LocalizableString;
  getTitle: (record: TRecord) => LocalizableString;
  canRemove: (record: TRecord) => boolean;
  remove: (record: TRecord) => void;
}

// The single-input steps of a records question: a step is a visible question of a record.
export abstract class QuestionRecordsSingleInputBehavior<TRecord extends ISingleInputRecord> extends QuestionSingleInputBehavior {
  protected get recordsQuestion(): QuestionRecordsModel {
    return this.question as QuestionRecordsModel;
  }
  public getSingleInputAddTextCore(): string {
    return this.recordsQuestion["getRecordAddText"]();
  }
  public singleInputAddItemCore(): void {
    this.recordsQuestion["addRecordFromUI"]();
  }
  protected abstract getRecords(): Array<TRecord>;
  // A static matrix never stops on a summary. Dynamic matrix and dynamic panel do.
  protected isSummaryProgressStep(): boolean {
    return false;
  }
  public getProgressStepCount(): number {
    const questions = this.getProgressQuestions();
    if (!questions) return 1;
    let count = 0;
    for (let i = 0; i < questions.length; i++) {
      count += this.getProgressStepCountOf(questions[i]);
    }
    return Math.max(1, count);
  }
  public getProgressStepIndex(): number {
    const questions = this.getProgressQuestions();
    const current = this.singleInputQuestion;
    if (!questions || !current) return 0;
    let offset = 0;
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (q === current) return offset + (q === this.question ? 0 : q.getProgressStepIndex());
      offset += this.getProgressStepCountOf(q);
    }
    return 0;
  }
  // undefined: nested single input is off, the question is one step at index 0.
  private getProgressQuestions(): Array<Question> {
    if (!this.supportNestedSingleInput()) return undefined;
    return this.collectProgressQuestions();
  }
  // The question itself is the summary step: one step, not its own nested steps.
  private getProgressStepCountOf(q: Question): number {
    return q === this.question ? 1 : q.getProgressStepCount();
  }
  private collectProgressQuestions(): Array<Question> {
    this.recordsQuestion["syncPageSizeWithMode"]();
    const res = new Array<Question>();
    this.getRecords().forEach(record => {
      record.visibleQuestions.forEach(q => res.push(q));
    });
    if (this.isSummaryProgressStep()) res.push(this.question);
    return res;
  }
  // Not always a record: the lookup is also asked for the question itself and for its parents.
  protected abstract getRecordOfQuestion(question: Question): TRecord;
  protected abstract isRecordValid(record: TRecord): boolean;

  // Single-input mode is its own paging and walks every record: the list is told before they are read.
  protected getSingleInputQuestionsCore(question: Question, checkDynamic: boolean): Array<Question> {
    this.recordsQuestion["syncPageSizeWithMode"]();
    return super.getSingleInputQuestionsCore(question, checkDynamic);
  }
  // The steps of a question that adds and removes records: the questions of every record that is
  // empty or invalid, the questions of the current record when it is complete, and the summary.
  protected getDynamicSingleInputQuestions(question: Question, checkDynamic: boolean): Array<Question> {
    this.recordsQuestion["syncPageSizeWithMode"]();
    const unfinished = new Array<Question>();
    if (checkDynamic) {
      const records = this.getRecords();
      for (let i = 0; i < records.length; i ++) {
        const record = records[i];
        if (!record.hasValueAnyQuestion(true) || !this.isRecordValid(record)) {
          this.addRecordQuestions(unfinished, record);
        }
      }
    }
    const res = new Array<Question>();
    if (!!question && question !== this.question && unfinished.indexOf(question) < 0) {
      this.addRecordQuestions(res, this.getRecordOfQuestion(question));
    }
    unfinished.forEach(q => res.push(q));
    if (this.singleInputSummaryShown && res.length > 0) {
      res.unshift(this.question);
    }
    res.push(this.question);
    return res;
  }
  private addRecordQuestions(res: Array<Question>, record: TRecord): void {
    if (!!record) {
      record.visibleQuestions.forEach(q => res.push(q));
    }
  }
  protected getSingleQuestionOnChange(index: number): Question {
    const records = this.getRecords();
    if (records.length > 0) {
      if (index < 0 || index >= records.length) index = records.length - 1;
      const vQs = records[index].visibleQuestions;
      if (vQs.length > 0) {
        return vQs[0];
      }
    }
    return null;
  }
  protected singleInputMoveToFirstCore(): void {
    const question = this.question.singleInputQuestion;
    if (!!question) {
      this.editRecord(this.getRecordOfQuestion(question));
    }
  }
  protected editRecord(record: TRecord): void {
    if (!record) return;
    const qs = record.visibleQuestions;
    // The summary step asks for the record of the question itself, which is not a record.
    if (Array.isArray(qs) && qs.length > 0) {
      this.setSingleInputQuestion(qs[0]);
    }
  }
  protected createRecordsSummary(options: IRecordsSingleInputSummaryOptions<TRecord>): QuestionSingleInputSummary {
    this.recordsQuestion["syncPageSizeWithMode"]();
    const res = new QuestionSingleInputSummary(this.question, options.noEntriesText);
    const items = new Array<QuestionSingleInputSummaryItem>();
    this.getRecords().forEach(record => {
      const locText = options.getTitle(record);
      const btnEdit = new Action({ locTitle: options.editText, action: () => { this.editRecord(record); } });
      const btnRemove = options.canRemove(record) ?
        new Action({ locTitle: options.removeText, action: () => { options.remove(record); } }) : undefined;
      items.push(new QuestionSingleInputSummaryItem(locText, btnEdit, btnRemove));
    });
    res.items = items;
    return res;
  }
}

/* getRecord of the options of an event about a row or a panel (RecordEventMixin): the questions build
   these options and take it from here. It reads when a handler calls it: the cell events fire once
   per cell, and a copy of the record for each would cost. item: the row, or the panel; a dynamic
   panel's panel reaches its record through its record item (panel.data). Anything else - a panel
   that is not a dynamic panel's, no item - reads null. */
export function addRecordGetter<T>(options: T, item: any): T & { getRecord: () => any } {
  const recordItem = item instanceof QuestionRecordItem ? item :
    (!!item && item.data instanceof QuestionRecordItem ? item.data : undefined);
  const res = <T & { getRecord: () => any }>options;
  res.getRecord = (): any => !!recordItem ? recordItem.getRecord() : null;
  return res;
}
