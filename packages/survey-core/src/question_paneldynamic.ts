import type { ChangedKeys } from "./conditions/conditionProcessValue";
import { getNameOfSuffixedKey, HashTable, Helpers } from "./helpers";
import { copyPlainValue } from "./utils/utils";
import type { QuestionExpressionModel } from "./question_expression";
import {
  IElement,
  IQuestion,
  IPanel,
  ISurveyData,
  ISurvey,
  ISurveyImpl,
  ITextProcessor,
  IProgressInfo,
  IPlainDataOptions,
  ISurveyDynamicPanelCallbacks
} from "./base-interfaces";
import { SurveyElement } from "./survey-element";
import { LocalizableString } from "./localizablestring";
import { Base, IExpressionValidationOptions, IExpressionValidationResult } from "./base";
import { Question, IConditionObject, IQuestionPlainData, ValidationContext, QuestionValueType, IVerifyDataContext, NestedElementVisit, NestedWalkBuild } from "./question";
import { PanelModel, PanelModelBase } from "./panel";
import { JsonObject, Serializer } from "./jsonobject";
import { property, propertyArray } from "./decorators";
import { QuestionFactory } from "./questionfactory";
import { settings } from "./settings";
import { toCssClasses } from "./utils/cssClassBuilder";
import { Scope, ValueScope } from "./utils/scope";
import { Event } from "./event";
import { ActionContainer } from "./actions/container";
import { Action, IAction } from "./actions/action";
import { AdaptiveActionContainer } from "./actions/adaptive-container";
import { ITheme } from "./themes";
import { PanelDynamicActions, PanelDynamicTabbedMenuItem } from "./paneldynamic-actions";
import { PanelDynamicAnimation } from "./paneldynamic-animation";
import { QuestionSingleInputSummary } from "./questionSingleInputSummary";
import { getLocaleString } from "./surveyStrings";
import { IValueGetterContext, IValueGetterContextGetValueParams, IValueGetterInfo } from "./conditions/conditionProcessValue";
import { QuestionSingleInputBehavior } from "./question_singleinput_behavior";
import { IDataSourceField, IDataSource } from "./data-source/data-source-interfaces";
import { addFilterRecordKey, collectFilterRecordKeys, getFilterFieldsForQuestions, IDataSourceFilterField, IFilterRecordKeys, isFilterRecordKeyExcluded, isRecordFieldName } from "./data-source/data-source-filter-fields";
import { IRecordIndexFollower, RecordIndexEvent, RecordRemap, isRecordListChange, toKnownRemap } from "./records/records-index-followers";
import {
  QuestionRecordItemGetterContext, QuestionRecordItem, QuestionRecordsValueGetterContext, QuestionRecordsModel, NestedWalkItem, NestedWalkItemVisit,
  QuestionRecordsSingleInputBehavior, IRecordTarget, IRecordRemoval, IRecordElementVisibility, IRecordCleanupObject, removeRecordCleanupSkipped,
  IRecordCountNames, getRecordCountNamesOf, getRecordViewProperties, addRecordGetter, isVisibleInTemplate
} from "./question_records";
import { deleteObjectPaths, setValueByPath } from "./nested-data/data-object-utils";
import { addPlainDataWithChoicePanels } from "./nested-data/choice-panels";
import { getRecordNestingKeys } from "./nested-data/record-key-level";

export class PanelDynamicItemGetterContext extends QuestionRecordItemGetterContext {
  protected getNextName(): string {
    return settings.expressionVariables.nextPanel;
  }
  protected getPrevName(): string {
    return settings.expressionVariables.prevPanel;
  }
  protected getSpecificValue(params: IValueGetterContextGetValueParams): IValueGetterInfo {
    const path = params.path;
    if (path.length > 1 && path[0].name.toLocaleLowerCase() === settings.expressionVariables.parentPanel.toLocaleLowerCase()) {
      const q = this.item.data;
      if (!!q && !!q.parentQuestion && !!q.parent && !!(<PanelModel>q.parent).data) {
        path[0] = Object.assign({}, path[0], { name: this.variableName });
        params.isRoot = true;
        return (<QuestionPanelDynamicItem>(<PanelModel>q.parent).data).getValueGetterContext().getValue(params);
      }
    }
    return null;
  }
  getTextValue(name: string, value: any, isDisplayValue: boolean): string {
    name = name.toLocaleLowerCase();
    if ([this.indexVar, this.visIndexVar].indexOf(name) > -1 && value > -1) {
      value ++;
    }
    return super.getTextValue(name, value, isDisplayValue);
  }
  private get indexVar() { return settings.expressionVariables.panelIndex.toLocaleLowerCase(); }
  private get visIndexVar() { return settings.expressionVariables.visiblePanelIndex.toLocaleLowerCase(); }
  protected getItemVariableNames(): Array<string> {
    return [settings.expressionVariables.panelIndex, settings.expressionVariables.visiblePanelIndex];
  }
  protected getRelatedItemNames(): Array<string> {
    return [settings.expressionVariables.parentPanel];
  }
  protected getItemValue(name: string): any {
    name = name.toLocaleLowerCase();
    if (name === this.indexVar) {
      return this.getRecordNumber();
    }
    if (name == this.visIndexVar) {
      return this.visibleIndex;
    }
    return undefined;
  }
}

export class PanelDynamicValueGetterContext extends QuestionRecordsValueGetterContext {
  // An empty path goes on to the record the index names.
  protected hasDesignValue(params: IValueGetterContextGetValueParams): boolean {
    return params.path.length > 0;
  }
  // A template question answers the rest of the path.
  protected getDesignValue(params: IValueGetterContextGetValueParams): IValueGetterInfo {
    const path = params.path;
    const q = (<QuestionPanelDynamicModel>this.question).template.getQuestionByName(path[0].name);
    if (!q) return { isFound: false };
    path.shift();
    return path.length === 0 ? { isFound: true } : q.getValueGetterContext().getValue(params);
  }
}

export class QuestionPanelDynamicItem extends QuestionRecordItem {
  private panelValue: PanelModel;
  // isLight: the questions are attached without running their conditions; the owner runs them later.
  constructor(public data: QuestionPanelDynamicModel, panel: PanelModel, isLight?: boolean) {
    super(data);
    this.data = data;
    this.panelValue = panel;
    this.setSurveyImpl(isLight);
  }
  public get panel(): PanelModel {
    return this.panelValue;
  }
  public setSurveyImpl(isLight?: boolean) {
    this.panel.setSurveyImpl(this, isLight);
  }
  public getValueGetterContext(): IValueGetterContext {
    return new PanelDynamicItemGetterContext(this);
  }
  public getVariableName(): string {
    return settings.expressionVariables.panel;
  }
  protected getQuestionByName(name: string): IQuestion {
    return this.panel.getQuestionByName(name);
  }
  protected getScopeElements(): Array<IElement> {
    return this.panel.elements;
  }
  // The window-local RECORD index: what the owner's storage is addressed by. The number the
  // respondent sees ({panelIndex}) adds the window offset of a source that pages itself.
  public getIndex(): number {
    return this.getOwnRecordIndex();
  }
  // The panel's position among the visible records of the whole list ({visiblePanelIndex} - 1).
  public get visibleIndex(): number {
    return !!this.data ? this.getOwnVisibleIndex() : -1;
  }

  public get questions(): Array<Question> {
    return this.panel.questions;
  }
  protected onQuestionPushed(question: Question, val: any): void {
    question.initDataUI();
  }
  // An onUpdatePanelCssClasses handler computes the panel's classes from its record: only the panel's own are dropped.
  protected onRecordChanged(): void {
    if (!!this.panel && this.data["hasSurveyHandlers"](["onUpdatePanelCssClasses"])) {
      this.panel["clearCssClasses"]();
    }
  }
  /* The panel is kept for another record (QuestionPanelDynamicModel.rebindPanels). The base resets and
     fills its questions; what the panel and its nested panels hold themselves goes too: their errors, and
     the state a nested panel was collapsed or expanded to for the old record - a new panel takes the
     template's. The panel's own state follows panelsState after the rebind (setPanelsState). */
  public rebindToRecord(record: any): void {
    super.rebindToRecord(record);
    this.resetPanelForAnotherRecord(this.panel, this.data.template);
  }
  // The panel's visibleIf (the template's, unless the records decide it) or a nested panel's.
  public isAsyncConditionRunning(): boolean {
    const isRunning = (panel: PanelModelBase): boolean => panel.isAsyncExpressionRunning ||
      panel.elements.some((el: IElement): boolean => el.isPanel && isRunning(<PanelModelBase><any>el));
    return isRunning(this.panel);
  }
  private resetPanelForAnotherRecord(panel: PanelModelBase, template: PanelModelBase): void {
    panel.errors = [];
    panel.elements.forEach((el: IElement): void => {
      if (!el.isPanel) return;
      const nested = <PanelModel><any>el;
      const templateEl = <PanelModel><any>template.getElementByName(nested.name);
      const state = !!templateEl ? templateEl.state : "default";
      if (nested.state !== state) {
        nested.state = state;
      }
      this.resetPanelForAnotherRecord(nested, template);
    });
    // The mark of the last validation, which the title classes read: after the nested elements', which it reads.
    panel.updateContainsErrors();
  }
  // The panel clears its nested panels' own errors and its own as well.
  public clearErrors(): void {
    this.panel.clearErrors();
  }
}

export class QuestionPanelDynamicTemplateSurveyImpl implements ISurveyImpl {
  constructor(public data: QuestionPanelDynamicModel) { }
  getSurveyData(): ISurveyData {
    return null;
  }
  getSurvey(): ISurvey {
    return this.data.getSurvey();
  }
  getTextProcessor(): ITextProcessor {
    return null;
  }
}

/* A panel removal (QuestionRecordsModel.removeResolvedRecord) with what the panel decided before the
   splice: the panel's position in visiblePanels, and the panel that takes over when the current one is
   removed (getRemovalSuccessor). */
interface IPanelRemoval extends IRecordRemoval {
  visiblePosition: number;
  successor: { panel: PanelModel, visibleIndex: number };
}

// The count properties of the dynamic panel: getRecordCountNames and the Serializer entries read them.
const panelCountNames = getRecordCountNamesOf("Panel");
/* PB01: the survey events a new panel fires for its questions, its element and its actions
   (canRebindOwnItems). A handler sets them up for the record of the panel, and a kept panel is neither
   created nor mounted again for the new record. The css class events too: an element keeps the classes a
   handler computed for its record. onDynamicPanelAdded: what a handler set up on an added panel would
   stay with the panel's position and reach another record; a rebuild drops it. */
const panelCreationEvents = ["onQuestionCreated", "onAfterRenderQuestion", "onAfterRenderQuestionInput", "onAfterRenderPanel",
  "onGetQuestionTitleActions", "onGetPanelTitleActions", "onGetPanelFooterActions", "onUpdateQuestionCssClasses",
  "onUpdatePanelCssClasses", "onDynamicPanelAdded"];

/**
  * A class that describes the Dynamic Panel question type.
  *
  * Dynamic Panel allows respondents to add panels based on a panel template and delete them. Specify the [`templateElements`](https://surveyjs.io/form-library/documentation/questionpaneldynamicmodel#templateElements) property to configure panel template elements.
  *
  * [View Demo](https://surveyjs.io/form-library/examples/questiontype-paneldynamic/ (linkStyle))
  */
export class QuestionPanelDynamicModel extends QuestionRecordsModel {
  private templateValue: PanelModel;
  private internalValueChangeScope: Scope = new Scope();
  private changingValueQuestionsScope: ValueScope<Array<Question>> = new ValueScope<Array<Question>>();
  public get dynamicPanelCallbacks(): ISurveyDynamicPanelCallbacks {
    return this.survey as ISurveyDynamicPanelCallbacks;
  }

  renderModeChangedCallback: () => void;
  panelCountChangedCallback: () => void;
  currentIndexChangedCallback: () => void;

  constructor(name: string) {
    super(name);
    this.createNewArray("panels",
      (panel: PanelModel) => { this.onPanelAdded(panel); },
      (panel: PanelModel) => { this.onPanelRemoved(panel); });
    this.createNewArray("visiblePanels");
    this.templateValue = this.createAndSetupNewPanelObject();
    this.template.renderWidth = "100%";
    this.template.selectedElementInDesign = this;

    this.template.addElementCallback = (element) => {
      this.watchRecordTemplateElement(<SurveyElement><any>element);
      this.rebuildPanels();
      this.updateRecordsBar();
    };
    this.template.removeElementCallback = (element) => {
      this.unwatchRecordTemplateElement(<SurveyElement><any>element);
      this.rebuildPanels();
      this.updateRecordsBar();
    };
    this.template.onPropertyChanged.add((sender: Base, options: any) => {
      // Its elements added or removed too: the panels a batch creates after the change have it.
      this.dropNewPanelsJson();
      if (options.name === "title") {
        this.propertyValueChanged("templateTitle", options.oldValue, options.newValue);
      }
      if (options.name === "description") {
        this.propertyValueChanged("templateDescription", options.oldValue, options.newValue);
      }
    });
    this.addExpressionProperty("panelCountExpression",
      (obj: Base, res: any) => { this.setRecordCountByExpression(res); });
  }
  protected onPropertyValueChanged(name: string, oldValue: any, newValue: any): void {
    super.onPropertyValueChanged(name, oldValue, newValue);
    if (name === "panelsState") {
      this.setPanelsState();
    }
    if (name === "templateTitlePlaceholder") {
      this.panelsCore.forEach((panel: PanelModel) => panel.locTitle.strChanged());
    }
    // The pager shows in list mode only (showPager).
    if (name === "displayMode") {
      this.updateRecordsBar();
    }
    if (name === "allowAddPanel" || name === "panelCountExpression") {
      this.updateNoEntriesTextDefaultLoc();
    }
    const templateProps = ["templateQuestionTitleLocation", "templateQuestionTitleWidth"];
    if (templateProps.indexOf(name) > -1) {
      const panels = this.visiblePanelsCore;
      if (panels) panels.forEach((panel) => { panel.updateElementCss(true); });
    }
    if (name === "showQuestionNumbers" && this.survey) {
      this.lifecycleCallbacks.questionVisibilityChanged(this, this.visible, true);
    }
    if (name === "tabAlign" && this.isRenderModeTab) {
      this.dynamicActions.updateTabbedMenuCss();
    }
  }
  public dispose(): void {
    super.dispose();
    this.template.elements.forEach((element: IElement): void => { this.unwatchRecordTemplateElement(<SurveyElement><any>element); });
    this.templateValue.dispose();
  }
  /* The panels go with the question, before the list: the ones kept for a later dispose (still animated
     out) and the live ones, with their actions; then the actions and the toolbars. In design mode a
     panel can be the template, which goes in dispose. */
  protected disposeRecordObjects(): void {
    const left = this.panelsToDispose;
    this.panelsToDispose = [];
    left.forEach((panel: PanelModel): void => { this.disposePanelObject(panel); });
    this.panelsCore.filter((panel: PanelModel): boolean => panel !== this.template)
      .forEach((panel: PanelModel): void => { this.disposePanelObject(panel); });
    if (!!this.actionsValue) {
      this.actionsValue.dispose();
    }
  }
  // The footer toolbar, the tabbed menu and the remove buttons (PanelDynamicActions); created on first use.
  private actionsValue: PanelDynamicActions;
  private get dynamicActions(): PanelDynamicActions {
    if (!this.actionsValue) {
      const question = this;
      this.actionsValue = new PanelDynamicActions({
        question: question,
        get canGoToNextRecord(): boolean { return question.canGoToNextRecord; },
        get isRebuildingPanels(): boolean { return question.isRebuildingPanels; },
        getVisiblePanels: (): Array<PanelModel> => question.visiblePanelsCore,
        getPanelVisibleIndex: (panel: PanelModel): number => question.getPanelVisibleIndex(panel),
        createActionContainer: (): ActionContainer => question.createActionContainer(),
        disposeLeftObject: (obj: { dispose(): void }): void => { question.disposeLeftObject(obj); }
      });
    }
    return this.actionsValue;
  }
  // The animation of the rendered panels (PanelDynamicAnimation).
  private animationValue: PanelDynamicAnimation;
  private get dynamicAnimation(): PanelDynamicAnimation {
    if (!this.animationValue) {
      const question = this;
      this.animationValue = new PanelDynamicAnimation({
        question: question,
        get renderedPanels(): Array<PanelModel> { return question._renderedPanels; },
        set renderedPanels(val: Array<PanelModel>) { question._renderedPanels = val; },
        getPanels: (): Array<PanelModel> => question.panelsCore,
        getPanelVisibleIndex: (panel: PanelModel): number => question.getPanelVisibleIndex(panel),
        disposeLeftPanels: (rendered: Array<PanelModel>): void => { question.disposeLeftPanels(rendered); }
      });
    }
    return this.animationValue;
  }
  public validateExpressions(options: IExpressionValidationOptions = { functions: true, variables: true, semantics: true }): IExpressionValidationResult[] {
    if (!this.useTemplatePanel) {
      new QuestionPanelDynamicItem(this, this.template);
    }
    const res = super.validateExpressions(options);
    if (!this.useTemplatePanel) {
      this.setTemplatePanelSurveyImpl();
    }
    return res;
  }
  private get isValidatingExpressions(): boolean {
    return !this.useTemplatePanel && this.template.data instanceof QuestionPanelDynamicItem;
  }
  public getFirstQuestionToFocus(withError: boolean): Question {
    const panels = this.currentPanel ? [this.currentPanel] : this.visiblePanelsCore;
    for (let panel of panels) {
      const res = panel.getFirstQuestionToFocus(withError);
      if (!!res) return res;
    }
    if (this.showAddPanelButton && (!withError || this.currentErrorCount > 0)) return this;
    return null;
  }
  protected getFirstInputElementId(): string | (() => HTMLElement) {
    if (this.getFirstQuestionToFocus(false) === this) return () => this.addPanelAction.getInputElement();
    return super.getFirstInputElementId();
  }
  public setSurveyImpl(value: ISurveyImpl, isLight?: boolean): void {
    super.setSurveyImpl(value, isLight);
    this.setTemplatePanelSurveyImpl();
    this.setPanelsSurveyImpl();
    this.syncPageSizeWithSurvey();
  }
  // A hidden panel keeps its record at completion: only the questions inside it are cleared.
  protected isHiddenRecordInFilteredData(): boolean {
    return true;
  }
  // The stored record, whether or not it has a panel and empty or not.
  protected addFilteredRecordValue(index: number, item: QuestionRecordItem, add: (value: any) => void): void {
    add(this.getListRecordAt(index));
  }
  protected getItemVisibleIndex(item: ISurveyData): number {
    if (item instanceof QuestionPanelDynamicItem) return this.getPanelVisibleIndex(item.panel);
    return this.getRecordItemVisibleIndex(item);
  }
  // The item of the panel at a position among the visible panels (getItemByVisibleIndex).
  protected getVisibleItemAt(position: number): QuestionRecordItem {
    const panels = this.visiblePanels;
    return position >= 0 && position < panels.length ? <QuestionRecordItem>panels[position].data : undefined;
  }
  protected getRecordItemVariableName(): string {
    return settings.expressionVariables.panel;
  }
  protected createRecordItemContext(item: QuestionRecordItem): IValueGetterContext {
    return new PanelDynamicItemGetterContext(item);
  }
  // The item {panel[index].x} reads. index is a record index; a record the page does not show is
  // read as a value.
  // QuestionRecordsModel hook of getExpressionItem: reading the panels builds them.
  protected getBuiltItemForExpression(position: number): QuestionRecordItem {
    const panels = this.panels;
    return position < panels.length ? <QuestionRecordItem>panels[position].data : null;
  }
  /**
   * Specifies the data source that supplies records for this Dynamic Panel.
   *
   * Each record provides the values for one panel created from the template. The question sends edits, panel additions, and panel deletions to the source when it supports those operations. The records stay in your database and are not included in [`survey.data`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#data).
   *
   * Assign `dataSource` in JavaScript code using dot notation. The following code connects a Dynamic Panel named `orders` to an API that returns `{ items, total }`. The API accepts a zero-based `offset` and an optional `limit`. When `limit` is omitted, it returns all remaining orders.
   *
   * ```js
   * const orders = survey.getQuestionByName("orders");
   *
   * orders.pageSize = 25;
   * orders.dataSource = {
   *   capabilities: { paging: true },
   *
   *   async read({ skip, take }) {
   *     const params = new URLSearchParams({ offset: String(skip) });
   *     if (take > 0) {
   *       params.set("limit", String(take));
   *     }
   *
   *     const response = await fetch(`/api/orders?${params}`);
   *     if (!response.ok) {
   *       throw new Error(`Could not load orders (${response.status}).`);
   *     }
   *
   *     const { items, total } = await response.json();
   *     return { records: items, total };
   *   }
   * };
   * ```
   *
   * [`IDataSource` API Reference](https://surveyjs.io/form-library/documentation/api-reference/idatasource (linkStyle))
   * @since 3.3.1
   */
  public get dataSource(): IDataSource {
    return this.getDataSource();
  }
  public set dataSource(val: IDataSource) {
    this.setDataSource(val);
  }
  // The panels' read-only state, the empty text and the footer buttons follow the source.
  protected onSourceCapabilitiesChanged(): void {
    this.updatePanelsReadOnly();
    this.updateNoEntriesTextDefaultLoc();
    this.updateFooterActions();
  }
  // Reads the data source again (see QuestionRecordsModel.refreshSource).
  public refreshDataSource(): void | Promise<void> {
    return this.refreshSource();
  }
  // QuestionRecordsModel hook: a panel's questions keep their page states under the panel's record.
  protected getNestedStateQuestions(item: QuestionRecordItem): Array<Question> {
    return item instanceof QuestionPanelDynamicItem ? item.panel.questions : undefined;
  }
  // A question inside a nesting panel stores a key of the panel's object, no field of the record.
  protected getRecordTemplateQuestions(): Array<Question> {
    return this.getRecordTemplateFieldQuestions(this.template);
  }
  public getFilterFields(): Array<IDataSourceFilterField> {
    const template = this.template;
    return getFilterFieldsForQuestions(this.getRecordTemplateFieldQuestions(template), (q: Question): boolean => isVisibleInTemplate(q, template));
  }
  // A template question at any depth by its name or value name, a child of its record by its path, or a
  // path into a key the filter cannot filter by (see isRecordFieldName). A question inside a nesting panel is
  // no field (getRecordTemplateFieldQuestions).
  public hasRecordField(name: string): boolean {
    const keys: IFilterRecordKeys = { keys: [], excluded: [] };
    this.getRecordTemplateFieldQuestions(this.template).forEach((q: Question): void => {
      addFilterRecordKey(keys, q.name, isFilterRecordKeyExcluded(q));
      collectFilterRecordKeys(keys, q, "");
    });
    return isRecordFieldName(name, keys);
  }
  protected getRecordSortTemplate(): PanelModelBase {
    return this.template;
  }
  public getRecordsTemplate(): PanelModelBase {
    return this.template;
  }
  protected refreshRenderedPage(): void {
    this.updateRenderedPanels();
  }
  protected areObjectsBuilt(): boolean {
    return this.hasPanelBuildFirstTime && !this.useTemplatePanel;
  }
  /* QuestionRecordsModel hook of getRecordIndexAtCreatedPosition: a position past the last created one
     is a panel that is being built, and its record is the next one - what the positional code meant
     by items.length. */
  protected getRecordIndexOfMissingPosition(): number {
    return this.storedRecordCount;
  }
  // A sync is deferred while it is suspended, and the rendered panels follow it.
  protected syncPagingState(): void {
    if (!this.dataListValue) return;
    if (this.pagingSyncSuspendScope.isActive) {
      this.isPagingSyncPending = true;
      return;
    }
    super.syncPagingState();
    /* renderedPanels is a stored array and not a computed one: panels that appeared, disappeared or
       became hidden change which of them are on the page, and the panels are created before the
       value that holds their records is - the update they made then saw no records at all. */
    if (this.isPagingActive && !this.isUpdatingRenderedPanels) {
      this.updateRenderedPanels();
    }
  }
  // settings.panel.maxPanelCount limits the total number of panels while they are not split into pages.
  protected get maxRecordCountWithoutPaging(): number {
    return settings.panel.maxPanelCount;
  }
  protected onPageSizeAssigned(): void {
    this.updateRenderedPanels();
  }
  protected validateBuiltPageObjects(context: ValidationContext): boolean {
    return this.validateInPanels(context);
  }
  /* A full rebuild: the panels are re-created for the records the view - under paging, the page -
     now holds. It costs the per-panel state - collapsed/expanded state, panel errors, question
     state - except for a rebuild for a record shown or hidden or for records assigned from outside:
     it keeps the panels of the records that stay on the page, with their state (getPanelsToKeep),
     and creates and announces only the others. It fires no onDynamicPanelAdded: no record was added
     (Andrew's decision 2026-09-25); a question created by it is announced through
     survey.onQuestionCreated. It is the same path a remote read, a sort, a filter and an in-memory
     page change take, so there is one.
     The panels it replaces are disposed: a page visit would otherwise leave every dropdown of the
     page registered with its choicesFromQuestion source.
     QuestionRecordsModel hook: the panels' side of a list change (onDataListChanged). */
  protected rebuildFromDataList(isPageMove: boolean = false, isSort: boolean = false): void {
    if (this.isLoadingFromJson || this.useTemplatePanel || !this.hasPanelBuildFirstTime) return;
    // A page size that changed resets the list, and the reset has rebuilt the panels already.
    if (this.syncListPageSize()) return;
    this.runWithoutAnimations(() => {
      // Every panel that is created asks for a render and a paging sync: they are collapsed into one.
      this.runWithOneRender((): void => this.rebuildPanelsFromDataListCore(isPageMove, isSort));
    });
  }
  private rebuildPanelsFromDataListCore(isPageMove: boolean, isSort: boolean): void {
    this.rebuildingViewScope.run((): void => {
      this.runCurrentPanelChange((): void => { this.rebuildPanelsForView(isPageMove, isSort); });
    });
  }
  // While the panels are rebuilt for the view, the ones added and removed select nothing: restoreCurrentPanel chooses.
  private rebuildingViewScope: Scope = new Scope();
  private rebuildPanelsForView(isPageMove: boolean, isSort: boolean): void {
    this.decideRecordsVisibility();
    if (!this.isWritingRecords) {
      this.disposeLeftPanels(this._renderedPanels);
    }
    /* A sort, a cleared sort and a page move the list cuts keep the panels in list mode: each panel takes
       the record its position holds now (rebindPanels), and a renderer keeps their elements. Every other
       change, and every case getRebindRecordIndexes refuses, is rebuilt below. */
    const items = this.panelsCore.map((panel: PanelModel): QuestionRecordItem => <QuestionRecordItem>panel.data);
    const indexes = this.getRebindRecordIndexes(items, isPageMove, isSort);
    if (!!indexes) {
      this.rebindPanels(indexes);
      return;
    }
    const currentRecord = isPageMove || !this.getPropertyValue("currentPanel", null) ? -1 : this.getCurrentRecordIndex();
    /* Carousel and tab mode show one record: a rebuild that is not a page move - records replaced, a
       record hidden or shown ahead of it, a sort - keeps showing it, on whatever page it is now. */
    // Its pageChanged notification rebuilds the page that holds the record.
    if (currentRecord > -1 && !this.hasPendingVisibleIndex() && !this.isRenderModeList &&
      this.showPageOfRecord(currentRecord, (visibleIndex: number): void => { this.keepPendingVisibleIndex(visibleIndex); })) return;
    // The records the list materialized, also when it has just stopped paging (hasDataListView is false then).
    const records = this.dataList.getMaterializedIndexes();
    const count = records.length;
    const oldPanels: Array<PanelModel> = [].concat(this.panelsCore);
    const keptPanels = this.getPanelsToKeep(oldPanels, records);
    const kept = new Set<PanelModel>(keptPanels.values());
    this.keepNestedPageStatesOfPanels(oldPanels.filter((panel: PanelModel): boolean => !kept.has(panel)));
    const newPanels: Array<PanelModel> = [];
    const keptPositions = new Map<QuestionRecordItem, number>();
    records.forEach((recordIndex: number, position: number): void => {
      const panel = keptPanels.get(recordIndex);
      if (!!panel) {
        keptPositions.set(<QuestionRecordItem>panel.data, position);
      }
    });
    const isPanelsWalked = this.keptPanelPositionsScope.run(keptPositions, (): boolean => {
      return this.buildPanels((): void => {
        this.rebuildingPanelsScope.run((): void => {
          this.panelsCore.splice(0, this.panelsCore.length);
          this.runCreatingPanels(count - keptPanels.size, (): void => {
            for (let i = 0; i < count; i++) {
              // A new panel takes the record of its position (createNewPanelCore): it is pushed in place.
              let panel = keptPanels.get(records[i]);
              if (!panel) {
                panel = this.createNewPanel();
                newPanels.push(panel);
              }
              this.panelsCore.push(panel);
            }
          });
        });
        this.renderPanelsOfView(currentRecord);
      });
    });
    this.restoreNestedPageStates(newPanels);
    // A kept panel keeps the state the respondent gave it.
    this.panelsCore.forEach((panel: PanelModel, index: number): void => {
      if (!kept.has(panel)) {
        this.setPanelState(panel, index);
      }
    });
    this.runPanelsConditionAfterBuild(isPanelsWalked);
    this.updateFooterActions();
    this.updateNewPanelsVisibleIndex(0);
    this.restoreCurrentPanelByRecord(currentRecord);
    this.fireCallback(this.panelCountChangedCallback);
    this.updateTabbedMenuItems();
    this.disposePanels(oldPanels);
  }
  /* The panels follow a view change by rebinding (rebindItems): each one keeps its elements and takes
     the record its position holds now, and drops what it held for the old one (QuestionPanelDynamicItem
     .rebindToRecord). What a rebuild gives a new panel follows: its state from panelsState, the
     conditions, the footer actions and the question numbers. */
  private rebindPanels(indexes: Array<number>): void {
    const items = this.panelsCore.map((panel: PanelModel): QuestionPanelDynamicItem => <QuestionPanelDynamicItem>panel.data);
    this.rebindItems(items, indexes, (recordIndex: number): any => this.getListRecordAt(recordIndex));
    /* The texts that read the record or the panel number ({panelIndex}, {panel.x}) - titles, descriptions,
       markdown - announce their new values, as a panel's first rendering does (panelOnFirstRendering). */
    this.panelsCore.forEach((panel: PanelModel): void => { panel.locStrsChanged(); });
    this.setPanelsState();
    this.reRunCondition();
    this.updateFooterActions();
    this.updateNewPanelsVisibleIndex(0);
    this.fireCallback(this.panelCountChangedCallback);
  }
  /* The panels a rebuild keeps (getKeepItemsReason), by the record each one was built for: the ones whose
     record stays on the page. Without a view the panels follow the value by position, and a record
     index is a position: an assignment from outside that replaced the records keeps the panel at each
     index, which then takes the record assigned there, as without paging. */
  private getPanelsToKeep(panels: Array<PanelModel>, records: Array<number>): Map<number, PanelModel> {
    const res = new Map<number, PanelModel>();
    // Carousel and tab mode keep theirs too: the current panel is chosen again by its record (restoreCurrentPanelByRecord).
    if (!this.getKeepItemsReason()) return res;
    const onPage = new Set<number>(records);
    panels.forEach((panel: PanelModel): void => {
      if (!(panel.data instanceof QuestionPanelDynamicItem) || panel.isDisposed || this.leftItems.has(panel.data)) return;
      const recordIndex = this.getBuiltRecordIndex(panel.data);
      if (recordIndex > -1 && onPage.has(recordIndex) && !res.has(recordIndex)) {
        res.set(recordIndex, panel);
      }
    });
    return res;
  }
  // The panel's own reasons to rebuild on a sort and a page move; the common ones are canRebindItems'.
  protected canRebindOwnItems(): boolean {
    // Carousel and tab mode show one panel and keep their current record (showPageOfRecord).
    if (!this.isRenderModeList) return false;
    // PB01: a handler sets up a question, its element or its actions for the record of its panel.
    if (this.hasSurveyHandlers(panelCreationEvents)) return false;
    // Every question of the template, nested panels included.
    return this.template.questions.every((question: Question): boolean => this.canRebindTemplateQuestion(question));
  }
  private rebuildingPanelsScope: Scope = new Scope();
  private get isRebuildingPanels(): boolean {
    return this.rebuildingPanelsScope.isActive;
  }
  /* The panels func creates are stored with the values they wrote and their first conditions run. Each is
     built for a record the list holds (a view rebuild, an append for an assigned or inserted record), so it
     is built as for a stored record, conditions included (not for remote data). The records of a data
     source are shown with what the panels compute, defaults included, and it goes with their next update
     (runShowingRecords). */
  private buildPanels(func: () => void): boolean {
    try {
      return this.runBuildForStoredRecords(!this.isRemoteData, (): boolean => {
        this.prepareValueForPanelCreating();
        this.panelsBeforeCreating = [].concat(this.panelsCore);
        func();
        return this.setValueAfterPanelsCreating();
      });
    } finally {
      this.clearPanelsCreating();
    }
  }
  /* A panel that is still on screen - the one a carousel animates out, a removed one leaving the
     list - is disposed when its animation ends, not under it. */
  private panelsToDispose: Array<PanelModel> = [];
  // A panel still rendered waits for its animation; then it is disposed as any object that leaves (disposeLeftObject).
  private disposePanels(panels: Array<PanelModel>): void {
    panels.forEach((panel: PanelModel): void => {
      if (this.panelsCore.indexOf(panel) > -1) return;
      this.markPanelsLeft([panel]);
      if (panel.isDisposed) return;
      if (this._renderedPanels.indexOf(panel) > -1) {
        if (this.panelsToDispose.indexOf(panel) < 0)this.panelsToDispose.push(panel);
      } else {
        this.disposePanelObject(panel);
      }
    });
  }
  /* The items of panels that left panelsCore: removed, cut off by a lower panelCount, rebuilt or off the
     page. A question of such a panel can still be written - a kept reference, a deferred dispose - and
     writes nothing, as a cell question of a removed matrix row. A panel that is being created is not in
     panelsCore yet either, and writes. Held by the question: an item that is gone is dropped with it. */
  private leftItems: WeakSet<QuestionPanelDynamicItem> = new WeakSet<QuestionPanelDynamicItem>();
  private markPanelsLeft(panels: Array<PanelModel>): void {
    panels.forEach((panel: PanelModel): void => { if (!!panel.data)this.leftItems.add(<QuestionPanelDynamicItem>panel.data); });
  }
  private disposeLeftPanels(rendered: Array<PanelModel>): void {
    if (this.panelsToDispose.length === 0) return;
    const left = this.panelsToDispose.filter((panel: PanelModel): boolean => rendered.indexOf(panel) < 0);
    this.panelsToDispose = this.panelsToDispose.filter((panel: PanelModel): boolean => rendered.indexOf(panel) > -1);
    left.forEach((panel: PanelModel): void => { this.disposePanelObject(panel); });
  }
  private disposePanelObject(panel: PanelModel): void {
    if (panel.isDisposed) return;
    // A panel that left renderedPanels can still be on screen until the UI rerenders the question,
    // or one of its questions can still be writing.
    this.disposeLeftObject(panel, (): void => this.disposePanelObjectCore(panel));
  }
  /* The panel was never announced to the survey as added - it is built before it has one - so its
     questions are not announced as removed either: the guard an element moved between pages uses.
     Without it every page visit would fire onQuestionRemoved and recompute the survey's visible
     indexes once per question. */
  private disposePanelObjectCore(panel: PanelModel): void {
    if (panel.isDisposed) return;
    const survey = this.survey;
    const markElements = (container: PanelModel): void => {
      container.elements.forEach((el: any): void => {
        el.prevSurvey = survey;
        if (el.isPanel) markElements(el);
      });
    };
    markElements(panel);
    this.actionsValue?.disposeRemovePanelAction(panel);
    panel.dispose();
  }
  /* The current panel follows its record (QuestionRecordsModel keeps it renumbered); when that
     record left the view the first visible panel takes over. A move that crossed a page (Next on the
     last panel of a page, a currentIndex on another page, a Next that read the next window of a data
     source) names the visibleIndex it went to instead; it is taken once, on the rebuild of the page
     that holds it. */
  private restoreCurrentPanelByRecord(recordIndex: number): void {
    this.restoreCurrentPanel(this.takePendingVisibleIndex(), recordIndex);
  }
  // visibleIndex: where a move went, clamped to the page; undefined: the panel of recordIndex.
  private restoreCurrentPanel(visibleIndex: number, recordIndex: number): void {
    if (this.isRenderModeList || this.useTemplatePanel) return;
    const panel = this.getPanelToSelect(visibleIndex, recordIndex);
    this.setPropertyValue("currentPanel", null);
    this.currentPanel = panel;
  }
  private getPanelToSelect(visibleIndex: number, recordIndex: number): PanelModel {
    let panel: PanelModel = undefined;
    if (visibleIndex !== undefined) {
      panel = this.getVisiblePanelAt(visibleIndex);
    } else {
      const item = recordIndex < 0 ? undefined : <QuestionPanelDynamicItem>this.getItemByRecordIndex(recordIndex);
      panel = !!item ? item.panel : undefined;
    }
    return !!panel && panel.visible ? panel : this.visiblePanelsCore[0];
  }
  /* The panels the view shows render inside the build's buffer, as the build without a view renders each
     panel it pushes (setRecordCountCore): the values their nested containers write on their first render
     go with the build's one write, and run one conditions pass instead of one each. In tab and carousel
     mode that is the panel restoreCurrentPanelByRecord selects next. renderedPanels is still set once,
     after the run (runWithOneRender). */
  private renderPanelsOfView(recordIndex: number): void {
    if (this.wasNotRenderedInSurvey) return;
    const panels = this.isRenderModeList ? this.visiblePanelsCore :
      [this.getPanelToSelect(this.peekPendingVisibleIndex(), recordIndex)];
    panels.forEach((panel: PanelModel): void => { if (!!panel) panel.onFirstRendering(); });
  }
  /* Every rebuild of the panels hands the pages of the paged questions nested in them to their records,
     and the new panels take them back once built (restoreNestedPageStates), as the matrix does on every
     rebuild of its rows. A panel's record is getPanelRecordIndex's: without a view its position - a
     rebuild without a view creates the new panels while the old ones are still in place. */
  private keepNestedPageStatesOfPanels(panels: Array<PanelModel>): void {
    this.keepNestedPageStates(panels.map((panel: PanelModel): QuestionRecordItem => <QuestionRecordItem>panel.data),
      (item: QuestionRecordItem): number => item instanceof QuestionPanelDynamicItem ? this.getPanelRecordIndex(item.panel) : -1);
  }
  private restoreNestedPageStates(onlyPanels?: Array<PanelModel>): void {
    const panels = onlyPanels || this.panelsCore;
    for (let i = 0; i < panels.length; i++) {
      if (!(panels[i].data instanceof QuestionPanelDynamicItem)) continue;
      this.restorePageStatesOfQuestions(this.getPanelRecordIndex(panels[i]), panels[i].questions);
    }
  }
  private assignOnPropertyChangedToTemplate() {
    var elements = this.template.elements;
    for (var i = 0; i < elements.length; i++) {
      this.watchRecordTemplateElement(<SurveyElement><any>elements[i]);
    }
  }
  protected onRecordTemplateElementWatched(element: SurveyElement): void {
    if (element.isQuestion) {
      (<Question>element).setParentQuestion(this);
    }
  }
  protected onTemplateElementPropertyChanged(element: any, options: any): void {
    // Before the return below: the sort bar offers the template questions without any panel too.
    super.onTemplateElementPropertyChanged(element, options);
    this.dropNewPanelsJson();
    if (this.isLoadingFromJson || this.useTemplatePanel || this.panelsCore.length == 0)
      return;
    var property = Serializer.findProperty(element.getType(), options.name);
    if (!property) return;
    var panels = this.panelsCore;
    for (var i = 0; i < panels.length; i++) {
      var question = panels[i].getQuestionByName(element.name);
      if (!!question && (<any>question)[options.name] !== options.newValue) {
        (<any>question)[options.name] = options.newValue;
      }
    }
  }
  private get useTemplatePanel(): boolean {
    return this.isDesignMode && !this.isContentElement;
  }
  public getType(): string {
    return "paneldynamic";
  }
  protected get supportsQuestionView(): boolean {
    return this.visiblePanelCount === 0;
  }
  protected getViewDisplayText(): string {
    if (this.supportsQuestionView) return "";
    return super.getViewDisplayText();
  }
  // Records can belong to dataSource, and each panel already has remove. A title Clear does not fit.
  public get supportClearTitleAction(): boolean {
    return false;
  }
  public getValueType(): QuestionValueType {
    return "array";
  }
  // A table of its own: its template questions are the filter fields, the panel itself is not one.
  public get isFilterable(): boolean {
    return false;
  }
  protected get hasMinWidth(): boolean { return false; }
  protected getAllChildren(): Base[] {
    return [
      ...super.getAllChildren(),
      ...(<any>this.templateElements)
    ];
  }
  public clearOnDeletingContainer(): void {
    this.panelsCore.forEach((panel) => {
      panel.clearOnDeletingContainer();
    });
  }
  public removeElement(element: IElement): boolean {
    return this.template.removeElement(element);
  }

  /**
   * A `PanelModel` object used as a template to create dynamic panels.
   * @see PanelModel
   * @see templateElements
   * @see templateTitle
   * @see panels
   * @see panelCount
   */
  public get template(): PanelModel {
    return this.templateValue;
  }
  public getPanelInDesignMode() : PanelModel { return this.template; }
  public getPanels(): Array<IPanel> {
    return [this.template];
  }
  /**
   * An array of questions and panels included in a panel template.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/duplicate-group-of-fields-in-form/ (linkStyle))
   * @see template
   * @see panels
   * @see panelCount
   */
  public get templateElements(): Array<IElement> {
    return this.template.elements;
  }
  protected isPropertyStoredInHash(name: string): boolean {
    return name !== "templateElements" && super.isPropertyStoredInHash(name);
  }
  protected mergeLocalizationWithInnerObjects(src: Base, locales?: Array<string>): void {
    const srcTemplate = (<QuestionPanelDynamicModel><unknown>src).template;
    if (srcTemplate) {
      this.template["mergeLocalizationObj"](srcTemplate, locales);
    }
  }
  /**
   * A template for panel titles.
   *
   * The template can contain the following placeholders:
   *
   * - `{panelIndex}` - A panel index within the collection of all panels. Starts with 1.
   * - `{visiblePanelIndex}` - A panel index within the collection of visible panels. Starts with 1.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/breakable-loop/ (linkStyle))
   * @see template
   * @see templateDescription
   * @see templateElements
   * @see panels
   * @see panelCount
   */
  public get templateTitle(): string {
    return this.template.title;
  }
  public set templateTitle(newValue: string) {
    this.template.title = newValue;
  }
  get locTemplateTitle(): LocalizableString {
    return this.template.locTitle;
  }
  public getLocalizableString(name: string): LocalizableString {
    if (name === "templateTitle") return this.template.locTitle;
    if (name === "templateDescription") return this.template.locDescription;
    return super.getLocalizableString(name);
  }
  /**
   * A placeholder for panel titles. Applies when [`displayMode`](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model#displayMode) is `"list"`, panels can be collapsed, and the [`templateTitle`](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model#templateTitle) expression doesn't produce a meaningful value.
   *
   * The property value can contain the same placeholders as `templateTitle`, including `{panelIndex}`.
   *
   * Default value: `"Panel {panelIndex}"` (taken from a [localization dictionary](https://github.com/surveyjs/survey-library/tree/334c618b4e6110249351a2a8cb9337e6269d1bd3/packages/survey-core/src/localization))
   * @see templateTitle
   * @see panelsState
   * @since 3.2.5
   */
  @property({ localizable: { defaultStr: "panelDynamicTabTextFormat", markdown: true } }) templateTitlePlaceholder: string;
  declare readonly locTemplateTitlePlaceholder: LocalizableString;
  /**
   * A template for tab titles. Applies when [`displayMode`](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model#displayMode) is `"tab"`.
   *
   * The template can contain the following placeholders:
   *
   * - `{panelIndex}` - A panel index within the collection of all panels. Starts with 1.
   * - `{visiblePanelIndex}` - A panel index within the collection of visible panels. Starts with 1.
   *
   * If you want to customize individual tab titles, handle `SurveyModel`'s [`onGetDynamicPanelTabTitle`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#onGetDynamicPanelTabTitle) event.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/tabbed-interface-for-duplicate-group-option/ (linkStyle))
   * @see templateTitle
   * @see tabTitlePlaceholder
   * @see displayMode
   */
  @property({ localizable: { defaultStr: "panelDynamicTabTextFormat", markdown: true } }) templateTabTitle: string;
  declare readonly locTemplateTabTitle: LocalizableString;
  /**
   * A placeholder for tab titles that applies when the [`templateTabTitle`](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model#templateTabTitle) expression doesn't produce a meaningful value.
   *
   * Default value: `"New Panel"` (taken from a [localization dictionary](https://github.com/surveyjs/survey-library/tree/334c618b4e6110249351a2a8cb9337e6269d1bd3/packages/survey-core/src/localization))
   */
  @property({ localizable: { defaultStr: true, markdown: true } }) tabTitlePlaceholder: string;
  declare readonly locTabTitlePlaceholder: LocalizableString;
  /**
   * A template for panel descriptions.
   * @see template
   * @see templateTitle
   * @see templateElements
   * @see panels
   * @see panelCount
   */
  public get templateDescription(): string {
    return this.template.description;
  }
  public set templateDescription(newValue: string) {
    this.template.description = newValue;
  }
  get locTemplateDescription(): LocalizableString {
    return this.template.locDescription;
  }
  /**
   * A Boolean expression that is evaluated against each panel. If the expression evaluates to `false`, the panel becomes hidden.
   *
   * A survey parses and runs all expressions on startup. If any values used in the expression change, the survey re-evaluates it.
   *
   * Use the `{panel}` placeholder to reference the current panel in the expression.
   *
   * Refer to the following help topic for more information: [Conditional Visibility](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#conditional-visibility).
   * @see visibleIf
   * @see visiblePanels
   */
  public get templateVisibleIf(): string {
    return this.getPropertyValue("templateVisibleIf");
  }
  public set templateVisibleIf(val: string) {
    this.setPropertyValue("templateVisibleIf", val);
    this.template.visibleIf = val;
  }
  /**
   * Specifies a number or letter used to start numbering of elements inside the dynamic panel.
   *
   * You can include desired prefixes and postfixes alongside the number or letter:
   *
   * ```js
   * "questionStartIndex": "a.", // a., b., c., ...
   * "questionStartIndex": "#3", // #3, #4, #5, ...
   * "questionStartIndex": "(B)." // (B)., (C)., (D)., ...
   * ```
   * Default value: `"1."` (inherited from the `questionStartIndex` property specified for the parent panel, page, or survey)
   * @see showQuestionNumbers
   */
  public get questionStartIndex(): string {
    return this.template.questionStartIndex;
  }
  public set questionStartIndex(val: string) {
    this.template.questionStartIndex = val;
  }
  protected get items(): Array<ISurveyData> {
    var res = [];
    for (var i = 0; i < this.panelsCore.length; i++) {
      res.push(this.panelsCore[i].data);
    }
    return res;
  }
  /**
   * An array of `PanelModel` objects created based on a panel template.
   * @see PanelModel
   * @see template
   * @see panelCount
   */
  // The panels that exist: under paging the page, and a number of the whole view is not a position in it.
  public get panels(): Array<PanelModel> {
    this.buildPanelsFirstTime(this.canBuildPanels);
    return this.panelsCore;
  }
  /**
   * An array of currently visible panels ([`PanelModel`](https://surveyjs.io/form-library/documentation/api-reference/panel-model) objects).
   * @see templateVisibleIf
   */
  // The visible panels that exist: under paging the page.
  public get visiblePanels(): Array<PanelModel> {
    this.buildPanelsFirstTime(this.canBuildPanels);
    return this.visiblePanelsCore;
  }
  protected get panelsCore(): Array<PanelModel> {
    return this.getPropertyValue("panels");
  }
  protected get visiblePanelsCore(): Array<PanelModel> {
    return this.getPropertyValue("visiblePanels");
  }
  private onPanelAdded(panel: PanelModel): void {
    this.onPanelRemovedCore(panel);
    if (!panel.visible) return;
    let index = 0;
    const panels = this.panelsCore;
    for (var i = 0; i < panels.length; i++) {
      if (panels[i] === panel) break;
      if (panels[i].visible) index++;
    }
    this.visiblePanelsCore.splice(index, 0, panel);
    this.updateTabbedMenuItems();
    if (!this.rebuildingViewScope.isActive && !this.currentPanel) {
      this.currentPanel = panel;
    }
    this.requestRenderedPanelsUpdate();
  }
  /* A panel that left the panels without a removal - it was hidden, or a lower panelCount dropped it:
     without paging the panel at its position takes over, clamped to the last. A removal decides its
     successor itself (removePanelCore), and a rebuild leaves the choice to restoreCurrentPanel. */
  private onPanelRemoved(panel: PanelModel): void {
    let index = this.onPanelRemovedCore(panel);
    if (!this.rebuildingViewScope.isActive && !this.isDetachingPanel && !this.isPagingActive && this.getPropertyValue("currentPanel", null) === panel) {
      const visPanels = this.visiblePanelsCore;
      if (index >= visPanels.length) index = visPanels.length - 1;
      this.currentPanel = index >= 0 ? visPanels[index] : null;
    }
    this.requestRenderedPanelsUpdate();
  }
  private onPanelRemovedCore(panel: PanelModel): number {
    const visPanels = this.visiblePanelsCore;
    let index = visPanels.indexOf(panel);
    if (index > -1) {
      visPanels.splice(index, 1);
      this.updateTabbedMenuItems();
    }
    return index;
  }
  /* The record the current panel holds, kept across rebuilds. It names its record for as long as the
     record exists: every insert, remove and move of the list renumbers it, and so does every read that
     commits again (by key, or by content for a source without a key). A record that is gone - removed,
     not found again, or in a window of a source that pages itself that moved and has no key to follow
     it by - makes it -1. Replacing the source and disposing clear it. An assignment of the value from
     outside does not renumber it: without paging the current panel keeps its position then, and the
     held index names a storage position the same way. */
  private currentRecordIndex: number = -1;
  // The window offset of the source the index was taken in, or last renumbered for.
  private currentRecordWindowOffset: number = 0;
  // The source was replaced: the index names a record of the old one until the new one commits.
  private isCurrentRecordOfOldSource: boolean = false;
  /* The current record last announced (the current-index event), followed through the same inserts,
     removes, moves and reloads as the current record, so that an operation that ends on the record and
     the position it started from announces nothing. -1: none, or gone. */
  private announcedRecordIndex: number = -1;
  private setCurrentRecordIndex(recordIndex: number): void {
    this.currentRecordIndex = recordIndex;
    const list = this.dataListValue;
    this.currentRecordWindowOffset = !!list ? list.windowOffset : 0;
  }
  // -1 when there is none, or when it is stale: the window moved since it was taken.
  private getCurrentRecordIndex(): number {
    const list = this.dataListValue;
    if (!!list && list.windowOffset !== this.currentRecordWindowOffset) return -1;
    return this.currentRecordIndex;
  }
  /* The follower of the current record (QuestionRecordsModel.createCurrentRecordFollower): the record
     follows its record, also on a move - it is a record, not a position. It also drops the position a
     move from code is going to (takePendingVisibleIndex) on a failed read, a replaced source and
     dispose: the window in force stays, and the current panel with it. */
  protected createCurrentRecordFollower(): IRecordIndexFollower {
    return { follow: (event: RecordIndexEvent): void => { this.followCurrentRecord(event); } };
  }
  private followCurrentRecord(event: RecordIndexEvent): void {
    if (isRecordListChange(event)) {
      this.remapCurrentRecord(event.remap);
    } else if (event.kind === "reload") {
      this.followReloadedCurrentRecord(event.getRemap);
    } else if (event.kind === "source") {
      this.currentRecordIndex = -1;
      this.announcedRecordIndex = -1;
      this.isCurrentRecordOfOldSource = true;
      this.takePendingVisibleIndex();
    } else if (event.kind === "dispose") {
      this.currentRecordIndex = -1;
      this.takePendingVisibleIndex();
    } else if (event.kind === "readFailed") {
      this.takePendingVisibleIndex();
    }
  }
  private remapCurrentRecord(remap: RecordRemap): void {
    const known = toKnownRemap(remap);
    const follow = (index: number): number => index < 0 ? index : known(index);
    this.currentRecordIndex = follow(this.currentRecordIndex);
    this.announcedRecordIndex = follow(this.announcedRecordIndex);
  }
  /* A committed read renumbers the current record by the records it brought back. A window of a
     source that pages itself at another offset has no record in common with the old one when there
     is no key to find it by. The first read of a replaced source names nothing of the old one. */
  private followReloadedCurrentRecord(getRemap: () => RecordRemap): void {
    const list = this.dataListValue;
    const isLost = this.isCurrentRecordOfOldSource ||
      list.isPagedBySource && !list.keyField && list.windowOffset !== this.currentRecordWindowOffset;
    this.isCurrentRecordOfOldSource = false;
    if (isLost) {
      this.currentRecordIndex = -1;
      this.announcedRecordIndex = -1;
    } else if (this.currentRecordIndex > -1 || this.announcedRecordIndex > -1) {
      this.remapCurrentRecord(getRemap());
    }
    this.currentRecordWindowOffset = list.windowOffset;
  }
  /**
   * A zero-based index of the currently displayed panel.
   *
   * When `displayMode` is `"list"` or Dynamic Panel is empty (`panelCount` is 0), this property contains -1.
   * @see currentPanel
   * @see panels
   * @see panelCount
   * @see displayMode
   */
  /* The position of the current panel among the visible records of the whole list - its visibleIndex
     (Andrew's decision 2026-09-25): paging and the source do not change what it means. */
  public get currentIndex(): number {
    if (this.isRenderModeList) return -1;
    if (this.useTemplatePanel) return 0;
    return this.getPanelVisibleIndex(this.currentPanel);
  }
  /* A move from code: clamped by the visible record count, it moves to the page that holds the
     position and then selects the panel on it. It does not validate, and a move that waits for its
     validators is dropped. */
  public set currentIndex(val: number) {
    if (val < 0 || this.visiblePanelCount < 1) return;
    if (this.isRenderModeList || this.useTemplatePanel) return;
    const end = this.getVisibleNumberEnd(this.visiblePanelCount);
    if (val >= end) val = end - 1;
    this.cancelPendingPageMove();
    this.moveToVisibleIndex(val);
  }
  /* Selects the panel at a visibleIndex: on the page when it is there, otherwise through a page move
     whose rebuild selects it (restoreCurrentPanelByRecord). A data source that pages itself selects
     it when the read of that page commits; a page that could not change selects at once. */
  private moveToVisibleIndex(visibleIndex: number): void {
    this.runCurrentPanelChange((): void => {
      const panel = this.getVisiblePanelAt(visibleIndex);
      if (!this.isPagingActive || !!panel && this.getPanelVisibleIndex(panel) === visibleIndex) {
        this.currentPanel = panel;
        return;
      }
      if (this.showVisibleIndex(visibleIndex)) {
        this.restoreCurrentPanel(visibleIndex, -1);
      }
    });
  }
  /**
   * A `PanelModel` object that is the currently displayed panel.
   *
   * When `displayMode` is `"list"` or Dynamic Panel is empty (`panelCount` is 0), this property contains `null`.
   * @see currentIndex
   * @see panels
   * @see panelCount
   * @see displayMode
   */
  public get currentPanel(): PanelModel {
    if (this.isDesignMode) return this.template;
    if (this.isRenderModeList || this.useTemplatePanel) return null;
    let res = this.getPropertyValue("currentPanel", null);
    // The bound of visiblePanels, not the visible record count: the panels that exist are the page.
    if (!res && this.visiblePanels.length > 0) {
      res = this.visiblePanelsCore[0];
      this.currentPanel = res;
    }
    return res;
  }
  public set currentPanel(val: PanelModel) {
    if (this.isRenderModeList || this.useTemplatePanel) return;
    const curPanel = this.getPropertyValue("currentPanel");
    const visibleIndex = !!val ? this.getPanelVisibleIndex(val) : -1;
    if (!!val && visibleIndex < 0 || val === curPanel) return;
    if (curPanel) {
      curPanel.onHidingContent();
    }
    if (this.successorSelectionScope.isActive) {
      if (!!val && !val.wasRendered) {
        this.successorToRender = val;
      }
      this.selectCurrentPanel(val, visibleIndex, false);
    } else if (this.canRenderPanelInOneWrite(val)) {
      this.renderPanelInOneWrite((): void => this.selectCurrentPanel(val, visibleIndex));
    } else {
      this.selectCurrentPanel(val, visibleIndex);
    }
  }
  private selectCurrentPanel(val: PanelModel, visibleIndex: number, render: boolean = true): void {
    if (!!val && render) {
      val.onFirstRendering();
    }
    this.setPropertyValue("currentPanel", val);
    /* The id is what the tab actions compute "active" from: two panels with the same values are equal
       for setPropertyValue, so a change of currentPanel between them raises nothing. */
    this.setPropertyValue("currentPanelId", !!val ? val.id : "");
    this.setCurrentRecordIndex(!val ? -1 : this.getPanelRecordIndex(val));
    // Inside an operation the change is announced when the operation ends (announceCurrentPanel).
    const isAnnounced = !!val && !this.currentPanelChangeScope.isActive;
    if (isAnnounced) {
      this.dynamicAnimation.moveCurrentVisibleIndex(visibleIndex);
      this.announcedRecordIndex = this.getCurrentRecordIndex();
    }
    this.updateRenderedPanels();
    this.updateFooterActions();
    this.fireCallback(this.currentIndexChangedCallback);
    if (isAnnounced) {
      if (this.isRenderingPanelInOneWrite) {
        this.pendingAnnouncedRecordIndex = this.announcedRecordIndex;
      } else {
        this.raiseCurrentIndexChanged(val, visibleIndex);
      }
    }
  }
  /* A panel selected for the first time - a tab, a carousel slide - renders outside a build: the values
     its nested containers write on that render go to the survey as one write (runFirstRenderInOneWrite),
     as a view build stores the panels it renders (renderPanelsOfView). A build takes them in its own
     buffer. */
  private canRenderPanelInOneWrite(panel: PanelModel): boolean {
    return !!panel && !panel.wasRendered && !this.isAddingNewPanels;
  }
  private isRenderingPanelInOneWrite: boolean = false;
  private pendingAnnouncedRecordIndex: number = undefined;
  // The value change is announced before the current index change, as the render that writes as it goes does.
  private renderPanelInOneWrite(func: () => void): void {
    this.pendingAnnouncedRecordIndex = undefined;
    this.isRenderingPanelInOneWrite = true;
    try {
      this.runFirstRenderInOneWrite(func);
    } finally {
      this.isRenderingPanelInOneWrite = false;
    }
    const recordIndex = this.pendingAnnouncedRecordIndex;
    this.pendingAnnouncedRecordIndex = undefined;
    /* An assignment from outside during the render may have rebuilt the page: the panel of the record is the
       current one now, and a rebuild that selected another record has announced that one already. */
    if (recordIndex === undefined || recordIndex !== this.announcedRecordIndex) return;
    const panel = this.getPropertyValue("currentPanel", null);
    if (!!panel) {
      this.raiseCurrentIndexChanged(panel, this.getPanelVisibleIndex(panel));
    }
  }
  private raiseCurrentIndexChanged(panel: PanelModel, visibleIndex: number): void {
    if (visibleIndex < 0 || !this.survey) return;
    this.dynamicPanelCallbacks.dynamicPanelCurrentIndexChanged(this, addRecordGetter({ panel: panel, visiblePanelIndex: visibleIndex }, panel));
  }
  /* One change, one event. An operation that may change the current panel - a rebuild of the panels for
     the view, a removal, a move - runs here when the question has a view (without one there is no
     rebuild, and the panel setter announces as released). The panels it selects on the way are not
     announced; when the outermost one ends, the current panel is announced once if its record or its
     visible index differs from the ones announced last. A new panel object for the same record at the
     same index announces nothing, and neither does a current panel that is not on the page yet - a read
     of its page is pending, and the rebuild of its commit announces it. */
  private currentPanelChangeScope: Scope = new Scope();
  private runCurrentPanelChange(func: () => void): void {
    if (!this.hasDataListView) {
      func();
      return;
    }
    this.currentPanelChangeScope.run(func);
    if (!this.currentPanelChangeScope.isActive) {
      this.announceCurrentPanel();
    }
  }
  private announceCurrentPanel(): void {
    if (this.isRenderModeList || this.useTemplatePanel) return;
    const panel = this.getPropertyValue("currentPanel", null);
    const visibleIndex = !!panel ? this.getPanelVisibleIndex(panel) : -1;
    if (visibleIndex < 0) return;
    const recordIndex = this.getCurrentRecordIndex();
    if (recordIndex === this.announcedRecordIndex && visibleIndex === this.dynamicAnimation.currentVisibleIndex) return;
    this.dynamicAnimation.moveCurrentVisibleIndex(visibleIndex);
    this.announcedRecordIndex = recordIndex;
    this.raiseCurrentIndexChanged(panel, visibleIndex);
  }
  /* The record a panel holds. Under a view it is the record the panel was built for, which
     remapBuiltItems keeps current: a panel selected while another one is spliced out - before the
     list knows about the remove - would name the removed record by its position. Without a view,
     and for a panel built before its record exists, the position names it: an assignment from outside
     builds the new panels while the old ones are still in panelsCore, so their built index counts on
     from the old ones. */
  private getPanelRecordIndex(panel: PanelModel): number {
    const item = <QuestionPanelDynamicItem>panel.data;
    const builtRecordIndex = item instanceof QuestionPanelDynamicItem ? this.getBuiltRecordIndex(item) : -1;
    if (this.hasDataListView && builtRecordIndex > -1) return builtRecordIndex;
    return this.getRecordIndexAtCreatedPosition(this.panelsCore.indexOf(panel));
  }
  protected getUIState(): any {
    let result = super.getUIState();
    const index = this.currentIndex;
    if (index > 0) {
      result = result || {};
      result.activePanelIndex = index;
    }
    return result;
  }
  protected setUIState(state: any): void {
    super.setUIState(state);
    if (state.activePanelIndex) {
      this.currentIndex = state.activePanelIndex;
    }
  }

  @propertyArray({}) private _renderedPanels: Array<PanelModel> = [];

  private isUpdatingRenderedPanels: boolean;
  private updateRenderedPanels() {
    /* The panels of a question in a survey are built on its first rendering. Before that there is
       nothing to render, and reading the page - visiblePanels - would build them: a page size set
       or loaded, or a paging sync after a value write, must not do it. The first build renders
       the page itself - every panel it creates asks for a render. */
    if (this.wasNotRenderedInSurvey) return;
    let panels: Array<PanelModel> = [];
    // onFirstRendering runs in between: a flag a throw left set would stop every later paging render.
    this.isUpdatingRenderedPanels = true;
    try {
      if (this.isRenderModeList) {
        panels = [].concat(this.visiblePanels);
      } else if (this.currentPanel) {
        panels = [this.currentPanel];
      }
      panels.forEach(panel => this.panelOnFirstRendering(panel));
      this.renderedPanels = panels;
    } finally {
      this.isUpdatingRenderedPanels = false;
    }
  }
  private panelOnFirstRendering(panel: PanelModel) {
    if (!!panel && !panel.wasRendered && this.successorSelectionScope.isActive) {
      this.successorToRender = panel;
    } else if (panel) {
      panel.onFirstRendering();
      panel.locStrsChanged();
    }
  }
  public set renderedPanels(val: Array<PanelModel>) {
    this.dynamicAnimation.syncRenderedPanels(val);
  }

  public get renderedPanels(): Array<PanelModel> {
    return this._renderedPanels;
  }

  public onHidingContent(): void {
    super.onHidingContent();
    if (this.currentPanel) {
      this.currentPanel.onHidingContent();
    } else {
      this.visiblePanelsCore.forEach(panel => panel.onHidingContent());
    }
  }
  /**
   * Specifies whether to display a confirmation dialog when a respondent wants to delete a panel.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/duplicate-group-of-fields-in-form/ (linkStyle))
   * @see confirmDeleteText
   */
  @property() confirmDelete: boolean;
  /**
   * Specifies a key question. Set this property to the name of a question used in the template, and Dynamic Panel will display `keyDuplicationError` if a user tries to enter a duplicate value in this question.
   * @see keyDuplicationError
   */
  @property({ defaultValue: "" }) keyName: string;
  /**
   * A message displayed in a confirmation dialog that appears when a respondent wants to delete a panel.
   * @see confirmDelete
   */
  @property({ localizable: { defaultStr: "confirmDelete" } }) confirmDeleteText: string;
  /**
   * An error message displayed when users enter a duplicate value into a question that accepts only unique values (`isUnique` is set to `true` or `keyName` is specified).
   *
   * A default value for this property is taken from a [localization dictionary](https://github.com/surveyjs/survey-library/tree/334c618b4e6110249351a2a8cb9337e6269d1bd3/packages/survey-core/src/localization). Refer to the following help topic for more information: [Localization & Globalization](https://surveyjs.io/form-library/documentation/localization).
   * @see keyName
   */
  @property({ localizable: { defaultStr: true } }) keyDuplicationError: string;
  /**
   * A caption for the Previous button. Applies only if `displayMode` is different from `"list"`.
   * @see displayMode
   * @see isPrevButtonVisible
   * @since 2.0.0
   */
  @property({ localizable: { defaultStr: "pagePrevText" } }) prevPanelText: string;
  declare readonly locPrevPanelText: LocalizableString;
  /**
   * @deprecated Use the [`prevPanelText`](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model#prevPanelText) property instead.
   * @hidden
   */
  public get panelPrevText(): string { return this.prevPanelText; }
  public set panelPrevText(val: string) { this.prevPanelText = val; }
  /**
   * A caption for the Next button. Applies only if `displayMode` is different from `"list"`.
   * @see displayMode
   * @see isNextButtonVisible
   * @since 2.0.0
   */
  @property({ localizable: { defaultStr: "pageNextText" } }) nextPanelText: string;
  declare readonly locNextPanelText: LocalizableString;
  /**
   * @deprecated Use the [`nextPanelText`](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model#nextPanelText) property instead.
   * @hidden
   */
  public get panelNextText(): string { return this.nextPanelText; }
  public set panelNextText(val: string) { this.nextPanelText = val; }
  /**
   * A caption for the Add Panel button.
   */
  @property({ localizable: { defaultStr: "addPanel" } }) addPanelText: string;
  declare readonly locAddPanelText: LocalizableString;
  /**
   * @deprecated Use the [`addPanelText`](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model#addPanelText) property instead.
   * @hidden
   */
  public get panelAddText(): string { return this.addPanelText; }
  public set panelAddText(value: string) { this.addPanelText = value; }
  /**
   * A caption for the Remove Panel button.
   * @see removePanelButtonLocation
   */
  @property({ localizable: { defaultStr: "removePanel" } }) removePanelText: string;
  declare readonly locRemovePanelText: LocalizableString;
  /**
   * @deprecated Use the [`removePanelText`](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model#removePanelText) property instead.
   * @hidden
   */
  public get panelRemoveText(): string { return this.removePanelText; }
  public set panelRemoveText(val: string) { this.removePanelText = val; }
  public get isProgressTopShowing(): boolean {
    return this.displayMode == "carousel" && (this.progressBarLocation === "top" || this.progressBarLocation === "topBottom");
  }
  public get isProgressBottomShowing(): boolean {
    return this.displayMode == "carousel" && (this.progressBarLocation === "bottom" || this.progressBarLocation === "topBottom");
  }
  /**
   * Indicates whether the Previous button is visible.
   * @see currentIndex
   * @see currentPanel
   * @see prevPanelText
   */
  public get isPrevButtonVisible(): boolean { return this.currentIndex > 0; }
  /**
   * Indicates whether the Next button is visible.
   * @see currentIndex
   * @see currentPanel
   * @see nextPanelText
   */
  public get isNextButtonVisible(): boolean {
    return this.canGoToNextRecord;
  }
  public get isRangeShowing(): boolean {
    return (
      this.showProgressBar && this.currentIndex >= 0 && this.visiblePanelCount > 1
    );
  }
  public getElementsInDesign(includeHidden: boolean = false): Array<IElement> {
    return includeHidden ? [this.template] : this.templateElements;
  }
  private isAddingNewPanels: boolean = false;
  private addingNewPanelsValue: any;
  private isNewPanelsValueChanged: boolean;
  private lightBuiltPanels: Array<PanelModel> = [];
  /* What a light attach skipped (Question.runConditions), run once the batch placed its panels and
     every question has its value, still inside the batch: a value a condition computes for a record
     that does not hold it yet is buffered and published with the others, as it was when each question
     computed it on attach. */
  private runLightBuiltPanelsConditions(): void {
    const panels = this.lightBuiltPanels.filter(panel => !panel.isDisposed);
    this.lightBuiltPanels = [];
    if (panels.length === 0 || !this.data) return;
    this.runPanelsCondition(panels, this.getDataFilteredProperties());
    panels.forEach(panel => panel.locStrsChanged());
  }
  private prepareValueForPanelCreating() {
    this.addingNewPanelsValue = this.value;
    this.isAddingNewPanels = true;
    this.isNewPanelsValueChanged = false;
    this.isNewPanelsValueAssignedFromOutside = false;
  }
  /* The values the new panels wrote - their defaults and expression results - are stored as one
     assignment of the question's own: it keeps the view, and the siblings bound to the same value
     receive it as an update in place (setOwnRecordsValueInPlace). An assignment from outside made while
     the panels were built (a handler that set question.value) went into the same buffer, and then the
     store is one from outside. */
  private isNewPanelsValueAssignedFromOutside: boolean;
  /* The end of every scope that runs from prepareValueForPanelCreating to the end of
     setValueAfterPanelsCreating, in a finally: after a throw the value is not left buffered
     (getValueCore / setValueCore), and no panel waits for its conditions. After the normal end both
     are clear already. */
  private clearPanelsCreating(): void {
    this.isAddingNewPanels = false;
    this.lightBuiltPanels = [];
    this.panelsBeforeCreating = [];
  }
  /* Returns whether the store started a pass that walked the panels (runPanelsCondition over panelsCore):
     then the build's panels ran their conditions after the light walk, on the stored value. */
  private setValueAfterPanelsCreating(): boolean {
    this.runLightBuiltPanelsConditions();
    this.isAddingNewPanels = false;
    const itemsBefore = new Set<QuestionRecordItem>(this.panelsBeforeCreating.map((panel: PanelModel): QuestionRecordItem => <QuestionRecordItem>panel.data));
    this.panelsBeforeCreating = [];
    if (!this.isNewPanelsValueChanged) return false;
    const value = this.addingNewPanelsValue;
    return this.runBuildStore((): void => this.runInternalValueChange((): void => {
      if (this.isNewPanelsValueAssignedFromOutside) {
        this.value = value;
      } else {
        this.itemsBeforeBuildScope.run(itemsBefore, (): void => this.setOwnRecordsValueInPlace(value));
      }
    }));
  }
  // The light walk ran the new panels and the store's pass all of them (runConditionAfterBuild).
  private runPanelsConditionAfterBuild(isPanelsWalked: boolean): void {
    this.runConditionAfterBuild(isPanelsWalked, (): void => this.reRunCondition());
  }
  /* The panels that existed before a build for the view (buildPanels) - the ones a rebuild keeps, the
     ones an append adds to - wrote into the buffered value themselves and show their records: the store
     of the new panels' values does not push the records back into them (isItemHoldingAssignedRecord). It
     would reset what their questions hold besides the value - the answers a checkbox keeps for its hidden
     choices -, which an unpaged question keeps when a record is shown again. The new panels take it:
     their nested containers create their rows inside this write (initDataUI). */
  private panelsBeforeCreating: Array<PanelModel> = [];
  private itemsBeforeBuildScope: ValueScope<Set<QuestionRecordItem>> = new ValueScope<Set<QuestionRecordItem>>();
  protected isItemHoldingAssignedRecord(item: QuestionRecordItem): boolean {
    const before = this.itemsBeforeBuildScope.value;
    return !!before && before.has(item);
  }
  /* A change the question makes to its own value or records: the panel count does not follow the
     value meanwhile (setPanelCountBasedOnValue), and the on-value-change validation skips it unless
     a respondent's input is part of it (validateElementCore). It is not writeRecords, which keeps the
     existing panels from being refreshed from the records. The previous state comes back afterwards,
     also when func throws or runs another such change from a callback. It is one of the question's
     own changes: an assignment from outside made meanwhile is followed after it, with the state
     already restored (runOwnRecordsChange). */
  private runInternalValueChange<T>(func: () => T): T {
    return this.runOwnRecordsChange((): T => this.internalValueChangeScope.run(func));
  }
  protected getValueCore() {
    return this.isAddingNewPanels
      ? this.addingNewPanelsValue
      : super.getValueCore();
  }
  protected setValueCore(newValue: any) {
    if (this.isAddingNewPanels) {
      this.isNewPanelsValueChanged = true;
      if (!this.isAssigningOwnValue) {
        this.isNewPanelsValueAssignedFromOutside = true;
      }
      this.addingNewPanelsValue = newValue;
    } else {
      super.setValueCore(newValue);
    }
  }
  public themeChanged(theme: ITheme): void {
    super.themeChanged(theme);
    (this.panelsCore || []).forEach(panel =>
      panel.getQuestions(true).forEach(question => {
        question.themeChanged(theme);
      })
    );
  }

  /**
   * The number of panels in Dynamic Panel.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/duplicate-group-of-fields-in-form/ (linkStyle))
   * @see minPanelCount
   * @see maxPanelCount
   * @see panelCountExpression
   */
  // The RECORD count. It stops being the panel count while a filter is active.
  // Read-only while a data source is assigned: the source owns the count (recordCount).
  public get panelCount(): number {
    return this.recordCount;
  }
  public set panelCount(val: number) {
    this.recordCount = val;
  }
  /* The count without a source. Before the panels can be built (loading, design mode, not rendered
     yet) it is the panelCount property; after that the records of the list, or the panels. */
  protected getRecordCountCore(): number {
    if (!this.canBuildPanels || this.wasNotRenderedInSurvey) return this.getPropertyValue("panelCount");
    return this.hasDataListView ? this.storedRecordCount : this.panelsCore.length;
  }
  // The panelCount setter without a source.
  protected setRecordCountCore(val: number): void {
    if (val < 0) return;
    if (!this.isLoadingFromJson && this.isDesignMode) {
      const min = this.minPanelCount;
      if (val < min) {
        val = min;
      }
      const max = this.panelCountLimit;
      if (max > 0 && val > max) {
        val = max;
      }
    }
    if (!this.canBuildPanels || this.wasNotRenderedInSurvey) {
      this.setPropertyValue("panelCount", val);
      this.updateFooterActions();
      return;
    }
    if (this.hasDataListView) {
      this.setPanelCountInView(val);
      return;
    }
    if (val == this.panelsCore.length || this.useTemplatePanel) return;
    this.updateBindings("panelCount", val);
    this.prepareValueForPanelCreating();
    this.prepareNewPanelRecords(val);
    const isAddingOnePanel = val - this.panelCount === 1;
    const firstAddedIndex = this.panelCount;
    let isPanelsWalked = false;
    try {
      this.runCreatingPanels(val - this.panelCount, (): void => {
        for (let i = this.panelCount; i < val; i++) {
          const panel = this.createNewPanel();
          this.panelsCore.push(panel);
          this.setPanelState(panel, this.panelsCore.length - 1);
        }
      });
      if (isAddingOnePanel) {
        this.singleInputOnAddItem(this.panelCountByValueScope.value);
      }
      if (val < this.panelCount) {
        this.disposePanels(this.panelsCore.splice(val, this.panelCount - val));
      }
      this.dynamicAnimation.disablePanelsAnimations();
      isPanelsWalked = this.setValueAfterPanelsCreating();
    } finally {
      this.clearPanelsCreating();
    }
    this.storeRecordsToCount();
    /* The panels' conditions run on the value that is stored now: what they write - a hidden choice's answer
       cleared - is a change of the value, not the echo of the assigned value setQuestionValue drops while the
       panel count follows it. */
    this.panelCountByValueScope.run(false, (): void => this.runPanelsConditionAfterBuild(isPanelsWalked));
    this.updateFooterActions();
    this.updateNewPanelsVisibleIndex(firstAddedIndex);
    this.fireCallback(this.panelCountChangedCallback);
    this.dynamicAnimation.enablePanelsAnimations();
  }
  /* panelCount counts records while a filter is active, so it grows and shrinks the storage and the
     panels follow the view afterwards. The records that appear are always in the view, which keeps
     "the new panel is the last one" true for addPanel.
     A count set while a count change runs - a handler of a panel the change creates - is ignored, and
     the running change decides the count, as without a view. Applied inside it, it would truncate the
     records the change is still adding, and the panels left past them would pad the records again on
     every write. */
  private panelCountInViewScope: Scope = new Scope();
  private setPanelCountInView(val: number): void {
    if (val === this.storedRecordCount || this.useTemplatePanel || this.panelCountInViewScope.isActive) return;
    this.updateBindings("panelCount", val);
    this.panelCountInViewScope.run((): void => {
      this.runObjectsFollowingWrite((): void => {
        this.syncRecordCount(val);
        this.followRecordsWithObjects((recordIndex: number): void => { this.appendItemForRecord(recordIndex); });
      });
    });
  }
  /* Grows or truncates the records to a count. createRecord makes a new record; by default it is created
     with the defaults (createNewRecord): its panel is built for a stored record, and under paging most of
     the new records never get one. The callers keep a data source's records out: ensureCount refuses a
     partial window only, and a source without paging holds its whole storage. */
  private syncRecordCount(val: number, createRecord?: (i: number) => any): void {
    const list = this.dataList;
    if (!createRecord) {
      createRecord = (): any => this.createNewRecord();
    }
    this.runInternalValueChange((): void => {
      list.batch((): void => {
        list.ensureCount(val, createRecord);
        list.truncate(val);
      });
    });
  }
  private updateNewPanelsVisibleIndex(firstAddedIndex: number): void {
    if (!this.survey) return;
    const sQN = this.getShowQuestionNumbers();
    if (sQN !== "onpanel" && sQN !== "recursive") return;
    for (let i = firstAddedIndex; i < this.panelsCore.length; i++) {
      this.panelsCore[i].setVisibleIndex(0);
    }
  }
  /**
   * Returns the number of visible panels in Dynamic Panel.
   * @see templateVisibleIf
   */
  /* The number of visible RECORDS (Andrew's decision 2026-09-25), which is what navigation and
     progress count: under paging only the page has panels. A data source that pages itself answers
     with its total, or with the most records known so far when it reports none. Code that indexes
     visiblePanels bounds itself by visiblePanels.length instead. */
  public get visiblePanelCount(): number {
    const panels = this.visiblePanels;
    const count = this.visibleRecordCount;
    // Without paging the panels are the count: they exist before the list does.
    return count !== undefined ? count : panels.length;
  }
  // Next is available on the last record the list knows of while the source says there are more.
  private get canGoToNextRecord(): boolean {
    return this.hasRecordAfterVisibleIndex(this.currentIndex, this.visiblePanelCount);
  }
  /**
   * Specifies whether users can expand and collapse panels. Applies if `displayMode` is `"list"` and the `templateTitle` property is specified.
   *
   * Possible values:
   *
   * - `"default"` (default) - All panels are displayed in full and cannot be collapsed.
   * - `"expanded"` - All panels are displayed in full and can be collapsed in the UI.
   * - `"collapsed"` - All panels display only their titles and descriptions and can be expanded in the UI.
   * - `"firstExpanded"` - Only the first panel is displayed in full; other panels are collapsed and can be expanded in the UI.
   * @see displayMode
   * @see templateTitle
   */
  @property() panelsState: string;

  public getStructuredValue(level: number = -1): any {
    if (level < 0 || this.isEmpty() || !Array.isArray(this.value)) return this.value;
    const data = new Array<any>();
    // The panels that exist: under paging the page (a limitation stated with getPlainData).
    const valCount = Math.min(this.visiblePanels.length, this.value.length);
    for (let i = 0; i < valCount; i++) {
      const panel = this.visiblePanels[i];
      const panelData: any = {};
      panel.collectValues(panelData, level);
      data.push(panelData);
    }
    return data;
  }
  private setTemplatePanelSurveyImpl() {
    this.template.setSurveyImpl(
      this.useTemplatePanel
        ? this.surveyImpl
        : new QuestionPanelDynamicTemplateSurveyImpl(this)
    );
  }
  // onlyPanels: attach these of the panels only.
  private setPanelsSurveyImpl(onlyPanels?: Array<PanelModel>) {
    for (var i = 0; i < this.panelsCore.length; i++) {
      var panel = this.panelsCore[i];
      if (panel == this.template) continue;
      if (!!onlyPanels && onlyPanels.indexOf(panel) < 0) continue;
      panel.setSurveyImpl(<QuestionPanelDynamicItem>panel.data);
    }
  }
  private setPanelsState() {
    for (var i = 0; i < this.panelsCore.length; i++) {
      this.setPanelState(this.panelsCore[i], i);
    }
  }
  /* index: the panel's position in panelsCore. A panel without a title has no header to expand it
     from: it is not collapsed, but "expanded" still expands it. */
  private setPanelState(panel: PanelModel, index: number): void {
    if (this.useTemplatePanel || this.displayMode != "list") return;
    if (!this.templateTitle) {
      if (this.panelsState === "expanded") {
        panel.expand(false);
      }
      return;
    }
    let state = this.panelsState;
    if (state === "firstExpanded") {
      state = index === 0 ? "expanded" : "collapsed";
    }
    if (state === "expanded") {
      panel.expand(false);
    } else {
      panel.state = state;
    }
  }
  /* QuestionRecordsModel.storeRecordsToCount: the records follow panelCount. A data source is left out
     there: its window is one page, and growing it up to the count would pad the page with records the
     server does not have. A new record is the panel's value - its defaults, expressions and the
     defaultPanelValue it was built with (prepareNewPanelRecords); a record past the page has no panel to
     take its value from. */
  protected get isRecordsStoreDeferred(): boolean {
    return this.wasNotRenderedInSurvey;
  }
  // An add stores the record of its panel itself (updateValueOnAddingPanelCore).
  protected canStoreRecordsToCount(): boolean {
    return super.canStoreRecordsToCount() && !this.panelAddScope.isActive;
  }
  // The new panel is not validated on the add's write, as on the count's write it used to be stored with.
  protected runAddedRecordWrite(write: () => void): void {
    this.runInternalValueChange(write);
  }
  protected storeRecordsToCountCore(): void {
    const panelCount = this.panelCount;
    if (this.storedRecordCount === panelCount) return;
    this.syncRecordCount(panelCount, (i: number): any => {
      const panel = this.panels[i];
      const panelValue = !!panel ? panel.getValue() : this.createNewRecord();
      return !Helpers.isValueEmpty(panelValue) ? panelValue : {};
    });
  }
  /* The panels a count change creates are built from their records: the template defaults and the
     defaultPanelValue, as an added panel's (createNewRecord). They read it from the buffered value, and its
     store is the store of the new panels' values. */
  private prepareNewPanelRecords(count: number): void {
    if (this.panelAddScope.isActive || this.isValueEmpty(this.defaultPanelValue) || !this.canStoreRecordsToCount()) return;
    const value = Array.isArray(this.addingNewPanelsValue) ? [].concat(this.addingNewPanelsValue) : [];
    if (value.length !== this.panelsCore.length || value.length >= count) return;
    while(value.length < count) {
      value.push(this.createNewRecord());
    }
    this.addingNewPanelsValue = value;
    this.isNewPanelsValueChanged = true;
  }
  /**
   * An expression that dynamically calculates the panel count. Overrides the static [`panelCount`](#panelCount) property.
   *
   * The calculation result is clamped to the [`minPanelCount`](#minPanelCount) and [`maxPanelCount`](#maxPanelCount) limits: a value below the minimum is set to `minPanelCount`, and a value above the maximum is capped at `maxPanelCount`. If panels are not split into pages, the global [`settings.panel.maxPanelCount`](/form-library/documentation/api-reference/settings#panel) setting also limits the maximum.
   *
   * While this property is set, users cannot add or remove panels manually. The expression is reevaluated when its referenced values or panel limits change.
   *
   * [Expressions](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#expressions (linkStyle))
   * @since 3.0.4
   */
  @property() panelCountExpression: string;
  // The count expression (QuestionRecordsModel.hasRecordCountExpression) sets panelCount.
  protected getRecordCountNames(): IRecordCountNames { return panelCountNames; }
  /* The count the expression sets writes the value it truncates or pads, also while the count follows
     an assigned value (setPanelCountBasedOnValue): the expression's count wins over the assigned one. */
  protected runRecordCountExpressionWrite(write: () => void): void {
    this.panelCountByValueScope.run(false, write);
  }
  /**
   * A minimum number of panels in Dynamic Panel. Users cannot delete panels if `panelCount` equals `minPanelCount`.
   *
   * Default value: 0
   * @see panelCount
   * @see maxPanelCount
   * @see allowRemovePanel
   */
  @property({ onSetting: (val: number) => val < 0 ? 0 : val }) minPanelCount: number;

  /**
   * A maximum number of panels in Dynamic Panel. Users cannot add new panels if `panelCount` equals `maxPanelCount`.
   *
   * Default value: 100 (inherited from [`settings.panel.maxPanelCount`](/form-library/documentation/api-reference/settings#panel))
   *
   * [Demo: Dynamic Panel with Repeating Group of Fields](https://surveyjs.io/form-library/examples/duplicate-group-of-fields-in-form/ (linkStyle))
   * @see panelCount
   * @see minPanelCount
   * @see allowAddPanel
   */
  public get maxPanelCount(): number {
    return this.getMaxRecordCount("maxPanelCount");
  }
  public set maxPanelCount(val: number) {
    this.setMaxRecordCount("maxPanelCount", val);
  }
  // The limit panelCount is checked against (see getRecordCountLimit).
  protected get panelCountLimit(): number {
    return this.getRecordCountLimitOf("maxPanelCount");
  }
  /**
   * Specifies whether users are allowed to add new panels.
   *
   * Default value: `true`
   *
   * By default, users add new panels to the end. If you want to let users insert a new panel after the current panel, set the [`newPanelPosition`](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model#newPanelPosition) property to `"next"`.
   * @see canAddPanel
   * @see allowRemovePanel
   */
  @property() allowAddPanel: boolean;
  /**
   * Specifies the position of newly added panels.
   *
   * Possible values:
   *
   * - `"last"` (default) - New panels are added to the end.
   * - `"next"` - New panels are inserted after the current panel.
   * @see allowAddPanel
   * @see addPanel
   */
  @property() newPanelPosition: string;
  /**
   * Specifies whether users are allowed to delete panels.
   *
   * Default value: `true`
   * @see canRemovePanel
   * @see allowAddPanel
   */
  @property() allowRemovePanel: boolean;
  /**
   * Indicates whether the add panel button is enabled. When set to `false`, the button is disabled but remains visible.
   *
   * Default value: `true`
   *
   * This property is not serialized.
   * @see allowAddPanel
   * @since 2.5.25
   */
  @property({ defaultValue: true }) enableAddPanel: boolean;
  /**
   * Indicates whether the remove panel button is enabled. When set to `false`, the button is disabled but remains visible.
   *
   * Default value: `true`
   *
   * This property is not serialized.
   * @see allowRemovePanel
   * @since 2.5.25
   */
  @property({ defaultValue: true }) enableRemovePanel: boolean;
  /**
   * Gets or sets the location of question titles relative to their input fields.
   *
   * - `"default"` (default) - Inherits the setting from the Dynamic Panel's `titleLocation` property, which in turn inherits the [`questionTitleLocation`](https://surveyjs.io/form-library/documentation/surveymodel#questionTitleLocation) property value specified for the Dynamic Panel's container (page or survey).
   * - `"top"` - Displays question titles above input fields.
   * - `"bottom"` - Displays question titles below input fields.
   * - `"left"` - Displays question titles to the left of input fields.
   * - `"hidden"` - Hides question titles.
   * @see titleLocation
   * @since 2.0.0
   */
  @property() templateQuestionTitleLocation: string;
  /**
   * @deprecated Use the [`templateQuestionTitleLocation`](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model#templateQuestionTitleLocation) property instead.
   * @hidden
   */
  public get templateTitleLocation(): string {
    return this.templateQuestionTitleLocation;
  }
  public set templateTitleLocation(val: string) {
    this.templateQuestionTitleLocation = val;
  }
  /**
   * Sets consistent width for question titles in CSS values. Applies only when [`templateQuestionTitleLocation`](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model#templateQuestionTitleLocation) evaluates to `"left"`.
   *
   * Default value: `undefined` (inherits the actual value from the [`questionTitleWidth`](https://surveyjs.io/form-library/documentation/api-reference/page-model#questionTitleWidth) property of the parent panel or page.
   * @since 2.0.4
   */
  @property() templateQuestionTitleWidth: string;
  /**
   * Specifies the error message position.
   *
   * Possible values:
   *
   * - `"default"` (default) - Inherits the setting from the [`errorLocation`](#errorLocation) property.
   * - `"top"` - Displays error messages above questions.
   * - `"bottom"` - Displays error messages below questions.
   */
  @property() templateErrorLocation: string;

  public resetSingleInput(): void {
    super.resetSingleInput();
    this.locTemplateTitle.onGetTextCallback = null;
  }
  public get locEditPanelText(): LocalizableString {
    return this.getOrCreateLocStr("editPanelText", false, "editText");
  }
  protected createSingleInputBehavior(): QuestionSingleInputBehavior {
    return new PanelDynamicSingleInputBehavior(this);
  }
  /**
   * Specifies whether to display survey element numbers within the dynamic panel and how to calculate them.
   *
   * Possible values:
   *
   * - `"off"` (default) - Hides question numbers.
   * - `"default"` - Inherits the setting from the parent panel, page, or survey.
   * - `"recursive"` - Applies recursive numbering to elements nested within the dynamic panel (for example, 1 -> 1.1 -> 1.1.1, etc.).
   * - `"onpanel"` - Starts numbering within the dynamic panel from scratch.
   * @see questionStartIndex
   * @see showNumber
   */
  @property({ onSetting: (val: string) => {
    if (!val) return "off";
    val = val.toLowerCase();
    if (val === "onsurvey") return "default";
    return val;
  } }) showQuestionNumbers: string;

  private getShowQuestionNumbers(): string {
    const res = this.showQuestionNumbers;
    if (res === "default") {
      const sqn = this.survey?.showQuestionNumbers;
      if (sqn === "recursive") return sqn;
    }
    return res;
  }
  protected notifySurveyOnChildrenVisibilityChanged(): boolean {
    return this.showQuestionNumbers === "default";
  }
  /**
   * Specifies the location of the Remove Panel button relative to panel content.
   *
   * Possible values:
   *
   * - `"bottom"` (default) - Displays the Remove Panel button below panel content.
   * - `"right"` - Displays the Remove Panel button to the right of panel content.
   * @see removePanelText
   * @since 2.0.0
   */
  @property() removePanelButtonLocation: string;
  /**
   * @deprecated Use the [`removePanelButtonLocation`](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model#removePanelButtonLocation) property instead.
   * @hidden
   */
  public get panelRemoveButtonLocation(): string { return this.removePanelButtonLocation; }
  public set panelRemoveButtonLocation(val: string) { this.removePanelButtonLocation = val; }
  /**
   * @deprecated Use the [`showProgressBar`](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model#showProgressBar) property instead.
   * @hidden
   */
  public get showRangeInProgress(): boolean {
    return this.showProgressBar;
  }
  public set showRangeInProgress(val: boolean) {
    this.showProgressBar = val;
  }
  /**
   * @deprecated Use the [`displayMode`](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model#displayMode) property instead.
   * @hidden
   */
  public get renderMode(): string {
    let displayMode = this.displayMode;
    if (displayMode == "carousel") {
      const progressBarLocation = this.progressBarLocation;
      if (progressBarLocation == "top") {
        return "progressTop";
      } else if (progressBarLocation == "bottom") {
        return "progressBottom";
      } else if (progressBarLocation == "topBottom") {
        return "progressTopBottom";
      }
    }
    return displayMode;
  }
  public set renderMode(val: string) {
    if ((val || "").startsWith("progress")) {
      if (val == "progressTop") {
        this.progressBarLocation = "top";
      } else if (val == "progressBottom") {
        this.progressBarLocation = "bottom";
      } else if (val == "progressTopBottom") {
        this.progressBarLocation = "topBottom";
      }
      this.displayMode = "carousel";
    } else {
      this.displayMode = val as any;
    }
  }
  private updatePanelView() {
    this.runWithoutAnimations(() => this.updateRenderedPanels());
    this.dynamicAnimation.resetPanelsAnimation();
    this.updateTabbedMenuItems();
  }
  /**
   * Specifies how to display panels.
   *
   * Possible values:
   *
   * - `"list"` (default) - Displays panels one under the other. [View Demo](https://surveyjs.io/form-library/examples/duplicate-group-of-fields-in-form/)
   * - `"carousel"` - Displays panels in a carousel. Users can switch between panels using navigation buttons.
   * - `"tab"` - Displays each panel within a tab. Use the [`templateTabTitle`](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model#templateTabTitle) to specify a template for tab titles. [View Demo](https://surveyjs.io/form-library/examples/tabbed-interface-for-duplicate-group-option/)
   * @see showProgressBar
   * @see progressBarLocation
   */
  @property({
    onSet: (val, target: QuestionPanelDynamicModel) => {
      target.fireCallback(target.renderModeChangedCallback);
      target.updatePanelView();
    }
  }) displayMode: "list" | "carousel" | "tab";
  /**
   * Specifies whether to display the progress bar. Applies only if [`displayMode`](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model#displayMode) is `"carousel"`.
   *
   * Default value: `true`
   * @see progressBarLocation
   */
  @property({
    onSet: (val, target: QuestionPanelDynamicModel) => {
      target.fireCallback(target.currentIndexChangedCallback);
    }
  }) showProgressBar: true | false;
  /**
   * Specifies the alignment of the [progress bar](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model#showProgressBar) relative to the currently displayed panel. Applies only if [`displayMode`](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model#displayMode) is `"carousel"`.
   *
   * Possible values:
   *
   * - `"top"` (default) - Displays the progress bar at the top of the current panel.
   * - `"bottom"` - Displays the progress bar at the bottom of the current panel.
   * - `"topBottom"` - Displays the progress bar at the top and bottom of the current panel.
   */
  @property() progressBarLocation: "top" | "bottom" | "topBottom";
  @property() tabAlign: "center" | "left" | "right";

  public get isRenderModeList(): boolean {
    return this.displayMode === "list" || this.isSingleInputActive;
  }
  public get isRenderModeTab(): boolean {
    return this.displayMode === "tab" && !this.isSingleInputActive;
  }
  public setVisibleIndex(val: number): number {
    const panels = this.isDesignMode ? [this.template] : this.visiblePanelsCore;
    if (this.isVisibleIndexNegative(val)) {
      panels.forEach(panel => panel.setVisibleIndex(-1));
      return super.setVisibleIndex(-1);
    }
    const sqn = this.getShowQuestionNumbers();
    const onSurveyNumbering = sqn === "default";
    let startIndex = onSurveyNumbering ? val : 0;
    for (let i = 0; i < panels.length; i++) {
      let counter = this.setPanelVisibleIndex(panels[i], startIndex, sqn != "off");
      if (onSurveyNumbering) {
        startIndex += counter;
      }
    }
    super.setVisibleIndex(!onSurveyNumbering ? val : -1);
    return !onSurveyNumbering ? 1 : startIndex - val;
  }
  private setPanelVisibleIndex(
    panel: PanelModel,
    index: number,
    showIndex: boolean
  ): number {
    if (!showIndex) {
      panel.setVisibleIndex(-1);
      return 0;
    }
    return panel.setVisibleIndex(index);
  }

  /**
   * Indicates whether it is possible to add a new panel.
   *
   * This property returns `true` when all of the following conditions apply:
   *
   * - Users are allowed to add new panels (`allowAddPanel` is `true`).
   * - Dynamic Panel or its parent survey is not in read-only state.
   * - `panelCount` is less than `maxPanelCount`.
   * @see allowAddPanel
   * @see isReadOnly
   * @see panelCount
   * @see maxPanelCount
   * @see canRemovePanel
   */
  public get canAddPanel(): boolean {
    if (this.isDesignMode) return false;
    if (!this.isRenderModeList &&
      (this.currentIndex < this.visiblePanelCount - 1 && this.newPanelPosition !== "next")) {
      return false;
    }
    return this.canAddRecordCore(this.allowAddPanel, this.panelCount, this.panelCountLimit);
  }
  protected getRecordAddText(): string {
    return this.canAddPanel ? this.addPanelText : undefined;
  }
  protected addRecordFromUI(): void {
    this.addPanelUI();
  }
  /**
   * Indicates whether it is possible to delete panels.
   *
   * This property returns `true` when all of the following conditions apply:
   *
   * - Users are allowed to delete panels (`allowRemovePanel` is `true`).
   * - Dynamic Panel or its parent survey is not in read-only state.
   * - `panelCount` exceeds `minPanelCount`.
   * @see allowRemovePanel
   * @see isReadOnly
   * @see panelCount
   * @see minPanelCount
   * @see canAddPanel
   */
  public get canRemovePanel(): boolean {
    if (this.isDesignMode) return false;
    return this.canRemoveRecordCore(this.allowRemovePanel, this.panelCount, this.minPanelCount);
  }
  protected rebuildPanels() {
    if (this.isLoadingFromJson) return;
    // Under a view - paging, a filter, a sort, a source - the panels are the view's, not one per record: they are rebuilt from it.
    if (!this.useTemplatePanel && this.hasDataListView && this.hasPanelBuildFirstTime) {
      this.rebuildFromDataList();
      return;
    }
    const oldPanels = [].concat(this.panelsCore);
    this.keepNestedPageStatesOfPanels(oldPanels);
    this.prepareValueForPanelCreating();
    let isPanelsWalked = false;
    try {
      var panels = [];
      if (this.useTemplatePanel) {
        new QuestionPanelDynamicItem(this, this.template);
        panels.push(this.template);
      } else {
        this.runCreatingPanels(this.panelCount, (): void => {
          for (var i = 0; i < this.panelCount; i++) {
            panels.push(this.createNewPanel());
          }
        });
      }
      this.rebuildingPanelsScope.run((): void => {
        this.panelsCore.splice(0, this.panelsCore.length, ...panels);
      });
      isPanelsWalked = this.setValueAfterPanelsCreating();
    } finally {
      this.clearPanelsCreating();
    }
    this.restoreNestedPageStates();
    this.setPanelsState();
    this.runPanelsConditionAfterBuild(isPanelsWalked);
    this.updateFooterActions();
    this.fireCallback(this.panelCountChangedCallback);
    this.updateTabbedMenuItems();
    // The template is not the question's to dispose: it is one of the panels in design mode.
    this.disposePanels(oldPanels.filter((panel: PanelModel): boolean => panel !== this.template));
  }
  /**
   * If it is not empty, then this value is set to every new panel, including panels created initially, unless the defaultValue is not empty
   * @see defaultValue
   * @see copyDefaultValueFromLastEntry
   */
  @property() defaultPanelValue: any;
  /**
   * Specifies whether default values for a new panel should be copied from the last panel.
   *
   * If you also specify `defaultValue`, it will be merged with the copied values.
   * @see defaultValue
   * @since 2.0.0
   */
  @property() copyDefaultValueFromLastEntry: boolean;
  /**
   * @deprecated Use the [`copyDefaultValueFromLastEntry`](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model#copyDefaultValueFromLastEntry) property instead.
   * @hidden
   */
  public get defaultValueFromLastPanel(): boolean {
    return this.copyDefaultValueFromLastEntry;
  }
  public set defaultValueFromLastPanel(val: boolean) {
    this.copyDefaultValueFromLastEntry = val;
  }
  protected getDefaultRecordValue(): any {
    return this.defaultPanelValue;
  }
  public get isValueArray(): boolean { return true; }
  public isEmpty(): boolean {
    // loadedCount, not count: with a data source that pages, count is the server total and only the
    // records of the loaded window can be looked at. Equal for every local source. A record is empty
    // only without keys (isEmptyRecord): an answer of "", null or [] counts as given, as released.
    return this.areRecordsEmpty(this.loadedRecordCount);
  }
  // QuestionRecordsModel hooks of getProgressInfo: the panels, or a record by the template's questions.
  protected getProgressInfoOfObjects(): IProgressInfo {
    return SurveyElement.getProgressInfoByElements(this.visiblePanelsCore, this.isRequired);
  }
  protected updateProgressInfoByRecord(res: IProgressInfo, record: any): void {
    this.addRecordProgress(res, record, this.template.questions, (q: Question): Question => q, (q: Question): string => q.getValueName(),
      (q: Question): boolean => q.isRequired);
  }
  protected hasCorrectAnswerValue(): boolean {
    return this.getQuizQuestionsInPanels().length > 0 || super.hasCorrectAnswerValue();
  }
  protected getQuizQuestionCount(): number {
    return this.calcQuizCountInPanels(q => q.quizQuestionCount, () => super.getQuizQuestionCount());
  }
  protected getCorrectAnswerCount(): number {
    return this.calcQuizCountInPanels(q => q.correctAnswerCount, () => super.getCorrectAnswerCount());
  }
  private calcQuizCountInPanels(getCount: (q: Question) => number, getDefault: () => number): number {
    const questions = this.getQuizQuestionsInPanels();
    return questions.length === 0
      ? getDefault()
      : questions.reduce((res, q) => res + getCount(q), 0);
  }
  private getQuizQuestionsInPanels(): Array<Question> {
    const res: Array<Question> = [];
    this.visiblePanels.forEach(panel => {
      panel.questions.forEach(q => {
        if (q.quizQuestionCount > 0) {
          res.push(q);
        }
      });
    });
    return res;
  }
  /* Returns the panel that was added and is shown, or null: add is not allowed, the page it leaves
     has errors, or the move waits for asynchronous validators - the add then happens once they
     settle clean and is observed through onDynamicPanelAdded. */
  public addPanelUI(): PanelModel {
    return this.addPanel(undefined, true);
  }
  /**
   * Adds a new panel based on the [template](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model#template).
   * @param index *(Optional)* An index at which to insert the new panel. `undefined` adds the panel to the end or inserts it after the current panel if [`displayMode`](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model#displayMode) is `"tab"`. A negative index (for instance, -1) adds the panel to the end in all cases, regardless of the `displayMode` value.
   * @param runAdditionalActions *(Optional)* Pass `true` if you want to perform additional actions: check whether a new panel [can be added](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model#canAddPanel), expand and focus the new panel, and run animated effects. Default value: `false` (the listed actions are skipped).
   * @see panelCount
   * @see panels
   * @see allowAddPanel
   * @see newPanelPosition
   */
  public addPanel(index?: number, runAdditionalActions?: boolean): PanelModel {
    if (this.refuseOperationOfSource("insert")) return null;
    const isUI = runAdditionalActions === true;
    if (!isUI) return this.addPanelAndShow(index, false);
    if (!this.canAddPanel) return null;
    // Without paging an add is what it has always been: carousel and tab mode validate the panel
    // they leave, whatever the survey's checkErrorsMode says.
    if (!this.isPagingActive) {
      return this.canLeaveCurrentPanel() ? this.addPanelAndShow(index, true) : null;
    }
    /* "Add" is a move the respondent makes: the new panel is shown, so the page it lands on replaces
       the page in force whenever the two differ, and that page is validated first (layer 1). In
       carousel and tab mode the panel the respondent leaves is validated even on the same page, as
       it always has been. */
    let newPanel: PanelModel = null;
    const add = (): void => { newPanel = this.addPanelAndShow(index, true); };
    const isLeavingPage = this.isAddLeavingPage(index);
    if (this.isRenderModeList && !isLeavingPage) {
      add();
    } else {
      this.leavePage(true, add, (context: ValidationContext): boolean =>
        isLeavingPage ? this.validatePageObjects(context) : this.validateCurrentPanel(context), !this.isRenderModeList,
      isLeavingPage ? undefined : this.getCurrentPanelRecords());
    }
    return newPanel;
  }
  private addPanelAndShow(index: number, isUI: boolean): PanelModel {
    const newPanel = this.runAddOperation((): PanelModel => this.addPanelCore(index));
    this.panelOnFirstRendering(newPanel);
    if (isUI && !!newPanel) {
      if (this.displayMode === "list" && this.panelsState !== "default") {
        newPanel.expand();
      }
      this.dynamicAnimation.focusNewPanelWhenIdle(() => {
        this.focusNewRecord(newPanel, this.panelsCore.indexOf(newPanel), true);
      });
    }
    return newPanel;
  }
  private validateCurrentPanel(context: ValidationContext): boolean {
    const panel = this.currentPanel;
    return !panel || this.validateRecordObjects(context, (): boolean => panel.validateElement(context));
  }
  // The check carousel and tab mode run before Next and Add when the question does not page. Design
  // mode shows the template and validates nothing.
  private canLeaveCurrentPanel(): boolean {
    return this.isRenderModeList || this.isDesignMode || !this.currentPanel || this.currentPanel.validate(true, true);
  }
  // Does the record an add creates land on another page than the one shown?
  private isAddLeavingPage(index: number): boolean {
    return this.isRecordAddLeavingPage((): number => this.getInsertTarget(index).visibleIndex);
  }
  /* Where an in-memory paged add puts the new record: the record index it is inserted at and the
     visibleIndex it will have. index is a created position of the whole view, as without paging - a
     record templateVisibleIf hides is counted: it inserts before the record at that position, on
     whatever page it is; one past the last record and a negative index append. undefined inserts
     after the current panel in carousel and tab mode and appends in list mode. The visibleIndex of an
     insert in front of a hidden record is taken as an append's: it only decides whether the add
     leaves the page. */
  private getInsertTarget(index: number): { at: number, visibleIndex: number } {
    if (index > -1) return this.getInsertTargetForOperation(index);
    const list = this.dataList;
    const visibleCount = list.visibleCount;
    const curIndex = index === undefined ? this.currentIndex : -1;
    const visibleIndex = curIndex > -1 ? Math.min(curIndex + 1, visibleCount) : visibleCount;
    return { at: list.getInsertIndexAtVisibleIndex(visibleIndex), visibleIndex: visibleIndex };
  }
  private addPanelCore(index: number): PanelModel {
    if (this.isPagedByList) return this.addPanelInPage(index);
    const curIndex = this.currentIndex;
    // A page-local position: the current panel's position in panelsCore.
    const curPos = curIndex < 0 ? -1 : this.getPositionAtVisibleIndex(curIndex);
    /* position is a created position - a position in panelsCore. Under a view the panels exist for the
       records the view holds - with a data source that pages, the loaded window - so the positions end
       with them and not with the record count that panelCount reports. Without a view panelCount panels
       exist, whether or not their records are stored. */
    const maxIndex = this.getObjectRecordCount();
    let position = index === undefined ? (curPos < 0 ? maxIndex : curPos + 1) : index;
    if (position < 0 || position > maxIndex) {
      position = maxIndex;
    }
    if (this.isRemoteData) {
      const list = this.dataList;
      /* The record of the window the new one goes in front of, loadedCount at the end of it. A number is
         a created position of the whole view: a source that pages itself refuses one its window does
         not hold. */
      const recordIndex = index > -1 ? this.getInsertIndexForOperation(index) : list.getInsertIndexAtMaterializedPosition(position);
      if (recordIndex < 0) return null;
      // The template defaults and the default panel value, then the copy from the last entry in the window.
      const at = this.addRecordRemote(this.createNewRecord(this.getCopySourceRecord()), recordIndex).index;
      const added = list.indexToMaterializedIndex(at);
      // A record the view hides has no panel: the page and the current panel stay, as in the paged add.
      if (added < 0) return null;
      position = added;
    } else {
      this.updateValueOnAddingPanel(curPos < 0 ? this.panelCount - 1 : this.getRecordIndexAtCreatedPosition(curPos), position);
    }
    if (!this.isRenderModeList) {
      this.currentIndex = this.getVisibleIndexAtPosition(position);
    }
    this.notifyOnPanelAddedRemoved(true, this.getPanelViewIndex(position), this.panelsCore[position]);
    return this.panelsCore[position];
  }
  // The released meaning of a panel's reported index (getRecordViewIndex); position: in panelsCore.
  private getPanelViewIndex(position: number): number {
    return this.getRecordViewIndex(this.getRecordIndexAtCreatedPosition(position));
  }
  /* The in-memory paged add. The complete record - the default panel value,
     then the copy from the previous entry - is inserted once, and the question shows the page of the
     inserted record, which is the last page only for an append. The panels follow the record
     (followInsertedRecord): a page change rebuilds them, a record last on the page in force gets a
     panel of its own and the others keep their state, an insert in front of panels rebuilds the
     page. A record templateVisibleIf hides has no page: the page stays, as the matrix's does, and
     there is no panel. The new record's panel is the one returned, and carousel and tab mode select
     it. */
  private addPanelInPage(index: number): PanelModel {
    const list = this.dataList;
    const target = this.getInsertTarget(index);
    const record = this.createNewRecord(this.getCopySourceRecord());
    this.updateBindings("panelCount", list.count + 1);
    let at = -1;
    this.runInternalValueChange((): void => {
      list.batch((): void => { at = this.runRecordAdd((): number => list.add(record, target.at)); });
    });
    const isSelected = !this.isRenderModeList;
    const item = <QuestionPanelDynamicItem>this.followInsertedRecord(at, isSelected);
    const newPanel = !!item ? item.panel : null;
    // A rebuild selected it already; an appended panel is selected here.
    if (isSelected && !!newPanel) {
      this.currentPanel = newPanel;
    }
    this.updateFooterActions();
    this.notifyOnPanelAddedRemoved(true, this.getRecordViewIndex(at), newPanel);
    return newPanel;
  }
  /* A record for a panel that does not exist yet: the defaults its panel would write when it is
     created - the template questions' default values and defaultPanelValue - and then copyFrom. Under
     paging a record is created long before its panel, and the panel of an unvisited page is never
     created at all. */
  private createNewRecord(copyFrom?: any): any {
    return this.composeNewRecord(this.defaultPanelValue, copyFrom);
  }
  /* The record copyDefaultValueFromLastEntry copies from in the record-first adds (the paged and the
     remote one), read before the insert: the current panel's in carousel and tab mode, the last entry
     in list mode, as the matrix copies it (getLastEntryRecordIndex) - the last record, whatever page
     the view shows; for a source that pages itself the window's last. undefined: none, or the
     property is off. */
  private getCopySourceRecord(): any {
    if (!this.copyDefaultValueFromLastEntry) return undefined;
    const current = this.isRenderModeList ? null : this.currentPanel;
    const index = !!current ? this.getPanelRecordIndex(current) : -1;
    if (index > -1 && index < this.loadedRecordCount) return this.getListRecordAt(index);
    return this.getLastEntryRecord(this.storedRecordCount);
  }
  // QuestionRecordsModel hook: one panel at the end of the panels; the panels that exist keep their state.
  protected appendItemForRecord(recordIndex: number): void {
    let panel: PanelModel;
    const isPanelsWalked = this.buildPanels((): void => {
      panel = this.createNewPanel();
      this.panelsCore.push(panel);
    });
    // The new panel only: a panel the respondent collapsed or expanded keeps its state.
    this.setPanelState(panel, this.panelsCore.length - 1);
    this.runPanelsConditionAfterBuild(isPanelsWalked);
    this.updateFooterActions();
    this.updateNewPanelsVisibleIndex(this.panelsCore.length - 1);
    this.fireCallback(this.panelCountChangedCallback);
  }
  /* The unpaged add: panelCount++ creates the panel and appends its record, which then moves to the
     created position index. prevIndex is a record index. The panel object exists before its record is moved into place:
     onPanelAdded must see the same state it sees today. A handler that assigned the value meanwhile
     keeps it: the records are its own, and none of them is the new one. */
  /* addPanel(index) creates the new panel at the end and then moves its record to index: its
     questions announce their defaults under the position the panel ends up at (getChangingPanelIndex). */
  private addingPanelPosition: number;
  private updateValueOnAddingPanel(prevIndex: number, index: number): void {
    this.addingPanelPosition = index;
    try {
      this.updateValueOnAddingPanelCore(prevIndex, index);
    } finally {
      this.addingPanelPosition = undefined;
    }
  }
  private updateValueOnAddingPanelCore(prevIndex: number, index: number): void {
    const list = this.dataList;
    // List mode copies the last record, read before the insert, as every other add (getCopySourceRecord).
    const listCopyFrom = this.isRenderModeList ? this.getCopySourceRecord() : undefined;
    /* panelCount++ creates the panel only; its record is stored with the move and the default record: one
       value write, one onValueChanged per add. */
    this.growAndMoveRecord((): void => { this.panelAddScope.run((): void => this.setRecordCountCore(this.panelCount + 1)); }, (): number => {
      if (list.count !== this.panelCount) return -1;
      const lastIndex = this.panelCount - 1;
      // index is a created position; the record it names is where the list moves the new one.
      return index < lastIndex ? this.getRecordIndexAtCreatedPosition(index) : lastIndex;
    }, (recordIndex: number): any => {
      /* Carousel and tab mode copy the current panel's record (prevIndex), read after the move as
         released: an insert in front of it reads the record that has shifted into its place. */
      let copyFrom: any = listCopyFrom;
      if (!this.isRenderModeList && this.copyDefaultValueFromLastEntry && list.count > 1) {
        const lastIndex = list.count - 1;
        const fromIndex = prevIndex > -1 && prevIndex <= lastIndex ? prevIndex : lastIndex;
        copyFrom = fromIndex > -1 ? list.getRecord(fromIndex) || {} : undefined;
      }
      if (this.isValueEmpty(this.defaultPanelValue) && !copyFrom) return undefined;
      return QuestionPanelDynamicModel.fillMissingValues(this.applyNewRecordValues({}, this.defaultPanelValue, copyFrom), list.getRecord(recordIndex));
    }, undefined, (): void => this.storeRecordsToCountCore());
  }
  // The built panel's values where the default record and the copy give none, inside a nesting key they give too.
  private static fillMissingValues(record: any, src: any): any {
    if (!Helpers.isValueObject(src, true)) return record;
    for (const key in src) {
      if (record[key] === undefined) {
        record[key] = Helpers.getUnbindValue(src[key]);
      } else if (Helpers.isValueObject(record[key], true) && Helpers.isValueObject(src[key], true)) {
        QuestionPanelDynamicModel.fillMissingValues(record[key], src[key]);
      }
    }
    return record;
  }
  private panelAddScope: Scope = new Scope();
  public isRequireConfirmOnDelete(val: any): boolean {
    if (!this.confirmDelete) return false;
    const target = this.resolvePanelTarget(val);
    if (!target || !target.item && target.recordIndex < 0) return false;
    return this.isRecordToConfirmOnDelete(!!target.item ? (<QuestionPanelDynamicItem>target.item).panel.getValue() : target.record);
  }
  /* What removePanel and isRequireConfirmOnDelete act on. A panel, or its item, names itself. A number
     is a position among the visible records of the whole view, as currentIndex is (resolveRecordTarget):
     without paging a position in visiblePanels, under paging the record it names may be on another
     page and have no panel. A disposed panel is not in visiblePanels: it names nothing. */
  private resolvePanelTarget(val: any): IRecordTarget {
    // visiblePanels and not the core array: the getter builds panels that were not built yet.
    const visPanels = this.visiblePanels;
    if (Helpers.isNumber(val)) {
      return this.resolveRecordTarget(val, this.visiblePanelCount, (pos: number): QuestionRecordItem => <QuestionRecordItem>visPanels[pos]?.data);
    }
    const pos = this.getVisualPanelIndex(val);
    if (pos < 0 || pos >= visPanels.length) return undefined;
    const item = <QuestionRecordItem>visPanels[pos].data;
    return this.createItemTarget(item, this.getVisibleIndexAtPosition(pos));
  }
  /**
   * Switches Dynamic Panel to the next panel. Returns `true` in case of success, or `false` if `displayMode` is `"list"` or the current panel contains validation errors.
   * @see displayMode
   */
  /* A move the respondent makes, one record forward. Without paging the current panel is validated
     first, whatever the survey's checkErrorsMode says, as it always has been. With paging, inside the
     page the current panel is validated; the last panel of a page moves to the next page, and that
     page leave validates the page's panels. Both follow the survey's checkErrorsMode and wait for
     asynchronous validators (layer 1). Returns false only for an error found at once. */
  public goToNextPanel(): boolean {
    const index = this.currentIndex;
    if (index < 0) return false;
    if (!this.isPagingActive) {
      if (!this.canLeaveCurrentPanel()) return false;
      this.currentIndex = index + 1;
      return true;
    }
    // The current panel is the last one of the page: the next record is on the next page.
    const isLeavingPage = this.canGoToNextRecord && this.getPanelVisibleIndex(this.getVisiblePanelAt(index + 1)) !== index + 1;
    return this.leavePage(true, (): void => {
      if (this.canGoToNextRecord) {
        this.moveToVisibleIndex(index + 1);
      }
    }, (context: ValidationContext): boolean => isLeavingPage ? this.validatePageObjects(context) : this.validateCurrentPanel(context), true,
    isLeavingPage ? undefined : this.getCurrentPanelRecords());
  }
  // The record the current panel holds: what a Next inside the page validates, and nothing else.
  private getCurrentPanelRecords(): Array<number> {
    const panel = this.currentPanel;
    const position = !!panel ? this.panelsCore.indexOf(panel) : -1;
    return position < 0 ? [] : [this.getRecordIndexAtCreatedPosition(position)];
  }
  /**
   * Switches Dynamic Panel to the previous panel.
   */
  // A move back: it does not validate, as the survey's previous page does not.
  public goToPrevPanel() {
    const index = this.currentIndex;
    if (index <= 0) return;
    this.cancelPendingPageMove();
    this.moveToVisibleIndex(index - 1);
  }
  public removePanelUI(value: any): void {
    this.removePanel(value, this.isRequireConfirmOnDelete(value));
  }
  /**
   * Deletes a panel from the [`panels`](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model#panels) array.
   * @param value A `PanelModel` instance or zero-based panel index.
   * @param confirmDelete *(Optional)* Pass `true` if you want to perform additional actions: check whether the panel [can be removed](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model#canRemovePanel) and display a confirmation dialog.
   * @see addPanel
   */
  /* A number is a position among the visible records of the whole view (see resolvePanelTarget): under
     paging a record on another page is removed too, without a panel - so without the panel events. A
     source that pages itself refuses one it has not loaded and reports it. */
  public removePanel(value: any, confirmDelete?: boolean): void {
    const target = this.getRemoveTarget((): IRecordTarget => this.resolvePanelTarget(value));
    if (!target) return;
    const isUI = confirmDelete !== undefined;
    if (isUI) {
      if (!this.canRemovePanel) return;
      const removePanel = (current: IRecordTarget): void => {
        const shownAt = !!current.item ? this.visiblePanelsCore.indexOf((<QuestionPanelDynamicItem>current.item).panel) : -1;
        const visIndex = this.removePanelCore(current);
        // The focus moves also when a handler cancels the removal, as it always has.
        this.focusAfterPanelRemoved(visIndex > -1 ? visIndex : shownAt);
        this.keepFocusForReadAfterRemoval(visIndex);
      };
      this.runRecordRemoval(target, confirmDelete, this.confirmDeleteText, removePanel);
    } else {
      this.removePanelCore(target);
    }
  }
  private focusAfterPanelRemoved(visIndex: number): void {
    const pnlCount = this.visiblePanels.length;
    const nextIndex = visIndex >= pnlCount ? pnlCount - 1 : visIndex;
    const element = pnlCount === 0 ? () => this.addPanelAction?.getInputElement() : (nextIndex > -1 ? () => this.getRemovePanelAction(this.visiblePanels[nextIndex])?.getInputElement() : "");
    if (!!element) {
      SurveyElement.FocusElement(() => this.isDisposed ? undefined : element(), true, this.survey?.rootElement, this.shouldHandleFocusScroll);
    }
  }
  // After the panels were rebuilt from a committed read; FocusElement's own timeout lets them render.
  protected focusItemAfterRead(index: number): void {
    this.focusAfterPanelRemoved(index);
  }
  // Returns the removed panel's position in visiblePanels, -1 when no panel was removed.
  private removePanelCore(target: IRecordTarget): number {
    let res = -1;
    this.runCurrentPanelChange((): void => { res = this.removePanelCoreInScope(target); });
    return res;
  }
  /* The record that becomes current when the current panel is removed: the next panel on its page, or,
     when it was the last of its page, the previous record - under paging on the previous page when the
     page is left empty. Without paging the page is every panel. panel: the successor's panel on the
     page; visibleIndex: the position the successor has after the removal. */
  private getRemovalSuccessor(panel: PanelModel, visibleIndex: number): { panel: PanelModel, visibleIndex: number } {
    const visPanels = this.visiblePanelsCore;
    const pos = visPanels.indexOf(panel);
    if (pos > -1 && pos + 1 < visPanels.length) return { panel: visPanels[pos + 1], visibleIndex: visibleIndex };
    if (pos > 0) return { panel: visPanels[pos - 1], visibleIndex: visibleIndex - 1 };
    return { panel: null, visibleIndex: visibleIndex - 1 };
  }
  private removePanelCoreInScope(target: IRecordTarget): number {
    this.dynamicAnimation.removedPanelIndex = target.visibleIndex;
    const panelOf = (removal: IRecordRemoval): PanelModel => !!removal.item ? (<QuestionPanelDynamicItem>removal.item).panel : undefined;
    let visIndex = -1;
    const removal = this.removeTarget(target, (resolved: IRecordRemoval): boolean => {
      const panel = panelOf(resolved);
      return !panel || !this.survey || this.dynamicPanelCallbacks.dynamicPanelRemoving(this, addRecordGetter({ panelIndex: resolved.viewIndex, panel: panel, allow: true }, panel));
    }, (resolved: IRecordRemoval): IPanelRemoval => {
      const panel = panelOf(resolved);
      visIndex = !!panel ? this.visiblePanelsCore.indexOf(panel) : -1;
      this.dynamicAnimation.removedPanel = panel;
      const isCurrentRemoved = !!panel && !this.isRenderModeList && this.getPropertyValue("currentPanel", null) === panel;
      return Object.assign(resolved, { visiblePosition: visIndex,
        successor: isCurrentRemoved ? this.getRemovalSuccessor(panel, target.visibleIndex) : undefined });
    });
    if (!removal) return -1;
    const removedPanel = panelOf(removal);
    if (!!removedPanel) {
      this.disposePanels([removedPanel]);
    }
    return visIndex;
  }
  private detachingPanelScope: Scope = new Scope();
  private get isDetachingPanel(): boolean {
    return this.detachingPanelScope.isActive;
  }
  // QuestionRecordsModel hooks of a removal: the panels are the objects.
  protected getItemPosition(item: QuestionRecordItem): number {
    const panels = this.panelsCore;
    for (let i = 0; i < panels.length; i++) {
      if (panels[i].data === item) return i;
    }
    const kept = this.keptPanelPositionsScope.value;
    const position = !!kept ? kept.get(item) : undefined;
    return position !== undefined ? position : -1;
  }
  /* While rebuildPanelsForView creates the panels in front of a kept panel, the kept panel waits outside
     the panels for its position: it reads and writes the record of that position, not the one of the
     panel being created (getRecordIndexOfUnknownItem). */
  private keptPanelPositionsScope: ValueScope<Map<QuestionRecordItem, number>> = new ValueScope<Map<QuestionRecordItem, number>>(undefined);
  /* The successor of a removed current panel is selected while the panel has left the panels and its
     record is still in the list: a write of the successor in between would go to the position of the
     removed record. A successor never rendered renders when the record has left the list. */
  private successorSelectionScope: Scope = new Scope();
  private successorToRender: PanelModel = undefined;
  protected removeResolvedRecord(removal: IRecordRemoval): void {
    this.successorToRender = undefined;
    try {
      super.removeResolvedRecord(removal);
    } finally {
      const panel = this.successorToRender;
      this.successorToRender = undefined;
      if (!!panel && !panel.wasRendered && this.getPropertyValue("currentPanel", null) === panel) {
        this.renderPanelInOneWrite((): void => this.panelOnFirstRendering(panel));
      }
    }
  }
  /* The panel leaves the panels, and the successor is selected. A panel on the page is selected now;
     its record is held, and the remove renumbers it, so the rebuilds that follow - the refill of the
     page, the read of a source that pages itself - keep it. A successor on the previous page has no
     panel yet: its position is kept for the rebuild of that page, which the page clamp of the remove
     asks for. */
  protected detachItem(removal: IPanelRemoval): void {
    if (removal.position > -1) {
      this.detachingPanelScope.run((): void => {
        this.markPanelsLeft(this.panelsCore.splice(removal.position, 1));
      });
    }
    const successor = removal.successor;
    if (!!successor) {
      if (!!successor.panel) {
        this.successorSelectionScope.run((): void => { this.currentPanel = successor.panel; });
      } else {
        this.currentPanel = null;
        if (successor.visibleIndex > -1)this.keepPendingVisibleIndex(successor.visibleIndex);
      }
    }
    this.setRecordCountProperty(this.panelCount);
    if (!!removal.item) {
      this.singleInputOnRemoveItem(removal.visiblePosition);
    }
  }
  /* The storage write of a removal, inside the panel's internal value change: the list's callbacks and
     onDynamicPanelRemoved run in it - user code. The removed event comes after the refill, as the
     matrix's does: the handler sees the page as it will be shown. */
  protected removeStoredRecord(removal: IRecordRemoval, refill: () => void): void {
    const list = this.dataList;
    const recordIndex = removal.recordIndex;
    const panel = !!removal.item ? (<QuestionPanelDynamicItem>removal.item).panel : undefined;
    this.runInternalValueChange((): void => {
      list.remove(recordIndex);
      /* Without a view the current panel names its record by position, and a panel that replaced
         the removed current one was selected before the list knew about the remove: its record is
         taken again. */
      if (!this.hasDataListView && !this.isRenderModeList && !!this.getPropertyValue("currentPanel", null)) {
        this.setCurrentRecordIndex(this.getPanelRecordIndex(this.getPropertyValue("currentPanel")));
      }
      this.updateFooterActions();
      this.fireCallback(this.panelCountChangedCallback);
      refill();
      this.notifyOnPanelAddedRemoved(false, removal.viewIndex, panel, removal);
    });
  }
  // index: the released meaning of panelIndex (getRecordViewIndex).
  // removal: the removed panel's, whose record is read from it (getRemovedRecord).
  private notifyOnPanelAddedRemoved(isAdded: boolean, index: number, panel: PanelModel, removal?: IRecordRemoval): void {
    // The panel may be gone by now: adding one programmatically while panelCountExpression is
    // set re-evaluates the expression, which drops the panel again before this notification
    if (!panel) return;
    const sQN = this.getShowQuestionNumbers();
    if (this.survey) {
      const updateIndeces = sQN === "default";
      if (isAdded) {
        this.dynamicPanelCallbacks.dynamicPanelAdded(this, addRecordGetter({ panel: panel, panelIndex: index }, panel), updateIndeces);
      } else {
        this.dynamicPanelCallbacks.dynamicPanelRemoved(this, { panel: panel, panelIndex: index, getRecord: (): any => this.getRemovedRecord(removal) }, updateIndeces);
      }
    }
    if (isAdded && !!panel && (sQN === "onpanel" || sQN === "recursive")) {
      panel.setVisibleIndex(0);
    }
  }
  private recursiveNoCallback(): string {
    return this.getShowQuestionNumbers() === "recursive" ? this.no : "";
  }
  private getVisualPanelIndex(val: any): number {
    if (Helpers.isNumber(val)) return val;
    const visPanels = this.visiblePanelsCore;
    for (var i = 0; i < visPanels.length; i++) {
      if (visPanels[i] === val || visPanels[i].data === val) return i;
    }
    return -1;
  }
  public locStrsChanged(changes?: ChangedKeys) {
    super.locStrsChanged(changes);
    this.locTemplateTitle.strChanged(changes);
    var panels = this.panelsCore;
    for (var i = 0; i < panels.length; i++) {
      panels[i].locStrsChanged(changes);
    }
    if (this.tabbedMenu) {
      this.tabbedMenu.locStrsChanged(changes);
    }
  }
  public randomSeedChanged(): void {
    const panels = this.panelsCore;
    for (var i = 0; i < panels.length; i++) {
      panels[i].randomSeedChanged();
    }
  }
  protected verifyValueCore(val: any, context: IVerifyDataContext): boolean {
    if (!super.verifyValueCore(val, context)) return false;
    if (!context.checks.reportUnknownProperties || !Array.isArray(val)) return true;
    // Verification builds the panels, as it always has.
    this.buildPanelsFirstTime(this.canBuildPanels);
    this.verifyRecordsUnknownKeys(val, context);
    return true;
  }
  /* QuestionRecordsModel hook of isRecordKeyUnknown, as released: a key a question of the record's panel
     - of the template for a record without a panel - stores under its value name, or a comment or
     totals key of such a question by its name, the suffix at the end. With a nesting panel a key of
     the record is one of the panel's level: a question's value name or comment key, or a nesting panel's key. */
  protected isRecordKeyOfType(key: string, item: QuestionRecordItem): boolean {
    const panel = !!item ? (<QuestionPanelDynamicItem>item).panel : this.template;
    const level = this.getRecordKeyLevel(panel.elements);
    const isKnown = !!level ? level.isKnownKey(key) : !!panel.getQuestionByValueName(key);
    return isKnown || this.isCorrectValueWithPostPrefix(panel, key, settings.commentSuffix) ||
      this.isCorrectValueWithPostPrefix(panel, key, settings.matrix.totalsSuffix);
  }
  // "none" and "rows": the panels that exist; "all": panels, which builds them.
  protected forEachNestedWalkItem(build: NestedWalkBuild, func: NestedWalkItemVisit): boolean | void {
    const panels = build === "all" ? this.panels : this.panelsCore;
    const visiblePanels = new Set<PanelModel>(this.visiblePanelsCore);
    return panels.some((panel, position) => func(panel, position, visiblePanels.has(panel)));
  }
  protected forEachNestedElementOfItem(item: NestedWalkItem, position: number, visible: boolean,
    build: NestedWalkBuild, visit: NestedElementVisit): boolean | void {
    const segment = this.getRecordIndexAtCreatedPosition(position);
    return visit({ element: <PanelModel>item, role: "item", segment: segment, location: "nested", visible: visible });
  }
  protected clearIncorrectValuesInObjects(): void {
    for (var i = 0; i < this.panelsCore.length; i++) {
      this.clearIncorrectValuesInPanel(i);
    }
  }
  /* QuestionRecordsModel hook: a temporary panel for a record without one, built from the template as
     a page builds a panel (onQuestionCreated is raised), without the questions the clean-up does not
     judge. It is not among the panels and no add event fires. The panel's own released
     clearIncorrectValues judges the record. */
  protected createRecordCleanupObject(index: number, record: any): IRecordCleanupObject {
    const panel = this.createAndSetupNewPanelObject();
    const json = this.getRecordCleanupJson((): any => {
      const res = this.template.toJSON();
      delete res.visibleIf;
      const skipped = this.template.questions.filter((q: Question): boolean => this.isRecordCleanupSkipped(q)).map((q: Question): string => q.name);
      return removeRecordCleanupSkipped(res, skipped);
    });
    new JsonObject().toObject(json, panel, this.getLoadOptionsForCopy());
    panel.questions.forEach(q => q.setParentQuestion(this));
    // Attached without running its conditions: they run once the record is loaded (runCondition).
    const item = new QuestionPanelDynamicItem(this, panel, true);
    return {
      item: item,
      runCondition: (properties: HashTable<any>): void => {
        // The panels a build creates take their records once more after it (setValueAfterPanelsCreating).
        item.updateFromRecord(this.getRecordCleanupCopy(item, false));
        const newProps = Helpers.createCopy(properties);
        newProps[settings.expressionVariables.panel] = panel;
        panel.runCondition(newProps);
        // A page build renders its panels next (panelOnFirstRendering): a select question takes its other value then.
        panel.onFirstRendering();
      },
      clearIncorrectValues: (): void => { panel.clearIncorrectValues(); },
      validate: (): boolean => this.validateRecordObjectQuietly((context: ValidationContext): boolean => panel.validateElement(context)),
      clearValueIfInvisible: (reason: string): void => { this.clearValueInPanelIfInvisible(panel, reason); },
      dispose: (): void => { panel.dispose(); }
    };
  }
  /* index is a CREATED position - what it has always been for this method; under paging a created
     position of the whole view. A record without a panel on the page answers null: nothing is built and
     the page stays (getQuestionFromRecord reaches the panel a record has). */
  public getQuestionFromArray(name: string, index: number): IQuestion {
    if (this.isPagingActive) {
      const target = this.getRecordTargetAtCreatedIndex(index);
      return !!target && target.recordIndex > -1 ? this.getQuestionFromRecord(name, target.recordIndex) : null;
    }
    if (index < 0 || index >= this.panelsCore.length) return null;
    return this.panelsCore[index].getQuestionByName(name);
  }
  // QuestionRecordsModel hook of getQuestionFromRecord.
  protected getItemQuestionByName(item: QuestionRecordItem, name: string): IQuestion {
    return (<QuestionPanelDynamicItem>item).panel.getQuestionByName(name);
  }
  /* The unknown keys of a record go in one write. A matrix row removes them one write per key
     (deleteUnknownValueKey). Both as released, so the number of value-change events differs. */
  private clearIncorrectValuesInPanel(position: number) {
    var panel = this.panelsCore[position];
    panel.clearIncorrectValues();
    const index = this.getRecordIndexAtCreatedPosition(position);
    const record = index < 0 ? undefined : this.getListRecordAt(index);
    if (!record) return;
    const keys = this.getRecordUnknownKeys(index, record, <QuestionPanelDynamicItem>panel.data);
    // The unknown keys inside a nesting panel's object go in the same write.
    const paths = this.getRecordNestedUnknownPaths(record);
    if (keys.length === 0 && paths.length === 0) return;
    this.writeRecordAt(index, (values: any): void => {
      keys.forEach((key: string): void => { delete values[key]; });
      deleteObjectPaths(values, paths);
    });
  }
  private isCorrectValueWithPostPrefix(
    panel: PanelModel,
    key: string,
    postPrefix: string
  ): boolean {
    const name = getNameOfSuffixedKey(key, postPrefix);
    return !!name && !!panel.getQuestionByName(name);
  }
  public addConditionObjectsByContext(objects: Array<IConditionObject>, context: any): void {
    const contextQ = !!context?.isValidator ? context.errorOwner : context;
    const hasContext = !!context && (context === true || this.template.questions.indexOf(contextQ) > -1);
    const panelObjs = new Array<IConditionObject>();
    // the keys of the nesting panels around each entry's question: a record stores it under them
    const keyPrefixes = new Array<string>();
    const questions = this.template.questions;
    for (var i = 0; i < questions.length; i++) {
      questions[i].addConditionObjectsByContext(panelObjs, context);
      const keyPrefix = this.getConditionObjectsKeyPrefix(questions[i], this.template);
      while(keyPrefixes.length < panelObjs.length) keyPrefixes.push(keyPrefix);
    }
    const ownName = this.getConditionObjectsPrefixName();
    for (var index = 0; index < settings.panel.maxPanelCountInCondition; index++) {
      const indexStr = "[" + index + "].";
      const prefixName = ownName + indexStr;
      const prefixText = this.processedTitle + indexStr;
      for (var i = 0; i < panelObjs.length; i++) {
        if (!!panelObjs[i].context) {
          objects.push(panelObjs[i]);
        } else {
          objects.push({
            name: prefixName + keyPrefixes[i] + panelObjs[i].name,
            text: prefixText + panelObjs[i].text,
            question: panelObjs[i].question,
          });
        }
      }
    }
    if (hasContext) {
      const prefixName = context === true ? ownName + "." : "";
      const prefixText = context === true ? this.processedTitle + "." : "";
      // {panel.street} reads a question inside the record's nesting panel by its name: no key in front of it
      const panelPrefix = settings.expressionVariables.panel + ".";
      for (var i = 0; i < panelObjs.length; i++) {
        if (panelObjs[i].question == context) continue;
        const obj: IConditionObject = {
          name: prefixName + panelPrefix + panelObjs[i].name,
          text: prefixText + panelPrefix + panelObjs[i].text,
          question: panelObjs[i].question
        };
        obj.context = this;
        objects.push(obj);
      }
    }
  }
  public getConditionJson(operator: string = null, path: string = null): any {
    if (!path) return super.getConditionJson(operator);
    var questionName = path;
    var pos = path.indexOf(".");
    if (pos > -1) {
      questionName = path.substring(0, pos);
      path = path.substring(pos + 1);
    }
    var question = this.template.getQuestionByName(questionName);
    if (!question) return null;
    return question.getConditionJson(operator, path);
  }
  private updatePanelsReadOnly(): void {
    const readOnly = this.areRecordsReadOnly;
    this.template.readOnly = readOnly;
    for (let i = 0; i < this.panelsCore.length; i++) {
      this.panelsCore[i].readOnly = readOnly;
    }
  }
  protected onReadOnlyChanged(): void {
    this.updatePanelsReadOnly();
    this.updateNoEntriesTextDefaultLoc();
    super.onReadOnlyChanged();
  }
  private updateNoEntriesTextDefaultLoc(): void {
    const loc = this.getLocalizableString("noEntriesText");
    if (!loc) return;
    loc.localizationName = this.getNoEntriesLocalizationName();
  }
  private getNoEntriesLocalizationName(): string {
    return !this.showAddPanelButton ? "noEntriesReadonlyText" : "noEntriesText";
  }
  public onSurveyLoad(): void {
    this.template.readOnly = this.areRecordsReadOnly;
    this.template.onSurveyLoad();
    const newPanelCount = this.adjustPanelCount();
    if (newPanelCount > -1) {
      this.setRecordCountProperty(newPanelCount);
    }
    super.onSurveyLoad();
    // The one hook every load ends with: the sort and the filter the JSON authored reach the list
    // here, once, whatever order their keys came in.
    this.flushAuthoredView();
  }
  private adjustPanelCount(): number {
    const pnlCount = this.getPropertyValue("panelCount");
    if (pnlCount < this.minPanelCount) {
      return this.minPanelCount;
    }
    if (pnlCount > this.panelCountLimit) {
      return this.panelCountLimit;
    }
    return -1;
  }
  private hasPanelBuildFirstTime: boolean;
  private isBuildingPanelsFirstTime: boolean;
  private buildPanelsFirstTime(force: boolean = false): void {
    if (this.hasPanelBuildFirstTime) return;
    if (!force && this.wasNotRenderedInSurvey) return;
    try {
      this.runWithoutAnimations(() => this.buildPanelsFirstTimeCore());
    } finally {
      this.isBuildingPanelsFirstTime = false;
    }
  }
  private buildPanelsFirstTimeCore(): void {
    // Before the flag: a page size that changes here resets the list, and that reset must not build.
    this.syncListPageSize();
    this.hasPanelBuildFirstTime = true;
    this.isBuildingPanelsFirstTime = true;
    // Panels that exist before the first build (built while the question had no survey) are attached
    // again below; the ones this build creates were attached to their item on creation.
    const panelsBefore: Array<PanelModel> = [].concat(this.panelsCore);
    if (this.isRemoteData) {
      /* The records come from a data source: the panels are built for the loaded window and the
         stored panelCount says nothing about them - it is the authored count, and the source owns the
         record count (recordCount). Without this branch a question that gets its source before its
         first rendering would never build a panel. */
      this.rebuildFromDataList();
    } else if (this.hasDataListView) {
      /* The records first, then the panels the view holds - under paging, the page's: the panelCount
         setter would compare the count with the records the value already holds and build nothing.
         A sort or a filter without paging is a view too: a defaultValue applied on load gives the
         records before this build, and the panelCount branch below would build no panel for them (#12398). */
      const count = this.getPropertyValue("panelCount");
      if (count > 0 && count !== this.storedRecordCount) {
        this.updateBindings("panelCount", count);
        this.syncRecordCount(count);
      }
      this.rebuildFromDataList();
    } else if (this.getPropertyValue("panelCount") > 0) {
      this.setRecordCountCore(this.getPropertyValue("panelCount"));
    }
    if (this.useTemplatePanel) {
      this.rebuildPanels();
    }
    this.setPanelsSurveyImpl(panelsBefore);
    this.setPanelsState();
    this.assignOnPropertyChangedToTemplate();
    this.runTriggersOnFirstBuild((): Array<QuestionRecordItem> => this.visiblePanelsCore.map(p => <QuestionRecordItem>p.data),
      (item: QuestionRecordItem): any => this.getItemData(item), settings.expressionVariables.panel);
    // The panels that were built: under paging the page's, as a remote first build has always done.
    if (!!this.survey) {
      for (var i = 0; i < this.panelsCore.length; i++) {
        this.notifyOnPanelAddedRemoved(true, this.getPanelViewIndex(i), this.panelsCore[i]);
      }
    }
    this.updateIsReady();
    if (!this.showAddPanelButton) {
      this.updateNoEntriesTextDefaultLoc();
    }
    this.updateFooterActions();
  }
  private get showAddPanelButton(): boolean { return this.isRecordAddAllowed(this.allowAddPanel); }
  private get wasNotRenderedInSurvey(): boolean {
    return !this.hasPanelBuildFirstTime && !this.wasRendered && !!this.survey;
  }
  private get canBuildPanels(): boolean {
    return !this.isLoadingFromJson && !this.useTemplatePanel;
  }
  protected onFirstRenderingCore(): void {
    super.onFirstRenderingCore();
    this.buildPanelsFirstTime();
    this.template.onFirstRendering();
  }
  public localeChanged(): void {
    super.localeChanged();
    this.panelsCore.forEach(panel => panel.localeChanged());
  }
  protected runItemsCondition(properties: HashTable<any>): void {
    // One paging sync and one render for the whole run, a page rebuild included.
    this.runWithOneRender((): void => {
      if (!this.rebuildStalePage(properties).isRebuilt) {
        this.runPanelsCondition(this.panelsCore, properties);
      }
    });
  }
  protected getRecordVisibleIfPropertyName(): string {
    return "templateVisibleIf";
  }
  protected runTriggersInObjects(name: string, value: any, keys: any): void {
    this.visiblePanelsCore.forEach(p => {
      (<QuestionRecordItem>p.data).runTriggers(name, value, keys);
    });
  }
  private reRunCondition() {
    if (!this.data) return;
    this.runCondition(this.getDataFilteredProperties());
  }
  protected runPanelsCondition(panels: PanelModel[], properties: HashTable<any>): void {
    /* Every paging sync and page render requested during the run - by the "visible" handler, which
       fires inside panel.runCondition(), by the call below, by anything a condition reaches - collapses
       into one after the loop. */
    const isPanelsCore = panels === this.panelsCore;
    if (isPanelsCore) {
      this.onBuiltItemsWalked();
    }
    let visibleIndex = 0;
    this.runWithOneRender((): void => this.runInternalValueChange((): void => this.runComputedWrites((): void => {
      for (var i = 0; i < panels.length; i++) {
        const panel = panels[i];
        const panelName = settings.expressionVariables.panel;
        const newProps = Helpers.createCopy(properties);
        newProps[panelName] = panel;
        panel.runCondition(newProps);
        // The owner-visibility layer of the list: visiblePanels stays incrementally maintained by the
        // "visible" property-changed handler, this only keeps the list flags in step with it - for
        // the panels of the question at once after the loop (setItemRecordsVisible, as the matrix's rows).
        if (!isPanelsCore)this.setPanelRecordVisible(panel);
        if (panel.isVisible) {
          visibleIndex++;
        }
      }
      if (isPanelsCore)this.setItemRecordsVisible(panels.length, (position: number): boolean => panels[position].visible);
    })));
    if (isPanelsCore) {
      this.clearHiddenAnswersWithoutObjects(properties);
    }
  }
  // QuestionRecordsModel hook of updateRecordsExpressionFields: the expression questions of the template.
  protected getRecordExpressionQuestions(): Array<QuestionExpressionModel> {
    return this.template.questions.filter((q: Question): boolean => q.getType() === "expression") as Array<QuestionExpressionModel>;
  }
  // QuestionRecordsModel hooks of clearHiddenAnswersWithoutObjects: the template questions and the panels around them.
  protected getRecordConditionalInputs(): Array<Question> {
    const template = this.template;
    return template.questions.filter((q: Question): boolean => {
      for (let el: any = q; !!el && el !== template; el = el.parent) {
        if (!!el.visibleIf) return true;
      }
      return false;
    });
  }
  protected getRecordInputContainer(): PanelModelBase {
    return this.template;
  }
  /* renderedPanels is built eagerly and not on read, as the matrix's renderedTable is: it is what the
     panels animation shows - the panels animating out included - and what decides when a left panel
     can be disposed. So every panel that appears, disappears or is created during a run would render
     the page again; while a run is suspended, those renders and paging syncs are only noted and
     runDeferredPagingSync makes one of each after it. A nested run leaves it to the outer one. */
  private pagingSyncSuspendScope: Scope = new Scope();
  private isPagingSyncPending: boolean;
  private isRenderedPanelsUpdatePending: boolean;
  private runWithOneRender(func: () => void): void {
    this.pagingSyncSuspendScope.run(func);
    if (!this.pagingSyncSuspendScope.isActive) {
      this.runDeferredPagingSync();
    }
  }
  private runDeferredPagingSync(): void {
    const syncPaging = this.isPagingSyncPending;
    const render = this.isRenderedPanelsUpdatePending;
    this.isPagingSyncPending = false;
    this.isRenderedPanelsUpdatePending = false;
    if (syncPaging) {
      super.syncPagingState();
    }
    // One render for both requests: the paging sync renders the page only when paging is active.
    if ((render || syncPaging && this.isPagingActive) && !this.isUpdatingRenderedPanels) {
      this.updateRenderedPanels();
    }
  }
  // The render a panel that appeared or disappeared asks for; deferred while conditions run.
  private requestRenderedPanelsUpdate(): void {
    if (this.pagingSyncSuspendScope.isActive) {
      this.isRenderedPanelsUpdatePending = true;
      return;
    }
    this.updateRenderedPanels();
  }
  /* The on-value-change check. A key question the value change did not write is validated first: its
     validation resets its errors, and the duplicate check adds them. */
  private hasKeysDuplicated(context: ValidationContext): boolean {
    const keyName = this.getRecordKeyName();
    if (!keyName) return false;
    const qs = this.changingValueQuestionsScope.value;
    this.visiblePanelsCore.forEach((panel: PanelModel): void => {
      const question = <Question>panel.getQuestionByValueName(keyName);
      if (!!question && !question.isEmpty() && qs.indexOf(question) < 0) {
        question.validateElement(context);
      }
    });
    return this.checkRecordsUniqueness(context.fireCallback, undefined, (question: Question): void => context.setErrorElement(question)).length > 0;
  }
  private updatePanelsContainsErrors() {
    const qs = this.changingValueQuestionsScope.value;
    if (!Array.isArray(qs) || qs.length === 0) return;
    var question = qs[0];
    var parent = <PanelModel>question.parent;
    while(!!parent) {
      parent.updateContainsErrors();
      parent = <PanelModel>parent.parent;
    }
    this.updateContainsErrors();
  }
  protected validateElementCore(context: ValidationContext): boolean {
    if (this.internalValueChangeScope.isActive && !this.hasInputInChangedQuestions() || this.isBuildingPanelsFirstTime) return true;
    return super.validateElementCore(context);
  }
  // QuestionRecordsModel hook of validateElementCore: the questions a value change wrote, otherwise the panels.
  protected validateRecordObjectsOfPage(context: ValidationContext): boolean {
    const qs = this.changingValueQuestionsScope.value;
    if (!Array.isArray(qs)) return this.validateInPanels(context);
    let qRes = true;
    this.validateRecordObjects(context, (): void => {
      qs.forEach(q => {
        qRes = q.validateElement(context) && qRes;
      });
    });
    const res = !this.hasKeysDuplicated(context) && qRes;
    this.updatePanelsContainsErrors();
    return res;
  }
  // QuestionRecordsModel hook: the key the duplicate checks compare (getUniqueColumnsNames).
  protected getRecordKeyName(): string {
    return this.keyName;
  }
  protected getDuplicationErrorText(): string {
    return this.keyDuplicationError;
  }
  private hasInputInChangedQuestions(): boolean {
    const qs = this.changingValueQuestionsScope.value;
    if (!Array.isArray(qs) || qs.length === 0) return false;
    for (let i = 0; i < qs.length; i++) {
      if (qs[i].hasInput) return true;
    }
    return false;
  }
  protected getIsAnswered(): boolean {
    if (!super.getIsAnswered()) return false;
    var panels = this.visiblePanelsCore;
    for (var i = 0; i < panels.length; i++) {
      var visibleQuestions = <Array<any>>[];
      panels[i].addQuestionsToList(visibleQuestions, true);
      for (var j = 0; j < visibleQuestions.length; j++) {
        if (!visibleQuestions[j].isAnswered) return false;
      }
    }
    return true;
  }
  protected clearValueOnHidding(isClearOnHidden: boolean): void {
    if (this.isRemoteData) return;
    if (!isClearOnHidden) {
      if (!!this.survey && this.survey.getQuestionClearIfInvisible("onHidden") === "none") return;
      this.clearValueInPanelsIfInvisible("onHiddenContainer");
    }
    super.clearValueOnHidding(isClearOnHidden);
  }
  // The questions of the panels are cleared as the elements of a hidden container.
  protected clearObjectsIfInvisible(reason: string): void {
    this.clearValueInPanelsIfInvisible(reason === "onHidden" ? "onHiddenContainer" : reason);
  }
  private clearValueInPanelsIfInvisible(reason: string): void {
    for (var i = 0; i < this.panelsCore.length; i++) {
      this.clearValueInPanelIfInvisible(this.panelsCore[i], reason);
    }
    this.clearValueInRecordsWithoutPanel(reason);
    this.clearValueInRecordsWithoutPanelAtComplete(reason);
  }
  private clearValueInPanelIfInvisible(panel: PanelModel, reason: string): void {
    panel.questions.forEach((q: Question): void => {
      if (q.visible && !panel.isVisible) return;
      q.clearValueIfInvisible(reason);
    });
  }
  /* Under paging in memory only the page has panels: the invisible answers of the records without one
     are cleared over the stored records, the way a panel clears its own questions
     (Question.clearValueIfInvisible), by the walk of QuestionRecordsModel
     (collectRecordChangesWithoutObjects), and the changes are written once, as one of the question's
     own changes. The template holds the questions of a record and the panels around them. The matrix
     has no such walk at clear time - its cells clear their answers only when they are hidden under
     onHidden (clearHiddenAnswersWithoutObjects follows that for the records without a row), and it
     drops a hidden row whole (clearInvisibleValuesInRows).
     - A record the list filter excludes has no object without paging either and keeps its answers.
     - A record the visibility condition hides keeps the answers of its questions that are visible
       themselves; the others go, as in a hidden panel.
     - A question is visible in a record when its visible / visibleIf and those of the template
       panels around it pass over the record (isRecordInputContainerVisible); the question and the record are its
       parents too (onHiddenContainer).
     - Clearing removes the value name and its comment key, the keys clearValue() removes. A question
       inside a nesting panel has them inside the panel's object (getRecordAnswerPath). A question
       without an answer is not judged: no condition runs for it.
     - A question that holds records or panels of its own is one question here: cleared whole when it
       is invisible, left as it is otherwise - its own clean-up does not run in a record without an
       object (a paging limitation). The same holds for any other clean-up inside one question.
     Cost: the walk's, only when the survey clears invisible values. */
  private clearValueInRecordsWithoutPanel(reason: string): void {
    if (!this.canCleanRecordsWithoutObjects() || this.isEmpty()) return;
    const properties = this.getDataFilteredProperties();
    this.decideRecordsVisibility();
    const questions = this.template.questions.filter((q: Question): boolean => this.canRecordQuestionBeCleared(q, reason));
    if (questions.length === 0) return;
    const paths = questions.map((q: Question): Array<string> => this.getRecordAnswerPath(q));
    const list = this.dataList;
    const isStartPage = !!this.page && this.page.isStartPage;
    const changes = this.collectRecordChangesWithoutObjects(properties, (index: number, record: any, visibility: IRecordElementVisibility): any => {
      // The parents every question of the record has: the question that owns the records and the record.
      const areQuestionAndRecordVisible = this.isVisible && list.isRecordVisible(index);
      let cleared: any;
      questions.forEach((q: Question, i: number): void => {
        if (!this.hasRecordQuestionAnswer(cleared || record, paths[i], q.requireUpdateCommentValue)) return;
        const isSelfVisible = visibility.isVisible(q);
        if (isSelfVisible && !list.isRecordVisible(index)) return;
        const isParentVisible = areQuestionAndRecordVisible && this.isRecordInputContainerVisible(visibility, q);
        const canClear = reason === "onHiddenContainer" && !isParentVisible ||
          !(isSelfVisible && isParentVisible) && !isStartPage && !q.hasVisibleValueSharer();
        if (!canClear) return;
        cleared = this.removeRecordAnswer(record, cleared, paths[i], q.requireUpdateCommentValue);
      });
      return cleared;
    });
    this.runInternalValueChange((): void => this.writeRecordChanges(changes));
  }
  /* At complete a built panel's questions run their own clean-up (a select question drops an answer
     its choices do not have): a record without a panel gets it after the invisible answers are cleared,
     over its stored answers, or from a temporary panel where a question's clean-up depends on the record
     (cleanRecordsWithoutObjectsAtComplete). Cost: a pass over the template questions per record, and a
     temporary panel only for a record that holds an answer of such a question (or one it computes), or an
     answer only a built question can judge. */
  // The survey passes "none" at completion when its own setting is "none": a question's clearIfInvisible still decides.
  private clearValueInRecordsWithoutPanelAtComplete(reason: string): void {
    if (reason !== "onComplete" && reason !== "none") return;
    this.cleanRecordsWithoutObjectsAtComplete(this.template, (cleanupObject: IRecordCleanupObject): void => cleanupObject.clearValueIfInvisible(reason));
  }
  // What puts a panel into visiblePanels.
  protected isItemVisible(item: QuestionRecordItem): boolean {
    return (<QuestionPanelDynamicItem>item).panel.visible;
  }
  public getValueGetterContext(): IValueGetterContext {
    return new PanelDynamicValueGetterContext(this);
  }
  protected getDisplayValueCore(keysAsText: boolean, value: any): any {
    var values = this.getUnbindValue(value);
    if (!values || !Array.isArray(values)) return values;
    return this.getRecordsDisplayValue(keysAsText, values);
  }
  /* The record's panel formats it. Under a view - a filter, a sort, paging - a record without a panel
     is formatted through the template, which gives the same text the panel would when the choices do
     not depend on the panel. Choices that depend on {panel.x}, and a choicesByUrl whose answer is not
     in the ChoicesRestful cache yet, give the raw value - reading here never starts a request. Without
     a view a record has no panel only while the panels were never built: it keeps its values. */
  protected getRecordDisplayValue(keysAsText: boolean, item: QuestionRecordItem, record: any, recordIndex: number): any {
    // Without a view a record without a panel is shown as it is stored, as released.
    if (!item) return this.hasDataListView ? this.formatRecordWithoutObject(keysAsText, record, recordIndex) : record;
    const panel = (<QuestionPanelDynamicItem>item).panel;
    // With a nesting panel the panel's own questions format its keys, and a nesting panel's object.
    return this.formatRecordDisplayValue(keysAsText, record, (key: string): Question =>
      this.getRecordKeyQuestion(key, panel) || this.getSharedQuestionFromArray(key, recordIndex), this.getRecordKeyLevel(panel.elements));
  }
  /* The panels are validated before the duplicate check: a panel's validation resets the errors of its
     key question, and the check adds them. The focus goes where the first error is: the first panel
     with an error of its own, otherwise the first duplicate. */
  private validateInPanels(context: ValidationContext): boolean {
    const panels = this.visiblePanels;
    const invalid = panels.filter((panel: PanelModel): boolean => !this.validateRecordObjects(context, (): boolean => panel.validateElement(context)));
    const duplicates = this.checkRecordsUniqueness(context.fireCallback, undefined, (question: Question): void => context.setErrorElement(question));
    const target = invalid[0] || panels.filter((panel: PanelModel): boolean => duplicates.indexOf(<QuestionRecordItem>panel.data) > -1)[0];
    if (!target) return true;
    if (!this.isRenderModeList && context.focusOnFirstError) {
      this.moveToVisibleIndex(this.getPanelVisibleIndex(target));
    }
    return false;
  }
  // A method of the question, which the tests spy on: getPanelActions asks it too.
  public getRemovePanelAction(panel: PanelModel): Action {
    return this.dynamicActions.getRemovePanelAction(panel);
  }
  public getPanelActions(panel: PanelModel): Array<IAction> {
    return this.dynamicActions.getPanelActions(panel);
  }
  public canRenderRemovePanelOnRight(panel: PanelModel): boolean {
    return this.dynamicActions.canRenderRemovePanelOnRight(panel);
  }
  /* The template JSON one batch of new panels shares: serialized for the first panel, copied for each
     next one, so every panel gets objects of its own (toObject keeps references into the JSON - a
     localizable string keeps its values object - and visibleIf is deleted from it). It lives for the batch
     only: a change inside a nested object of the template - a validator, choicesByUrl, a choice - notifies
     nothing, so a cache kept longer would go stale, and design mode and Creator edit the template while
     panels exist. Within the batch it is dropped when:
     - a survey event fired with a handler since it was taken (Event.getHandledFireCount): a handler is user
       code that can reach the template, and many events fire while a panel is created;
     - the template reports a change - a property of the template or of an element in it, elements added
       or removed (dropNewPanelsJson).
     A single panel takes no copy. User code that is not a survey event (a custom function, a component's
     onCreated, a custom widget) is not seen: a change it makes in a nested object of the template reaches
     the next batch. */
  private newPanelsJsonScope: ValueScope<{ json: any, fireCount: number }> = new ValueScope<{ json: any, fireCount: number }>();
  private runCreatingPanels(count: number, func: () => void): void {
    // A batch inside another one (a template change rebuilds the panels) has a JSON of its own or none.
    this.newPanelsJsonScope.run(count > 1 ? { json: undefined, fireCount: 0 } : undefined, func);
  }
  private getNewPanelJson(): any {
    const batch = this.newPanelsJsonScope.value;
    if (!batch) return this.template.toJSON();
    if (batch.json !== undefined && batch.fireCount === Event.getHandledFireCount()) return copyPlainValue(batch.json);
    const json = this.template.toJSON();
    // Copied before the panel loads it.
    batch.json = copyPlainValue(json);
    batch.fireCount = Event.getHandledFireCount();
    return json;
  }
  private dropNewPanelsJson(): void {
    const batch = this.newPanelsJsonScope.value;
    if (!!batch) {
      batch.json = undefined;
    }
  }
  // The values a new panel writes while it is attached - its defaults - are computed (runComputedWrites).
  protected createNewPanel(): PanelModel {
    const recordIndex = this.getRecordIndexAtCreatedPosition(this.panelsCore.length);
    const isStored = this.isBuildingChildrenForStoredRecords() || this.isRecordStoredAt(recordIndex);
    return this.runBuildForStoredRecords(isStored, (): PanelModel => this.runComputedWrites((): PanelModel => this.createNewPanelCore(recordIndex)));
  }
  private createNewPanelCore(recordIndex: number): PanelModel {
    this.markBuildStoreChanged();
    var panel = this.createAndSetupNewPanelObject();
    /* Collapse shows the header. A template title that processes to nothing still needs one:
       templateTitlePlaceholder, "Panel {panelIndex}" unless it was changed. */
    this.setCollapsedTitleFallback(panel);
    var json = this.getNewPanelJson();
    // The panel runs no templateVisibleIf of its own while the records decide it (areRecordsDecidingVisibility).
    if (this.areRecordsDecidingVisibility) {
      delete json.visibleIf;
    }
    new JsonObject().toObject(json, panel, this.getLoadOptionsForCopy());
    panel.renderWidth = "100%";
    panel.updateCustomWidgets();
    panel.questions.forEach(q => q.setParentQuestion(this));
    /* Attached one by one, in element order, every question would run its conditions before the
       questions after it have their values: an expression reading {panel.x} computes a wrong value,
       writes it, and the survey writes the right one back after the build. Every batch that creates
       panels runs inside prepareValueForPanelCreating; setValueAfterPanelsCreating runs the conditions
       of its panels once, over all the values (runLightBuiltPanelsConditions). */
    const isLight = this.isAddingNewPanels && !this.isDesignMode && !!this.data;
    const item = new QuestionPanelDynamicItem(this, panel, isLight);
    if (isLight) {
      this.lightBuiltPanels.push(panel);
    }
    this.setBuiltRecordIndex(item, recordIndex);
    panel.onGetFooterActionsCallback = () => {
      return this.getPanelActions(panel);
    };
    panel.onGetFooterToolbarCssCallback = () => { return this.cssClasses.panelFooter; };
    panel.registerPropertyChangedHandlers(["visible"], () => {
      if (panel.visible)this.onPanelAdded(panel);
      else this.onPanelRemoved(panel);
      this.setPanelRecordVisible(panel);
      this.updateFooterActions();
    });
    return panel;
  }
  // The list flag follows panel.visible - the same flag visiblePanels is built from - so that
  // dataList.visibleCount and visiblePanelCount can never disagree.
  // position: the panel's position in panelsCore when the caller knows it.
  // A hidden panel takes no page slot: the page count follows panel visibility (setItemRecordVisible).
  private setPanelRecordVisible(panel: PanelModel, position?: number): void {
    if (position === undefined) {
      position = this.panelsCore.indexOf(panel);
    }
    if (position < 0) return;
    this.setItemRecordVisible(this.getRecordIndexAtCreatedPosition(position), panel.visible);
  }
  private setCollapsedTitleFallback(panel: PanelModel): void {
    panel.locTitle.onGetTextCallback = (text: string): string => {
      if (panel.state === "default" || !Helpers.isValueEmpty(text, true)) return text;
      const fallback = this.getCollapsedPanelTitle(panel);
      return !Helpers.isValueEmpty(fallback, true) ? fallback : panel.name;
    };
  }
  private getCollapsedPanelTitle(panel: PanelModel): string {
    const format = this.locTemplateTitlePlaceholder.text;
    return !!format ? panel.getProcessedText(format) : "";
  }
  protected createAndSetupNewPanelObject(): PanelModel {
    var panel = this.createNewPanelObject();
    panel.isInteractiveDesignElement = false;
    panel.setParentQuestion(this);
    panel.onGetQuestionTitleLocation = () => this.getTemplateQuestionTitleLocation();
    panel.onGetQuestionTitleWidth = () => this.templateQuestionTitleWidth;
    panel.recursiveNoCallback = () => this.recursiveNoCallback();
    return panel;
  }
  private getTemplateQuestionTitleLocation(): string {
    return this.templateQuestionTitleLocation != "default"
      ? this.templateQuestionTitleLocation
      : this.getParentTitleLocation();
  }
  public getChildErrorLocation(child: Question): string {
    if (this.templateErrorLocation !== "default") return this.templateErrorLocation;
    return super.getChildErrorLocation(child);
  }
  protected createNewPanelObject(): PanelModel {
    return Serializer.createClass("panel");
  }
  private panelCountByValueScope: ValueScope<boolean> = new ValueScope<boolean>(false);
  private setPanelCountBasedOnValue(isCleared: boolean = false) {
    if (this.isValidatingExpressions || this.internalValueChangeScope.isActive || this.useTemplatePanel) return;
    // The count of a remote-backed question comes from the read, never from the length of the window.
    if (this.isRemoteData) return;
    var newPanelCount = this.storedRecordCount;
    if (newPanelCount == 0 && this.getPropertyValue("panelCount") > 0) {
      newPanelCount = this.getPropertyValue("panelCount");
    }
    /* A question with a view builds its panels for its records - under paging there is no panel
       without one - so an assignment that empties the value empties the question: the panels a
       question without a view keeps for the stored panelCount would need records nobody assigned,
       and writing them would put answers into survey.data that were never given. The one rule kept
       is minPanelCount. The records are written through the list, which guards itself against the
       write coming back here; under the flag below setQuestionValue would drop it. */
    if (this.hasDataListView && this.hasPanelBuildFirstTime) {
      if (this.storedRecordCount < this.minPanelCount) {
        this.setRecordCountCore(this.minPanelCount);
      } else {
        this.followRecordsWithObjects((recordIndex: number): void => { this.appendItemForRecord(recordIndex); });
      }
      return;
    }
    /* An emptied value builds its panels anew: the panels it had go, old answers and all (no old answer
       comes back), and the panels show what the value stores. A cleared value - clearValue(), resetValueIf,
       survey.clear() - gives the question built from its JSON, with its template defaults; an empty array
       assigned gives a survey that loads it, which writes no static default. */
    if (this.storedRecordCount === 0 && this.panelsCore.length > 0) {
      this.buildPanelsAgain(isCleared);
      return;
    }
    this.panelCountByValueScope.run(true, (): void => this.setRecordCountCore(newPanelCount));
  }
  /* The panels are built as the first time: for an assigned value as for stored records, without static
     defaults (see isBuildingChildrenForStoredRecords), for a cleared value with them. What the build
     writes is dropped, and what the new panels hold is stored once afterwards - nothing when they hold
     nothing: the empty records the first build pads the value with are no answer. */
  /* A cleared value builds the panels as the question built from its JSON: their template defaults are no
     answers the assignment brings, so a choice hidden then clears its default, as on the first build. */
  private clearedBuildScope: Scope = new Scope();
  protected isAssigningRecordsOfChildren(): boolean {
    return super.isAssigningRecordsOfChildren() && !this.clearedBuildScope.isActive;
  }
  private buildPanelsAgain(isCleared: boolean): void {
    const oldPanels = this.panelsCore.splice(0, this.panelsCore.length);
    this.markPanelsLeft(oldPanels);
    this.hasPanelBuildFirstTime = false;
    const build = (): void => this.runBuildForStoredRecords(!isCleared, (): void => this.buildPanelsFirstTime(true));
    this.panelCountByValueScope.run(true, (): void => {
      if (isCleared) {
        this.clearedBuildScope.run(build);
      } else {
        build();
      }
    });
    this.disposePanels(oldPanels);
    const values = this.panelsCore.map((panel: PanelModel): any => isCleared ? this.getClearedPanelRecord(panel) : panel.getValue());
    if (values.every((value: any): boolean => Helpers.isValueEmpty(value))) return;
    this.runInternalValueChange((): void => this.setOwnRecordsValue(values));
  }
  /* A cleared panel's record holds what its questions hold, a question inside a nesting panel under that panel's
     key: the panel's own value reads a nesting panel from the record, which nothing was written to yet. */
  private getClearedPanelRecord(panel: PanelModel): any {
    const record = panel.getValue();
    panel.questions.forEach((question: Question): void => {
      const keys = getRecordNestingKeys(question, panel);
      if (keys.length > 0 && !question.isEmpty()) {
        setValueByPath(record, keys.concat([question.getValueName()]), Helpers.getUnbindValue(question.value), true);
      }
    });
    return record;
  }
  // The list side of an assignment is QuestionRecordsModel's; the panels follow in onRecordsValueAssigned.
  public setQuestionValue(newValue: any): void {
    if (this.isValidatingExpressions || this.panelCountByValueScope.value) return;
    super.setQuestionValue(newValue);
  }
  /* The panels take their records after the panel count follows the value. A write of a panel
     question does not push them back (isWritingRecords): that would re-create a nested dynamic
     question from the stored value and drop its state that is not in the answer, such as an added
     trailing empty row. */
  protected onRecordsValueAssigned(oldRecords: any, isCleared: boolean = false): void {
    this.setPanelCountBasedOnValue(isCleared);
    super.onRecordsValueAssigned(oldRecords, isCleared);
    this.updateIsAnswered();
  }
  public onSurveyValueChanged(newValue: any): void {
    if (newValue === undefined && this.isAllPanelsEmpty()) return;
    super.onSurveyValueChanged(newValue);
    for (var i = 0; i < this.panelsCore.length; i++) {
      this.panelSurveyValueChanged(i);
    }
    if (newValue === undefined) {
      this.storeRecordsToCount();
    }
    this.updateIsReady();
  }
  private isAllPanelsEmpty(): boolean {
    for (var i = 0; i < this.panelsCore.length; i++) {
      if (!Helpers.isValueEmpty(this.panelsCore[i].getValue()))
        return false;
    }
    return true;
  }
  /* index is a created position. The loop that calls it knows it: getItemData(panel.data) looks it
     up in a new items array - for every panel, on every write of the value. */
  private panelSurveyValueChanged(index: number) {
    var questions = this.panelsCore[index].questions;
    var values = this.getPanelItemDataByIndex(index);
    for (var i = 0; i < questions.length; i++) {
      var q = questions[i];
      q.onSurveyValueChanged(values[q.getValueName()]);
    }
  }
  protected onSetData(): void {
    super.onSetData();
    if (!this.isLoadingFromJson && this.useTemplatePanel) {
      this.setTemplatePanelSurveyImpl();
      this.rebuildPanels();
    }
  }
  public getValueChangingOptions(childQuestion: Question): any {
    let pnl = childQuestion.parent;
    while(!!pnl && !!pnl.parent) {
      pnl = pnl.parent;
    }
    if (!pnl) return undefined;
    const panel = pnl;
    const position = this.panels.indexOf(<PanelModel>panel);
    // A question of a removed panel writes nothing: there is no change to announce.
    const item = <QuestionPanelDynamicItem>(<PanelModel>panel).data;
    if (position < 0 && !!item && this.leftItems.has(item)) return undefined;
    return addRecordGetter({
      question: this,
      panel: panel,
      name: childQuestion.name,
      panelIndex: this.getChangingPanelIndex(<PanelModel>panel, position),
      panelData: this.getPanelItemDataByIndex(position),
      oldValue: childQuestion.value
    }, panel);
  }
  /* A panel that is not among the panels yet is being created for its record: its questions' defaults
     are announced under the index the record takes. The template stays at -1. */
  private getChangingPanelIndex(panel: PanelModel, position: number): number {
    if (position > -1) return this.getPanelViewIndex(position);
    if (panel === this.template) return -1;
    const insertAt = this.addingPanelPosition;
    if (insertAt !== undefined && insertAt < this.items.length) return this.getPanelViewIndex(insertAt);
    return this.getRecordViewIndex(this.getItemRecordIndex(panel.data));
  }
  // The panel's position in panelsCore: under paging a position on the page.
  getItemIndex(item: ISurveyData): number {
    var res = this.items.indexOf(item);
    return res > -1 ? res : this.items.length;
  }
  /* QuestionRecordsModel hook of getItemRecordIndex. A panel that is being created is about to take the
     position at the end: the record it names is the one updateItemValue writes and
     getPanelItemDataByIndex reads for it, not the record count. */
  protected getRecordIndexOfUnknownItem(): number {
    return this.getRecordIndexAtCreatedPosition(this.panelsCore.length);
  }
  // The template holds no record: getItemData would read the one a panel being created is about to take.
  protected getItemRecord(item: QuestionRecordItem): any {
    return (<QuestionPanelDynamicItem>item).panel === this.template ? null : super.getItemRecord(item);
  }
  // A panel without a record reads {}; a matrix row reads null. Both as released.
  getItemData(item: ISurveyData): any {
    const position = this.getItemPosition(<QuestionRecordItem>item);
    const copy = this.getRecordCleanupCopy(item, position < 0);
    if (copy !== undefined) return copy;
    return this.getPanelItemDataByIndex(position);
  }
  /* index is a CREATED position (under paging, on the page), the counterpart of getItemIndex. It used to index visiblePanels,
     which disagreed with getItemIndex whenever a panel was hidden by templateVisibleIf - the pair is
     what a bound question was addressed through. */
  getItem(index: number): QuestionRecordItem {
    const panel = this.panelsCore[index] || undefined;
    return <QuestionRecordItem>panel?.data;
  }
  // index is a created position: the position in panelsCore.
  private getPanelItemDataByIndex(index: number): any {
    /* The index correction is about items, not about the data: a question in a panel that is being
       created writes its default value, and reads its own, before the panel reaches panelsCore. The
       position it is about to take is the one at the end. */
    if (index < 0) {
      const items = this.items;
      const created = this.hasDataListView ? this.dataList.getMaterializedIndexes().length : this.storedRecordCount;
      if (created <= items.length) return {};
      index = items.length;
    }
    const recordIndex = this.getRecordIndexAtCreatedPosition(index);
    if (recordIndex < 0) return {};
    const record = this.getListRecordAt(recordIndex);
    return record !== undefined ? record : {};
  }
  // The template's questions and the expression validation write nothing.
  protected isItemWriteIgnored(item: QuestionRecordItem): boolean {
    return this.isValidatingExpressions || item === this.template.data;
  }
  // A question of a panel that left the panels writes nothing, so nothing is notified: a stop, as a refusal.
  protected refuseItemWrite(item: QuestionRecordItem): boolean {
    if (this.items.indexOf(item) < 0 && this.leftItems.has(<QuestionPanelDynamicItem>item)) return true;
    return super.refuseItemWrite(item);
  }
  /* The questions the validation on value change checks: the one being written, and the ones of the
     writes this one runs inside. A nested write adds its question to a copy, so the outer write
     keeps its own list. A panel that is being built checks none. */
  protected writeItemRecordValue(item: QuestionRecordItem, position: number, name: string, val: any, isDeleting: boolean): void {
    if (position < 0) {
      super.writeItemRecordValue(item, position, name, val, isDeleting);
      return;
    }
    const prevChangingValueQuestions = this.changingValueQuestionsScope.value;
    const questions = Array.isArray(prevChangingValueQuestions) ? [].concat(prevChangingValueQuestions) : [];
    const q = this.getRecordFieldQuestion(item, name);
    if (!!q) {
      questions.push(q);
    }
    this.changingValueQuestionsScope.run(questions, (): void => super.writeItemRecordValue(item, position, name, val, isDeleting));
  }
  protected get isAddingNewItems(): boolean {
    return this.isAddingNewPanels;
  }
  /* The padding is a question rule: a write to a panel whose record does not exist yet grows the value
     up to the panel count. A remote window is never padded - the records it does not hold are on the
     server, and ensureCount would insert them there. */
  protected ensureItemRecord(recordIndex: number): void {
    if (!this.isRemoteData) {
      this.dataList.ensureCount(Math.max(recordIndex + 1, this.panelsCore.length));
    }
  }
  public getPlainData(options: IPlainDataOptions = { includeEmpty: true }): IQuestionPlainData {
    var questionPlainData = super.getPlainData(options);
    if (!!questionPlainData) {
      questionPlainData.isNode = true;
      const prevData = Array.isArray(questionPlainData.data) ? [].concat(questionPlainData.data) : [];
      /* The panels of the page, as decided: the matrix gives every visible record (createRecordPlainData is
         shared). Kept per type: a panel record off the page would need its panel built to give the plain
         data of its questions, and the decision was not to build one for it. */
      questionPlainData.data = this.panels.map((panel: PanelModel, index: number) => {
        // A choice panel's values are keys of the record: its questions are listed after their select question.
        const data: Array<IQuestionPlainData> = [];
        panel.questions.forEach((question: Question) => addPlainDataWithChoicePanels(question, options, data));
        return this.createRecordPlainData(panel.name || index, panel.title || "Panel", panel.getValue(), panel.getValue(),
          data, panel, options);
      });
      questionPlainData.data = questionPlainData.data.concat(prevData);
    }
    return questionPlainData;
  }
  public updateElementCss(reNew?: boolean) {
    super.updateElementCss(reNew);
    for (var i = 0; i < this.panelsCore.length; i++) {
      var el = this.panelsCore[i];
      el.updateElementCss(reNew);
    }
  }
  public get progressText(): string {
    var rangeMax = this.visiblePanelCount;
    return this.getLocalizationFormatString("panelDynamicProgressText", this.currentIndex + 1, rangeMax);
  }
  public get progress(): string {
    return ((this.currentIndex + 1) / this.visiblePanelCount) * 100 + "%";
  }
  public get progressBarAriaLabel(): string {
    return getLocaleString("progressbar", this.getLocale());
  }
  public getRootCss(): string {
    return toCssClasses(
      super.getRootCss(),
      this.getShowNoEntriesPlaceholder() && this.cssClasses.empty,
      this.isViewMode && this.visiblePanelCount === 0 && this.cssClasses.root + "--view",
      this.isRangeShowing && this.isProgressTopShowing && this.cssClasses.navigation + "--top",
      this.isRangeShowing && this.isProgressBottomShowing && this.cssClasses.navigation + "--bottom"
    );
  }
  public get cssHeader(): string {
    const showTab = this.isRenderModeTab && !!this.visiblePanelCount;
    return toCssClasses(
      super.getCssHeader(this.cssClasses),
      this.displayMode !== "tab" && this.cssClasses.root + "__header-" + this.displayMode,
      this.hasTitleOnTop && showTab && this.cssClasses.headerTab
    );
  }
  public getTabsContainerCss(): string {
    return toCssClasses(this.cssClasses.tabsContainer, this.hasTitleOnTop && this.cssClasses.tabsContainerWithHeader);
  }
  public getPanelWrapperCss(panel: PanelModel): string {
    return toCssClasses(
      (!panel || panel.visible) && this.cssClasses.panelWrapper,
      this.isRenderModeList && this.cssClasses.panelWrapperList,
      this.removePanelButtonLocation === "right" && this.cssClasses.panelWrapperInRow
    );
  }
  public getPanelRemoveButtonCss(): string {
    return toCssClasses(
      this.cssClasses.button,
      this.cssClasses.buttonRemove,
      this.removePanelButtonLocation === "right" && this.cssClasses.buttonRemoveRight
    );
  }
  public getAddButtonCss(): string {
    return toCssClasses(
      this.cssClasses.button,
      this.cssClasses.buttonAdd,
      this.displayMode === "list" && this.cssClasses.buttonAdd + "--list-mode"
    );
  }
  /**
   * A text displayed when Dynamic Panel contains no entries.
   */
  public get noEntriesText(): string {
    return this.getLocStringText(this.locNoEntriesText);
  }
  public set noEntriesText(val: string) {
    this.setLocStringText(this.locNoEntriesText, val);
  }
  public get locNoEntriesText(): LocalizableString {
    return this.getOrCreateLocStr("noEntriesText", false, this.getNoEntriesLocalizationName());
  }
  public get noEntriesTextId(): string {
    return this.renderedId + "_noEntriesText";
  }
  public getShowNoEntriesPlaceholder(): boolean {
    // While the first page of a source is read the panels may still come: the loading overlay shows instead.
    return !!this.cssClasses.noEntriesPlaceholder && !this.isDesignMode && this.visiblePanelCount === 0 && !this.isFirstDataLoading;
  }
  public getShowPlaceholderToolbar(): boolean {
    // The single input summary adds panels from the survey navigation bar.
    return !this.singleInputSummary;
  }
  public needResponsiveWidth(): boolean {
    const panels = this.getPanels();
    for (let i = 0; i < panels.length; i++) {
      const panel = <PanelModel>panels[i];
      if (panel.isVisible && panel.needResponsiveWidth()) return true;
    }
    return false;
  }
  /* The renderers show a pager under the panels while the list has more than one page. Carousel and
     tab mode page too, but their own navigation crosses pages. One page is no paging: design and
     single-input mode report one as well. */
  public get showPager(): boolean {
    return this.pageCount > 1 && this.isRenderModeList;
  }
  public get hasTabbedMenu(): boolean {
    return this.isRenderModeTab && this.visiblePanels.length > 0;
  }
  public get tabbedMenu(): AdaptiveActionContainer<PanelDynamicTabbedMenuItem> | null {
    return this.isRenderModeTab ? this.dynamicActions.tabbedMenu : null;
  }
  private updateTabbedMenuItems(): void {
    this.actionsValue?.updateTabbedMenuItems();
  }
  // A property of the question, which the renderers observe; the footer toolbar computes it.
  @property({ defaultValue: false }) _showFooterToolbar: boolean;

  get showFooterToolbar() {
    return this.footerToolbar && this._showFooterToolbar;
  }

  public get footerToolbar(): ActionContainer {
    return this.dynamicActions.footerToolbar;
  }

  public get ariaRole() {
    return "group";
  }
  public get ariaRequired() {
    return null;
  }
  public get ariaInvalid() {
    return null;
  }
  /* The footer follows the question properties it reads by itself (PanelDynamicActions). This update is
     for what is not a property: the current panel's visibleIndex, the panels a build or a removal
     changes, the records and the capabilities of a source. */
  private updateFooterActions(): void {
    this.actionsValue?.updateFooterActions();
  }
  public get addPanelAction(): Action {
    return this.dynamicActions.addPanelAction;
  }
  // The panel's visibleIndex: its position among the visible records of the whole list; -1 when it is not visible.
  private getPanelVisibleIndex(panel: PanelModel): number {
    return this.getVisibleIndexAtPosition(this.visiblePanelsCore.indexOf(panel));
  }
  // The visible panel at a visibleIndex clamped to the page; undefined when the page has none.
  private getVisiblePanelAt(visibleIndex: number): PanelModel {
    const visPanels = this.visiblePanelsCore;
    return visPanels[Math.max(0, Math.min(this.getPositionAtVisibleIndex(visibleIndex), visPanels.length - 1))];
  }

  get showNavigation(): boolean {
    if (this.isReadOnly && this.visiblePanelCount == 1) return false;
    return this.visiblePanelCount > 0 && !!this.cssClasses.footerBar;
  }
  /* The footer under the panels: the bottom progress bar and the footer toolbar while the navigation
     shows, and the pager. The pager shares the footer row with the toolbar buttons. */
  public get showFooter(): boolean {
    return this.showFooterProgress || this.showFooterButtons || this.showPager;
  }
  // The progress bar in the footer: the navigation shows, and the progress is a bottom bar.
  public get showFooterProgress(): boolean {
    return this.showNavigation && this.isRangeShowing && this.isProgressBottomShowing;
  }
  // The footer toolbar's buttons: the navigation shows, and the toolbar has a visible action.
  public get showFooterButtons(): boolean {
    return this.showNavigation && !!this.showFooterToolbar;
  }
  showSeparator(index: number): boolean {
    return this.isRenderModeList && index < this.renderedPanels.length - 1;
  }

  protected calcCssClasses(css: any): any {
    const classes = super.calcCssClasses(css);
    if (this.isRenderModeTab) {
      this.dynamicActions.updateTabbedMenuCss(classes);
    }
    return classes;
  }
}

export class PanelDynamicSingleInputBehavior extends QuestionRecordsSingleInputBehavior<PanelModel> {
  protected isSummaryProgressStep(): boolean {
    return true;
  }
  protected get panelDynamic(): QuestionPanelDynamicModel {
    return this.question as QuestionPanelDynamicModel;
  }
  protected getRecords(): Array<PanelModel> {
    return this.panelDynamic.visiblePanels;
  }
  // The outermost panel of the question.
  protected getRecordOfQuestion(question: Question): PanelModel {
    let parent = question.parent;
    while(!!parent && !!parent.parent) {
      parent = parent.parent;
    }
    return <PanelModel>parent;
  }
  protected isRecordValid(panel: PanelModel): boolean {
    return panel.validate(false, false);
  }
  protected getSingleInputQuestionsCore(question: Question, checkDynamic: boolean): Array<Question> {
    this.panelDynamic.onFirstRendering();
    return this.getDynamicSingleInputQuestions(question, checkDynamic);
  }
  protected getSingleQuestionLocTitleCore(): LocalizableString {
    const res = this.panelDynamic.locTemplateTitle;
    res.onGetTextCallback = (text: string): string => {
      const q = this.panelDynamic.singleInputQuestion;
      if (!q) return text;
      return this.processSingleInputTitle(text, this.getRecordOfQuestion(q));
    };
    return res;
  }
  private processSingleInputTitle(text: string, panel: PanelModel): string {
    if (!text) text = this.getSingleInputTitleTemplate();
    if (!panel) return text;
    return panel.getProcessedText(text);
  }
  private getSingleInputTitleTemplate(): string {
    return this.panelDynamic.getLocalizationString("panelDynamicTabTextFormat");
  }
  protected canCreateSingleInputSummary(): boolean {
    return true;
  }
  protected createSingleInputSummary(): QuestionSingleInputSummary {
    const pd = this.panelDynamic;
    return this.createRecordsSummary({
      noEntriesText: pd.locNoEntriesText,
      editText: pd.locEditPanelText,
      removeText: pd.locRemovePanelText,
      getTitle: (panel: PanelModel): LocalizableString => {
        const locText = new LocalizableString(pd, true, undefined, pd.locTemplateTitle.localizationName);
        locText.setJson(pd.locTemplateTitle.getJson());
        locText.onGetTextCallback = (text: string): string => {
          return this.processSingleInputTitle(pd.templateTitle, panel);
        };
        return locText;
      },
      canRemove: (): boolean => pd.canRemovePanel,
      remove: (panel: PanelModel): void => { pd.removePanelUI(panel); }
    });
  }
}

Serializer.addClass(
  "paneldynamic",
  [
    { name: "allowClear:boolean", visible: false, isSerializable: false },
    { name: "showCommentArea:switch", visible: true },
    {
      name: "templateElements",
      alternativeName: "questions",
      baseClassName: "question",
      visible: false,
      isLightSerializable: false
    },
    { name: "templateTitle:text", serializationProperty: "locTemplateTitle" },
    {
      name: "templateTitlePlaceholder", serializationProperty: "locTemplateTitlePlaceholder",
      visibleIf: (obj: any) => { return obj.displayMode === "list" && obj.panelsState !== "default"; }
    },
    {
      name: "templateTabTitle", serializationProperty: "locTemplateTabTitle",
      visibleIf: (obj: any) => { return obj.displayMode === "tab"; }
    },
    {
      name: "tabTitlePlaceholder", serializationProperty: "locTabTitlePlaceholder",
      visibleIf: (obj: any) => { return obj.displayMode === "tab"; }
    },
    {
      name: "templateDescription:text",
      serializationProperty: "locTemplateDescription",
    },
    { name: "noEntriesText:text", serializationProperty: "locNoEntriesText" },
    { name: "allowAddPanel:boolean", default: true },
    { name: "allowRemovePanel:boolean", default: true },
    { name: "newPanelPosition", choices: ["next", "last"], default: "last" },
    {
      name: panelCountNames.count + ":number",
      isBindable: true,
      default: 0,
      minValue: 0, maxValue: settings.panel.maxPanelCount,
      isSerializableFunc: QuestionRecordsModel.isRecordCountSerializable,
      onSettingValue: (obj: any, val: any): any => {
        if (val < obj.minPanelCount) return obj.minPanelCount;
        if (val > obj.panelCountLimit) return obj.panelCountLimit;
        return val;
      },
    },
    panelCountNames.countExpression + ":expression",
    { name: panelCountNames.minCount + ":number", default: 0, minValue: 0 },
    {
      name: panelCountNames.maxCount + ":number",
      defaultFunc: () => settings.panel.maxPanelCount,
    },
    "defaultPanelValue:panelvalue",
    { name: "copyDefaultValueFromLastEntry:boolean", alternativeName: "defaultValueFromLastPanel" },
    {
      name: "panelsState",
      default: "default",
      choices: ["default", "collapsed", "expanded", "firstExpanded"],
      visibleIf: (obj: any) => { return obj.displayMode === "list"; }
    },
    { name: "keyName" },
    {
      name: "keyDuplicationError",
      serializationProperty: "locKeyDuplicationError",
    },
    { name: "confirmDelete:boolean" },
    {
      name: "confirmDeleteText",
      serializationProperty: "locConfirmDeleteText",
      visibleIf: (obj: any) => { return obj.confirmDelete; }
    },
    {
      name: "addPanelText", alternativeName: "panelAddText",
      serializationProperty: "locAddPanelText",
      visibleIf: (obj: any) => { return obj.allowAddPanel; }
    },
    {
      name: "removePanelText", alternativeName: "panelRemoveText",
      serializationProperty: "locRemovePanelText",
      visibleIf: (obj: any) => { return obj.allowRemovePanel; }
    },
    {
      name: "prevPanelText", alternativeName: "panelPrevText",
      serializationProperty: "locPrevPanelText",
      visibleIf: (obj: any) => { return obj.displayMode !== "list"; }
    },
    {
      name: "nextPanelText", alternativeName: "panelNextText",
      serializationProperty: "locNextPanelText",
      visibleIf: (obj: any) => { return obj.displayMode !== "list"; }
    },
    {
      name: "showQuestionNumbers",
      default: "off",
      choices: ["default", "onpanel", "recursive", "off"],
    },
    { name: "questionStartIndex", visibleIf: (obj: QuestionPanelDynamicModel): boolean => {
      const sQN = obj.showQuestionNumbers;
      return sQN === "onpanel" || sQN === "recursive";
    } },
    { name: "renderMode", visible: false, isSerializable: false },
    ...getRecordViewProperties(),
    { name: "displayMode", default: "list", choices: ["list", "carousel", "tab"] },
    {
      name: "showProgressBar:boolean", alternativeName: "showRangeInProgress",
      default: true,
      visibleIf: (obj: any) => { return obj.displayMode === "carousel"; }
    },
    {
      name: "progressBarLocation",
      default: "top",
      choices: ["top", "bottom", "topBottom"],
      visibleIf: (obj: any) => { return obj.showProgressBar && obj.displayMode === "carousel"; }
    },
    {
      name: "tabAlign", default: "center", choices: ["left", "center", "right"],
      visibleIf: (obj: any) => { return obj.displayMode === "tab"; }
    },
    {
      name: "templateQuestionTitleLocation", alternativeName: "templateTitleLocation",
      default: "default",
      choices: ["default", "top", "bottom", "left"],
    },
    {
      name: "templateQuestionTitleWidth",
      visibleIf: function (obj: any) {
        return !!obj && obj.template.availableQuestionTitleWidth();
      }
    },
    { name: "templateErrorLocation", default: "default", choices: ["default", "top", "bottom"] },
    { name: "templateVisibleIf:expression" },
    {
      name: "removePanelButtonLocation", alternativeName: "panelRemoveButtonLocation",
      default: "bottom",
      choices: ["bottom", "right"],
      visibleIf: (obj: any) => { return obj.allowRemovePanel; }
    },
  ],
  function () {
    return new QuestionPanelDynamicModel("");
  },
  "question"
);
QuestionFactory.Instance.registerQuestion("paneldynamic", (name) => {
  return new QuestionPanelDynamicModel(name);
});