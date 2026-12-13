import type { ChangedKeys } from "./conditions/conditionProcessValue";
import { JsonObject, CustomPropertiesCollection, Serializer } from "./jsonobject";
import { property } from "./decorators";
import { Question, IConditionObject, IQuestionPlainData, IVerifyDataContext, INestedElementInfo, NestedElementVisit, NestedWalkBuild, getNestedElementQuestions } from "./question";
import { HashTable, Helpers } from "./helpers";
import { Base } from "./base";
import { IElement, IQuestion, ISurvey, ISurveyData, ISurveyDataElement, ISurveyImpl, IProgressInfo, IPanel, IPlainDataOptions, ISurveyMatrixCallbacks, ISurveyChoiceCallbacks } from "./base-interfaces";
import { SurveyElement } from "./survey-element";

import { ItemValue } from "./itemvalue";
import { QuestionFactory } from "./questionfactory";
import { ILocalizableOwner, LocalizableString } from "./localizablestring";
import { FunctionFactory } from "./functionsfactory";
import { PanelModel, PanelModelBase } from "./panel";
import { settings } from "./settings";
import { getRuntimeSetting } from "./survey-settings";
import { SurveyModel } from "./survey";
import { SurveyError } from "./survey-error";
import { toCssClasses } from "./utils/cssClassBuilder";
import { Scope, ValueScope } from "./utils/scope";
import { getMatrixCellAriaLabel, getMatrixTableBodyCss, getMatrixTableCss, getMatrixTableWrapperCss, isMatrixColumnsAutoWidth } from "./utils/matrix-table";
import { IMatrixColumnOwner, MatrixDropdownColumn } from "./question_matrixdropdowncolumn";
import { QuestionMatrixDropdownRenderedRow, QuestionMatrixDropdownRenderedTable } from "./question_matrixdropdownrendered";
import { ConditionRunner } from "./conditions/conditionRunner";
import { MatrixRenderedTableHost } from "./matrix-rendered-table-host";
import { MatrixColumnStateEvaluator } from "./matrix-column-state";
import { IObjectValueContext, IValueGetterContext, IValueGetterContextGetValueParams, IValueGetterInfo } from "./conditions/conditionProcessValue";
import { ValidationContext } from "./question";
import { QuestionSingleInputBehavior } from "./question_singleinput_behavior";
import {
  QuestionRecordItemGetterContext, QuestionRecordItem, IRecordItemWrite, QuestionRecordsModel, NestedWalkItem, NestedWalkItemVisit,
  QuestionRecordsSingleInputBehavior, IRecordRemoval, IRecordCleanupObject, removeRecordCleanupSkipped, getRecordViewProperties, isSortAllowed,
  addRecordGetter, isVisibleInTemplate
} from "./question_records";
import { IDataSourceField } from "./data-source/data-source-interfaces";
import { addFilterRecordKey, collectFilterFields, collectFilterRecordKeys, IDataSourceFilterField, IFilterRecordKeys, isFilterRecordKeyExcluded, isRecordFieldName } from "./data-source/data-source-filter-fields";
import { LocalDataSource, RowsDataSource } from "./data-source/data-sources";
import { createIndexes, isRecordEmpty } from "./data-source/data-source-records";
import type { QuestionExpressionModel } from "./question_expression";
import { PanelDataScope } from "./nested-data/panel-data-scope";
import { getElementDataScope } from "./nested-data/data-key-index";
import { asScopeObject, deleteObjectPaths, setObjectKey } from "./nested-data/data-object-utils";

/* The matrix as its cells see it. The first group is what the interface has always declared for the
   rows; the rows themselves type their matrix as QuestionMatrixDropdownModelBase. */
export interface IMatrixDropdownData extends IObjectValueContext, ILocalizableOwner {
  getSurvey(): ISurvey;
  // getItem and getItemIndex: positions among the rows that exist - under paging, the page.
  getItem(index: number): QuestionRecordItem;
  getItemData(item: ISurveyData): any;
  getItemIndex(item: ISurveyData): number;
  getValueGetterContext(): IValueGetterContext;
  getFilteredData(): any;
  updateItemValue(item: ISurveyData, name: string, val: any, isDeletingValue: boolean): any;
  onRowChanging(
    row: MatrixDropdownRowModelBase,
    columnName: string,
    rowValue: any
  ): any;
  isValidateOnValueChanging: boolean;
  checkIfValueInRowDuplicated(
    checkedRow: MatrixDropdownRowModelBase,
    cellQuestion: Question
  ): boolean;
  hasDetailPanel(row: MatrixDropdownRowModelBase): boolean;
  getIsDetailPanelShowing(row: MatrixDropdownRowModelBase): boolean;
  setIsDetailPanelShowing(row: MatrixDropdownRowModelBase, val: boolean): void;
  // The first show of a row's detail panel: its writes go to the survey as one (runFirstRenderInOneWrite).
  runDetailPanelFirstShow(func: () => void): void;
  createRowDetailPanel(row: MatrixDropdownRowModelBase): PanelModel;
  validateCell(
    row: MatrixDropdownRowModelBase,
    columnName: string,
    rowValue: any
  ): SurveyError;
  columns: Array<MatrixDropdownColumn>;
  createQuestion(
    row: MatrixDropdownRowModelBase,
    column: MatrixDropdownColumn
  ): Question;
  choices: Array<ItemValue>;
  onTotalValueChanged(): any;
  isMatrixReadOnly(): boolean;
  onRowVisibilityChanged(row: MatrixDropdownRowModelBase): void;
}

export class MatrixDropdownCell {
  private questionValue: Question;
  constructor(
    public column: MatrixDropdownColumn,
    public row: MatrixDropdownRowModelBase,
    public data: IMatrixDropdownData
  ) {
    this.questionValue = this.createQuestion(column, row, data);
    this.questionValue.updateCustomWidget();
    this.updateCellQuestionTitleDueToAccessebility(row);
    this.questionValue.registerPropertyChangedHandlers(
      ["isVisible"], () => {
        this.onQuestionVisibilityChanged();
      },
      "cell"
    );
  }
  private updateCellQuestionTitleDueToAccessebility(row: MatrixDropdownRowModelBase): void {
    this.questionValue.locTitle.onGetTextCallback = (str: string): string => {
      const survey = row?.getSurvey();
      if (!survey || survey.isSingleVisibleInput) return this.questionValue.title;
      const rowTitle = row.getAccessbilityText();
      if (!rowTitle) return this.questionValue.title;
      return this.column.colOwner.getCellAriaLabel(row, this.column, rowTitle);
    };
  }
  public locStrsChanged(changes?: ChangedKeys): void {
    this.question.locStrsChanged(changes);
  }
  protected createQuestion(
    column: MatrixDropdownColumn,
    row: MatrixDropdownRowModelBase,
    data: IMatrixDropdownData
  ): Question {
    const res = data.createQuestion(this.row, this.column);
    res.onFirstRendering();
    // isMatrixReadOnly() is the one hook the matrix has for "nothing in this table may be edited":
    // the matrix answers its own isReadOnly there, and a dynamic matrix over a data source that
    // cannot update also answers true.
    // The cell inherits the matrix's own isReadOnly through parentQuestion, so the callback carries
    // only the part it cannot inherit. A callback that returns true also renders the disabled
    // attribute (Question.isDisabledAttr), and a plain read-only matrix renders readonly cells.
    const matrixQuestion = <Question><any>data;
    res.readOnlyCallback = (): boolean => !this.row.isRowEnabled() ||
      (data.isMatrixReadOnly() && !matrixQuestion.isReadOnly);
    res.validateValueCallback = function () {
      return data.validateCell(row, column.name, row.value);
    };
    CustomPropertiesCollection.getProperties(column.getType()).forEach(
      (property) => {
        let propertyName = property.name;
        if ((<any>column)[propertyName] !== undefined) {
          res[propertyName] = (<any>column)[propertyName];
        }
      }
    );
    return res;
  }
  public get question(): Question {
    return this.questionValue;
  }
  public get value(): any {
    return this.question.value;
  }
  public set value(value: any) {
    this.question.value = value;
  }
  public getQuestionWrapperClassName(className: string): string {
    return className;
  }
  public runCondition(properties: HashTable<any>): void {
    this.question.runCondition(properties);
  }
  private onQuestionVisibilityChanged(): void {
    this.column.onCellVisibilityChanged(this.question.isVisible);
  }
  public dispose(): void {
    this.questionValue.unregisterPropertyChangedHandlers(["isVisible"], "cell");
    this.questionValue.dispose();
  }
}

export class MatrixDropdownTotalCell extends MatrixDropdownCell {
  constructor(column: MatrixDropdownColumn, row: MatrixDropdownRowModelBase, data: IMatrixDropdownData) {
    super(column, row, data);
    this.updateCellQuestion();
  }
  protected createQuestion(
    column: MatrixDropdownColumn,
    row: MatrixDropdownRowModelBase,
    data: IMatrixDropdownData
  ): Question {
    var res = <Question>Serializer.createClass("expression");
    res.setSurveyImpl(row);
    return res;
  }
  public locStrsChanged(changes?: ChangedKeys) {
    this.updateCellQuestion();
    super.locStrsChanged(changes);
  }
  // The total question is an expression question (createQuestion).
  public updateCellQuestion() {
    const question = <QuestionExpressionModel>this.question;
    question.locCalculation();
    try {
      this.column.updateCellQuestion(question, function (json) {
        delete json["defaultValue"];
      });
      question.expression = this.getTotalExpression();
      question.format = this.column.totalFormat;
      question.currency = this.column.totalCurrency;
      question.displayStyle = this.column.totalDisplayStyle;
      question.maximumFractionDigits = this.column.totalMaximumFractionDigits;
      question.minimumFractionDigits = this.column.totalMinimumFractionDigits;
    } finally {
      question.unlocCalculation();
    }
    question.runIfReadOnly = true;
  }
  public getQuestionWrapperClassName(className: string): string {
    let result = super.getQuestionWrapperClassName(className);
    if (!result) {
      return result;
    }
    const expression = (<QuestionExpressionModel>this.question).expression;
    if (expression && expression != "''") {
      result += " " + className + "--expression";
    }
    let alignment = this.column.totalAlignment;
    if (alignment === "auto") {
      if (this.column.cellType === "dropdown") {
        alignment = "left";
      }
    }
    return result + " " + className + "--" + alignment;
  }
  public getTotalExpression(): string {
    if (!!this.column.totalExpression) return this.column.totalExpression;
    if (this.column.totalType == "none") return "''";
    var funName = this.column.totalType + "InArray";
    if (!FunctionFactory.Instance.hasFunction(funName)) return "";
    return funName + "({matrix}, '" + this.column.name + "')";
  }
}

export class MatrixRowGetterContext extends QuestionRecordItemGetterContext {
  /* row is a row object, or - for a matrix that pages - a record without a row read as a value
     (RecordValueItem): the neighbours of the first and last row of a page, and rowsVisibleIf,
     which decides the page before any row exists. */
  constructor(protected row: MatrixDropdownRowModelBase) {
    super(row);
  }
  protected getNextName(): string {
    return settings.expressionVariables.nextRow;
  }
  protected getPrevName(): string {
    return settings.expressionVariables.prevRow;
  }
  protected getSpecificValue(params: IValueGetterContextGetValueParams): IValueGetterInfo {
    const path = params.path;
    if (path.length > 1 && path[0].name.toLocaleLowerCase() === settings.expressionVariables.totalRow.toLocaleLowerCase()) {
      const totalRow = this.row.data.visibleTotalRow;
      if (!!totalRow) {
        path[0] = Object.assign({}, path[0], { name: "row" });
        return totalRow.getValueGetterContext().getValue(params);
      }
    }
    return null;
  }
  protected get questionName(): string {
    return settings.expressionVariables.matrix;
  }
  /* The names a value change counts as changed. A row whose name is fixed (isNameFixed) answers {item},
     {rowName} and {rowValue} with it: they change with the row object only, which runs its conditions when
     it is built. {rowTitle} follows the row text, which a locale or a text change changes without a key. */
  protected getItemVariableNames(): Array<string> {
    const v = settings.expressionVariables;
    const names = [v.rowIndex, v.visibleRowIndex, v.rowTitle];
    return this.row instanceof MatrixDropdownRowModelBase && this.row.isNameFixed ? names : names.concat([v.item, v.rowName, v.rowValue]);
  }
  protected getRelatedItemNames(): Array<string> {
    return [settings.expressionVariables.totalRow];
  }
  /* Total row expressions ({matrix} in xxxInArray functions) calculate over visible rows
     only, and row visibility may depend on any survey value */
  protected isItemDependenciesTrackable(): boolean {
    return !(this.row instanceof MatrixDropdownTotalRowModel);
  }
  getRootObj(): IObjectValueContext { return this.row.data; }
  protected getItemValue(name: string): any {
    const setVar = settings.expressionVariables;
    name = name.toLocaleLowerCase();
    if (name === setVar.rowIndex.toLocaleLowerCase()) {
      // A record without a row: its record number, 1-based, in the whole list.
      if (!(this.row instanceof MatrixDropdownRowModelBase)) return this.getRecordNumber() + 1;
      return this.row.rowIndex;
    }
    if (name === setVar.visibleRowIndex.toLocaleLowerCase()) {
      return this.visibleIndex + 1;
    }
    if ([setVar.item, setVar.rowName.toLocaleLowerCase(), setVar.rowValue.toLocaleLowerCase()].indexOf(name) > -1) {
      return this.getRowName();
    }
    if (name == setVar.rowTitle.toLocaleLowerCase()) {
      return this.getRowTitle();
    }
    return undefined;
  }
  // {item} / {rowName} / {rowValue} and {rowTitle}: the row's own, or - for a record without a row - the
  // question's answer for it (see createRecordItemContext).
  protected getRowName(): any {
    return this.row.rowName;
  }
  protected getRowTitle(): any {
    return this.row.rowTitle;
  }
}

export class MatrixDropdownRowModelBase extends QuestionRecordItem implements ILocalizableOwner {
  private idValue: string;
  private detailPanelValue: PanelModel = null;
  private visibleValue: boolean = true;

  public cells: Array<MatrixDropdownCell> = [];
  public showHideDetailPanelClick: any;
  public onDetailPanelShowingChanged: () => void;
  // The row's position among the visible records of the whole list: a matrix that pages holds one
  // page of them as rows.
  public visibleIndex: number = -1;

  constructor(public data: QuestionMatrixDropdownModelBase, value: any) {
    super(data);
    this.data = data;
    this.subscribeToChanges(value);
    this.showHideDetailPanelClick = () => {
      if (this.getSurvey().isDesignMode) return true;
      this.showHideDetailPanel();
    };
  }
  public get id(): string {
    if (this.idValue === undefined) {
      this.idValue = Base.getIdGeneratorBySurvey(this.getSurvey()).next("srow");
    }
    return this.idValue;
  }
  // This class does not extend Base, so it cannot inherit Base.renderedId / composeElementId; it
  // delegates the DOM-id namespacing to the owner survey directly (raw id when detached).
  public get renderedId(): string {
    const survey = this.getSurvey();
    return survey ? survey.getElementId(this.id) : this.id;
  }
  // Not a serializable element, but code that is handed a model object - the tester's target grammar,
  // a renderer event handler - identifies it the way it identifies everything else: by getType(),
  // instead of duck-typing on the properties a row happens to have.
  public getType(): string {
    return "matrixrow";
  }
  public get rowName(): any {
    return null;
  }
  // The row answers rowName with the same value for as long as it exists (a fixed matrix row).
  public get isNameFixed(): boolean {
    return false;
  }
  public get rowTitle(): any {
    return this.rowName;
  }
  public get dataName(): string {
    return this.rowName;
  }
  public get text(): any {
    return this.rowName;
  }
  public getValueGetterContext(): IValueGetterContext {
    return new MatrixRowGetterContext(this);
  }
  public isRowEnabled(): boolean { return true; }
  protected isRowHasEnabledCondition(): boolean { return false; }
  public get isVisible(): boolean { return this.visible && this.isItemVisible(); }
  public get visible(): boolean { return this.visibleValue; }
  public set visible(val: boolean) {
    if (this.visible !== val) {
      this.visibleValue = val;
      this.data?.onRowVisibilityChanged(this);
    }
  }
  protected isItemVisible(): boolean { return true; }
  public get value(): any {
    return this.getValueCore(false);
  }
  public set value(value: any) {
    this.updateFromRecord(value);
  }
  // A row edits a survey element in place when its value is one (see editingObj).
  public updateFromRecord(record: any): void {
    this.runSettingValue((): void => {
      this.subscribeToChanges(record);
      super.updateFromRecord(record);
    });
  }
  /* The row is kept for another record (QuestionMatrixDropdownModelBase.rebindRows): it follows the
     record's object first, as a new row does. The conditions - visibility, read-only state,
     expressions - run after every row is rebound. */
  public rebindToRecord(record: any): void {
    this.runSettingValue((): void => {
      this.subscribeToChanges(record);
      super.rebindToRecord(record);
    });
  }
  /* A question gets a copy of its value: it may adjust the value it is given in place (a checkbox puts its
     other item in), and the record keeps the stored answer, as released. A row that edits a survey element reads
     the element's property, not the record, and does not copy it. */
  protected getPushedValue(record: any, name: string): any {
    if (!!this.editingObj) return Serializer.getObjPropertyValue(this.editingObj, name);
    return Helpers.getUnbindValue(super.getPushedValue(record, name));
  }
  /* A built or a rebound row puts a stored value and comment in through the setters, inside runSettingValue (nothing
     is written back), as released: a checkbox cell given a value that is no choice keeps the stored answer as its
     value, where updateValueFromSurvey would put its other item in. */
  protected setQuestionValue(question: Question, val: any, isFill?: boolean): void {
    if (isFill && !Helpers.isValueEmpty(val)) question.value = val;
    else super.setQuestionValue(question, val, isFill);
  }
  protected setQuestionComment(question: Question, comment: string, isFill?: boolean): void {
    if (isFill && !!comment) question.comment = comment;
    else super.setQuestionComment(question, comment);
  }
  // A push notifies each question right after updating it.
  protected onQuestionPushed(question: Question, val: any, isFill?: boolean): void {
    if (!isFill) question.onSurveyValueChanged(val);
  }
  public get filteredValue(): any {
    return this.getValueCore(true);
  }
  /* The row value: the cells first, then the rest of the index walk. A detail question or a nesting panel on a
     cell's value name gives no key. */
  private getValueCore(isFiltered: boolean): any {
    const result: any = {};
    const cellValueNames: any = {};
    const survey = this.getSurvey();
    const storeComments = !!survey && survey.storeOthersAsComment;
    const addQuestion = (question: Question, valueName: string): void => {
      if (!question.isEmpty()) {
        result[valueName] = isFiltered ? question.getFilteredValue() : question.value;
      }
      if (!!question.comment && storeComments) {
        result[Helpers.getCommentKey(valueName)] = question.comment;
      }
    };
    this.getCellQuestions().forEach((question: Question): void => {
      const valueName = question.getValueName();
      cellValueNames[valueName] = true;
      addQuestion(question, valueName);
    });
    let stored: any;
    this.getIndexElements().forEach((el: ISurveyDataElement): void => {
      const scope = getElementDataScope(el);
      if (!!scope) {
        const key = scope.key;
        if (cellValueNames[key]) return;
        if (stored === undefined) stored = this.getDataRowValue() || {};
        const obj = this.composeScopeObject(scope, result[key] !== undefined ? result[key] : stored[key], isFiltered, storeComments);
        if (!Helpers.isValueEmpty(obj)) {
          result[key] = obj;
        }
        return;
      }
      // A cell is skipped here too: its value name is a cell's.
      const question = <Question><any>el;
      const valueName = question.getValueName();
      if (cellValueNames[valueName]) return;
      addQuestion(question, valueName);
    });
    return result;
  }
  /* A nesting panel's object in the row value: a copy of the stored object, so the keys no question owns stay,
     with the current values of the panel's questions and the objects of the panels inside it. */
  private composeScopeObject(scope: PanelDataScope, stored: any, isFiltered: boolean, storeComments: boolean): any {
    const res = Object.assign({}, asScopeObject(stored));
    scope.getDataKeyIndex().elements.forEach((el: ISurveyDataElement): void => {
      const inner = getElementDataScope(el);
      const key = !!inner ? inner.key : el.getValueName();
      let val: any;
      if (!!inner) {
        val = this.composeScopeObject(inner, res[key], isFiltered, storeComments);
      } else {
        const question = <Question><any>el;
        val = question.isEmpty() ? undefined : (isFiltered ? question.getFilteredValue() : Helpers.getUnbindValue(question.value));
        if (!!question.comment && storeComments) {
          res[Helpers.getCommentKey(key)] = question.comment;
        }
      }
      if (Helpers.isValueEmpty(val)) {
        delete res[key];
      } else {
        res[key] = val;
      }
    });
    return res;
  }
  public get locText(): LocalizableString {
    return null;
  }
  public getAccessbilityText(): string {
    return this.locText && this.locText.renderedHtml;
  }
  public get hasPanel(): boolean {
    if (!this.data) return false;
    return this.data.hasDetailPanel(this);
  }
  public get detailPanel(): PanelModel {
    return this.detailPanelValue;
  }
  public get detailPanelId(): string {
    return !!this.detailPanel ? this.detailPanel.renderedId : "";
  }
  public get isDetailPanelShowing(): boolean {
    return !!this.data ? this.data.getIsDetailPanelShowing(this) : false;
  }
  private setIsDetailPanelShowing(val: boolean) {
    if (!val && this.detailPanel) {
      this.detailPanel.onHidingContent();
    }
    if (!!this.data) {
      this.data.setIsDetailPanelShowing(this, val);
    }
    if (val && this.detailPanel) {
      this.detailPanel.onFirstRendering();
    }
    if (!!this.onDetailPanelShowingChanged) {
      this.onDetailPanelShowingChanged();
    }
  }
  private showHideDetailPanel() {
    if (this.isDetailPanelShowing) {
      this.hideDetailPanel();
    } else {
      this.showDetailPanel();
    }
  }
  private creatingDetailPanelScope: Scope = new Scope();
  public showDetailPanel() {
    const show = (): void => {
      this.ensureDetailPanel();
      if (!this.detailPanelValue) return;
      this.setIsDetailPanelShowing(true);
    };
    // A panel shown before has written its values: showing it again writes nothing.
    if (!!this.data && !this.detailPanelValue?.wasRendered) {
      this.data.runDetailPanelFirstShow(show);
    } else {
      show();
    }
  }
  public hideDetailPanel(destroyPanel: boolean = false) {
    this.setIsDetailPanelShowing(false);
    if (destroyPanel) {
      const panel = this.detailPanelValue;
      this.detailPanelValue = null;
      this.resetDataKeyIndex();
      if (!!panel && !!this.data) {
        this.data.disposeDroppedDetailPanel(panel);
      }
    }
  }
  public ensureDetailPanel() {
    if (this.creatingDetailPanelScope.isActive) return;
    if (!!this.detailPanelValue || !this.hasPanel || !this.data) return;
    // The questions of a stored record's detail panel take no default (QuestionRecordsModel.runBuildForStoredRecords).
    this.creatingDetailPanelScope.run((): void => this.data["runBuildForStoredRecords"](this.isRecordStored(), (): void => {
      this.detailPanelValue = this.data.createRowDetailPanel(this);
      // The row's elements are its cells and its detail panel's elements: a read while the panel was built saw
      // the cells only.
      this.resetDataKeyIndex();
      const value = this.getDataRowValue();
      /* The new detail questions take the record as rebindToRecord fills them (fillQuestionFrom), before
         they have data. The cells were filled when they were built. */
      this.walk(value, (q: Question, obj: any): void => {
        const cell = this.getCellByColumnName(q.name);
        if (!cell || cell.question !== q) {
          this.fillQuestionFrom(q, obj);
        }
      });
      this.detailPanelValue.setSurveyImpl(this);
      this.resetDataKeyIndex();
    }));
  }
  getAllValues(): any {
    const res = this.value;
    if (this.data) {
      const rowVal = this.getDataRowValue();
      if (rowVal) {
        for (var key in rowVal) {
          if (res[key] === undefined) {
            res[key] = rowVal[key];
          }
        }
      }
    }
    return res;
  }
  public getVariableName(): string {
    return settings.expressionVariables.row;
  }
  private getDataRowValue(): any {
    if (!this.data) return null;
    return this.data.getItemData(this);
  }
  public runCondition(properties: HashTable<any>, rowsVisibleIf?: string, alwaysVisible?: boolean): void {
    if (!this.data) return;
    const newProps = Helpers.createCopy(properties);
    newProps[settings.expressionVariables.row] = this;
    this.visible = alwaysVisible === true || this.getRowVisibleIfBaseOnExpression(newProps, rowsVisibleIf);
    this.runRowsEnableCondition(newProps);
    for (var i = 0; i < this.cells.length; i++) {
      this.cells[i].runCondition(newProps);
    }
    if (!!this.detailPanel) {
      this.detailPanel.runCondition(newProps);
    }
    if (this.isRowHasEnabledCondition()) {
      this.onQuestionReadOnlyChanged();
    }
  }
  protected runRowsEnableCondition(properties: HashTable<any>): void { }
  protected getRowsVisibleIfExpression(rowsVisibleIf: string): Array<string> {
    return !!rowsVisibleIf ? [rowsVisibleIf] : [];
  }
  private getRowVisibleIfBaseOnExpression(properties: HashTable<any>, rowsVisibleIf: string): boolean {
    const exps = this.getRowsVisibleIfExpression(rowsVisibleIf);
    let result = true;
    for (let i = 0; i < exps.length; i++) {
      result = new ConditionRunner(exps[i]).runContext(this.getValueGetterContext(), properties);
      if (!result) break;
    }
    return result;
  }
  public updateElementVisibility(): void {
    this.cells.forEach(cell => cell.question.updateElementVisibility());
    if (!!this.detailPanel) {
      this.detailPanel.updateElementVisibility();
    }
  }
  // The keys of the record the row's own elements store: its questions' value names and its nesting panels' keys.
  public getOwnRecordKeys(): Array<string> {
    return this.getIndexElements().map((el: ISurveyDataElement): string => el.getValueName());
  }
  // The paths in the record of the questions that hold their default values: a question inside a nesting
  // panel has its data path, which starts at the record.
  public getDefaultValuePaths(): Array<Array<string>> {
    const res: Array<Array<string>> = [];
    this.forEachQuestion((q: Question): void => {
      if (q.isValueDefault) {
        res.push(q.getDataPath());
      }
    });
    return res;
  }
  public clearValue(keepComment?: boolean, fromUI?: boolean): void {
    this.forEachQuestion((q: Question): void => q.clearValue(keepComment, fromUI));
  }
  public getDataValueCore(valuesHash: any, key: string): any {
    var survey = this.getSurvey();
    if (!!survey) {
      return (<any>survey).getDataValueCore(valuesHash, key);
    } else {
      return valuesHash[key];
    }
  }
  public getComment(name: string): string {
    var question = this.getQuestionByName(name);
    return !!question ? question.comment : "";
  }
  /* The owner receives the whole proposed row, after the cell-changing callback had its say and,
     when the matrix validates on value changing, after the cell passed. */
  protected prepareRecordWrite(name: string, newValue: any, isComment: boolean): IRecordItemWrite {
    if (this.creatingDetailPanelScope.isActive) return undefined;
    if (!!this.containerWrite) return this.prepareContainerWrite(name, newValue, this.containerWrite.writer);
    const changedQuestion = this.getQuestionByName(name);
    const rowValue = this.onCellValueChanging(changedQuestion, this.value, isComment);
    if (this.data.isValidateOnValueChanging && !this.validateCellQuestion(changedQuestion)) return undefined;
    const fieldName = isComment ? Helpers.getCommentKey(name) : name;
    return {
      fieldValue: rowValue[fieldName],
      ownerValue: rowValue,
      isDeleting: newValue == null && !changedQuestion || isComment && !newValue && !!changedQuestion
    };
  }
  /* The cell-changing event reports a nesting panel's key with its whole object, as a survey-level write reports
     a container key. A handler's object is written; only the question inside the panel that wrote is validated. */
  private prepareContainerWrite(name: string, newValue: any, writer: Question): IRecordItemWrite {
    let rowValue = setObjectKey(this.value, name, newValue);
    rowValue = setObjectKey(rowValue, name, this.data.onRowChanging(this, name, rowValue));
    if (this.data.isValidateOnValueChanging && !this.validateCellQuestion(writer)) return undefined;
    return { fieldValue: rowValue[name], ownerValue: rowValue, isDeleting: Helpers.isValueEmpty(rowValue[name]) };
  }
  protected onRecordChanged(): void {
    this.data.onRowRecordChanged(this);
  }
  protected onRecordWritten(name: string, isComment: boolean): void {
    if (isComment || !!this.containerWrite) return;
    const changedQuestion = this.getQuestionByName(name);
    const survey = this.getSurvey();
    if (changedQuestion && survey && survey.isValidateOnValueChanged) {
      const col = this.data.columns.filter(c => c.name === name)[0];
      if (col && col.isUnique) {
        this.data.checkIfValueInRowDuplicated(this, changedQuestion);
      }
    }
  }

  private onCellValueChanging(question: Question, newValue: any, isComment: boolean): any {
    if (!question) return newValue;
    const name = question.getValueName();
    const changedName = isComment ? Helpers.getCommentKey(name) : name;
    const changingValue = this.data.onRowChanging(this, changedName, newValue);
    /* The row value leaves an empty question out, so an empty changing value is what the question
       holds already: written back, it would replace the question's own empty value - a dynamic
       panel's empty records - with nothing. */
    const isEmptyAlready = !isComment && question.isEmpty() && Helpers.isValueEmpty(changingValue);
    if (!isEmptyAlready && !this.isTwoValueEquals(changingValue, question.value)) {
      this.runSettingValue((): void => {
        if (isComment) {
          question.comment = changingValue;
        } else {
          question.value = changingValue;
        }
      });
      return this.value;
    }
    return newValue;
  }
  private validateCellQuestion(question: Question): boolean {
    if (!question) return true;
    if (!question.validateElement(new ValidationContext({ fireCallback: true, isOnValueChanged: !this.data.isValidateOnValueChanging })))
      return false;
    if (question.isEmpty()) return true;
    var cell = this.getCellByColumnName(question.name);
    if (!cell || !cell.column || !cell.column.isUnique) return true;
    return !this.data.checkIfValueInRowDuplicated(this, question);
  }
  public get isEmpty() {
    return isRecordEmpty(this.value);
  }
  // The detail panel's own errors as well; a panel that was never created has none.
  public clearErrors(): void {
    super.clearErrors();
    if (!!this.detailPanel) {
      this.detailPanel.clearErrors();
    }
  }
  public hasValueAnyQuestion(visibleOnly?: boolean): boolean {
    let res = false;
    this.forEachQuestion((q: Question): void => {
      res = res || (!visibleOnly || q.isVisible) && !q.isEmpty();
    });
    return res;
  }
  public getQuestionByColumn(column: MatrixDropdownColumn): Question {
    var cell = this.getCellByColumn(column);
    return !!cell ? cell.question : null;
  }
  public getCellByColumn(column: MatrixDropdownColumn): MatrixDropdownCell {
    for (var i = 0; i < this.cells.length; i++) {
      if (this.cells[i].column == column) return this.cells[i];
    }
    return null;
  }
  private getCellByColumnName(columnName: string): MatrixDropdownCell {
    for (var i = 0; i < this.cells.length; i++) {
      if (this.cells[i].column.name == columnName) return this.cells[i];
    }
    return null;
  }
  public getQuestionByColumnName(columnName: string): Question {
    var cell = this.getCellByColumnName(columnName);
    return !!cell ? cell.question : null;
  }
  public get questions(): Array<Question> {
    var res: Array<Question> = [];
    for (var i = 0; i < this.cells.length; i++) {
      res.push(this.cells[i].question);
    }
    var detailQuestions = !!this.detailPanel ? this.detailPanel.questions : [];
    for (var i = 0; i < detailQuestions.length; i++) {
      res.push(detailQuestions[i]);
    }
    return res;
  }
  public get visibleQuestions(): Array<Question> {
    const res: Array<Question> = [];
    this.questions.forEach(q => {
      if (q.isVisible) {
        res.push(q);
      }
    });
    return res;
  }
  public getQuestionByName(name: string): Question {
    var res = this.getQuestionByColumnName(name);
    if (!!res) return res;
    return !!this.detailPanel ? this.detailPanel.getQuestionByName(name) : null;
  }
  public getQuestionsByName(name: string): Array<Question> {
    let res = [];
    let q = this.getQuestionByColumnName(name);
    if (!!q) res.push(q);
    if (!!this.detailPanel) {
      q = this.detailPanel.getQuestionByName(name);
      if (!!q) res.push(q);
    }
    return res;
  }
  private getCellQuestions(): Array<Question> {
    const res: Array<Question> = [];
    this.cells.forEach((cell: MatrixDropdownCell): void => {
      if (!!cell.question) res.push(cell.question);
    });
    return res;
  }
  // A row whose detail panel is not built has the keys of the matrix's detail panel template (the design row), in
  // any detail panel mode: the template is the records' shape, shown or not.
  public getRecordKeyElements(): Array<IElement> {
    const template = !this.detailPanel && !!this.data ? this.data.getRecordsTemplate() : undefined;
    return !!template ? (<Array<IElement>>this.getCellQuestions()).concat(template.elements) : super.getRecordKeyElements();
  }
  // A cell is no element of the row's name scope: its name is a column's, and the detail panel is the scope.
  protected isScopeName(el: ISurveyDataElement): boolean {
    return !!(<any>el).parent;
  }
  protected getScopeElements(): Array<IElement> {
    const res: Array<IElement> = this.getCellQuestions();
    return !!this.detailPanel ? res.concat(this.detailPanel.elements) : res;
  }
  public clearIncorrectValues(val: any): void {
    // The keys of the detail panel questions are known once the panel is created.
    this.ensureDetailPanel();
    for (var key in val) {
      // A key is resolved by valueName, the way isUnknownValueKey() does it, so that clearing
      // removes exactly the keys that verification reports as unknown.
      var question = this.getQuestionsByValueName(key)[0];
      if (question) {
        var qVal = question.value;
        question.clearIncorrectValues();
        if (!this.isTwoValueEquals(qVal, question.value)) {
          this.setValue(key, question.value);
        }
      } else if (this.getDataKeyIndex().getScopes(key).length > 0) {
        this.clearIncorrectValuesInObject(key);
      } else {
        if (this.isUnknownValueKey(key)) {
          this.deleteUnknownValueKey(key);
        }
      }
    }
  }
  /* A nesting panel's key: the panel's questions clear their values, and the keys of its object no
     question stores go, in one write of the object. */
  private clearIncorrectValuesInObject(key: string): void {
    this.getDataKeyIndex().getScopes(key).forEach((scope: PanelDataScope): void => scope.forEachQuestion((q: Question): void => q.clearIncorrectValues()));
    const stored = this.getDataRowValue();
    if (!stored) return;
    const obj: any = {};
    obj[key] = stored[key];
    const paths = this.data.getRecordNestedUnknownPaths(obj);
    if (paths.length === 0) return;
    deleteObjectPaths(obj, paths);
    this.setValue(key, obj[key]);
  }
  private deleteUnknownValueKey(key: string): void {
    // setValue() resolves a key by the question name and keeps a key that a question of the row is
    // named after, even when that question stores its value under another valueName. Such a key has
    // to be removed from the row value directly, so that clearing removes what verification reports.
    if (!this.getQuestionByName(key)) {
      this.setValue(key, null);
    } else {
      this.data.updateItemValue(this, key, this.value, true);
    }
  }
  // The matrix's rule, the one a record without a row is checked by (isRecordKeyUnknown).
  private isUnknownValueKey(key: string): boolean {
    return this.isOwnRecordKeyUnknown(key);
  }
  public getLocale(): string {
    return this.data ? this.data.getLocale() : "";
  }
  public getMarkdownHtml(text: string, name: string, item?: any): string {
    return this.data ? this.data.getMarkdownHtml(text, name, item) : undefined;
  }
  public getRenderer(name: string): string {
    return this.data ? this.data.getRenderer(name) : null;
  }
  public getRendererContext(locStr: LocalizableString): any {
    return this.data ? this.data.getRendererContext(locStr) : locStr;
  }
  public getProcessedText(text: string): string {
    return this.data ? this.data.getProcessedText(text, this) : text;
  }
  public locStrsChanged(changes?: ChangedKeys) {
    for (var i = 0; i < this.cells.length; i++) {
      this.cells[i].locStrsChanged(changes);
    }
    if (!!this.detailPanel) {
      this.detailPanel.locStrsChanged(changes);
    }
  }
  public randomSeedChanged(): void {
    for (var i = 0; i < this.cells.length; i++) {
      this.cells[i].question.randomSeedChanged();
    }
    if (!!this.detailPanel) {
      this.detailPanel.randomSeedChanged();
    }
  }
  public updateCellQuestionOnColumnChanged(column: MatrixDropdownColumn, name: string, newValue: any): void {
    var cell = this.getCellByColumn(column);
    if (!cell) return;
    this.updateCellOnColumnChanged(cell, name, newValue);
  }
  public updateCellQuestionOnColumnItemValueChanged(
    column: MatrixDropdownColumn,
    propertyName: string,
    obj: ItemValue,
    name: string,
    newValue: any,
    oldValue: any
  ) {
    var cell = this.getCellByColumn(column);
    if (!cell) return;
    this.updateCellOnColumnItemValueChanged(
      cell,
      propertyName,
      obj,
      name,
      newValue,
      oldValue
    );
  }
  public onQuestionReadOnlyChanged() {
    const questions = this.questions;
    for (var i = 0; i < questions.length; i++) {
      const q = questions[i];
      q.setPropertyValue("isReadOnly", q.isReadOnly);
    }
    if (!!this.detailPanel) {
      const parentIsReadOnly = !!this.data && this.data.isMatrixReadOnly();
      this.detailPanel.readOnly = parentIsReadOnly || !this.isRowEnabled();
    }
  }
  public validate(context: ValidationContext): boolean {
    let res = true;
    const cells = this.cells;
    if (!cells) return res;
    for (let colIndex = 0; colIndex < cells.length; colIndex++) {
      if (!cells[colIndex]) continue;
      const question = cells[colIndex].question;
      if (!question || !question.isVisible) continue;
      if (!!context && context.isOnValueChanged === true && question.isEmpty())
        continue;
      res = question.validateElement(context) && res;
    }
    if (this.hasPanel && (!!this.detailPanelValue || !context || !context.isOnValueChanging)) {
      this.ensureDetailPanel();
      // Creating the panel adds its questions to the survey, and in the input-per-page mode that
      // re-runs the navigation, which may validate this very row again while the panel is still being
      // created. That nested call finds no panel yet; the call that is creating it validates it.
      if (!this.detailPanel) return res;
      const isValid = this.detailPanel.validateElement(context);
      // A value-change validation keeps a closed panel closed: the respondent is typing elsewhere.
      if (!context.hideErroredPanel && !isValid && context.fireCallback && !context.isOnValueChanged && !context.isOnValueChanging) {
        if (context.isSingleDetailPanel) {
          context.hideErroredPanel = true;
        }
        this.showDetailPanel();
      }
      res = isValid && res;
    }
    return res;
  }
  protected updateCellOnColumnChanged(cell: MatrixDropdownCell, name: string, newValue: any): void {
    if (name === "choices" && Array.isArray(newValue) && newValue.length === 0 && this.data) {
      newValue = this.data.choices;
    }
    cell.question[name] = newValue;
  }
  public updateCellOnColumnItemValueChanged(
    cell: MatrixDropdownCell,
    propertyName: string,
    obj: ItemValue,
    name: string,
    newValue: any,
    oldValue: any
  ) {
    var items = cell.question[propertyName];
    if (!Array.isArray(items)) return;
    var val = name === "value" ? oldValue : obj["value"];
    var item = ItemValue.getItemByValue(items, val);
    if (!item) return;
    item[name] = newValue;
  }
  protected buildCells(value: any) {
    this.runSettingValue((): void => {
      var columns = this.data.columns;
      for (var i = 0; i < columns.length; i++) {
        var cell = this.createCell(columns[i]);
        this.cells.push(cell);
        // A cell built next looks up the cells built so far (an expression column reads {row.qty}): an index built
        // before this cell takes it in place.
        this.dataKeyElementAdded(cell.question);
        // A cell reads its answer where it writes it: under the column's valueName, else the column name.
        this.fillQuestionFrom(cell.question, value);
      }
    });
    // A cell may have read the row's instance while the cells were built: the row's elements are its cells.
    this.resetDataKeyIndex();
  }
  protected isTwoValueEquals(val1: any, val2: any): boolean {
    return Helpers.checkIfValuesEqual(val1, val2, { ignoreOrder: false, caseSensitive: true, trimStrings: false });
  }
  protected createCell(column: MatrixDropdownColumn): MatrixDropdownCell {
    return new MatrixDropdownCell(column, this, this.data);
  }
  /* 1-based RECORD index: it names the record, not the row slot, so that a stored {rowIndex}
     expression keeps meaning the same row when a filter or a sort changes which rows exist - and in
     the whole list, so that row 23 is record 23 on every page of a data source that pages itself.
     getIndex() stays the window-local record index the matrix storage is addressed by. */
  public get rowIndex(): number {
    const res = this.getItemIndex();
    return res > 0 ? this.getOwnRecordNumber() + 1 : res;
  }
  public getIndex(): number {
    return this.getItemIndex() - 1;
  }
  protected getItemIndex(): number {
    return !!this.data ? this.getOwnRecordIndex() + 1 : -1;
  }
  public get editingObj(): Base {
    return this.editingObjValue;
  }
  // One handler for every object the row edits: it is added and removed by identity.
  private onEditingObjPropertyChanged = (sender: Base, options: any): void => {
    this.updateOnSetValue(options.name, options.newValue);
  };
  private editingObjValue: Base;
  public dispose(): void {
    for (let i = 0; i < this.cells.length; i++) {
      this.cells[i].dispose();
    }
    this.unsubscribeFromEditingObj();
    const panel = this.detailPanelValue;
    this.detailPanelValue = null;
    // In design mode a row shows the matrix's template as its detail panel (createRowDetailPanel): it stays.
    if (!!panel && !panel.isDisposed && !(!!this.data && this.data.isDetailPanelTemplate(panel))) {
      panel.dispose();
    }
  }
  // The row follows the object it edits. A value that is not an object to edit ends the editing.
  private subscribeToChanges(value: any) {
    if (value === this.editingObj) return;
    this.unsubscribeFromEditingObj();
    if (!value || !value.getType || !value.onPropertyChanged) return;
    this.editingObjValue = <Base>value;
    this.editingObj.onPropertyChanged.add(this.onEditingObjPropertyChanged);
  }
  private unsubscribeFromEditingObj(): void {
    if (!this.editingObj) return;
    this.editingObj.onPropertyChanged.remove(this.onEditingObjPropertyChanged);
    this.editingObjValue = null;
  }
  private updateOnSetValue(name: string, newValue: any) {
    this.runSettingValue((): void => {
      let questions = this.getQuestionsByName(name);
      for (let i = 0; i < questions.length; i++) {
        questions[i].value = newValue;
      }
    });
  }
}

export class MatrixDropdownTotalRowModel extends MatrixDropdownRowModelBase {
  constructor(data: QuestionMatrixDropdownModelBase) {
    super(data, null);
    this.buildCells(null);
  }
  protected createCell(column: MatrixDropdownColumn): MatrixDropdownCell {
    return new MatrixDropdownTotalCell(column, this, this.data);
  }
  public setValue(name: string, newValue: any) {
    if (!!this.data && !this.isSettingValue) {
      this.data.onTotalValueChanged();
    }
  }
  public runCondition(properties: HashTable<any>, rowsVisibleIf?: string): void {
    var counter = 0;
    var prevValue;
    do {
      prevValue = Helpers.getUnbindValue(this.value);
      super.runCondition(properties, "");
      counter++;
    } while(!Helpers.isTwoValueEquals(prevValue, this.value) && counter < 3);
  }
  protected updateCellOnColumnChanged(cell: MatrixDropdownCell, name: string, newValue: any): void {
    (<MatrixDropdownTotalCell>cell).updateCellQuestion();
  }
}

export class MatrixSingleInputLocOwner implements ILocalizableOwner {
  constructor(private matrix: QuestionMatrixDropdownModelBase, private row?: MatrixDropdownRowModelBase) {}
  getLocale(): string { return this.matrix.getLocale(); }
  getMarkdownHtml(text: string, name: string, item?: any): string {
    return this.matrix.getMarkdownHtml(text, name, item);
  }
  getProcessedText(text: string): string {
    return this.matrix.processSingleInputTitle(text, this.row);
  }
  getRenderer(name: string): string {
    return this.matrix.getRenderer(name);
  }
  getRendererContext(locStr: LocalizableString): any {
    return this.matrix.getRendererContext(locStr);
  }
}

/**
 * A base class for the [`QuestionMatrixDropdownModel`](https://surveyjs.io/form-library/documentation/questionmatrixdropdownmodel) and [`QuestionMatrixDynamicModel`](https://surveyjs.io/form-library/documentation/questionmatrixdynamicmodel) classes.
 */
export class QuestionMatrixDropdownModelBase extends QuestionRecordsModel implements IMatrixDropdownData, IMatrixColumnOwner {
  protected generatedVisibleRows: Array<MatrixDropdownRowModelBase> = null;
  protected generatedTotalRow: MatrixDropdownRowModelBase = null;
  public visibleRowsChangedCallback: () => void;
  public get matrixCallbacks(): ISurveyMatrixCallbacks {
    return this.survey as ISurveyMatrixCallbacks;
  }
  public get choiceCallbacks(): ISurveyChoiceCallbacks {
    return this.survey as ISurveyChoiceCallbacks;
  }
  // A table of its own: its columns are the filter fields, the matrix itself is not one.
  public get isFilterable(): boolean {
    return false;
  }
  // A Dropdown Matrix is a record too, but its cells write one level deeper, under the row
  // ({md.r1.c1}), and its nested questions are one per row and column: walking into it would offer
  // the same column once per row, under a path nothing resolves.
  public get hasNestedFilterFields(): boolean {
    return false;
  }
  public static get defaultCellType() {
    return settings.matrix.defaultCellType;
  }
  public static set defaultCellType(val: string) {
    settings.matrix.defaultCellType = val;
  }
  public static addDefaultColumns(matrix: QuestionMatrixDropdownModelBase) {
    var colNames = QuestionFactory.DefaultColums;
    for (var i = 0; i < colNames.length; i++) matrix.addColumn(colNames[i]);
  }
  private detailPanelValue: PanelModel;
  private useCaseSensitiveComparisonValue: boolean;
  onRenderedTableResetCallback: () => void;
  /* Fires once per rendered table, when the first read of renderedTable (the renderer's or code's) has
     built and stored it: only the table that is shown is built, so a page that is never shown fires
     nothing. It exists for owners that decorate rendered rows (the creator's Logic tab marks rules
     not saved yet): they mark every table they are given and need not build one themselves. A read
     of renderedTable inside the callback returns the same table. */
  onRenderedTableCreatedCallback: (table: QuestionMatrixDropdownRenderedTable) => void;
  onCellCreatedCallback: (options: any) => void;
  onHasDetailPanelCallback: (row: MatrixDropdownRowModelBase) => boolean;
  onCreateDetailPanelCallback: (
    row: MatrixDropdownRowModelBase,
    panel: PanelModel
  ) => void;
  onCreateDetailPanelRenderedRowCallback: (
    renderedRow: QuestionMatrixDropdownRenderedRow
  ) => void;
  cellValueChangingCallback: (row: any, columnName: string, value: any, oldValue: any) => any;

  protected createColumnValues() {
    return this.createNewArray(
      "columns",
      (item: any) => {
        item.colOwner = this;
        if (this.survey) {
          this.matrixCallbacks.matrixColumnAdded(this, item);
        }
      },
      (item: any) => {
        item.colOwner = null;
      }
    );
  }
  constructor(name: string) {
    super(name);
    this.columns = this.createColumnValues();
    this.rows = this.createItemValues("rows");
  }
  // The records of the Multi-Select Matrix; the dynamic matrix keeps the empty array it has always had.
  /**
   * An array of matrix rows.
   *
   * This array can contain primitive values or objects with the `text` (display value) and `value` (value to be saved in survey results) properties.
   *
   * [Single-Select Matrix Demo](https://surveyjs.io/form-library/examples/single-selection-matrix-table-question/ (linkStyle))
   *
   * [Multi-Select Matrix Demo](https://surveyjs.io/form-library/examples/multi-select-matrix-question/ (linkStyle))
   */
  @property() rows: Array<any>;
  protected onPropertyValueChanged(name: string, oldValue: any, newValue: any): void {
    super.onPropertyValueChanged(name, oldValue, newValue);
    if (name === "rowsVisibleIf" || name === "columnsVisibleIf") {
      this.runCondition(this.getDataFilteredProperties());
    }
    if (name === "columns" || name === "cellType") {
      this.updateColumnsAndRows();
      this.updateRecordsBar();
    }
    // The sort bar's inputs of the matrix: its opt-in, the header row it replaces (isSortBarVisible) and the detail panel it offers.
    if (name === "showSortBar" || name === "showHeader" || name === "transposeData" || name === "detailPanelMode") {
      this.updateRecordsBar();
    }
    const clearRowsProps = ["placeholder", "columnColCount", "rowTitleWidth", "choices"];
    const resetRenderTableProps = [
      "transposeData",
      "showHeader",
      "isReadOnly",
      "hasFooter",
      "detailPanelMode",
      "displayMode",
      "alternateRows"
    ];
    if (clearRowsProps.indexOf(name) > -1) {
      this.clearRowsAndResetRenderedTable();
    }
    if (resetRenderTableProps.indexOf(name) > -1) {
      this.resetRenderedTable();
    }
  }
  public getType(): string {
    return "matrixdropdownbase";
  }
  protected get supportsQuestionView(): boolean {
    return false;
  }
  /**
   * Specifies whether to display the table header that contains column captions.
   *
   * Default value: `true`
   */
  @property() showHeader: boolean;
  /**
   * An array of matrix columns.
   *
   * For a Single-Select Matrix, the `columns` array can contain configuration objects with the `text` (display value) and `value` (value to be saved in survey results) properties. Alternatively, the array can contain primitive values that will be used as both the display values and values to be saved in survey results.
   *
   * [Single-Select Matrix Demo](https://surveyjs.io/form-library/examples/single-selection-matrix-table-question/ (linkStyle))
   *
   * For a Multi-Select Matrix or Dynamic Matrix, the `columns` array should contain configuration objects with properties described in the [`MatrixDropdownColumn`](https://surveyjs.io/form-library/documentation/api-reference/multi-select-matrix-column-values) API Reference section.
   *
   * [Multi-Select Matrix Demo](https://surveyjs.io/form-library/examples/questiontype-matrixdropdown/ (linkStyle))
   */
  @property() columns: Array<any>;
  public get visibleColumns(): Array<any> {
    const res: Array<any> = [];
    this.columns.forEach(col => { if (this.isColumnVisible(col)) { res.push(col); } });
    return res;
  }
  /**
   * Returns an array of visible matrix rows.
   * @see rowsVisibleIf
   */
  // The rows that exist: under paging the page, and a number of the whole view is not a position in it.
  public get visibleRows(): Array<MatrixDropdownRowModelBase> {
    return this.getVisibleRows();
  }
  /**
   * A Boolean expression that is evaluated against each matrix row. If the expression evaluates to `false`, the row becomes hidden.
   *
   * A survey parses and runs all expressions on startup. If any values used in the expression change, the survey re-evaluates it.
   *
   * Use the `{item}` placeholder to reference the current row in the expression.
   *
   * Refer to the following help topic for more information: [Conditional Visibility](https://surveyjs.io/form-library/documentation/design-survey-conditional-logic#conditional-visibility).
   *
   * [View Demo](https://surveyjs.io/form-library/examples/change-visibility-of-rows-in-matrix-table/ (linkStyle))
   * @see visibleRows
   * @see columnsVisibleIf
   */
  @property() rowsVisibleIf: string;
  /**
   * A Boolean expression that is evaluated against each matrix column. If the expression evaluates to `false`, the column becomes hidden.
   *
   * A survey parses and runs all expressions on startup. If any values used in the expression change, the survey re-evaluates it.
   *
   * Use the `{item}` placeholder to reference the current column in the expression.
   *
   * Refer to the following help topic for more information: [Conditional Visibility](https://surveyjs.io/form-library/documentation/design-survey-conditional-logic#conditional-visibility).
   *
   * [View Demo](https://surveyjs.io/form-library/examples/change-visibility-of-rows-in-matrix-table/ (linkStyle))
   * @see rowsVisibleIf
   */
  @property() columnsVisibleIf: string;
  protected onColumnsChanged(): void { }
  /* The fields the sort bar offers: the visible columns a header click sorts by (column.isSortable),
     in column order, under the key the cell writes, then the questions of the detail panel. A column
     hidden on the current page is offered: the sort covers every record. */
  protected getSortFieldCandidates(): Array<{ field: string, title: string }> {
    return this.columns.filter((column: MatrixDropdownColumn): boolean => column.visible && column.isSortable)
      .map((column: MatrixDropdownColumn): { field: string, title: string } => ({ field: column.sortField, title: column.title }))
      .concat(this.getDetailSortFieldCandidates());
  }
  /* The designer's sort fields (getDesignSortFields) are every column whose values sort, an invisible one included: the column still
     holds a value in every row, so a designer can order the rows by a key the respondent does not see. */
  protected getDesignSortFieldCandidates(): Array<{ field: string, title: string }> {
    return this.columns.filter((column: MatrixDropdownColumn): boolean => column.isValueSortable)
      .map((column: MatrixDropdownColumn): { field: string, title: string } => ({ field: column.sortField, title: column.title }))
      .concat(this.getDetailSortFieldCandidates());
  }
  /* A key a column uses belongs to the column, hidden or with allowSort: false too: its settings decide,
     and a detail question bound to that key adds nothing. */
  private getDetailSortFieldCandidates(): Array<{ field: string, title: string }> {
    const columnFields = this.columns.map((column: MatrixDropdownColumn): string => column.sortField);
    return super.getSortFieldCandidates().filter((item: { field: string, title: string }): boolean => columnFields.indexOf(item.field) < 0);
  }
  /* Only a row that was opened and then edited holds an expression's value, so a sort would depend on the rows the
     respondent touched. A custom question that wraps an expression has its component's type. */
  protected isTemplateQuestionSortable(q: Question): boolean {
    return super.isTemplateQuestionSortable(q) && !this.isDetailExpression(q);
  }
  // The same holds for the filter (getFilterFields).
  private isDetailExpression(q: Question): boolean {
    return ((<any>q).contentQuestion || q).getType() === "expression";
  }
  // The columns first, under the key a cell writes (the valueName, else the column name), then the detail panel.
  protected forEachRecordTemplateQuestion(callback: (question: Question, path: Array<string>) => void): void {
    this.columns.forEach((column: MatrixDropdownColumn): void => {
      if (!!column.templateQuestion) callback(column.templateQuestion, [column.sortField]);
    });
    super.forEachRecordTemplateQuestion(callback);
  }
  // Without a detail panel mode nothing reads detailPanel, which would build a panel for a matrix that has none.
  protected getRecordSortTemplate(): PanelModelBase {
    return this.detailPanelMode !== "none" ? this.detailPanel : undefined;
  }
  // In any detail panel mode, and only a built panel: reading detailPanel would build one for a matrix that has none.
  public getRecordsTemplate(): PanelModelBase {
    return this.detailPanelValue;
  }
  // The points where the visible rows may have changed; the fixed matrix hides itself without rows
  // (hideIfRowsEmpty).
  protected updateVisibilityBasedOnRows(): void { }
  public needResponsiveWidth() {
    //TODO: make it mor intelligent
    return true;
  }

  protected get columnsAutoWidth() {
    return isMatrixColumnsAutoWidth(this.isMobile, this.columns);
  }
  public getTableCss(): string {
    return toCssClasses(
      getMatrixTableCss(this.cssClasses, this.columnsAutoWidth, this.showHeader, this.verticalAlign),
      this.isViewMode && this.cssClasses.rootView
    );
  }
  public getTableBodyCss(): string {
    return getMatrixTableBodyCss(this.cssClasses, this.alternateRows, this.isMobile);
  }
  public getTableWrapperCss(): string {
    return getMatrixTableWrapperCss(this.cssClasses, this.titleLocation);
  }

  /**
   * Aligns matrix cell content in the vertical direction.
   */
  @property() verticalAlign: "top" | "middle";

  /**
   * Specifies whether to apply shading to alternate matrix rows.
   *
   * [Single-Select Matrix Demo](https://surveyjs.io/form-library/examples/single-selection-matrix-table-question/ (linkStyle))
   */
  @property() alternateRows: boolean;

  /**
   * Minimum column width in CSS values.
   *
   * [Multi-Select Matrix Demo](https://surveyjs.io/form-library/examples/multi-select-matrix-question/ (linkStyle))
   *
   * [Dynamic Matrix Demo](https://surveyjs.io/form-library/examples/dynamic-matrix-add-new-rows/ (linkStyle))
   * @see width
   */
  @property({ returnValue: "" }) columnMinWidth: string;

  /**
   * A width for the column that displays row titles (first column). Accepts CSS values.
   */
  @property({ returnValue: "" }) rowTitleWidth: string;
  /**
   * Specifies how to arrange matrix questions.
   *
   * Possible values:
   *
   * - `"table"` - Displays matrix questions in a table.
   * - `"list"` - Displays matrix questions one under another as a list.
   * - `"auto"` (default) - Uses the `"table"` mode if the survey has sufficient width to fit the table or the `"list"` mode otherwise.
   */
  @property() displayMode: "auto" | "table" | "list";

  //a11y
  public getCellAriaLabel(row: any, column: any, directRowTitle?: string): string {
    return getMatrixCellAriaLabel(this.getLocalizationString("matrix_row"), this.getLocalizationString("matrix_column"), row, column, directRowTitle);
  }

  public get isNewA11yStructure(): boolean {
    return true;
  }
  // EO a11y
  protected getIsMobile(): boolean {
    if (this.displayMode == "auto") return super.getIsMobile();
    return this.displayMode === "list";
  }
  // A matrix without a detail panel has no detail elements: reading them would create the panel (detailPanel).
  protected getAllChildren(): Base[] {
    return [
      ...super.getAllChildren(),
      ...(!!this.detailPanelValue ? <Array<Base>><any>this.detailPanelValue.elements : []),
      ...this.columns,
      ...this.choices
    ];
  }
  // The rows go before the record list (see QuestionRecordsModel.dispose), and with them what the matrix renders.
  protected disposeRecordObjects(): void {
    this.clearGeneratedRows();
    this.disposeTotalRow();
    this.renderedTableHost.dispose();
    if (!!this.detailPanelValue) {
      this.unwatchRecordTemplateElement(this.detailPanelValue);
      this.detailPanelValue.dispose();
    }
  }
  public get isRowsDynamic(): boolean {
    return false;
  }
  public setSurveyImpl(value: ISurveyImpl, isLight?: boolean): void {
    super.setSurveyImpl(value, isLight);
    this.syncPageSizeWithSurvey();
  }
  startLoadingFromJson(json?: any): void {
    super.startLoadingFromJson(json);
    // toJSON() writes "cellType" after "columns". Apply it first: a column with the default cellType
    // accepts the properties of the matrix cell type, and it must know that type when its JSON is loaded.
    if (!!json && !!json.cellType) {
      this.cellType = json.cellType;
    }
  }
  endLoadingFromJson(): void {
    // cellType changes are not propagated while loading, bring the default columns in line with it
    this.updateColumnsCellType();
    super.endLoadingFromJson();
    this.updateVisibilityBasedOnRows();
  }
  // beginUpdate calls nest: the endUpdate of the outermost one unlocks the matrix.
  private updateCount: number = 0;
  protected get isUpdateLocked(): boolean {
    return this.isLoadingFromJson || this.updateCount > 0;
  }
  public beginUpdate(): void {
    this.updateCount++;
  }
  public endUpdate(): void {
    if (this.updateCount > 0)this.updateCount--;
    if (this.updateCount > 0) return;
    this.updateColumnsAndRows();
  }
  protected updateColumnsAndRows(): void {
    this.updateColumnsIndexes(this.columns);
    this.updateColumnsCellType();
    this.disposeTotalRow();
    this.clearRowsAndResetRenderedTable();
  }
  public itemValuePropertyChanged(
    item: ItemValue,
    name: string,
    oldValue: any,
    newValue: any
  ) {
    super.itemValuePropertyChanged(item, name, oldValue, newValue);
    if (item.ownerPropertyName === "choices") {
      this.clearRowsAndResetRenderedTable();
    }
  }
  /**
   * Specifies whether to display [`columns`](#columns) as rows and [`rows`](#rows) as columns.
   *
   * Default value: `false`
   *
   * [Multi-Select Matrix Demo](https://surveyjs.io/form-library/examples/multi-select-matrix-question/ (linkStyle))
   *
   * [Dynamic Matrix Demo](https://surveyjs.io/form-library/examples/transpose-dynamic-rows-to-columns-in-matrix/ (linkStyle))
   */
  @property() transposeData: boolean;
  /**
   * @deprecated Use the [`transposeData`](#transposeData) property instead.
   * @hidden
   */
  public get columnLayout(): string {
    return this.transposeData ? "vertical" : "horizontal";
  }
  public set columnLayout(val: string) {
    this.transposeData = val === "vertical";
  }
  get columnsLocation(): string {
    return this.columnLayout;
  }
  set columnsLocation(val: string) {
    this.columnLayout = val;
  }
  /**
   * Specifies the error message position for questions within detail sections.
   *
   * Possible values:
   *
   * - `"default"` (default) - Inherits the setting from the [`errorLocation`](#errorLocation) property.
   * - `"top"` - Displays error messages above questions.
   * - `"bottom"` - Displays error messages below questions.
   * @see cellErrorLocation
   */
  @property({ isLowerCase: true }) detailErrorLocation: string;

  /**
   * Specifies the error message position relative to matrix cells.
   *
   * Possible values:
   *
   * - `"default"` (default) - Inherits the setting from the [`errorLocation`](#errorLocation) property.
   * - `"top"` - Displays error messages above matrix cells.
   * - `"bottom"` - Displays error messages below matrix cells.
   * @see detailErrorLocation
   */
  @property({ isLowerCase: true }) cellErrorLocation: string;

  public getChildErrorLocation(child: Question): string {
    const errLocation = !!child.parent ? this.detailErrorLocation : this.cellErrorLocation;
    if (errLocation !== "default") return errLocation;
    return super.getChildErrorLocation(child);
  }
  /**
   * Returns `true` if [`columns`](#columns) are placed in the horizontal direction and [`rows`](#columns) in the vertical direction.
   *
   * To specify the layout, use the [`transposeData`](#transposeData) property. If you set it to `true`, the survey applies it only when the screen has enough space. Otherwise, the survey falls back to the original layout, but the `transposeData` property remains set to `true`. Unlike `transposeData`, the `isColumnLayoutHorizontal` property always indicates the current layout.
   * @see transposeData
   */
  public get isColumnLayoutHorizontal(): boolean {
    return this.isMobile ? true : !this.transposeData;
  }
  // The table renders a header row with one column per header: no header row, a phone and the vertical layout have none.
  public get canSortByHeaders(): boolean {
    return !this.isMobile && !!this.showHeader && !this.transposeData;
  }
  /**
   * Specifies when to display the sort bar. Applies only when [`allowSort`](#allowSort) is `true`.
   *
   * Possible values:
   *
   * - `"auto"` (default)\
   * Displays the sort bar when column headers cannot be used for sorting: on mobile devices, when [`showHeader`](#showHeader) is `false`, or when [`transposeData`](#transposeData) is `true`.
   *
   * - `"always"`\
   * Displays the sort bar even when column headers support sorting.
   *
   * [Demo: Sorting in Matrices](https://surveyjs.io/form-library/examples/sorting-in-matrices/ (linkStyle))
   * @see maxSortLevel
   * @since 3.3.0
   */
  public get showSortBar(): "auto" | "always" {
    return this.getPropertyValue("showSortBar", "auto");
  }
  public set showSortBar(val: "auto" | "always") {
    this.setPropertyValue("showSortBar", val === "always" || <any>val === true ? "always" : "auto");
  }
  // The headers cannot reach a detail field, so an offered one shows the bar under "auto" too.
  public get isSortBarVisible(): boolean {
    if (this.allowSort !== true) return false;
    return this.showSortBar === "always" || !this.canSortByHeaders || this.getDetailSortFieldCandidates().length > 0;
  }
  /**
   * Enables case-sensitive comparison in columns with the `isUnique` property set to `true`.
   *
   * When this property is `true`, `"ABC"` and `"abc"` are considered different values.
   *
   * Default value: `false`
   * @see keyDuplicationError
   * @since 2.0.0
   */
  public get useCaseSensitiveComparison(): boolean {
    return this.useCaseSensitiveComparisonValue !== undefined ? this.useCaseSensitiveComparisonValue : getRuntimeSetting(this.getSurveyRuntimeSettings(), "comparator", "caseSensitive");
  }
  public set useCaseSensitiveComparison(val: boolean) {
    this.useCaseSensitiveComparisonValue = val;
  }
  /**
   * @deprecated Use the [`useCaseSensitiveComparison`](#useCaseSensitiveComparison) property instead.
   * @hidden
   */
  public get isUniqueCaseSensitive(): boolean {
    return this.useCaseSensitiveComparison;
  }
  public set isUniqueCaseSensitive(val: boolean) {
    this.useCaseSensitiveComparison = val;
  }
  /**
   * Specifies the location of detail sections.
   *
   * Possible values:
   *
   * - `"underRow"` - Displays detail sections under their respective rows. Users can expand any number of detail sections.
   * - `"underRowSingle"` - Displays detail sections under their respective rows, but only one detail section can be expanded at a time.
   * - `"none"` (default) - Hides detail sections.
   *
   * Use the [`detailElements`](#detailElements) property to specify content of detail sections.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/add-expandable-details-section-under-matrix-rows/ (linkStyle))
   * @see detailPanel
   */
  @property() detailPanelMode: string;
  /**
   * Contains a [`PanelModel`](https://surveyjs.io/form-library/documentation/panelmodel) instance that represents a detail section template.
   * @see detailElements
   * @see detailPanelMode
   */
  public get detailPanel(): PanelModel {
    if (!this.detailPanelValue) {
      const pnl = this.createNewDetailPanel();
      pnl.selectedElementInDesign = this;
      pnl.renderWidth = "100%";
      pnl.isInteractiveDesignElement = false;
      pnl.showTitle = false;
      const adActions = this.getPropertyValueWithoutDefault("allowAdaptiveActions");
      if (adActions !== undefined) {
        pnl.allowAdaptiveActions = adActions;
      }
      this.detailPanelValue = pnl;
      // Here and not in createNewDetailPanel: the rows' panels go through that one too, and they are not watched.
      this.watchRecordTemplateElement(pnl);
    }
    return this.detailPanelValue;
  }
  public getPanels(): Array<IPanel> {
    const pnl = this.getPanelInDesignMode();
    return !!pnl ? [pnl] : null;
  }
  public getPanelInDesignMode(): PanelModel { return this.detailPanelMode !== "none" ? this.detailPanel : null; }
  /**
   * An array of survey elements (questions and panels) to be displayed in detail sections.
   *
   * Detail sections are expandable panels displayed under each matrix row. You can use them to display questions that do not fit into the row.
   *
   * Set the [`detailPanelMode`](#detailPanelMode) property to `"underRow"` or `"underRowSingle"` to display detail sections.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/add-expandable-details-section-under-matrix-rows/ (linkStyle))
   * @see detailPanel
   */
  public get detailElements(): Array<IElement> {
    return this.detailPanel.elements;
  }
  protected isPropertyStoredInHash(name: string): boolean {
    if (name === "detailElements") return !this.detailPanelValue;
    return super.isPropertyStoredInHash(name);
  }
  protected mergeLocalizationWithInnerObjects(src: Base, locales?: Array<string>): void {
    const srcPanel = (<QuestionMatrixDropdownModelBase><unknown>src).detailPanelValue;
    if (srcPanel) {
      this.detailPanel["mergeLocalizationObj"](srcPanel, locales);
    }
  }
  protected createNewDetailPanel(): PanelModel {
    return Serializer.createClass("panel");
  }
  public get hasRowText(): boolean {
    return true;
  }
  public getFooterText(): LocalizableString {
    return null;
  }
  public get canAddRow(): boolean {
    return false;
  }
  public get canRemoveRows(): boolean {
    return false;
  }
  public canRemoveRow(row: MatrixDropdownRowModelBase): boolean {
    return true;
  }
  public onPointerDown(pointerDownEvent: PointerEvent, row: MatrixDropdownRowModelBase): void { }
  public onDragHandleKeyDown(event: KeyboardEvent, row: MatrixDropdownRowModelBase): void { }
  protected onRowsChanged(): void {
    this.clearVisibleRows();
    this.resetRenderedTable();
    this.updateVisibilityBasedOnRows();
    this.fireCallback(this.visibleRowsChangedCallback);
    this.updateRowsVisibleIndexes();
    this.resetSurveyProgressTotal();
  }
  private updateRowsVisibleIndexes(): void {
    const rows = this.visibleRows;
    if (!Array.isArray(rows)) return;
    const vriName = settings.expressionVariables.visibleRowIndex;
    const keys = {};
    keys[vriName] = 0;
    // A row's visibleIndex is its position among the visible records of the whole list; the rows of
    // a matrix that pages are one page of them.
    for (let i = 0; i < rows.length; i ++) {
      const visibleIndex = this.setRowVisibleIndex(rows[i], i);
      keys[vriName] = visibleIndex + 1;
      rows[i].runTriggers(vriName, visibleIndex + 1, keys);
    }
  }
  /* Created on first use: the base constructor can reset the table before the fields of this class are
     initialized. The table itself is the "renderedTable" property. */
  private renderedTableHostValue: MatrixRenderedTableHost;
  private get renderedTableHost(): MatrixRenderedTableHost {
    if (!this.renderedTableHostValue) {
      this.renderedTableHostValue = new MatrixRenderedTableHost({
        getStoredTable: (): QuestionMatrixDropdownRenderedTable => <QuestionMatrixDropdownRenderedTable>this.getPropertyValueWithoutDefault("renderedTable"),
        getTable: (): QuestionMatrixDropdownRenderedTable => this.getPropertyValue("renderedTable", undefined, () => this.createRenderedTable()),
        removeStoredTable: (): void => this.resetPropertyValue("renderedTable"),
        disposeTable: (table: QuestionMatrixDropdownRenderedTable): void => this.disposeLeftObject(table),
        onTableCreated: (table: QuestionMatrixDropdownRenderedTable): void => {
          if (!!this.onRenderedTableCreatedCallback)this.onRenderedTableCreatedCallback(table);
        },
        onTableReset: (): void => this.fireCallback(this.onRenderedTableResetCallback),
        clearRows: (): void => this.clearGeneratedRows(),
        isUpdateLocked: (): boolean => this.isUpdateLocked,
        isPagingActive: (): boolean => this.isPagingActive,
        canAppendAddedRow: (): boolean => this.canAppendAddedRow(),
        getVisibleRows: (): Array<MatrixDropdownRowModelBase> => this.visibleRows
      });
    }
    return this.renderedTableHostValue;
  }
  // The rows of a matrix that pages are a page: the base cannot tell that the added row is its last one.
  protected canAppendAddedRow(): boolean {
    return !this.isPagingActive;
  }
  /* Survey Creator sets it directly around an add (logic-ui.ts): it stays readable and writable here.
     Released, it resets a table whose rows were disposed while it was locked: a paged value assignment
     that rebuilt the page ends with no add or remove that would. */
  private get lockResetRenderedTable(): boolean {
    return this.renderedTableHost.isResetLocked;
  }
  private set lockResetRenderedTable(val: boolean) {
    if (val) {
      this.renderedTableHost.isResetLocked = true;
    } else {
      this.renderedTableHost.releaseResetLock();
    }
  }
  /* The callers end an add or a remove with this in a finally: a handler that throws between
     onStartRowAddingRemoving and its end does not leave the rendered table locked. It only clears the
     lock: onEndRowAdding / onEndRowRemoving, called right after it, check the table themselves. */
  protected unlockResetRenderedTable(): void {
    this.renderedTableHost.isResetLocked = false;
  }
  protected onStartRowAddingRemoving() {
    this.renderedTableHost.onStartRowAddingRemoving();
    this.setValueChangedDirectly(true);
  }
  protected onEndRowAdding() {
    this.renderedTableHost.onEndRowAdding();
  }
  protected onEndRowRemoving(row: MatrixDropdownRowModelBase) {
    this.renderedTableHost.onEndRowRemoving(row);
  }
  protected clearRowsAndResetRenderedTable() {
    this.renderedTableHost.clearRowsAndReset();
  }
  //For internal use
  public resetRenderedTable(columnVisibilityChanged?: boolean): void {
    this.renderedTableHost.reset(columnVisibilityChanged);
  }
  protected clearGeneratedRows(): void {
    this.clearVisibleRows();
    this.clearDesignRow();
    if (!this.generatedVisibleRows) return;
    this.renderedTableHost.onRowsDisposed();
    const leftRows = this.generatedVisibleRows.filter((row: MatrixDropdownRowModelBase): boolean => !this.isKeptRow(row));
    this.keepDetailPanelPageStates(leftRows);
    leftRows.forEach((row: MatrixDropdownRowModelBase): void => { this.disposeRow(row); });
    this.generatedVisibleRows = null;
  }
  // A row that leaves - replaced by a page move or a new value, removed, cut off - can still be on screen
  // or still be writing its cell (disposeLeftObject).
  protected disposeRow(row: MatrixDropdownRowModelBase): void {
    if (!row) return;
    this.disposeLeftObject(row);
  }
  private disposeTotalRow(): void {
    const row = this.generatedTotalRow;
    this.generatedTotalRow = null;
    this.disposeRow(row);
  }
  // The template a row shows as its detail panel in design mode (createRowDetailPanel) belongs to the matrix.
  isDetailPanelTemplate(panel: PanelModel): boolean {
    return !!panel && panel === this.detailPanelValue;
  }
  // A detail panel a row drops (hideDetailPanel(true)) is disposed as a row that leaves is (disposeLeftObject).
  disposeDroppedDetailPanel(panel: PanelModel): void {
    if (!panel || panel.isDisposed || this.isDetailPanelTemplate(panel)) return;
    this.disposeLeftObject(panel);
  }
  protected get isRenderedTableCreated(): boolean {
    return this.renderedTableHost.isCreated;
  }
  public get renderedTable(): QuestionMatrixDropdownRenderedTable {
    return this.renderedTableHost.table;
  }
  protected createRenderedTable(): QuestionMatrixDropdownRenderedTable {
    return new QuestionMatrixDropdownRenderedTable(this);
  }
  // A row's record changed: the table the renderers show, if one is built, runs onUpdateMatrixCellCss and onUpdateMatrixRowCss for the row again.
  onRowRecordChanged(row: MatrixDropdownRowModelBase): void {
    const table = <QuestionMatrixDropdownRenderedTable>this.getPropertyValueWithoutDefault("renderedTable");
    if (!!table && !table.isDisposed) table.updateCustomCss(row);
  }
  protected getRowByQuestion(question: Question): MatrixDropdownRowModelBase {
    if (!question) return undefined;
    return <MatrixDropdownRowModelBase>question.data;
  }
  protected onMatrixRowCreated(row: MatrixDropdownRowModelBase): void {
    if (!this.survey) return;
    var options = addRecordGetter({
      rowValue: row.value,
      row: row,
      column: <any>null,
      columnName: <any>null,
      cell: <any>null,
      cellQuestion: <any>null,
      value: <any>null,
    }, row);
    for (var i = 0; i < this.columns.length; i++) {
      options.column = this.columns[i];
      options.columnName = options.column.name;
      var cell = row.cells[i];
      options.cell = cell;
      options.cellQuestion = cell.question;
      options.value = cell.value;
      if (!!this.onCellCreatedCallback) {
        this.onCellCreatedCallback(options);
      }
      this.matrixCallbacks.matrixCellCreated(this, options);
    }
  }
  /**
   * Specifies the type of matrix cells. You can override this property for individual columns.
   *
   * Possible values:
   *
   * - [`"dropdown"`](https://surveyjs.io/form-library/documentation/api-reference/dropdown-menu-model)
   * - [`"checkbox"`](https://surveyjs.io/form-library/documentation/api-reference/checkbox-question-model)
   * - [`"radiogroup"`](https://surveyjs.io/form-library/documentation/api-reference/radio-button-question-model)
   * - [`"tagbox"`](https://surveyjs.io/form-library/documentation/api-reference/dropdown-tag-box-model)
   * - [`"text"`](https://surveyjs.io/form-library/documentation/api-reference/text-entry-question-model)
   * - [`"comment"`](https://surveyjs.io/form-library/documentation/api-reference/comment-field-model)
   * - [`"boolean"`](https://surveyjs.io/form-library/documentation/api-reference/boolean-question-model)
   * - [`"expression"`](https://surveyjs.io/form-library/documentation/api-reference/expression-model)
   * - [`"rating"`](https://surveyjs.io/form-library/documentation/api-reference/rating-scale-question-model)
   * - [`"slider"`](https://surveyjs.io/form-library/documentation/api-reference/questionslidermodel)
   *
   * Default value: `"dropdown"` (inherited from [`settings.matrix.defaultCellType`](/form-library/documentation/api-reference/settings#matrix))
   *
   * [Multi-Select Matrix Demo](https://surveyjs.io/form-library/examples/multi-select-matrix-question/ (linkStyle))
   *
   * [Dynamic Matrix Demo](https://surveyjs.io/form-library/examples/dynamic-matrix-add-new-rows/ (linkStyle))
   */
  @property({ isLowerCase: true }) cellType: string;
  isSelectCellType(): boolean {
    return Serializer.isDescendantOf(this.cellType, "selectbase");
  }
  private updateColumnsCellType() {
    for (var i = 0; i < this.columns.length; i++) {
      this.columns[i].defaultCellTypeChanged();
    }
  }
  private updateColumnsIndexes(cols: Array<MatrixDropdownColumn>) {
    for (var i = 0; i < cols.length; i++) {
      cols[i].setIndex(i);
    }
  }
  /**
   * Specifies the number of columns in Radiogroup and Checkbox cells.
   *
   * Default value: 0 (the number of columns is selected automatically based on the available column width)
   * @see cellType
   */
  @property({ onSetting: (val: any) => val < 0 ? 0 : val > 4 ? 4 : val }) columnColCount: number;
  @property() horizontalScroll: boolean;
  public get allowAdaptiveActions(): boolean {
    return this.getPropertyValue("allowAdaptiveActions");
  }
  public set allowAdaptiveActions(val: boolean) {
    this.setPropertyValue("allowAdaptiveActions", val);
    if (!!this.detailPanelValue) {
      this.detailPanel.allowAdaptiveActions = val;
    }
  }
  public hasChoices(): boolean {
    const choices = this.getPropertyValueWithoutDefault("choices");
    return choices && choices.length > 0;
  }
  onColumnPropertyChanged(column: MatrixDropdownColumn, name: string, newValue: any): void {
    this.updateHasFooter();
    // Before the return below: the sort bar offers the columns without any row too.
    this.updateRecordsBar();
    if (!this.generatedVisibleRows) return;
    for (var i = 0; i < this.generatedVisibleRows.length; i++) {
      this.generatedVisibleRows[i].updateCellQuestionOnColumnChanged(
        column,
        name,
        newValue
      );
    }
    if (!!this.generatedTotalRow) {
      this.generatedTotalRow.updateCellQuestionOnColumnChanged(
        column,
        name,
        newValue
      );
    }
    this.onColumnsChanged();
    if (name == "isRequired") {
      this.resetRenderedTable();
    }
  }
  onColumnNestedPropertyChanged(column: MatrixDropdownColumn, name: string, nestedName: string, newValue: any): void {
    if (!this.generatedVisibleRows) return;
    for (var i = 0; i < this.generatedVisibleRows.length; i++) {
      const row = this.generatedVisibleRows[i];
      const q = row.getQuestionByColumn(column);
      if (!!q && !!q[name]) {
        q[name][nestedName] = newValue;
      }
    }
  }
  onColumnItemValuePropertyChanged(column: MatrixDropdownColumn, propertyName: string,
    obj: ItemValue, name: string, newValue: any, oldValue: any): void {
    if (!this.generatedVisibleRows) return;
    for (var i = 0; i < this.generatedVisibleRows.length; i++) {
      this.generatedVisibleRows[i].updateCellQuestionOnColumnItemValueChanged(
        column,
        propertyName,
        obj,
        name,
        newValue,
        oldValue
      );
    }
  }

  onShowInMultipleColumnsChanged(column: MatrixDropdownColumn): void {
    this.renderedTableHost.clearRowsAndReset();
  }
  onColumnVisibilityChanged(column: MatrixDropdownColumn): void {
    this.renderedTableHost.clearRowsAndReset();
    this.updateRecordsBar();
  }
  onColumnCellVisibilityChanged(column: MatrixDropdownColumn): void {
    if (this.isRunningCellsCondition) return;
    if (this.columnState.onColumnCellVisibilityChanged(column)) {
      this.resetRenderedTable(true);
    }
  }
  onColumnCellTypeChanged(column: MatrixDropdownColumn): void {
    this.renderedTableHost.clearRowsAndReset();
    this.updateRecordsBar();
  }
  getDesignRowContext(): IValueGetterContext {
    if (this.visibleRows && this.visibleRows.length > 0) return this.visibleRows[0].getValueGetterContext();
    if (!this.designRow) {
      this.designRow = this.createDesignRow();
    }
    return this.designRow?.getValueGetterContext();
  }
  // The row the column expressions are resolved against in design mode when the matrix has no rows.
  // It goes with the rows (clearGeneratedRows): a column change and dispose clear them.
  private designRow: MatrixDropdownRowModelBase;
  protected createDesignRow(): MatrixDropdownRowModelBase {
    return null;
  }
  private clearDesignRow(): void {
    if (!this.designRow) return;
    this.designRow.dispose();
    this.designRow = undefined;
  }
  public getRowTitleWidth(): string {
    return "";
  }
  public get hasFooter(): boolean {
    return this.getPropertyValue("hasFooter", false);
  }
  public getAddRowLocation(): string {
    return "default";
  }
  public getShowColumnsIfEmpty(): boolean {
    return false;
  }
  protected updateShowTable() {
    this.renderedTableHost.updateShowTable();
  }
  protected updateHasFooter() {
    this.setPropertyValue("hasFooter", this.hasTotal);
  }
  public get hasTotal(): boolean {
    for (var i = 0; i < this.columns.length; i++) {
      if (this.columns[i].hasTotal) return true;
    }
    return false;
  }
  getCellType(): string {
    return this.cellType;
  }
  getCustomCellType(column: MatrixDropdownColumn, row: MatrixDropdownRowModelBase, cellType: string): string {
    if (!this.survey) return cellType;
    var options = addRecordGetter({
      rowValue: row.value,
      row: row,
      column: column,
      columnName: column.name,
      cellType: cellType
    }, row);
    this.matrixCallbacks.matrixCellCreating(this, options);
    return options.cellType;
  }
  public getConditionJson(operator: string = null, path: string = null): any {
    if (!path) return super.getConditionJson(operator);
    let columnName = "";
    for (let i = path.length - 1; i >= 0; i--) {
      if (path[i] == ".") break;
      columnName = path[i] + columnName;
    }
    let question = undefined;
    let column = this.getColumnByName(columnName);
    if (!!column) {
      question = column.createCellQuestion(null);
    } else {
      if (this.detailPanelMode !== "none") {
        question = this.detailPanel.getQuestionByName(columnName);
      }
    }
    return !!question ? question.getConditionJson(operator) : null;
  }
  protected verifyValueCore(val: any, context: IVerifyDataContext): boolean {
    if (!super.verifyValueCore(val, context)) return false;
    if (!context.checks.reportUnknownProperties) return true;
    // Verification builds the rows without paging, as it always has; the page's rows are built already.
    // The allRows read is kept for its side effect: it builds the rows unless they are being generated.
    if (!this.isPagedByList)this.allRows;
    this.verifyRecordsUnknownKeys(val, context);
    // An unknown key inside a row is not a shape problem: a matrixdropdown still checks its rows.
    return true;
  }
  // A row edits an object, not a JSON value, when the survey is used as an object editor.
  protected getRecordUnknownKeys(index: number, recordValue: any, row: MatrixDropdownRowModelBase): Array<string> {
    if (!!recordValue && typeof recordValue.getType === "function") return [];
    return super.getRecordUnknownKeys(index, recordValue, row);
  }
  /* QuestionRecordsModel hooks of isRecordKeyUnknown, one rule for a row and a record without a row, as
     released: a key a column or a detail panel question stores under its value name - a comment key by
     the name in front of the suffix -, or a key with the totals suffix anywhere in it. */
  protected isRecordKeyOfType(key: string, row: QuestionRecordItem): boolean {
    if (!!this.getRecordTemplateQuestion(this.getRecordKeyValueName(key)) || key.indexOf(settings.matrix.totalsSuffix) > -1) return true;
    // A nesting panel's key of the detail panel.
    const level = this.getRecordKeyLevel();
    return !!level && level.getInner(key).length > 0;
  }
  protected getRecordKeyValueName(key: string): string {
    return Helpers.getNameOfCommentKey(key) ?? key;
  }
  // The segment of the row at a position in a location: the segment of the record it holds.
  private getRowDataSegment(position: number): string | number {
    const index = this.getRecordIndexAtRowPosition(position);
    return this.recordsSource["getRecordSegment"](index > -1 ? index : position);
  }
  // The rows, then the cells of the total row when it is generated, in every build mode.
  protected forEachNestedElementCore(visit: NestedElementVisit, build: NestedWalkBuild): boolean | void {
    if (super.forEachNestedElementCore(visit, build)) return true;
    const totalRow = this.generatedTotalRow;
    if (!totalRow) return;
    return totalRow.cells.some(cell => !!cell?.question && visit({ element: cell.question, role: "total", segment: undefined, location: "nested", visible: true }));
  }
  // "none": the generated rows; "rows": visibleRows; "all": allRows. visibleRows drops the rows rowsVisibleIf hides.
  protected forEachNestedWalkItem(build: NestedWalkBuild, func: NestedWalkItemVisit): boolean | void {
    const rows = build === "rows" ? this.visibleRows : (build === "all" ? this.allRows : this.generatedVisibleRows);
    if (!Array.isArray(rows)) return;
    const created = this.generatedVisibleRows;
    return rows.some((row, index) => func(row, rows === created ? index : created.indexOf(row), row.isVisible));
  }
  // The cells, then the detail panel; "all" creates the detail panel after the cells, as the verification always did.
  protected forEachNestedElementOfItem(item: NestedWalkItem, position: number, visible: boolean,
    build: NestedWalkBuild, visit: NestedElementVisit): boolean | void {
    const row = <MatrixDropdownRowModelBase>item;
    const segment = this.getRowDataSegment(position);
    if (row.cells.some(cell => !!cell?.question && visit({ element: cell.question, role: "cell", segment: segment, location: "nested", visible: visible }))) return true;
    if (build === "all") row.ensureDetailPanel();
    return !!row.detailPanel && visit({ element: row.detailPanel, role: "detail", segment: segment, location: "nested", visible: visible });
  }
  // A row has its detail panel after the panel was shown once; it renders it only while it shows it.
  protected isNestedElementShown(item: NestedWalkItem, info: INestedElementInfo): boolean {
    return super.isNestedElementShown(item, info) && (info.role !== "detail" || (<MatrixDropdownRowModelBase>item).isDetailPanelShowing);
  }
  protected clearIncorrectValuesInObjects(): void {
    if (!Array.isArray(this.visibleRows)) return;
    const rows = this.generatedVisibleRows;
    for (let i = 0; i < rows.length; i++) {
      rows[i].clearIncorrectValues(this.getRowRecordValue(i));
    }
  }
  // QuestionRecordsModel hook of updateRecordsExpressionFields: the cell questions of the expression columns.
  protected getRecordExpressionQuestions(): Array<QuestionExpressionModel> {
    return this.columns.map((column: MatrixDropdownColumn): Question => column.templateQuestion)
      .filter((q: Question): boolean => !!q && q.getType() === "expression") as Array<QuestionExpressionModel>;
  }
  // QuestionRecordsModel hook of clearHiddenAnswersWithoutObjects: the cell questions a column condition hides.
  protected getRecordConditionalInputs(): Array<Question> {
    return this.columns.filter((column: MatrixDropdownColumn): boolean => !!column.visibleIf).map((column: MatrixDropdownColumn): Question => column.templateQuestion);
  }
  /* QuestionRecordsModel hook: a temporary row for a record without one, built as a page builds a row
     (createRowForRecordCleanup: the cells raise onMatrixCellCreating and onMatrixCellCreated) with its
     detail panel. The row's own released clearIncorrectValues judges the record. */
  protected createRecordCleanupObject(index: number, record: any): IRecordCleanupObject {
    const row = this.createRowForRecordCleanup(index, record);
    if (!row) return undefined;
    this.onMatrixRowCreated(row);
    row.ensureDetailPanel();
    return {
      item: row,
      runCondition: (properties: HashTable<any>): void => { row.runCondition(properties, this.getRowsVisibleIfForRows(), true); },
      clearIncorrectValues: (): void => { row.clearIncorrectValues(Object.assign({}, this.getRecordCleanupCopy(row, false))); },
      validate: (): boolean => this.validateRecordObjectQuietly((context: ValidationContext): boolean => row.validate(context)),
      dispose: (): void => { row.dispose(); }
    };
  }
  protected createRowForRecordCleanup(index: number, record: any): MatrixDropdownRowModelBase {
    return undefined;
  }
  public localeChanged(): void {
    super.localeChanged();
    this.forEachNestedElement(info => info.element.localeChanged(), { build: "none", visibleOnly: false });
  }
  private runFuncForCellQuestions(func: (question: Question) => void): void {
    const rows = this.generatedVisibleRows;
    if (!!rows) {
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        if (row.isVisible) {
          for (let j = 0; j < row.cells.length; j++) {
            func(row.cells[j].question);
          }
        }
      }
    }
  }
  protected runItemsCondition(properties: HashTable<any>): void {
    this.runItemsConditionCore(properties);
  }
  /* firstRows (runRowsCondition): the first round walks these rows only; a total they change brings
     every row into the next round, as a cell may read {totalRow}. */
  private runItemsConditionCore(properties: HashTable<any>, firstRows?: Array<MatrixDropdownRowModelBase>): void {
    let counter = 0;
    let prevTotalValue;
    let isRowVisiblilityChanged = false;
    this.runConditionsForColumns(properties);
    do {
      prevTotalValue = Helpers.getUnbindValue(this.totalValue);
      isRowVisiblilityChanged = this.runCellsCondition(properties, counter === 0 ? firstRows : undefined) || isRowVisiblilityChanged;
      this.runTotalsCondition(properties);
      counter++;
    } while(
      !Helpers.isTwoValueEquals(prevTotalValue, this.totalValue) &&
      counter < 3
    );
    if (isRowVisiblilityChanged) {
      this.resetSurveyProgressTotal();
    }
    if (isRowVisiblilityChanged && this.isClearValueOnHidden) {
      this.clearInvisibleValuesInRows();
    }
    this.clearHiddenAnswersWithoutObjects(properties);
    this.updateVisibilityBasedOnRows();
  }
  protected runTriggersInObjects(name: string, value: any, keys: any): void {
    this.runFuncForCellQuestions((q: Question) => { if (q.canRunTriggers()) q.runTriggers(name, value, keys); });
  }
  public updateElementVisibility(): void {
    super.updateElementVisibility();
    const rows = this.generatedVisibleRows;
    if (!!rows) {
      rows.forEach(row => row.updateElementVisibility());
    }
    this.updateShowTable();
  }
  private isRunningCellsCondition: boolean;
  // The values the cells compute are not edits (runComputedWrites).
  // onlyRows: these rows instead of all of them (runRowsCondition, never under a view).
  protected runCellsCondition(properties: HashTable<any>, onlyRows?: Array<MatrixDropdownRowModelBase>): boolean {
    return this.runComputedWrites((): boolean => this.runCellsConditionCore(properties, onlyRows));
  }
  private runCellsConditionCore(properties: HashTable<any>, onlyRows?: Array<MatrixDropdownRowModelBase>): boolean {
    if (this.isDesignMode) return false;
    /* Under paging the records decide the page (rebuildStalePage): a record that became hidden or
       visible is a row visibility change even when it has no row, so the answers it hides are
       cleared. */
    const stalePage = this.rebuildStalePage(properties);
    if (stalePage.isRebuilt) return true;
    let isRowVisiblilityChanged = stalePage.isChanged;
    this.isRunningCellsCondition = true;
    try {
      // The records decide their visibility under paging (areRecordsDecidingVisibility).
      const isAlwaysVisible = this.areInvisibleElementsShowing || this.areRecordsDecidingVisibility;
      const rowsVisibleIf = this.getRowsVisibleIfForRows();
      const rows = onlyRows || this.generatedVisibleRows;
      if (!!rows) {
        for (var i = 0; i < rows.length; i++) {
          const prevVis = rows[i].isVisible;
          rows[i].runCondition(properties, rowsVisibleIf, isAlwaysVisible);
          if (prevVis !== rows[i].isVisible) {
            isRowVisiblilityChanged = true;
          }
        }
        if (!onlyRows) {
          this.onBuiltItemsWalked();
        }
      }
      if (this.columnState.checkColumnsVisibility()) {
        this.resetRenderedTable(true);
        this.resetSurveyProgressTotal();
      }
      this.columnState.checkColumnsRenderedRequired();
    } finally {
      this.isRunningCellsCondition = false;
    }
    this.updateRecordsVisibility();
    return isRowVisiblilityChanged;
  }
  /* The owner-visibility layer of the list: a record follows row.isVisible - the same flag
     visibleRows is built from - so that dataList.visibleCount and visibleRows.length agree. Nothing is
     created for it. */
  private updateRecordsVisibility(): void {
    const rows = this.generatedVisibleRows;
    if (!Array.isArray(rows)) return;
    this.setItemRecordsVisible(rows.length, (position: number): boolean => rows[position].isVisible);
  }
  // The rowsVisibleIf the rows run themselves: none while the records decide it (areRecordsDecidingVisibility).
  private getRowsVisibleIfForRows(): string {
    return this.areRecordsDecidingVisibility ? "" : this.getExpressionFromSurvey(this.getRecordVisibleIfPropertyName());
  }
  // The Dynamic Matrix overrides it: it does not apply columnsVisibleIf.
  protected runConditionsForColumns(properties: HashTable<any>): void {
    this.columnState.runColumnConditions(this.getExpressionFromSurvey("columnsVisibleIf"), properties);
  }
  // Created on first use, as renderedTableHost is.
  private columnStateValue: MatrixColumnStateEvaluator;
  private get columnState(): MatrixColumnStateEvaluator {
    if (!this.columnStateValue) {
      this.columnStateValue = new MatrixColumnStateEvaluator({
        getColumns: (): Array<MatrixDropdownColumn> => this.columns,
        getRows: (): Array<MatrixDropdownRowModelBase> => this.generatedVisibleRows,
        isDesignMode: (): boolean => this.isDesignMode,
        getColumnsVisibleIf: (): string => this.columnsVisibleIf
      });
    }
    return this.columnStateValue;
  }
  protected runTotalsCondition(properties: HashTable<any>): void {
    if (!this.generatedTotalRow) return;
    this.generatedTotalRow.runCondition(properties);
  }
  public IsMultiplyColumn(column: MatrixDropdownColumn): boolean {
    return column.isShowInMultipleColumns && !this.isMobile;
  }

  public locStrsChanged(changes?: ChangedKeys) {
    super.locStrsChanged(changes);
    var columns = this.columns;
    for (var i = 0; i < columns.length; i++) {
      columns[i].locStrsChanged(changes);
    }
    var rows = this.generatedVisibleRows;
    if (!rows) return;
    for (var i = 0; i < rows.length; i++) {
      rows[i].locStrsChanged(changes);
    }
    if (!!this.generatedTotalRow) {
      this.generatedTotalRow.locStrsChanged(changes);
    }
  }
  public randomSeedChanged(): void {
    const columns = this.columns;
    for (var i = 0; i < columns.length; i++) {
      columns[i].templateQuestion.randomSeedChanged();
    }
    const rows = this.generatedVisibleRows;
    if (!rows) return;
    for (var i = 0; i < rows.length; i++) {
      rows[i].randomSeedChanged();
    }
  }
  /**
   * Returns a matrix column with a given `name` or `null` if a column with this is not found.
   * @param columnName A column name.
   */
  public getColumnByName(columnName: string): MatrixDropdownColumn {
    for (var i = 0; i < this.columns.length; i++) {
      if (this.columns[i].name == columnName) return this.columns[i];
    }
    return null;
  }
  getColumnName(columnName: string): MatrixDropdownColumn {
    return this.getColumnByName(columnName);
  }
  public getColumnWidth(column: MatrixDropdownColumn): string {
    return column.minWidth ? column.minWidth : this.columnMinWidth ? this.columnMinWidth : (settings.matrix.columnWidthsByType[column.cellType]?.minWidth || "");
  }
  /**
   * Gets or sets choice items for Dropdown, Checkbox, and Radiogroup matrix cells. You can override this property for individual columns.
   *
   * This property accepts an array of objects with the following structure:
   *
   * ```js
   * {
   *   "value": any, // A value to be saved in survey results
   *   "text": string, // A display text. This property supports Markdown. When `text` is undefined, `value` is used.
   *   "customProperty": any // Any property that you find useful.
   * }
   * ```
   *
   * To enable Markdown support for the `text` property, implement Markdown-to-HTML conversion in the [onTextMarkdown](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#onTextMarkdown) event handler. For an example, refer to the following demo: [Convert Markdown to HTML with markdown-it](https://surveyjs.io/form-library/examples/edit-survey-questions-markdown/).
   *
   * If you add custom properties, refer to the following help topic to learn how to serialize them into JSON: [Add Custom Properties to Property Grid](https://surveyjs.io/survey-creator/documentation/property-grid#add-custom-properties-to-the-property-grid).
   *
   * If you need to specify only the `value` property, you can set the `choices` property to an array of primitive values, for example, `[ "item1", "item2", "item3" ]`. These values are both saved in survey results and used as display text.
   * @see cellType
   */
  public get choices(): Array<any> {
    return this.getItemValuesPropertyValue("choices");
  }
  public set choices(val: Array<any>) {
    this.setArrayPropertyValue("choices", val);
  }
  /**
   * A placeholder for Dropdown matrix cells.
   * @see cellType
   */
  @property ({ localizable: { defaultStr: true } }) placeholder: string;
  declare readonly locPlaceholder: LocalizableString;
  public get optionsCaption() { return this.placeholder; }
  public set optionsCaption(val: string) { this.placeholder = val; }
  /**
   * An error message displayed when users enter a duplicate value into a column that accepts only unique values (`isUnique` is set to `true` or `keyName` is specified).
   *
   * A default value for this property is taken from a [localization dictionary](https://github.com/surveyjs/survey-library/tree/01bd8abd0c574719956d4d579d48c8010cd389d4/packages/survey-core/src/localization). Refer to the following help topic for more information: [Localization & Globalization](https://surveyjs.io/form-library/documentation/localization).
   * @see useCaseSensitiveComparison
   */
  @property({ localizable: { defaultStr: true } }) keyDuplicationError: string;
  /**
   * A title template that applies when the survey is in [input-per-page mode](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#questionsOnPageMode).
   *
   * Default value: `"Row {rowIndex}"` for Dynamic Matrix | `"{rowTitle}"` for Multi-Select Matrix
   *
   * The template can contain the following placeholders:
   *
   * - `{rowIndex}` - A row index within the collection of all rows. Starts with 1.
   * - `{visibleRowIndex}` - A row index within the collection of visible rows. Starts with 1.
   * - `{rowName}` - A row name (the `value` property within objects in the [`rows`](#rows) array). Use this placeholder if you need to distinguish between matrix rows.
   * - `{rowTitle}` - A row title (the `text` property within objects in the `rows` array).
   * - `{row.columnname}` - The value of a cell in the same row.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/loop-and-merge/ (linkStyle))
   * @since 2.0.6
   */
  public get singleInputTitleTemplate(): string {
    return this.getLocStringText(this.locSingleInputTitleTemplate);
  }
  public set singleInputTitleTemplate(val: string) {
    this.setLocStringText(this.locSingleInputTitleTemplate, val);
  }
  get locSingleInputTitleTemplate(): LocalizableString {
    return this.getOrCreateLocStr("singleInputTitleTemplate", true, this.getSingleInputTitleTemplate(), (locStr: LocalizableString) => {
      locStr.owner = new MatrixSingleInputLocOwner(this);
    });
  }
  public getSingleInputTitleTemplate(): string { return ""; }
  public processSingleInputTitle(text: string, row: MatrixDropdownRowModelBase): string {
    if (!row) {
      row = this.getRowByQuestion(this.singleInputQuestion);
    }
    const textProcessor = row ? row.getTextProcessor() : this.textProcessor;
    if (textProcessor) {
      return textProcessor.processText(text, true);
    }
    return text;
  }
  protected createSingleInputBehavior(): QuestionSingleInputBehavior {
    return new MatrixDropdownBaseSingleInputBehavior(this);
  }
  public get storeOthersAsComment(): boolean {
    return !!this.survey ? this.choiceCallbacks.storeOthersAsComment : false;
  }
  public addColumn(name: string, title?: string): MatrixDropdownColumn {
    var column = new MatrixDropdownColumn(name, title, this);
    this.columns.push(column);
    return column;
  }
  private visibleRowsArray: Array<MatrixDropdownRowModelBase>;
  protected clearVisibleRows(): void {
    this.visibleRowsArray = null;
  }
  protected isColumnVisible(column: any): boolean {
    return column.isColumnVisible;
  }
  private generatingRowsScope = new Scope();
  private get isGeneratingRows(): boolean {
    return this.generatingRowsScope.isActive;
  }
  protected getVisibleRows(): Array<MatrixDropdownRowModelBase> {
    if (this.isUpdateLocked) return null;
    if (this.isGeneratingRows) return [];
    if (!!this.visibleRowsArray) return this.visibleRowsArray;
    this.generateVisibleRowsIfNeeded();
    this.visibleRowsArray = this.getVisibleFromGenerated(this.generatedVisibleRows);
    this.updateRowsVisibleIndexes();
    return this.visibleRowsArray;
  }
  public get allRows(): Array<MatrixDropdownRowModelBase> {
    if (this.isGeneratingRows) return [];
    this.generateVisibleRowsIfNeeded();
    return this.generatedVisibleRows;
  }
  private generateVisibleRowsIfNeeded(): void {
    if (!this.isUpdateLocked && !this.generatedVisibleRows) {
      /* The values new rows write - their defaults and expression results - are computed, and they
         only show the records a data source holds: they go with a record's next update, so showing a
         page sends nothing (runShowingRecords). */
      this.runComputedWrites((): void => {
        this.runShowingRecords((): void => this.generateVisibleRows());
      });
    }
  }
  // The one writer of a row's released visibleIndex field: the visible index of the whole view at a page position.
  private setRowVisibleIndex(row: MatrixDropdownRowModelBase, position: number): number {
    row.visibleIndex = this.getVisibleIndexAtPosition(position);
    return row.visibleIndex;
  }
  private generateVisibleRows(): void {
    this.generatingRowsScope.run((): void => {
      this.generatedVisibleRows = this.generateRows();
    });
    for (var i = 0; i < this.generatedVisibleRows.length; i++) {
      const row = this.generatedVisibleRows[i];
      this.setRowVisibleIndex(row, i);
      if (!this.isKeptRow(row)) {
        this.onMatrixRowCreated(row);
      }
    }
    if (this.data) {
      this.runCellsCondition(this.data.getFilteredProperties());
    }
    this.runTriggersOnFirstBuild((): Array<QuestionRecordItem> => this.generatedVisibleRows,
      (row: QuestionRecordItem, value: any): any => this.getRowValueCore(<MatrixDropdownRowModelBase>row, value), settings.expressionVariables.row);
    if (!!this.generatedVisibleRows) {
      this.updateValueOnRowsGeneration(this.generatedVisibleRows);
      this.updateIsAnswered();
    }
  }
  private getVisibleFromGenerated(rows: Array<MatrixDropdownRowModelBase>): Array<MatrixDropdownRowModelBase> {
    const res: Array<MatrixDropdownRowModelBase> = [];
    if (!rows) return res;
    rows.forEach(row => { if (row.isVisible) res.push(row); });
    return res.length === rows.length ? rows : res;
  }
  private updateValueOnRowsGeneration(rows: Array<MatrixDropdownRowModelBase>) {
    /* The rows were built from the value and usually hold it already. The two copies of the whole
       value are made only when a row has a value to write back: a matrix that pages builds one page
       on every visit, and the copies would cost the record count each time. */
    const changedRows: Array<MatrixDropdownRowModelBase> = [];
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      if (!row.editingObj && (this.isRowWrittenOnBuild(row) || this.isRecordChangedByRow(row, this.getRowRecordValue(i)))) {
        changedRows.push(row);
      }
    }
    const cleanedValue = this.getValueCleanedOnRowsGeneration();
    if (changedRows.length === 0 && cleanedValue === undefined) return;
    var oldValue = this.createNewValue(true);
    var newValue = cleanedValue !== undefined ? cleanedValue : this.createNewValue();
    for (var i = 0; i < changedRows.length; i++) {
      newValue = this.getNewValueOnRowChanged(changedRows[i], "", changedRows[i].value, false, newValue)
        .value;
    }
    if (this.isTwoValueEquals(oldValue, newValue)) return;
    this.writeRecords((): void => this.setOwnRecordsValue(newValue));
  }
  // A row whose build writes the value even when it holds nothing new (see the Dynamic Matrix).
  protected isRowWrittenOnBuild(row: MatrixDropdownRowModelBase): boolean {
    return false;
  }
  /* A copy of the value with the records the generated rows clean up cleaned, written together with
     the rows' own values; undefined when nothing is to clean (the default). */
  protected getValueCleanedOnRowsGeneration(): any {
    return undefined;
  }
  /* Would the row's value, merged into its record as a write merges it, change the record? A record
     may hold fields no column shows - the key of a data source - which the row neither holds nor
     writes: comparing the row's value with the whole record would take every such row for changed. */
  private isRecordChangedByRow(row: MatrixDropdownRowModelBase, record: any): boolean {
    const merged = Object.assign({}, record);
    this.mergeRowValue(merged, row, "", row.value, false);
    return !this.isTwoValueEquals(record || {}, merged);
  }
  public get totalValue(): any {
    if (!this.hasTotal || !this.visibleTotalRow) return {};
    return this.visibleTotalRow.value;
  }
  protected getVisibleTotalRow(): MatrixDropdownRowModelBase {
    if (this.isUpdateLocked) return null;
    if (this.hasTotal) {
      if (!this.generatedTotalRow) {
        this.generatedTotalRow = this.generateTotalRow();
        if (this.data) {
          this.runTotalsCondition({ survey: this.survey });
        }
      }
    } else {
      this.disposeTotalRow();
    }
    return this.generatedTotalRow;
  }
  public get visibleTotalRow(): MatrixDropdownRowModelBase {
    return this.getVisibleTotalRow();
  }
  public onSurveyLoad() {
    super.onSurveyLoad();
    this.updateColumnsIndexes(this.columns);
    this.clearGeneratedRows();
    this.disposeTotalRow();
    this.updateHasFooter();
    this.generateColumnsName();
    // The one hook every load ends with: the sort and the filter the JSON authored reach the list
    // here, once, whatever order their keys came in.
    this.flushAuthoredView();
  }
  private generateColumnsName(): void {
    this.columns.forEach(column => {
      if (!column.name || column.name === "") {
        column.name = this.generateNewName(this.columns, "question");
      }
    });
  }
  private generateNewName(elements: Array<any>, baseName: string): string {
    return (this.getSurvey() as SurveyModel).getNewGeneratedName(elements, baseName);
  }
  /**
   * Returns an object with row values. If a row has no answers, this method returns an empty object.
   * @param rowIndex A zero-based row index.
   * @see setRowValue
   */
  /* rowIndex is a CREATED position: the position in allRows/generatedVisibleRows; under paging a
     created position of the whole view (owner-hidden records included), and the stored record is
     read on the page and off it. A record a source that pages itself has not loaded reads null. */
  public getRowValue(rowIndex: number): any {
    if (rowIndex < 0 || !Array.isArray(this.visibleRows)) return null;
    if (this.isPagingActive) {
      const target = this.getRecordTargetAtCreatedIndex(rowIndex);
      return !target || target.isNotLoaded ? null : this.getStoredRecordValue(target.recordIndex);
    }
    var rows = this.generatedVisibleRows;
    if (rowIndex >= rows.length) return null;
    return this.unbindRowValue(this.getRowValueByIndexCore(rowIndex));
  }
  /* The seam for the record storage: matrix dynamic reads the record from its DataSourceRecordList,
     matrix dropdown keeps reading the object keyed by rowName. The unbinding and the range checks
     stay in getRowValue, so both paths keep its public contract. */
  protected getRowValueByIndexCore(index: number): any {
    return this.getRowValueCore(this.generatedVisibleRows[index], this.value);
  }
  // A copy, unless the value is a survey element edited in place (Creator): then it is the record itself.
  private unbindRowValue(rowValue: any): any {
    if (this.isValueSurveyElement(this.value)) return rowValue;
    return Helpers.getUnbindValue(rowValue);
  }
  /* The record as it is stored - never row.value, which assembles the cells and the detail questions
     only and would drop the fields without one (a key, server-only fields) - unbound as getRowValue
     returns it. null for no record. */
  private getStoredRecordValue(recordIndex: number): any {
    const record = recordIndex < 0 ? undefined : this.getListRecordAt(recordIndex);
    return this.unbindRowValue(record !== undefined ? record : null);
  }
  // The record of the row at a position in generatedVisibleRows: the row's own, without looking it up.
  private getRowRecordValue(position: number): any {
    return this.getStoredRecordValue(this.getRecordIndexAtRowPosition(position));
  }
  /* A row's cells are created in its constructor (onMatrixCellCreating), before the row has a position:
     the record it is built for is known only here. getItemData does not read it - the cells read their
     values through it, as released - only getItemRecord does. */
  private buildingRowRecordScope = new ValueScope<number>();
  private buildRowForRecord<T extends MatrixDropdownRowModelBase>(recordIndex: number, createRow: () => T): T {
    return this.buildingRowRecordScope.run(recordIndex, createRow);
  }
  // getItemData already gives the copy (unbindRowValue, which copyItemRecord is): a second one would only cost.
  protected getItemRecord(item: QuestionRecordItem): any {
    if (this.isRowBeingBuilt(item)) return this.getStoredRecordValue(this.buildingRowRecordScope.value);
    return this.getItemData(item);
  }
  protected getItemReadIndex(item: QuestionRecordItem): number {
    return this.isRowBeingBuilt(item) ? this.buildingRowRecordScope.value : super.getItemReadIndex(item);
  }
  /* The row the scope is for: in no position yet and never told a record. A row built before it in the
     same batch, a detached row and the total row are not it. */
  private isRowBeingBuilt(item: QuestionRecordItem): boolean {
    return this.buildingRowRecordScope.value !== undefined && this.getItemIndex(item) < 0 &&
      this.getBuiltRecordIndex(item) < 0 && !(item instanceof MatrixDropdownTotalRowModel);
  }
  // A row without a record reads null; a panel reads {}. Both as released.
  public getItemData(item: ISurveyData): any {
    const copy = this.getRecordCleanupCopy(item, this.getItemIndex(item) < 0);
    if (copy !== undefined) return this.unbindRowValue(copy);
    return this.getStoredRecordValue(this.getRecordIndexOf(item));
  }
  public checkIfValueInRowDuplicated(
    checkedRow: MatrixDropdownRowModelBase,
    cellQuestion: Question
  ): boolean {
    if (!this.generatedVisibleRows) return false;
    return this.checkRecordsUniqueness(true, [cellQuestion.name]).indexOf(checkedRow) > -1;
  }
  /**
   * Assigns values to a row.
   * @param rowIndex A zero-based row index.
   * @param rowValue An object with the following structure: `{ "column_name": columnValue, ... }`
   * @see getRowValue
   */
  /* rowIndex is a VISIBLE position: the position in visibleRows; under paging a visible position of
     the whole view. A record without a row - on another page - is written by value: the record that
     assigning rowValue to a row of it would write (mergeRecordFields over the questions of the
     columns), with no cell event (writeRecordWithoutItem). */
  public setRowValue(rowIndex: number, rowValue: any): any {
    if (rowIndex < 0) return null;
    const visRows = this.visibleRows;
    const target = this.resolveRecordTarget(rowIndex, visRows.length, (pos: number): QuestionRecordItem => visRows[pos]);
    if (!target) return null;
    if (!!target.item) {
      this.setRowValueCore(<MatrixDropdownRowModelBase>target.item, rowValue);
      return;
    }
    const keys = this.columns.map(column => column.templateQuestion).filter(question => !!question).map(question => question.getValueName());
    this.writeRecordWithoutItem(target, (record: any): void => { this.mergeRecordFields(record, keys, rowValue); });
  }
  // setRowValue assigned the row before the write: a refusal puts it back as well.
  private setRowValueCore(row: MatrixDropdownRowModelBase, rowValue: any): void {
    row.value = rowValue;
    this.writeItemValue(row, "", rowValue, false);
  }
  // The base has no rows of its own: its records source is empty.
  protected generateRows(): Array<MatrixDropdownRowModelBase> {
    return [];
  }
  // The rows of the records indexes names, in that order: createRow makes one, and it is told its record.
  protected createRowsForRecords<T extends MatrixDropdownRowModelBase>(indexes: Array<number>, createRow: (index: number) => T): Array<T> {
    return indexes.map((index: number): T => {
      const kept = !!this.keptRows ? <T>this.keptRows.get(index) : undefined;
      if (!!kept) return kept;
      const row = this.buildRowForRecord(index, (): T => createRow(index));
      this.setBuiltRecordIndex(row, index);
      return row;
    });
  }
  /* One row for one record that appeared after the rows were built: numbered with its record, so that
     what is kept under the record (a detail panel's paged question) finds it, put at position in the
     rows - the end when it is undefined - and announced. The list is not created. */
  protected addRowForRecord<T extends MatrixDropdownRowModelBase>(createRow: () => T, recordIndex: number, position?: number): T {
    const row = this.buildRowForRecord(recordIndex, createRow);
    this.setBuiltRecordIndex(row, recordIndex);
    if (position === undefined) {
      this.generatedVisibleRows.push(row);
    } else {
      this.generatedVisibleRows.splice(position, 0, row);
    }
    this.onMatrixRowCreated(row);
    return row;
  }
  protected generateTotalRow(): MatrixDropdownRowModelBase {
    return new MatrixDropdownTotalRowModel(this);
  }
  /* How a value holds the records is the subclass's: the Multi-Select Matrix keys them by row name, the
     Dynamic Matrix keeps an array. The base has no rows, so these are reached only through a row. */
  protected createNewValue(nullOnEmpty: boolean = false): any {
    return this.createValueCopy();
  }
  protected getRowValueCore(
    row: MatrixDropdownRowModelBase,
    questionValue: any,
    create: boolean = false
  ): any {
    return create ? {} : null;
  }
  protected getRowObj(row: MatrixDropdownRowModelBase): any {
    var obj = this.getRowValueCore(row, this.value);
    return !!obj && !!obj.getType ? obj : null;
  }
  protected getRowDisplayValue(
    keysAsText: boolean,
    row: MatrixDropdownRowModelBase,
    rowValue: any
  ): any {
    if (!rowValue) return rowValue;
    if (!!row.editingObj) return rowValue;
    // A nesting panel's object is formatted by the questions of the row's detail panel, or of the template.
    const level = this.getRecordKeyLevel(!!row.detailPanel ? row.detailPanel.elements : undefined);
    return this.formatRecordDisplayValue(keysAsText, rowValue,
      (key: string): Question => row.getQuestionByName(key) || this.getSharedQuestionByName(key, row), level);
  }
  /* The display values of a record: its row's cells format them, and a record without a row - off
     the page or never built - is formatted by its columns' template questions, so nothing is built
     for it. The record is formatted in place: the caller passes a copy it owns. */
  // A record without a row is formatted as its row would format it: the column, or a question that
  // shares the value name and stores the field.
  protected getRecordDisplayValue(keysAsText: boolean, row: MatrixDropdownRowModelBase, record: any, recordIndex: number): any {
    if (!!row) return this.getRowDisplayValue(keysAsText, row, record);
    return this.formatRecordWithoutObject(keysAsText, record, recordIndex);
  }
  public getPlainData(options: IPlainDataOptions = { includeEmpty: true }): IQuestionPlainData {
    var questionPlainData = super.getPlainData(options);
    if (!!questionPlainData) {
      questionPlainData.isNode = true;
      const prevData = Array.isArray(questionPlainData.data) ? [].concat(questionPlainData.data) : [];
      questionPlainData.data = this.isPagedByList ? this.getRecordsPlainData(options) :
        this.visibleRows.map((row: MatrixDropdownRowModelBase) => this.getRowPlainData(row, options));
      questionPlainData.data = questionPlainData.data.concat(prevData);
    }
    return questionPlainData;
  }
  private getRowPlainData(row: MatrixDropdownRowModelBase, options: IPlainDataOptions): any {
    return this.createRecordPlainData(row.dataName, row.text, row.value, this.getRowDisplayValue(false, row, row.value),
      row.cells.map((cell: MatrixDropdownCell) => cell.question.getPlainData(options)), row, options);
  }
  /* Under paging every visible record has an entry, in view order: a record on the page as its row
     gives it, a record without a row an entry of the same shape whose cell entries come from one cell
     question per column, built without a row and given the record's values in turn. Every entry is
     named by its record. A calculation reads the row, so a record without one gives none. */
  private getRecordsPlainData(options: IPlainDataOptions): Array<any> {
    const res: Array<any> = [];
    let cellQuestions: Array<{ column: MatrixDropdownColumn, question: Question }> = undefined;
    this.forEachViewRecord(true, (index: number, item: QuestionRecordItem): void => {
      const row = <MatrixDropdownRowModelBase>item;
      if (!!row) {
        /* Named by its record, as the records without a row are: a row's own name counts its creation, and
           the paged rows are rebuilt on every page move, so a creation counter means nothing here. */
        const entry = this.getRowPlainData(row, options);
        entry.name = this.getRecordDataName(index);
        res.push(entry);
        return;
      }
      if (!cellQuestions) {
        cellQuestions = this.columns.map((column: MatrixDropdownColumn) => ({ column: column, question: column.createCellQuestion(null) }));
      }
      const value = this.getUnbindValue(this.getListRecordAt(index)) || {};
      const visibleIndex = this.dataList.getGlobalVisibleIndex(index);
      const rowTitle = this.getRecordAccessibilityTitle(index, visibleIndex);
      res.push(this.createRecordPlainData(this.getRecordDataName(index), this.getRecordText(index, visibleIndex), value,
        this.getRecordDisplayValue(false, undefined, this.getUnbindValue(value), index),
        cellQuestions.map((cell) => {
          const q = cell.question;
          q.locTitle.onGetTextCallback = (): string => this.getCellAriaLabel({}, cell.column, rowTitle);
          q.value = value[q.getValueName()];
          q.comment = value[Helpers.getCommentKey(q.getValueName())];
          const res = q.getPlainData(options);
          // The cell question is disposed below: a record without a row gives no question for its cells.
          if (!!res) delete res.getQuestion;
          return res;
        }), undefined, options));
    });
    (cellQuestions || []).forEach(cell => cell.question.dispose());
    return res;
  }
  // What a row of a record would answer as dataName, text and accessibility text: the matrix's own
  // names for its records (the dynamic matrix numbers them, the Multi-Select Matrix uses its rows).
  protected getRecordDataName(index: number): string {
    return undefined;
  }
  protected getRecordText(index: number, visibleIndex: number): string {
    return undefined;
  }
  protected getRecordAccessibilityTitle(index: number, visibleIndex: number): string {
    return undefined;
  }
  public addConditionObjectsByContext(objects: Array<IConditionObject>, context: any): void {
    let rowElements: Array<any> = [].concat(this.columns);
    if (this.detailPanelMode !== "none") {
      rowElements = rowElements.concat(this.detailPanel.questions);
    }
    const hasColumnContext = !!context && rowElements.indexOf(context) > -1;
    const hasContext = context === true || hasColumnContext;
    const rowsIndeces = this.getConditionObjectsRowIndeces();
    if (hasContext) {
      rowsIndeces.push(-1);
    }
    // a detail question inside a nesting panel is stored under its keys in the row ({row.address.zip})
    const keyPrefixes = rowElements.map(el => el.isQuestion ? this.getConditionObjectsKeyPrefix(el, this.detailPanel) : "");
    const ownName = this.getConditionObjectsPrefixName();
    for (var i = 0; i < rowsIndeces.length; i++) {
      const index = rowsIndeces[i];
      const rowName = index > -1 ? this.getConditionObjectRowName(index) : "row";
      if (!rowName) continue;
      const rowTitle = index > -1 ? this.getConditionObjectRowText(index) : "row";
      const hasQuestionPrefix = index > -1 || context === true;
      const dot = hasQuestionPrefix && index === -1 ? "." : "";
      const prefixName = (hasQuestionPrefix ? ownName : "") + dot + rowName + ".";
      const prefixTitle = (hasQuestionPrefix ? this.processedTitle : "") + dot + rowTitle + ".";
      for (var j = 0; j < rowElements.length; j++) {
        const rowElement = rowElements[j];
        if (index === -1 && context === rowElement) continue;
        const obj: IConditionObject = {
          name: prefixName + keyPrefixes[j] + rowElement.name,
          text: prefixTitle + rowElement.fullTitle,
          question: this
        };

        if (index === -1 && context === true) {
          obj.context = this;
        } else {
          if (hasColumnContext && prefixName.startsWith("row.")) {
            obj.context = context;
          }
        }
        objects.push(obj);
      }
    }
  }
  public onHidingContent(): void {
    super.onHidingContent();
    if (!this.generatedVisibleRows) return;
    const questions: Question[] = [];
    this.collectNestedQuestions(questions, true);
    questions.forEach(q => q.onHidingContent());
  }
  // The questions of the generated rows, the total row included; nothing is built.
  protected getIsReadyNestedQuestions(): Array<Question> {
    if (!this.generatedVisibleRows) return [];
    const res = new Array<Question>();
    this.forEachNestedElement(info => {
      getNestedElementQuestions(info).forEach(q => q.addNestedQuestion(res, false, true, false));
    }, { build: "none", visibleOnly: false });
    return res;
  }
  protected getConditionObjectRowName(index: number): string {
    return "";
  }
  protected getConditionObjectRowText(index: number): string {
    return this.getConditionObjectRowName(index);
  }
  protected getConditionObjectsRowIndeces(): Array<number> {
    return [];
  }
  // QuestionRecordsModel hooks of getProgressInfo.
  protected prepareProgressObjects(): void {
    this.getIsRequireToGenerateRows() && this.generateVisibleRowsIfNeeded();
  }
  protected getProgressInfoOfObjects(): IProgressInfo {
    return SurveyElement.getProgressInfoByElements(this.getCellQuestions(), this.isRequired);
  }
  protected updateProgressInfoByRecord(res: IProgressInfo, record: any): void {
    this.updateProgressInfoByRow(res, record);
  }
  protected getProgressInfoWithoutObjects(): IProgressInfo {
    const res = Base.createProgressInfo();
    this.updateProgressInfoByValues(res);
    if (res.requiredQuestionCount === 0 && this.isRequired) {
      res.requiredQuestionCount = 1;
      res.requiredAnsweredQuestionCount = !this.isEmpty() ? 1 : 0;
    }
    return res;
  }
  protected getIsRequireToGenerateRows(): boolean {
    return !!this.rowsVisibleIf;
  }
  /* Before the rows exist the records count, read through the own source, which decides the answer's
     shape. A remote source counts its window, through the list: the records the matrix has not read
     say nothing about how far the respondent has got with the ones in front of them. A record the
     storage does not hold (a padded row of the Dynamic Matrix) counts as unanswered: the default row
     value counts only once a row shows it. */
  protected updateProgressInfoByValues(res: IProgressInfo): void {
    const count = this.loadedRecordCount;
    for (let i = 0; i < count; i++) {
      this.updateProgressInfoByRow(res, this.getListRecordAt(i, {}) || {});
    }
  }
  // A record is counted by its columns: the value is under the column's valueName, else the column name.
  protected updateProgressInfoByRow(res: IProgressInfo, rowValue: any): void {
    this.addRecordProgress(res, rowValue, this.columns, (col: MatrixDropdownColumn): Question => col.templateQuestion,
      (col: MatrixDropdownColumn): string => col.sortField, (col: MatrixDropdownColumn): boolean => col.isRequired);
  }
  private getCellQuestions(): Array<Question> {
    const res: Array<Question> = [];
    this.runFuncForCellQuestions((q: Question) => { res.push(q); });
    return res;
  }

  protected onBeforeValueChanged(val: any) { }
  /* Inside the list side of the assignment (see QuestionRecordsModel.setQuestionValue), before it
     closes. A write the matrix makes itself does not change the row count. The rows take their
     records once the pair is closed (QuestionRecordsModel.onRecordsValueAssigned). */
  protected onRecordsValueStored(): void {
    if (!this.isWritingRecords) {
      this.onBeforeValueChanged(this.value);
    }
    this.updateIsAnswered();
  }
  // The QuestionRecordsModel hooks in matrix terms.
  // The columns first: a key they share with the detail panel is the column's field.
  protected getRecordTemplateQuestions(): Array<Question> {
    const res = new Array<Question>();
    this.columns.forEach(column => {
      if (!!column.templateQuestion) {
        res.push(column.templateQuestion);
      }
    });
    const template = this.getRecordSortTemplate();
    // A question inside a nesting panel of the detail panel stores a key of the panel's object, no field of the row.
    return !!template ? res.concat(this.getRecordTemplateFieldQuestions(template)) : res;
  }
  // A filterable column is one field, described by the column itself: its title and its opt-out are
  // the column's, not the cell question's. A cell whose value is a record of its own - a composite
  // question registered as a cell type - is not a field: its children are, and they are collected
  // by the same rule a Dynamic Panel template is walked by. collectFilterFields starts from the
  // cell question, so it names them under getValueName() - the key the cell writes, which is what
  // column.sortField reports and is not the column name when the column is bound through valueName.
  // The detail panel's questions follow the columns: their values are in the row record too, and the
  // sort bar offers them (getRecordSortTemplate). A key a column has stays the column's, as in
  // getFields; an expression is no field, as it is no sort field (isDetailExpression).
  public getFilterFields(): Array<IDataSourceFilterField> {
    const res = new Array<IDataSourceFilterField>();
    this.columns.forEach((column: MatrixDropdownColumn): void => {
      const field = column.getFilterField();
      if (!!field) {
        res.push(field);
        return;
      }
      collectFilterFields(res, column.templateQuestion, "", column.visible);
    });
    const template = this.getRecordSortTemplate();
    this.getDetailFilterQuestions().forEach((q: Question): void => { collectFilterFields(res, q, "", isVisibleInTemplate(q, template)); });
    return res;
  }
  // A column by its name or the key its cells write, a child of a column's record by its path, or a path
  // into a key the filter cannot filter by (see isRecordFieldName). The walk of the
  // cell question adds the key its cells write (column.sortField). The detail panel's questions are
  // taken the way a Dynamic Panel takes its template's.
  public hasRecordField(name: string): boolean {
    const keys: IFilterRecordKeys = { keys: [], excluded: [] };
    this.columns.forEach((column: MatrixDropdownColumn): void => {
      addFilterRecordKey(keys, column.name, isFilterRecordKeyExcluded(column.templateQuestion));
      collectFilterRecordKeys(keys, column.templateQuestion, "");
    });
    this.getDetailFilterQuestions().forEach((q: Question): void => {
      addFilterRecordKey(keys, q.name, isFilterRecordKeyExcluded(q));
      collectFilterRecordKeys(keys, q, "");
    });
    return isRecordFieldName(name, keys);
  }
  // The detail panel's questions whose key no column has, without the expressions and the questions inside a
  // nesting panel (getRecordTemplateFieldQuestions): hasRecordField must not take a key getFilterFields does not
  // offer, or a control's fields entry for it is lost.
  private getDetailFilterQuestions(): Array<Question> {
    const template = this.getRecordSortTemplate();
    if (!template) return [];
    const columnKeys = new Array<string>();
    this.columns.forEach((column: MatrixDropdownColumn): void => {
      columnKeys.push(column.name);
      if (!!column.templateQuestion) {
        columnKeys.push(column.templateQuestion.getValueName());
      }
    });
    return this.getRecordTemplateFieldQuestions(template).filter((q: Question): boolean => columnKeys.indexOf(q.getValueName()) < 0 && !this.isDetailExpression(q));
  }
  protected refreshRenderedPage(): void {
    this.resetRenderedTable();
  }
  // The cells' conditions and the totals, which a write to the survey would have re-run.
  protected runRemoteWriteConditions(): void {
    if (!this.generatedVisibleRows) return;
    const properties = this.getDataFilteredProperties();
    this.runCellsCondition(properties);
    if (this.hasTotal) {
      this.runTotalsCondition(properties);
    }
  }
  protected areObjectsBuilt(): boolean {
    return Array.isArray(this.generatedVisibleRows);
  }
  protected validateBuiltPageObjects(context: ValidationContext): boolean {
    return this.validateRowObjects(context);
  }
  protected getRecordItemVariableName(): string {
    return settings.expressionVariables.row;
  }
  protected createRecordItemContext(item: QuestionRecordItem): IValueGetterContext {
    return new MatrixRowGetterContext(<any>item);
  }
  // Unique column values compare as useCaseSensitiveComparison says, on the page and off it.
  protected isRecordUniquenessCaseSensitive(): boolean {
    return this.useCaseSensitiveComparison;
  }
  protected getRecordVisibleIfPropertyName(): string {
    return "rowsVisibleIf";
  }
  /* The rows define the records, and the base matrix has none: a rows source over no rows, which holds
     no record and has no insert, remove or move. The Multi-Select Matrix returns a rows source over its
     rows, and the Dynamic Matrix an array source. */
  protected createRecordsSource(): LocalDataSource {
    return new RowsDataSource((): Array<ItemValue> => [], (): any => undefined, (): void => { });
  }
  /* A full rebuild: the rows are re-created for the records the view now holds. It costs the
     per-row state - open detail panels, row errors, cell question state, row ids - and fires the
     row-creation callbacks again, except for a rebuild for a record shown or hidden: it keeps the rows
     of the records that stay on the page, with their state (getRowsToKeep), and creates and announces
     only the others. It is the same path a remote page change takes, so there is one.
     The rows' side of a list change, see QuestionRecordsModel.onDataListChanged. */
  protected rebuildFromDataList(isPageMove: boolean): void {
    if (this.isEditingObjectValue) return;
    const hasRows = !!this.generatedVisibleRows;
    if (hasRows) {
      this.decideRecordsVisibility();
    }
    /* One reset, in onRowsChanged, once the new rows exist: a reset before getVisibleRows too would let
       an onRenderedTableResetCallback that reads renderedTable build a table the second reset drops. */
    if (hasRows) {
      this.keptRows = this.getRowsToKeep();
      try {
        this.clearGeneratedRows();
        this.getVisibleRows();
      } finally {
        this.disposeKeptRowsLeftOut();
      }
      this.onRowsChanged();
    }
    /* The totals are the totals of the rows that exist, so a view change recalculates them - and a
       total needs the rows even when nothing has asked for them yet. */
    if (this.hasTotal) {
      if (!hasRows) {
        this.getVisibleRows();
      }
      this.runTotalsCondition(this.getDataFilteredProperties());
    }
  }
  /* The rows a rebuild for a record shown or hidden keeps (getKeepItemsReason), by the record each one was
     built for: the rows of the records that stay on the page, as the rows stay without paging. An
     assignment from outside rebuilds them, as the rows without paging are rebuilt for any count but one
     more record (onBeforeValueChanged). The rebuild disposes the others, builds rows for the new records
     only, and announces only those (onMatrixRowCreated). */
  private keptRows: Map<number, MatrixDropdownRowModelBase>;
  private getRowsToKeep(): Map<number, MatrixDropdownRowModelBase> {
    if (this.getKeepItemsReason() !== "visibility" || this.isEditingObjectValue) return undefined;
    const onPage = new Set<number>(this.getRecordIndexesForRows());
    const res = new Map<number, MatrixDropdownRowModelBase>();
    this.generatedVisibleRows.forEach((row: MatrixDropdownRowModelBase): void => {
      const recordIndex = this.getBuiltRecordIndex(row);
      if (recordIndex > -1 && onPage.has(recordIndex) && !res.has(recordIndex)) {
        res.set(recordIndex, row);
      }
    });
    return res.size > 0 ? res : undefined;
  }
  private isKeptRow(row: MatrixDropdownRowModelBase): boolean {
    return !!this.keptRows && this.keptRows.get(this.getBuiltRecordIndex(row)) === row;
  }
  // A kept row the rebuild did not take back - it builds no rows under beginUpdate - leaves as a replaced row does (clearGeneratedRows).
  private disposeKeptRowsLeftOut(): void {
    const kept = this.keptRows;
    this.keptRows = undefined;
    if (!kept) return;
    const taken = new Set<MatrixDropdownRowModelBase>(this.generatedVisibleRows || []);
    const left: Array<MatrixDropdownRowModelBase> = [];
    kept.forEach((row: MatrixDropdownRowModelBase): void => {
      if (!taken.has(row)) {
        left.push(row);
      }
    });
    if (left.length === 0) return;
    this.keepDetailPanelPageStates(left);
    left.forEach((row: MatrixDropdownRowModelBase): void => { this.disposeRow(row); });
  }
  /* The rows follow a view change by rebinding (rebindItems), for the changes the Dynamic Matrix allows
     it for (getRebindRecordIndexes), the way a row move keeps them (followRecordMove). The rendered table
     keeps its rows and builds their actions and its header again; it is reset when a row's actions
     change - a sort adds or removes the drag handle, lockedRowCount locks another record - or a row is
     hidden or shown. Without a reset onRenderedTableResetCallback does not fire;
     visibleRowsChangedCallback fires once, as for a rebuild. */
  protected rebindRows(indexes: Array<number>, getRecord: (recordIndex: number) => any): void {
    this.rebindItems(this.generatedVisibleRows, indexes, getRecord,
      (row: MatrixDropdownRowModelBase, position: number): void => { this.setRowVisibleIndex(row, position); });
    this.clearVisibleRows();
    if (this.data) {
      this.runCellsCondition(this.data.getFilteredProperties());
    }
    this.renderedTableHost.updateAfterRowsRebound();
    this.updateVisibilityBasedOnRows();
    this.fireCallback(this.visibleRowsChangedCallback);
    this.updateRowsVisibleIndexes();
    this.resetSurveyProgressTotal();
    this.updateIsAnswered();
    if (this.hasTotal) {
      this.runTotalsCondition(this.getDataFilteredProperties());
    }
  }
  /* The renderers show a pager under the table while the matrix has more than one page: never in design
     mode or in single-input mode, which do not page. pageCount is the synced property, so a change of it
     re-renders the question. */
  public get showPager(): boolean {
    return this.pageCount > 1;
  }
  protected onPageSizeAssigned(): void {
    this.resetRenderedTable();
    this.updateVisibilityBasedOnRows();
  }
  supportAutoAdvance(): boolean {
    var rows = this.generatedVisibleRows;
    if (!rows) rows = this.visibleRows;
    if (!rows) return true;
    for (var i = 0; i < rows.length; i++) {
      if (!rows[i].isVisible) continue;
      var cells = rows[i].cells;
      if (!cells) continue;
      for (var colIndex = 0; colIndex < cells.length; colIndex++) {
        var question = cells[colIndex].question;
        if (
          question &&
          (!question.supportAutoAdvance() || question.isEmpty())
        )
          return false;
      }
    }
    return true;
  }
  protected getIsAnswered(): boolean {
    return super.getIsAnswered() && this.isEveryCellAnswered();
  }
  private isEveryCellAnswered(): boolean {
    var rows = this.generatedVisibleRows;
    if (!rows) return false;
    for (var i = 0; i < rows.length; i++) {
      if (!rows[i].isVisible) continue;
      var cells = rows[i].cells;
      if (!cells) continue;
      for (var colIndex = 0; colIndex < cells.length; colIndex++) {
        if (!cells[colIndex]) continue;
        var question = cells[colIndex].question;
        if (question && question.isVisible && !question.isAnswered) return false;
      }
    }
    return true;
  }
  // Off the page: the edited records, the pages isEveryPageValidated asks for, and a duplicate pair
  // both of whose records have no row. Either moves to the page that holds the error.
  // QuestionRecordsModel hook of validateElementCore.
  protected validateRecordObjectsOfPage(context: ValidationContext): boolean {
    return this.validateRowObjects(context);
  }
  // The rows that exist and the duplicates they take part in: what a page of a matrix that pages is
  // validated by before the respondent leaves it.
  protected validateRowObjects(context: ValidationContext): boolean {
    const rowsValidation = this.validateRows(context);
    const isDuplicated = this.isValueDuplicated(context);
    return rowsValidation && !isDuplicated;
  }
  // The rows rowsVisibleIf hides are never validated.
  protected isItemVisible(item: QuestionRecordItem): boolean {
    return (<MatrixDropdownRowModelBase>item).isVisible;
  }
  private validateRows(context: ValidationContext): boolean {
    let rows = this.generatedVisibleRows;
    if (!rows) {
      rows = this.visibleRows;
    }
    var res = true;
    context.isSingleDetailPanel = this.detailPanelMode === "underRowSingle";
    this.validateRecordObjects(context, (): void => {
      for (var i = 0; i < rows.length; i++) {
        if (rows[i].isVisible) {
          res = rows[i].validate(context) && res;
        }
      }
    });
    return res;
  }
  /* The duplicates are marked once the rows exist; every duplicate cell is an error of the validation.
     A value-change validation marks a detail panel question without opening its panel. */
  private isValueDuplicated(context: ValidationContext): boolean {
    if (!this.generatedVisibleRows) return false;
    return this.keepsDetailPanelsClosedScope.run(context.isOnValueChanged || context.isOnValueChanging, (): boolean =>
      this.checkRecordsUniqueness(context.fireCallback, undefined, (question: Question): void => context.setErrorElement(question)).length > 0);
  }
  // On while a value-change validation checks the duplicates. Off by default: onRowChanged opens the panel.
  private keepsDetailPanelsClosedScope: ValueScope<boolean> = new ValueScope<boolean>(false);
  // The isUnique columns in column order, then the key: the order decides which question gets the focus.
  protected getUniqueColumnsNames(): Array<string> {
    const res = new Array<string>();
    for (let i = 0; i < this.columns.length; i++) {
      if (this.columns[i].isUnique) {
        res.push(this.columns[i].name);
      }
    }
    super.getUniqueColumnsNames().forEach((name: string): void => {
      if (res.indexOf(name) < 0) res.push(name);
    });
    return res;
  }
  protected getDuplicationErrorText(): string {
    return this.keyDuplicationError;
  }
  /* A unique field is a column name: the cell, or the detail panel question of that name. A unique
     column in the detail panel opens the panel to show the error; during a value-change validation the
     panel is only created, so the error still lands. */
  protected getUniquenessQuestion(item: QuestionRecordItem, field: string, isShowingError: boolean): Question {
    const row = <MatrixDropdownRowModelBase>item;
    if (isShowingError && !!this.detailPanelValue?.getQuestionByName(field)) {
      if (this.keepsDetailPanelsClosedScope.value) {
        row.ensureDetailPanel();
      } else {
        row.showDetailPanel();
      }
    }
    return row.getQuestionByName(field);
  }
  // The value a duplicate kept out of the editing object goes there once the cell has no error left.
  protected onDuplicationErrorRemoved(item: QuestionRecordItem, question: Question): void {
    const row = <MatrixDropdownRowModelBase>item;
    if (question.errors.length === 0 && !!row.editingObj) {
      (<any>row.editingObj)[question.getValueName()] = question.value;
    }
  }
  public getFirstQuestionToFocus(withError: boolean): Question {
    return this.getFirstNestedQuestionToFocus(withError);
  }
  // The rows that exist, hidden ones included; nothing is built. A row built later reads the state then.
  protected onReadOnlyChanged() {
    super.onReadOnlyChanged();
    const rows = this.generatedVisibleRows;
    if (!rows) return;
    rows.forEach(row => row.onQuestionReadOnlyChanged());
  }

  //IMatrixDropdownData
  public createQuestion(
    row: MatrixDropdownRowModelBase,
    column: MatrixDropdownColumn
  ): Question {
    return this.createQuestionCore(row, column);
  }
  protected createQuestionCore(
    row: MatrixDropdownRowModelBase,
    column: MatrixDropdownColumn
  ): Question {
    var question = column.createCellQuestion(row);
    // A temporary row of the records clean-up: a question it does not judge stays loading, so it sends no request.
    if (this.isRecordCleanupBuilding && this.isRecordCleanupSkipped(column.templateQuestion))question.startLoadingFromJson();
    question.setSurveyImpl(row);
    question.setParentQuestion(this);
    question.inMatrixMode = true;
    return question;
  }
  protected canRunRowsCondition(): boolean {
    return !!this.data && !this.isDesignMode;
  }
  /* The walk of the rows a count change built, before the store: the new rows' cells, and what follows
     from them as after a full walk - totals, column visibility, the answers they hide - so the store's
     handlers read them up to date. */
  protected runRowsCondition(rows: Array<MatrixDropdownRowModelBase>): void {
    if (rows.length === 0 || !this.canRunRowsCondition()) return;
    this.runItemsConditionCore(this.getDataFilteredProperties(), rows);
  }
  protected deleteRowValue(
    newValue: any,
    row: MatrixDropdownRowModelBase
  ): any {
    return newValue;
  }
  private anyValueChangedScope: Scope = new Scope();
  /* The rows and the totals follow the change. A matrix does not re-validate its own validators when
     another value changes (Question.onAnyValueChanged): it never has. */
  onAnyValueChanged(name: string, questionName: string, question?: IQuestion): void {
    if (this.isUpdateLocked || this.anyValueChangedScope.isActive) return;
    this.anyValueChangedScope.run((): void => {
      this.onAnyValueChangedInItems(name, questionName, question);
      // The total row is outside the record walk. It is created with the rows: before them there is
      // nothing for it to total.
      const totalRow = this.areObjectsBuilt() ? this.visibleTotalRow : null;
      if (!!totalRow) {
        totalRow.onAnyValueChanged(name, questionName, question);
      }
    });
  }
  protected isObject(value: any) {
    return value !== null && typeof value === "object";
  }
  private getOnCellValueChangedOptions(
    row: MatrixDropdownRowModelBase,
    columnName: string,
    rowValue: any
  ): any {
    const getQuestion = (colName: any) => {
      return row.getQuestionByName(colName);
    };
    return addRecordGetter({
      row: row,
      columnName: columnName,
      rowValue: rowValue,
      value: !!rowValue ? rowValue[columnName] : null,
      getCellQuestion: getQuestion,
      cellQuestion: row.getQuestionByName(columnName),
      column: this.getColumnByName(columnName)
    }, row);
  }
  protected onCellValueChanged(row: MatrixDropdownRowModelBase, columnName: string, rowValue: any, oldCellValue?: any): void {
    if (!this.survey) return;
    var options = this.getOnCellValueChangedOptions(row, columnName, rowValue);
    options.oldValue = oldCellValue;
    this.matrixCallbacks.matrixCellValueChanged(this, options);
  }
  validateCell(row: MatrixDropdownRowModelBase, columnName: string, rowValue: any): SurveyError {
    if (!this.survey) return;
    var options = this.getOnCellValueChangedOptions(row, columnName, rowValue);
    return this.matrixCallbacks.matrixCellValidate(this, options);
  }
  get isValidateOnValueChanging(): boolean {
    return !!this.survey ? this.validationCallbacks.isValidateOnValueChanging : false;
  }
  // An empty matrix, the property grid's and a plain one before its rows exist; before the rows of a view or a page exist the records answer.
  protected isValueFilteredData(): boolean {
    if (this.isEmpty() || this.isEditingSurveyElement) return true;
    return !this.isPagedByList && !this.areObjectsBuilt() && !this.hasRecordView;
  }
  // A visible row with an answer gives its filteredValue, what its questions hold; a record without a row what is stored, unless it is empty.
  protected addFilteredRecordValue(index: number, item: QuestionRecordItem, add: (value: any) => void): void {
    const row = <MatrixDropdownRowModelBase>item;
    if (!!row) {
      if (row.isVisible && !row.isEmpty) add(row.filteredValue);
      return;
    }
    const record = this.getListRecordAt(index);
    if (!this.isValueEmpty(record)) add(record);
  }
  onRowChanging(
    row: MatrixDropdownRowModelBase,
    columnName: string,
    rowValue: any
  ): any {
    if (!this.survey && !this.cellValueChangingCallback) return !!rowValue ? rowValue[columnName] : null;
    var options = this.getOnCellValueChangedOptions(row, columnName, rowValue);
    var oldRowValue = this.getRowValueCore(row, this.createNewValue(), true);
    options.oldValue = !!oldRowValue ? oldRowValue[columnName] : null;
    if (!!this.cellValueChangingCallback) {
      options.value = this.cellValueChangingCallback(row, columnName, options.value, options.oldValue);
    }
    if (!!this.survey) {
      this.matrixCallbacks.matrixCellValueChanging(this, options);
    }
    return options.value;
  }
  // The cell value a write stores: newRowValue is the whole proposed row.
  protected getItemWriteFieldValue(columnName: string, newRowValue: any, isDeletingValue: boolean): any {
    return !!newRowValue && !isDeletingValue ? newRowValue[columnName] : undefined;
  }
  /* A cell write goes into a live row object (Creator's property grid), the whole value edited in place
     (isEditingObjectValue), or the record the row holds - the list write. The cell-changed event and the
     unique-column check follow a write that changed something. */
  protected writeItemRecordValue(item: QuestionRecordItem, position: number, columnName: string, newRowValue: any, isDeletingValue: boolean): void {
    const row = <MatrixDropdownRowModelBase>item;
    var rowObj = !!columnName ? this.getRowObj(row) : null;
    if (!!rowObj) {
      var oldCellValue = rowObj[columnName];
      var columnValue = null;
      if (!!newRowValue && !isDeletingValue) {
        columnValue = newRowValue[columnName];
      }
      this.writeRecords((): void => Serializer.setObjPropertyValue(rowObj, columnName, columnValue));
      this.onCellValueChanged(row, columnName, rowObj, oldCellValue);
    } else {
      const res = this.isEditingObjectValue ? this.updateRowValueInWholeValue(row, columnName, newRowValue, isDeletingValue) :
        this.writeItemRecord(row, position, columnName, newRowValue, isDeletingValue);
      // Nothing changed: the unique-column check is skipped as well, exactly as before.
      if (!res) return;
      if (columnName) {
        this.onCellValueChanged(row, columnName, res.record, res.oldValue);
      }
    }
    if (this.getUniqueColumnsNames().indexOf(columnName) > -1) {
      this.checkRecordsUniqueness(!!rowObj, [columnName]);
    }
  }
  // A row write merges the whole proposed row into the record (mergeRowValue).
  protected mergeItemWrite(record: any, item: QuestionRecordItem, columnName: string, newRowValue: any, isDeletingValue: boolean): void {
    this.mergeRowValue(record, <MatrixDropdownRowModelBase>item, columnName, newRowValue, isDeletingValue);
  }
  /* The cell write of a value that is edited in place (isEditingObjectValue): the whole value is
     composed and assigned, and the list is not involved. */
  protected updateRowValueInWholeValue(row: MatrixDropdownRowModelBase, columnName: string,
    newRowValue: any, isDeletingValue: boolean): { record: any, oldValue: any } {
    const oldValue = this.createNewValue(true);
    const oldRowValue = this.getRowValueCore(row, oldValue, true);
    const oldCellValue = oldRowValue?.[columnName];
    const combine = this.getNewValueOnRowChanged(
      row,
      columnName,
      newRowValue,
      isDeletingValue,
      this.createNewValue()
    );
    if (this.isTwoValueEquals(oldValue, combine.value)) return null;
    this.writeRecords((): void => this.setOwnRecordsValue(combine.value));
    return { record: combine.rowValue, oldValue: oldCellValue };
  }
  /* The per-row half of a cell change: which keys of a record belong to the row's questions is
     question knowledge. It mutates the record it is given - the base passes the row object inside
     its own value copy, matrix dynamic passes a copy of the record its list holds. */
  protected mergeRowValue(rowValue: any, row: MatrixDropdownRowModelBase, columnName: string,
    newRowValue: any, isDeletingValue: boolean): void {
    if (isDeletingValue) {
      delete rowValue[columnName];
    }
    this.mergeRecordFields(rowValue, row.getOwnRecordKeys(), newRowValue);
  }
  // The fields of the keys give way to the non-empty values of newRowValue; the other fields stay.
  private mergeRecordFields(rowValue: any, keys: Array<string>, newRowValue: any): void {
    keys.forEach(key => {
      delete rowValue[key];
    });
    if (newRowValue) {
      newRowValue = JSON.parse(JSON.stringify(newRowValue));
      for (var key in newRowValue) {
        if (!this.isValueEmpty(newRowValue[key])) {
          rowValue[key] = newRowValue[key];
        }
      }
    }
  }
  private getNewValueOnRowChanged(row: MatrixDropdownRowModelBase,
    columnName: string, newRowValue: any, isDeletingValue: boolean, newValue: any): any {
    const isCreated = !this.getRowValueCore(row, newValue);
    const rowValue = this.getRowValueCore(row, newValue, true);
    // A record created here holds the template's defaults (a fixed matrix row with nothing stored).
    if (isCreated) {
      Object.assign(rowValue, this.composeNewRecord(this.getDefaultRecordValue()));
    }
    this.mergeRowValue(rowValue, row, columnName, newRowValue, isDeletingValue);
    if (this.isObject(rowValue) && Object.keys(rowValue).length === 0) {
      newValue = this.deleteRowValue(newValue, row);
    }
    newValue = this.correctValueForMinMaxRows(newValue);
    return { value: newValue, rowValue: rowValue };
  }
  protected correctValueForMinMaxRows(newValue: any): any { return newValue; }
  // The row's position in generatedVisibleRows: under paging a position on the page.
  getItemIndex(item: ISurveyData): number {
    if (!Array.isArray(this.generatedVisibleRows)) return -1;
    return this.generatedVisibleRows.indexOf(<any>item);
  }
  // QuestionRecordsModel hooks of a removal: the rows are the objects, and a removal writes the list.
  protected getItemPosition(item: QuestionRecordItem): number {
    return this.getItemIndex(item);
  }
  protected detachItem(removal: IRecordRemoval): void {
    const rows = this.generatedVisibleRows;
    if (removal.position > -1 && Array.isArray(rows)) {
      rows.splice(removal.position, 1);
    }
  }
  protected removeStoredRecord(removal: IRecordRemoval, refill: () => void): void {
    this.dataList.remove(removal.recordIndex);
    refill();
  }
  /* The one seam between an object and its record. getItemIndex stays the row position - it is
     IMatrixDropdownData API and the rendered table addresses rows by position - and this is the
     record the row at that position holds. Without a list the rows are built for every record in
     record order, so the position is the record index; nothing is created for it. */
  protected getRecordIndexOf(item: ISurveyData): number {
    return this.getRecordIndexAtRowPosition(this.getItemIndex(item));
  }
  // The record the row at a position in generatedVisibleRows holds; -1 for no position.
  protected getRecordIndexAtRowPosition(position: number): number {
    return position < 0 ? -1 : this.getRecordIndexAtCreatedPosition(position);
  }
  /* One row per record in the view. Without a filter and a sort that is one row per record, in
     record order, which is what createNewValue() composed the value for. The live-object value
     (Creator's property grid) is never filtered: its rows follow the edited array. */
  protected getRecordIndexesForRows(): Array<number> {
    return this.isEditingObjectValue ? createIndexes(this.getRecordCountWithoutView()) : this.getObjectRecordIndexes();
  }
  // The value is a Base object, or an array of them, edited in place (Creator's property grid): it is
  // never routed through the list, see the comments on the operations that branch on it.
  protected get isEditingObjectValue(): boolean {
    return this.isValueSurveyElement(this.value);
  }
  protected getItemVisibleIndex(item: ISurveyData): number {
    if (item instanceof MatrixDropdownRowModelBase) {
      const rows = this.visibleRows;
      if (!rows) return item.visibleIndex;
      return this.getVisibleIndexAtPosition(rows.indexOf(item));
    }
    return this.getRecordItemVisibleIndex(item);
  }
  // The row at a position among the visible rows (getItemByVisibleIndex); null while there are none.
  protected getVisibleItemAt(position: number): QuestionRecordItem {
    const rows = this.visibleRows;
    if (!rows) return null;
    return position >= 0 && position < rows.length ? rows[position] : undefined;
  }
  // The item {matrix[index].x} reads. index is a record index; a record without a row - filtered
  // out, off the page or not built - is read as a value.
  // QuestionRecordsModel hook of getExpressionItem: reading allRows builds the rows.
  protected getBuiltItemForExpression(position: number): QuestionRecordItem {
    const rows = this.allRows;
    /* A row past the record count is on its way out: a lower rowCount truncates the value before the
       rows follow, and the survey runs the expressions in between. The row still answers, from the
       truncated value, as released: its fields are found and empty. */
    return position < rows.length ? rows[position] : null;
  }
  public getElementsInDesign(includeHidden: boolean = false): Array<IElement> {
    let elements: Array<IElement>;
    if (this.detailPanelMode == "none") {
      elements = super.getElementsInDesign(includeHidden);
    } else {
      elements = includeHidden ? [this.detailPanel] : this.detailElements;
    }
    return this.columns.concat(elements);
  }
  hasDetailPanel(row: MatrixDropdownRowModelBase): boolean {
    if (this.detailPanelMode == "none") return false;
    if (this.isDesignMode) return true;
    if (!!this.onHasDetailPanelCallback)
      return this.onHasDetailPanelCallback(row);
    return this.detailElements.length > 0;
  }
  getIsDetailPanelShowing(row: MatrixDropdownRowModelBase): boolean {
    if (this.detailPanelMode == "none") return false;
    if (this.isDesignMode) {
      var res = this.visibleRows.indexOf(row) == 0;
      if (res) {
        if (!row.detailPanel) {
          row.showDetailPanel();
        }
      }
      return res;
    }
    return this.getPropertyValue("isRowShowing" + row.id, false);
  }
  runDetailPanelFirstShow(func: () => void): void {
    this.runFirstRenderInOneWrite(func);
  }
  setIsDetailPanelShowing(row: MatrixDropdownRowModelBase, val: boolean): void {
    // A hide is where a row may drop its detail panel (hideDetailPanel(true)): its states are kept first.
    if (!val && !!row.detailPanel) {
      this.keepDetailPanelPageStates([row]);
    }
    if (val == this.getIsDetailPanelShowing(row)) return;
    if (val && this.detailPanelMode === "underRowSingle") {
      var rows = this.visibleRows;
      for (var i = 0; i < rows.length; i++) {
        if (rows[i].isDetailPanelShowing) {
          rows[i].hideDetailPanel();
        }
      }
    }
    this.setPropertyValue("isRowShowing" + row.id, val);
    if (this.isRenderedTableCreated) {
      this.renderedTable.onDetailPanelChangeVisibility(row, val);
    }
    if (this.survey) {
      // The row's position in the whole view, as the event has always passed (getRecordViewIndex).
      this.matrixCallbacks.matrixDetailPanelVisibleChanged(this,
        addRecordGetter({ rowIndex: this.getItemViewIndex(row), row: row, visible: val, detailPanel: row.detailPanel }, row));
    }
  }
  /* The paged questions of a row's detail panel keep their page states under the row's record when the
     row is disposed or its detail panel is hidden, and a new detail panel of the record takes them
     back (createRowDetailPanel). A row whose detail panel was never created hands nothing over. */
  private keepDetailPanelPageStates(rows: Array<MatrixDropdownRowModelBase>): void {
    this.keepNestedPageStates(rows);
  }
  // QuestionRecordsModel hook: a row's detail panel questions keep their page states under the row's record.
  protected getNestedStateQuestions(row: QuestionRecordItem): Array<Question> {
    const panel = (<MatrixDropdownRowModelBase>row).detailPanel;
    return !!panel ? panel.questions : undefined;
  }
  createRowDetailPanel(row: MatrixDropdownRowModelBase): PanelModel {
    if (this.isDesignMode) return this.detailPanel;
    var panel = this.createNewDetailPanel();
    panel.readOnly = this.isMatrixReadOnly() || !row.isRowEnabled();
    const json = this.isRecordCleanupBuilding ? this.getRecordCleanupJson((): any => removeRecordCleanupSkipped(this.detailPanel.toJSON(),
      this.detailPanel.questions.filter((q: Question): boolean => this.isRecordCleanupSkipped(q)).map((q: Question): string => q.name))) : this.detailPanel.toJSON();
    new JsonObject().toObject(json, panel, this.getLoadOptionsForCopy());
    // Attached to the row only after the json is loaded: a question attached earlier takes the row value
    // while its properties still have default values (a file question loads its preview as text, #12024).
    panel.setSurveyImpl(row);
    panel.renderWidth = "100%";
    panel.updateCustomWidgets();
    if (!!this.onCreateDetailPanelCallback) {
      this.onCreateDetailPanelCallback(row, panel);
    }
    panel.questions.forEach(q => q.setParentQuestion(this));
    panel.onSurveyLoad();
    // The questions hold the row's values by now: a restored page is not reset by them.
    this.restorePageStatesOfQuestions(this.getBuiltRecordIndex(row), panel.questions);
    return panel;
  }
  getSharedQuestionByName(
    columnName: string,
    row: MatrixDropdownRowModelBase
  ): Question {
    const index = this.getItemRecordIndex(row);
    return index < 0 ? null : this.getSharedQuestionFromArray(columnName, index);
  }
  // index is a CREATED position among the rows that exist: under paging a position on the page.
  getItem(index: number): QuestionRecordItem {
    if (index < 0 || !this.generatedVisibleRows || index >= this.generatedVisibleRows.length) return null;
    return this.generatedVisibleRows[index];
  }
  onTotalValueChanged(): any {
    if (
      !!this.data &&
      !!this.visibleTotalRow &&
      !this.isUpdateLocked
    ) {
      this.data.setValue(
        this.getValueName() + settings.matrix.totalsSuffix,
        this.totalValue,
        false
      );
    }
  }
  /* A detail panel question (a cell has no parent) and a hidden row's cell: localeChanged did not reach them
     before, so their saved text may be in an older locale's format. A detail panel is created on first open. */
  protected keepsSavedTextOnLocaleChange(question: Question): boolean {
    if (!!question.parent) return true;
    return question.data instanceof MatrixDropdownRowModelBase && !question.data.isVisible;
  }
  // One hook for the whole matrix, not one per cell: the cell questions read it (parentIsReadOnly).
  isMatrixReadOnly(): boolean { return this.areRecordsReadOnly; }
  onRowVisibilityChanged(row: MatrixDropdownRowModelBase): void {
    this.clearVisibleRows();
    this.resetRenderedTable();
    this.resetSingleInput();
    // A hidden row takes no page slot: the page count follows row visibility (setItemRecordVisible).
    this.setItemRecordVisible(!!this.dataListValue ? this.getRecordIndexOf(row) : -1, row.isVisible);
  }
  /* Without paging a matrix reports, row by row, the errors of its cells, a hidden row's included, then
     those of the visible questions of its detail panel, open or closed, in a visible row only. A hidden
     matrix reports none. The visibility is checked only for a question that has errors: the walk runs on
     every value change while the matrix holds an error. With paging the errors are those of the objects
     of the page, as the validation walks them. The base clearErrors() walk clears every row that exists,
     its cells and its detail panel. */
  protected getItemErrors(): Array<SurveyError> {
    if (this.isPagingActive) return super.getItemErrors();
    let res: Array<SurveyError> = [];
    if (!this.isVisibleInSurvey) return res;
    this.forEachNestedElement(info => {
      if (info.role === "total" || info.role === "detail" && !info.visible) return;
      getNestedElementQuestions(info).forEach(q => {
        const errors = q.getAllErrors();
        if (errors.length > 0 && (info.role !== "detail" || q.isVisibleInSurvey)) res = res.concat(errors);
      });
    }, { build: "none", visibleOnly: false });
    return res;
  }
  protected clearValueIfInvisibleCore(reason: string): void {
    super.clearValueIfInvisibleCore(reason);
    this.clearInvisibleValuesInRows();
  }
  protected clearInvisibleValuesInRows(): void {
    if (this.isRemoteData) return;
    if (this.isEmpty()) return;
    /* Under paging the records rowsVisibleIf hides have no row, on whatever page they are: their
       visibility is decided over the stored values, for every record (one expression run each), when
       the survey clears invisible values - never on an ordinary edit. */
    this.decideRecordsVisibility();
    if (!this.isRowsFiltered()) return;
    if (this.getQuestionsSharingValue().length < 2) {
      this.value = this.getDataWithoutInvisibleRows();
    }
  }
  /* What stays in the value when the owner-hidden rows are cleared. It is not getFilteredData():
     that one answers for the view - the rows that exist - and a record the list filter excluded has
     no row at all, so taking it from there would erase it. */
  /* Clearing the values of invisible rows may only touch the records that HAVE a row: a record the
     list filter excluded is not invisible, it is unrepresented, and dropping it here would delete
     it from question.value. */
  protected getDataWithoutInvisibleRows(): any {
    if (!this.hasDataListView) return this.getFilteredData();
    // loadedCount, not count: with a data source that pages, count is the server total and only the
    // records of the loaded window can be looked at. Equal for every local source.
    const indexes = this.getLoadedRecordIndexes();
    return this.collectRecordValues((func: (index: number, item: QuestionRecordItem) => void): void => this.forEachRecordItem(indexes, func),
      (index: number, item: QuestionRecordItem, add: (value: any) => void): void => {
        const row = <MatrixDropdownRowModelBase>item;
        if (!row) {
          // A row's filteredValue holds the keys its questions store: a record without a row loses the others too.
          if (this.isRecordKeptWithoutRow(index)) add(this.getRecordWithoutUnknownKeys(index));
        } else if (row.isVisible && !row.isEmpty) {
          add(row.filteredValue);
        }
      });
  }
  private getRecordWithoutUnknownKeys(index: number): any {
    const record = this.getListRecordAt(index);
    if (!Helpers.isValueObject(record, true)) return record;
    const keys = this.getRecordUnknownKeys(index, record, undefined);
    if (keys.length === 0) return record;
    const res = Object.assign({}, record);
    keys.forEach((key: string): void => { delete res[key]; });
    return res;
  }
  /* A record without a row keeps its answer when invisible values are cleared - one the list filter
     excludes is unrepresented, not invisible - except a record rowsVisibleIf hides in a list that
     pages in memory: its row is never built, and its answer goes as a hidden row's does. A source that
     pages itself holds one window, and its records are not removed. */
  protected isRecordKeptWithoutRow(index: number): boolean {
    return !this.isPagedByList || this.dataList.isRecordVisible(index);
  }
  /* An identity test: getVisibleFromGenerated returns the very array it was given when no row is
     owner-hidden. A list filter alone therefore reads as "not filtered", which is what it has to be
     - the rows that exist are all visible and there is nothing to clear. Under paging in memory a
     hidden record has no row, so the list's flags say it. */
  protected isRowsFiltered(): boolean {
    if (this.visibleRows !== this.generatedVisibleRows) return true;
    const list = this.dataListValue;
    return this.isPagedByList && list.getVisibleIndexes().length !== list.getCreatedIndexes().length;
  }
  /* index is a VISIBLE position - what it has always been for this method; under paging a visible
     position of the whole view. A record without a row on the page answers null: nothing is built and
     the page stays (getQuestionFromRecord reaches the row a record has). */
  public getQuestionFromArray(name: string, index: number): IQuestion {
    const rows = this.visibleRows;
    if (this.isPagingActive) {
      const recordIndex = this.getRecordIndexAtVisibleIndex(index);
      return recordIndex < 0 ? null : this.getQuestionFromRecord(name, recordIndex);
    }
    if (index >= rows.length) return null;
    return rows[index].getQuestionByName(name);
  }
  /* QuestionRecordsModel hooks of getQuestionFromRecord. Without a view the rows are built first, as
     the released lookup built them: another question on the same value name asks for a column of a row
     it reads. A view builds nothing here (the page stays). */
  protected prepareQuestionFromRecord(): void {
    if (!this.generatedVisibleRows && !this.hasDataListView)this.getVisibleRows();
  }
  protected getItemQuestionByName(row: QuestionRecordItem, name: string): IQuestion {
    return (<MatrixDropdownRowModelBase>row).getQuestionByName(name);
  }
  private get SurveyModel() {
    return this.survey as SurveyModel;
  }
  public getCellWrapperComponentName(cell: MatrixDropdownCell) {
    return this.SurveyModel.getElementWrapperComponentName(cell, cell.row instanceof MatrixDropdownTotalRowModel ? "row-footer" : "cell");
  }
  public getCellWrapperComponentData(cell: MatrixDropdownCell) {
    return this.SurveyModel.getElementWrapperComponentData(cell, cell.row instanceof MatrixDropdownTotalRowModel ? "row-footer" : "cell");
  }
  public getColumnHeaderWrapperComponentName(cell: MatrixDropdownCell) {
    return this.SurveyModel.getElementWrapperComponentName(
      cell,
      "column-header"
    );
  }
  public getColumnHeaderWrapperComponentData(cell: MatrixDropdownCell) {
    return this.SurveyModel.getElementWrapperComponentData(
      cell,
      "column-header"
    );
  }
  public getRowHeaderWrapperComponentName(cell: MatrixDropdownCell) {
    return this.SurveyModel.getElementWrapperComponentName(cell, "row-header");
  }
  public getRowHeaderWrapperComponentData(cell: MatrixDropdownCell) {
    return this.SurveyModel.getElementWrapperComponentData(cell, "row-header");
  }
  protected onMobileChanged(): void {
    super.onMobileChanged();
    this.resetRenderedTable();
  }
  public getRootCss(): string {
    return toCssClasses(super.getRootCss(), this.horizontalScroll && this.cssClasses.rootScroll);
  }
  public get dragDropMatrixAttribute(): string {
    return this.renderedTable.wrapperDropTargetId;
  }
}

export class MatrixDropdownBaseSingleInputBehavior extends QuestionRecordsSingleInputBehavior<MatrixDropdownRowModelBase> {
  protected get matrixBase(): QuestionMatrixDropdownModelBase {
    return this.question as QuestionMatrixDropdownModelBase;
  }
  protected getSingleQuestionLocTitleCore(): LocalizableString {
    return this.matrixBase.locSingleInputTitleTemplate;
  }
  protected getRecords(): Array<MatrixDropdownRowModelBase> {
    return this.matrixBase.visibleRows;
  }
  protected getRecordOfQuestion(question: Question): MatrixDropdownRowModelBase {
    return <any>question.data;
  }
  // A navigation check, not a validation: it must not show errors or expand detail panels/questions.
  protected isRecordValid(row: MatrixDropdownRowModelBase): boolean {
    return row.validate(new ValidationContext({ fireCallback: false }));
  }
}

/* The released showSortMenu loads under its alternative name; a boolean is an accepted value of it, and the
   setter maps it. */
function getShowSortBarProperty(): any {
  return {
    name: "showSortBar", alternativeName: "showSortMenu", default: "auto", choices: ["auto", "always"], acceptedValues: [true, false],
    visibleIf: isSortAllowed, dependsOn: ["allowSort"]
  };
}
const sortPropertyNames = ["sortCriteria", "allowSort", "maxSortLevel", "showSortBar"];
/* The sort entries of the matrix as they are, but invisible in the property grid: the Multi-Select Matrix
   redeclares them, because its fixed rows are not sorted from the UI. */
export function getHiddenSortProperties(): Array<any> {
  return getRecordViewProperties().concat([getShowSortBarProperty()])
    .filter((prop: any): boolean => sortPropertyNames.indexOf(prop.name.split(":")[0]) > -1)
    .map((prop: any): any => Object.assign({}, prop, { visible: false }));
}

Serializer.addClass(
  "matrixdropdownbase",
  [
    { name: "showCommentArea:switch", visible: true },
    "columnsVisibleIf:condition",
    "rowsVisibleIf:condition",
    "columnMinWidth",
    { name: "showHeader:boolean", default: true },
    {
      name: "verticalAlign",
      choices: ["top", "middle"],
      default: "middle",
    },
    { name: "alternateRows:boolean", default: false },
    {
      name: "displayMode",
      default: "auto",
      choices: ["auto", "table", "list"],
      visible: false
    },
    {
      name: "columns:matrixdropdowncolumns",
      uniqueProperty: "name",
      className: "matrixdropdowncolumn",
      isArray: true
    },
    {
      name: "columnLayout",
      alternativeName: "columnsLocation",
      choices: ["horizontal", "vertical"],
      visible: false, isSerializable: false
    },
    {
      name: "transposeData:boolean", version: "1.9.130", oldName: "columnLayout"
    },
    {
      name: "detailElements",
      baseClassName: "question",
      visible: false,
      isLightSerializable: false,
    },
    {
      name: "detailPanelMode",
      choices: ["none", "underRow", "underRowSingle"],
      default: "none",
    },
    { name: "cellErrorLocation", default: "default", choices: ["default", "top", "bottom"] },
    {
      name: "detailErrorLocation", default: "default", choices: ["default", "top", "bottom"],
      visibleIf: (obj: any) => { return !!obj && obj.detailPanelMode != "none"; }
    },
    { name: "horizontalScroll:boolean", visible: false, },
    {
      name: "choices:itemvalue[]", uniqueProperty: "value", visibleIf: (obj): boolean => obj.isSelectCellType()
    },
    { name: "placeholder", alternativeName: "optionsCaption", serializationProperty: "locPlaceholder" },
    { name: "keyDuplicationError", serializationProperty: "locKeyDuplicationError", },
    {
      name: "singleInputTitleTemplate", serializationProperty: "locSingleInputTitleTemplate",
      visibleIf(obj) { return obj.survey?.questionsOnPageMode === "inputPerPage"; }
    },
    {
      name: "cellType",
      defaultFunc: () => settings.matrix.defaultCellType,
      choices: () => {
        return MatrixDropdownColumn.getColumnTypes();
      },
    },
    { name: "columnColCount", default: 0, choices: [0, 1, 2, 3, 4] },
    { name: "allowAdaptiveActions:boolean", default: false, visible: false },
    // The paging, the sort and the filter of every matrix with rows (the Dynamic Matrix and the Multi-Select Matrix inherit them).
    ...getRecordViewProperties(),
    getShowSortBarProperty(),
  ],
  function () {
    return new QuestionMatrixDropdownModelBase("");
  },
  "question"
);
