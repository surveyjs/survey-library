import { HashTable, Helpers, ISurveyDateProvider } from "./helpers";
import { JsonObject, JsonError, Serializer } from "./jsonobject";
import { property } from "./decorators";
import { Base, ComputedUpdater } from "./base";
import { EventBase, EventAsync } from "./event";
import {
  ISurvey,
  ISurveyData,
  ISurveyVariables,
  ISurveyDataGetEditingObj,
  ISurveyImpl,
  ITextProcessor,
  IQuestion,
  IPanel,
  IElement,
  IPage,
  ISurveyErrorOwner,
  ISurveyElement,
  ISurveyDataElement,
  IProgressInfo,
  IFindElement,
  ISurveyLayoutElement,
  ISurveyLayoutElementGroup,
  IPlainDataOptions,
  LayoutElementContainer,
  IValueItemCustomPropValues,
  ILoadFromJSONOptions,
  IDropdownMenuOptions,
  ITextProcessorProp,
  ITextProcessorResult, ISurveyUIState,
  ISurveyWebProvider,
  ISaveToJSONOptions,
  IScrollElementToTopOptions,
  IDataIssue,
  IDataVerificationOptions
} from "./base-interfaces";
import { SurveyElementCore, SurveyElement } from "./survey-element";
import { surveyCss } from "./defaultCss/defaultCss";
import { ISurveyTriggerOwner, SurveyTrigger, Trigger } from "./trigger";
import { CalculatedValue } from "./calculatedValue";
import { QuestionExpressionModel } from "./question_expression";
import { PageModel } from "./page";
import { TextContextProcessor, TextPreProcessorValue } from "./textPreProcessor";
import { HashKeyIndex, IValueGetterContext, IValueGetterContextGetValueParams, IValueGetterInfo, IValueGetterItem, IValueGetterNameInfo, PropertyGetterContext, stripUnwrapPostfix, ValueGetter, ValueGetterContextCore, VariableGetterContext } from "./conditions/conditionProcessValue";
import { ChangedKeys } from "./conditions/conditionProcessValue";
import { getBuiltInVariableNames, getBuiltInVariableValue } from "./conditions/builtInVariables";
import { surveyLocalization } from "./surveyStrings";
import { CustomError } from "./error";
import { LocalizableString } from "./localizablestring";
// import { StylesManager } from "./stylesmanager";
import { SurveyTimerModel, ISurveyTimerText } from "./surveyTimerModel";
import { IQuestionPlainData, Question, ValidationContext, IVerifyDataContext, createVerifyDataContext } from "./question";
import { QuestionSelectBase } from "./question_baseselect";
import { ItemValue } from "./itemvalue";
import { PanelModelBase, PanelModel, QuestionRowModel } from "./panel";
import {
  HtmlConditionItem,
  UrlConditionItem,
  ExpressionItem,
} from "./expressionItems";
import { ConditionRunner } from "./conditions/conditionRunner";
import { expressionSurveyCachedValue } from "./functionsfactory";
import { settings } from "./settings";
import { RegionalFormat } from "./regional-format";
import { SurveyIdGenerator } from "./survey-id-generator";
import { isContainerVisible, classesToSelector, getRootNode, getIdSelector } from "./utils/dom-utils";
import { getClosestSurveyScroller } from "./utils/scroll-utils";
import { FocusedQuestionScrollController } from "./focused-question-scroll-controller";
import { isReducedMotionPreferred, subscribeReducedMotionChange } from "./utils/reduced-motion";
import { navigateToUrl, wrapUrlForBackgroundImage } from "./utils/dom-utils";
import { getRenderedStyleSize, getRenderedSize, mergeObjects, mergeValues, isProtoKey, isPlainObject } from "./utils/utils";
import { chooseFiles } from "./utils/file-utils";
import { SurveyError } from "./survey-error";
import { IAction, Action } from "./actions/action";
import { ActionContainer } from "./actions/container";
import { toCssClasses } from "./utils/cssClassBuilder";
import { QuestionPanelDynamicModel } from "./question_paneldynamic";
import { Notifier } from "./notifier";
import {
  TriggerExecutedEvent, CompletingEvent, CompleteEvent, ShowingPreviewEvent, NavigateToUrlEvent, CurrentPageChangingEvent, CurrentPageChangedEvent,
  ValueChangingEvent, ValueChangedEvent, VariableChangedEvent, QuestionVisibleChangedEvent, PageVisibleChangedEvent, PanelVisibleChangedEvent, QuestionCreatedEvent,
  QuestionAddedEvent, QuestionRemovedEvent, PanelAddedEvent, PanelRemovedEvent, PageAddedEvent, CreateRegexValidatorEvent,
  ValidateQuestionEvent, SettingQuestionErrorsEvent, ValidatePanelEvent,
  ErrorCustomTextEvent, ValidatePageEvent, ValidatedErrorsOnCurrentPageEvent, ProcessHtmlEvent, GetQuestionTitleEvent, GetTitleTagNameEvent, GetQuestionNumberEvent, GetPageNumberEvent,
  GetPanelNumberEvent, GetProgressTextEvent, TextMarkdownEvent, TextRenderAsEvent, SendResultEvent, GetResultEvent, UploadFilesEvent, DownloadFileEvent, ClearFilesEvent,
  ChoicesLoadedEvent, ProcessDynamicTextEvent, UpdateQuestionCssClassesEvent, UpdatePanelCssClassesEvent, UpdatePageCssClassesEvent, UpdateChoiceItemCssEvent, UpdateMatrixCellCssEvent, UpdateMatrixRowCssEvent, AfterRenderSurveyEvent,
  AfterRenderPageEvent, AfterRenderQuestionEvent, AfterRenderQuestionInputEvent, AfterRenderPanelEvent, FocusInQuestionEvent, FocusInPanelEvent,
  ShowingChoiceItemEvent, ChoicesLazyLoadEvent, GetChoiceDisplayValueEvent, MatrixRowAddedEvent, MatrixBeforeRowAddedEvent, MatrixRowRemovingEvent, MatrixRowRemovedEvent,
  MatrixAllowRemoveRowEvent, MatrixDetailPanelVisibleChangedEvent, MatrixCellCreatingEvent, MatrixCellCreatedEvent, MatrixAfterCellRenderEvent, MatrixCellValueChangedEvent,
  MatrixCellValueChangingEvent, MatrixCellValidateEvent, DynamicPanelModifiedEvent, DynamicPanelRemovingEvent, TimerPanelInfoTextEvent,
  DynamicPanelItemValueChangedEvent, DynamicPanelValueChangedEvent, DynamicPanelValueChangingEvent,
  DynamicPanelGetTabTitleEvent, DynamicPanelCurrentIndexChangedEvent, CheckAnswerCorrectEvent, DragDropAllowEvent, ScrollToTopEvent, GetQuestionTitleActionsEvent,
  GetPanelTitleActionsEvent, GetPageTitleActionsEvent, GetPanelFooterActionsEvent, GetMatrixRowActionsEvent, GetExpressionDisplayValueEvent, CheckSingleInputPerPageModeEvent,
  GetLoopQuestionsEvent, ServerValidateQuestionsEvent, MultipleTextItemAddedEvent, MatrixColumnAddedEvent, GetQuestionDisplayValueEvent,
  PopupVisibleChangedEvent, ChoicesSearchEvent, OpenFileChooserEvent, OpenDropdownMenuEvent, ResizeEvent, GetTitleActionsEventMixin, ProgressTextEvent, ScrollingElementToTopEvent,
  IsAnswerCorrectEvent, LoadChoicesFromServerEvent, ProcessTextValueEvent, CreateCustomChoiceItemEvent, MatrixRowDragOverEvent, ExpressionRunningEvent, UIStateChangedEvent,
  DataSourceErrorEvent
} from "./survey-events-api";
import { QuestionMatrixDropdownModelBase } from "./question_matrixdropdownbase";
import { QuestionMatrixDynamicModel } from "./question_matrixdynamic";
import { QuestionFileModel } from "./question_file";
import { QuestionMultipleTextModel } from "./question_multipletext";
import { getActiveDataScope, getTextElementDataScope } from "./nested-data/panel-data-scope";
import type { IDataScope, IDataKeyLevel } from "./nested-data/data-key-index";
import { forEachUnknownKey } from "./nested-data/unknown-keys";
import { addPlainDataWithChoicePanels } from "./nested-data/choice-panels";
import { isContainerObjectKept, setValueByPath } from "./nested-data/data-object-utils";
import { SurveyRootDataScope, updateQuestionsFromData, getElementsInside } from "./nested-data/survey-root-data-scope";
import type { IDataScopeHost } from "./nested-data/survey-root-data-scope";
import type { IValueWrite } from "./interfaces/data-interfaces";
import { ElementIndex } from "./nested-data/element-index";
import { INameScope, findElementInNameScope, getElementNamePath as getNameScopePath, getNameScopeOwner, isNameScopeMode, isQuestionElement } from "./nested-data/name-scope";
import { getQuestionByVariable, getQuestionVariableName, getExpressionVariableName, getExpressionScopePaths } from "./nested-data/data-scope-variables";
import { findDataScopeValueContext } from "./nested-data/data-scope-contexts";
import type { IExpressionScopePath, IExpressionVariableInfo } from "./nested-data/data-scope-variables";
import { ITheme, ImageFit, ImageAttachment, patchLegacyCSSVariables } from "./themes";
import { createBaseThemeStyle, createBoxShadowResetVariables, areBaseThemeVariablesInDocument, ensureBaseThemeStyles } from "./utils/base-theme-init";
import { registerRecordsSortDialogSurvey } from "./records/records-sort-dialog";
import { IConfirmDialogOptions, PopupModel } from "./popup";
import { Cover } from "./header";
import { surveyTimerFunctions } from "./surveytimer";
import { QuestionSignaturePadModel } from "./question_signaturepad";
import { SurveyTaskManagerModel } from "./surveyTaskManager";
import { ProgressButtons } from "./progress-buttons";
import { TOCModel } from "./surveyToc";
import { SurveyProgressTextModel } from "./surveyProgressTextModel";
import { SurveyNavigationLayoutModel } from "./surveyNavigationLayoutModel";
import { DomDocumentHelper, DomWindowHelper } from "./global_variables_utils";
import { initTooltips } from "./utils/tooltip";
import { ConsoleWarnings } from "./console-warnings";
import { ISurveyOptions, ISurveyRuntimeSettings, SurveyRuntimeSettingsValues, addEventHandlersFromOptions, warnUnknownSurveyOptions } from "./survey-settings";
import { IPropertyDefaults, PropertyDefaultsLayer } from "./survey-property-defaults";
import { propertyDefaultsState } from "./survey-property-defaults-state";
import DefaultLightTheme from "./themes/default-light";
import { Scope } from "./utils/scope";
import type { DataSourceErrorOperation } from "./data-source/data-source-interfaces";
import type { FilterAIRequestEvent } from "./interfaces/ai-interfaces";

export var DefaultTheme = DefaultLightTheme;

// A hash keyed by names an author chooses (value names, variable names)
function createHash(): HashTable<any> {
  return Object.create(null);
}
// A page is a PageModel of survey.pages, whatever its isPage says: inside the single-page container a page has a
// parent and reports isPage: false.
function isPageKind(el: ISurveyElement): boolean { return el instanceof PageModel; }
function isPanelKind(el: ISurveyElement): boolean { return !el.isQuestion && !(el instanceof PageModel); }
// Every key of the variables hash is lower-case (setVariableCore lower-cases the names), so the one
// key that can answer a name ignoring letter case is the name's lower-case form: no key scan
function getVariableByName(variablesHash: HashTable<any>, name: string): any {
  const key = name.toLowerCase();
  return Object.prototype.hasOwnProperty.call(variablesHash, key) ? variablesHash[key] : undefined;
}
function createVariablesContext(variablesHash: HashTable<any>): VariableGetterContext {
  return new VariableGetterContext(variablesHash, (name: string): any => getVariableByName(variablesHash, name));
}
// The stored answers only, by name ignoring letter case, the way expressions read the values hash
function createDataContext(valuesHash: HashTable<any>, valuesKeyIndex: HashKeyIndex): VariableGetterContext {
  return new VariableGetterContext(valuesHash, (name: string): any => valuesKeyIndex.getValue(valuesHash, name));
}

// The built-in variables live in their own module; the name list stays exported from here
export { getBuiltInVariableNames };

// The calculated values the load's conditions passes repeat (CalculatedValue.getRepeatedAtLoad), and the
// lower-case names of the calculated values that changed in the current loop over them
interface ICalculatedValuesAtLoad {
  repeated: Array<CalculatedValue>;
  isCalculating: boolean;
  changed: Set<string>;
}
// Set while setDataCore assigns the data. The loaded answers win, so question triggers do not run meanwhile
// (Question.runTriggers), also for a write into a record that runs its item's questions directly.
// written: the names the survey writes meanwhile (a nested container writing its value back, an expression its
// pass computes). While it updates the questions, such a write starts no conditions pass (setDataCore runs one
// right after, with every value loaded) and holds its survey triggers and onValueChanged here for that pass.
interface IDataAssignment {
  triggers: "none" | "computed" | undefined;
  isUpdatingQuestions: boolean;
  written: Map<string, () => void>;
}

class SurveyValueGetterContext extends ValueGetterContextCore {
  // findPageOrPanel: a page, else a panel, by a name with its letter case ignored (a property path {$page1.title})
  constructor (private survey: SurveyModel, private valuesHash: HashTable<any>, private variablesHash: HashTable<any>, private valuesKeyIndex: HashKeyIndex,
    private findPageOrPanel: (name: string) => Base) {
    super();
  }
  public getObj(): Base { return this.survey; }
  public getValue(params: IValueGetterContextGetValueParams): IValueGetterInfo {
    const path = params.path;
    if (path.length === 1) {
      const val: any = getBuiltInVariableValue(this.survey, path[0].name);
      if (val !== undefined) return { value: val, isFound: true };
    }
    if (params.isProperty && path.length > 1) {
      const firstName = path[0].name.toLocaleLowerCase();
      if (firstName === settings.expressionVariables.survey) {
        return new PropertyGetterContext(this.survey).getValue({ path: path.slice(1), isRoot: false, index: -1 });
      }
      const element = this.findPageOrPanel(path[0].name);
      if (!!element) {
        return new PropertyGetterContext(element).getValue({ path: path.slice(1), isRoot: false, index: -1 });
      }
    }
    // A one-part name is a key of the hash: it is read directly, with no context built over the hash
    const isKey = path.length === 1 && path[0].index === undefined;
    let res = isKey ? this.getKeyValue(getVariableByName(this.variablesHash, path[0].name)) :
      createVariablesContext(this.variablesHash).getValue(params);
    if (!!res && res.isFound) return res;
    res = super.getValue(params);
    if (!!res && res.isFound) return res;
    if (params.isMetadata) {
      res = this.getTopLevelCommentInfo(path);
      if (!!res) return res;
    }
    return isKey ? this.getKeyValue(this.valuesKeyIndex.getValue(this.valuesHash, path[0].name)) :
      createDataContext(this.valuesHash, this.valuesKeyIndex).getValue(params);
  }
  // A context over the hash answers undefined as not found
  private getKeyValue(value: any): IValueGetterInfo {
    return value !== undefined ? { isFound: true, value: value, context: this } : undefined;
  }
  // The metadata mode: a top-level question's comment key ({kind-Comment}), which the runtime reads from the
  // raw data (the step after this one). It names the question, not the stored key.
  private getTopLevelCommentInfo(path: Array<IValueGetterItem>): IValueGetterInfo {
    const baseName = path.length > 0 ? Helpers.getNameOfCommentKey(path[0].name, true) : undefined;
    const q = !!baseName ? this.survey.getQuestionByValueName(baseName, true) : null;
    return !!q ? { isFound: true, obj: q, isComment: true, restFrom: path[0].to } : undefined;
  }
  protected updateValueByItem(name: string, res: IValueGetterInfo): void {
    name = stripUnwrapPostfix(name, res);
    // Before the raw data: the root data scope's key.
    const info = findDataScopeValueContext(this.survey, name);
    if (!!info) {
      res.isFound = true;
      res.obj = info.obj;
      res.context = info.context;
    }
  }
  protected isSearchNameRevert(): boolean { return true; }
}

// One entry of getRunningAsyncOperations(): which mechanism is still running and on which object.
// "serverValidation" - a handler of onServerValidateQuestions has not called options.complete();
// "navigationHandler" - a handler of onCompleting or onCurrentPageChanging holds its callback;
// "validators" - the asynchronous validators of the owner question have not finished;
// "expressions" - an asynchronous expression of the owner has not finished;
// "webChoices" - a choicesByUrl request of the owner question has not answered;
// "dataSource" - the data source of the owner question is reading a page or has an unpushed edit.
export type SurveyAsyncOperationType =
  "serverValidation" | "navigationHandler" | "validators" | "expressions" | "webChoices" | "dataSource";
export interface IRunningAsyncOperation {
  type: SurveyAsyncOperationType;
  // The object that runs the operation: the survey itself for a server validation and a held
  // navigation, the question or the element whose validators, expressions or choices are pending.
  owner: Base;
}

/**
 * The `SurveyModel` object contains properties and methods that allow you to control the survey and access its elements.
 *
 * [View Demo](https://surveyjs.io/form-library/examples/nps-question/ (linkStyle))
 */
export class SurveyModel extends SurveyElementCore
  implements
  ISurvey,
  ISurveyData,
  ISurveyVariables,
  ISurveyDataGetEditingObj,
  ISurveyImpl,
  ISurveyTriggerOwner,
  ISurveyErrorOwner,
  ISurveyTimerText,
  IDataScopeHost {
  public static readonly TemplateRendererComponentName: string =
    "sv-template-renderer";
  // public static get cssType(): string {
  //   return surveyCss.currentType;
  // }
  // public static set cssType(value: string) {
  //   StylesManager.applyTheme(value);
  // }

  [index: string]: any;
  // private static stylesManager: StylesManager = null;
  public static platform: string = "unknown";
  public get platformName(): string {
    return SurveyModel.platform;
  }
  public rootElement: HTMLElement;
  /**
   * A suffix added to the name of the property that stores comments.
   *
   * Default value: "-Comment"
   *
   * Many question types allow respondents to leave comments. To enable this functionality, set a question's [`showCommentArea`](https://surveyjs.io/form-library/documentation/api-reference/checkbox-question-model#showCommentArea) property to `true`. Comment values are saved in a separate property. The property name is composed of the question `name` and `commentSuffix`.
   *
   * Respondents can also leave comments when they select "Other" in choice-based questions, such as Dropdown or Checkboxes. The property name for the comment value is composed according to the same rules. However, you can use the question `name` as a key to store the comment value instead. Disable the [`storeOthersAsComment`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#storeOthersAsComment) property in this case.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/create-checkboxes-question-in-javascript/ (linkStyle))
   */
  public get commentSuffix(): string {
    return settings.commentSuffix;
  }
  public set commentSuffix(val: string) {
    settings.commentSuffix = val;
  }
  public get commentPrefix(): string {
    return this.commentSuffix;
  }
  public set commentPrefix(val: string) {
    this.commentSuffix = val;
  }

  // Both hashes are created by createHash() - null-prototype objects: the keys are question value
  // names and variable names, and a name like "constructor" or "valueOf" must not read an
  // Object.prototype member back (Bug#11858)
  private valuesHash: HashTable<any> = createHash();
  // Expressions read the values hash by name ignoring letter case, which used to scan every key of
  // the hash. Reset whenever the hash gains or loses a key or is replaced.
  private valuesKeyIndex: HashKeyIndex = new HashKeyIndex();
  private variablesHash: HashTable<any> = createHash();
  // Questions, panels and pages by name.
  private elementIndex = new ElementIndex();
  private editingObjValue: Base;

  //#region Event declarations
  public onEndLoadingFromJson: EventBase<SurveyModel, Object> = this.addEvent<SurveyModel, Object>();
  /**
   * An event that is raised after a [trigger](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#triggers) is executed.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * [Conditional Survey Logic (Triggers)](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#conditional-survey-logic-triggers (linkStyle))
   * @see triggers
   * @see runTriggers
   */
  public onTriggerExecuted: EventBase<SurveyModel, TriggerExecutedEvent> = this.addEvent<SurveyModel, TriggerExecutedEvent>();

  /**
   * An event that is raised before the survey is completed. Use this event to prevent survey completion.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * This event supports asynchronous operations. Declare the handler as `async` to run asynchronous logic; the survey will wait for the handler to resolve before completing. To block survey completion, set `options.allow` to `false`; to display an error or notification message, assign a string to `options.message`.
   *
   * The example below shows how to submit survey results asynchronously before completion:
   *
   * ```js
   * function postJson(url, data) {
   *   return fetch(url, {
   *     method: "POST",
   *     headers: { "Content-Type": "application/json; charset=utf-8" },
   *     body: JSON.stringify(data)
   *   });
   * }
   *
   * // ...
   * // Omitted: `SurveyModel` creation
   * // ...
   *
   * survey.onCompleting.add(async (_, options) => {
   *   try {
   *     const response = await postJson(surveyServiceUrl + "/post/", {
   *       postId: surveyPostId,
   *       surveyResult: JSON.stringify(survey.data)
   *     });
   *     if (!response.ok) {
   *       options.allow = false;
   *       options.message = "Could not post the survey results";
   *     } else {
   *       // Optionally show a success message
   *       options.message = "Your data has been saved";
   *     }
   *   } catch (e) {
   *     options.allow = false;
   *     options.message = e.message;
   *     console.error(e.message);
   *   }
   * });
   * ```
   * @see onComplete
   * @see doComplete
   * @see autoAdvanceAllowComplete
   */
  public onCompleting: EventAsync<SurveyModel, CompletingEvent> = this.addAsyncEvent<SurveyModel, CompletingEvent>();
  /**
   * An event that is raised after the survey is completed. Use this event to send survey results to the server.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * For an example of how to use the methods described above, refer to the following help topic: [Store Survey Results in Your Own Database](https://surveyjs.io/form-library/documentation/handle-survey-results-store#store-survey-results-in-your-own-database).
   *
   * > Do not disable the [`showCompletePage`](https://surveyjs.io/form-library/documentation/surveymodel#showCompletePage) property if you call one of the `options.showSave...` methods. This is required because the UI that indicates data saving progress is integrated into the complete page. If you hide the complete page, the UI also becomes invisible.
   * @see onPartialSend
   * @see doComplete
   * @see autoAdvanceAllowComplete
   */
  public onComplete: EventBase<SurveyModel, CompleteEvent> = this.addEvent<SurveyModel, CompleteEvent>();
  /**
   * An event that is raised before the survey displays a [preview of given answers](https://surveyjs.io/form-library/documentation/design-survey/create-a-multi-page-survey#preview-page). Use this event to cancel the preview.
   * @see showPreviewBeforeComplete
   * @see previewMode
   * @see showPreview
   * @see cancelPreview
   */
  public onShowingPreview: EventBase<SurveyModel, ShowingPreviewEvent> = this.addEvent<SurveyModel, ShowingPreviewEvent>();
  /**
   * An event that is raised before the survey navigates to a specified URL. Use this event to change the URL or cancel the navigation.
   * @see navigateToUrl
   * @see navigateToUrlOnCondition
   */
  public onNavigateToUrl: EventBase<SurveyModel, NavigateToUrlEvent> = this.addEvent<SurveyModel, NavigateToUrlEvent>();
  /**
   * An event that is raised when the survey [`state`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#state) changes to `"running"`.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/automatically-move-to-next-page-if-answer-selected/ (linkStyle))
   * @see firstPageIsStartPage
   */
  public onStarted: EventBase<SurveyModel, {}> = this.addEvent<SurveyModel, {}>();
  /**
   * An event that is raised to save incomplete survey results. Enable the [`partialSendEnabled`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#partialSendEnabled) property for this event to occur.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * Alternatively, you can handle the [`onCurrentPageChanged`](#onCurrentPageChanged) and [`onValueChanged`](#onValueChanged) events, as shown in the following demo: [Continue an Incomplete Survey](https://surveyjs.io/form-library/examples/survey-editprevious/).
   */
  public onPartialSend: EventBase<SurveyModel, {}> = this.addEvent<SurveyModel, {}>();
  /**
   * An event that is raised before the current page is switched.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * This event supports asynchronous operations. Declare the handler as `async` to run asynchronous logic; the survey will wait for the handler to resolve before switching pages. To block navigation, set `options.allow` to `false`; to display an error or notification message, assign a string to `options.message`.
   *
   * The example below shows how to save the last active page number on a server before switching pages:
   *
   * ```js
   * function postJson(url, data) {
   *   return fetch(url, {
   *     method: "POST",
   *     headers: { "Content-Type": "application/json; charset=utf-8" },
   *     body: JSON.stringify(data)
   *   });
   * }
   *
   * // ...
   * // Omitted: `SurveyModel` creation
   * // ...
   *
   * survey.onCurrentPageChanging.add(async (_, options) => {
   *   try {
   *     const response = await postJson(surveyServiceUrl + "/post/page-number/", {
   *       postId: surveyPostId,
   *       lastActivePageIndex: options.oldCurrentPage.visibleIndex
   *     });
   *     if (!response.ok) {
   *       options.allow = false;
   *       options.message = "Could not save the last page number";
   *     }
   *   } catch (e) {
   *     options.allow = false;
   *     options.message = e.message;
   *     console.error(e.message);
   *   }
   * });
   * ```
   * @see currentPageNo
   * @see nextPage
   * @see prevPage
   **/
  public onCurrentPageChanging: EventAsync<SurveyModel, CurrentPageChangingEvent> = this.addAsyncEvent<SurveyModel, CurrentPageChangingEvent>();
  /**
   * An event that is raised after the current page is switched.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/save-and-restore-user-responses-to-complete-survey/ (linkStyle))
   * @see currentPageNo
   * @see nextPage
   * @see prevPage
   */
  public onCurrentPageChanged: EventBase<SurveyModel, CurrentPageChangedEvent> = this.addEvent<SurveyModel, CurrentPageChangedEvent>();
  /**
   * An event that is raised before a question value is changed.
   * @see setValue
   */
  public onValueChanging: EventBase<SurveyModel, ValueChangingEvent> = this.addEvent<SurveyModel, ValueChangingEvent>();
  /**
   * An event that is raised after a question value is changed.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/save-and-restore-user-responses-to-complete-survey/ (linkStyle))
   *
   * To handle value changes in matrix cells or panels within a [Dynamic Panel](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model), use the [`onMatrixCellValueChanged`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#onMatrixCellValueChanged) or [`onDynamicPanelValueChanged`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#onDynamicPanelValueChanged) event.
   * @see setValue
   */
  public onValueChanged: EventBase<SurveyModel, ValueChangedEvent> = this.addEvent<SurveyModel, ValueChangedEvent>();
  /**
   * An event that is raised after a [variable](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#variables) or [calculated value](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#calculated-values) is changed.
   *
   * @see setVariable
   * @see calculatedValues
   */
  public onVariableChanged: EventBase<SurveyModel, VariableChangedEvent> = this.addEvent<SurveyModel, VariableChangedEvent>();
  /**
   * An event that is raised after question visibility is changed.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * Refer to the following help topic for information on how to implement conditional visibility: [Conditional Visibility](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#conditional-visibility).
   */
  public onQuestionVisibleChanged: EventBase<SurveyModel, QuestionVisibleChangedEvent> = this.addEvent<SurveyModel, QuestionVisibleChangedEvent>();
  public onVisibleChanged: EventBase<SurveyModel, any> = this.onQuestionVisibleChanged;
  /**
   * An event that is raised after page visibility is changed.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * Refer to the following help topic for information on how to implement conditional visibility: [Conditional Visibility](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#conditional-visibility).
   */
  public onPageVisibleChanged: EventBase<SurveyModel, PageVisibleChangedEvent> = this.addEvent<SurveyModel, PageVisibleChangedEvent>();
  /**
   * An event that is raised after panel visibility is changed.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * Refer to the following help topic for information on how to implement conditional visibility: [Conditional Visibility](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#conditional-visibility).
   */
  public onPanelVisibleChanged: EventBase<SurveyModel, PanelVisibleChangedEvent> = this.addEvent<SurveyModel, PanelVisibleChangedEvent>();
  /**
   * An event that is raised when the survey creates any new object derived from [`Question`](https://surveyjs.io/form-library/documentation/api-reference/question).
   *
   * In a survey, complex elements ([Dynamic Matrix](https://surveyjs.io/form-library/examples/questiontype-matrixdynamic/), [Multiple Text](https://surveyjs.io/form-library/examples/questiontype-multipletext/), and [Dynamic Panel](https://surveyjs.io/form-library/examples/questiontype-paneldynamic/)) are composed of questions. Use this event to customize any question regardless of which survey element it belongs to.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * To handle this event while the survey loads its JSON, pass a handler in the constructor's `events` object:
   *
   * ```js
   * import { Model } from "survey-core";
   *
   * const surveyJson = {
   *    // ...
   * };
   * const survey = new Model(surveyJson, {
   *   events: {
   *     onQuestionCreated: (sender, options) => {
   *       // Customize the new question
   *     }
   *   }
   * });
   * ```
   * @see onQuestionAdded
   */
  public onQuestionCreated: EventBase<SurveyModel, QuestionCreatedEvent> = this.addEvent<SurveyModel, QuestionCreatedEvent>();
  /**
   * An event that is raised when a new question is added to a panel or page.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * To handle this event while the survey loads its JSON, pass a handler in the constructor's `events` object:
   *
   * ```js
   * import { Model } from "survey-core";
   *
   * const surveyJson = {
   *    // ...
   * };
   * const survey = new Model(surveyJson, {
   *   events: {
   *     onQuestionAdded: (sender, options) => {
   *       // Handle the added question
   *     }
   *   }
   * });
   * ```
   * @see onQuestionCreated
   */
  public onQuestionAdded: EventBase<SurveyModel, QuestionAddedEvent> = this.addEvent<SurveyModel, QuestionAddedEvent>();
  /**
   * An event that is raised after a question is deleted from the survey.
   */
  public onQuestionRemoved: EventBase<SurveyModel, QuestionRemovedEvent> = this.addEvent<SurveyModel, QuestionRemovedEvent>();
  /**
   * An event that is raised when a new panel is added to a page.
   */
  public onPanelAdded: EventBase<SurveyModel, PanelAddedEvent> = this.addEvent<SurveyModel, PanelAddedEvent>();
  /**
   * An event that is raised after a panel is deleted from the survey.
   */
  public onPanelRemoved: EventBase<SurveyModel, PanelRemovedEvent> = this.addEvent<SurveyModel, PanelRemovedEvent>();
  /**
   * An event that is raised when a new page is added to the survey.
   * @see PanelModel
   */
  public onPageAdded: EventBase<SurveyModel, PageAddedEvent> = this.addEvent<SurveyModel, PageAddedEvent>();
  /**
   * An event that is raised when a [`RegexValidator`](https://surveyjs.io/form-library/documentation/api-reference/regexvalidator) instance is created. Use this event to customize the regular expression pattern and its flags.
   * @since 2.5.6
   */
  public onCreateRegexValidator: EventBase<SurveyModel, CreateRegexValidatorEvent> = this.addEvent<SurveyModel, CreateRegexValidatorEvent>();
  /**
   * An event that is raised when a question value is being validated. Use this event to add/remove/modify errors or specify a custom error message.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/add-custom-input-validation/ (linkStyle))
   * @see onServerValidateQuestions
   * @see onValidatePanel
   * @see onMatrixCellValidate
   */
  public onValidateQuestion: EventBase<SurveyModel, ValidateQuestionEvent> = this.addEvent<SurveyModel, ValidateQuestionEvent>();
  /**
   * @deprecated Use the [`onValidateQuestion`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#onValidateQuestion) property instead.
   * @hidden
   */
  public onSettingQuestionErrors: EventBase<SurveyModel, SettingQuestionErrorsEvent> = this.addEvent<SurveyModel, SettingQuestionErrorsEvent>();
  /**
   * Use this event to validate data on your server.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/javascript-server-side-form-validation/ (linkStyle))
   * @see onValidateQuestion
   * @see onValidatePanel
   * @see isValidatingOnServer
   */
  public onServerValidateQuestions: EventBase<SurveyModel, ServerValidateQuestionsEvent> = this.addEvent<SurveyModel, ServerValidateQuestionsEvent>();
  /**
   * An event that is raised when a panel is being validated. Use this event to add/remove/modify errors or specify a custom error message.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/add-custom-input-validation/ (linkStyle))
   * @see onValidateQuestion
   * @see onServerValidateQuestions
   */
  public onValidatePanel: EventBase<SurveyModel, ValidatePanelEvent> = this.addEvent<SurveyModel, ValidatePanelEvent>();
  /**
   * @deprecated Use the [`onValidateQuestion`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#onValidateQuestion), [`onValidatePanel`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#onValidatePanel), and [`onValidatePage`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#onValidatePage) events instead.
   * @hidden
   */
  public onErrorCustomText: EventBase<SurveyModel, ErrorCustomTextEvent> = this.addEvent<SurveyModel, ErrorCustomTextEvent>();
  /**
   * An event that is raised when a survey page is being validated. Use this event to add/remove/modify errors.
   * @since 2.0.0
   */
  public onValidatePage: EventBase<SurveyModel, ValidatePageEvent> = this.addEvent<SurveyModel, ValidatePageEvent>();
  /**
   * @deprecated Use the [`onValidatePage`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#onValidatePage) event instead.
   * @hidden
   */
  public onValidatedErrorsOnCurrentPage: EventBase<SurveyModel, ValidatedErrorsOnCurrentPageEvent> = this.onValidatePage;
  /**
   * An event that is raised when the survey processes HTML content. Handle this event to modify HTML content before displaying.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/add-html-form-field/ (linkStyle))
   * @see completedHtml
   * @see loadingHtml
   * @see [QuestionHtmlModel.html](https://surveyjs.io/form-library/documentation/api-reference/add-custom-html-to-survey#html)
   */
  public onProcessHtml: EventBase<SurveyModel, ProcessHtmlEvent> = this.addEvent<SurveyModel, ProcessHtmlEvent>(() => this.locStrsChanged());
  /**
   * Use this event to change a question's display text.
   */
  public onGetQuestionDisplayValue: EventBase<SurveyModel, GetQuestionDisplayValueEvent> = this.addEvent<SurveyModel, GetQuestionDisplayValueEvent>();
  /**
   * An event that is raised before the survey displays a question title. Handle this event to modify question titles.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * If you want to modify question numbers, handle the [`onGetQuestionNumber`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#onGetQuestionNumber) event.
   * @see requiredMark
   */
  public onGetQuestionTitle: EventBase<SurveyModel, GetQuestionTitleEvent> = this.addEvent<SurveyModel, GetQuestionTitleEvent>(() => this.locStrsChanged());
  /**
   * An event that is raised when the survey applies HTML tags to a survey, page, panel, and question title. Handle this event to change the HTML tag of individual titles.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * If you want to specify HTML tags for all titles, use the [`titleTags`](https://surveyjs.io/form-library/documentation/api-reference/settings#titleTags) object in [global settings](https://surveyjs.io/form-library/documentation/api-reference/settings).
   *
   * [View Demo](https://surveyjs.io/form-library/examples/survey-titletagnames/ (linkStyle))
   * @see onGetQuestionTitle
   * @see onGetQuestionNumber
   */
  public onGetTitleTagName: EventBase<SurveyModel, GetTitleTagNameEvent> = this.addEvent<SurveyModel, GetTitleTagNameEvent>();
  /**
   * An event that is raised before the survey calculates a question number. Handle this event to modify question numbers.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * If you want to hide question numbers, disable the [`showQuestionNumbers`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#showQuestionNumbers) property.
   * @see onGetQuestionTitle
   * @see questionStartIndex
   */
  public onGetQuestionNumber: EventBase<SurveyModel, GetQuestionNumberEvent> = this.addEvent<SurveyModel, GetQuestionNumberEvent>(() => this.resetVisibleIndexes());
  /**
   * @deprecated Use the [`onGetQuestionNumber`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#onGetQuestionNumber) event instead.
   * @hidden
   */
  public onGetQuestionNo: EventBase<SurveyModel, GetQuestionNumberEvent> = this.onGetQuestionNumber;
  /**
   * An event that is raised before the survey calculates a panel number. Handle this event to modify panel numbers.
   *
   * This event is raised only for the panels with a [specified title](https://surveyjs.io/form-library/documentation/api-reference/panel-model#title) and [visible number](https://surveyjs.io/form-library/documentation/api-reference/panel-model#showNumber).
   */
  public onGetPanelNumber: EventBase<SurveyModel, GetPanelNumberEvent> = this.addEvent<SurveyModel, GetPanelNumberEvent>(() => this.resetVisibleIndexes());
  /**
   * An event that is raised before the survey calculates a page number. Handle this event to modify page numbers.
   *
   * This event is raised only if the [`showPageNumbers`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#showPageNumbers) property is enabled.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   * @see onGetQuestionTitle
   * @see questionStartIndex
   */
  public onGetPageNumber: EventBase<SurveyModel, GetPageNumberEvent> = this.addEvent<SurveyModel, GetPageNumberEvent>();
  /**
   * An event that is raised before the survey displays progress text. Handle this event to change the progress text in code.
   * @see showProgressBar
   * @see progressBarLocation
   * @see progressBarType
   * @see getProgressInfo
   */
  public onGetProgressText: EventBase<SurveyModel, GetProgressTextEvent> = this.addEvent<SurveyModel, GetProgressTextEvent>(() => this.updateProgressText());
  /**
   * @deprecated Use the [`onGetProgressText`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#onGetProgressText) event instead.
   * @hidden
   */
  public onProgressText: EventBase<SurveyModel, ProgressTextEvent> = this.onGetProgressText;
  /**
   * An event that is raised to convert Markdown content to HTML.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/edit-survey-questions-markdown/ (linkStyle))
   */
  public onTextMarkdown: EventBase<SurveyModel, TextMarkdownEvent> = this.addEvent<SurveyModel, TextMarkdownEvent>(() => this.locStrsChanged());

  public onTextRenderAs: EventBase<SurveyModel, any> = this.addEvent<SurveyModel, any>();
  /**
   * @deprecated Self-hosted Form Library [no longer supports integration with SurveyJS Demo Service](https://surveyjs.io/stay-updated/release-notes/v2.0.0#form-library-removes-apis-for-integration-with-surveyjs-demo-service).
   * @hidden
   */
  public onSendResult: EventBase<SurveyModel, SendResultEvent> = this.addEvent<SurveyModel, SendResultEvent>();
  /**
   * @deprecated Self-hosted Form Library [no longer supports integration with SurveyJS Demo Service](https://surveyjs.io/stay-updated/release-notes/v2.0.0#form-library-removes-apis-for-integration-with-surveyjs-demo-service).
   * @hidden
   */
  public onGetResult: EventBase<SurveyModel, GetResultEvent> = this.addEvent<SurveyModel, GetResultEvent>();
  /**
   * An event that is raised when a respondent opens a dialog window to select files.
   * @see chooseFiles
   */
  public onOpenFileChooser: EventBase<SurveyModel, OpenFileChooserEvent> = this.addEvent<SurveyModel, OpenFileChooserEvent>();
  /**
   * An event that is raised when a [File Upload](https://surveyjs.io/form-library/documentation/api-reference/file-model) or [Signature](https://surveyjs.io/form-library/documentation/api-reference/signature-pad-model) question starts to upload a file. Applies only if [`storeDataAsText`](https://surveyjs.io/form-library/documentation/api-reference/file-model#storeDataAsText) is `false`. Use this event to upload files to your server.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * [File Upload Demo](https://surveyjs.io/form-library/examples/file-upload/ (linkStyle))
   *
   * [Signature Demo](https://surveyjs.io/form-library/examples/upload-signature-pad-data-to-server/ (linkStyle))
   * @see uploadFiles
   * @see onDownloadFile
   * @see onClearFiles
   */
  public onUploadFiles: EventBase<SurveyModel, UploadFilesEvent> = this.addEvent<SurveyModel, UploadFilesEvent>();
  /**
   * An event that is raised when a File Upload question starts to download a file. Use this event to implement file preview when your server stores only file names.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/store-file-names-in-survey-results/ (linkStyle))
   * @see downloadFile
   * @see onClearFiles
   * @see onUploadFiles
   */
  public onDownloadFile: EventBase<SurveyModel, DownloadFileEvent> = this.addEvent<SurveyModel, DownloadFileEvent>();
  /**
   * An event that is raised when users clear files in a [File Upload](https://surveyjs.io/form-library/documentation/api-reference/file-model) question or clear signature in a [Signature Pad](https://surveyjs.io/form-library/documentation/api-reference/signature-pad-model) question. Use this event to delete files from your server.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * [File Upload Demo](https://surveyjs.io/form-library/examples/file-upload/ (linkStyle))
   *
   * [Signature Pad Demo](https://surveyjs.io/form-library/examples/upload-signature-pad-data-to-server/ (linkStyle))
   * @see clearFiles
   * @see onDownloadFile
   * @see onUploadFiles
   */
  public onClearFiles: EventBase<SurveyModel, ClearFilesEvent> = this.addEvent<SurveyModel, ClearFilesEvent>();
  /**
   * An event that is raised after choices are loaded from a server but before they are assigned to a choice-based question, such as [Dropdown](https://surveyjs.io/form-library/documentation/api-reference/dropdown-menu-model) or [Checkboxes](https://surveyjs.io/form-library/documentation/api-reference/checkbox-question-model). Handle this event if you need to modify the loaded choices.
   * @since 2.0.0
   */
  public onChoicesLoaded: EventBase<SurveyModel, ChoicesLoadedEvent> = this.addEvent<SurveyModel, ChoicesLoadedEvent>();
  /**
   * @deprecated Use the [`onChoicesLoaded`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#onChoicesLoaded) event instead.
   * @hidden
   */
  public onLoadChoicesFromServer: EventBase<SurveyModel, LoadChoicesFromServerEvent> = this.onChoicesLoaded;

  /**
   * @deprecated Self-hosted Form Library [no longer supports integration with SurveyJS Demo Service](https://surveyjs.io/stay-updated/release-notes/v2.0.0#form-library-removes-apis-for-integration-with-surveyjs-demo-service).
   * @hidden
   */
  public onLoadedSurveyFromService: EventBase<SurveyModel, {}> = this.addEvent<SurveyModel, {}>();

  /**
   * An event that is raised when the survey processes [dynamic texts](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#dynamic-texts) and any text in curly brackets. Use this event, for instance, to substitute parameters in a RESTful URL with real values when you [load choices by URL](https://surveyjs.io/form-library/documentation/api-reference/checkbox-question-model#choicesByUrl).
   * @since 2.0.0
   */
  public onProcessDynamicText: EventBase<SurveyModel, ProcessDynamicTextEvent> = this.addEvent<SurveyModel, ProcessDynamicTextEvent>();
  /**
   * @deprecated Use the [`onProcessDynamicText`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#onProcessDynamicText) event instead.
   * @hidden
   */
  public onProcessTextValue: EventBase<SurveyModel, ProcessTextValueEvent> = this.onProcessDynamicText;

  /**
   * An event that is raised before rendering a question. Use it to override default question CSS classes.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/customize-survey-with-css/ (linkStyle))
   * @see css
   */
  public onUpdateQuestionCssClasses: EventBase<SurveyModel, UpdateQuestionCssClassesEvent> = this.addEvent<SurveyModel, UpdateQuestionCssClassesEvent>(() => this.currentPageUpdateElementCss());

  /**
   * An event that is raised before rendering a standalone panel and panels within [Dynamic Panel](https://surveyjs.io/form-library/examples/duplicate-group-of-fields-in-form/). Use it to override default panel CSS classes.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/customize-survey-with-css/ (linkStyle))
   * @see css
   */
  public onUpdatePanelCssClasses: EventBase<SurveyModel, UpdatePanelCssClassesEvent> = this.addEvent<SurveyModel, UpdatePanelCssClassesEvent>(() => this.currentPageUpdateElementCss());

  /**
   * An event that is raised before rendering a page. Use it to override default page CSS classes.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/customize-survey-with-css/ (linkStyle))
   * @see css
   */
  public onUpdatePageCssClasses: EventBase<SurveyModel, UpdatePageCssClassesEvent> = this.addEvent<SurveyModel, UpdatePageCssClassesEvent>(() => this.currentPageUpdateElementCss());

  /**
   * An event that is raised before rendering a choice item in Radio Button Group, Checkboxes and Rating Scale questions. Use it to override default CSS classes applied to choice items.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/customize-survey-with-css/ (linkStyle))
   * @see css
   */
  public onUpdateChoiceItemCss: EventBase<SurveyModel, UpdateChoiceItemCssEvent> = this.addEvent<SurveyModel, UpdateChoiceItemCssEvent>();
  /**
   * An event that is raised when a cell in a [Dynamic Matrix](https://surveyjs.io/form-library/documentation/api-reference/dynamic-matrix-table-question-model) or [Multi-Select Matrix](https://surveyjs.io/form-library/documentation/api-reference/matrix-table-with-dropdown-list) is prepared for rendering or when its row's data changes. Use it to override the default CSS classes applied to the cell's `<td>` element.
   * @see css
   * @see onUpdateMatrixRowCss
   * @since 3.2.8
   */
  public onUpdateMatrixCellCss: EventBase<SurveyModel, UpdateMatrixCellCssEvent> = this.addEvent<SurveyModel, UpdateMatrixCellCssEvent>();
  /**
   * An event that is raised when a row in a [Dynamic Matrix](https://surveyjs.io/form-library/documentation/api-reference/dynamic-matrix-table-question-model) or [Multi-Select Matrix](https://surveyjs.io/form-library/documentation/api-reference/matrix-table-with-dropdown-list) is prepared for rendering or when its data changes. Use it to override the default CSS classes applied to the row's `<tr>` element.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * > This event is raised only in the horizontal layout, where each rendered matrix row represents one record. When [`transposeData`](https://surveyjs.io/form-library/documentation/api-reference/dynamic-matrix-table-question-model#transposeData) switches the matrix to the vertical layout, each rendered row represents a matrix column. Use [`onUpdateMatrixCellCss`](#onUpdateMatrixCellCss) to style individual matrix cells in that layout.
   * @see css
   * @see onUpdateMatrixCellCss
   * @since 3.2.8
   */
  public onUpdateMatrixRowCss: EventBase<SurveyModel, UpdateMatrixRowCssEvent> = this.addEvent<SurveyModel, UpdateMatrixRowCssEvent>();

  /**
   * An event that is raised after the survey is rendered to the DOM. Use this event to modify survey markup.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/survey-animation/ (linkStyle))
   */
  public onAfterRenderSurvey: EventBase<SurveyModel, AfterRenderSurveyEvent> = this.addEvent<SurveyModel, AfterRenderSurveyEvent>();

  public onAfterRenderHeader: EventBase<SurveyModel, any> = this.addEvent<SurveyModel, any>();

  /**
   * An event that is raised after a page is rendered to the DOM. Use it to modify page markup.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/survey-afterrender/ (linkStyle))
   */
  public onAfterRenderPage: EventBase<SurveyModel, AfterRenderPageEvent> = this.addEvent<SurveyModel, AfterRenderPageEvent>();

  /**
   * An event that is raised after a question is rendered to the DOM. Use it to modify question markup.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/survey-afterrender/ (linkStyle))
   */
  public onAfterRenderQuestion: EventBase<SurveyModel, AfterRenderQuestionEvent> = this.addEvent<SurveyModel, AfterRenderQuestionEvent>();

  /**
   * An event that is raised after a question with a single input field is rendered to the DOM. Use it to modify question markup.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * > This event is not raised for questions without input fields ([HTML](https://surveyjs.io/form-library/documentation/questionhtmlmodel), [Image](https://surveyjs.io/form-library/documentation/questionimagemodel)) or questions with multiple input fields ([Matrix](https://surveyjs.io/form-library/documentation/questionmatrixmodel), [Multiple Text](https://surveyjs.io/form-library/documentation/questionmultipletextmodel)).
   */
  public onAfterRenderQuestionInput: EventBase<SurveyModel, AfterRenderQuestionInputEvent> = this.addEvent<SurveyModel, AfterRenderQuestionInputEvent>();

  /**
   * An event that is raised after a panel is rendered to the DOM. Use it to modify panel markup.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * > This event is raised for static [Panels](https://surveyjs.io/form-library/examples/set-properties-on-multiple-questions-using-panel/) as well as panels within a [Dynamic Panel](https://surveyjs.io/form-library/examples/duplicate-group-of-fields-in-form/).
   */
  public onAfterRenderPanel: EventBase<SurveyModel, AfterRenderPanelEvent> = this.addEvent<SurveyModel, AfterRenderPanelEvent>();

  /**
   * An event that is raised when an element (input field, checkbox, radio button) within a question gets focus.
   * @see onFocusInPanel
   * @see autoFocusFirstQuestion
   * @see focusQuestion
   */
  public onFocusInQuestion: EventBase<SurveyModel, FocusInQuestionEvent> = this.addEvent<SurveyModel, FocusInQuestionEvent>();
  /**
   * An event that is raised when an element within a panel gets focus.
   * @see onFocusInQuestion
   * @see autoFocusFirstQuestion
   * @see focusQuestion
   */
  public onFocusInPanel: EventBase<SurveyModel, FocusInPanelEvent> = this.addEvent<SurveyModel, FocusInPanelEvent>();

  /**
   * An event that is raised before a [choice item](https://surveyjs.io/form-library/documentation/api-reference/questionselectbase#choices) is displayed. Use this event to change the visibility of individual choice items in [Checkboxes](https://surveyjs.io/form-library/documentation/api-reference/checkbox-question-model), [Dropdown](https://surveyjs.io/form-library/documentation/api-reference/dropdown-menu-model), [Radio Button Group](https://surveyjs.io/form-library/documentation/api-reference/radio-button-question-model), and other similar question types.
   */
  public onShowingChoiceItem: EventBase<SurveyModel, ShowingChoiceItemEvent> = this.addEvent<SurveyModel, ShowingChoiceItemEvent>(() => this.rebuildQuestionChoices());

  /**
   * Use this event to load choice items in [Dropdown](https://surveyjs.io/form-library/documentation/questiondropdownmodel) and [Tag Box](https://surveyjs.io/form-library/documentation/questiontagboxmodel) questions on demand.
   *
   * This event is raised only for those questions that have the [`choicesLazyLoadEnabled`](https://surveyjs.io/form-library/documentation/questiondropdownmodel#choicesLazyLoadEnabled) property set to `true`.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/lazy-loading-dropdown/ (linkStyle))
   */
  public onChoicesLazyLoad: EventBase<SurveyModel, ChoicesLazyLoadEvent> = this.addEvent<SurveyModel, ChoicesLazyLoadEvent>();

  /**
   * An event that is raised each time a search string in a [Dropdown](https://surveyjs.io/form-library/documentation/api-reference/dropdown-menu-model) or [Tag Box](https://surveyjs.io/form-library/documentation/api-reference/dropdown-tag-box-model) question changes. Use this event to implement custom filtering of choice options.
   * @see [QuestionDropdownModel.searchEnabled](https://surveyjs.io/form-library/documentation/api-reference/dropdown-menu-model#searchEnabled)
   * @see [QuestionDropdownModel.searchMode](https://surveyjs.io/form-library/documentation/api-reference/dropdown-menu-model#searchMode)
   */
  public onChoicesSearch: EventBase<SurveyModel, ChoicesSearchEvent> = this.addEvent<SurveyModel, ChoicesSearchEvent>();

  /**
   * Use this event to load a display text for the [default choice item](https://surveyjs.io/form-library/documentation/questiondropdownmodel#defaultValue) in [Dropdown](https://surveyjs.io/form-library/documentation/questiondropdownmodel) and [Tag Box](https://surveyjs.io/form-library/documentation/questiontagboxmodel) questions.
   *
   * If you load choices from a server (use [`choicesByUrl`](https://surveyjs.io/form-library/documentation/questiondropdownmodel#choicesByUrl) or [`onChoicesLazyLoad`](https://surveyjs.io/form-library/documentation/surveymodel#onChoicesLazyLoad)), display texts become available only when data is loaded, which does not happen until a user opens the drop-down menu. However, a display text for a default choice item is required before that. In this case, you can load data individually for the default item within the `onGetChoiceDisplayValue` event handler.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/lazy-loading-dropdown/ (linkStyle))
   */
  public onGetChoiceDisplayValue: EventBase<SurveyModel, GetChoiceDisplayValueEvent> = this.addEvent<SurveyModel, GetChoiceDisplayValueEvent>();

  /**
   * An event that is raised after a new row is added to a [Dynamic Matrix](https://surveyjs.io/form-library/examples/questiontype-matrixdynamic/).
   */
  public onMatrixRowAdded: EventBase<SurveyModel, MatrixRowAddedEvent> = this.addEvent<SurveyModel, MatrixRowAddedEvent>();

  /**
   * An event that is raised before a new row is added to a [Dynamic Matrix](https://surveyjs.io/form-library/examples/questiontype-matrixdynamic/).
   */
  public onMatrixRowAdding: EventBase<SurveyModel, MatrixBeforeRowAddedEvent> = this.addEvent<SurveyModel, MatrixBeforeRowAddedEvent>();
  /**
   * @deprecated Use the [`onMatrixRowAdding`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#onMatrixRowAdding) event instead.
   * @hidden
   */
  public onMatrixBeforeRowAdded: EventBase<SurveyModel, MatrixBeforeRowAddedEvent> = this.onMatrixRowAdding;

  /**
   * An event that is raised before a row is deleted from a [Dynamic Matrix](https://surveyjs.io/form-library/examples/questiontype-matrixdynamic/). You can cancel row deletion and clear row data instead.
   * @see onMatrixRenderRemoveButton
   */
  public onMatrixRowRemoving: EventBase<SurveyModel, MatrixRowRemovingEvent> = this.addEvent<SurveyModel, MatrixRowRemovingEvent>();

  /**
   * An event that is raised after a row is deleted from a [Dynamic Matrix](https://surveyjs.io/form-library/examples/questiontype-matrixdynamic/).
   * @see onMatrixRenderRemoveButton
   */
  public onMatrixRowRemoved: EventBase<SurveyModel, MatrixRowRemovedEvent> = this.addEvent<SurveyModel, MatrixRowRemovedEvent>();

  /**
   * An event that is raised before rendering the Remove button in a row of a [Dynamic Matrix](https://surveyjs.io/form-library/examples/questiontype-matrixdynamic/). Use this event to hide the Remove button for individual matrix rows.
   * @see onMatrixRowRemoving
   * @see onMatrixRowRemoved
   */
  public onMatrixRenderRemoveButton: EventBase<SurveyModel, MatrixAllowRemoveRowEvent> = this.addEvent<SurveyModel, MatrixAllowRemoveRowEvent>();
  /**
   * @deprecated Use the [`onMatrixRenderRemoveButton`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#onMatrixRenderRemoveButton) event instead.
   * @hidden
   */
  public onMatrixAllowRemoveRow: EventBase<SurveyModel, MatrixAllowRemoveRowEvent> = this.onMatrixRenderRemoveButton;
  /**
   * An event that is raised after the visibility of an [expandable detail section](https://surveyjs.io/form-library/examples/add-expandable-details-section-under-matrix-rows/) is changed. This event can be raised for [Multi-Select](https://surveyjs.io/form-library/documentation/api-reference/matrix-table-with-dropdown-list) and [Dynamic Matrix](https://surveyjs.io/form-library/documentation/api-reference/dynamic-matrix-table-question-model) questions.
   */
  public onMatrixDetailPanelVisibleChanged: EventBase<SurveyModel, MatrixDetailPanelVisibleChangedEvent> = this.addEvent<SurveyModel, MatrixDetailPanelVisibleChangedEvent>();
  /**
   * An event that is raised before a cell in a [Multi-Select Matrix](https://surveyjs.io/form-library/examples/questiontype-matrixdropdown/) or [Dynamic Matrix](https://surveyjs.io/form-library/examples/questiontype-matrixdynamic/) is created. Use this event to change the type of individual matrix cells.
   * @see onAfterRenderMatrixCell
   */
  public onMatrixCellCreating: EventBase<SurveyModel, MatrixCellCreatingEvent> = this.addEvent<SurveyModel, MatrixCellCreatingEvent>();

  /**
    * An event that is raised after a cell in a [Multi-Select Matrix](https://surveyjs.io/form-library/examples/questiontype-matrixdropdown/) or [Dynamic Matrix](https://surveyjs.io/form-library/examples/questiontype-matrixdynamic/) is created.
    * @see onAfterRenderMatrixCell
    */
  public onMatrixCellCreated: EventBase<SurveyModel, MatrixCellCreatedEvent> = this.addEvent<SurveyModel, MatrixCellCreatedEvent>();

  /**
   * An event that is raised after a cell in a [Multi-Select Matrix](https://surveyjs.io/form-library/examples/questiontype-matrixdropdown/) or [Dynamic Matrix](https://surveyjs.io/form-library/examples/questiontype-matrixdynamic/) is rendered to the DOM.
   * @see onMatrixCellCreated
   */
  public onAfterRenderMatrixCell: EventBase<SurveyModel, MatrixAfterCellRenderEvent> = this.addEvent<SurveyModel, MatrixAfterCellRenderEvent>();
  /**
   * @deprecated Use the [`onAfterRenderMatrixCell`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#onAfterRenderMatrixCell) event instead.
   * @hidden
   */
  public onMatrixAfterCellRender: EventBase<SurveyModel, MatrixAfterCellRenderEvent> = this.onAfterRenderMatrixCell;

  /**
   * An event that is raised after a cell value is changed in a [Multi-Select Matrix](https://surveyjs.io/form-library/examples/questiontype-matrixdropdown/) or [Dynamic Matrix](https://surveyjs.io/form-library/examples/questiontype-matrixdynamic/).
   * @see onMatrixRowAdding
   */
  public onMatrixCellValueChanged: EventBase<SurveyModel, MatrixCellValueChangedEvent> = this.addEvent<SurveyModel, MatrixCellValueChangedEvent>();

  /**
   * An event that is raised before a cell value is changed in a [Multi-Select Matrix](https://surveyjs.io/form-library/examples/questiontype-matrixdropdown/) or [Dynamic Matrix](https://surveyjs.io/form-library/examples/questiontype-matrixdynamic/). Use this event to change the cell value.
   * @see onMatrixRowAdding
   */
  public onMatrixCellValueChanging: EventBase<SurveyModel, MatrixCellValueChangingEvent> = this.addEvent<SurveyModel, MatrixCellValueChangingEvent>();

  /**
   * An event that is raised for [Multi-Select Matrix](https://surveyjs.io/form-library/examples/questiontype-matrixdropdown/) and [Dynamic Matrix](https://surveyjs.io/form-library/examples/questiontype-matrixdynamic/) questions when they validate a cell value. Use this event to display a custom error message based on a condition.
   * @see onMatrixRowAdding
   */
  public onMatrixCellValidate: EventBase<SurveyModel, MatrixCellValidateEvent> = this.addEvent<SurveyModel, MatrixCellValidateEvent>();

  /**
   * An event that is raised after a new column is added to a [Multi-Select Matrix](https://surveyjs.io/form-library/examples/questiontype-matrixdropdown/) or [Dynamic Matrix](https://surveyjs.io/form-library/examples/questiontype-matrixdynamic/).
   */
  public onMatrixColumnAdded: EventBase<SurveyModel, MatrixColumnAddedEvent> = this.addEvent<SurveyModel, MatrixColumnAddedEvent>();
  /**
   * An event that is raised on adding a new item in Multiple Text question.
   */
  public onMultipleTextItemAdded: EventBase<SurveyModel, MultipleTextItemAddedEvent> = this.addEvent<SurveyModel, MultipleTextItemAddedEvent>();
  /**
   * An event that is raised after a new panel is added to a [Dynamic Panel](https://surveyjs.io/form-library/examples/questiontype-paneldynamic/) question.
   */
  public onDynamicPanelAdded: EventBase<SurveyModel, DynamicPanelModifiedEvent> = this.addEvent<SurveyModel, DynamicPanelModifiedEvent>();

  /**
   * An event that is raised after a panel is deleted from a [Dynamic Panel](https://surveyjs.io/form-library/examples/questiontype-paneldynamic/) question.
   */
  public onDynamicPanelRemoved: EventBase<SurveyModel, DynamicPanelModifiedEvent> = this.addEvent<SurveyModel, DynamicPanelModifiedEvent>();
  /**
   * An event that is raised before a panel is deleted from a [Dynamic Panel](https://surveyjs.io/form-library/examples/questiontype-paneldynamic/) question. Use this event to cancel the deletion.
   */
  public onDynamicPanelRemoving: EventBase<SurveyModel, DynamicPanelRemovingEvent> = this.addEvent<SurveyModel, DynamicPanelRemovingEvent>();
  /**
  * An event that is raised every second while the timer is running.
  *
  * Use the [`timeSpent`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#timeSpent) property to find out how many seconds have elapsed.
  * @see timeLimit
  * @see timeLimitPerPage
  * @see showTimer
  * @see timerLocation
  * @see startTimer
  */
  public onTimerTick: EventBase<SurveyModel, {}> = this.addEvent<SurveyModel, {}>();
  /**
   * @deprecated Use the [`onTimerTick`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#onTimerTick) event instead.
   * @hidden
   */
  public onTimer: EventBase<SurveyModel, {}> = this.onTimerTick;

  public onTimerPanelInfoText: EventBase<SurveyModel, any> = this.addEvent<SurveyModel, any>();

  /**
   * An event that is raised after a value is changed in a panel within a [Dynamic Panel](https://surveyjs.io/form-library/examples/questiontype-paneldynamic/) question.
   * @since 2.0.0
   */
  public onDynamicPanelValueChanged: EventBase<SurveyModel, DynamicPanelItemValueChangedEvent> = this.addEvent<SurveyModel, DynamicPanelValueChangedEvent>();

  /**
   * An event raised when an operation on a question's records fails. Supported by [Multi-Select Matrix](https://surveyjs.io/form-library/documentation/api-reference/matrix-table-with-dropdown-list), [Dynamic Matrix](https://surveyjs.io/form-library/documentation/api-reference/dynamic-matrix-table-question-model), and [Dynamic Panel](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model).
   *
   * Use this event to handle failed [data source](https://surveyjs.io/form-library/documentation/api-reference/dynamic-matrix-table-question-model#dataSource) requests, invalid record filters, or attempts to change a record outside the loaded page.
   * @since 3.3.1
   */
  public onDataSourceError: EventBase<SurveyModel, DataSourceErrorEvent> = this.addEvent<SurveyModel, DataSourceErrorEvent>();
  // Raised when a Filter Control asks the application's model for a filter (Create and Edit in the
  // preset dialogs) - see FilterAIRequestEvent. SurveyJS never calls a model: the handler sends systemPrompt
  // and messages to one and passes the answer to callback. The control offers AI only while this
  // event has a handler.
  public onAIFilterRequest: EventBase<SurveyModel, FilterAIRequestEvent> = this.addEvent<SurveyModel, FilterAIRequestEvent>();
  /**
   * @deprecated Use the [`onDynamicPanelValueChanged`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#onDynamicPanelValueChanged) event instead.
   * @hidden
   */
  public onDynamicPanelItemValueChanged: EventBase<SurveyModel, DynamicPanelItemValueChangedEvent> = this.onDynamicPanelValueChanged;
  /**
   * An event that is raised before a value is changed in a panel within a [Dynamic Panel](https://surveyjs.io/form-library/examples/questiontype-paneldynamic/) question.
   * @since 2.0.0
   */
  public onDynamicPanelValueChanging: EventBase<SurveyModel, DynamicPanelValueChangingEvent> = this.addEvent<SurveyModel, DynamicPanelValueChangingEvent>();

  /**
   * An event that is raised before a [Dynamic Panel](https://surveyjs.io/form-library/examples/questiontype-paneldynamic/) renders [tab titles](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model#templateTabTitle). Use this event to change individual tab titles.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/tabbed-interface-for-duplicate-group-option/ (linkStyle))
   */
  public onGetDynamicPanelTabTitle: EventBase<SurveyModel, DynamicPanelGetTabTitleEvent> = this.addEvent<SurveyModel, DynamicPanelGetTabTitleEvent>();

  /**
   * An event that is raised after the current panel is changed in a [Dynamic Panel](https://surveyjs.io/form-library/examples/questiontype-paneldynamic/) question.
   */
  public onDynamicPanelCurrentIndexChanged: EventBase<SurveyModel, DynamicPanelCurrentIndexChangedEvent> = this.addEvent<SurveyModel, DynamicPanelCurrentIndexChangedEvent>();

  /**
   * An event that is raised to define whether a question answer is correct. Applies only to [quiz surveys](https://surveyjs.io/form-library/documentation/design-survey/create-a-quiz).
   */
  public onCheckAnswerCorrect: EventBase<SurveyModel, CheckAnswerCorrectEvent> = this.addEvent<SurveyModel, CheckAnswerCorrectEvent>();
  /**
   * @deprecated Use the [`onCheckAnswerCorrect`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#onCheckAnswerCorrect) event instead.
   * @hidden
   */
  public onIsAnswerCorrect: EventBase<SurveyModel, IsAnswerCorrectEvent> = this.onCheckAnswerCorrect;

  /**
   * An event that is raised when users drag and drop survey elements while designing the survey in [Survey Creator](https://surveyjs.io/survey-creator/documentation/overview). Use this event to control drag and drop operations.
   * @see isDesignMode
   */
  public onDragDropAllow: EventBase<SurveyModel, DragDropAllowEvent> = this.addEvent<SurveyModel, DragDropAllowEvent>();
  public onMatrixRowDragOver: EventBase<SurveyModel, MatrixRowDragOverEvent> = this.addEvent<SurveyModel, MatrixRowDragOverEvent>();
  /**
   * An event that is raised when an [expression](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#expressions) is about to be evaluated. Use this event to intercept or cancel the evaluation.
   * @since 2.3.4
   */
  public onExpressionRunning: EventBase<SurveyModel, ExpressionRunningEvent> = this.addEvent<SurveyModel, ExpressionRunningEvent>();
  /**
   * An event this is raised before a survey element (usually page) is scrolled to the top. Use this event to cancel the scroll operation.
   */
  public onScrollToTop: EventBase<SurveyModel, ScrollToTopEvent> = this.addEvent<SurveyModel, ScrollToTopEvent>();
  /**
   * @deprecated Use the [`onScrollToTop`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#onScrollToTop) event instead.
   * @hidden
   */
  public onScrollingElementToTop: EventBase<SurveyModel, ScrollingElementToTopEvent> = this.onScrollToTop;

  public onLocaleChangedEvent: EventBase<SurveyModel, {}> = this.addEvent<SurveyModel, {}>();

  /**
   * An event that allows you to add, delete, or modify actions in a question title.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/survey-titleactions/ (linkStyle))
   * @see [IAction](https://surveyjs.io/form-library/documentation/api-reference/iaction)
  */
  public onGetQuestionTitleActions: EventBase<SurveyModel, GetQuestionTitleActionsEvent> = this.addEvent<SurveyModel, GetQuestionTitleActionsEvent>();

  /**
   * An event that allows you to add, delete, or modify actions in a panel title.
   * @see [IAction](https://surveyjs.io/form-library/documentation/api-reference/iaction)
   */
  public onGetPanelTitleActions: EventBase<SurveyModel, GetPanelTitleActionsEvent> = this.addEvent<SurveyModel, GetPanelTitleActionsEvent>();

  /**
   * An event that allows you to add, delete, or modify actions in a page title.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/modify-titles-of-survey-elements/ (linkStyle))
   * @see [IAction](https://surveyjs.io/form-library/documentation/api-reference/iaction)
   */
  public onGetPageTitleActions: EventBase<SurveyModel, GetPageTitleActionsEvent> = this.addEvent<SurveyModel, GetPageTitleActionsEvent>();

  /**
   * An event that allows you to add, delete, or modify actions in the footer of a [Panel](https://surveyjs.io/form-library/documentation/panelmodel). This panel may belong to a [Dynamic Panel](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model) or be a standalone survey element.
   * @see [IAction](https://surveyjs.io/form-library/documentation/api-reference/iaction)
   */
  public onGetPanelFooterActions: EventBase<SurveyModel, GetPanelFooterActionsEvent> = this.addEvent<SurveyModel, GetPanelFooterActionsEvent>();
  /**
   * An event that allows you to add, delete, or modify actions in rows of a [Dynamic Matrix](https://surveyjs.io/form-library/examples/questiontype-matrixdynamic/).
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/employee-information-form/ (linkStyle))
   * @see [IAction](https://surveyjs.io/form-library/documentation/api-reference/iaction)
   */
  public onGetMatrixRowActions: EventBase<SurveyModel, GetMatrixRowActionsEvent> = this.addEvent<SurveyModel, GetMatrixRowActionsEvent>();

  public onElementContentVisibilityChanged: EventBase<SurveyModel, any> = this.addEvent<SurveyModel, any>();
  /**
   * An event that is raised when the [state of the survey UI](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#uiState) changes.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * To access the current UI state, use the [`uiState`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#uiState) property:
   *
   * ```js
   * // ...
   * // Omitted: `SurveyModel` creation
   * // ...
   *
   * survey.onUIStateChanged.add((_, options) => {
   *   const state = survey.uiState;
   *   // Save the state in a storage
   * });
   * ```
   *
   * [View Demo](https://surveyjs.io/form-library/examples/save-and-restore-user-responses-to-complete-survey/ (linkStyle))
   * @since 2.4.0
   */
  public onUIStateChanged: EventBase<SurveyModel, UIStateChangedEvent> = this.addEvent<SurveyModel, UIStateChangedEvent>();

  /**
   * An event that is raised before an [Expression](https://surveyjs.io/form-library/documentation/api-reference/expression-model) question displays a value. Use this event to override the display value.
   */
  public onGetExpressionDisplayValue: EventBase<SurveyModel, GetExpressionDisplayValueEvent> = this.addEvent<SurveyModel, GetExpressionDisplayValueEvent>();

  public onCheckSingleInputPerPageMode: EventBase<SurveyModel, CheckSingleInputPerPageModeEvent> = this.addEvent<SurveyModel, CheckSingleInputPerPageModeEvent>();
  public onGetLoopQuestions: EventBase<SurveyModel, GetLoopQuestionsEvent> = this.addEvent<SurveyModel, GetLoopQuestionsEvent>();

  /**
   * An event that is raised after the visibility of a popup is changed.
   *
   * This event can be raised for [Single-](https://surveyjs.io/form-library/documentation/api-reference/dropdown-menu-model) and [Multi-Select Dropdown](https://surveyjs.io/form-library/documentation/api-reference/dropdown-tag-box-model) questions and [Rating Scale](https://surveyjs.io/form-library/documentation/api-reference/rating-scale-question-model) questions [rendered as drop-down menus](https://surveyjs.io/form-library/documentation/api-reference/rating-scale-question-model#displayMode), and [Multi-Select Matrix](https://surveyjs.io/form-library/documentation/api-reference/matrix-table-with-dropdown-list) questions that contain columns of the `"dropdown"` or `"tagbox"` [`cellType`](https://surveyjs.io/form-library/documentation/api-reference/matrix-table-with-dropdown-list#cellType).
   */
  public onPopupVisibleChanged: EventBase<SurveyModel, PopupVisibleChangedEvent> = this.addEvent<SurveyModel, PopupVisibleChangedEvent>();

  /**
   * An event that is raised when users open a drop-down menu.
   *
   * This event can be raised for [Single-](https://surveyjs.io/form-library/documentation/api-reference/dropdown-menu-model) and [Multi-Select Dropdown](https://surveyjs.io/form-library/documentation/api-reference/dropdown-tag-box-model) questions, [Rating Scale](https://surveyjs.io/form-library/documentation/api-reference/rating-scale-question-model) questions [rendered as drop-down menus](https://surveyjs.io/form-library/documentation/api-reference/rating-scale-question-model#displayMode), and [Multi-Select Matrix](https://surveyjs.io/form-library/documentation/api-reference/matrix-table-with-dropdown-list) questions that contain columns of the `"dropdown"` or `"tagbox"` [`cellType`](https://surveyjs.io/form-library/documentation/api-reference/matrix-table-with-dropdown-list#cellType). Handle this event to change the drop-down menu type for specific questions or device types.
   */
  public onOpenDropdownMenu: EventBase<SurveyModel, OpenDropdownMenuEvent> = this.addEvent<SurveyModel, OpenDropdownMenuEvent>();

  public onElementWrapperComponentName: EventBase<SurveyModel, any> = this.addEvent<SurveyModel, any>();
  public onElementWrapperComponentData: EventBase<SurveyModel, any> = this.addEvent<SurveyModel, any>();
  /**
   * An event that is raised when users add a custom choice option to a [Single-](https://surveyjs.io/form-library/documentation/api-reference/dropdown-menu-model) or [Multi-Select Dropdown](https://surveyjs.io/form-library/documentation/api-reference/dropdown-tag-box-model) question. Handle this event to save the choice option in a data storage.
   *
   * For information on event handler parameters, refer to descriptions within the interface.
   *
   * To let users add their own choice options, enable the [`allowCustomChoices`](https://surveyjs.io/form-library/documentation/api-reference/dropdown-menu-model#allowCustomChoices) property for individual dropdown questions.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/dropdown-custom-choice-options/ (linkStyle))
   * @since 2.0.4
   */
  public onCreateCustomChoiceItem: EventBase<SurveyModel, CreateCustomChoiceItemEvent> = this.addEvent<SurveyModel, CreateCustomChoiceItemEvent>();
  //#endregion

  constructor(jsonObj: any = null, options?: ISurveyOptions) {
    super();

    this.createNewArray(
      "pages",
      (value: PageModel) => {
        if (value.isReadyForCleanChangedCallback) {
          value.isReadyForCleanChangedCallback();
        }
        this.questionTriggersChanged();
        this.doOnPageAdded(value);
      },
      (value: PageModel) => {
        // The page leaves the pages now, even when doOnPageRemoved runs later
        this.rootDataScope.elementRemoved(this.containerRemovedFromIndex(value));
        this.questionTriggersChanged();
        if (!value.isReadyForClean) {
          value.isReadyForCleanChangedCallback = () => {
            this.doOnPageRemoved(value);
            value.isReadyForCleanChangedCallback = undefined;
          };
        } else {
          this.doOnPageRemoved(value);
        }
      }
    );
    // The options are read once, before the JSON loads, and cannot change later. A value that is not a plain object is ignored.
    warnUnknownSurveyOptions(options);
    if (isPlainObject(options)) {
      // Everything loaded reads the survey's own property defaults
      this.setPropertyDefaults(options.propertyDefaults);
      this.runtimeSettingsValues.setValues(options.runtimeSettings);
    }
    // After the settings and before the JSON loads, so the handlers receive the events raised while it loads.
    addEventHandlersFromOptions(this, options);

    if (jsonObj) {
      if (typeof jsonObj === "string" || jsonObj instanceof String) {
        jsonObj = JSON.parse(jsonObj as string);
      }
      if (jsonObj && jsonObj.clientId) {
        this.clientId = jsonObj.clientId;
      }
      this.fromJSON(jsonObj);
      if (this.surveyId) {
        this.loadSurveyFromService(this.surveyId, this.clientId);
      }
    }

    this.applyTheme(DefaultTheme);
    // Not options: the old, undocumented renderedElement argument. render() is still called, without it.
    if (!!options && !isPlainObject(options)) {
      this.render();
    }
    this.updateCss();
    this.setCalculatedWidthModeUpdater();
  }
  private idGeneratorValue: SurveyIdGenerator;
  public get idGenerator(): SurveyIdGenerator {
    if (!this.idGeneratorValue) {
      this.idGeneratorValue = new SurveyIdGenerator();
    }
    return this.idGeneratorValue;
  }
  protected getIdGenerator(): SurveyIdGenerator { return this.idGenerator; }
  /**
   * A prefix prepended to every HTML `id` attribute generated for survey elements.
   *
   * Assign a unique prefix to each survey when rendering **multiple surveys on the same page** to prevent duplicate `id` attributes. Leave this property empty (default value) if you render a single survey on the page.
   *
   * Set this property *before* rendering the survey.
   *
   * Default value: `""`
   * @since 3.0.0
   */
  public get elementIdPrefix(): string { return this.getPropertyValue("elementIdPrefix", ""); }
  public set elementIdPrefix(val: string) {
    this.setPropertyValue("elementIdPrefix", val || "");
  }
  public getElementId(id: string): string {
    return (this.elementIdPrefix || "") + id;
  }
  matrixDragHandleArea: string;
  locEditText: LocalizableString;
  protected onPropertyValueChanged(name: string, oldValue: any, newValue: any): void {
    super.onPropertyValueChanged(name, oldValue, newValue);
    if (name === "questionsOnPageMode") {
      this.resetProgressTotal();
      this.onQuestionsOnPageModeChanged(oldValue);
    }
    if (name === "locale") {
      this.onSurveyLocaleChanged();
    }
    if (name === "randomSeed") {
      this.randomSeedChanged();
    }
    if (name === "firstPageIsStartPage") {
      this.onFirstPageIsStartedChanged();
    }
    if (name === "readOnly") {
      this.onReadOnlyChanged();
    }
    if (name === "readOnlyMode") {
      this.pages.forEach(page => page.onReadOnlyModeChanged());
    }
    if (name === "dataNesting") {
      this.rootDataScope.dataScopeChanged();
    }
    const resetVisibleIndexesProps = ["questionStartIndex", "requiredMark", "questionTitlePattern"];
    if (resetVisibleIndexesProps.indexOf(name) > -1) {
      this.resetVisibleIndexes();
    }
    const updateStateProps = ["isLoading", "isCompleted", "isCompletedBefore", "readOnly", "isStartedState", "currentPage", "isShowingPreview"];
    if (updateStateProps.indexOf(name) > -1) {
      this.updateState();
    }
    if (name === "state") {
      this.dropHeldCompletion();
    }
    const curPageStateProps = ["state", "currentPage", "showPreviewBeforeComplete"];
    if (curPageStateProps.indexOf(name) > -1) {
      this.onStateAndCurrentPageChanged();
    }
    if (name === "logoPosition") {
      this.updateHasLogo();
    }
    if (name === "backgroundImage") {
      this.resetPropertyValue("renderBackgroundImage");
    }
    const bgProps = ["backgroundImage", "backgroundOpacity", "backgroundImageFit", "fitToContainer", "backgroundImageAttachment"];
    if (bgProps.indexOf(name) > -1) {
      this.resetPropertyValue("backgroundImageStyle");
    }
    if (name === "showPrevButton" || name === "showCompleteButton") {
      this.updateButtonsVisibility();
    }
  }
  private currentPageUpdateElementCss(): void {
    this.currentPage && this.currentPage.updateElementCss();
  }
  private tocModelValue: TOCModel;
  public get tocModel(): TOCModel {
    if (!this.tocModelValue) {
      this.tocModelValue = new TOCModel(this);
    }
    return this.tocModelValue;
  }
  private progressTextModelValue: SurveyProgressTextModel;
  public get progressTextModel(): SurveyProgressTextModel {
    if (!this.progressTextModelValue) {
      this.progressTextModelValue = new SurveyProgressTextModel(this);
    }
    return this.progressTextModelValue;
  }
  private navigationLayoutModelValue: SurveyNavigationLayoutModel;
  public get navigationLayoutModel(): SurveyNavigationLayoutModel {
    if (!this.navigationLayoutModelValue) {
      this.navigationLayoutModelValue = new SurveyNavigationLayoutModel(this);
    }
    return this.navigationLayoutModelValue;
  }
  @property() sjsVersion: string;
  @property() $schema: string;
  protected createTryAgainAction(): IAction {
    return <IAction>{
      id: "save-again",
      title: this.getLocalizationString("saveAgainButton"),
      action: () => {
        if (this.isCompleted) {
          this.saveDataOnComplete();
        } else {
          this.doComplete();
        }
      }
    };
  }
  private getOrCreateHtmlLocString(name: string, locName: string, reason?: string): LocalizableString {
    return this.getOrCreateLocStr(name, false, locName, (locStr: LocalizableString) => {
      if (reason) {
        locStr.onGetTextCallback = (str: string): string => { return this.processHtml(str, reason); };
        // It processes the names of its own text. An onProcessHtml handler can read any value: then every
        // string refreshes (getLocStrChanges)
        locStr.isTextCallbackPure = true;
      } else {
        // processedCompletedHtml processes it, or a condition item's html instead of it
        locStr.isProcessedByOwner = true;
      }
    });
  }
  /**
   * A list of errors in a survey JSON schema.
   */
  public jsonErrors: Array<JsonError> = null;

  public getType(): string {
    return "survey";
  }
  /**
   * Returns an array of all pages in the survey.
   *
   * To get an array of only visible pages, use the [`visiblePages`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#visiblePages) array.
   * @see PageModel
   */
  public get pages(): Array<PageModel> {
    return this.getPropertyValue("pages");
  }
  renderCallback: () => void;
  public render(): void {
    if (this.renderCallback) {
      this.renderCallback();
    }
  }
  private runtimeSettingsValuesValue: SurveyRuntimeSettingsValues;
  private get runtimeSettingsValues(): SurveyRuntimeSettingsValues {
    // Created on first use, not in a field initializer: it can be read during construction
    if (!this.runtimeSettingsValuesValue) {
      this.runtimeSettingsValuesValue = new SurveyRuntimeSettingsValues();
    }
    return this.runtimeSettingsValuesValue;
  }
  // The effective runtime settings: a read-only view, set by the constructor's runtimeSettings option
  public get runtimeSettings(): ISurveyRuntimeSettings {
    return this.runtimeSettingsValues.view;
  }
  // For the comparisons (ISurvey.getOwnRuntimeSettings): the view when the survey sets a key itself, else undefined,
  // so a survey without its own settings reads the global settings directly, at no extra cost.
  public getOwnRuntimeSettings(): ISurveyRuntimeSettings {
    const values = this.runtimeSettingsValuesValue;
    return !!values && values.hasOwnValues ? values.view : undefined;
  }
  private propertyDefaultsLayerValue: PropertyDefaultsLayer;
  private isPropertyDefaultsLayerLive: boolean;
  // Set once, by the constructor's propertyDefaults option
  private setPropertyDefaults(value: IPropertyDefaults): void {
    if (value === undefined) return;
    this.propertyDefaultsLayerValue = new PropertyDefaultsLayer(value);
    this.updatePropertyDefaultsLayerCount();
  }
  // Removes the survey's own property defaults: its objects read the global defaults from now on. dispose() calls it;
  // the Creator calls it for a survey it keeps without disposing (its designer survey, a survey whose pages it moved).
  public releasePropertyDefaults(): void {
    if (!!this.propertyDefaultsLayerValue) {
      this.propertyDefaultsLayerValue.clear();
    }
    this.updatePropertyDefaultsLayerCount();
  }
  // For Base.getDefaultPropertyValue: the layer when it has values, else undefined
  public getOwnPropertyDefaults(): PropertyDefaultsLayer {
    return this.isPropertyDefaultsLayerLive ? this.propertyDefaultsLayerValue : undefined;
  }
  // propertyDefaultsState.liveLayerCount counts the live surveys with a layer that has values
  private updatePropertyDefaultsLayerCount(): void {
    const isLive = !this.isDisposed && !!this.propertyDefaultsLayerValue && this.propertyDefaultsLayerValue.hasValues;
    if (isLive === !!this.isPropertyDefaultsLayerLive) return;
    this.isPropertyDefaultsLayerLive = isLive;
    propertyDefaultsState.liveLayerCount += isLive ? 1 : -1;
  }
  public updateSurvey(newProps: any, oldProps?: any) {
    for (var key in newProps) {
      if (key == "model" || key == "children") continue;
      if (key.indexOf("on") == 0 && this[key] && this[key].add) {
        let funcBody = newProps[key];
        let func = function (sender: any, options: any) {
          funcBody(sender, options);
        };
        this[key].add(func);
      } else {
        this[key] = newProps[key];
      }
    }

    if (newProps && newProps.data)
      this.onValueChanged.add((sender, options) => {
        newProps.data[options.name] = options.value;
      });
  }
  public getCss(): any {
    return this.css;
  }
  private cssValue: any = null;
  private updateCompletedPageCss() {
    this.containerCss = this.css.container;
    this.completedCss = toCssClasses(this.css.body, this.css.completedPage); // for completed page
    this.completedBeforeCss = toCssClasses(this.css.body, this.css.completedBeforePage);
    this.loadingBodyCss = toCssClasses(this.css.body, this.css.bodyLoading);
  }
  private updateCss() {
    this.rootCss = this.getRootCss();
    this.updateNavigationCss();
    this.updateCompletedPageCss();
    this.updateWrapperFormCss();
  }
  /**
   * Gets or sets an object in which keys are UI elements and values are CSS classes applied to them.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/customize-survey-with-css/ (linkStyle))
   * @see onUpdateQuestionCssClasses
   * @see onUpdatePanelCssClasses
   * @see onUpdatePageCssClasses
   * @see onUpdateChoiceItemCss
   * @see onUpdateMatrixRowCss
   * @see onUpdateMatrixCellCss
   */
  public get css(): any {
    if (!this.cssValue) {
      this.cssValue = {};
      this.copyCssClasses(this.cssValue, surveyCss.getCss());
    }
    return this.cssValue;
  }
  public set css(value: any) {
    this.setCss(value);
  }

  public setCss(value: any, needMerge = true) {
    if (needMerge) {
      this.mergeValues(value, this.css);
    } else {
      this.cssValue = value;
    }
    this.updateElementCss(false);
  }

  public get cssTitle(): string {
    return this.css.title;
  }
  // Shared by the root and the body so the two classes cannot drift apart.
  private get isSingleQuestionLayout(): boolean {
    return this.isSingleVisibleQuestion && this.state === "running";
  }
  public get bodyCss(): string {
    return toCssClasses(
      this.css.body,
      this.showTimer && this.state === "running" && this.css.bodyWithTimer,
      this.css.body + "--" + this.calculatedWidthMode,
      this.isSingleQuestionLayout && this.css.bodySingleQuestion
    );
  }
  public get bodyContainerCss(): string {
    return this.css.bodyContainer;
  }
  @property() completedCss: string;
  @property() completedBeforeCss: string;
  @property() loadingBodyCss: string;
  @property() containerCss: string;
  @property({ onSet: (newValue, target: SurveyModel) => { target.updateCss(); } }) fitToContainer: boolean;
  /**
   * @deprecated Use the [`headerView`](https://surveyjs.io/form-library/documentation/api-reference/itheme#headerView) property within a theme instead.
   * @hidden
   */
  @property({
    onSet: (newValue, target: SurveyModel) => {
      // The advanced header is created together with the other layout elements. There is nothing to
      // update until they are requested for the first time.
      if (!target.isLayoutElementsCreated) return;
      if (newValue === "basic") {
        target.removeLayoutElement("advanced-header");
      } else {
        const layoutElement = target.findLayoutElement("advanced-header");
        if (!layoutElement) {
          target.insertAdvancedHeader(target.createAdvancedHeader());
        }
      }
    }
  }) headerView: "advanced" | "basic";

  protected get isLayoutElementsCreated(): boolean {
    return !!this.getPropertyValue("layoutElements");
  }
  protected createAdvancedHeader(): Cover {
    const advHeader = new Cover();
    advHeader.survey = this;
    if (!!this.appliedTheme) {
      advHeader.fromTheme(this.appliedTheme);
    }
    return advHeader;
  }
  protected insertAdvancedHeader(advHeader: Cover): void {
    advHeader.survey = this;
    this.layoutElements.push(advHeader.createLayoutElements()[0]);
  }

  /**
   * Specifies whether the [Complete page](https://surveyjs.io/form-library/documentation/design-survey/create-a-multi-page-survey#complete-page) should display the [survey header](https://surveyjs.io/form-library/examples/brand-your-survey-header/).
   *
   * Possible values:
   *
   * - `true` - Displays the survey header on the Complete page.
   * - `false` - Hides the header when users reach the Complete page.
   * - `"auto"` (default) - Displays a header with the basic view, but hides a header with the advanced view (see the [`headerView`](https://surveyjs.io/form-library/documentation/api-reference/itheme#headerView) property description).
   *
   * > This property cannot be specified in the survey JSON schema. Use dot notation to specify it.
   */
  public showHeaderOnCompletePage: true | false | "auto" = "auto";

  private lazyRenderEnabledValue: boolean;
  @property() showBrandInfo: boolean;
  @property() enterKeyAction: "moveToNextEditor" | "loseFocus" | "default";
  /**
   * Specifies whether to enable lazy rendering.
   *
   * In default mode, a survey renders the entire current page. With lazy rendering, the survey renders the page gradually as a user scrolls it. This helps reduce survey startup time and optimizes large surveys for low-end devices.
   *
   * Default value: `false`
   *
   * [View Demo](https://surveyjs.io/form-library/examples/survey-lazy/ (linkStyle))
   * @see [settings.lazyRender](https://surveyjs.io/form-library/documentation/api-reference/settings#lazyRender)
   * @since 2.0.0
   */
  public get lazyRenderEnabled(): boolean {
    return this.lazyRenderEnabledValue === true;
  }
  public set lazyRenderEnabled(val: boolean) {
    if (this.lazyRenderEnabled === val) return;
    this.lazyRenderEnabledValue = val;
    this.updateLazyRendering();
  }
  private updateLazyRendering(): void {
    this.pageContainerValue?.updateLazyRendering();
    this.pages.forEach(page => {
      if (!page.parent) {
        page.updateLazyRendering();
      }
    });
  }
  /**
   * @deprecated Use the [`lazyRenderEnabled`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#lazyRenderEnabled) property instead.
   * @hidden
   */
  public get lazyRendering(): boolean {
    return this.lazyRenderEnabled;
  }
  public set lazyRendering(val: boolean) {
    this.lazyRenderEnabled = val;
  }
  public get isLazyRendering(): boolean {
    return this.lazyRenderEnabled || settings.lazyRender.enabled;
  }
  @property() lazyRenderFirstBatchSizeValue: number;
  public get lazyRenderFirstBatchSize(): number {
    return this.lazyRenderFirstBatchSizeValue || settings.lazyRender.firstBatchSize;
  }
  public set lazyRenderFirstBatchSize(val: number) {
    this.lazyRenderFirstBatchSizeValue = val;
  }

  protected _isLazyRenderingSuspended = false;
  public get isLazyRenderingSuspended(): boolean {
    return this._isLazyRenderingSuspended;
  }
  protected suspendLazyRendering(): void {
    if (!this.isLazyRendering) return;
    this._isLazyRenderingSuspended = true;
  }
  protected releaseLazyRendering(): void {
    if (!this.isLazyRendering) return;
    this._isLazyRenderingSuspended = false;
    const callbacks = this.lazyRenderingReleaseCallbacks;
    this.lazyRenderingReleaseCallbacks = [];
    callbacks.forEach(callback => callback());
  }
  private lazyRenderingReleaseCallbacks: Array<() => void> = [];
  public addLazyRenderingReleaseCallback(callback: () => void): void {
    this.lazyRenderingReleaseCallbacks.push(callback);
  }
  /**
   * A list of triggers in the survey.
   *
   * [Conditional Survey Logic (Triggers)](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#conditional-survey-logic-triggers (linkStyle))
   * @see runTriggers
   * @see onTriggerExecuted
   */
  public get triggers(): Array<SurveyTrigger> {
    return this.getArrayPropertyValue("triggers", (value: any) => {
      value.setOwner(this);
    });

  }
  public set triggers(val: Array<SurveyTrigger>) {
    this.setArrayPropertyValue("triggers", val);
  }
  /**
   * An array of [calculated values](https://surveyjs.io/form-library/documentation/design-survey-conditional-logic#calculated-values).
   *
   * [View Demo](https://surveyjs.io/form-library/examples/custom-variables-for-background-form-calculations/ (linkStyle))
   */
  public get calculatedValues(): Array<CalculatedValue> {
    return this.getArrayPropertyValue("calculatedValues", (value: any) => {
      value.setOwner(this);
    });
  }
  public set calculatedValues(val: Array<CalculatedValue>) {
    this.setArrayPropertyValue("calculatedValues", val);
  }
  /**
   * @deprecated Self-hosted Form Library [no longer supports integration with SurveyJS Demo Service](https://surveyjs.io/stay-updated/release-notes/v2.0.0#form-library-removes-apis-for-integration-with-surveyjs-demo-service).
   * @hidden
   */
  @property() surveyId: string;
  /**
   * @deprecated Self-hosted Form Library [no longer supports integration with SurveyJS Demo Service](https://surveyjs.io/stay-updated/release-notes/v2.0.0#form-library-removes-apis-for-integration-with-surveyjs-demo-service).
   * @hidden
   */
  @property() surveyPostId: string;
  /**
   * @deprecated Self-hosted Form Library [no longer supports integration with SurveyJS Demo Service](https://surveyjs.io/stay-updated/release-notes/v2.0.0#form-library-removes-apis-for-integration-with-surveyjs-demo-service).
   * @hidden
   */
  @property() clientId: string;
  /**
   * A cookie name used to save information about survey completion.
   *
   * When this property has a value, the survey creates a cookie with the specified name on completion. This cookie helps ensure that users do not pass the same survey twice. On the second run, they will see the [Completed Before page](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#completedBeforeHtml).
   *
   * [View Demo](https://surveyjs.io/form-library/examples/how-to-prevent-duplicate-form-submissions/ (linkStyle))
   * @see clientId
   */
  @property() cookieName: string;
  /**
   * Specifies whether to save survey results when respondents switch between pages. Handle the [`onPartialSend`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#onPartialSend) event to implement the save operation.
   *
   * Alternatively, you can handle the [`onCurrentPageChanged`](#onCurrentPageChanged) and [`onValueChanged`](#onValueChanged) events, as shown in the following demo: [Continue an Incomplete Survey](https://surveyjs.io/form-library/examples/survey-editprevious/).
   * @since 2.0.0
   */
  @property() partialSendEnabled: boolean;
  /**
   * @deprecated Use the [`partialSendEnabled`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#partialSendEnabled) property instead.
   * @hidden
   */
  @property() sendResultOnPageNext: boolean;
  /**
   * @deprecated Self-hosted Form Library [no longer supports integration with SurveyJS Demo Service](https://surveyjs.io/stay-updated/release-notes/v2.0.0#form-library-removes-apis-for-integration-with-surveyjs-demo-service).
   * @hidden
   */
  @property() surveyShowDataSaving: boolean;
  /**
   * Specifies whether to focus the first question on the page on survey startup or when users switch between pages.
   *
   * Default value: `false` in v1.9.114 and later, `true` in earlier versions
   * @see autoFocusFirstError
   * @see focusFirstQuestion
   * @see focusQuestion
   * @since 2.0.0
   */
  @property() autoFocusFirstQuestion: boolean;
  /**
   * @deprecated Use the [`autoFocusFirstQuestion`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#autoFocusFirstQuestion) property instead.
   * @hidden
   */
  public get focusFirstQuestionAutomatic(): boolean {
    return this.autoFocusFirstQuestion;
  }
  public set focusFirstQuestionAutomatic(val: boolean) {
    this.autoFocusFirstQuestion = val;
  }
  /**
   * Specifies whether to focus the first question with a validation error on the current page.
   *
   * Default value: `true`
   * @see validate
   * @see autoFocusFirstQuestion
   * @since 2.0.0
   */
  @property() autoFocusFirstError: boolean;
  @property({ defaultValue: false, onSet: (_newValue, target: SurveyModel) => {
    target.focusedQuestionScroll.setup();
  } }) autoCenterFocusedQuestion: boolean;
  /**
   * @deprecated Use the [`autoFocusFirstError`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#autoFocusFirstError) property instead.
   * @hidden
   */
  public get focusOnFirstError(): boolean {
    return this.autoFocusFirstError;
  }
  public set focusOnFirstError(val: boolean) {
    this.autoFocusFirstError = val;
  }
  /**
   * Gets or sets the visibility of the Start, Next, Previous, and Complete navigation buttons.
   *
   * Possible values:
   *
   * - `true` (default) - Displays the navigation buttons.
   * - `false` - Hides the navigation buttons. This setting may be useful if you [implement custom external navigation](https://surveyjs.io/form-library/examples/external-form-navigation-system/).
   * @see navigationButtonsLocation
   * @see autoAdvanceEnabled
   * @see showPrevButton
   * @see showCompleteButton
   */
  public get showNavigationButtons(): boolean | any {
    return this.getPropertyValue("showNavigationButtons");
  }
  public set showNavigationButtons(val: boolean | any) {
    if (val === "both") {
      val = "topBottom";
    }
    const isOldShow = ["top", "bottom", "topBottom"].indexOf(val) > -1;
    const show = val === true || isOldShow;
    this.setPropertyValue("showNavigationButtons", show);
    if (isOldShow) {
      this.navigationButtonsLocation = val;
    }
  }
  /**
   * Gets or sets the position of the Start, Next, Previous, and Complete navigation buttons. Applies only if the [`showNavigationButtons`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#showNavigationButtons) property is `true`.
   *
   * Possible values:
   *
   * - `"bottom"` (default) - Displays the navigation buttons below survey content.
   * - `"top"` - Displays the navigation buttons above survey content.
   * - `"topBottom"` - Displays the navigation buttons above and below survey content.
   * @see autoAdvanceEnabled
   * @see showPrevButton
   * @see showCompleteButton
   * @since 2.0.0
   */
  @property() navigationButtonsLocation: string | any;
  /**
   * Specifies whether to display the Previous button. Set this property to `false` if respondents should not move backward along the survey.
   * @see showNavigationButtons
   * @see showCompleteButton
   */
  @property() showPrevButton: boolean;
  /**
   * Specifies whether to display the Complete button. Set this property to `false` if respondents should not complete the survey.
   * @see showNavigationButtons
   * @see showPrevButton
   */
  @property({ defaultValue: true }) showCompleteButton: boolean;
  /**
   * Gets or sets the visibility of the table of contents.
   *
   * Default value: `false`
   *
   * [View Demo](https://surveyjs.io/form-library/examples/toc-feature/ (linkStyle))
   * @see tocLocation
   * @see tocItemComponent
   */
  @property() showTOC: boolean;
  /**
   * Gets or sets the position of the table of contents. Applies only when the table of contents is visible.
   *
   * Possible values:
   *
   * - `"left"` (default)
   * - `"right"`
   *
   * [View Demo](https://surveyjs.io/form-library/examples/toc-feature/ (linkStyle))
   * @see showTOC
   * @see tocItemComponent
   */
  @property() tocLocation: "left" | "right";
  /**
   * The name of a component used to render items in the Table of Contents. Applies only when [`showTOC`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#showTOC) is `true`.
   *
   * You can set this property in code or in a survey JSON schema.
   * @see showTOC
   * @see tocLocation
   */
  @property() tocItemComponent: string;
  /**
   * Specifies whether to display the [survey title](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#title).
   *
   * [View Demo](https://surveyjs.io/form-library/examples/brand-your-survey-header/ (linkStyle))
   * @see title
   */
  @property() showTitle: boolean;
  /**
   * Specifies whether to display [page titles](https://surveyjs.io/form-library/documentation/api-reference/page-model#title).
   */
  @property() showPageTitles: boolean;
  /**
   * Specifies whether to show the [complete page](https://surveyjs.io/form-library/documentation/design-survey/create-a-multi-page-survey#complete-page).
   * @see onComplete
   * @see navigateToUrl
   * @since 2.0.0
   */
  @property() showCompletePage: boolean;
  /**
   * @deprecated Use the [`showCompletePage`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#showCompletePage) property instead.
   * @hidden
   */
  public get showCompletedPage(): boolean { return this.showCompletePage; }
  public set showCompletedPage(val: boolean) { this.showCompletePage = val; }
  /**
   * A URL to which respondents should be navigated after survey completion.
   * @see onNavigateToUrl
   * @see navigateToUrlOnCondition
   */
  @property() navigateToUrl: string;
  /**
   * An array of objects that allows you to navigate respondents to different URLs after survey completion.
   *
   * Each object should include the [`expression`](https://surveyjs.io/form-library/documentation/api-reference/urlconditionitem#url) and [`url`](https://surveyjs.io/form-library/documentation/api-reference/urlconditionitem#expression) properties. When `expression` evaluates to `true`, the survey navigates to the corresponding `url`. Refer to the following help topic for more information about expressions: [Expressions](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#expressions).
   * @see onNavigateToUrl
   * @see navigateToUrl
   */
  public get navigateToUrlOnCondition(): Array<UrlConditionItem> {
    return this.getArrayPropertyValue("navigateToUrlOnCondition", (value: any) => {
      value.locOwner = this;
    });
  }
  public set navigateToUrlOnCondition(val: Array<UrlConditionItem>) {
    this.setArrayPropertyValue("navigateToUrlOnCondition", val);
  }

  public getNavigateToUrl(): string {
    var item = this.getExpressionItemOnRunCondition(
      this.navigateToUrlOnCondition
    );
    var url = !!item ? (<UrlConditionItem>item).url : this.navigateToUrl;
    if (!!url) {
      url = this.processText(url, false);
    }
    return url;
  }
  private navigateTo() {
    var url = this.getNavigateToUrl();
    var options = { url: url, allow: true };
    this.onNavigateToUrl.fire(this, options);
    if (!options.url || !options.allow) return;
    navigateToUrl(options.url);
  }
  /**
   * Specifies one or multiple characters that designate required questions.
   *
   * Default value: `*`
   *
   * [View Demo](https://surveyjs.io/form-library/examples/modify-question-title/ (linkStyle))
   * @since 2.0.0
   */
  @property() requiredMark: string;
  /**
   * @deprecated Use the [`requiredMark`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#requiredMark) property instead.
   * @hidden
   */
  public get requiredText(): string {
    return this.requiredMark;
  }
  public set requiredText(val: string) {
    this.requiredMark = val;
  }
  /**
   * Specifies whether to hide validation errors thrown by the Required validation in the UI.
   *
   * [Built-In Client-Side Validators](https://surveyjs.io/form-library/documentation/data-validation#built-in-client-side-validators (linkStyle))
   * @see validationEnabled
   * @see validationAllowSwitchPages
   */
  public hideRequiredErrors: boolean = false;
  private beforeSettingQuestionErrors(question: Question, errors: Array<SurveyError>): void {
    this.makeRequiredErrorsInvisible(errors);
    this.onSettingQuestionErrors.fire(this, {
      question: question,
      errors: errors,
    });
  }
  private makeRequiredErrorsInvisible(errors: Array<SurveyError>) {
    if (!this.hideRequiredErrors) return;
    for (var i = 0; i < errors.length; i++) {
      var erType = errors[i].getErrorType();
      if (erType == "required" || erType == "requireoneanswer") {
        errors[i].visible = false;
      }
    }
  }
  /**
   * Specifies the initial number or letter from which to start question numbering.
   *
   * [Question Numbers](https://surveyjs.io/form-library/documentation/design-survey/configure-question-titles#question-numbers (linkStyle))
   */
  @property({ returnValue: "" }) questionStartIndex: string;
  getQuestionStartIndex(pageVisibleIndex: number): string {
    if (pageVisibleIndex >= 0 && pageVisibleIndex < this.visiblePages.length) {
      for (let i = pageVisibleIndex; i >= 0; i--) {
        const page = this.visiblePages[i];
        if (!!page.questionStartIndex) return page.questionStartIndex;
      }
    }
    return this.questionStartIndex;
  }
  /**
   * Specifies whether to store the "Other" option response in a separate property.
   *
   * Default value: `true`
   *
   * Respondents can leave comments when they select "Other" in choice-based questions, such as Dropdown or Checkboxes. Comment values are saved in a separate property. The property name is composed of the question `name` and [`commentSuffix`](#commentSuffix). However, you can use the question `name` as a key to store the comment value instead. Disable the `storeOthersAsComment` property in this case.
   * @see maxCommentLength
   */
  @property() storeOthersAsComment: boolean;
  /**
   * Specifies the maximum text length in textual questions ([Single-Line Input](https://surveyjs.io/form-library/examples/text-entry-question/), [Long Text](https://surveyjs.io/form-library/examples/add-open-ended-question-to-a-form/), [Multiple Textboxes](https://surveyjs.io/form-library/examples/multiple-text-box-question/)), measured in characters.
   *
   * Default value: 0 (unlimited)
   *
   * You can override this setting for individual questions if you specify their [`maxLength`](https://surveyjs.io/form-library/documentation/api-reference/text-entry-question-model#maxLength) property.
   * @see maxCommentLength
   */
  @property() maxTextLength: number;
  /**
   * Specifies the maximum text length for question comments. Applies to questions with the [`showCommentArea`](https://surveyjs.io/form-library/documentation/api-reference/question#showCommentArea) or [`showOtherItem`](https://surveyjs.io/form-library/documentation/api-reference/question#showOtherItem) property set to `true`.
   *
   * Default value: 0 (unlimited)
   * @see maxTextLength
   * @since 2.0.0
   */
  @property() maxCommentLength: number;
  /**
   * @deprecated Use the [`maxCommentLength`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#maxCommentLength) property instead.
   * @hidden
   */
  public get maxOthersLength(): number {
    return this.maxCommentLength;
  }
  public set maxOthersLength(val: number) {
    this.maxCommentLength = val;
  }

  /**
   * Specifies whether the survey advances to the next page automatically after a respondent answers all questions on the current page and the answers pass validation.
   *
   * Default value: `false`
   *
   * Auto-advance behavior depends on the question type:
   *
   * - The survey does not auto-advance if the last answered question is a Signature, File Upload, Dynamic Matrix, or Dynamic Panel.
   * - A Single-Select Matrix can trigger auto-advance only when all its rows are answered.
   * - For Checkboxes, Multi-Select Dropdown (Tag Box), Image Picker with `multiSelect: true`, Ranking, Yes/No (Boolean) rendered as a checkbox, and Long Text, respondents must press Enter after answering to trigger auto-advance.
   * - For Radio Button Group and single-select Image Picker, a mouse or touch selection triggers auto-advance. After a keyboard selection, respondents must press Enter to trigger auto-advance.
   *
   * If you set `autoAdvanceEnabled` to `true`, the survey also completes automatically after the last page. To require respondents to complete it manually, set the [`autoAdvanceAllowComplete`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#autoAdvanceAllowComplete) property to `false`.
   *
   * [Demo: Move to the Next Page Automatically](https://surveyjs.io/form-library/examples/automatically-move-to-next-page-if-answer-selected/ (linkStyle))
   * @see [`settings.autoAdvanceDelay`](https://surveyjs.io/form-library/documentation/api-reference/settings#autoAdvanceDelay)
   * @since 2.0.0
   */
  @property() autoAdvanceEnabled: boolean;
  /**
   * @deprecated Use the [`autoAdvanceEnabled`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#autoAdvanceEnabled) property instead.
   * @hidden
   */
  public get goNextPageAutomatic(): boolean {
    return this.autoAdvanceEnabled;
  }
  public set goNextPageAutomatic(val: boolean) {
    this.autoAdvanceEnabled = val;
  }
  /**
   * Specifies whether to complete the survey automatically after a user answers all questions on the last page. Applies only if the [`autoAdvanceEnabled`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#autoAdvanceEnabled) property is `true`.
   *
   * Default value: `true`
   * @see [`settings.autoAdvanceDelay`](https://surveyjs.io/form-library/documentation/api-reference/settings#autoAdvanceDelay)
   * @since 2.0.0
   */
  @property() autoAdvanceAllowComplete: boolean;
  /**
   * @deprecated Use the [`autoAdvanceAllowComplete`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#autoAdvanceAllowComplete) property instead.
   * @hidden
   */
  public get allowCompleteSurveyAutomatic(): boolean {
    return this.autoAdvanceAllowComplete;
  }
  public set allowCompleteSurveyAutomatic(val: boolean) {
    this.autoAdvanceAllowComplete = val;
  }
  /**
   * Specifies whether to enable letter shortcuts for selecting choices in [Radio Button Group](https://surveyjs.io/form-library/examples/single-select-radio-button-group/), [Checkboxes](https://surveyjs.io/form-library/examples/create-checkboxes-question-in-javascript/), and [Image Picker](https://surveyjs.io/form-library/examples/image-picker-question/) questions.
   *
   * Default value: `false`
   *
   * When enabled, choices display letter codes (`A`, `B`, ..., `Z`, `AA`, ...) that respondents can type while the question has focus. In questions that allow multiple selection, shortcuts toggle choice selection.
   *
   * You can override this setting for individual questions using their `choiceShortcutsEnabled` property.
   *
   * Letter shortcuts are unavailable on mobile devices and in read-only or preview mode.
   *
   * [Demo: Letter Shortcuts](https://surveyjs.io/form-library/examples/automatically-move-to-next-page-if-answer-selected/ (linkStyle))
   * @since 3.2.2
   * @see showKeyboardHints
   */
  @property({
    defaultValue: false,
    onSet: (_newValue, target: SurveyModel) => target.onChoiceShortcutsEnabledChanged()
  }) choiceShortcutsEnabled: boolean;
  /**
   * Specifies whether to display keyboard shortcut hints for questions that support them.
   *
   * Default value: `false`
   *
   * Hints describe available keyboard actions, such as selecting choices or pressing Enter to continue. Displayed hints depend on the question type and settings.
   *
   * Keyboard hints are hidden on touch devices, in read-only or preview mode, for collapsed questions, and in matrix cells.
   *
   * You can override this setting for individual questions using their [`showKeyboardHints`](https://surveyjs.io/form-library/documentation/api-reference/question#showKeyboardHints) property.
   *
   * [Demo: Keyboard Hints](https://surveyjs.io/form-library/examples/automatically-move-to-next-page-if-answer-selected/ (linkStyle))
   * @see choiceShortcutsEnabled
   * @since 3.2.4
   */
  @property({ defaultValue: false }) showKeyboardHints: boolean;
  // A dropdown list stays open while the page or a parent scrolls and moves with its input.
  @property({ defaultValue: false }) updateDropdownPopupPositionOnScroll: boolean;
  private onChoiceShortcutsEnabledChanged(): void {
    // While loading, onSurveyLoad binds what the JSON enables.
    if (this.isLoadingFromJson) return;
    // The design-time questions too (a dynamic panel's template, a detail panel, choice panels), which
    // onSurveyLoad binds as well; matrix columns are listed there and are not questions. Each question
    // forwards to its nested instances.
    this.getAllQuestions(false, true).forEach(q => {
      if (q.isQuestion) q.onSurveyChoiceShortcutsEnabledChanged();
    });
  }
  /**
   * Specifies when the survey validates answers.
   *
   * Possible values:
   *
   * - `"onNextPage"` (default) - Triggers validation before the survey is switched to the next page or completed.
   * - `"onValueChanged"` - Triggers validation each time a question value is changed. [View Demo](https://surveyjs.io/form-library/examples/javascript-form-validation/)
   * - `"onComplete"` - Triggers validation when a user clicks the Complete button. If previous pages contain errors, the survey switches to the page with the first error.
   *
   * > In SurveyJS Form Library v1.12.5 and earlier, the `"onValueChanged"` mode doesn't work with date input fields because of the way browsers process date values. In most browsers, the value is considered changed as soon as a user starts entering the date in a text input field. This means that a user may only enter the day without having the chance to enter the month and year before validation is triggered. For this reason, date input fields are validated before the survey is switched to the next page or completed. Starting with v1.12.6, `"onValueChanged"` works for date input fields as well as for input fields of other types.
   *
   * Refer to the following help topic for more information: [Data Validation](https://surveyjs.io/form-library/documentation/data-validation).
   * @see validationEnabled
   * @see validationAllowSwitchPages
   * @see validationAllowComplete
   * @see validate
   */
  @property() checkErrorsMode: string;
  /**
   * Specifies whether to trigger validation when a user focuses on an empty input field and then leaves it without making any changes. Applies only if [`checkErrorsMode`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#checkErrorsMode) is set to `"onValueChanged"`.
   *
   * Default value: `false`
   *
   * This property changes validation behavior for the following question types:
   *
   * - [Single-Line Input](https://surveyjs.io/form-library/documentation/api-reference/text-entry-question-model)
   * - [Long Text](https://surveyjs.io/form-library/documentation/api-reference/comment-field-model)
   * - [Dropdown](https://surveyjs.io/form-library/documentation/api-reference/dropdown-menu-model)
   * @see validationEnabled
   * @see validationAllowSwitchPages
   * @see validationAllowComplete
   * @see validate
   */
  @property() validateVisitedEmptyFields: boolean;
  getValidateVisitedEmptyFields(): boolean { return this.validateVisitedEmptyFields && this.isValidateOnValueChange; }
  /**
   * Specifies whether to increase the height of [Long Text](https://surveyjs.io/form-library/examples/add-open-ended-question-to-a-form/) questions and other text areas to accommodate multi-line text content.
   *
   * Default value: `false`
   *
   * You can override this property for individual Long Text questions: [`autoGrow`](https://surveyjs.io/form-library/documentation/api-reference/comment-field-model#autoGrow).
   * @see allowResizeComment
   * @see commentAreaRows
   */
  @property() autoGrowComment: boolean;
  /**
   * Specifies whether to display a resize handle for [Long Text](https://surveyjs.io/form-library/examples/add-open-ended-question-to-a-form/) questions and other text areas intended for multi-line text content.
   *
   * Default value: `true`
   *
   * You can override this property for individual Long Text questions: [`allowResize`](https://surveyjs.io/form-library/documentation/api-reference/comment-field-model#allowResize).
   * @see autoGrowComment
   * @see commentAreaRows
   */
  @property() allowResizeComment: boolean;
  /**
   * Specifies the visible height of comment areas, measured in lines. Applies to the questions with the [`showCommentArea`](https://surveyjs.io/form-library/documentation/api-reference/question#showCommentArea) or [`showOtherItem`](https://surveyjs.io/form-library/documentation/api-reference/question#showOtherItem) property enabled.
   *
   * Default value: 2
   *
   * The value of this property is passed on to the `rows` attribute of the underlying `<textarea>` element.
   * @see autoGrowComment
   * @see allowResizeComment
   */
  @property() commentAreaRows: number;
  /**
   * Specifies when to update the question value in questions with a text input field.
   *
   * Possible values:
   *
   * - `"onBlur"` (default) - Updates the value after the input field loses focus.
   * - `"onTyping"` - Updates the value on every key press.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/set-question-value-dynamically/ (linkStyle))
   *
   * > Do not use the `"onTyping"` mode if your survey contains many expressions. Expressions are re-evaluated each time a question value is changed. In `"onTyping"` mode, the question value changes frequently. This may cause performance degradation.
   *
   * You can override this setting for individual questions: [`textUpdateMode`](https://surveyjs.io/form-library/documentation/api-reference/text-entry-question-model#textUpdateMode).
   */
  @property() textUpdateMode: string;
  /**
   * Specifies when to remove values of invisible questions from [survey results](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#data).
   *
   * Possible values:
   *
   * - `"onComplete"` (default) - Clears invisible question values when the survey is complete.
   * - `"onHidden"` - Clears a question value when the question becomes invisible. If the question is invisible initially, its value is removed on survey completion.
   * - `"onHiddenContainer"` - Clears a question value when the question or its containter (page or panel) becomes invisible. If the question is invisible initially, its value is removed on survey completion.
   * - `"none"` - Keeps invisible values in survey results.
   * - `true` - Equivalent to `"onComplete"`.
   * - `false` - Equivalent to `"none"`.
   * @see [Conditional Visibility](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#conditional-visibility)
   * @see onComplete
   */
  @property({ onSetting: (val) => val === true ? "onComplete" : val === false ? "none" : val }) clearInvisibleValues: any;
  /**
   * Removes values that cannot be assigned to a question, for example, choices unlisted in the `choices` array.
   *
   * Call this method after you assign new question values in code to ensure that they are acceptable.
   *
   * > This method does not remove values that fail validation. Call the [`validate()`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#validate) method to validate newly assigned values.
   * @param removeNonExistingRootKeys Pass `true` to remove values that do not correspond to any question or [calculated value](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#calculated-values).
   */
  public clearIncorrectValues(removeNonExistingRootKeys: boolean = false): void {
    for (var i = 0; i < this.pages.length; i++) {
      this.pages[i].clearIncorrectValues();
    }
    if (!removeNonExistingRootKeys) return;
    const data = this.data;
    // The same rule setData() reports by, so the two never disagree.
    if (this.checkUnknownDataKeys(data)) {
      /* bypass the data setter: this only filters incorrect keys out of the current state
      and should not mark pages as shown the way an external data assignment does */
      this.resetValuesHash();
      this.setDataCore(data);
    }
  }
  /**
   * Specifies whether to keep values that cannot be assigned to questions, for example, choices unlisted in the `choices` array.
   *
   * > This property cannot be specified in the survey JSON schema. Use dot notation to specify it.
   * @see clearIncorrectValues
   */
  @property() keepIncorrectValues: boolean;
  /**
   * Specifies the survey's locale.
   *
   * Default value: `""` (a default locale is used)
   *
   * [Localization & Globalization help topic](https://surveyjs.io/form-library/documentation/survey-localization (linkStyle))
   *
   * [Survey Localization demo](https://surveyjs.io/form-library/examples/survey-localization/ (linkStyle))
   * @see regionalFormat
   */
  public get locale(): string {
    return this.getPropertyValueWithoutDefault("locale") || surveyLocalization.currentLocale;
  }
  public set locale(value: string) {
    if (value === surveyLocalization.defaultLocale && !surveyLocalization.currentLocale) {
      value = "";
    }
    this.setPropertyValue("locale", value);
  }
  // The locale that drives formats: regionalFormat.locale when set, the survey locale otherwise.
  // Reads the stored object so that a mask lookup never creates one.
  public getFormatLocale(): string {
    const options = this.regionalFormatValue;
    return (!!options ? options.locale : undefined) || this.locale;
  }
  /**
   * Configures date, time, number, and currency formats for [input masks](/form-library/examples/masked-input-fields/) throughout the survey.
   *
   * Formats follow the survey's [`locale`](#locale) by default. To configure formats independently of the survey's display language, set the `regionalFormat` object's [`locale`](/form-library/documentation/api-reference/regionalformat#locale) property to a locale code with a region, such as `"en-US"`.
   *
   * In addition, you can override regional date and time patterns, numeric separators, the currency symbol, and the currency pattern. See the [`RegionalFormat`](/form-library/documentation/api-reference/regionalformat) API reference for details.
   *
   * Those survey-wide settings can in turn be overridden by settings in an individual question's [`maskSettings`](/form-library/documentation/api-reference/text-entry-question-model#maskSettings) object. The inheritance order is:
   *
   * `SurveyModel.locale` &rarr; `regionalFormat.locale` &rarr; Overrides in `regionalFormat` &rarr; Overrides in `maskSettings`
   * @since 3.1.0
   */
  public get regionalFormat(): RegionalFormat {
    return this.getPropertyValue("regionalFormat", undefined, () => this.createRegionalFormat());
  }
  public set regionalFormat(val: RegionalFormat) {
    if (!val) return;
    this.replaceRegionalFormat(val.toJSON());
  }
  // The stored object, or undefined when the property has never been read or set.
  private get regionalFormatValue(): RegionalFormat {
    return this.getPropertyValueWithoutDefault("regionalFormat");
  }
  public getRegionalFormatValue(field: string): string {
    const options = this.regionalFormatValue;
    return !!options ? options.getExplicitPropertyValue(field) : undefined;
  }
  // The json is applied before the notifications are wired: a whole-object replacement reports
  // itself once in replaceRegionalFormat(), not a second time through the child's load callback.
  private createRegionalFormat(json?: any): RegionalFormat {
    const res = new RegionalFormat();
    res.owner = this;
    res.loadingOwner = this;
    if (json !== undefined) {
      res.fromJSON(json);
    }
    res.loadingCompletedCallback = (changedNames: Array<string>): void => {
      // A JSON loaded into this object directly (survey.regionalFormat.fromJSON(...)) fires no
      // property events of its own, so the refresh and the notifications happen here, once the
      // whole JSON is applied. A survey load is refreshed by refreshRegionalFormatAfterLoad().
      if (this.isLoadingFromJson) return;
      this.localeChanged();
      changedNames.forEach(name => {
        this.onNestedPropertyChanged.fire(this, { name: "regionalFormat", newValue: (<any>res)[name], nestedName: name });
      });
    };
    res.onPropertyChanged.add((_, options) => {
      // Deserialization must not rebuild the masks once per field. The object fires nothing while
      // the survey loads (loadingOwner), and refreshRegionalFormatAfterLoad() does one refresh at
      // the end of the load if the options changed.
      if (this.isLoadingFromJson) return;
      // formats-only: rebuild locale-dependent masks and rerender inputs, but do not touch
      // displayed strings the way a locale change does
      this.localeChanged();
      this.onNestedPropertyChanged.fire(this, { name: "regionalFormat", newValue: options.newValue, nestedName: options.name });
    });
    return res;
  }
  // The single replacement path of the setter and of the serializer's onSetValue. A fresh object
  // is loaded rather than the existing one: JsonObject.toObjectCore() visits only the supplied
  // keys, so loading into the existing object would leave omitted fields behind. Loading fires no
  // child events, so the refresh and the survey notification are explicit and happen once, after
  // the object is fully populated; during survey deserialization both are deferred to
  // refreshRegionalFormatAfterLoad().
  private replaceRegionalFormat(json: any): void {
    const oldValue = this.regionalFormatValue;
    if (!!oldValue) {
      oldValue.dispose();
    }
    const newValue = this.createRegionalFormat(json || {});
    this.setPropertyValueDirectly("regionalFormat", newValue);
    if (this.isLoadingFromJson) return;
    this.localeChanged();
    this.propertyValueChanged("regionalFormat", oldValue, newValue);
  }
  // The serializer's entry point. During a survey load startLoadingFromJson() has already applied
  // the key - before the elements, whose masks and masked default values resolve formats while
  // they load - so reaching the key here must not replace the object underneath them. The
  // serializer then loads the same JSON into the existing object (JsonObject.valueToObj does that
  // for a property with a className), which is the same value and changes nothing.
  private setRegionalFormatFromJson(json: any): void {
    if (this.isLoadingFromJson) return;
    this.replaceRegionalFormat(json);
  }
  private resetRegionalFormat(): void {
    const oldValue = this.regionalFormatValue;
    if (!oldValue) return;
    oldValue.dispose();
    this.setPropertyValueDirectly("regionalFormat", undefined);
  }
  private regionalFormatBeforeLoad: { json: any, hadPages: boolean };
  private getRegionalFormatJSON(): any {
    const options = this.regionalFormatValue;
    return !!options && !options.isEmpty ? options.toJSON() : undefined;
  }
  // Loading fires no property events, so a mask that already holds a resolved format keeps it
  // unless something rebuilds it, and fromJSON() retains the existing questions when the JSON
  // supplies no pages or elements. One comparison after the load replaces the per-field rebuild:
  // those questions are refreshed once when the options changed, a removal by
  // startLoadingFromJson() included, and not at all when they did not. Questions that the load
  // itself created need nothing - startLoadingFromJson() put the options in place before them -
  // so a survey that had no pages when the load began is never refreshed here.
  // onLocaleChangedEvent belongs to locale changes and is never fired here.
  private refreshRegionalFormatAfterLoad(): void {
    const before = this.regionalFormatBeforeLoad;
    this.regionalFormatBeforeLoad = undefined;
    if (!before || !before.hadPages) return;
    if (!Helpers.isTwoValueEquals(before.json, this.getRegionalFormatJSON())) {
      this.localeChanged();
    }
  }
  private onSurveyLocaleChanged(): void {
    this.notifyElementsOnAnyValueOrVariableChanged("locale");
    this.localeChanged();
    this.onLocaleChangedEvent.fire(this, this.locale);
  }
  // The locale the survey is displayed in. `locale` is empty when the default locale is used,
  // so renderers bind the root element's `lang` attribute to this value instead.
  public get rootLang(): string {
    return this.locale || surveyLocalization.defaultLocale || "en";
  }
  public get localeDir(): string {
    return surveyLocalization.localeDirections[this.rootLang];
  }
  /**
   * Returns an array of locales whose translations are used in the survey.
   *
   * [Localization & Globalization help topic](https://surveyjs.io/form-library/documentation/survey-localization (linkStyle))
   *
   * [Survey Localization demo](https://surveyjs.io/form-library/examples/survey-localization/ (linkStyle))
   */
  public getUsedLocales(): Array<string> {
    var locs = new Array<string>();
    this.addUsedLocales(locs);
    //Replace the default locale with the real one
    var index = locs.indexOf("default");
    if (index > -1) {
      var defaultLoc = surveyLocalization.defaultLocale;
      //Remove the defaultLoc
      var defIndex = locs.indexOf(defaultLoc);
      if (defIndex > -1) {
        locs.splice(defIndex, 1);
      }
      index = locs.indexOf("default");
      locs[index] = defaultLoc;
    }
    return locs;
  }
  public localeChanged(): void {
    for (var i = 0; i < this.pages.length; i++) {
      this.pages[i].localeChanged();
    }
  }
  //ILocalizableOwner
  getLocale(): string {
    return this.locale;
  }
  // changes: see Base.locStrsChanged. A value change walks the active page only; a page change
  // refreshes every string of the new page.
  public locStrsChanged(changes?: ChangedKeys): void {
    if (this.isClearingUnsedValues) return;
    super.locStrsChanged(changes);
    if (!!changes) {
      this.completedHtmlItemsChanged(changes);
    }
    if (!this.currentPage) return;
    if (this.isDesignMode) {
      // Texts are not processed in design mode: every string refreshes, whatever changed
      this.pages.forEach(page => page.locStrsChanged());
    } else {
      var page = this.activePage;
      if (!!page) {
        page.locStrsChanged(changes);
      }
      // Not filtered: an empty navigation title shows the page title and the page number
      const visPages = this.visiblePages;
      for (var i = 0; i < visPages.length; i++) {
        visPages[i].navigationLocStrChanged();
      }
    }
    this.navigationBarValue?.locStrsChanged(changes);
  }
  // ILocalizableOwner: the survey's context adds no names to its texts
  public getTextContextKeys(changes: ChangedKeys): HashTable<any> {
    return undefined;
  }
  // The complete page shows the html of the first condition item whose expression is true, and
  // processedCompletedHtml is notified under completedHtml: completedHtml refreshes when an item's html
  // names or its expression's names changed. Its own names are checked with the other strings.
  private completedHtmlItemsChanged(changes: ChangedKeys): void {
    const locStr = this.getLocalizableString("completedHtml");
    if (!locStr) return;
    const items: Array<HtmlConditionItem> = this.getPropertyValueWithoutDefault("completedHtmlOnCondition");
    if (!Array.isArray(items)) return;
    for (let i = 0; i < items.length; i++) {
      const locHtml = items[i].locHtml;
      const names = !!locHtml ? locHtml.getTextNames() : [];
      if (names.length > 0 && changes.isAnyChanged(names, true) || items[i].isExpressionChanged(changes)) {
        locStr.strChanged();
        return;
      }
    }
  }
  // {q1} shows q1's display value. A choice, row or column text can have names of its own, or come
  // from another question (carry-forward choices), so it can change without a change of q1.
  private isDisplayTextValueName(name: string): boolean {
    if (!name) return false;
    const questions = this.getQuestionsByValueName(name, true);
    if (!questions) return false;
    for (let i = 0; i < questions.length; i++) {
      if (questions[i].hasDisplayTexts()) return true;
    }
    return false;
  }
  protected getAllChildren(): Base[] {
    let result = super.getAllChildren();
    result.push(...this.pages);
    result.push(...this.calculatedValues);
    result.push(...this.triggers);
    result.push(...this.completedHtmlOnCondition);
    result.push(...this.navigateToUrlOnCondition);
    return result;
  }
  public getMarkdownHtml(text: string, name: string, item?: any): string {
    return this.getSurveyMarkdownHtml(this, text, name, item);
  }
  public getRenderer(name: string): string {
    return this.getRendererForString(this, name);
  }
  public getRendererContext(locStr: LocalizableString) {
    return this.getRendererContextForString(this, locStr);
  }
  public getRendererForString(element: Question | PanelModel | PageModel | SurveyModel, name: string, item?: ItemValue): string {
    let renderAs = this.getBuiltInRendererForString(element, name, item);
    renderAs = this.elementWrapperComponentNameCore(renderAs, element, "string", name);
    const options: TextRenderAsEvent = { element: element, name: name, renderAs: renderAs };
    this.onTextRenderAs.fire(this, options);
    return options.renderAs;
  }
  public getRendererContextForString(element: Base, locStr: LocalizableString, item?: ItemValue): any {
    return this.elementWrapperDataCore(locStr, element, "string");
  }
  getExpressionDisplayValue(
    question: Question,
    value: any,
    displayValue: string
  ): string {
    const options = {
      question: question,
      value: value,
      displayValue: displayValue,
    };
    this.onGetExpressionDisplayValue.fire(this, options);
    return options.displayValue;
  }
  private getBuiltInRendererForString(element: Base, name: string, item?: ItemValue): string {
    if (this.isDesignMode) return LocalizableString.editableRenderer;
    return undefined;
  }
  public getProcessedText(text: string, context?: any): string {
    return this.processText(text, true, context);
  }
  getLocString(str: string) {
    return this.getLocalizationString(str);
  }
  //ISurveyErrorOwner
  getErrorCustomText(text: string, error: SurveyError): string {
    return this.getSurveyErrorCustomText(this, text, error);
  }
  createRegexValidator(question: Question, validator: Base, pattern: string, flags: string): RegExp {
    const options: CreateRegexValidatorEvent = {
      question: question,
      validator: <any>validator,
      pattern: pattern,
      flags: flags
    };
    this.onCreateRegexValidator.fire(this, options);
    return new RegExp(options.pattern, options.flags);
  }
  getSurveyErrorCustomText(obj: PanelModel | Question | SurveyModel, text: string, error: SurveyError): string {
    const options: ErrorCustomTextEvent = {
      text: text,
      name: error.getErrorType(),
      obj: obj,
      error: error
    };
    this.onErrorCustomText.fire(this, options);
    return options.text;
  }
  getQuestionDisplayValue(question: Question, displayValue: any): any {
    const options = { question: question, displayValue: displayValue };
    this.onGetQuestionDisplayValue.fire(this, options);
    return options.displayValue;
  }
  /**
   * A message that is displayed when a survey does not contain visible pages or questions.
   * @see [Localization & Globalization](https://surveyjs.io/form-library/documentation/survey-localization)
   */
  @property({ localizable: { defaultStr: "emptySurvey", markdown: true } }) emptySurveyText: string;
  //#region Title/Header options
  /**
   * An image URL or a Base64-encoded image to use as a survey logo.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/survey-logo/ (linkStyle))
   * @see logoPosition
   * @see logoFit
   */
  @property({ localizable: true }) logo: string;
  /**
   * A logo width in CSS-accepted values.
   *
   * Default value: `auto` (the width is calculated automatically based on the [`logoHeight`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#logoHeight) value to keep the original aspect ratio)
   *
   * [View Demo](https://surveyjs.io/form-library/examples/survey-logo/ (linkStyle))
   * @see logo
   * @see logoPosition
   * @see logoFit
   */
  @property() logoWidth: any;
  public get renderedLogoWidth(): number {
    return this.logoWidth ? getRenderedSize(this.logoWidth) : undefined;
  }
  public get renderedStyleLogoWidth(): string {
    return this.logoWidth ? getRenderedStyleSize(this.logoWidth) : undefined;
  }
  /**
   * A logo height in CSS-accepted values.
   *
   * Default value: `40px`
   *
   * [View Demo](https://surveyjs.io/form-library/examples/survey-logo/ (linkStyle))
   * @see logoWidth
   * @see logo
   * @see logoPosition
   * @see logoFit
   */
  @property() logoHeight: any;
  public get renderedLogoHeight(): number {
    return this.logoHeight ? getRenderedSize(this.logoHeight) : undefined;
  }
  public get renderedStyleLogoHeight(): string {
    return this.logoHeight ? getRenderedStyleSize(this.logoHeight) : undefined;
  }
  /**
   * A logo position relative to the [survey title](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#title).
   *
   * Possible values:
   *
   * - `"left"` (default) - Places the logo to the left of the survey title.
   * - `"right"` - Places the logo to the right of the survey title.
   * - `"none"` - Hides the logo.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/survey-logo/ (linkStyle))
   * @see logo
   * @see logoFit
   */
  @property() logoPosition: string;
  // The same value that the header renders into the image's src, so that visibility and src
  // cannot disagree: dynamic text that resolves to an empty string means there is no image.
  protected get hasLogoImage(): boolean {
    return !!this.locLogo.renderedHtml;
  }
  public get hasLogo(): boolean {
    return this.getPropertyValue("hasLogo", undefined, () => this.calcHasLogo());
  }
  private calcHasLogo(): boolean {
    return this.hasLogoImage && this.logoPosition !== "none";
  }
  private resetHasLogo(): void {
    this.resetPropertyValue("hasLogo");
  }
  private updateHasLogo(): void {
    this.refreshLazyPropertyValue("hasLogo", () => this.calcHasLogo());
  }
  protected onLocalizableStringRenderedTextChanged(name: string): void {
    super.onLocalizableStringRenderedTextChanged(name);
    if (name === "logo") {
      this.updateHasLogo();
    }
    if (name === "title") {
      this.updateTitleIsEmpty();
    }
  }
  public get isLogoBefore(): boolean {
    if (this.isDesignMode) return false;
    return (
      this.renderedHasLogo &&
      (this.logoPosition === "left" || this.logoPosition === "top")
    );
  }
  public get isLogoAfter(): boolean {
    if (this.isDesignMode) return this.renderedHasLogo;
    return (
      this.renderedHasLogo &&
      (this.logoPosition === "right" || this.logoPosition === "bottom")
    );
  }
  public get logoClassNames(): string {
    const logoClasses: { [index: string]: string } = {
      left: "sv-logo--left",
      right: "sv-logo--right",
      top: "sv-logo--top",
      bottom: "sv-logo--bottom",
    };
    return toCssClasses(this.css.logo, logoClasses[this.logoPosition]);
  }
  public get titleIsEmpty(): boolean {
    return this.getPropertyValue("titleIsEmpty", undefined, () => this.calcTitleIsEmpty());
  }
  // The rendered text, as for the logo: dynamic text that resolves to an empty string shows no title
  private calcTitleIsEmpty(): boolean {
    return !this.locTitle.renderedHtml;
  }
  private updateTitleIsEmpty(): void {
    this.refreshLazyPropertyValue("titleIsEmpty", () => this.calcTitleIsEmpty());
  }
  public get renderedHasTitle(): boolean {
    if (this.isDesignMode) return this.isPropertyVisible("title");
    return !this.titleIsEmpty && this.showTitle;
  }
  public get renderedHasDescription(): boolean {
    const showInRuntime = !!this.hasDescription && this.showTitle;
    if (this.isDesignMode) {
      let show = this.isPropertyVisible("description");
      if (!!this.beforeShowInplaceDescriptionEditorCallback) {
        show = this.beforeShowInplaceDescriptionEditorCallback(this, show);
      }
      return show;
    }
    return showInRuntime;
  }
  public get hasTitle(): boolean {
    return this.renderedHasTitle;
  }
  public get renderedLogoURL(): string {
    return this.getLocStringHtml(this.locLogo);
  }
  public get renderedHasLogo(): boolean {
    if (this.isDesignMode) return this.isPropertyVisible("logo");
    return this.hasLogo;
  }
  public get renderedHasHeader(): boolean {
    return this.renderedHasTitle || this.renderedHasLogo;
  }
  /**
   * Specifies how to resize a logo to fit it into its container.
   *
   * Possible values:
   *
   * - `"contain"` (default)
   * - `"cover"`
   * - `"fill"`
   * - `"none"`
   *
   * Refer to the [`object-fit`](https://developer.mozilla.org/en-US/docs/Web/CSS/object-fit) CSS property description for information on the possible values.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/survey-logo/ (linkStyle))
   * @see logo
   * @see logoPosition
   */
  @property() logoFit: string;
  //#endregion

  @property({ defaultValue: {} }) private cssVariables: { [index: string]: string } = {};
  // The box-shadow reset variables travel inside the style binding itself: anything
  // set imperatively on the root element's style can be wiped whenever a renderer
  // re-renders the attribute from themeVariables. They are derived from the raw
  // base + theme values (no DOM read), so a theme switch recomputes them
  // synchronously with the cssVariables they accompany (see _applyTheme).
  private resetVariables: { [index: string]: string };
  public get themeVariables() {
    if (!this.resetVariables) {
      this.resetVariables = createBoxShadowResetVariables(this.cssVariables);
    }
    return Object.assign({}, this.resetVariables, this.cssVariables);
  }

  @property() _isMobile = false;
  public setIsMobile(newVal = true) {
    if (this._isMobile !== newVal) {
      this._isMobile = newVal;
      this.updateCss();
      this.getAllQuestions().forEach(q => q.setIsMobile(newVal));
    }
  }
  public get isMobile() {
    return this._isMobile && !this.isDesignMode;
  }
  public get titleMaxWidth(): string {
    return "";
  }
  /**
   * An image to display in the background of the survey or form. Accepts a base64 or URL string value.
   * @see backgroundOpacity
   */
  @property({
    onSet: (newValue, target: SurveyModel) => {
      target.updateCss();
    }
  }) backgroundImage: string;
  public get renderBackgroundImage(): string {
    return this.getPropertyValue("renderBackgroundImage", undefined, () => wrapUrlForBackgroundImage(this.backgroundImage));
  }
  @property() backgroundImageFit: ImageFit;
  @property({
    onSet: (newValue, target: SurveyModel) => {
      target.updateCss();
    }
  }) backgroundImageAttachment: ImageAttachment;
  /**
   * A value from 0 to 1 that specifies how transparent the [background image](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#backgroundImage) should be: 0 makes the image completely transparent, and 1 makes it opaque.
   */
  @property() backgroundOpacity: number;
  public get backgroundImageStyle(): any {
    return this.getPropertyValue("backgroundImageStyle", undefined, () => this.calcBackgroundImageStyle());
  }
  private calcBackgroundImageStyle() {
    return {
      opacity: this.backgroundOpacity,
      backgroundImage: this.renderBackgroundImage,
      backgroundSize: this.backgroundImageFit,
      backgroundAttachment: !this.fitToContainer ? this.backgroundImageAttachment : undefined
    };
  }
  @property() wrapperFormCss: string;
  public updateWrapperFormCss(): void {
    this.wrapperFormCss = toCssClasses(
      this.css.rootWrapper,
      !!this.backgroundImage && this.css.rootWrapperHasImage,
      !this.formScrollDisabled && this.css.rootWrapperFixed
    );
  }
  /**
   * HTML content displayed on the [complete page](https://surveyjs.io/form-library/documentation/design-survey/create-a-multi-page-survey#complete-page).
   *
   * [View Demo](https://surveyjs.io/form-library/examples/modify-survey-navigation-settings/ (linkStyle))
   * @see showCompletePage
   * @see completedHtmlOnCondition
   */
  public get completedHtml(): string {
    return this.getLocStringText(this.locCompletedHtml);
  }
  public set completedHtml(value: string) {
    this.setLocStringText(this.locCompletedHtml, value);
  }
  get locCompletedHtml(): LocalizableString {
    return this.getOrCreateHtmlLocString("completedHtml", "completingSurvey");
  }
  /**
   * An array of objects that allows you to specify different HTML content for the [complete page](https://surveyjs.io/form-library/documentation/design-survey/create-a-multi-page-survey#complete-page).
   *
   * Each object should include the [`expression`](https://surveyjs.io/form-library/documentation/api-reference/htmlconditionitem#expression) and [`html`](https://surveyjs.io/form-library/documentation/api-reference/htmlconditionitem#html) properties. When `expression` evaluates to `true`, the survey uses the corresponding HTML markup instead of [`completedHtml`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#completedHtml). Refer to the following help topic for more information about expressions: [Expressions](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#expressions).
   *
   * [View Demo](https://surveyjs.io/form-library/examples/nps-question/ (linkStyle))
   */
  public get completedHtmlOnCondition(): Array<HtmlConditionItem> {
    return this.getArrayPropertyValue("completedHtmlOnCondition", (value: any) => {
      value.locOwner = this;
    });
  }
  public set completedHtmlOnCondition(val: Array<HtmlConditionItem>) {
    this.setArrayPropertyValue("completedHtmlOnCondition", val);
  }
  /**
   * Calculates a given [expression](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#expressions) and returns a result value.
   * @param expression An expression to calculate.
   * @param callback A callback function that you can use to access the calculation result if the expression uses asynchronous functions.
   */
  public runExpression(expression: string, callback?: (res: any) => void): any {
    if (!expression) return null;
    var properties = this.getFilteredProperties();
    const exp = this.createExpressionRunner(expression);
    let onCompleteRes: any = undefined;
    exp.onRunComplete = (res: any) => {
      onCompleteRes = res;
      callback && callback(res);
    };
    return exp.runContext(this.getValueGetterContext(), properties) || onCompleteRes;
  }
  beforeExpressionRunning(obj: Base, propertyName: string, expression: string): string {
    const opt: ExpressionRunningEvent = { element: obj, propertyName: propertyName, expression: expression, allow: true };
    this.onExpressionRunning.fire(this, opt);
    return opt.allow ? opt.expression : "";
  }
  private setValueOnExpressionCounter: number = 0;
  public get isSettingValueOnExpression(): boolean { return this.setValueOnExpressionCounter > 0; }
  startSetValueOnExpression(): void {
    this.setValueOnExpressionCounter ++;
  }
  finishSetValueOnExpression(): void {
    this.setValueOnExpressionCounter --;
  }
  /**
   * Calculates a given [expression](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#expressions) and returns `true` or `false`.
   * @param expression An expression to calculate.
   */
  public runCondition(expression: string): boolean {
    if (!expression) return false;
    const properties = this.getFilteredProperties();
    return new ConditionRunner(expression).runContext(this.getValueGetterContext(), properties);
  }
  /**
   * Executes [all triggers](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#triggers), except ["complete"](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#complete).
   *
   * [Conditional Survey Logic (Triggers)](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#conditional-survey-logic-triggers (linkStyle))
   * @see onTriggerExecuted
   */
  public runTriggers(): void {
    const keys = this.getFilteredValues();
    if (this.isDataScopeUsed()) {
      this.getAllQuestions().forEach(q => this.rootDataScope.addTriggerKeys(keys, q, true));
    }
    this.checkTriggers(keys, false);
  }
  public get renderedCompletedHtml(): string {
    // Read in any case: a render of the complete page is notified under completedHtml when what it
    // shows can change (completedHtmlItemsChanged), also when a condition item's html is shown
    const completedHtml = this.completedHtml;
    var item = this.getExpressionItemOnRunCondition(
      this.completedHtmlOnCondition
    );
    return !!item ? (<HtmlConditionItem>item).html : completedHtml;
  }
  private getExpressionItemOnRunCondition(
    items: Array<ExpressionItem>
  ): ExpressionItem {
    if (items.length == 0) return null;
    var properties = this.getFilteredProperties();
    for (var i = 0; i < items.length; i++) {
      if (items[i].runCondition(properties)) {
        return items[i];
      }
    }
    return null;
  }

  /**
   * HTML content displayed to a user who has completed the survey before. To identify such users, the survey uses a [cookie name](#cookieName).
   *
   * [View Demo](https://surveyjs.io/form-library/examples/how-to-prevent-duplicate-form-submissions/ (linkStyle))
   * @see processedCompletedBeforeHtml
   */
  public get completedBeforeHtml(): string {
    return this.getLocStringText(this.locCompletedBeforeHtml);
  }
  public set completedBeforeHtml(value: string) {
    this.setLocStringText(this.locCompletedBeforeHtml, value);
  }
  get locCompletedBeforeHtml(): LocalizableString {
    return this.getOrCreateHtmlLocString("completedBeforeHtml", "completingSurveyBefore", "completed-before");
  }
  /**
   * HTML content displayed while a survey JSON schema is [being loaded](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#beginLoading).
   * @see processedLoadingHtml
   */
  public get loadingHtml(): string {
    return this.getLocStringText(this.locLoadingHtml);
  }
  public set loadingHtml(value: string) {
    this.setLocStringText(this.locLoadingHtml, value);
  }
  get locLoadingHtml(): LocalizableString {
    return this.getOrCreateHtmlLocString("loadingHtml", "loadingSurvey", "loading");
  }

  private navigationBarValue: ActionContainer;
  public get navigationBar(): ActionContainer {
    if (!this.navigationBarValue) {
      Base.runUntracked(() => {
        this.navigationBarValue = this.createNavigationBar();
        if (!this.navigationBarValue.locOwner)this.navigationBarValue.locOwner = this;
        this.updateNavigationCss();
        this.navigationBarValue.flushUpdates();
        this.navigationBarValue.registerPropertyChangedHandlers(["isEmpty"], () => this.resetHasVisibleNavigationActions());
      });
    }
    return this.navigationBarValue;
  }
  public get hasVisibleNavigationActions() {
    return this.getPropertyValue("hasVisibleNavigationActions", undefined, () => this.navigationBar.hasVisibleActions);
  }
  private resetHasVisibleNavigationActions(): void {
    this.resetPropertyValue("hasVisibleNavigationActions");
  }
  public createNavigationBarCallback: () => ActionContainer;
  protected createNavigationBar(): ActionContainer {
    if (this.createNavigationBarCallback) return this.createNavigationBarCallback();
    const res = new ActionContainer();
    res.locOwner = this;
    res.setActionsAppearance({ mode: "tertiary-surface", size: "large", style: "brand", showBorder: true });
    res.setItems(this.createNavigationActions());
    return res;
  }
  /**
   * Adds a custom navigation item similar to the Previous Page, Next Page, and Complete buttons. Accepts an object described in the [IAction](https://surveyjs.io/Documentation/Library?id=IAction) help section.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/survey-changenavigation/ (linkStyle))
  */
  public addNavigationItem(val: IAction): Action {
    const originalActionFunc = val.action;
    val.action = () => {
      this.waitAndExecute(() => originalActionFunc());
    };
    return this.navigationBar.addAction(val);
  }
  private removeNavigationItem(id: string): void {
    this.navigationBarValue?.removeActionById(id);
  }
  private _updateNavigationItemCssCallback: () => void;
  protected createNavigationActions(): Array<IAction> {
    const onMouseDownCallback = () => this.navigationMouseDown();
    const navStart = new Action({
      id: "sv-nav-start",
      visible: <any>new ComputedUpdater<boolean>(() => this.isStartPageActive),
      visibleIndex: 10,
      locTitle: this.locStartSurveyText,
      action: () => this.start(),
    });
    const navPrev = new Action({
      id: "sv-nav-prev",
      visible: <any>new ComputedUpdater<boolean>(() => this.isShowPrevButton),
      enabled: <any>new ComputedUpdater<boolean>(() => !this.isNavigationBlocked),
      visibleIndex: 20,
      onMouseDown: onMouseDownCallback,
      locTitle: this.locPagePrevText,
      action: () => this.performPrevious(),
    });
    const navNext = new Action({
      id: "sv-nav-next",
      visible: <any>new ComputedUpdater<boolean>(() => this.isShowNextButton),
      enabled: <any>new ComputedUpdater<boolean>(() => !this.isNavigationBlocked),
      visibleIndex: 30,
      onMouseDown: onMouseDownCallback,
      locTitle: this.locPageNextText,
      action: () => this.nextPageUIClick(),
    });
    const navPreview = new Action({
      id: "sv-nav-preview",
      visible: <any>new ComputedUpdater<boolean>(() => this.isPreviewButtonVisible),
      enabled: <any>new ComputedUpdater<boolean>(() => !this.isNavigationBlocked),
      visibleIndex: 40,
      onMouseDown: onMouseDownCallback,
      locTitle: this.locPreviewText,
      action: () => this.showPreview(),
    });
    const navComplete = new Action({
      id: "sv-nav-complete",
      visible: <any>new ComputedUpdater<boolean>(() => this.isCompleteButtonVisible),
      enabled: <any>new ComputedUpdater<boolean>(() => !this.isNavigationBlocked),
      visibleIndex: 50,
      onMouseDown: onMouseDownCallback,
      locTitle: this.locCompleteText,
      appearance: { mode: "primary" },
      action: () => this.taskManager.waitAndExecute(() => this.tryComplete()),
    });
    this._updateNavigationItemCssCallback = () => {
      navStart.innerCss = this.css.navigation.start;
      navPrev.innerCss = this.css.navigation.prev;
      navNext.innerCss = this.css.navigation.next;
      navPreview.innerCss = this.css.navigation.preview;
      navComplete.innerCss = this.css.navigation.complete;
    };
    return [navStart, navPrev, navNext, navPreview, navComplete];
  }
  private updateNavigationCss() {
    const val = this.navigationBarValue;
    if (!!val) {
      val.containerCss = this.css.footer;
      val.cssClasses = this.css.navigationBar;
      !!this._updateNavigationItemCssCallback && this._updateNavigationItemCssCallback();
    }
  }
  /**
   * Gets or sets a caption for the Start button.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/make-quiz-javascript/ (linkStyle))
   * @see firstPageIsStartPage
   * @see [Localization & Globalization](https://surveyjs.io/form-library/documentation/survey-localization)
   */
  @property({ localizable: { defaultStr: true } }) startSurveyText: string;
  /**
   * Gets or sets a caption for the Previous button.
   * @see [Localization & Globalization](https://surveyjs.io/form-library/documentation/survey-localization)
   */
  @property({ localizable: { defaultStr: true } }) pagePrevText: string;
  /**
   * Gets or sets a caption for the Next button.
   * @see [Localization & Globalization](https://surveyjs.io/form-library/documentation/survey-localization)
   */
  @property({ localizable: { defaultStr: true } }) pageNextText: string;
  /**
   * Gets or sets a caption for the Complete button.
   * @see [Localization & Globalization](https://surveyjs.io/form-library/documentation/survey-localization)
   */
  @property({ localizable: { defaultStr: true } }) completeText: string;
  /**
   * Gets or sets a caption for the Preview button.
   * @see showPreviewBeforeComplete
   * @see showPreview
   * @see editText
   */
  @property({ localizable: { defaultStr: true } }) previewText: string;
  /**
   * Gets or sets a caption for the Edit button displayed when the survey shows a [preview of given answers](https://surveyjs.io/form-library/documentation/design-survey/create-a-multi-page-survey#preview-page).
   * @see showPreviewBeforeComplete
   * @see cancelPreview
   * @see previewText
   */
  @property({ localizable: { defaultStr: true } }) editText: string;

  public beforeShowInplaceDescriptionEditorCallback: (element: Base, show: boolean) => boolean;
  // Nested data: called before a question's or a container's data key (its name or valueName) changes, for a
  // designer that rewrites the expressions that read the element: inside the callback the survey still resolves the
  // old variables. The data does not move. Not called while the survey loads, nor when the element has no key
  // before or after; a change of the letter case is a change. Not called for a matrix column or cell, a multiple
  // text item, or a matrix detail panel's template (it has no survey). At runtime a dynamic panel's template change
  // is copied to each panel, which calls it again. It runs inside the setter: an exception stops the change.
  public onDataKeyChangingCallback: (element: Base, oldKey: string, newKey: string) => void;
  // A survey-level override of settings.designMode.showEmptyTitles / showEmptyDescriptions. Survey Creator sets it
  // on its own design surveys: its page edit mode belongs to one creator, while the setting is global.
  // undefined (the default) follows the setting. Design-time options, so not registered in Serializer (not in toJSON).
  public get showEmptyTitlesInDesignMode(): boolean {
    return this.getPropertyValue("showEmptyTitlesInDesignMode", settings.designMode.showEmptyTitles);
  }
  public set showEmptyTitlesInDesignMode(val: boolean) {
    this.setPropertyValue("showEmptyTitlesInDesignMode", val);
  }
  public get showEmptyDescriptionsInDesignMode(): boolean {
    return this.getPropertyValue("showEmptyDescriptionsInDesignMode", settings.designMode.showEmptyDescriptions);
  }
  public set showEmptyDescriptionsInDesignMode(val: boolean) {
    this.setPropertyValue("showEmptyDescriptionsInDesignMode", val);
  }
  getElementTitleTagName(element: Base, tagName: string): string {
    if (this.onGetTitleTagName.isEmpty) return tagName;
    const options: GetTitleTagNameEvent = { element: element, tagName: tagName };
    this.onGetTitleTagName.fire(this, options);
    return options.tagName;
  }
  /**
   * Specifies a pattern for question titles.
   *
   * Refer to the following help topic for more information: [Title Pattern](https://surveyjs.io/form-library/documentation/design-survey/configure-question-titles#title-pattern).
   */
  @property({ defaultValue: "numTitleRequire", onSetting: (val: string) =>
    (val !== "numRequireTitle" && val !== "requireNumTitle" && val != "numTitle") ? "numTitleRequire" : val
  }) questionTitlePattern: string;
  getQuestionTitlePatternOptions(): Array<any> {
    const res = new Array<any>();
    const title = this.getLocalizationString("questionTitlePatternText");
    const num = !!this.questionStartIndex ? this.questionStartIndex : "1.";
    res.push({
      value: "numTitleRequire",
      text: num + " " + title + " " + this.requiredMark
    });
    res.push({
      value: "numRequireTitle",
      text: num + " " + this.requiredMark + " " + title
    });
    // res.push({
    //   value: "requireNumTitle",
    //   text: this.requiredMark + " " + num + " " + title
    // });
    res.push({
      value: "numTitle",
      text: num + " " + title
    });
    return res;
  }
  public get questionTitleTemplate(): string {
    return this.getLocStringText(this.locQuestionTitleTemplate);
  }
  public set questionTitleTemplate(value: string) {
    this.setLocStringText(this.locQuestionTitleTemplate, value);
    this.questionTitlePattern = this.getNewTitlePattern(value);
    this.questionStartIndex = this.getNewQuestionTitleElement(
      value,
      "no",
      this.questionStartIndex,
      "1"
    );
    this.requiredMark = this.getNewQuestionTitleElement(
      value,
      "require",
      this.requiredMark,
      "*"
    );
  }
  private getNewTitlePattern(template: string): string {
    if (!!template) {
      var strs = [];
      while(template.indexOf("{") > -1) {
        template = template.substring(template.indexOf("{") + 1);
        var ind = template.indexOf("}");
        if (ind < 0) break;
        strs.push(template.substring(0, ind));
        template = template.substring(ind + 1);
      }
      if (strs.length > 1) {
        if (strs[0] == "require") return "requireNumTitle";
        if (strs[1] == "require" && strs.length == 3) return "numRequireTitle";
        if (strs.indexOf("require") < 0) return "numTitle";
      }
      if (strs.length == 1 && strs[0] == "title") {
        return "numTitle";
      }
    }
    return "numTitleRequire";
  }
  private getNewQuestionTitleElement(
    template: string,
    name: string,
    currentValue: string,
    defaultValue: string
  ): string {
    name = "{" + name + "}";
    if (!template || template.indexOf(name) < 0) return currentValue;
    var ind = template.indexOf(name);
    var prefix = "";
    var postfix = "";
    var i = ind - 1;
    for (; i >= 0; i--) {
      if (template[i] == "}") break;
    }
    if (i < ind - 1) {
      prefix = template.substring(i + 1, ind);
    }
    ind += name.length;
    i = ind;
    for (; i < template.length; i++) {
      if (template[i] == "{") break;
    }
    if (i > ind) {
      postfix = template.substring(ind, i);
    }
    i = 0;
    while(i < prefix.length && prefix.charCodeAt(i) < 33) i++;
    prefix = prefix.substring(i);
    i = postfix.length - 1;
    while(i >= 0 && postfix.charCodeAt(i) < 33) i--;
    postfix = postfix.substring(0, i + 1);
    if (!prefix && !postfix) return currentValue;
    var value = !!currentValue ? currentValue : defaultValue;
    return prefix + value + postfix;
  }
  get locQuestionTitleTemplate(): LocalizableString {
    return this.getOrCreateLocStr("questionTitleTemplate", true);
  }
  getUpdatedQuestionTitle(question: Question, title: string): string {
    if (this.onGetQuestionTitle.isEmpty) return title;
    const options: GetQuestionTitleEvent = { question: question, title: title };
    this.onGetQuestionTitle.fire(this, options);
    return options.title;
  }
  getUpdatedQuestionNo(question: Question, no: string): string {
    if (this.onGetQuestionNumber.isEmpty) return no;
    const options: GetQuestionNumberEvent = { question: question, number: no, no: no };
    this.onGetQuestionNumber.fire(this, options);
    return options.no === no ? options.number : options.no;
  }
  getUpdatedPanelNo(panel: PanelModel, no: string): string {
    if (this.onGetPanelNumber.isEmpty) return no;
    const options: GetPanelNumberEvent = { panel: panel, number: no };
    this.onGetPanelNumber.fire(this, options);
    return options.number;
  }
  getUpdatedPageNo(page: PageModel, no: string): string {
    if (this.onGetPageNumber.isEmpty) return no;
    const options: GetPageNumberEvent = { page: page, number: no };
    this.onGetPageNumber.fire(this, options);
    return options.number;
  }
  /**
   * Specifies whether page titles contain page numbers.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/how-to-number-pages-and-questions/ (linkStyle))
   * @see onGetPageNumber
   */
  @property({ onSet: (val: boolean, obj: SurveyModel) => obj.updateVisibleIndexes() }) showPageNumbers: boolean;
  /**
   * Specifies whether to display survey element numbers and how to calculate them.
   *
   * Possible values:
   *
   * - `true` or `"on"` - Numbers survey elements in order, regardless of their nesting level.
   * - `"recursive"` - Applies recursive numbering to elements nested in panels (for example, 1 -> 1.1 -> 1.1.1, etc.).
   * - `"onpage"` - Starts numbering on each page from scratch.
   * - `false` or `"off"` - Hides question numbers.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/how-to-number-pages-and-questions/ (linkStyle))
   *
   * If you want to hide the number of an individual question, disable its [`showNumber`](https://surveyjs.io/form-library/documentation/api-reference/question#showNumber) property.
   * @see onGetQuestionNumber
   */
  public get showQuestionNumbers(): string | boolean {
    return this.getPropertyValue("showQuestionNumbers");
  }
  public set showQuestionNumbers(value: string | boolean) {
    if (value === true) {
      value = "on";
    }
    if (value === false) {
      value = "off";
    }
    value = value.toLowerCase();
    value = value === "onpage" ? "onPage" : value;
    if (value === this.showQuestionNumbers) return;
    this.setPropertyValue("showQuestionNumbers", value);
    this.updateVisibleIndexes();
  }
  private progressBarValue: any;
  public get progressBar(): any {
    if (!this.progressBarValue) {
      this.progressBarValue = new ProgressButtons(this);
    }
    return this.progressBarValue;
  }
  /**
   * Specifies the visibility of the progress bar.
   *
   * Default value: `false`
   *
   * [View Demo](https://surveyjs.io/form-library/examples/navigation-default/ (linkStyle))
   * @see progressBarLocation
   * @see progressBarType
   * @see progressValue
   * @see getProgressInfo
   */
  public get showProgressBar(): boolean {
    return this.getPropertyValue("showProgressBar");
  }
  public set showProgressBar(newValue: boolean | string) {
    this.setShowProgressBar(newValue);
  }
  protected setShowProgressBar(newValue: boolean | string) {
    if (newValue === "off") {
      newValue = false;
    }
    if (newValue === true || newValue === false) {
      this.setPropertyValue("showProgressBar", newValue);
    } else {
      this.setPropertyValue("showProgressBar", true);
      this.progressBarLocation = newValue;
    }
  }
  /**
   * Specifies the alignment of the progress bar. Applies only if the [`showProgressBar`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#showProgressBar) property is `true`.
   *
   * Possible values:
   *
   * - `"aboveHeader"` - Displays the progress bar above the survey header.
   * - `"belowHeader"` - Displays the progress bar below the survey header.
   * - `"bottom"` - Displays the progress bar below survey content.
   * - `"topBottom"` - Displays the progress bar above and below survey content.
   * - `"auto"` (default) - Displays the progress bar below the survey header if the header has a [background image](https://surveyjs.io/form-library/documentation/api-reference/iheader#backgroundImage) or color. Otherwise, the progress bar is displayed above the header.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/navigation-default/ (linkStyle))
   * @see showProgressBar
   * @see progressBarType
   * @see progressValue
   */
  @property({ onSetting: (val: string) => val.toLowerCase() }) progressBarLocation: string;
  /**
   * Specifies the type of information displayed by the progress bar. Applies only when [`showProgressBar`](#showProgressBar) is `true`.
   *
   * The default type is `"pages"`. However, when [`questionsOnPageMode`](#questionsOnPageMode) is set to `"questionPerPage"`, the progress bar uses `"questions"` by default.
   *
   * Possible values:
   *
   * - `"pages"` (default) - The number of completed pages.
   * - `"questions"` (default in question-per-page mode) - The number of answered questions.
   * - `"requiredQuestions"` - The number of answered [required questions](https://surveyjs.io/form-library/documentation/api-reference/question#isRequired).
   * - `"correctQuestions"` - The number of correct questions in a [quiz](https://surveyjs.io/form-library/documentation/design-survey/create-a-quiz).
   *
   * > When `progressBarType` is set to `"pages"`, you can also enable the [`progressBarShowPageNumbers`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#progressBarShowPageNumbers) and [`progressBarShowNavigationText`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#progressBarShowNavigationText) properties if you want to display page numbers, titles, and descriptions in the progress bar.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/navigation-buttons/ (linkStyle))
   * @see progressValue
   */
  @property({ onSetting: (val: string) => {
    if (val === "correctquestion") return "correctQuestion";
    if (val === "requiredquestion") return "requiredQuestion";
    return val;
  } }) progressBarType: string;
  // questionPerPage and inputPerPage walk one screen at a time, so the linear bar shows that position.
  // The returned "questions" value selects sv-progress-questions. It does not select
  // the answered-question formula. The stored progressBarType is left unchanged.
  public getEffectiveProgressBarType(): string {
    if (this.isSingleVisibleQuestion) return "questions";
    return this.progressBarType;
  }

  // The step total. Dropped when visibility or the question set changes; a page move keeps it.
  private progressTotal: number;
  public resetProgressTotal(): void {
    this.progressTotal = undefined;
    // A question resets the total when its visible rows, columns or inputs change
    this.visibilityChangeCount++;
  }
  public getProgressPosition(): { current: number, total: number } {
    const elements = this.getSingleElements();
    if (!this.isSingleVisibleInput) {
      if (this.progressTotal === undefined) {
        this.progressTotal = elements.length;
      }
      return { current: elements.indexOf(this.currentSingleElement) + 1, total: this.progressTotal };
    }
    const isTotalKnown = this.progressTotal !== undefined;
    let passed = 0;
    let current = 0;
    for (let i = 0; i < elements.length; i++) {
      const question = <Question>elements[i];
      if (question === this.currentSingleElement) {
        current = passed + question.getProgressStepIndex() + 1;
        if (isTotalKnown) break;
      }
      passed += question.getProgressStepCount();
    }
    if (!isTotalKnown) {
      this.progressTotal = passed;
    }
    return { current: current, total: this.progressTotal };
  }

  /**
   * Specifies whether the progress bar displays [navigation titles](https://surveyjs.io/form-library/documentation/api-reference/page-model#navigationTitle) and [descriptions](https://surveyjs.io/form-library/documentation/api-reference/page-model#navigationDescription). Applies only when [`showProgressBar`](#showProgressBar) is `true` and [`progressBarType`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#progressBarType) is `"pages"`.
   *
   * Default value: `false`
   *
   * [View Demo](https://surveyjs.io/form-library/examples/configure-form-navigation-with-progress-indicators/ (linkStyle))
   * @since 3.0.0
   * @see progressBarNavigationTextLocation
   * @see progressBarShowPageNumbers
   * @see progressBarInheritWidthFrom
   */
  @property({
    getDefaultValue: (self: SurveyModel) => {
      return self.progressBarType === "buttons";
    },
  }) progressBarShowNavigationText: boolean;
  /**
   * @deprecated Use the [`progressBarShowNavigationText`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#progressBarShowNavigationText) property instead.
   */
  public get progressBarShowPageTitles(): boolean { return this.progressBarShowNavigationText; }
  public set progressBarShowPageTitles(val: boolean) { this.progressBarShowNavigationText = val; }
  /**
   * Specifies whether the progress bar displays page numbers. Applies only when [`showProgressBar`](#showProgressBar) is `true` and [`progressBarType`](#progressBarType) is `"pages"`.
   *
   * Default value: `false`
   *
   * [View Demo](https://surveyjs.io/form-library/examples/configure-form-navigation-with-progress-indicators/ (linkStyle))
   * @see progressBarShowNavigationText
   * @see progressBarInheritWidthFrom
   */
  @property() progressBarShowPageNumbers: boolean;
  /**
   * Specifies the placement of [navigation titles](https://surveyjs.io/form-library/documentation/api-reference/page-model#navigationTitle) and [descriptions](https://surveyjs.io/form-library/documentation/api-reference/page-model#navigationDescription) in the progress bar relative to the step buttons. Applies only when [`showProgressBar`](#showProgressBar) is `true`, [`progressBarType`](#progressBarType) is `"pages"`, and [`progressBarShowNavigationText`](#progressBarShowNavigationText) is `true`.
   *
   * Possible values:
   *
   * - `"top"` (default) &ndash; Displays navigation text above the step buttons.
   * - `"bottom"` &ndash; Displays navigation text below the step buttons.
   * - `"inline"` &ndash; Displays navigation text next to the step buttons on the same line.
   * @since 3.0.0
   */
  @property({
    getDefaultValue: (self: SurveyModel) => {
      return "top";
    },
  }) progressBarNavigationTextLocation: "top" | "bottom" | "inline";
  /**
   * Specifies whether the progress bar spans the width of the survey or that of the survey container. Applies only when [`showProgressBar`](#showProgressBar) is `true` and [`progressBarType`](#progressBarType) is `"pages"`.
   *
   * Possible values:
   *
   * - `"survey"`\
   * The progress bar width is the same as the survey width.
   * - `"container"` (default)\
   * The progress bar width is the same as the survey container width.
   * @see progressBarShowNavigationText
   * @see progressBarShowPageNumbers
   */
  @property() progressBarInheritWidthFrom: "survey" | "container";
  public get isShowProgressBarOnTop(): boolean {
    if (!this.canShowProgressBar()) return false;
    if (!this.showProgressBar) return false;
    return ["auto", "aboveheader", "belowheader", "topbottom", "top", "both"].indexOf(this.progressBarLocation) !== -1;
  }
  public get isShowProgressBarOnBottom(): boolean {
    if (!this.canShowProgressBar()) return false;
    if (!this.showProgressBar) return false;
    return this.progressBarLocation === "bottom" || this.progressBarLocation === "both" || this.progressBarLocation === "topbottom";
  }
  public getProgressTypeComponent(): string {
    return "sv-progress-" + this.getEffectiveProgressBarType().toLowerCase();
  }
  public getProgressCssClasses(container: string = ""): string {
    return toCssClasses(
      this.css.progress,
      !isStrCiEqual(this.getEffectiveProgressBarType(), "pages") && this.css.progressLinear,
      this.isShowProgressBarOnTop && (!container || container == "header") && this.css.progressTop,
      this.isShowProgressBarOnBottom && (!container || container == "footer") && this.css.progressBottom
    );
  }
  private canShowProgressBar(): boolean {
    return (
      !this.isShowingPreview ||
      !this.showPreviewBeforeComplete || this.previewMode != "allQuestions"
    );
  }
  public get processedTitle(): string {
    return this.locTitle.renderedHtml;
  }
  /**
   * Gets or sets question title location relative to the input field: `"top"`, `"bottom"`, or `"left"`.
   *
   * > Certain question types (Matrix, Multiple Text) do not support the `"left"` value. For them, the `"top"` value is used.
   *
   * You can override this setting if you specify the `questionTitleLocation` property for an [individual page](https://surveyjs.io/form-library/documentation/pagemodel#questionTitleLocation) or [panel](https://surveyjs.io/form-library/documentation/panelmodel#questionTitleLocation) or set the `titleLocation` property for a [specific question](https://surveyjs.io/form-library/documentation/question#titleLocation).
   */
  public get questionTitleLocation(): string {
    return this.getPropertyValue("questionTitleLocation");
  }
  public set questionTitleLocation(value: string) {
    this.setPropertyValue("questionTitleLocation", value.toLowerCase());
    if (!this.isLoadingFromJson) {
      this.updateElementCss(true);
    }
  }
  public updateElementCss(reNew?: boolean): void {
    if (!!this.startPage) {
      this.startPage.updateElementCss(reNew);
    }
    var pages = this.visiblePages;
    for (var i = 0; i < pages.length; i++) {
      pages[i].updateElementCss(reNew);
    }
    this.updateCss();
  }
  /**
   * Specifies the error message position.
   *
   * Possible values:
   *
   * - `"top"` (default) - Displays error messages above questions.
   * - `"bottom"` - Displays error messages below questions.
   *
   * You can override this setting if you specify the `questionErrorLocation` property for an [individual page](https://surveyjs.io/form-library/documentation/pagemodel#questionErrorLocation) or [panel](https://surveyjs.io/form-library/documentation/panelmodel#questionErrorLocation) or set the `errorLocation` property for a [specific question](https://surveyjs.io/form-library/documentation/question#errorLocation).
   */
  @property({ onSetting: (val: string) => val.toLowerCase() }) questionErrorLocation: string;
  /**
   * Specifies where to display question descriptions.
   *
   * Possible values:
   *
   * - `"underTitle"` (default) - Displays descriptions under question titles.
   * - `"underInput"` - Displays descriptions under the interactive area.
   * - `"hidden"` - Hides question descriptions.
   *
   * You can override this setting for individual questions if you specify their [`descriptionLocation`](https://surveyjs.io/form-library/documentation/api-reference/question#descriptionLocation) property.
   *
   */
  @property() questionDescriptionLocation: string;
  /**
   * @deprecated Use the [`readOnly`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#readOnly) property.
   * @hidden
   */
  public get mode(): string {
    return this.readOnly ? "display" : "edit";
  }
  public set mode(value: string) {
    value = value.toLowerCase();
    if (value == this.mode) return;
    if (value != "edit" && value != "display") return;
    this.readOnly = value == "display";
  }
  /**
   * Enables the read-only mode. If you set this property to `true`, users cannot take the survey.
   *
   * Default value: `false`
   *
   * [Demo: Read-Only / Display Mode](https://surveyjs.io/form-library/examples/prevent-form-editing-with-read-only-mode/ (linkStyle))
   * @see readOnlyMode
   */
  @property() readOnly: boolean;
  /**
   * Specifies how read-only questions are displayed.
   *
   * Possible values:
   *
   * - `"readonly"` (default) - Displays the usual input controls, but disabled for editing.
   * - `"view"` - Displays answers as plain text or other non-interactive visuals.
   *
   * You can override this setting for individual questions, panels, and pages using their `readOnlyMode` property.
   * @see readOnly
   * @since 3.2.4
   */
  @property({ defaultValue: "readonly" }) readOnlyMode: "readonly" | "view";
  // Read without a hard-coded default: the serializer's default applies, so an application can change it
  // once (Serializer.findProperty("survey", "dataNesting").defaultValue = "auto").
  public get dataNesting(): string {
    return this.getPropertyValue("dataNesting");
  }
  public set dataNesting(val: string) {
    this.setPropertyValue("dataNesting", val);
  }
  public getReadOnlyMode(): "readonly" | "view" {
    return this.readOnlyMode === "view" ? "view" : "readonly";
  }

  private onReadOnlyChanged() {
    for (var i = 0; i < this.pages.length; i++) {
      var page = this.pages[i];
      page.setPropertyValue("isReadOnly", page.isReadOnly);
    }
    this.updateButtonsVisibility();
    this.updateCss();
  }
  /**
   * Gets or sets an object with survey results. You can set this property with an object of the following structure:
   *
   * ```js
   * {
   *   question1Name: question1Value,
   *   question2Name: question2Value,
   *   // ...
   * }
   * ```
   *
   * [View Demo](https://surveyjs.io/form-library/examples/auto-populate-form-fields/ (linkStyle))
   *
   * When you set the `data` property in code, the new object overrides the old object that may contain default question values and entered data. If you want to *merge* the new and old objects, call the [`mergeData(newDataObj)`](https://surveyjs.io/form-library/documentation/surveymodel#mergeData) method.
   *
   * If you assign a new object while a respondent takes the survey, set the [`currentPageNo`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#currentPageNo) property to 0 to start the survey from the beginning. This will also cause the survey to re-evaluate the [`visibleIf`](https://surveyjs.io/form-library/documentation/api-reference/question#visibleIf), [`enableIf`](https://surveyjs.io/form-library/documentation/api-reference/question#enableIf), and other [expressions](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#expressions).
   * @see setValue
   * @see getValue
   */
  public get data(): any {
    var result: { [index: string]: any } = {};
    var keys = this.getValuesKeys();
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i];
      var dataValue = this.getDataValueCore(this.valuesHash, key);
      if (dataValue !== undefined) {
        result[key] = dataValue;
      }
    }
    this.setCalculatedValuesIntoResult(result);
    return result;
  }
  public set data(data: any) {
    this.assignData(data);
  }
  // The data setter and setData() both assign through here, so the two can never drift apart.
  private assignData(data: any): void {
    this.dropHeldCompletion();
    this.resetValuesHash();
    this.setDataCore(data, !data);
    this.markAnsweredPagesAsShown();
    this.checkTriggersOnSettingData();
  }
  /**
   * Merges a specified data object with the object from the [`data`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#data) property.
   *
   * Refer to the following help topic for more information: [Populate Form Fields | Multiple Question Values](https://surveyjs.io/form-library/documentation/design-survey/pre-populate-form-fields#multiple-question-values).
   *
   * @param data A data object to merge. It should have the following structure: `{ questionName: questionValue, ... }`
   * @see setValue
   */
  public mergeData(data: any): void {
    if (!data) return;
    this.dropHeldCompletion();
    const newData = this.data;
    this.mergeValues(data, newData);
    this.setDataCore(newData);
    this.markAnsweredPagesAsShown();
    this.checkTriggersOnSettingData();
  }
  // Removes the keys whose value is empty from the data, also inside dynamic-panel items and matrix rows.
  // No onValueChanging/onValueChanged and no triggers: the answers do not change, only how an empty one
  // is stored. Conditions run once when a key was removed, since a value that was "" is now absent.
  public clearEmptyValues(): void {
    // A property grid edits an object's properties: they are not survey data
    if (!!this.editingObj) return;
    const changedKeys = new Set<string>();
    const keys = this.getValuesKeys();
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      const value = this.getDataValueCore(this.valuesHash, key);
      const newValue = Helpers.removeEmptyKeys(value);
      if (Helpers.isValueEmpty(newValue)) {
        this.deleteDataValueCore(this.valuesHash, key);
      } else if (newValue !== value) {
        this.setDataValueCore(this.valuesHash, key, newValue);
      } else continue;
      changedKeys.add(key);
    }
    if (changedKeys.size === 0) return;
    const locStrKeys = createHash();
    changedKeys.forEach((key: string): void => { locStrKeys[key] = this.getDataValueCore(this.valuesHash, key); });
    const questions = this.getAllQuestions();
    for (let i = 0; i < questions.length; i++) {
      const q = <Question>questions[i];
      const valName = q.getValueName();
      if (changedKeys.has(valName)) {
        q.updateValueFromSurvey(this.getValue(valName));
      }
      if (q.requireUpdateCommentValue && changedKeys.has(Helpers.getCommentKey(valName))) {
        q.updateCommentFromSurvey(this.getComment(valName));
      }
    }
    this.notifyElementsOnAnyValueOrVariableChanged("", undefined, this.getLocStrChanges(locStrKeys));
    // Called from code that runs inside a conditions pass (a custom function): ask for one more pass,
    // over the names whose stored value changed
    if (this.isRunningConditions) {
      changedKeys.forEach((key: string): void => this.addValueChangedKey(key, locStrKeys[key]));
      this.isValueChangedOnRunningCondition = true;
    } else {
      this.runConditions();
    }
  }
  /* Assigning or merging data restores a previously saved survey state, so pages that
  already contain answers are shown as passed in the progress bar. Values changed via
  code (setValue), triggers or expressions do not affect the pages' wasShown state. */
  private markAnsweredPagesAsShown(): void {
    if (this.isDesignMode) return;
    this.pages.forEach(page => {
      if (!page.wasShown && page.hasValueAnyQuestion(false, false)) {
        page.setWasShown(true);
      }
    });
  }
  /**
   * Represents the current state of the survey UI.
   *
   * This state captures transient UI details required to restore the respondent's progress and interaction context, including:
   *
   * - Expanded and collapsed question boxes
   * - Order of randomized choice options
   * - Last visited question
   * - Last active panel within a [Dynamic Panel](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model)
   * - Pages that the respondent has already passed (used to display progress in the progress bar)
   *
   * Handle the [`onUIStateChanged`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#onUIStateChanged) event to track changes and persist the state for later restoration.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/save-and-restore-user-responses-to-complete-survey/ (linkStyle))
   * @since 2.4.0
   */
  public get uiState(): ISurveyUIState {
    const res: ISurveyUIState = {};
    // In a nesting mode an element is kept under its path of names: a name is unique only in its scope.
    const nameOf = (el: ISurveyElement): string => this.getElementNamePath(el);
    if (this.lastActiveQuestion) {
      res.activeElementName = nameOf(this.lastActiveQuestion.rootParentQuestion);
    }
    const randomSeed = this.getPropertyValueWithoutDefault("randomSeed");
    if (randomSeed) {
      res.randomSeed = randomSeed;
    }
    if (this.currentPageNo > 0 && this.currentPage) {
      res.currentPageName = this.currentPage.name;
    }
    const getElementsStates = (type: string, arr: ISurveyElement[]) => {
      arr.forEach(e => {
        const s = e.uiState;
        if (s) {
          res[type] = res[type] || {};
          res[type][nameOf(e)] = s;
        }
      });
    };
    getElementsStates("pages", this.pages);
    getElementsStates("panels", this.getAllPanels());
    getElementsStates("questions", this.getAllQuestions());
    return res;
  }
  public set uiState(state: ISurveyUIState) {
    if (typeof state !== "object" || !state) return;
    const setElementsStates = (states, fn) => {
      for (const name in (states || {})) {
        const elem: ISurveyElement = fn(name);
        if (elem) {
          elem.uiState = states[name];
        }
      }
    };
    setElementsStates(state["pages"], this.getPageByName.bind(this));
    setElementsStates(state["panels"], this.getPanelByName.bind(this));
    setElementsStates(state["questions"], this.getQuestionByName.bind(this));
    // MERGE(V3): keep `restoreCurrentPageFromUIState(state)`; master (V2) inlines the
    // `state.currentPageName` -> `this.currentPage` restore here. Keep V3 helper on merge.
    this.restoreCurrentPageFromUIState(state);
    if (state.activeElementName) {
      // If we focused dynamic pannel?
      this.getQuestionByName(state.activeElementName)?.focus();
    }
    if (state.randomSeed) {
      this.randomSeed = state.randomSeed;
    }
  }
  private restoreCurrentPageFromUIState(state: ISurveyUIState): void {
    if (state.currentPageName) {
      const page = this.getPageByName(state.currentPageName);
      if (page && this.currentPage !== page) {
        this.currentPage = page;
      }
    }
  }
  public get randomSeed (): number {
    return this.getPropertyValue("randomSeed", undefined, () => {
      return Math.floor((Date.now() / 4) + (Math.random() * 1000));
    });
  }
  public set randomSeed (val: number) {
    this.setPropertyValue("randomSeed", val);
  }
  private randomSeedChanged(): void {
    for (var i = 0; i < this.pages.length; i++) {
      this.pages[i].randomSeedChanged();
    }
  }
  private settingDataScope = new Scope();
  public setDataCore(data: any, clearData: boolean = false): void {
    if (clearData) {
      this.resetValuesHash();
    }
    if (data) {
      for (var key in data) {
        const dataKey = typeof key === "string" ? key.trim() : key;
        this.setDataValueCore(this.valuesHash, dataKey, data[key]);
      }
    }
    const prevAssignment = this.dataAssignment;
    const assignment: IDataAssignment = { triggers: "none", isUpdatingQuestions: true, written: new Map<string, () => void>() };
    this.dataAssignment = assignment;
    try {
      this.settingDataScope.run(() => {
        // Sync every question before notifying any: a ranking with choicesFromQuestion drops, in onSurveyValueChanged,
        // the items its source does not hold yet
        this.updateAllQuestionsValue(clearData);
        this.notifyAllQuestionsOnValueChanged();
        // The previous data is gone (assignData resets it first), so which names changed is unknown
        this.notifyElementsOnAnyValueOrVariableChanged("", undefined, this.getLocStrChanges(undefined));
      });
      assignment.isUpdatingQuestions = false;
      this.runConditions();
      // Again after the conditions pass, which can change what a loaded value is read against: a select with
      // showOtherItem gets a choice its choicesFromQuestion source holds or shows only now, not "other" text (#4323),
      // and a slider checks the value against the min and max its expressions give
      this.updateAllQuestionsValue(clearData);
      // The held survey triggers and onValueChanged see the values the pass has calculated. They run while
      // isSettingData() is true, as they did when they ran at the write.
      // A held notification is dropped before it runs, so a handler that writes its name again is notified at once.
      // A value a handler or a survey trigger writes then is a change, not a loaded answer: its question triggers run.
      assignment.triggers = undefined;
      this.settingDataScope.run(() => assignment.written.forEach((notify, name: string) => {
        if (!notify) return;
        assignment.written.set(name, undefined);
        notify();
      }));
      if (assignment.written.size > 0) {
        const keys: HashTable<any> = {};
        assignment.written.forEach((_, name: string) => { keys[name] = this.getValue(name); });
        // A setValueExpression without a setValueIf holds a value computed from others, not an answer: it follows
        // the values the load wrote. clear() and `data = null` load no answers, so all question triggers run.
        assignment.triggers = !!data ? "computed" : undefined;
        this.runQuestionsTriggers(undefined, undefined, keys);
      }
    } finally {
      this.dataAssignment = prevAssignment;
    }
  }
  private dataAssignment: IDataAssignment;
  public isSettingData(): boolean { return this.settingDataScope.isActive; }
  public getDataAssignmentTriggers(): "none" | "computed" | undefined { return this.dataAssignment?.triggers; }
  private resetValuesHash(): void {
    this.valuesHash = createHash();
    this.valuesKeyIndex.reset();
  }
  public get isSurvey(): boolean { return true; }
  /**
   * Returns an object with survey results.
   *
   * If you want to get a survey results object that mirrors the survey structure, call the `getData()` method with an object that has the `includePages` and `includePanels` properties enabled. Without this object, the `getData()` method returns the [`data`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#data) property value.
   *
   * ```js
   * import { Model } from "survey-core";
   *
   * const surveyJson = { ... };
   * const survey = new Model(surveyJson);
   * survey.getData({ includePages: true, includePanels: true });
   * ```
   */
  public getData(options?: { includePages?: boolean, includePanels?: boolean }): any {
    const opt = options || { includePages: false, includePanels: false };
    if (!opt.includePages && !opt.includePanels) return this.data;
    return this.getStructuredData(!!opt.includePages, !opt.includePanels ? (opt.includePages ? 1 : 0) : 100);
  }
  public getStructuredData(includePages: boolean = true, level: number = -1): any {
    if (level === 0) return this.data;
    const data: any = {};
    this.pages.forEach(p => {
      // A nesting page is one value, <key>: <its stored object>, in every view.
      if (p.isDataNesting) {
        p.collectDataNestingValue(data);
        return;
      }
      if (includePages) {
        const pageValues = {};
        if (p.collectValues(pageValues, level - 1)) {
          data[p.name] = pageValues;
        }
      } else {
        p.collectValues(data, level);
      }
    });
    return data;
  }
  public setStructuredData(data: any, doMerge: boolean = false): void {
    if (!data) return;
    const res: any = {};
    for (let key in data) {
      const q = this.getQuestionByValueName(key);
      if (q || this.isDataScopeKey(key)) {
        // A question's value, or a nesting container's object as one value.
        res[key] = data[key];
      } else {
        let panel: PanelModelBase = this.getPageByName(key);
        if (!panel) {
          panel = this.getPanelByName(key);
        }
        if (panel && !panel.isDataNesting) {
          this.collectDataFromPanel(panel, res, data[key]);
        }
      }
    }
    if (doMerge) {
      this.mergeData(res);
    } else {
      this.data = res;
    }
  }
  private collectDataFromPanel(panel: PanelModelBase, output: any, data: any): void {
    for (let key in data) {
      let el = panel.getElementByName(key);
      if (!!el && !el.isPanel) {
        output[key] = data[key];
      } else if (this.hasDataNestingContainer(panel, key)) {
        // A nesting container at this level: its object is one value.
        output[key] = data[key];
      } else if (!!el && !(<PanelModelBase><any>el).isDataNesting) {
        this.collectDataFromPanel(<PanelModel>el, output, data[key]);
      }
    }
  }
  // Whether a nesting container with the key sits in the panel, directly or inside panels that do not nest:
  // a container under the key in the index of the scope the panel's elements write into, inside the panel.
  private hasDataNestingContainer(panel: PanelModelBase, key: string): boolean {
    if (!this.isDataScopeUsed()) return false;
    const scope: IDataScope = getActiveDataScope(panel.getDataScope() || panel.data) || this;
    return scope.getDataKeyIndex().getScopes(key).some(inner => {
      let el: any = inner.owner;
      while(!!el) {
        if (el === panel) return true;
        el = el.parent;
      }
      return false;
    });
  }
  private onEditingObjPropertyChanged: (sender: Base, options: any) => void;
  public get editingObj(): Base {
    return this.editingObjValue;
  }
  public set editingObj(val: Base) {
    if (this.editingObj == val) return;
    this.unConnectEditingObj();
    this.editingObjValue = val;
    if (this.isDisposed) return;
    if (!val) {
      var questions = this.getAllQuestions();
      for (var i = 0; i < questions.length; i++) {
        questions[i].unbindValue();
      }
    }
    if (!!this.editingObj) {
      this.setDataCore({});
      this.onEditingObjPropertyChanged = (sender: Base, options: any) => {
        if (!Serializer.hasOriginalProperty(this.editingObj, options.name))
          return;
        if (options.name === "locale") {
          this.setDataCore({});
        }
        this.updateOnSetValue({ name: options.name }, (<any>this.editingObj)[options.name], options.oldValue);
      };
      this.editingObj.onPropertyChanged.add(this.onEditingObjPropertyChanged);
    }
  }
  private unConnectEditingObj(): void {
    if (!!this.editingObj && !this.editingObj.isDisposed) {
      this.editingObj.onPropertyChanged.remove(
        this.onEditingObjPropertyChanged
      );
    }
  }
  public get isEditingSurveyElement(): boolean {
    return !!this.editingObj;
  }
  private setCalculatedValuesIntoResult(result: any) {
    for (var i = 0; i < this.calculatedValues.length; i++) {
      var calValue = this.calculatedValues[i];
      if (
        calValue.includeIntoResult &&
        !!calValue.name &&
        this.getVariable(calValue.name) !== undefined
      ) {
        result[calValue.name] = this.getVariable(calValue.name);
      }
    }
  }
  /**
   * Returns survey results as an array of objects in which the question name, title, value, and other parameters are stored as individual properties.
   *
   * If a question can have more than one value (Matrix, Multiple Text), its object enables the `isNode` flag and stores information about these values in the `data` property. Refer to the following help topic for more information: [Access Full Survey Results](https://surveyjs.io/form-library/documentation/handle-survey-results-access#access-full-survey-results).
   *
   * If you want to skip empty answers, pass an object with the `includeEmpty` property set to `false`.
   */
  public getPlainData(options?: IPlainDataOptions): Array<IQuestionPlainData> {
    if (!options) {
      options = { includeEmpty: true, includeQuestionTypes: false, includeValues: false };
    }
    const result: Array<IQuestionPlainData> = [];
    const questionValueNames: Array<string> = [];
    this.getAllQuestions().forEach((question) => {
      const dataPath = question.getDataPath();
      const count = result.length;
      // Inside a nesting container a choice panel's values are the container's keys, not extra items: its questions
      // are listed after their select question.
      if (dataPath.length > 1) {
        addPlainDataWithChoicePanels(question, options, result);
      } else {
        const resultItem = (<Question>question).getPlainData(options);
        if (!!resultItem) result.push(resultItem);
      }
      // The first key of its data path: an inner question's is its container's key, never an extra item.
      if (result.length > count) questionValueNames.push(dataPath[0]);
    });
    if (!!options.includeValues) {
      const keys = this.getValuesKeys();
      for (var i = 0; i < keys.length; i++) {
        var key = keys[i];
        // A nesting container's key is no extra item: its questions are listed.
        if (questionValueNames.indexOf(key) == -1 && !this.isDataScopeKey(key)) {
          var dataValue = this.getDataValueCore(this.valuesHash, key);
          if (!!dataValue) {
            result.push({
              name: key,
              title: key,
              value: dataValue,
              displayValue: dataValue,
              isNode: false,
              getString: (val: any) => this.getValueAsString(val),
            });
          }
        }
      }
    }
    return result;
  }
  getFilteredValues(): { [index: string]: any } {
    const values: { [index: string]: any } = {};
    for (var key in this.variablesHash) values[key] = this.variablesHash[key];
    this.addCalculatedValuesIntoFilteredValues(values);
    if (!this.isDesignMode) {
      const keys = this.getValuesKeys();
      for (var i = 0; i < keys.length; i++) {
        var key = keys[i];
        values[key] = this.getDataValueCore(this.valuesHash, key);
      }
      this.getAllQuestions().forEach(q => {
        if (q.hasFilteredValue) {
          setValueByPath(values, q.getDataPath(), q.getFilteredValue(true));
        }
      });
    }
    return values;
  }
  private addCalculatedValuesIntoFilteredValues(values: {
    [index: string]: any,
  }) {
    var caclValues = this.calculatedValues;
    for (var i = 0; i < caclValues.length; i++)
      values[caclValues[i].name] = caclValues[i].value;
  }
  // The clock the expressions of this survey read when they ask for the current moment - today(),
  // currentDate(), currentYear(), age() and the date functions that default to today. It is not
  // serialized and it is not part of the survey definition: it belongs to the running model, so two
  // models evaluated in the same process can be pinned to two different moments, or to none.
  // Assign it before the JSON is loaded to pin the expressions that run while the model is built.
  public dateProvider: ISurveyDateProvider | undefined = undefined;
  // The transport the choicesByUrl requests of this survey go through. Like the clock above it, it
  // belongs to the running model and not to the process: a survey that carries one serves its own
  // requests, every other survey keeps using XMLHttpRequest or fetch, and choices loaded through a
  // provider are not put into the process-wide choices cache.
  public webProvider: ISurveyWebProvider | undefined = undefined;
  // Every asynchronous operation this model is in the middle of, in one list, and empty when the
  // model has settled. Code that has to wait for the model - a busy indicator, a test harness, an
  // e2e helper - reads this instead of keeping its own list of the mechanisms, so this method is the
  // one place that enumerates them: a new asynchronous mechanism is added here in the change that
  // introduces it. The order is fixed, the cheapest and most explanatory reason first.
  public getRunningAsyncOperations(): Array<IRunningAsyncOperation> {
    const res: Array<IRunningAsyncOperation> = [];
    if (this.isValidatingOnServer) res.push({ type: "serverValidation", owner: this });
    if (this.isNavigationBlocked) res.push({ type: "navigationHandler", owner: this });
    // Nested questions included: a matrix cell and a question inside a dynamic panel run validators
    // and expressions of their own. Collected by hand and not through getAllQuestions(includeNested):
    // that overload renders every page first, and a page is rendered once - it is marked shown for
    // good and its real first rendering becomes a no-op. Asking what is running must not move the
    // survey forward.
    const questions = this.getNestedQuestionsByQuestionArray(this.getAllQuestions(), false);
    questions.forEach(question => {
      if (question.isRunningValidators) res.push({ type: "validators", owner: question });
    });
    // Every object that runs an expression of its own keeps its own "is a run in flight" flag: a
    // visibleIf of a page, a trigger and a calculated value hold the model exactly as a question does.
    const expressionOwners: Array<Base> = [this];
    questions.forEach(question => expressionOwners.push(question));
    this.getAllPanels().forEach(panel => expressionOwners.push(<Base><any>panel));
    this.pages.forEach(page => expressionOwners.push(page));
    this.triggers.forEach(trigger => expressionOwners.push(trigger));
    this.calculatedValues.forEach(calculatedValue => expressionOwners.push(calculatedValue));
    expressionOwners.forEach(owner => {
      if (owner.isAsyncExpressionRunning) res.push({ type: "expressions", owner: owner });
    });
    // A request that was sent and has not answered - deliberately "isRunning" and not "isReady": a
    // question is un-ready from the moment it merely has a url, and it stays so when nothing will
    // ever send the request, which is what a lazy-loading question with a url does.
    questions.forEach(question => {
      const choicesByUrl: any = (<any>question).choicesByUrl;
      if (!!choicesByUrl && choicesByUrl.isRunning === true) res.push({ type: "webChoices", owner: question });
    });
    // A dynamic matrix or panel over a caller-provided data source: a page it is reading, or an edit
    // the source has not acknowledged. Duck-typed like choicesByUrl above - the flag is
    // QuestionRecordsModel.isDataSourceRunning, and the survey does not import the question classes
    // at runtime.
    questions.forEach(question => {
      if ((<any>question).isDataSourceRunning === true) res.push({ type: "dataSource", owner: question });
    });
    return res;
  }
  getFilteredProperties(): any {
    return { survey: this };
  }
  private getValuesKeys(): Array<string> {
    if (!this.editingObj) return Object.keys(this.valuesHash);
    var props = Serializer.getPropertiesByObj(this.editingObj);
    var res = [];
    for (var i = 0; i < props.length; i++) {
      res.push(props[i].name);
    }
    return res;
  }
  public getDataValueCore(valuesHash: any, key: string): any {
    if (!!this.editingObj)
      return Serializer.getObjPropertyValue(this.editingObj, key);
    return this.getDataFromValueHash(valuesHash, key);
  }
  public setDataValueCore(valuesHash: any, key: string, value: any) {
    // "__proto__" is never stored (Bug#11858): the data getter copies values into a plain object,
    // where this key would replace the prototype of the returned data instead of adding a key
    if (isProtoKey(key)) return;
    if (!!this.editingObj) {
      Serializer.setObjPropertyValue(this.editingObj, key, value);
    } else {
      this.setDataToValueHash(valuesHash, key, value);
    }
  }
  public deleteDataValueCore(valuesHash: any, key: string) {
    if (!!this.editingObj) {
      (<any>this.editingObj)[key] = null;
    } else {
      this.deleteDataFromValueHash(valuesHash, key);
    }
  }
  valueHashGetDataCallback: (valuesHash: any, key: string) => any;
  valueHashSetDataCallback: (valuesHash: any, key: string, value: any) => void;
  valueHashDeleteDataCallback: (valuesHash: any, key: string) => void;
  private getDataFromValueHash(valuesHash: any, key: string): any {
    if (!!this.valueHashGetDataCallback) return this.valueHashGetDataCallback(valuesHash, key);
    return valuesHash[key];
  }
  private setDataToValueHash(valuesHash: any, key: string, value: any): void {
    const hadKey = this.isValuesHashKey(valuesHash, key);
    if (!!this.valueHashSetDataCallback) {
      this.valueHashSetDataCallback(valuesHash, key, value);
    } else {
      valuesHash[key] = value;
    }
    this.updateValuesKeyIndex(valuesHash, key, hadKey);
  }
  private deleteDataFromValueHash(valuesHash: any, key: string): void {
    const hadKey = this.isValuesHashKey(valuesHash, key);
    if (!!this.valueHashDeleteDataCallback) {
      this.valueHashDeleteDataCallback(valuesHash, key);
    } else {
      delete valuesHash[key];
    }
    this.updateValuesKeyIndex(valuesHash, key, hadKey);
  }
  // The key index follows the key set of the survey's own values hash, decided from the hash and
  // not from who wrote it: a callback may write the hash or keep the data in a store of its own.
  // A new value under an existing key keeps the index.
  private isValuesHashKey(valuesHash: any, key: string): boolean {
    return !!valuesHash && valuesHash === this.valuesHash && Object.prototype.hasOwnProperty.call(valuesHash, key);
  }
  private updateValuesKeyIndex(valuesHash: any, key: string, hadKey: boolean): void {
    if (valuesHash === this.valuesHash && hadKey !== this.isValuesHashKey(valuesHash, key)) {
      this.valuesKeyIndex.reset();
    }
  }
  /**
   * An object with all comment values.
   * @see Question.showCommentArea
   * @see storeOthersAsComment
   */
  public get comments(): any {
    var result: { [index: string]: any } = {};
    var keys = this.getValuesKeys();
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i];
      if (key.indexOf(this.commentSuffix) > 0) {
        result[key] = this.getDataValueCore(this.valuesHash, key);
      }
    }
    return result;
  }
  /**
   * Returns an array of visible pages without the start page.
   *
   * To get an array of all pages, use the [`pages`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#pages) property. If all pages are visible, the `pages` and `visiblePages` arrays are identical.
   * @see [Conditional Visibility](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#conditional-visibility)
   */
  public get visiblePages(): Array<PageModel> {
    if (this.isDesignMode) return this.pages;
    if (!!this.pageContainerValue && (this.isShowingPreview || this.isSinglePage)) return [this.pageContainerValue];
    var result = new Array<PageModel>();
    for (var i = 0; i < this.pages.length; i++) {
      if (this.isPageInVisibleList(this.pages[i])) {
        result.push(this.pages[i]);
      }
    }
    return result;
  }
  private isPageInVisibleList(page: PageModel): boolean {
    return this.isDesignMode || page.isVisible && !page.isStartPage;
  }
  /**
   * Returns `true` if the survey contains zero pages.
   * @see emptySurveyText
   */
  public get isEmpty(): boolean {
    return this.pages.length == 0;
  }
  get PageCount(): number {
    return this.pageCount;
  }
  /**
   * Returns a total number of survey pages.
   *
   * To get the number of visible pages, use the [`visiblePageCount`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#visiblePageCount) property.
   * @see pages
   */
  public get pageCount(): number {
    return this.pages.length;
  }
  /**
   * Returns the number of visible survey pages.
   *
   * To get a total number of survey pages, use the [`pageCount`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#pageCount) property.
   * @see visiblePages
   * @see [Conditional Visibility](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#conditional-visibility)
   */
  public get visiblePageCount(): number {
    return this.visiblePages.length;
  }
  /**
   * Returns the start page. Applies only if the [`firstPageIsStartPage`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#firstPageIsStartPage) property is set to `true`.
   *
   * Refer to the following help topic for more information: [Start Page](https://surveyjs.io/form-library/documentation/design-survey/create-a-multi-page-survey#start-page).
   * @see firstPageIsStartPage
   * @see activePage
   * @since 2.0.0
   */
  public get startPage(): PageModel {
    var page =
      this.firstPageIsStartPage && this.pages.length > 1 ? this.pages[0] : null;
    if (!!page) {
      page.onFirstRendering();
    }
    return page;
  }
  /**
   * @deprecated Use the [`startPage`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#startPage) property instead.
   * @hidden
   */
  public get startedPage(): PageModel { return this.startPage; }
  /**
   * Gets or sets the current page.
   *
   * If you want to change the current page, set this property to a `PageModel` object. You can get this object in different ways. For example, you can call the [`getPageByName()`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#getPageByName) method to obtain a `PageModel` object with a specific name:
   *
   * ```js
   * survey.currentPage = survey.getPageByName("my-page-name");
   * ```
   *
   * Alternative ways to change the current page are listed below:
   *
   * - Set the [`currentPageNo`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#currentPageNo) property to the index of the required page.
   * - Assign a required page name to the [`currentElementName`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#currentElementName) property.
   * - Assign a required page to the [`currentElement`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#currentElement) property.
   *
   * The `currentPage` property does not return the start page even if it is current. Use the [`activePage`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#activePage) property instead if your survey contains a start page.
   */
  public get currentPage(): any {
    return this.getPropertyValue("currentPage", null);
  }
  public set currentPage(value: any) {
    if (this.isLoadingFromJson) return;
    var newPage = this.getPageByObject(value);
    if (!!value && !newPage) return;
    if (!newPage && this.isCurrentPageAvailable) return;
    var vPages = this.visiblePages;
    if (newPage != null && vPages.indexOf(newPage) < 0) return;
    if (newPage == this.currentPage) return;
    const curEl = this.currentSingleElement;
    if (!this.isShowingPreview && !!curEl && newPage !== (<any>curEl).page) {
      this.currentSingleElement = newPage.getFirstVisibleElement();
      return;
    }
    let oldValue = this.currentPage;
    const options = this.createPageChangeEventOptions(newPage, oldValue);
    const changingFunc = () => {
      this.setPropertyValue("currentPage", newPage);
      if (!!newPage) {
        newPage.onFirstRendering();
        newPage.updateCustomWidgets();
      }
      // Refreshes texts that depend on values (text processing). A designer survey does not process
      // texts and renders every page, so it would only walk all pages for nothing
      if (!this.isDesignMode) {
        this.locStrsChanged();
      }
      if (!this.isShowingPreview) {
        this.currentPageChanged(newPage, oldValue);
      }
    };
    if (this.isShowingPreview || !!curEl) {
      changingFunc();
    } else {
      this.currentPageChanging(options, changingFunc);
    }
  }
  /**
   * Specifies the current page, panel, or question (depends on the [`questionsOnPageMode`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#questionsOnPageMode) value) using its [`name`](https://surveyjs.io/form-library/documentation/api-reference/question#name).
   *
   * The following table illustrates the dependency between `questionsOnPageMode` values and the types of survey elements that the `currentElementName` property can specify:
   *
   * | `questionsOnPageMode` | Survey element |
   * | --------------------- | -------------- |
   * | `"standard"` or `"singlePage"` | Page |
   * | `"questionPerPage"` | Question or Panel |
   * | `"inputPerPage"` | Question |
   * @see currentElement
   * @since 2.1.0
   */
  public get currentElementName(): string {
    const el = this.currentElement;
    if (!el) return "";
    // In a nesting mode the path of names the setter finds the element by: a page holds its elements in "page".
    return this.getElementNamePath(el) || "";
  }
  public set currentElementName(val: string) {
    if (!!val) {
      this.currentElement = this.getElementByName(val);
    }
  }
  /**
   * Gets or sets the current page, panel, or question (depends on the [`questionsOnPageMode`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#questionsOnPageMode) value).
   *
   * The following table illustrates the dependency between `questionsOnPageMode` values and the types of survey elements that the `currentElement` property can contain:
   *
   * | `questionsOnPageMode` | Survey element |
   * | --------------------- | -------------- |
   * | `"standard"` or `"singlePage"` | Page |
   * | `"questionPerPage"` | Question or Panel |
   * | `"inputPerPage"` | Question |
   * @since 2.1.0
   */
  public get currentElement(): ISurveyElement {
    return this.currentSingleElement || this.currentPage;
  }
  public set currentElement(val: ISurveyElement) {
    if (val) {
      if (val.isPage) {
        this.currentPage = <PageModel>val;
      } else {
        const page = (<any>val).page;
        if (!!page && !this.isSingleVisibleQuestion) {
          this.currentPage = page;
        } else {
          this.currentSingleElement = <IElement>val;
        }
      }
    }
  }
  /**
   * Returns a page, panel, or question with a specified [`name`](https://surveyjs.io/form-library/documentation/api-reference/question#name).
   * @param name A survey element name.
   * @returns A survey element with the specified name.
   * @see currentElementName
   */
  public getElementByName(name: string): ISurveyElement {
    if (!name) return null;
    return this.getPageByName(name) || this.getPanelByName(name) || this.getQuestionByName(name);
  }
  public tryNavigateToPage(page: PageModel/*, serverValidationRes?: (res: boolean)=> void*/): boolean {
    if (!this.performValidationOnPageChanging(page)) return false;
    const index = this.visiblePages.indexOf(page);
    const res = index < this.currentPageNo || !this.doServerValidation(false, false, page);
    if (res) {
      this.currentPage = page;
    }
    return res;
  }
  private performValidationOnPageChanging(page: PageModel): boolean {
    if (this.isDesignMode) return false;
    if (this.canGoTroughValidation()) return true;
    const index = this.visiblePages.indexOf(page);
    if (index < 0 || index >= this.visiblePageCount) return false;
    if (index === this.currentPageNo) return false;
    if (index < this.currentPageNo || this.canLeavePageWithErrors)
      return true;
    if (!this.validateCurrentPage()) return false;
    for (let i = this.currentPageNo + 1; i < index; i++) {
      const page = this.visiblePages[i];
      if (!page.validate(true, this.autoFocusFirstError)) return false;
      page.passed = true;
    }
    return true;
  }

  private updateCurrentPage(): void {
    if (this.isCurrentPageAvailable) return;
    this.currentPage = this.firstVisiblePage;
  }
  private get isCurrentPageAvailable(): boolean {
    const page = this.currentPage;
    return !!page && this.isPageInVisibleList(page) && this.isPageExistsInSurvey(page);
  }
  private isPageExistsInSurvey(page: PageModel): boolean {
    if (this.pages.indexOf(page) > -1) return true;
    return !!this.onContainsPageCallback && this.onContainsPageCallback(page);
  }
  /**
   * Returns [`startPage`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#startPage) if the survey currently displays a start page; otherwise, returns [`currentPage`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#currentPage).
   * @see startPage
   * @see currentPage
   * @see firstPageIsStartPage
   */
  public get activePage(): any {
    return this.getPropertyValue("activePage");
  }
  /**
   * A Boolean value that indicates whether the [start page](https://surveyjs.io/form-library/documentation/design-survey/create-a-multi-page-survey#start-page) is currently displayed.
   * @since 2.0.0
   */
  public get isStartPageActive(): boolean {
    return this.state === "starting";
  }
  /**
   * @deprecated Use the [`isStartPageActive`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#isStartPageActive) property instead.
   * @hidden
   */
  public get isShowStartingPage(): boolean {
    return this.isStartPageActive;
  }
  /**
   * Specifies which part of a matrix row responds to a drag gesture in [Dynamic Matrix](https://surveyjs.io/form-library/examples/questiontype-matrixdynamic/) questions.
   *
   * Possible values:
   *
   * - `"entireItem"` (default) - Users can use the entire matrix row as a drag handle.
   * - `"icon"` - Users can only use a drag icon as a drag handle.
   * @since 2.5.9
   */
  @property({ defaultValue: "entireItem" }) matraixDragHandleArea: string;
  public get isShowingPage(): boolean {
    return this.state == "running" || this.state == "preview" || this.isStartPageActive;
  }
  private updateActivePage(): void {
    const newPage = this.isStartPageActive ? this.startPage : this.currentPage;
    if (newPage !== this.activePage) {
      this.setPropertyValue("activePage", newPage);
    }
  }
  private onStateAndCurrentPageChanged(): void {
    this.updateActivePage();
    this.updateButtonsVisibility();
  }
  private getPageByObject(value: any): PageModel {
    if (!value) return null;
    if (value.getType && value.getType() == "page") return value;
    if (typeof value === "string" || value instanceof String)
      return this.getPageByName(String(value));
    if (!isNaN(value)) {
      var index = Number(value);
      var vPages = this.visiblePages;
      if (value < 0 || value >= vPages.length) return null;
      return vPages[index];
    }
    return value;
  }
  /**
   * A zero-based index of the current page in the [`visiblePages`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#visiblePages) array.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/survey-editprevious/ (linkStyle))
   * @see visiblePages
   */
  public get currentPageNo(): number {
    return this.visiblePages.indexOf(this.currentPage);
  }
  public set currentPageNo(value: number) {
    var vPages = this.visiblePages;
    if (value < 0 || value >= vPages.length) return;
    this.currentPage = vPages[value];
  }
  /**
   * Specifies the sort order of questions in the survey.
   *
   * Possible values:
   *
   * - `"initial"` (default) - Preserves the original order of questions.
   * - `"random"` - Displays questions in random order.
   *
   * You can override this property for individual pages and panels.
   * @see PageModel.questionOrder
   * @see PanelModel.questionOrder
   */
  @property() questionOrder: string;
  /**
   * @deprecated Use the [`questionOrder`](#questionOrder) property instead.
   * @hidden
   */
  public get questionsOrder(): string { return this.questionOrder; }
  public set questionsOrder(val: string) { this.questionOrder = val; }
  /**
   * Focuses the first question on the current page.
   * @see focusQuestion
   * @see autoFocusFirstQuestion
   */
  public focusFirstQuestion() {
    if (this.focusingQuestionInfo) return;
    var page = this.activePage;
    if (page) {
      page.scrollToTop();
      page.focusFirstQuestion();
    }
  }
  scrollToTopOnPageChange(doScroll: boolean = true): void {
    var page = this.activePage;
    if (!page) return;
    if (doScroll) {
      page.scrollToTop();
    }
    if (this.isCurrentPageRendering && this.autoFocusFirstQuestion && !this.focusingQuestionInfo) {
      page.focusFirstQuestion();
      this.isCurrentPageRendering = false;
    }
  }
  /**
   * Returns the current survey state.
   *
   * Possible values:
   *
   * - `"loading"` - The survey is being loaded from a JSON schema.
   * - `"empty"` - The survey has no elements to display.
   * - `"starting"` - The survey displays a [start page](https://surveyjs.io/form-library/documentation/design-survey/create-a-multi-page-survey#start-page).
   * - `"running"` - A respondent is taking the survey.
   * - `"preview"` - A respondent is [previewing](https://surveyjs.io/form-library/examples/survey-showpreview/) answers before submitting them.
   * - `"completed"` - A respondent has completed the survey and submitted the results.
   */
  public get state(): string {
    return this.getPropertyValue("state", "empty");
  }
  private updateState(): void {
    this.setPropertyValue("state", this.calcState());
  }
  private calcState(): string {
    if (this.isLoading) return "loading";
    if (this.isCompleted) return "completed";
    if (this.isCompletedBefore) return "completedbefore";
    if (
      !this.isDesignMode &&
      this.isEditMode &&
      this.isStartedState &&
      this.startPage
    )
      return "starting";
    if (this.isShowingPreview) return this.currentPage ? "preview" : "empty";
    return this.currentPage ? "running" : "empty";
  }
  @property({ defaultValue: false }) private isCompleted: boolean;
  private get isShowingPreview(): boolean {
    return this.getPropertyValue("isShowingPreview", false);
  }
  private set isShowingPreview(val: boolean) {
    if (this.isShowingPreview == val) return;
    this.setPropertyValue("isShowingPreview", val);
    this.onShowingPreviewChanged();
  }
  @property({ defaultValue: false }) private isStartedState: boolean;
  @property({ defaultValue: false }) private isCompletedBefore: boolean;
  @property({ defaultValue: false }) private isLoading: boolean;
  /**
   * Displays the [Loading page](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#loadingHtml).
   * @see endLoading
   * @since 2.0.0
   */
  public beginLoading(): void {
    this.isLoading = true;
  }
  /**
   * Stops displaying the [Loading page](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#loadingHtml).
   * @see beginLoading
   * @since 2.0.0
   */
  public endLoading(): void {
    this.isLoading = false;
  }
  public get completedState(): string {
    return this.getPropertyValue("completedState", "");
  }
  get completedStateText(): string {
    return this.getPropertyValue("completedStateText", "");
  }
  protected setCompletedState(value: string, text: string): void {
    this.setPropertyValue("completedState", value);
    if (!text) {
      if (value == "saving") text = this.getLocalizationString("savingData");
      if (value == "error") text = this.getLocalizationString("savingDataError");
      if (value == "success") text = this.getLocalizationString("savingDataSuccess");
    }
    this.setPropertyValue("completedStateText", text);
    if (this.state === "completed" && this.showCompletePage && !!this.completedState) {
      this.notify(this.completedStateText, this.completedState, value === "error");
    }
  }
  private notifierValue: Notifier;
  public get notifier(): Notifier {
    if (!this.notifierValue) {
      this.notifierValue = new Notifier(this.css.saveData);
      this.notifierValue.addAction(this.createTryAgainAction(), "error");
    }
    return this.notifierValue;
  }
  /**
   * Displays a toast notification with a specified message.
   *
   * Depending on the `type` argument, a survey can display the following notification types:
   *
   * ![Toast notification types in SurveyJS Form Library](https://surveyjs.io//Content/Images/docs/notification-types.png)
   * @param message A message to display.
   * @param type A notification type: `"info"` (default), `"success"`, or `"error"`.
   * @param showActions For internal use.
   */
  public notify(message: string, type: string, showActions: boolean = false): void {
    this.notifier.showActions = showActions;
    this.notifier.notify(message, type, showActions);
  }
  /**
   * Resets the survey [`state`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#state) and, optionally, [`data`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#data). If `state` is `"completed"`, it becomes `"running"`.
   * @param clearData *(Optional)* Specifies whether to clear survey data. Default value: `true`.
   * @param goToFirstPage *(Optional)* Specifies whether to switch the survey to the first page. Default value: `true`.
   */
  public clear(clearData: boolean = true, goToFirstPage: boolean = true): void {
    this.dropHeldCompletion();
    this.isCompleted = false;
    this.isCompletedBefore = false;
    this.isLoading = false;
    this.completedByTriggers = undefined;
    this.skippedPages = [];
    this.lastActiveQuestion = undefined;
    if (clearData) {
      this.setDataCore(null, true);
    }
    this.timerModel.spent = 0;
    for (var i = 0; i < this.pages.length; i++) {
      this.pages[i].timeSpent = 0;
      this.pages[i].setWasShown(false);
      this.pages[i].passed = false;
      this.pages[i].clearErrors();
    }
    this.onFirstPageIsStartedChanged();
    if (goToFirstPage) {
      this.currentPage = this.firstVisiblePage;
      if (this.currentSingleElement) {
        const questions = this.getSingleElements();
        this.currentSingleElement = questions.length > 0 ? questions[0] : undefined;
      }
    }
    if (clearData) {
      this.updateValuesWithDefaults();
    }
  }
  public mergeValues(src: any, dest: any): void {
    mergeValues(src, dest);
  }
  private updateValuesWithDefaults(): void {
    if (this.isDesignMode || this.isLoading) return;
    for (var i = 0; i < this.pages.length; i++) {
      var questions = this.pages[i].questions;
      for (var j = 0; j < questions.length; j++) {
        questions[j].updateValueWithDefaults();
      }
    }
  }
  protected updateCustomWidgets(page: PageModel): void {
    if (!page) return;
    page.updateCustomWidgets();
  }
  // True while a handler of onCompleting or onCurrentPageChanging holds its callback; the navigation
  // buttons are disabled for exactly that time. Read-only public state: getRunningAsyncOperations()
  // reports the same hold as its "navigationHandler" operation.
  public get isNavigationBlocked(): boolean {
    return this.getPropertyValue("isNavigationBlocked", false);
  }
  private setIsNavigationBlocked(val: boolean): void {
    this.setPropertyValue("isNavigationBlocked", val);
  }
  private currentPageChanging(options: any, onSuccess: () => void): void {
    options.allow = true;
    options.allowChanging = true;
    const onComplete = () => {
      const allow = options.allowChanging && options.allow;
      if (allow) {
        if (options.newCurrentPage !== options.oldCurrentPage) {
          this.isCurrentPageRendering = true;
        }
        onSuccess();
      }
      if (!!options.message) {
        this.notify(options.message, options.allow ? "success" : "error");
      }
      this.setIsNavigationBlocked(false);
    };
    this.onCurrentPageChanging.fire(this, options, () => onComplete(), () => this.setIsNavigationBlocked(true));
  }
  protected currentPageChanged(newValue: PageModel, oldValue: PageModel): void {
    this.dropHeldCompletion();
    this.notifyQuestionsOnHidingContent(oldValue);
    // A designer survey has no respondent and its pages never pass: validating the page it leaves
    // only fires validation events and generates rows of matrices that were never rendered
    if (!this.isDesignMode && oldValue && !oldValue.isDisposed && !oldValue.passed) {
      if (oldValue.validate(false)) {
        oldValue.passed = true;
      }
    }
    if (this.isCurrentPageRendered === true) {
      this.isCurrentPageRendered = false;
    }
    if (!this.currentSingleElement) {
      const options = this.createPageChangeEventOptions(newValue, oldValue);
      this.onCurrentPageChanged.fire(this, options);
    }
  }
  private notifyQuestionsOnHidingContent(page: PageModel): void {
    if (page && !page.isDisposed) {
      page.questions.forEach(q => q.onHidingContent());
    }
  }
  private createPageChangeEventOptions(newValue: PageModel, oldValue: PageModel, newQuestion?: Question, oldQuestion?: Question): CurrentPageChangedEvent {
    const diff = !!newValue && !!oldValue ? newValue.visibleIndex - oldValue.visibleIndex : 0;
    let qDiff = diff;
    if (qDiff === 0 && !!oldQuestion && !!newQuestion) {
      qDiff = newValue.elements.indexOf(newQuestion) - newValue.elements.indexOf(oldQuestion);
    }
    return {
      oldCurrentQuestion: oldQuestion,
      newCurrentQuestion: newQuestion,
      oldCurrentPage: oldValue,
      newCurrentPage: newValue,
      isNextPage: diff === 1,
      isPrevPage: diff === -1,
      isGoingForward: qDiff > 0,
      isGoingBackward: qDiff < 0,
      isAfterPreview: this.pageChangeFromPreviewScope.isActive
    };
  }
  public getProgress(): number {
    if (this.currentPage == null) return 0;
    if (this.isSingleVisibleQuestion) {
      const position = this.getProgressPosition();
      if (position.current < 1 || position.total < 1) return 0;
      return Math.floor((position.current * 100) / position.total);
    }
    const progressBarType = this.getEffectiveProgressBarType();
    if (progressBarType !== "pages") {
      var info = this.getProgressInfo();
      if (progressBarType === "requiredQuestions") {
        return info.requiredQuestionCount >= 1
          ? Math.floor(
            (info.requiredAnsweredQuestionCount * 100) /
            info.requiredQuestionCount
          )
          : 100;
      }
      return info.questionCount >= 1
        ? Math.floor((info.answeredQuestionCount * 100) / info.questionCount)
        : 100;
    }
    const visPages = this.visiblePages;
    var index = visPages.indexOf(this.currentPage);
    return Math.ceil((index * 100) / visPages.length);
  }
  public get isNavigationButtonsShowing(): string {
    if (this.isDesignMode) return "none";
    var page = this.activePage;
    if (!page) return "none";
    if (page.showNavigationButtons === false) {
      return "none";
    }
    if (page.showNavigationButtons === true) {
      return !this.showNavigationButtons ? "bottom" : this.navigationButtonsLocation;
    }
    return !this.showNavigationButtons ? "none" : this.navigationButtonsLocation;
  }
  public get isNavigationButtonsShowingOnTop(): boolean {
    return this.getIsNavigationButtonsShowingOn("top");
  }
  public get isNavigationButtonsShowingOnBottom(): boolean {
    return this.getIsNavigationButtonsShowingOn("bottom");
  }
  private getIsNavigationButtonsShowingOn(buttonPosition: string): boolean {
    var res = this.isNavigationButtonsShowing;
    return res == "both" || res == "topBottom" || res == buttonPosition;
  }
  public get isEditMode(): boolean {
    return !this.readOnly;
  }
  public get isDisplayMode(): boolean { //
    return this.readOnly && !this.isDesignMode || this.state == "preview";
  }
  public get isUpdateValueTextOnTyping(): boolean {
    return this.textUpdateMode == "onTyping";
  }
  /**
   * Indicates whether the survey is being designed in [Survey Creator](https://surveyjs.io/survey-creator/documentation/overview).
   */
  public get isDesignMode(): boolean {
    return this._isDesignMode;
  }
  private _isDesignMode: boolean = false;
  public setDesignMode(value: boolean): void {
    if (!!this._isDesignMode != !!value) {
      this._isDesignMode = !!value;
      this.onQuestionsOnPageModeChanged("standard");
      this.getAllQuestions(false, false, true).forEach((q: Question): void => { q.onDesignModeChanged(); });
    }
  }
  /**
   * Specifies whether to show all survey elements, regardless of their visibility.
   *
   * Default value: `false`
   */
  public get showInvisibleElements(): boolean {
    return this.getPropertyValue("showInvisibleElements", false);
  }
  public set showInvisibleElements(val: boolean) {
    var visPages = this.visiblePages;
    this.setPropertyValue("showInvisibleElements", val);
    if (this.isLoadingFromJson) return;
    this.runConditions();
    this.updateAllElementsVisibility(visPages);
  }
  public onPagesVisibleChangedCallback: () => void;
  private updateAllElementsVisibility(visPages: Array<PageModel>) {
    for (var i = 0; i < this.pages.length; i++) {
      var page = this.pages[i];
      page.updateElementVisibility();
      if (visPages.indexOf(page) > -1 != page.isVisible) {
        this.onPageVisibleChanged.fire(this, {
          page: page,
          visible: page.isVisible,
        });
        this.onPagesVisibleChangedCallback && this.onPagesVisibleChangedCallback();
      }
    }
  }
  public get areInvisibleElementsShowing(): boolean {
    return this.isDesignMode || this.showInvisibleElements;
  }
  public get areEmptyElementsHidden(): boolean {
    return (
      this.isShowingPreview &&
      this.showPreviewBeforeComplete && this.previewMode == "answeredQuestions" && this.isAnyQuestionAnswered
    );
  }
  private get isAnyQuestionAnswered(): boolean {
    const questions = this.getAllQuestions(true);
    for (let i = 0; i < questions.length; i++) {
      if (!questions[i].isEmpty()) return true;
    }
    return false;
  }
  /**
   * Indicates whether the browser has a cookie with a specified [`cookieName`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#cookieName). If this property's value is `true`, the respondent has passed the survey previously.
   * @see setCookie
   * @see deleteCookie
   */
  public get hasCookie(): boolean {
    if (!this.cookieName) return false;
    var cookies = DomDocumentHelper.getCookie();
    return cookies && cookies.indexOf(this.cookieName + "=true") > -1;
  }
  /**
   * Sets a cookie with a specified [`cookieName`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#cookieName) in the browser. If the `cookieName` property value is defined, this method is automatically called on survey completion.
   * @see hasCookie
   * @see deleteCookie
   */
  public setCookie() {
    if (!this.cookieName) return;
    DomDocumentHelper.setCookie(this.cookieName + "=true; expires=Fri, 31 Dec 9999 0:0:0 GMT");
  }
  /**
   * Deletes a cookie with a specified [`cookieName`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#cookieName) from the browser.
   * @see hasCookie
   * @see setCookie
   */
  public deleteCookie() {
    if (!this.cookieName) return;
    DomDocumentHelper.setCookie(this.cookieName + "=;");
  }
  /**
   * @deprecated Use the [`validationEnabled`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#validationEnabled) property instead.
   * @hidden
   */
  public get ignoreValidation(): boolean { return !this.validationEnabled; }
  public set ignoreValidation(val: boolean) { this.validationEnabled = !val; }
  /**
   * Specifies whether data validation is enabled.
   *
   * Default value: `true`
   * @see checkErrorsMode
   * @see hideRequiredErrors
   */
  @property({ defaultValue: true }) validationEnabled: boolean;
  /**
   * Specifies whether respondents can switch the current page even if it contains validation errors.
   *
   * Default value: `false`
   * @see checkErrorsMode
   */
  public validationAllowSwitchPages: boolean = false;
  /**
   * Specifies whether respondents can end a survey with validation errors.
   *
   * Default value: `false`
   * @see checkErrorsMode
   */
  public validationAllowComplete: boolean = false;
  /**
   * Switches the survey to the next page.
   *
   * This method returns a Boolean value that indicates whether the page was successfully switched. `false` is returned if the current page is the last page or if it contains validation errors.
   * @returns `true` if the page was successfully switched; `false` otherwise.
   * @see isLastPage
   * @see prevPage
   * @see completeLastPage
   */
  public nextPage(): boolean {
    if (this.currentSingleElement) return this.performNext();
    if (this.isLastPage) return false;
    return this.doCurrentPageComplete(false);
  }
  public performNext(): boolean {
    const q: any = this.currentSingleElement;
    if (!q) return this.nextPage();
    this.resetNavigationButton();
    if (this.isSingleVisibleInput) {
      if (!q.validateSingleInput()) return false;
      if (q.nextSingleInput()) {
        this.updateButtonsVisibility();
        return true;
      }
    }
    if (!this.validationEnabled) {
      this.performNextAfterValidation(q);
      return true;
    }
    const res = this.validateElements([q], true, this.autoFocusFirstError, (hasErrors: boolean) => {
      if (!hasErrors) {
        this.performNextAfterValidation(q);
      }
    });
    return res === true;
  }
  private performNextAfterValidation(q: Question): boolean {
    this.sendPartialResult();
    const questions = this.getSingleElements();
    const index = questions.indexOf(q);
    if (index < 0 || index === questions.length - 1) return false;
    let keys: any = {};
    let write: IValueWrite = undefined;
    if (q.isQuestion) {
      keys[q.name] = q.value;
      if (this.rootDataScope.addTriggerKeys(keys, q, true)) write = { name: q.name, writer: q };
    } else {
      if (q.isPanel) {
        keys = q.getValue();
        // A panel inside a nesting container, or a nesting panel: its questions' data paths are keys too.
        (<PanelModel><any>q).questions.forEach(inner => this.rootDataScope.addTriggerKeys(keys, inner, true));
      }
    }
    this.checkTriggers(keys, true, false, true, q.name, false, write);
    if (q === this.currentSingleElement) {
      this.currentSingleElement = questions[index + 1];
    }
  }
  public performPrevious(): boolean {
    return this.prevPage();
  }
  private validateOnNavigate(doComplete: boolean, isPreview?: boolean): boolean {
    const skipValidation = this.canGoTroughValidation() || doComplete && this.validationAllowComplete
    || !doComplete && (this.validationAllowSwitchPages || this.isValidateOnComplete) || isPreview && this.isValidateOnComplete;
    const doFunc = (): void => {
      if (isPreview) {
        if (!this.isValidateOnComplete && this.doServerValidation(true, true)) return;
        this.showPreviewCore();
      } else {
        this.doCurrentPageCompleteCore(doComplete);
      }
    };
    if (skipValidation) {
      doFunc();
      return true;
    }
    // A validation that waits for a records question's pending write is dropped with the held completion.
    const epoch = this.questionsWithPendingWrites.length > 0 ? this.heldCompletionEpoch : undefined;
    const func = (hasErrors: boolean) => {
      if (!hasErrors && (epoch === undefined || epoch === this.heldCompletionEpoch)) {
        doFunc();
      }
    };
    if (this.isValidateOnComplete) {
      if (!this.isLastPage) {
        doFunc();
        return true;
      }
      return this.validate(true, this.autoFocusFirstError, func, true) !== true;
    }
    return this.validateCurrentPage(func) !== false;
  }
  private canGoTroughValidation(): boolean { return !this.isEditMode || !this.validationEnabled; }
  public get isCurrentPageHasErrors(): boolean {
    return this.validateActivePage() === false;
  }
  /**
   * Returns `true` if the current page does not contain errors.
   * @see currentPage
   */
  public get isCurrentPageValid(): boolean {
    return this.validateActivePage();
  }
  public hasCurrentPageErrors(onAsyncValidation?: (hasErrors: boolean) => void): boolean {
    return this.hasPageErrors(undefined, onAsyncValidation);
  }
  /**
   * Validates all questions on the current page and returns `false` if the validation fails.
   *
   * If you use validation expressions and at least one of them calls an async function, the `validateCurrentPage` method returns `undefined`. In this case, you should pass a callback function as the `onAsyncValidation` parameter. The function's `hasErrors` Boolean parameter will contain the validation result.
   * @param onAsyncValidation *(Optional)* Pass a callback function. It accepts a Boolean `hasErrors` parameter that equals `true` if the validation fails or `false` otherwise.
   * @see currentPage
   * @see validate
   * @see validateCurrentPage
   */
  public validateCurrentPage(onAsyncValidation?: (hasErrors: boolean) => void): boolean {
    return this.validatePage(undefined, onAsyncValidation);
  }
  public hasPageErrors(page?: PageModel, onAsyncValidation?: (hasErrors: boolean) => void): boolean {
    const res = this.validatePage(page, onAsyncValidation);
    if (res === undefined) return res;
    return !res;
  }
  /**
   * Validates all questions on a specified page and returns `false` if the validation fails.
   *
   * If you use validation expressions and at least one of them calls an async function, the `validatePage` method returns `undefined`. In this case, you should pass a callback function as the `onAsyncValidation` parameter. The function's `hasErrors` Boolean parameter will contain the validation result.
   * @param page Pass the `PageModel` that you want to validate. You can pass `undefined` to validate the [`activePage`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#activePage).
   * @param onAsyncValidation *(Optional)* Pass a callback function. It accepts a Boolean `hasErrors` parameter that equals `true` if the validation fails or `false` otherwise.
   * @see validate
   * @see validateCurrentPage
   */
  public validatePage(page?: PageModel, onAsyncValidation?: (hasErrors: boolean) => void): boolean {
    if (!page) {
      page = this.activePage;
    }
    if (!page) return true;
    return this.validatePageCore(page, this.autoFocusFirstError, onAsyncValidation);
  }
  public hasErrors(fireCallback: boolean = true, focusOnFirstError: boolean = false, onAsyncValidation?: (hasErrors: boolean) => void): boolean {
    const res = this.validate(fireCallback, focusOnFirstError, onAsyncValidation);
    if (res === undefined) return res;
    return !res;
  }
  /**
   * Validates all questions and returns `false` if the validation fails.
   *
   * If you use validation expressions and at least one of them calls an async function, the `validate` method returns `undefined`. In this case, you should pass a callback function as the `onAsyncValidation` parameter. The function's `hasErrors` Boolean parameter will contain the validation result.
   * @param fireCallback *(Optional)* Pass `false` if you do not want to show validation errors in the UI.
   * @param focusFirstError *(Optional)* Pass `true` if you want to focus the first question with a validation error. The survey will be switched to the page that contains this question if required.
   * @param onAsyncValidation *(Optional)* Pass a callback function. It accepts a Boolean `hasErrors` parameter that equals `true` if the validation fails or `false` otherwise.
   * @see validateCurrentPage
   * @see validatePage
   */
  public validate(fireCallback: boolean = true, focusFirstError: boolean = false, onAsyncValidation?: (hasErrors: boolean) => void, changeCurrentPage?: boolean): boolean {
    return this.validateElements(this.getPagesToValidate(), fireCallback, focusFirstError, onAsyncValidation, changeCurrentPage);
  }
  // Pages after the page where a "complete" trigger completes the survey are never reached
  private getPagesToValidate(): Array<PageModel> {
    const pages = this.visiblePages;
    const triggers = this.completedByTriggers || {};
    const pageIds = Object.keys(triggers).map(key => triggers[key].pageId);
    const index = pages.findIndex(page => pageIds.indexOf(page.id) > -1);
    return index < 0 ? pages : pages.slice(0, index + 1);
  }
  private validateElements(elements: Array<PanelModelBase| Question>, fireCallback: boolean = true, focusFirstError: boolean = false, onAsyncValidation?: (hasErrors: boolean) => void, changeCurrentPage?: boolean): boolean {
    if (!!onAsyncValidation) {
      fireCallback = true;
    }
    const callbackResult = !!onAsyncValidation ? (res: boolean) => { onAsyncValidation(!res); } : undefined;
    const context = new ValidationContext({ fireCallback: fireCallback, focusOnFirstError: focusFirstError, callbackResult: callbackResult, changeCurrentPage: !!changeCurrentPage });
    for (const element of elements) {
      element.validateElement(context);
    }
    context.finish();
    return context.runningResult;
  }
  /**
   * Loads survey data, checks it against the survey definition, and returns an array of [detected issues](/form-library/documentation/api-reference/idataissue).
   *
   * This method applies the same survey logic as direct assignment to the [`data`](#data) property, then checks the resulting values and reports issues. Use the `options` parameter to configure these checks.
   *
   * This method does not run the validation rules defined in the JSON schema. To run them, call the [`validate()`](#validate) method separately.
   * @param data A JSON-serializable object with survey answers.
   * @param options *(Optional)* Specifies which issues to report.
   * @param {boolean} options.reportUnknownProperties Reports data properties that do not correspond to a question or another recognized survey result field. Default value: `true`
   * @param {boolean} options.reportInvalidValueTypes Reports values whose type or structure does not match the question configuration. Default value: `true`
   * @param {boolean} options.reportInvalidChoiceValues Reports values that do not match an available choice, matrix column or row, or rating value. Default value: `true`
   * @param {boolean} options.reportExpressionResultMismatches Reports differences between the supplied data and the survey data after loading, including values added, changed, or removed by expressions, defaults, triggers, or other loading behavior. Default value: `false`
   * @returns An array of [detected issues](/form-library/documentation/api-reference/idataissue), or an empty array if the enabled checks find none.
   * @since 3.1.2
   */
  public setData(data: any, options?: IDataVerificationOptions): Array<IDataIssue> {
    const hasData = data !== undefined && data !== null;
    // Two deep copies: Helpers.createCopy() keeps the nested references and would let the model
    // change the caller's object and the snapshot alike.
    const snapshot = hasData ? Helpers.getUnbindValue(data) : {};
    this.assignData(hasData ? Helpers.getUnbindValue(data) : data);
    const context = createVerifyDataContext(options);
    this.initializeForVerification();
    this.verifyDataCore(context);
    if (options?.reportExpressionResultMismatches === true) {
      this.collectExpressionResultMismatches(snapshot, this.data, context);
    }
    return context.issues;
  }
  private initializeForVerification(): void {
    this.pages.forEach(page => page.initializeForVerification());
  }
  private verifyDataCore(context: IVerifyDataContext): void {
    if (context.checks.reportUnknownProperties) {
      this.checkUnknownDataKeys(this.data, context);
    }
    this.pages.forEach(page => page.verifyDataCore(context));
  }
  // IDataScope: the root keys clearIncorrectValues(true) keeps are a scope's (an element's key, a question's
  // comment or totals key) and a calculated value that is a part of the result. Also the key of a value computed on
  // complete: a calculated value's write deletes the key, and a flagged value writes at completion only.
  public isKnownKey(key: string): boolean {
    if (this.rootDataScope.isKnownKey(key)) return true;
    const calcValue = this.getCalculatedValueByName(key);
    return !!calcValue && (calcValue.includeIntoResult || calcValue.calculateOnComplete);
  }
  // The keys of obj (the survey data) that no element knows, at the top and at any depth of its containers' objects.
  // With a context setData() reports them by path; without one clearIncorrectValues(true) removes them, in a copy of
  // each top-level container's object, and an object that becomes empty goes too.
  private checkUnknownDataKeys(obj: any, context?: IVerifyDataContext): boolean {
    // The top level is the survey's index plus its calculated values; below it the scopes are the levels.
    const index = this.getDataKeyIndex();
    const top: IDataKeyLevel = { getInner: (key: string) => index.getScopes(key), isKnownKey: (key: string) => this.isKnownKey(key) };
    const onUnknown = (path: Array<string>, value: any, owner: any): void => {
      const key = path[path.length - 1];
      if (!!context) {
        context.addIssue("unknownProperty", key, value, undefined);
      } else {
        delete owner[key];
      }
    };
    return forEachUnknownKey([top], obj, [], onUnknown, (path: Array<string>, owner: any, walkInner: () => boolean): boolean => {
      const key = path[path.length - 1];
      if (!context && path.length === 1) owner[key] = Helpers.getUnbindValue(owner[key]);
      // getUnbindValue above copies only what Helpers.isValueObject accepts. A null-prototype object, or one from
      // another window, is still the caller's own, so the survey doesn't go into it, as it never did.
      if (!Helpers.isValueObject(owner[key], true)) return false;
      context?.pushSegment(key);
      const isChanged = walkInner();
      context?.popSegment();
      if (isChanged && !context && Helpers.isValueEmpty(owner[key])) delete owner[key];
      return isChanged;
    });
  }
  // The expressionResultMismatch diagnostic. Despite the name it is not limited to expressions:
  // every difference between the response and survey.data after loading is something the model did
  // to the input, a default it added, a value it normalized, a value a trigger set or a condition
  // cleared, a value it dropped. The comparison is deep and the leaves are compared by strict
  // identity, never by Helpers.isTwoValueEquals(), which treats "5" and 5 or "A" and "a " as equal:
  // those are exactly the normalizations this diagnostic exists to show.
  private collectExpressionResultMismatches(oldData: any, newData: any, context: IVerifyDataContext): void {
    this.collectExpressionResultMismatchesCore(oldData, newData, context, undefined);
  }
  private collectExpressionResultMismatchesCore(oldVal: any, newVal: any, context: IVerifyDataContext, rootKey: string): void {
    if (Helpers.isValueObject(oldVal, true) && Helpers.isValueObject(newVal, true) &&
      !Array.isArray(oldVal) && !Array.isArray(newVal)) {
      // Own keys only: a data key named "constructor" or "toString" is data, not an inherited member.
      const hasOwn = (obj: any, key: string): boolean => Object.prototype.hasOwnProperty.call(obj, key);
      Object.keys(oldVal).forEach(key => {
        context.pushSegment(key);
        this.collectExpressionResultMismatchesCore(oldVal[key], hasOwn(newVal, key) ? newVal[key] : undefined, context, rootKey !== undefined ? rootKey : key);
        context.popSegment();
      });
      Object.keys(newVal).forEach(key => {
        if (hasOwn(oldVal, key)) return;
        context.pushSegment(key);
        this.collectExpressionResultMismatchesCore(undefined, newVal[key], context, rootKey !== undefined ? rootKey : key);
        context.popSegment();
      });
      return;
    }
    if (Array.isArray(oldVal) && Array.isArray(newVal)) {
      const count = Math.max(oldVal.length, newVal.length);
      for (let i = 0; i < count; i++) {
        context.pushSegment(i);
        this.collectExpressionResultMismatchesCore(oldVal[i], newVal[i], context, rootKey);
        context.popSegment();
      }
      return;
    }
    if (this.isSameDataLeaf(oldVal, newVal)) return;
    const question = rootKey !== undefined ? this.getQuestionByValueName(rootKey) : undefined;
    context.addIssue("expressionResultMismatch", undefined, oldVal, question, newVal);
  }
  // null and undefined are both "absent", so a key the model stores as null for a value the
  // response left out is not a difference. Everything else is compared by strict identity.
  private isSameDataLeaf(oldVal: any, newVal: any): boolean {
    const oldRes = oldVal === null ? undefined : oldVal;
    const newRes = newVal === null ? undefined : newVal;
    return oldRes === newRes;
  }
  public ensureUniqueNames(element: ISurveyElement = null): void {
    if (element == null) {
      for (var i = 0; i < this.pages.length; i++) {
        this.ensureUniqueName(this.pages[i]);
      }
    } else {
      this.ensureUniqueName(element);
    }
  }
  // A free name across the survey, in every mode, as generated names are: the flat structure answers, not a name
  // scope.
  private ensureUniqueName(element: ISurveyElement) {
    if (element.isPage) {
      this.ensureUniquePageName(element);
    }
    if (element.isPanel) {
      this.ensureUniquePanelName(element);
    }
    if (element.isPage || element.isPanel) {
      var elements = (<IPanel>element).elements;
      for (var i = 0; i < elements.length; i++) {
        this.ensureUniqueNames(elements[i]);
      }
    } else {
      this.ensureUniqueQuestionName(element);
    }
  }
  private ensureUniquePageName(element: ISurveyElement) {
    return this.ensureUniqueElementName(
      element,
      (name: string): ISurveyElement => {
        return this.elementIndex.find(name, isPageKind);
      }
    );
  }
  private ensureUniquePanelName(element: ISurveyElement) {
    return this.ensureUniqueElementName(
      element,
      (name: string): ISurveyElement => {
        return this.elementIndex.find(name, isPanelKind);
      }
    );
  }
  private ensureUniqueQuestionName(element: ISurveyElement) {
    return this.ensureUniqueElementName(
      element,
      (name: string): ISurveyElement => {
        return this.elementIndex.find(name, isQuestionElement, false, true);
      }
    );
  }
  private ensureUniqueElementName(
    element: ISurveyElement,
    getElementByName: (name: string) => ISurveyElement
  ) {
    var existingElement = getElementByName(element.name);
    if (!existingElement || existingElement == element) return;
    var newName = this.getNewName(element.name);
    while(!!getElementByName(newName)) {
      var newName = this.getNewName(element.name);
    }
    element.name = newName;
  }
  private getNewName(name: string): string {
    var pos = name.length;
    while(pos > 0 && name[pos - 1] >= "0" && name[pos - 1] <= "9") {
      pos--;
    }
    var base = name.substring(0, pos);
    var num = 0;
    if (pos < name.length) {
      num = parseInt(name.substring(pos));
    }
    num++;
    return base + num;
  }
  private validateActivePage(isFocusOnFirstError?: boolean): boolean {
    return this.validatePageCore(this.activePage, isFocusOnFirstError);
  }
  private validatePageCore(page: PageModel, isFocusOnFirstError?: boolean, onAsyncValidation?: (hasErrors: boolean) => void): boolean {
    if (isFocusOnFirstError === undefined) {
      isFocusOnFirstError = this.focusOnFirstError;
    }
    if (!page) return true;
    let callback: any = undefined;
    let syncCallbackHasErrors: boolean | undefined;
    if (onAsyncValidation) {
      callback = (res: boolean) => {
        if (syncCallbackHasErrors === undefined) {
          syncCallbackHasErrors = !res;
        } else {
          const handlerHasErrors = this.fireValidatedErrorsOnPage(page);
          onAsyncValidation(!res || handlerHasErrors);
        }
      };
    }
    const res = page.validate(true, isFocusOnFirstError, callback);
    if (syncCallbackHasErrors === undefined && onAsyncValidation) {
      syncCallbackHasErrors = false;
      return res;
    }
    const handlerHasErrors = this.fireValidatedErrorsOnPage(page);
    if (onAsyncValidation && syncCallbackHasErrors !== undefined) {
      onAsyncValidation(syncCallbackHasErrors || handlerHasErrors);
    }
    return res && !handlerHasErrors;
  }
  private fireValidatedErrorsOnPage(page: PageModel): boolean {
    if (this.onValidatePage.isEmpty || !page) return false;
    const questionsOnPage = this.getNestedQuestionsByQuestionArray(page.questions, true);
    var questions = new Array<Question>();
    var errors = new Array<SurveyError>();
    for (var i = 0; i < questionsOnPage.length; i++) {
      var q = questionsOnPage[i];
      if (q.errors.length > 0) {
        questions.push(q);
        for (var j = 0; j < q.errors.length; j++) {
          errors.push(q.errors[j]);
        }
      }
    }
    const errorsCountBeforeFire = errors.length;
    this.onValidatePage.fire(this, {
      questions: questions,
      errors: errors,
      page: page,
    });
    return errors.length > errorsCountBeforeFire;
  }
  /**
   * Switches the survey to the previous page.
   *
   * This method returns a Boolean value that indicates whether the page was successfully switched. `false` is returned if the current page is the first page.
   * @returns `true` if the page was successfully switched; `false` otherwise.
   * @see isFirstPage
   * @see nextPage
   */
  public prevPage(): boolean {
    if (this.isFirstPage || this.state === "starting") return false;
    this.resetNavigationButton();
    const curElement = this.currentSingleElement;
    if (this.doSkipOnPrevPage(curElement)) return true;
    if (curElement) return this.prevPageSingleElement(curElement);

    const vPages = this.visiblePages;
    const index = vPages.indexOf(this.currentPage);
    this.currentPage = vPages[index - 1];
    return true;
  }
  private doSkipOnPrevPage(curElement: IElement): boolean {
    const toEl = curElement || this.currentPage;
    const skipped = this.skippedPages.find(sp => sp.to === toEl);
    let elTo: any = undefined;
    if (!!skipped) {
      this.skippedPages.splice(this.skippedPages.indexOf(skipped), 1);
      const el = skipped.from;
      if (!el.isDisposed && el.isVisible) {
        elTo = el;
      }
    }
    if (!!elTo) {
      if (!!curElement) {
        this.currentSingleElement = elTo;
      } else {
        this.currentPage = elTo;
      }
    }
    return !!elTo;
  }
  private prevPageSingleElement(curElement: IElement): boolean {
    if (this.isSingleVisibleInput) {
      if ((<Question>curElement).prevSingleInput()) {
        this.updateButtonsVisibility();
        return true;
      }
    }
    const questions = this.getSingleElements();
    const index = questions.indexOf(curElement);
    if (index === 0) return false;
    this.currentSingleElement = questions[index - 1];
    return true;
  }
  /**
   * Completes the survey if it currently displays the last page and the page contains no validation errors. If both these conditions are met, this method returns `true`; otherwise, `false`.
   *
   * If you want to complete the survey regardless of the current page and validation errors, use the [`doComplete()`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#doComplete) method.
   * @see isCurrentPageValid
   * @see nextPage
   */
  public tryComplete(): boolean {
    if (this.isValidateOnComplete) {
      this.cancelPreview();
    }
    this.doCurrentPageComplete(true);
    return this.isCompleted;
  }
  /**
   * @deprecated Use the [`tryComplete`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#tryComplete) method instead.
   * @hidden
   */
  public completeLastPage(): boolean {
    return this.tryComplete();
  }
  private isNavigationButtonPressed: boolean = false;
  public navigationMouseDown(): boolean {
    this.isNavigationButtonPressed = true;
    return true;
  }
  private resetNavigationButton() {
    this.isNavigationButtonPressed = false;
  }
  public nextPageUIClick(): boolean {
    return this.performNext();
  }
  /**
   * Displays a [preview of given answers](https://surveyjs.io/form-library/documentation/design-survey/create-a-multi-page-survey#preview-page). Returns `false` if the preview cannot be displayed because of validation errors.
   * @see cancelPreview
   * @see showPreviewBeforeComplete
   * @see onShowingPreview
   * @see state
   */
  public showPreview(): boolean {
    this.resetNavigationButton();
    if (this.validateOnNavigate(true, true) === false) return false;
    return this.isShowingPreview;
  }
  private showPreviewCore(): void {
    var options = { allowShowPreview: true, allow: true };
    this.onShowingPreview.fire(this, options);
    this.isShowingPreview = options.allowShowPreview && options.allow;
  }
  /**
   * Cancels a [preview of given answers](https://surveyjs.io/form-library/documentation/design-survey/create-a-multi-page-survey#preview-page) and switches the survey to the page specified by the `currentPage` parameter.
   * @param currentPage A new current page. If you do not specify this parameter, the survey displays the last page.
   * @see showPreview
   * @see showPreviewBeforeComplete
   * @see state
   */
  public cancelPreview(currentPage: any = null): void {
    if (!this.isShowingPreview) return;
    this.gotoPageFromPreview = currentPage;
    this.isShowingPreview = false;
    const page = <PageModel>(<any>this.currentSingleElement)?.page;
    if (!!page) {
      page.updateRows();
      this.currentPage = page;
    }
  }
  private gotoPageFromPreview: PageModel;
  public cancelPreviewByPage(panel: IPanel): any {
    this.cancelPreview(<PageModel>panel);
  }
  protected doCurrentPageComplete(doComplete: boolean): boolean {
    if (this.isValidatingOnServer) return false;
    this.resetNavigationButton();
    return this.validateOnNavigate(doComplete) === true;
  }
  private doCurrentPageCompleteCore(doComplete: boolean): boolean {
    if (doComplete && this.holdCompletionForSourceWrites()) return false;
    if (this.doServerValidation(doComplete)) return false;
    if (doComplete) {
      if (this.currentPage)this.currentPage.passed = true;
      return this.doComplete(this.canBeCompletedByTrigger, this.completedTrigger);
    }
    this.doNextPage();
    return true;
  }
  public get isSinglePage(): boolean {
    return this.questionsOnPageMode == "singlePage";
  }
  public set isSinglePage(val: boolean) {
    this.questionsOnPageMode = val ? "singlePage" : "standard";
  }
  public get isSingleVisibleQuestion(): boolean {
    return !this.isDesignMode && (this.isSingleVisibleQuestionVal(this.questionsOnPageMode) || this.isSingleVisibleInput);
  }
  public get isSingleVisibleInput(): boolean {
    return !this.isDesignMode && this.questionsOnPageMode == "inputPerPage";
  }
  private isSingleVisibleQuestionVal(val: string): boolean {
    return val === "questionPerPage" || val === "questionOnPage";
  }
  /**
   * Specifies how to distribute survey elements between pages.
   *
   * Possible values:
   *
   * - `"singlePage"` - Combines all survey pages into a single page.
   * - `"questionPerPage"` - Displays each question on a separate page.
   * - `"inputPerPage"` - Displays each input field on a separate page. Complex questions&mdash;such as [Single-Select Matrix](https://surveyjs.io/form-library/documentation/api-reference/matrix-table-question-model), [Multi-Select Matrix](https://surveyjs.io/form-library/documentation/api-reference/matrix-table-with-dropdown-list), [Dynamic Matrix](https://surveyjs.io/form-library/documentation/api-reference/dynamic-matrix-table-question-model), [Dynamic Panel](https://surveyjs.io/form-library/documentation/api-reference/dynamic-panel-model), and [Multiple Textboxes](https://surveyjs.io/form-library/documentation/api-reference/multiple-text-entry-question-model)&mdash;are split so that each input field appears on its own page. [View Demo](https://surveyjs.io/form-library/examples/loop-and-merge/)
   * - `"standard"` (default) - Retains the original structure specified in the JSON schema.
   */
  @property() questionsOnPageMode: string;
  /**
   * Gets or sets a Boolean value that specifies whether the first page is a start page.
   *
   * Refer to the following help topic for more information: [Start Page](https://surveyjs.io/form-library/documentation/design-survey/create-a-multi-page-survey#start-page).
   * @see startPage
   * @see activePage
   * @since 2.0.0
   */
  @property() firstPageIsStartPage: boolean;
  /**
   * @deprecated Use the [`firstPageIsStartPage`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#firstPageIsStartPage) property instead.
   * @hidden
   */
  public get firstPageIsStarted(): boolean {
    return this.firstPageIsStartPage;
  }
  public set firstPageIsStarted(val: boolean) {
    this.firstPageIsStartPage = val;
  }
  isPageStarted(page: IPage): boolean {
    return (
      this.firstPageIsStartPage && this.pages.length > 1 && this.pages[0] === page
    );
  }
  /**
   * Specifies whether to show a preview of given answers before they are submitted.
   *
   * Default value: `false`
   *
   * [View Demo](https://surveyjs.io/form-library/examples/survey-preview/ (linkStyle))
   * @see previewMode
   * @see showPreview
   * @see cancelPreview
   */
  @property() showPreviewBeforeComplete: boolean | any;
  public setShowPreviewBeforeComplete(val: boolean | any) {
    if (val === undefined || val === "noPreview" || val === false) {
      this.setPropertyValue("showPreviewBeforeComplete", false);
    } else {
      this.setPropertyValue("showPreviewBeforeComplete", true);
      if (val === "showAllQuestions")this.previewMode = "allQuestions";
      if (val === "showAnsweredQuestions")this.previewMode = "answeredQuestions";
    }
  }
  /**
   * Specifies whether the [preview of given answers](https://surveyjs.io/form-library/documentation/design-survey/create-a-multi-page-survey#preview-page) includes all or only answered questions.
   *
   * Possible values:
   *
   * - `"allQuestions"` (default)
   * - `"answeredQuestions"`
   *
   * [View Demo](https://surveyjs.io/form-library/examples/survey-preview/ (linkStyle))
   * @since 2.0.0
   */
  @property() previewMode: string;
  protected onFirstPageIsStartedChanged(): void {
    this.isStartedState = this.firstPageIsStartPage && this.pages.length > 1;
    this.pageVisibilityChanged(this.pages[0], !this.isStartedState);
  }
  private runningPages: any;
  private pageContainerValue: PageModel;
  private onShowingPreviewChanged() {
    this.updatePagesContainer();
    this.notifyQuestionsSingleInputModeChanged();
  }
  // Dynamic panels and matrices do not page in single-input mode, except in the preview.
  private notifyQuestionsSingleInputModeChanged(): void {
    this.getAllQuestions().forEach(q => (<any>q).onSurveySingleInputModeChanged());
  }
  private createRootPage(name: string, pages: Array<PageModel>): PageModel {
    const container = Serializer.createClass("page");
    container.name = name;
    container.isPageContainer = true;
    pages.forEach(page => {
      if (!page.isStartPage) {
        container.addElement(page);
      }
    });
    return container;
  }
  private disposeContainerPage(): void {
    let cPage = this.pageContainerValue;
    const elements = [].concat(cPage.elements);
    elements.forEach(el => cPage.removeElement(el));
    cPage.dispose();
    this.pageContainerValue = undefined;
  }
  private updatePagesContainer(): void {
    if (this.isDesignMode) return;
    this.getAllQuestions().forEach(q => q.updateElementVisibility());
    this.setPropertyValue("currentPage", undefined);
    const singleName = "single-page";
    const previewName = "preview-page";
    let rootPage: PageModel = undefined;
    if (this.isSinglePage) {
      const cPage = this.pageContainerValue;
      if (cPage && cPage.name === previewName) {
        rootPage = <PageModel>cPage.elements[0];
        this.disposeContainerPage();
      } else {
        rootPage = this.createRootPage(singleName, this.pages);
      }
    }
    if (this.isShowingPreview) {
      rootPage = this.createRootPage(previewName, rootPage ? [rootPage] : this.pages);
    }
    if (rootPage) {
      rootPage.setSurveyImpl(this);
      this.pageContainerValue = rootPage;
      this.currentPage = rootPage;
      if (!!this.currentSingleElementValue) {
        this.visiblePages.forEach(page => page.updateRows());
      }
    }
    let isCurrentPageSet = false;
    if (!this.isSinglePage && !this.isShowingPreview) {
      this.disposeContainerPage();
      let curPage = this.gotoPageFromPreview;
      this.gotoPageFromPreview = null;
      if (Helpers.isValueEmpty(curPage) && this.visiblePageCount > 0) {
        curPage = this.visiblePages[this.visiblePageCount - 1];
      }
      if (!!curPage) {
        isCurrentPageSet = true;
        this.pageChangeFromPreviewScope.run(() => { this.currentPage = curPage; });
      }
    }
    if (!this.currentPage && this.visiblePageCount > 0 && !isCurrentPageSet) {
      this.currentPage = this.visiblePages[0];
    }
    if (this.isShowingPreview) {
      this.pages.forEach(page => {
        page.onFirstRendering();
      });
    }
    this.pages.forEach(page => {
      if (page.wasRendered) {
        page.updateElementCss(true);
      }
    });
    this.updateButtonsVisibility();
  }
  private currentSingleElementValue: IElement | undefined;
  private getSingleElements(includeEl?: IElement): Array<IElement> {
    const res = new Array<IElement>();
    const pages = this.pages;
    const isSingleInput = this.isSingleVisibleInput;
    for (var i: number = 0; i < pages.length; i++) {
      const p = pages[i];
      if (!p.isStartPage && p.isVisible) {
        const els: Array<any> = [];
        if (isSingleInput) {
          p.addQuestionsToList(els, true);
        } else {
          p.elements.forEach(el => els.push(el));
        }
        els.forEach(el => { if (el === includeEl || el.isVisible) res.push(el); });
      }
    }
    return res;
  }
  public get currentSingleElement(): IElement | undefined {
    return !this.isShowingPreview ? this.currentSingleElementValue : undefined;
  }
  public set currentSingleElement(val: IElement | undefined) {
    if (!!val && val.isQuestion && this.isSingleVisibleQuestionVal(this.questionsOnPageMode)) {
      while(val.parent && val.parent.isPanel) {
        val = <IElement>(<any>val.parent);
      }
    }
    const oldVal = this.currentSingleElement;
    if (val !== oldVal && !this.isCompleted) {
      const valQuestion = val?.isQuestion ? <Question>val : undefined;
      const oldValQuestion = oldVal?.isQuestion ? <Question>oldVal : undefined;
      const page = <PageModel>(<any>val)?.page;
      const options: any = !!page && !!oldVal ? this.createPageChangeEventOptions(page, <PageModel>(<any>oldVal).page, valQuestion, oldValQuestion) : undefined;
      const changingFunc = () => {
        this.currentSingleElementValue = val;
        if (!!val) {
          if (this.isSingleVisibleInput && val.isQuestion) {
            (<Question>val).onSetAsSingleInput();
          }
          page.updateRows();
          if (page !== this.currentPage) {
            this.currentPage = page;
          } else {
            if (!!valQuestion && this.autoFocusFirstQuestion) {
              valQuestion.focus();
            }
          }
          this.updateButtonsVisibility();
          if (!!options) {
            this.onCurrentPageChanged.fire(this, options);
          }
        } else {
          this.visiblePages.forEach(page => page.updateRows());
        }
      };

      if (!options) {
        changingFunc();
      } else {
        this.currentPageChanging(options, changingFunc);
      }
    }
  }
  public get currentSingleQuestion(): Question | undefined {
    const res = this.currentSingleElement;
    return !!res && res.isQuestion ? <Question>res : undefined;
  }
  public set currentSingleQuestion(val: Question | undefined) {
    this.currentSingleElement = val;
  }
  public supportsNestedSingleInput(question: IQuestion): boolean {
    const options = { question: <Question>question, enabled: true };
    this.onCheckSingleInputPerPageMode.fire(this, options);
    return options.enabled;
  }
  public updateNestedSingleQuestions(question: IQuestion, nestedQuestions: Array<IQuestion>): void {
    const options: any = { question: question, nestedQuestions: nestedQuestions };
    this.onGetLoopQuestions.fire(this, options);
  }
  private changeCurrentSingleElementOnVisibilityChanged(): void {
    const el = this.currentSingleElement;
    if (!el || el.isVisible) return;
    const els = this.getSingleElements(el);
    const index = els.indexOf(el);
    const newEl = (index > 0) ? els[index - 1] : (index < els.length - 1 ? els[index + 1] : undefined);
    this.currentSingleElement = newEl;
  }
  private pageChangeFromPreviewScope = new Scope();
  protected onQuestionsOnPageModeChanged(oldValue: string): void {
    if (this.isShowingPreview || this.isDesignMode) return;
    this.skippedPages = [];
    this.currentSingleElement = undefined;
    if (oldValue === "singlePage") {
      this.updatePagesContainer();
    }
    if (oldValue === "inputPerPage") {
      this.getAllQuestions().forEach(q => q.resetSingleInput());
    }
    if (oldValue === "inputPerPage" || this.isSingleVisibleInput) {
      this.notifyQuestionsSingleInputModeChanged();
    }
    if (this.isSinglePage) {
      this.updatePagesContainer();
    }
    this.setupSingleInputNavigationActions();
    if (this.isSingleVisibleQuestion) {
      const els = this.getSingleElements();
      if (els.length > 0) {
        this.currentSingleElement = els[0];
      }
    }
  }
  private setupSingleInputNavigationActions(): void {
    const actionAddId = "sv-singleinput-add";
    if (this.isSingleVisibleInput) {
      const addItem = (): void => {
        this.currentSingleQuestion.singleInputAddItem(true);
        this.resetNavigationButton();
      };
      this.addNavigationItem({ id: actionAddId, visible: false, action: (): void => addItem() });
    } else {
      this.removeNavigationItem(actionAddId);
    }
  }
  private getPageStartIndex(): number {
    return this.firstPageIsStartPage && this.pages.length > 0 ? 1 : 0;
  }
  /**
   * Indicates whether the [current page](#currentPage) is the first page.
   *
   * > If the survey displays the [start page](https://surveyjs.io/form-library/documentation/design-survey/create-a-multi-page-survey#start-page), this property contains `false`. Use the [`isStartPageActive`](#isStartPageActive) property to find out whether the start page is currently displayed.
   */
  public get isFirstPage(): boolean {
    return this.getPropertyValue("isFirstPage");
  }
  /**
   * Indicates whether the [current page](#currentPage) is the last page.
   */
  public get isLastPage(): boolean {
    return this.getPropertyValue("isLastPage");
  }
  public updateNavigationElements(): void {
    this.updateButtonsVisibility();
    if (this.isSingleVisibleInput) {
      this.updateProgressText();
    }
  }
  private updateButtonsVisibility(): void {
    this.updateIsFirstLastPageState();
    this.setPropertyValue("isShowPrevButton", this.calcIsShowPrevButton());
    this.setPropertyValue("isShowNextButton", this.calcIsShowNextButton());
    this.setPropertyValue("isCompleteButtonVisible", this.calcIsCompleteButtonVisible());
    this.setPropertyValue("isPreviewButtonVisible", this.calcIsPreviewButtonVisible());
    this.setPropertyValue("isCancelPreviewButtonVisible", this.calcIsCancelPreviewButtonVisible());
    this.updateSingleInputActions();
  }
  private updateSingleInputActions() {
    if (!this.isSingleVisibleInput) return;
    const q = this.currentSingleQuestion;
    if (!q) return;
    function updateBtn(addBtn: IAction) {
      if (addBtn) {
        addBtn.title = q.getSingleInputAddText();
        addBtn.visible = !!addBtn.title;
      }
    }
    updateBtn(this.navigationBar.getActionById("sv-singleinput-add"));
  }
  public get isShowPrevButton(): boolean {
    return this.getPropertyValue("isShowPrevButton");
  }
  public get isShowNextButton(): boolean {
    return this.getPropertyValue("isShowNextButton");
  }
  public get isCompleteButtonVisible(): boolean {
    return this.getPropertyValue("isCompleteButtonVisible");
  }
  public get isPreviewButtonVisible(): boolean {
    return this.getPropertyValue("isPreviewButtonVisible");
  }
  public get isCancelPreviewButtonVisible(): boolean {
    return this.getPropertyValue("isCancelPreviewButtonVisible");
  }
  public get isFirstElement(): boolean | undefined {
    return this.getPropertyValue("isFirstElement");
  }
  public get isLastElement(): boolean | undefined {
    return this.getPropertyValue("isLastElement");
  }
  private updateIsFirstLastPageState() {
    const curPage = this.currentPage;
    let fVal: boolean | undefined = undefined;
    let lVal: boolean | undefined = undefined;
    const q = this.currentSingleElement;
    if (!!q) {
      let isFirstInput = true;
      let isLastInput = true;
      if (this.isSingleVisibleInput) {
        const inputState = (<Question>q).getSingleInputElementPos();
        if (inputState !== 0) {
          isFirstInput = inputState === -1;
          isLastInput = inputState === 1;
        }
      }
      const questions = this.getSingleElements();
      const index = questions.indexOf(q);
      if (index >= 0) {
        fVal = isFirstInput && index === 0;
        lVal = isLastInput && index === questions.length - 1;
      }
    }
    this.setPropertyValue("isFirstPage", !!curPage && curPage === this.firstVisiblePage && (!q || fVal === true));
    this.setPropertyValue("isLastPage", !!curPage && curPage === this.lastVisiblePage && (!q || lVal === true));
    this.setPropertyValue("isFirstElement", fVal);
    this.setPropertyValue("isLastElement", lVal);
  }
  private get isLastPageOrElement(): boolean {
    return this.isLastElement !== undefined ? this.isLastElement : this.isLastPage;
  }
  private get isFirstPageOrElement(): boolean {
    return this.isFirstElement !== undefined ? this.isFirstElement : this.isFirstPage;
  }
  private calcIsShowPrevButton(): boolean {
    if (this.isFirstPageOrElement || !this.showPrevButton || this.state !== "running") return false;
    if (this.isFirstElement !== undefined) return true;
    const page = this.visiblePages[this.currentPageNo - 1];
    return page && page.getMaxTimeToFinish() <= 0;
  }
  private calcIsShowNextButton(): boolean {
    return this.state === "running" && !this.isLastPageOrElement && !this.canBeCompletedByTrigger;
  }
  public calcIsCompleteButtonVisible(): boolean {
    const state = this.state;
    return this.isEditMode && (this.state === "running" &&
      (this.isLastPageOrElement && !this.showPreviewBeforeComplete || this.canBeCompletedByTrigger)
      || state === "preview") && this.showCompleteButton;
  }
  private calcIsPreviewButtonVisible(): boolean {
    return (
      this.isEditMode &&
      this.showPreviewBeforeComplete &&
      this.state == "running" && this.isLastPageOrElement
    );
  }
  private calcIsCancelPreviewButtonVisible(): boolean {
    return (
      this.isEditMode &&
      this.showPreviewBeforeComplete &&
      this.state == "preview"
    );
  }
  private get firstVisiblePage(): PageModel {
    if (this.visiblePageCount === 1) return this.visiblePages[0];
    const pages = this.pages;
    for (let i = 0; i < pages.length; i++) {
      if (this.isPageInVisibleList(pages[i])) return pages[i];
    }
    return null;
  }
  private get lastVisiblePage(): PageModel {
    if (this.visiblePageCount === 1) return this.visiblePages[0];
    const pages = this.pages;
    for (let i = pages.length - 1; i >= 0; i--) {
      if (this.isPageInVisibleList(pages[i])) return pages[i];
    }
    return null;
  }
  /**
   * Completes the survey.
   *
   * When you call this method, Form Library performs the following actions:
   *
   * 1. Saves a cookie if the [`cookieName`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#cookieName) property is set.
   * 1. Switches the survey [`state`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#state) to `"completed"`.
   * 1. Raises the [`onComplete`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#onComplete) event.
   * 1. Navigates the user to a URL specified by the [`navigateToUrl`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#navigateToUrl) or [`navigateToUrlOnCondition`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#navigateToUrlOnCondition) property.
   *
   * The `doComplete()` method completes the survey regardless of validation errors and the current page. If you need to ensure that survey results are valid and full, call the [`tryComplete()`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#tryComplete) method instead.
   *
   * @param isCompleteOnTrigger For internal use.
   * @param completeTrigger For internal use.
   * @returns `false` if survey completion is cancelled within the [`onCompleting`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#onCompleting) event handler; otherwise, `true`.
   */
  public doComplete(isCompleteOnTrigger: boolean = false, completeTrigger?: Trigger): boolean | undefined {
    if (this.isCompleted) return;

    return this.checkOnCompletingEvent(isCompleteOnTrigger, completeTrigger, (allow) => {
      if (allow) {
        this.checkOnPageTriggers(true);
        this.stopTimer();
        this.notifyQuestionsOnHidingContent(this.currentPage);
        this.isCompleted = true;
        this.cancelPreview();
        this.clearUnusedValues();
        this.runOnCompleteCalculations();
        this.saveDataOnComplete(isCompleteOnTrigger, completeTrigger);
        this.setCookie();
      } else {
        this.isCompleted = false;
      }
    });
  }
  // Runs the calculated values flagged calculateOnComplete and writes their results. The completion calls it
  // after the invisible values are cleared, so onComplete and sendResult see them. An application that sends
  // survey.data before completion (partial saves) calls it first to have them in the data; such a call does
  // not clear the invisible values. The write is silent: it runs no conditions and fires no onVariableChanged.
  public runOnCompleteCalculations(): void {
    CalculatedValue.runOnComplete(this.calculatedValues, this.getFilteredProperties(), (name: string, value: any) => {
      if (!isProtoKey(name.toLowerCase())) {
        this.setVariableCore(name, value);
      }
    });
  }
  private saveDataOnComplete(isCompleteOnTrigger: boolean = false, completeTrigger?: Trigger) {
    let previousCookie = this.hasCookie;
    const showSaveInProgress = (text: string) => {
      savingDataStarted = true;
      this.setCompletedState("saving", text);
    };
    const showSaveError = (text: string) => {
      this.setCompletedState("error", text);
    };
    const showSaveSuccess = (text: string) => {
      this.setCompletedState("success", text);
      this.navigateTo();
    };
    const clearSaveMessages = (text: string) => {
      this.setCompletedState("", "");
    };
    var savingDataStarted = false;
    var onCompleteOptions = {
      isCompleteOnTrigger: isCompleteOnTrigger,
      completeTrigger: completeTrigger,
      showSaveInProgress: showSaveInProgress,
      showSaveError: showSaveError,
      showSaveSuccess: showSaveSuccess,
      clearSaveMessages: clearSaveMessages,
      //Obsolete functions
      showDataSaving: showSaveInProgress,
      showDataSavingError: showSaveError,
      showDataSavingSuccess: showSaveSuccess,
      showDataSavingClear: clearSaveMessages
    };
    this.onComplete.fire(this, onCompleteOptions);
    if (!previousCookie && this.surveyPostId) {
      this.sendResult();
    }
    if (!savingDataStarted) {
      this.navigateTo();
    }
  }
  private checkOnCompletingEvent(isCompleteOnTrigger: boolean, completeTrigger: Trigger, onComplete: (allow: boolean) => void): boolean | undefined {
    let result: boolean | undefined = undefined;
    const options: CompletingEvent = {
      allowComplete: true,
      allow: true,
      isCompleteOnTrigger: isCompleteOnTrigger,
      completeTrigger: completeTrigger
    };
    const doCompleteFunc = () => {
      this.setIsNavigationBlocked(false);
      const allow = options.allowComplete && options.allow;
      if (!!options.message) {
        this.notify(options.message, allow ? "success" : "error");
      }
      result = allow;
      onComplete(allow);
    };
    this.onCompleting.fire(this, options, doCompleteFunc, () => this.setIsNavigationBlocked(true));
    return result;
  }
  /**
   * Starts the survey. Applies only if the survey has a [start page](https://surveyjs.io/form-library/documentation/design-survey/create-a-multi-page-survey#start-page).
   * @see firstPageIsStartPage
   * @see completeLastPage
   */
  public start(): boolean {
    if (!this.firstPageIsStartPage) return false;
    this.isCurrentPageRendering = true;
    if (!this.validatePageCore(this.startPage, this.autoFocusFirstError)) return false;
    this.isStartedState = false;
    this.notifyQuestionsOnHidingContent(this.pages[0]);
    this.startTimerFromUI();
    this.onStarted.fire(this, {});
    this.updateVisibleIndexes();
    this.currentPageNo = 0;
    if (!!this.currentPage) {
      this.currentPage.onFirstRendering();
      this.currentPage.locStrsChanged();
    }
    return true;
  }
  /**
   * Indicates whether the current page is being [validated on a server](#onServerValidateQuestions).
   */
  public get isValidatingOnServer(): boolean {
    return this.getPropertyValue("isValidatingOnServer", false);
  }
  private serverValidationEventCount: number;
  private setIsValidatingOnServer(val: boolean) {
    if (val == this.isValidatingOnServer) return;
    this.setPropertyValue("isValidatingOnServer", val);
    this.onIsValidatingOnServerChanged();
  }
  private createServerValidationOptions(doComplete: boolean, isPreview: boolean, page: PageModel): ServerValidateQuestionsEvent {
    var self = this;
    const options = {
      data: <{ [index: string]: any }>{},
      errors: {},
      survey: this,
      complete: function () {
        self.completeServerValidation(options, isPreview, page);
      },
    };
    if (doComplete && this.isValidateOnComplete) {
      options.data = this.data;
    } else {
      var questions = this.activePage.questions;
      for (var i = 0; i < questions.length; i++) {
        var question = questions[i];
        if (!question.visible) continue;
        const value = question.getValueScope().getValue(question.getValueName());
        if (!this.isValueEmpty(value)) {
          setValueByPath(options.data, question.getDataPath(), value, true);
        }
      }
    }
    return options;
  }
  protected onIsValidatingOnServerChanged() { }
  protected doServerValidation(doComplete: boolean, isPreview: boolean = false, page?: PageModel): boolean {
    if (
      !this.onServerValidateQuestions ||
      (<EventBase<SurveyModel>>this.onServerValidateQuestions).isEmpty
    )
      return false;
    if (!doComplete && this.isValidateOnComplete) return false;
    this.setIsValidatingOnServer(true);
    const isFunc = typeof this.onServerValidateQuestions === "function";
    this.serverValidationEventCount = !isFunc ? this.onServerValidateQuestions.length : 1;
    if (isFunc) {
      (<Function><any>this.onServerValidateQuestions)(this, this.createServerValidationOptions(doComplete, isPreview, page));
    } else {
      (<EventBase<SurveyModel, ServerValidateQuestionsEvent>>this.onServerValidateQuestions).fireByCreatingOptions(this, () => { return this.createServerValidationOptions(doComplete, isPreview, page); });
    }
    return true;
  }
  private completeServerValidation(options: any, isPreview: boolean, page: PageModel) {
    if (this.serverValidationEventCount > 1) {
      this.serverValidationEventCount--;
      if (!!options && !!options.errors && Object.keys(options.errors).length === 0) return;
    }
    this.serverValidationEventCount = 0;
    this.setIsValidatingOnServer(false);
    if (!options && !options.survey) return;
    var self = options.survey;
    let isValid = true;
    if (options.errors) {
      var hasToFocus = this.autoFocusFirstError;
      for (var name in options.errors) {
        var question = self.getQuestionByName(name);
        if (question && question["errors"]) {
          isValid = false;
          question.addError(new CustomError(options.errors[name], this));
          if (hasToFocus) {
            hasToFocus = false;
            if (!!question.page) {
              this.currentPage = question.page;
            }
            question.focus(true);
          }
        }
      }
      this.fireValidatedErrorsOnPage(this.currentPage);
    }
    if (isValid) {
      if (isPreview) {
        this.showPreviewCore();
      } else {
        if (page) {
          this.currentPage = page;
        } else {
          if (self.isLastPage) {
            if (!self.holdCompletionForSourceWrites()) self.doComplete();
          } else self.doNextPage();
        }
      }
    }
  }
  protected doNextPage() {
    var curPage = this.currentPage;
    this.checkOnPageTriggers(false);
    this.sendPartialResult();
    if (!this.isCompleted) {
      if (curPage === this.currentPage) {
        var vPages = this.visiblePages;
        var index = vPages.indexOf(this.currentPage);
        this.currentPage = vPages[index + 1];
      }
    } else {
      this.doComplete(true);
    }
  }
  public setCompleted(trigger: Trigger): void {
    this.doComplete(true, trigger);
  }
  private sendPartialResult(): void {
    if (this.partialSendEnabled && !this.isCompleted) {
      this.sendResult(this.surveyPostId, this.clientId, true);
    }
  }
  canBeCompleted(trigger: Trigger, isCompleted: boolean): void {
    if (!settings.triggers.changeNavigationButtonsOnComplete) return;
    const prevCanBeCompleted = this.canBeCompletedByTrigger;
    if (!this.completedByTriggers)this.completedByTriggers = {};
    if (isCompleted) {
      this.completedByTriggers[trigger.uniqueId] = { trigger: trigger, pageId: this.currentPage?.id };
    } else {
      delete this.completedByTriggers[trigger.uniqueId];
    }
    if (prevCanBeCompleted !== this.canBeCompletedByTrigger) {
      this.updateButtonsVisibility();
    }
  }
  private completedByTriggers: HashTable<any>;
  private get canBeCompletedByTrigger(): boolean {
    if (!this.completedByTriggers) return false;
    const keys = Object.keys(this.completedByTriggers);
    if (keys.length === 0) return false;
    const id = this.currentPage?.id;
    if (!id) return true;
    for (let i = 0; i < keys.length; i++) {
      if (id === this.completedByTriggers[keys[i]].pageId) return true;
    }
    return false;
  }
  private get completedTrigger(): Trigger {
    if (!this.canBeCompletedByTrigger) return undefined;
    const key = Object.keys(this.completedByTriggers)[0];
    return this.completedByTriggers[key].trigger;
  }
  /**
   * Returns HTML content displayed on the [complete page](https://surveyjs.io/form-library/documentation/design-survey/create-a-multi-page-survey#complete-page).
   *
   * To specify HTML content, use the [`completedHtml`](#completedHtml) property.
   */
  public get processedCompletedHtml(): string {
    var html = this.renderedCompletedHtml;
    return !!html ? this.processHtml(html, "completed") : "";
  }
  /**
   * Returns HTML content displayed to a user who has completed the survey before. To identify such users, the survey uses a [cookie name](#cookieName).
   *
   * To specify HTML content, use the [`completedBeforeHtml`](#completedBeforeHtml) property.
   */
  public get processedCompletedBeforeHtml(): string {
    return this.getLocStringHtml(this.locCompletedBeforeHtml);
  }
  /**
   * Returns HTML content displayed while a survey JSON schema is [being loaded](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#beginLoading).
   *
   * To specify HTML content, use the [`loadingHtml`](#loadingHtml) property.
   */
  public get processedLoadingHtml(): string {
    return this.getLocStringHtml(this.locLoadingHtml);
  }
  /**
   * Returns an object that provides information about survey progress.
   *
   * The returned object includes the following properties:
   *
   * - `questionCount`: `number`\
   * The total number of questions with input fields. [Image](https://surveyjs.io/form-library/examples/add-image-and-video-to-survey/), [HTML](https://surveyjs.io/form-library/examples/questiontype-html/), and [Expression](https://surveyjs.io/form-library/examples/questiontype-expression/) questions are excluded.
   *
   * - `answeredQuestionCount`: `number`\
   * The number of questions that have been answered.
   *
   * - `requiredQuestionCount`: `number`\
   * The number of questions marked as required.
   *
   * - `requiredAnsweredQuestionCount`: `number`\
   * The number of required questions that have been answered.
   * @returns An object containing survey progress information.
   * @see showProgressBar
   * @see progressValue
   * @see progressText
   * @see onGetProgressText
   */
  public getProgressInfo(): IProgressInfo {
    return this.progressTextModel.getProgressInfo();
  }
  public get progressBarAriaLabel(): string {
    return this.progressTextModel.progressBarAriaLabel;
  }
  /**
   * Returns text displayed by the progress bar (for instance, "Page 2 of 3" or "Answered 3/8 questions"). Handle the [`onGetProgressText`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#onGetProgressText) event to change this text.
   * @see progressValue
   * @see showProgressBar
   * @see progressBarType
   * @see getProgressInfo
   */
  public get progressText(): string {
    return this.progressTextModel.getProgressText();
  }
  /**
   * Returns a percentage value that indicates user progress in the survey.
   * @see showProgressBar
   * @see progressBarType
   * @see progressText
   * @see getProgressInfo
   */
  public get progressValue(): number {
    return this.progressTextModel.getProgressValue();
  }
  public updateProgressText(onValueChanged: boolean = false): void {
    if (this.progressBarValue) {
      this.progressBarValue.resetProgressText();
    }
    this.progressTextModel.updateProgressText(onValueChanged);
  }
  public getProgressText(): string {
    return this.progressTextModel.getProgressText();
  }
  @property() rootCss: string;
  public getRootCss(): string {
    // Read up front. `!animationEnabled || isReducedMotion` would skip the property while animations
    // are off, and Vue only re-renders properties a render actually touched.
    const reducedMotion = this.isReducedMotion;
    return toCssClasses(
      this.css.root,
      this.css.rootTheme,
      this.css.rootProgress + "--" + this.getEffectiveProgressBarType(),
      this.isMobile && this.css.rootMobile,
      (reducedMotion || !settings.animationEnabled) && this.css.rootAnimationDisabled,
      this.readOnly && !this.isDesignMode && this.css.rootReadOnly,
      this.fitToContainer && this.css.rootFitToContainer,
      this.isSingleQuestionLayout && this.css.rootSingleQuestion
    );
  }
  // Read only after mount: during render the server cannot know the preference,
  // so a class derived from it would break hydration. CSS media query covers the first paint.
  @property({ defaultValue: false }) private isReducedMotion: boolean;
  private reducedMotionUnsubscribe: () => void;
  private updateReducedMotion(): void {
    this.isReducedMotion = isReducedMotionPreferred();
    this.rootCss = this.getRootCss();
  }
  private subscribeToReducedMotion(): void {
    this.unsubscribeFromReducedMotion();
    this.updateReducedMotion();
    this.reducedMotionUnsubscribe = subscribeReducedMotionChange(() => {
      if (this.isDisposed) return;
      this.updateReducedMotion();
    });
  }
  private unsubscribeFromReducedMotion(): void {
    if (!this.reducedMotionUnsubscribe) return;
    this.reducedMotionUnsubscribe();
    this.reducedMotionUnsubscribe = undefined;
  }
  private resizeObserver: ResizeObserver;
  private _processingResponsivenessFunc: () => boolean;
  public generateStylesheet = true;
  afterRenderSurvey(htmlElement: any) {
    if (!DomWindowHelper.isAvailable()) return;
    this.destroyResizeObserver();
    if (Array.isArray(htmlElement)) {
      htmlElement = SurveyElement.GetFirstNonTextElement(htmlElement);
    }
    let observedElement: HTMLElement = htmlElement;
    // Heals a root the document stylesheet cannot reach (a shadow root carrying its
    // own, older css): when the per-element probe finds the base variables missing,
    // they are delivered through CSSOM (an adopted stylesheet on the element's root
    // node, or per-element properties). The box-shadow resets need no per-element
    // work: they ride inside the themeVariables style binding.
    if (this.generateStylesheet) {
      ensureBaseThemeStyles(observedElement);
    }
    // Passing the root (not its document) also covers the shadow root the survey is rendered in.
    initTooltips(observedElement);
    this._processingResponsivenessFunc = undefined;
    const cssVariables = this.css.variables;
    if (!!cssVariables) {
      const mobileWidth = Number.parseFloat(DomDocumentHelper.getComputedStyle(observedElement)?.getPropertyValue(cssVariables.mobileWidth));
      if (!!mobileWidth) {
        let isProcessed = false;
        let isSwitchedBack = false;
        let processedSize: string;
        let previousProcessedSize: string;
        const getObservedSize = (): string => observedElement.offsetWidth + "x" + observedElement.offsetHeight;
        let screenOrientationType = DomWindowHelper.getScreenOrientationType();
        this._processingResponsivenessFunc = () => {
          previousProcessedSize = processedSize;
          processedSize = getObservedSize();
          return this.processResponsiveness(observedElement.offsetWidth, mobileWidth, observedElement.offsetHeight);
        };
        this.resizeObserver = new ResizeObserver((entries: ResizeObserverEntry[]) => {
          DomWindowHelper.requestAnimationFrame((): void | undefined => {
            let currScreenOrientationType = DomWindowHelper.getScreenOrientationType();
            // A call that switches isMobile changes the root's css class, and the size change it causes comes back
            // as one more notification. A resize made within the same frame is reported in that same notification,
            // so after a switch only a notification with the size just processed is skipped. Processing a size change
            // caused by the class is harmless while the width stays on the same side of the mobile width.
            // When the root's width depends on the layout (e.g. a page scrollbar that comes and goes with it), the
            // two layouts can switch each other endlessly. So after a switch back, a return to the size of the switch
            // before it is skipped as well. On a root whose size does not depend on the layout, this also skips a
            // real resize back to that size; the next resize corrects the layout.
            const size = getObservedSize();
            const isLayoutChangeNotification = isProcessed &&
              (size === processedSize || (isSwitchedBack && size === previousProcessedSize));
            if ((isLayoutChangeNotification || !isContainerVisible(observedElement)) && screenOrientationType === currScreenOrientationType) {
              isProcessed = false;
              isSwitchedBack = false;
            } else {
              const isAfterSwitch = isProcessed;
              isProcessed = !!this._processingResponsivenessFunc && this._processingResponsivenessFunc();
              isSwitchedBack = isProcessed && isAfterSwitch;
              screenOrientationType = currScreenOrientationType;
            }
          });
        });
        this.resizeObserver.observe(observedElement);
      }
    }
    this.subscribeToReducedMotion();
    this.onAfterRenderSurvey.fire(this, {
      survey: this,
      htmlElement: htmlElement,
    });
    this.removeScrollEventListener();
    this.rootElement = htmlElement;
    this.scrollerElement = htmlElement.getElementsByClassName("sv-scroll__scroller")[0];
    this.addScrollEventListener();
    this.focusedQuestionScroll.setup();
  }
  forceProcessResponsiveness(): void {
    if (!!this._processingResponsivenessFunc) {
      this._processingResponsivenessFunc();
    }
  }
  beforeDestroySurveyElement() {
    this.unsubscribeFromReducedMotion();
    this._processingResponsivenessFunc = undefined;
    this.destroyResizeObserver();
    this.focusedQuestionScrollValue?.dispose();
    this.removeScrollEventListener();
    this.tocModelValue?.removeStickyTOCSubscriptions();
    this.rootElement = undefined;
    this.scrollerElement = undefined;
  }
  /**
   * An event that is raised when the survey's width or height is changed.
   */
  onResize: EventBase<SurveyModel, ResizeEvent> = new EventBase();
  private processResponsiveness(width: number, mobileWidth: number, height: number): boolean {
    const isMobile = width < mobileWidth;
    const isMobileChanged = this.isMobile !== isMobile;
    this.setIsMobile(isMobile);
    this.layoutElements.forEach(layoutElement => layoutElement.processResponsiveness && layoutElement.processResponsiveness(width));
    const options = {
      height,
      width,
    };
    this.onResize.fire(this, options);
    // this.setResponsiveStartWidth(width);
    return isMobileChanged;
  }

  public triggerResponsiveness(hard: boolean) {
    this.getAllQuestions().forEach(question => {
      question.triggerResponsiveness(hard);
    });
  }

  public destroyResizeObserver(): void {
    if (!!this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = undefined;
    }
  }
  updateQuestionCssClasses(question: Question, cssClasses: any) {
    this.onUpdateQuestionCssClasses.fire(this, {
      question: question,
      cssClasses: cssClasses,
    });
  }
  updatePanelCssClasses(panel: PanelModel, cssClasses: any) {
    this.onUpdatePanelCssClasses.fire(this, {
      panel: panel,
      cssClasses: cssClasses,
    });
  }
  updatePageCssClasses(page: PageModel, cssClasses: any) {
    this.onUpdatePageCssClasses.fire(this, {
      page: page,
      cssClasses: cssClasses,
    });
  }
  updateChoiceItemCss(question: IQuestion, options: any): void {
    options.question = question;
    this.onUpdateChoiceItemCss.fire(this, options);
  }
  private isCurrentPageRendering: boolean = true;
  private isCurrentPageRendered: boolean = undefined;
  afterRenderPage(htmlElement: HTMLElement) {
    if (!this.isDesignMode && !this.focusingQuestionInfo) {
      const doScroll = this.isCurrentPageRendered === false;
      setTimeout(() => this.scrollToTopOnPageChange(doScroll), 1);
    }
    this.focusQuestionInfo();
    this.isCurrentPageRendered = true;
    if (this.onAfterRenderPage.isEmpty) return;
    this.onAfterRenderPage.fire(this, {
      page: this.activePage,
      htmlElement: htmlElement,
    });
  }
  afterRenderHeader(htmlElement: HTMLElement) {
    if (this.onAfterRenderHeader.isEmpty) return;
    this.onAfterRenderHeader.fire(this, {
      htmlElement: htmlElement,
    });
  }
  afterRenderQuestion(question: Question, htmlElement: HTMLElement) {
    this.onAfterRenderQuestion.fire(this, {
      question: question,
      htmlElement: htmlElement,
    });
  }
  afterRenderQuestionInput(question: Question, htmlElement: HTMLElement) {
    if (this.onAfterRenderQuestionInput.isEmpty) return;
    let id = (<Question>question).inputId;
    const root = getRootNode(htmlElement);
    if (!root) return;
    if (!!id && (!htmlElement || htmlElement.id !== id) && typeof root !== "undefined") {
      let el = root.getElementById(id);
      if (!!el) {
        htmlElement = el;
      }
    }
    this.onAfterRenderQuestionInput.fire(this, {
      question: question,
      htmlElement: htmlElement,
    });
  }
  afterRenderPanel(panel: IElement, htmlElement: HTMLElement) {
    this.onAfterRenderPanel.fire(this, {
      panel: <PanelModel><any>panel,
      htmlElement: htmlElement,
    });
  }
  private lastActiveQuestionValue: Question;
  private get lastActiveQuestion(): Question {
    return this.lastActiveQuestionValue;
  }
  private set lastActiveQuestion(val: Question) {
    this.lastActiveQuestionValue = val;
    this.doUIStateChanged("activeElementName", val);
  }
  whenQuestionFocusIn(question: Question) {
    this.lastActiveQuestion = question;
    this.onFocusInQuestion.fire(this, {
      question: question
    });
  }
  whenPanelFocusIn(panel: PanelModel) {
    this.onFocusInPanel.fire(this, {
      panel: panel
    });
  }

  private rebuildQuestionChoices() {
    this.getAllQuestions().forEach(q => q.surveyChoiceItemVisibilityChange());
  }
  canChangeChoiceItemsVisibility(): boolean {
    return !this.onShowingChoiceItem.isEmpty;
  }
  getChoiceItemVisibility(question: Question, item: any, val: boolean): boolean {
    const options: ShowingChoiceItemEvent = { question: question, item: item, visible: val };
    this.onShowingChoiceItem.fire(this, options);
    return options.visible;
  }
  loadQuestionChoices(options: { question: Question, filter: string, skip: number, take: number, setItems: (items: Array<any>, totalCount: number) => void }): void {
    if (this.onChoicesLazyLoad.isEmpty) {
      options.setItems([], 0);
    } else {
      this.onChoicesLazyLoad.fire(this, options);
    }
  }
  getChoiceDisplayValue(options: { question: Question, values: Array<any>, setItems: (displayValues: Array<string>, ...customValues: Array<IValueItemCustomPropValues>) => void }): void {
    if (this.onGetChoiceDisplayValue.isEmpty) {
      options.setItems(null);
    } else {
      this.onGetChoiceDisplayValue.fire(this, options);
    }
  }
  matrixBeforeRowAdded(options: any) {
    this.onMatrixRowAdding.fire(this, options);
  }
  // The matrices and the dynamic panel build the options of their events, getRecord included.
  matrixRowAdded(question: QuestionMatrixDynamicModel, options: any): void {
    options.question = question;
    this.onMatrixRowAdded.fire(this, options);
  }
  matrixColumnAdded(question: Question, column: any): void {
    this.onMatrixColumnAdded.fire(this, { question: question, column: column });
  }
  multipleTextItemAdded(question: QuestionMultipleTextModel, item: any): void {
    this.onMultipleTextItemAdded.fire(this, { question: question, item: item });
  }
  getQuestionByValueNameFromArray(
    valueName: string,
    name: string,
    index: number
  ): IQuestion {
    var questions = this.getQuestionsByValueName(valueName);
    if (!questions) return;
    for (var i = 0; i < questions.length; i++) {
      var res = questions[i].getQuestionFromArray(name, index);
      if (!!res) return res;
    }
    return null;
  }
  matrixRowRemoved(question: QuestionMatrixDynamicModel, options: any): void {
    options.question = question;
    this.onMatrixRowRemoved.fire(this, options);
  }
  matrixRowRemoving(question: QuestionMatrixDynamicModel, options: any): boolean {
    options.question = question;
    this.onMatrixRowRemoving.fire(this, options);
    return options.allow;
  }
  matrixAllowRemoveRow(question: QuestionMatrixDynamicModel, options: any): boolean {
    options.question = question;
    this.onMatrixRenderRemoveButton.fire(this, options);
    return options.allow;
  }
  matrixDetailPanelVisibleChanged(question: QuestionMatrixDropdownModelBase, options: any): void {
    options.question = question;
    this.onMatrixDetailPanelVisibleChanged.fire(this, options);
  }
  matrixCellCreating(question: QuestionMatrixDropdownModelBase, options: any): void {
    options.question = question;
    this.onMatrixCellCreating.fire(this, options);
  }
  matrixCellCreated(question: QuestionMatrixDropdownModelBase, options: any): void {
    options.question = question;
    this.onMatrixCellCreated.fire(this, options);
  }
  updateMatrixCellCss(question: QuestionMatrixDropdownModelBase, options: any): void {
    options.question = question;
    this.onUpdateMatrixCellCss.fire(this, options);
  }
  updateMatrixRowCss(question: QuestionMatrixDropdownModelBase, options: any): void {
    options.question = question;
    this.onUpdateMatrixRowCss.fire(this, options);
  }
  matrixAfterCellRender(options: any): void {
    const evt = this.onAfterRenderMatrixCell;
    if (!evt.isEmpty) {
      options.question = options.cellQuestion?.parentQuestion;
      // The renderers build these options: the row gives its record.
      const row = options.row;
      options.getRecord = (): any => !!row ? row.getRecord() : null;
      evt.fire(this, options);
    }
  }
  matrixCellValueChanged(question: QuestionMatrixDropdownModelBase, options: any): void {
    options.question = question;
    this.onMatrixCellValueChanged.fire(this, options);
  }
  matrixCellValueChanging(question: QuestionMatrixDropdownModelBase, options: MatrixCellValueChangingEvent): void {
    options.question = question;
    this.onMatrixCellValueChanging.fire(this, options);
  }
  get isValidateOnValueChanging(): boolean {
    return this.checkErrorsMode === "onValueChanging";
  }
  get isValidateOnValueChanged(): boolean {
    return this.checkErrorsMode === "onValueChanged";
  }
  private get isValidateOnValueChange(): boolean {
    return this.isValidateOnValueChanged || this.isValidateOnValueChanging;
  }
  private get isValidateOnComplete(): boolean {
    return this.checkErrorsMode === "onComplete" || this.validationAllowSwitchPages && !this.validationAllowComplete;
  }
  /* The survey moves forward to another page although the page it leaves has errors: it does not
     validate (a read-only survey, validationEnabled false), or its settings allow the move. A question
     that pages its own records reads it (ISurveyValidation), so that its page moves follow the same
     rule. */
  get canLeavePageWithErrors(): boolean {
    return this.canGoTroughValidation() || this.checkErrorsMode === "onComplete" || this.validationAllowSwitchPages;
  }
  matrixCellValidate(question: QuestionMatrixDropdownModelBase, options: MatrixCellValidateEvent): SurveyError {
    options.question = question;
    this.onMatrixCellValidate.fire(this, options);
    return options.error ? new CustomError(options.error, this) : null;
  }
  dynamicPanelAdded(question: QuestionPanelDynamicModel, options: any, updateIndexes: boolean): void {
    if (!this.isLoadingFromJson && updateIndexes) {
      this.updateVisibleIndexes(question.page);
    }
    options.question = question;
    this.onDynamicPanelAdded.fire(this, options);
  }
  dynamicPanelRemoved(question: QuestionPanelDynamicModel, options: any, updateIndexes: boolean): void {
    const panel: PanelModel = options.panel;
    var questions = !!panel ? (<PanelModelBase>panel).questions : [];
    for (var i = 0; i < questions.length; i++) {
      questions[i].clearOnDeletingContainer();
    }
    if (updateIndexes) {
      this.updateVisibleIndexes(question.page);
    }
    options.question = question;
    this.onDynamicPanelRemoved.fire(this, options);
  }
  dynamicPanelRemoving(question: QuestionPanelDynamicModel, options: any): boolean {
    options.question = question;
    this.onDynamicPanelRemoving.fire(this, options);
    return options.allow;
  }
  dynamicPanelGetTabTitle(question: IQuestion, options: any): void {
    options.question = question;
    this.onGetDynamicPanelTabTitle.fire(this, options);
  }
  dynamicPanelCurrentIndexChanged(question: IQuestion, options: any): void {
    options.question = question;
    this.onDynamicPanelCurrentIndexChanged.fire(this, options);
    this.doUIStateChanged("activePanelIndex", question);
  }
  // ISurveyFilterCallbacks: the Filter Control is a non-value question, so nothing it does reaches
  // survey.data. Its end-user state travels through uiState instead, and this is how it says so.
  filterStateChanged(question: IQuestion): void {
    this.doUIStateChanged("filter", question);
  }
  isAIFilterRequestAvailable(): boolean {
    return !this.onAIFilterRequest.isEmpty;
  }
  aiFilterRequest(options: FilterAIRequestEvent): void {
    this.onAIFilterRequest.fire(this, options);
  }
  // ISurveyDataSourceCallbacks: the default does nothing - survey-core writes nothing to the
  // console for an error an application is expected to handle, the way onServerValidateQuestions
  // failures are the application's business too.
  dataSourceError(question: IQuestion, operation: DataSourceErrorOperation, error: any): void {
    this.onDataSourceError.fire(this, { question: <Question>question, operation: operation, error: error });
  }
  /* A completion the respondent or tryComplete started waits while a records question has a write
     its data source has not answered: a write is part of what is submitted. A pending read does not
     hold it. Where it was started is kept - the page, or the preview - and it completes from there when
     the writes have settled. A page change (currentPageChanged), a state change, clear(), assigning
     or merging data and a rejected write drop it. doComplete() completes regardless and is not held. */
  private heldCompletion: { page: PageModel, state: string };
  /* Bumped whenever a held completion is dropped. A validation that started while a write was pending
     waits for the question's data and answers later: it completes only if nothing dropped it meanwhile. */
  private heldCompletionEpoch: number = 0;
  private dropHeldCompletion(): void {
    this.heldCompletion = undefined;
    this.heldCompletionEpoch++;
  }
  /* The records questions that have a write their source has not answered. The questions report it
     themselves (dataSourceWritesChanged), nested ones included, so nothing walks the survey and no
     question is built for it. */
  private questionsWithPendingWrites: Array<IQuestion> = [];
  private holdCompletionForSourceWrites(): boolean {
    if (this.questionsWithPendingWrites.length === 0) return false;
    this.heldCompletion = { page: this.currentPage, state: this.state };
    return true;
  }
  /* ISurveyDataSourceWrites (interfaces/survey-callbacks.ts), not a member of ISurvey and private, so
     it is not API: the records questions reach it by duck typing. A records question's writes started
     or settled. When the last one settles, the held completion runs again, and validates again. A write the source rejected (isFailed) never reached it: the completion is
     dropped, the survey stays where it is and the respondent can complete again. */
  private dataSourceWritesChanged(question: IQuestion, hasPendingWrites: boolean, isFailed?: boolean): void {
    const questions = this.questionsWithPendingWrites;
    const index = questions.indexOf(question);
    if (hasPendingWrites) {
      if (index < 0) questions.push(question);
      return;
    }
    if (index < 0) return;
    questions.splice(index, 1);
    if (isFailed) {
      this.dropHeldCompletion();
      return;
    }
    this.continueHeldCompletion();
  }
  /* The asynchronous writes the records questions send to their data sources, in flight, per source
     object. Not a member of ISurvey and private, so it is not API: the data source channel
     (data-source-channel.ts) reaches it by duck typing, so that the questions of this survey that
     share a source object read after each other's writes. */
  private dataSourceWriteChains: WeakMap<object, Map<object, Promise<void>>>;
  private getDataSourceWriteChains(): WeakMap<object, Map<object, Promise<void>>> {
    if (!this.dataSourceWriteChains)this.dataSourceWriteChains = new WeakMap<object, Map<object, Promise<void>>>();
    return this.dataSourceWriteChains;
  }
  /* A records question that left the survey - removed from its page, inside a removed panel or page -
     stops holding a completion: what it writes is no longer submitted. */
  private dropRemovedQuestionsWithPendingWrites(): void {
    const questions = this.questionsWithPendingWrites;
    if (questions.length === 0) return;
    this.questionsWithPendingWrites = questions.filter((question: IQuestion): boolean => this.isElementInPages(<any>question));
    if (this.questionsWithPendingWrites.length !== questions.length)this.continueHeldCompletion();
  }
  // The element is inside one of the survey's pages: its parents, or the dynamic question it is nested in, lead to one.
  private isElementInPages(element: { parent?: any, parentQuestion?: any, isPage?: boolean, isDisposed?: boolean }): boolean {
    let el = element;
    while(!!el && !el.isDisposed) {
      if (el.isPage) return this.pages.indexOf(<any>el) > -1;
      el = el.parent || el.parentQuestion;
    }
    return false;
  }
  private continueHeldCompletion(): void {
    const held = this.heldCompletion;
    if (!held) return;
    if (held.state !== this.state || held.state === "running" && held.page !== this.currentPage) {
      this.heldCompletion = undefined;
      return;
    }
    if (this.questionsWithPendingWrites.length > 0) return;
    this.heldCompletion = undefined;
    this.doCurrentPageComplete(true);
  }
  elementContentVisibilityChanged(element: ISurveyElement): void {
    this.onElementContentVisibilityChanged.fire(this, { element });
    this.doUIStateChanged("collapsed", element);
  }
  // MERGE(V3): keep `pageShown` + the `"shown"` reason; master (V2) uses `pagePassed`/`"passed"`.
  // Keep V3 here and in the `doUIStateChanged` reason union below on merge.
  pageShown(page: IPage): void {
    this.doUIStateChanged("shown", page);
  }
  private doUIStateChanged(reason: "collapsed" | "activeElementName" | "activePanelIndex" | "shown" | "filter", element: ISurveyElement): void {
    if (this.onUIStateChanged.isEmpty) return;
    this.onUIStateChanged.fire(this, { changedProperty: reason, element });
  }
  public getUpdatedPanelFooterActions(
    panel: PanelModel,
    actions: Array<IAction>, question?: QuestionPanelDynamicModel): Array<IAction> {
    const options: GetPanelFooterActionsEvent = {
      question: question,
      panel: panel,
      actions: actions,
    };
    this.onGetPanelFooterActions.fire(this, options);
    return options.actions;
  }
  getUpdatedElementTitleActions(
    element: ISurveyElement,
    titleActions: Array<IAction>
  ): Array<IAction> {
    if (element.isPage)
      return this.getUpdatedPageTitleActions(<PageModel>element, titleActions);
    if (element.isPanel)
      return this.getUpdatedPanelTitleActions(<PanelModel>element, titleActions);
    return this.getUpdatedQuestionTitleActions(<Question>element, titleActions);
  }

  private getTitleActionsResult(titleActions: Array<IAction>, options: GetTitleActionsEventMixin) {
    if (titleActions != options.actions) return options.actions;
    if (titleActions != options.titleActions) return options.titleActions;
    return titleActions;
  }

  private getUpdatedQuestionTitleActions(
    question: Question,
    titleActions: Array<IAction>
  ) {
    const options: GetQuestionTitleActionsEvent = {
      question: question,
      actions: titleActions,
      titleActions: titleActions,
    };
    this.onGetQuestionTitleActions.fire(this, options);
    return this.getTitleActionsResult(titleActions, options);
  }

  private getUpdatedPanelTitleActions(
    panel: PanelModel,
    titleActions: Array<IAction>
  ) {
    const options: GetPanelTitleActionsEvent = {
      panel: panel,
      actions: titleActions,
      titleActions: titleActions,
    };
    this.onGetPanelTitleActions.fire(this, options);
    return this.getTitleActionsResult(titleActions, options);
  }
  private getUpdatedPageTitleActions(
    page: PageModel,
    titleActions: Array<IAction>
  ) {
    var options: GetPageTitleActionsEvent = {
      page: page,
      actions: titleActions,
      titleActions: titleActions,
    };
    this.onGetPageTitleActions.fire(this, options);
    return this.getTitleActionsResult(titleActions, options);
  }

  // Called by the rendered table and, as released, by survey-creator's tests: the row gives its record.
  getUpdatedMatrixRowActions(
    question: QuestionMatrixDropdownModelBase,
    row: any,
    actions: Array<IAction>
  ) {
    const options: GetMatrixRowActionsEvent = {
      question: question,
      actions: actions,
      row: row,
      getRecord: (): any => !!row ? row.getRecord() : null
    };
    this.onGetMatrixRowActions.fire(this, options);
    return options.actions;
  }

  public skeletonHeight: number = undefined;

  private getPageScrollTarget(surveyRootElement: HTMLElement): HTMLElement {
    const wrapper = surveyRootElement?.querySelector(classesToSelector(this.css.rootWrapper)) as HTMLElement;
    if (!wrapper || !!getClosestSurveyScroller(wrapper)) return wrapper;
    // With a fixed background image the wrapper stays still and the form scrolls inside it.
    const scroller = wrapper.querySelector(".sv-scroll__scroller");
    return (scroller?.firstElementChild as HTMLElement) || wrapper;
  }

  scrollElementToTop(scrollOptions: IScrollElementToTopOptions): any;
  scrollElementToTop(element: ISurveyElement, question?: IQuestion, page?: IPage, id?: string, scrollIfVisible?: boolean, scrollIntoViewOptions?: ScrollIntoViewOptions, passedRootElement?: HTMLElement, onScolledCallback?: () => void): any;
  scrollElementToTop(elementOrOptions: ISurveyElement | IScrollElementToTopOptions, question?: IQuestion, page?: IPage, id?: string, scrollIfVisible?: boolean, scrollIntoViewOptions?: ScrollIntoViewOptions, passedRootElement?: HTMLElement, onScolledCallback?: () => void): any {
    let scrollOptions: IScrollElementToTopOptions;
    if (elementOrOptions && typeof (elementOrOptions as ISurveyElement).getType === "function") {
      scrollOptions = {
        element: elementOrOptions as ISurveyElement,
        question: question,
        page: page,
        id: id,
        scrollIfVisible: scrollIfVisible,
        scrollIntoViewOptions: scrollIntoViewOptions,
        passedRootElement: passedRootElement,
        onScolledCallback: onScolledCallback
      };
    } else {
      scrollOptions = elementOrOptions as IScrollElementToTopOptions;
    }
    const { element, question: optQuestion, page: optPage, id: optId, scrollIfVisible: optScrollIfVisible, scrollIntoViewOptions: optScrollIntoViewOptions, passedRootElement: optPassedRootElement, onScolledCallback: optOnScolledCallback } = scrollOptions;
    const options: ScrollToTopEvent = {
      element: element,
      question: optQuestion as any,
      page: optPage as any,
      elementId: optId,
      cancel: false,
      allow: true,
    };
    this.onScrollToTop.fire(this, options);
    if (!options.cancel && options.allow) {
      let elementPage = this.getPageByElement(element as IElement);
      let elementToForceRender = element;
      const parentQuestion = (element as SurveyElement).parentQuestion;
      if (!elementPage && !!parentQuestion) {
        elementPage = this.getPageByElement(parentQuestion);
        elementToForceRender = parentQuestion;
      }
      const { rootElement } = settings.environment;
      const surveyRootElement = this.rootElement || optPassedRootElement || rootElement as any;
      if (this.isLazyRendering && !!elementPage) {
        let elementsToRenderBefore = 1;
        if (!!this.skeletonHeight && !!surveyRootElement && typeof surveyRootElement.getBoundingClientRect === "function") {
          elementsToRenderBefore = surveyRootElement.getBoundingClientRect().height / this.skeletonHeight - 1;
        }
        elementPage.forceRenderElement(elementToForceRender as IElement, () => {
          const htmlElement = surveyRootElement?.querySelector(getIdSelector(options.elementId));
          this.suspendLazyRendering();
          SurveyElement.ScrollElementToTop(htmlElement, optScrollIfVisible, optScrollIntoViewOptions, () => {
            this.releaseLazyRendering();
            optOnScolledCallback && optOnScolledCallback();
          });
        }, elementsToRenderBefore);
      } else {
        if (element.isPage && !this.isSinglePage && !this.isDesignMode && this.rootElement) {
          const elementToScroll = this.getPageScrollTarget(surveyRootElement);
          SurveyElement.ScrollElementToViewCore(elementToScroll, false, optScrollIfVisible, optScrollIntoViewOptions, optOnScolledCallback);
        } else {
          const htmlElement = surveyRootElement?.querySelector(getIdSelector(options.elementId)) as HTMLElement;
          if (htmlElement && !element.isPage && this.autoCenterFocusedQuestion) {
            this.suspendLazyRendering();
            this.focusedQuestionScroll.scrollIntoView(htmlElement);
            this.releaseLazyRendering();
            optOnScolledCallback && optOnScolledCallback();
          } else {
            this.suspendLazyRendering();
            SurveyElement.ScrollElementToTop(htmlElement, optScrollIfVisible, optScrollIntoViewOptions, () => {
              this.releaseLazyRendering();
              optOnScolledCallback && optOnScolledCallback();
            });
          }
        }
      }
    }
  }

  /**
   * Opens a dialog window for users to select files.
   * @param input A [file input HTML element](https://developer.mozilla.org/en-US/docs/Web/API/HTMLInputElement).
   * @param callback A callback function that you can use to process selected files. Accepts an array of JavaScript <a href="https://developer.mozilla.org/en-US/docs/Web/API/File" target="_blank">File</a> objects.
   * @see onOpenFileChooser
   * @see onUploadFile
   */
  public chooseFiles(
    input: HTMLInputElement,
    callback: (files: File[]) => void,
    context?: { element: Base, item?: any, elementType?: string, propertyName?: string }
  ): void {
    if (this.onOpenFileChooser.isEmpty) {
      chooseFiles(input, callback);
    } else {
      this.onOpenFileChooser.fire(this, {
        input: input,
        element: context && context.element || this.survey,
        elementType: context && context.elementType,
        item: context && context.item,
        propertyName: context && context.propertyName,
        callback: callback,
        context: context
      } as any);
    }
  }
  /**
   * Uploads files to a server.
   *
   * The following code shows how to call this method:
   *
   * ```js
   * const question = survey.getQuestionByName("myFileQuestion");
   * survey.uploadFiles(
   *   question,
   *   question.name,
   *   question.value,
   *   (data, errors) => {
   *     // ...
   *   }
   * );
   * ```
   * @param question A [File Upload question instance](https://surveyjs.io/form-library/documentation/api-reference/file-model) or [Signature Pad question instance](https://surveyjs.io/form-library/documentation/api-reference/signature-pad-model).
   * @param name The File Upload question's [`name`](https://surveyjs.io/form-library/documentation/api-reference/file-model#name) or Signature Pad question's [`name`](https://surveyjs.io/form-library/documentation/api-reference/signature-pad-model#name).
   * @param files An array of JavaScript <a href="https://developer.mozilla.org/en-US/docs/Web/API/File" target="_blank">File</a> objects that represent files to upload.
   * @param callback A callback function that allows you to access successfully uploaded files as the first argument. If any files fail to upload, the second argument contains an array of error messages.
   * @see onUploadFiles
   * @see downloadFile
   */
  public uploadFiles(question: QuestionFileModel | QuestionSignaturePadModel, name: string, files: File[],
    callback: (data: any | Array<any>, errors?: any | Array<any>) => any, sourceType?: string): void {
    if (this.onUploadFiles.isEmpty) {
      callback("error", this.getLocString("noUploadFilesHandler"));
    } else {
      this.taskManager.runTask("file", (done) => {
        this.onUploadFiles.fire(this, {
          question: question,
          name: name,
          sourceType: sourceType,
          files: files || [],
          callback: (status, data) => {
            callback(status, data);
            done();
          },
        });
      });
    }
    if (this.surveyPostId) {
      this.uploadFilesCore(name, files, callback);
    }
  }
  public downloadFile(
    question: QuestionFileModel,
    questionName: string,
    fileValue: any,
    callback: (status: string, data: any) => any
  ): void {
    if (this.onDownloadFile.isEmpty) {
      !!callback && callback("skipped", fileValue.content || fileValue);
    }
    this.onDownloadFile.fire(this, {
      question: question,
      name: questionName,
      content: fileValue.content || fileValue,
      fileValue: fileValue,
      callback: callback,
    });
  }
  public clearFiles(
    question: QuestionFileModel | QuestionSignaturePadModel,
    name: string,
    value: any,
    fileName: string,
    callback: (status: string, data: any) => any
  ) {
    if (this.onClearFiles.isEmpty) {
      !!callback && callback("success", value);
    }
    this.onClearFiles.fire(this, {
      question: question,
      name: name,
      value: value,
      fileName: fileName,
      callback: callback,
    });
  }
  updateChoicesFromServer(
    question: QuestionSelectBase,
    choices: Array<ItemValue>,
    serverResult: any
  ): Array<ItemValue> {
    var options = {
      question: question,
      choices: choices,
      serverResult: serverResult,
    };
    this.onChoicesLoaded.fire(this, options);
    return options.choices;
  }
  loadedChoicesFromServer(question: IQuestion): void {
    this.locStrsChanged();
  }
  protected uploadFilesCore(name: string, files: File[],
    uploadingCallback: (data: any | Array<any>, errors?: any | Array<any>,) => any): void {
    this.reportWarningOnUsingService();
  }
  getPage(index: number): PageModel {
    return this.pages[index];
  }
  /**
   * Adds an existing page to the survey.
   * @param page A page to add.
   * @param index An index at which to insert the page. If you do not specify this parameter, the page will be added to the end.
   * @see addNewPage
   * @see createNewPage
   */
  public addPage(page: PageModel, index: number = -1) {
    if (page == null) return;
    if (index < 0 || index >= this.pages.length) {
      this.pages.push(page);
    } else {
      this.pages.splice(index, 0, page);
    }
  }
  /**
   * Creates a new page and adds it to the survey.
   *
   * If you want to switch a survey to the newly added page, assign its index to the [`currentPageNo`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#currentPageNo) property or assign the entire page to the [`currentPage`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#currentPage) property.
   *
   * @param name A page name. If you do not specify this parameter, it will be generated automatically.
   * @param index An index at which to insert the page. If you do not specify this parameter, the page will be added to the end.
   * @returns The created and added page.
   * @see addPage
   * @see createNewPage
   */
  public addNewPage(name: string = null, index: number = -1): PageModel {
    var page = this.createNewPage(name);
    this.addPage(page, index);
    return page;
  }
  /**
   * Removes a page from the survey.
   *
   * Pass a `PageModel` object to this method. You can get this object in different ways. For example, you can call the [`getPageByName()`](#getPageByName) method to obtain a `PageModel` object with a specific name or use the [`currentPage`](#currentPage) property to access and delete the current page, as shown in the code below.
   *
   * ```js
   * // Delete the current page
   * survey.removePage(survey.currentPage);
   * ```
   * @param page A page to remove.
   * @see addNewPage
   */
  public removePage(page: PageModel) {
    var index = this.pages.indexOf(page);
    if (index < 0) return;
    this.pages.splice(index, 1);
    if (this.currentPage == page) {
      this.currentPage = this.pages.length > 0 ? this.pages[0] : null;
    }
  }
  /**
   * Returns a question with a specified [`name`](https://surveyjs.io/form-library/documentation/api-reference/question#name).
   * @param name A question name.
   * @returns A question with the specified name.
   * @see getAllQuestions
   * @see getQuestionByValueName
   */
  public getQuestionByName(name: string, caseInsensitive: boolean = false): Question {
    return this.findElementByName(name, isQuestionElement, caseInsensitive, true);
  }
  // In a nesting mode a name is unique in its name scope: a bare name finds only the survey's own elements, and an
  // element inside a scope is reached by a path of names.
  private findElementByName(name: string, isKind: (el: ISurveyElement) => boolean, caseInsensitive: boolean, exactFirst: boolean): any {
    if (!isNameScopeMode(this)) return this.elementIndex.find(name, isKind, caseInsensitive, exactFirst);
    return findElementInNameScope(this.ownNameScope, name, isKind, caseInsensitive, exactFirst);
  }
  // The flat structure without the elements inside another scope. It keeps holding every element, so a change of
  // dataNesting, of a container's key or of an element's place rebuilds nothing here.
  private ownNameScope: INameScope = {
    findOwnElement: (name: string, isKind: (el: ISurveyElement) => boolean, caseInsensitive?: boolean, exactFirst?: boolean): any =>
      this.elementIndex.find(name, (el: ISurveyElement): boolean => isKind(el) && !getNameScopeOwner(el), caseInsensitive, exactFirst)
  };
  findQuestionByName(name: string): IQuestion {
    return this.getQuestionByName(name);
  }
  getEditingSurveyElement(): Base { return this.editingObjValue; }
  /**
   * Returns a question with a specified [`valueName`](https://surveyjs.io/form-library/documentation/api-reference/question#valueName).
   *
   * > Since `valueName` does not have to be unique, multiple questions can have the same `valueName` value. In this case, the `getQuestionByValueName()` method returns the first such question. If you need to get all questions with the same `valueName`, call the `getQuestionsByValueName()` method.
   * @param valueName A question's `valueName` property value.
   * @returns A question with a specified `valueName`.
   * @see getAllQuestions
   * @see getQuestionByName
   */
  public getQuestionByValueName(valueName: string, caseInsensitive: boolean = false): Question {
    var res = this.getQuestionsByValueName(valueName, caseInsensitive);
    return !!res ? res[0] : null;
  }
  /**
   * Returns all questions with a specified [`valueName`](https://surveyjs.io/form-library/documentation/api-reference/question#valueName). If a question's `valueName` is undefined, its [`name`](https://surveyjs.io/form-library/documentation/api-reference/question#name) property is used.
   * @param valueName A question's `valueName` property value.
   * @returns An array of questions with a specified `valueName`.
   * @see getAllQuestions
   * @see getQuestionByName
   */
  public getQuestionsByValueName(valueName: string, caseInsensitive: boolean = false): Array<Question> {
    // Top-level keys only: an inner question's value name is no key of the survey data.
    const index = this.getDataKeyIndex();
    let res = index.getQuestions(valueName);
    if (res.length === 0 && caseInsensitive) res = index.getQuestions(valueName, true);
    if (res.length === 0) return null;
    // Once a container has nested, a copy: the index edits its lists in place. Without nesting the stored list goes
    // out, as released.
    return this.isDataScopeUsed() ? [].concat(res) : res;
  }
  public getCalculatedValueByName(name: string): CalculatedValue {
    for (var i = 0; i < this.calculatedValues.length; i++) {
      if (name == this.calculatedValues[i].name)
        return this.calculatedValues[i];
    }
    return null;
  }
  public getQuestionsByNames(
    names: string[],
    caseInsensitive: boolean = false
  ): IQuestion[] {
    var result: IQuestion[] = [];
    if (!names) return result;
    for (var i: number = 0; i < names.length; i++) {
      if (!names[i]) continue;
      var question = this.getQuestionByName(names[i], caseInsensitive);
      if (question) result.push(question);
    }
    return result;
  }
  /**
   * Returns a page to which a specified survey element (question or panel) belongs.
   * @param element A question or panel instance.
   */
  public getPageByElement(element: IElement): PageModel {
    for (var i: number = 0; i < this.pages.length; i++) {
      var page = this.pages[i];
      if (page.containsElement(element)) return page;
    }
    return null;
  }
  /**
   * Returns a page to which a specified question belongs.
   * @param question A question instance.
   */
  public getPageByQuestion(question: IQuestion): PageModel {
    return this.getPageByElement(question);
  }
  /**
   * Returns a page with a specified name.
   * @param name A page [name](https://surveyjs.io/form-library/documentation/api-reference/page-model#name).
   * @returns A page with the specified name.
   */
  public getPageByName(name: string): PageModel {
    return this.elementIndex.find(name, isPageKind);
  }
  public getPagesByNames(names: string[]): PageModel[] {
    var result: PageModel[] = [];
    if (!names) return result;
    for (var i: number = 0; i < names.length; i++) {
      if (!names[i]) continue;
      var page = this.getPageByName(names[i]);
      if (page) result.push(page);
    }
    return result;
  }
  /**
   * Returns a list of all [questions](https://surveyjs.io/form-library/documentation/api-reference/question) in the survey.
   * @param visibleOnly A Boolean value that specifies whether to include only visible questions.
   * @param includeDesignTime For internal use.
   * @param includeNested A Boolean value that specifies whether to include nested questions, such as questions within matrix cells.
   * @returns An array of questions.
   * @see getQuestionByName
   */
  public getAllQuestions(
    visibleOnly: boolean = false,
    includeDesignTime: boolean = false,
    includeNested: boolean = false
  ): Array<Question> {
    if (includeNested) {
      includeDesignTime = false;
      const pages = visibleOnly ? this.visiblePages : this.pages;
      pages.forEach(page => page.onFirstRendering());
    }
    var res: Array<Question> = [];
    for (var i: number = 0; i < this.pages.length; i++) {
      this.pages[i].addQuestionsToList(
        res,
        visibleOnly,
        includeDesignTime
      );
    }
    if (!includeNested) return res;
    return this.getNestedQuestionsByQuestionArray(res, visibleOnly);
  }
  private getNestedQuestionsByQuestionArray(res: Array<Question>, visibleOnly: boolean): Array<Question> {
    const res2: Array<Question> = [];
    res.forEach(q => {
      q.getNestedQuestions(visibleOnly, true, true).forEach(nQ => res2.push(nQ));
    });
    return res2;
  }
  /**
   * Returns an array of quiz questions. A question counts if it is visible, has an input field, and specifies [`correctAnswer`](https://surveyjs.io/form-library/documentation/api-reference/checkbox-question-model#correctAnswer).
   *
   * For more information about quizzes, refer to the following tutorial: [Create a Quiz](https://surveyjs.io/form-library/documentation/design-survey/create-a-quiz).
   * @returns An array of quiz questions.
   * @see getQuizQuestionCount
   */
  public getQuizQuestions(): Array<IQuestion> {
    var result = new Array<IQuestion>();
    var startIndex = this.getPageStartIndex();
    for (var i = startIndex; i < this.pages.length; i++) {
      if (!this.pages[i].isVisible) continue;
      var questions = this.pages[i].questions;
      for (var j = 0; j < questions.length; j++) {
        var q = questions[j];
        if (q.quizQuestionCount > 0) {
          result.push(q);
        }
      }
    }
    return result;
  }
  /**
   * Returns a [panel](https://surveyjs.io/form-library/documentation/api-reference/panel-model) with a specified [`name`](https://surveyjs.io/form-library/documentation/api-reference/panel-model#name).
   * @param name A panel name.
   * @returns A panel with the specified name.
   * @see getAllPanels
   */
  public getPanelByName(
    name: string,
    caseInsensitive: boolean = false
  ): PanelModel {
    // Ignoring letter case, the first matching panel in the index wins, even when another one has the exact name.
    // The index keeps document order after loading, and insertion order for panels added at runtime.
    return this.findElementByName(name, isPanelKind, caseInsensitive, false);
  }
  /**
   * Returns a list of all [panels](https://surveyjs.io/form-library/documentation/api-reference/panel-model) in the survey.
   * @param visibleOnly A Boolean value that specifies whether to include only visible panels.
   * @param includeDesignTime For internal use.
   * @returns An array of panels.
   * @see getPanelByName
   */
  public getAllPanels(
    visibleOnly: boolean = false,
    includeDesignTime: boolean = false
  ): Array<IPanel> {
    var result = new Array<IPanel>();
    for (var i: number = 0; i < this.pages.length; i++) {
      this.pages[i].addPanelsIntoList(result, visibleOnly, includeDesignTime);
    }
    return result;
  }
  /**
   * Creates and returns a new page but does not add it to the survey.
   *
   * Call the [`addPage(page)`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#addPage) method to add the created page to the survey later or the [`addNewPage(name, index)`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#addNewPage) method to create _and_ add a page to the survey.
   * @see addPage
   * @see addNewPage
   */
  public createNewPage(name: string): PageModel {
    const page = Serializer.createClass("page");
    page.name = name;
    return page;
  }
  private getValueChangeReason(): "trigger" | "expression" | undefined {
    if (this.isSettingValueOnExpression) return "expression";
    return this.isSettingValueFromTrigger ? "trigger" : undefined;
  }
  protected questionOnValueChanging(valueName: string, newValue: any, questionValueName?: string, write?: IValueWrite): any {
    if (!!this.editingObj) {
      const prop = Serializer.findProperty(this.editingObj.getType(), valueName);
      if (!!prop) newValue = prop.settingValue(this.editingObj, newValue);
    }
    if (this.onValueChanging.isEmpty) return newValue;
    var options = {
      name: valueName,
      // A top-level write reports the first question on the value name, as released: the writer only when it is
      // below the key (SurveyRootDataScope.getWriter).
      question: write?.writer || <Question>this.getQuestionByValueName(questionValueName || valueName),
      value: this.getUnbindValue(newValue),
      oldValue: this.getValue(valueName),
      reason: this.getValueChangeReason()
    };
    this.onValueChanging.fire(this, options);
    return options.value;
  }
  private getLocNotification(loc: boolean | "text", value: any, oldValue: any): boolean | "text" {
    if (loc === false && Helpers.checkIfValuesEqual(value, oldValue, { ignoreOrder: false, caseSensitive: true, trimStrings: false })) return true;
    return loc;
  }
  // Copied once a container has nested: a loop over them may change the root's index in place. Without nesting the
  // list goes as stored, as released.
  private getRootKeyElements(key: string): Array<ISurveyDataElement> {
    const res = this.getDataKeyIndex().getElements(key);
    return this.isDataScopeUsed() ? [].concat(res) : res;
  }
  protected updateQuestionValue(valueName: string, newValue: any) {
    if (this.isLoadingFromJson) return;
    const elements = this.getRootKeyElements(valueName);
    for (let i: number = 0; i < elements.length; i++) {
      const el = elements[i];
      if (el.isQuestion) {
        const qValue = (<Question>el).value;
        const isChanged = (qValue === newValue && Array.isArray(qValue) && !!this.editingObj) || !this.isTwoValueEquals(qValue, newValue);
        if (!isChanged) continue;
      }
      el.updateValueFromSurvey(newValue, false);
    }
  }
  private validateQuestionOnValueChanged(question: Question) {
    if (this.isNavigationButtonPressed) return;
    if (
      this.isValidateOnValueChanged ||
      question.getAllErrors().length > 0
    ) {
      this.validateQuestionOnValueChangedCore(question);
      return;
    }
    let parent: PanelModelBase = <PanelModelBase>question.parent;
    while(!!parent) {
      if (parent.errors && parent.errors.length > 0) {
        parent.validateContainerOnly();
        return;
      }
      parent = <PanelModelBase>parent.parent;
    }
  }
  private validateQuestionOnValueChangedCore(question: Question): boolean {
    var oldErrorCount = question.getAllErrors().length;
    let res = question.validate(true, false, !this.isValidateOnValueChanging, undefined, this.isValidateOnValueChanging);
    if (
      !!question.page && this.isValidateOnValueChange &&
      (oldErrorCount > 0 || question.getAllErrors().length > 0)
    ) {
      this.fireValidatedErrorsOnPage(<PageModel>question.page);
    }
    return res;
  }
  private validateOnValueChanging(write: IValueWrite, newValue: any): boolean {
    if (this.isLoadingFromJson) return false;
    // A write through a data scope validates the inner question that wrote, only: an empty required
    // sibling must not block typing into another question of the container.
    const writer = write.writer;
    if (!!writer) return this.validateQuestionOnValueChangedCore(writer) && writer.errors.length == 0;
    const questions = this.getQuestionsByValueName(write.name);
    if (!questions) return this.isDataScopeKey(write.name);
    let res = true;
    for (let i: number = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!this.isTwoValueEquals(q.valueForSurvey, newValue)) {
        q.value = newValue;
      }
      res = this.validateQuestionOnValueChangedCore(q) && res && q.errors.length == 0;
    }
    return res;
  }
  private fireOnValueChanged(name: string, value: any, question: Question): void {
    this.onValueChanged.fire(this, {
      name: name,
      question: question,
      value: value,
      reason: this.getValueChangeReason()
    });
  }
  // The value-changed step of a set: validate and notify the questions, then progress text, onValueChanged, bindings
  // and elements
  private notifyValueChanged(valueName: string, newValue: any, questionName: string, write?: IValueWrite): void {
    if (this.isLoadingFromJson) return;
    // A code write names its question; the elements compare the name (choicesFromQuestion).
    const question = write?.question || (!!questionName ? this.getQuestionByName(questionName) : undefined);
    if (!!write?.question) questionName = write.question.name;
    const writer = write?.writer;
    const elements = this.getRootKeyElements(valueName);
    for (let i: number = 0; i < elements.length; i++) {
      const el = elements[i];
      if (el.isQuestion) {
        this.validateQuestionOnValueChanged(<Question>el);
      }
      el.onSurveyValueChanged(newValue);
    }
    this.validateDataScopesOnValueChanged(valueName, writer);
    this.updateProgressText(true);
    this.fireOnValueChanged(valueName, newValue, question);
    if (this.isDisposed) return;
    this.checkElementsBindings(valueName, newValue);
    // A binding names a question's value name: an inner question's one is checked too.
    if (!!writer && !this.isDisposed) {
      this.checkElementsBindings(writer.getValueName(), writer.value);
    }
    this.notifyElementsOnAnyValueOrVariableChanged(valueName, questionName, this.getLocStrChangesByName(valueName, newValue), question);
  }
  private getLocStrChangesByName(name: string, value: any): ChangedKeys {
    const keys = createHash();
    keys[name] = value;
    return this.getLocStrChanges(keys);
  }
  // The inner question that wrote is validated, and each question of the containers on the key that shows an error
  // is checked again: containers that share a key share the object, which may have fixed it. Once per write,
  // whatever the number of containers.
  private validateDataScopesOnValueChanged(key: string, writer: Question): void {
    if (!this.isDataScopeUsed()) return;
    const scopes = this.rootDataScope.getRootScopes(key);
    if (scopes.length === 0) return;
    if (!!writer && scopes.some(s => s.containsQuestion(writer))) {
      this.validateQuestionOnValueChanged(writer);
    }
    scopes.forEach(s => s.forEachQuestion((q: Question) => {
      if (q !== writer && q.errors.length > 0) {
        this.validateQuestionOnValueChanged(q);
      }
    }));
  }
  private elementsBindingsScope = new Scope();
  private get isRunningElementsBindings(): boolean {
    return this.elementsBindingsScope.isActive;
  }
  private updateVisibleIndexAfterBindings: boolean;
  private checkElementsBindings(valueName: string, newValue: any): void {
    try {
      this.elementsBindingsScope.run(() => {
        for (var i = 0; i < this.pages.length; i++) {
          this.pages[i].checkBindings(valueName, newValue);
        }
      });
    } finally {
      if (!this.elementsBindingsScope.isActive && this.updateVisibleIndexAfterBindings) {
        this.updateVisibleIndexAfterBindings = false;
        this.updateVisibleIndexes();
      }
    }
  }
  // locStrChanges: the names the strings check (getLocStrChanges); undefined refreshes every string
  // question: the question that wrote, when the write names one; a name is not unique in a nesting mode.
  private notifyElementsOnAnyValueOrVariableChanged(name: string, questionName?: string, locStrChanges?: ChangedKeys, question?: Question) {
    if (this.isEndLoadingFromJson === "processing") return;
    if (this.isRunningConditions) {
      this.conditionNotifyElementsOnAnyValueOrVariableChanged = true;
      this.addDeferredLocStrChanges(locStrChanges);
      return;
    }
    for (var i = 0; i < this.pages.length; i++) {
      this.pages[i].onAnyValueChanged(name, questionName, question);
    }
    if (!this.isEndLoadingFromJson) {
      this.locStrsChanged(locStrChanges);
    }
  }
  // The names a value change changed, for the strings: keys - { name: value } or { name: { oldValue, newValue } };
  // no keys - unknown, every string with names refreshes. A handler that can make a text show any value
  // turns the check off, as onExpressionRunning does for expressions (getValueChangedKeys): undefined
  // refreshes every string.
  private getLocStrChanges(keys: any): ChangedKeys {
    if (this.hasValueDependentTextHandler()) return undefined;
    if (!keys) return new ChangedKeys();
    return this.createLocStrChanges(keys);
  }
  private hasValueDependentTextHandler(): boolean {
    return !this.onExpressionRunning.isEmpty || !this.onProcessDynamicText.isEmpty ||
      !this.onGetQuestionTitle.isEmpty || !this.onProcessHtml.isEmpty;
  }
  private createLocStrChanges(keys: any): ChangedKeys {
    if (!this.isDisplayTextValueNameFunc) {
      this.isDisplayTextValueNameFunc = (name: string): boolean => this.isDisplayTextValueName(name);
    }
    return new ChangedKeys(keys, this.getVariableNamesInfo(), this.isDisplayTextValueNameFunc);
  }
  private isDisplayTextValueNameFunc: (name: string) => boolean;
  // The notifications deferred while conditions run are merged into one: every string > unknown > the keys
  private deferredLocStrChanges: { changes: ChangedKeys };
  private addDeferredLocStrChanges(changes: ChangedKeys): void {
    const deferred = this.deferredLocStrChanges;
    if (!deferred) {
      this.deferredLocStrChanges = { changes: !!changes && !changes.isUnknown ? this.copyLocStrChanges(changes) : changes };
      return;
    }
    const current = deferred.changes;
    if (!current || current.isUnknown) return;
    if (!changes || changes.isUnknown) {
      deferred.changes = changes;
      return;
    }
    const keys = changes.keys;
    for (const key in keys) {
      current.setKey(key, keys[key]);
    }
  }
  private copyLocStrChanges(changes: ChangedKeys): ChangedKeys {
    const res = this.createLocStrChanges({});
    const keys = changes.keys;
    for (const key in keys) {
      res.setKey(key, keys[key]);
    }
    return res;
  }
  private updateAllQuestionsValue(clearData: boolean) {
    updateQuestionsFromData(this.getAllQuestions(), clearData);
  }
  private notifyAllQuestionsOnValueChanged() {
    var questions = this.getAllQuestions();
    for (var i: number = 0; i < questions.length; i++) {
      questions[i].onSurveyValueChanged(
        questions[i].getValueScope().getValue(questions[i].getValueName())
      );
    }
  }
  //#region Nested data (PanelDataScope)
  // The survey is the root data scope: an element's value is a key of its value scope's data, and getDataPath()
  // gives its keys from the survey data down. A top-level question's path has one key.
  private rootDataScope = new SurveyRootDataScope(this, (key: string) => this.getDataValueCore(this.valuesHash, key));
  public getRootDataScope(): SurveyRootDataScope {
    return this.rootDataScope;
  }
  public isDataScopeUsed(): boolean {
    return this.rootDataScope.isUsed;
  }
  // Whether a page or a panel nests now (isDataScopeUsed stays true once one has nested): the outermost nesting
  // container is a key of the root's instance. A container inside a record nests in the records, not here.
  public hasDataNesting(): boolean {
    return this.isDataScopeUsed() && this.getDataKeyIndex().hasScopes();
  }
  public getDataKeyIndex(): ElementIndex {
    return this.rootDataScope.getDataKeyIndex();
  }
  public getDataPath(): Array<string> {
    return [];
  }
  public getQuestionsSharingValue(question: Question): Array<Question> {
    return this.rootDataScope.getQuestionsSharingValue(question);
  }
  private isDataScopeKey(key: string): boolean {
    return this.rootDataScope.isScopeKey(key);
  }
  public getQuestionByVariable(name: string, context?: Base): IExpressionVariableInfo {
    return getQuestionByVariable(this, name, context);
  }
  public getQuestionVariableName(question: Question, context?: Base): string {
    return getQuestionVariableName(this, question, context);
  }
  // The path of names getElementByName / getQuestionByName find the element by: each name scope owner's name, then
  // the element's. Its name in "none" and for an element of the survey's own scope.
  public getElementNamePath(element: ISurveyElement): string {
    return isNameScopeMode(this) ? getNameScopePath(element) : element.name;
  }
  public getExpressionVariableName(name: string): string {
    return getExpressionVariableName(this, name);
  }
  public getExpressionScopePaths(context: Base): Array<IExpressionScopePath> {
    return getExpressionScopePaths(this, context);
  }
  // ISurveyTriggerOwner
  isOwnValueKeys(name: string, keys: Array<string>): boolean {
    return this.rootDataScope.isOwnValueKeys(name, keys);
  }
  //#endregion
  private checkOnPageTriggers(isOnComplete: boolean) {
    this.checkTriggers(this.getTriggerKeys(this.getCurrentPageQuestions(true)), true, isOnComplete);
  }
  // Setting data doesn't run triggers, except ones that update the survey state without changing data
  private checkTriggersOnSettingData(): void {
    if (!this.hasTriggersOnSettingData()) return;
    this.checkTriggers(this.getTriggerKeys(this.getAllQuestions()), false, false, false, undefined, true);
  }
  // Building trigger keys copies the whole survey value, so skip it when no trigger reacts to setting data
  private hasTriggersOnSettingData(): boolean {
    if (this.isCompleted || this.isDisplayMode) return false;
    const triggers = this.triggers;
    for (let i = 0; i < triggers.length; i++) {
      if (triggers[i].isExecutableOnSettingData()) return true;
    }
    return false;
  }
  private getTriggerKeys(questions: Array<Question>): { [index: string]: any } {
    var values: { [index: string]: any } = {};
    questions.forEach(q => this.rootDataScope.addTriggerKeys(values, q));
    this.addCalculatedValuesIntoFilteredValues(values);
    return values;
  }
  private getCurrentPageQuestions(
    includeInvsible: boolean = false
  ): Array<Question> {
    var result: Array<Question> = [];
    var page = this.currentPage;
    if (!page) return result;
    for (var i = 0; i < page.questions.length; i++) {
      var question = page.questions[i];
      if ((!includeInvsible && !question.visible) || !question.name) continue;
      result.push(question);
    }
    return result;
  }
  private triggersRunScope = new Scope();
  private triggerKeys: any = null;
  // write: its writer is the question requireValidQuestion validates, when the survey must not look it up by
  // name (an inner question: the key is a container key, no question has it as value name).
  private checkTriggers(key: any, isOnNextPage: boolean, isOnComplete: boolean = false, isOnNavigation: boolean = false, name?: string,
    isOnSettingData: boolean = false, write?: IValueWrite): void {
    if (this.isCompleted || this.triggers.length == 0 || this.isDisplayMode) return;
    if (this.triggersRunScope.isActive) {
      for (var k in key) {
        this.triggerKeys[k] = key[k];
      }
      return;
    }
    let isQuestionInvalid = false;
    if (!isOnComplete && name && this.hasRequiredValidQuestionTrigger) {
      const question = write?.writer || <Question>this.getQuestionByValueName(name);
      isQuestionInvalid = question && !question.validate(false);
    }
    this.triggersRunScope.run(() => {
      // The run works on its own copy: a nested run (for example, the page triggers that a complete
      // trigger runs) merges plain values into it, and variablesChangedCore() reads its own
      // { newValue, oldValue } map after this call (Bug#12333)
      this.triggerKeys = { ...key };
      const properties = this.getFilteredProperties();
      const options = { isOnNextPage: isOnNextPage, isOnComplete: isOnComplete, isOnNavigation: isOnNavigation,
        isOnSettingData: isOnSettingData, keys: this.triggerKeys, properties: properties };
      let originalKeys = Helpers.createCopy(this.triggerKeys);
      const maxIterations = 3;
      for (let i = 0; i < maxIterations; i++) {
        this.runSurveyTriggers(options, isQuestionInvalid);
        if (this.isCompleted || this.isTwoValueEqualsInSurvey(originalKeys, this.triggerKeys)) break;
        this.triggerKeys = Helpers.createDiff(this.triggerKeys, originalKeys, this.getOwnRuntimeSettings());
        originalKeys = Helpers.createCopy(this.triggerKeys);
      }
      let prevCanBeCompleted = this.canBeCompletedByTrigger;
      if (prevCanBeCompleted !== this.canBeCompletedByTrigger) {
        this.updateButtonsVisibility();
      }
    });
  }
  private runSurveyTriggers(options: any, isQuestionInvalid: boolean): void {
    for (let i = 0; i < this.triggers.length; i++) {
      const trigger = this.triggers[i];
      if (isQuestionInvalid && trigger.requireValidQuestion) continue;
      options.keys = this.triggerKeys;
      trigger.checkExpression(options);
    }
  }
  private checkTriggersAndRunConditions(name: string, newValue: any, oldValue: any, relatedName?: string, write?: IValueWrite): void {
    const { triggerKeys, conditionKeys } = this.getWriteChangedKeys(name, newValue, oldValue);
    if (relatedName) {
      // A comment change can affect expressions that reference the main question value
      // ('other' choice workflows), so include the related name into the changed keys
      const relatedValue = this.getValue(relatedName);
      triggerKeys[relatedName] = { newValue: relatedValue, oldValue: relatedValue };
      this.addValueChangedKey(relatedName, relatedValue);
    }
    this.runConditionOnValuesChanged(conditionKeys, name);
    this.checkTriggers(triggerKeys, false, false, false, relatedName || name, false, write);
  }
  // The names a write of name changes: for the triggers with their new and old values, for the conditions with the
  // new ones. A container key: the inner names whose values changed are keys too, so {street} re-runs.
  private getWriteChangedKeys(name: string, newValue: any, oldValue: any): { triggerKeys: { [index: string]: any }, conditionKeys: HashTable<any> } {
    const triggerKeys: { [index: string]: any } = {};
    triggerKeys[name] = { newValue: newValue, oldValue: oldValue };
    const conditionKeys: HashTable<any> = {};
    conditionKeys[name] = newValue;
    const innerKeys = this.rootDataScope.getChangedKeys(name, newValue, oldValue);
    for (const key in innerKeys) {
      if (Object.prototype.hasOwnProperty.call(triggerKeys, key)) continue;
      triggerKeys[key] = innerKeys[key];
      conditionKeys[key] = innerKeys[key].newValue;
    }
    return { triggerKeys, conditionKeys };
  }
  private get hasRequiredValidQuestionTrigger(): boolean {
    for (let i = 0; i < this.triggers.length; i++) {
      if (this.triggers[i].requireValidQuestion) return true;
    }
    return false;
  }
  private doElementsOnLoad() {
    for (var i = 0; i < this.pages.length; i++) {
      this.pages[i].onSurveyLoad();
    }
  }
  private runningConditionsScope = new Scope();
  private get isRunningConditions(): boolean {
    return this.runningConditionsScope.isActive;
  }
  private isValueChangedOnRunningCondition: boolean = false;
  private conditionRunnerCounter: number = 0;
  private conditionUpdateVisibleIndexes: boolean = false;
  private conditionNotifyElementsOnAnyValueOrVariableChanged: boolean = false;
  /**
   * Recalculates all [expressions](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#expressions) in the survey.
   */
  public runExpressions(): void {
    this.runConditions();
  }
  // rerunKeys: the names the previous pass changed; a rerun with them skips what none of them reach
  private runConditions(rerunKeys?: ChangedKeys) {
    if (
      this.isCompleted && !this.isRunningConditionsOnComplete ||
      this.isEndLoadingFromJson === "processing" ||
      this.isRunningConditions
    )
      return;
    this.rerunKeys = rerunKeys;
    this.passChangedKeys = undefined;
    // The work queued during the run waits for the run to end, also when user code inside it throws.
    try {
      this.runningConditionsScope.run(() => this.runConditionsCore(this.getFilteredProperties()));
    } finally {
      this.rerunKeys = undefined;
      const passChangedKeys = this.passChangedKeys;
      this.passChangedKeys = undefined;
      if (
        this.isValueChangedOnRunningCondition &&
        this.conditionRunnerCounter <
        settings.maxConditionRunCountOnValueChanged
      ) {
        this.isValueChangedOnRunningCondition = false;
        this.conditionRunnerCounter++;
        this.runConditions(passChangedKeys);
      } else {
        this.isValueChangedOnRunningCondition = false;
        this.conditionRunnerCounter = 0;
        if (this.conditionUpdateVisibleIndexes) {
          this.conditionUpdateVisibleIndexes = false;
          this.updateVisibleIndexes();
        }
        if (this.conditionNotifyElementsOnAnyValueOrVariableChanged) {
          this.conditionNotifyElementsOnAnyValueOrVariableChanged = false;
          const deferred = this.deferredLocStrChanges;
          this.deferredLocStrChanges = undefined;
          this.notifyElementsOnAnyValueOrVariableChanged("", undefined, !!deferred ? deferred.changes : undefined);
        }
        if (!this.isRunningConditionOnValueChanged) {
          this.valueChangedKeys = undefined;
        }
      }
    }
  }
  // The names changed in the current value-change pass: one object from the first changed name until the
  // pass ends. A value set inside the pass adds its name. The question triggers read its keys after the pass.
  private valueChangedKeys: ChangedKeys;
  private ensureValueChangedKeys(): ChangedKeys {
    if (!this.valueChangedKeys) {
      this.valueChangedKeys = new ChangedKeys({}, this.getVariableNamesInfo());
    }
    return this.valueChangedKeys;
  }
  // A rerun pass repeats only what the previous pass's changes reach: every changed name is seen by
  // every expression at least once after it changed (in the pass that changed it, or in the next one).
  // The first pass of a cycle runs everything (a full pass) or by the cycle's names (a value change).
  private rerunKeys: ChangedKeys;
  // The names changed in the running pass: the keys of the rerun it requests
  private passChangedKeys: ChangedKeys;
  // Every name a change adds goes here: the cycle's names (the question triggers read them after the
  // cycle), and while a pass runs, that pass's names and the running rerun's keys
  private addValueChangedKey(name: string, value: any): void {
    this.ensureValueChangedKeys().setKey(name, value);
    if (!this.isRunningConditions) return;
    if (!this.passChangedKeys) {
      this.passChangedKeys = new ChangedKeys({}, this.getVariableNamesInfo());
    }
    this.passChangedKeys.setKey(name, value);
    if (!!this.rerunKeys) {
      this.rerunKeys.setKey(name, value);
    }
  }
  private conditionOnValueChangedScope = new Scope();
  private get isRunningConditionOnValueChanged(): boolean {
    return this.conditionOnValueChangedScope.isActive;
  }
  // The pass's changed names for the expressions that skip a run when none of their names changed.
  // undefined runs everything: outside a value-change pass, and while onExpressionRunning has a subscriber.
  // A rerun pass (of a full pass too) gets the names the previous pass changed.
  // The triggers check their own keys and are not affected by either rule.
  public getValueChangedKeys(): ChangedKeys {
    // An onExpressionRunning subscriber can rewrite expressions on the fly, so static
    // dependency analysis of the original expressions is unreliable - run everything
    if (!this.onExpressionRunning.isEmpty) return undefined;
    if (!!this.rerunKeys) return this.rerunKeys;
    if (!this.isRunningConditionOnValueChanged) return undefined;
    return this.valueChangedKeys;
  }
  // The skip check's parsed variable names (ChangedKeys.isAnyChanged), shared by every runner and trigger
  // of the survey and keyed by the exact name: a large survey has far fewer distinct names than runner slots.
  // An item depends on the name only: settings are read on every call, never kept in it, and an item never
  // reaches ValueGetter.run, which changes the path it parses. Built on the first keyed check; it lives as long
  // as the survey and is never cleared.
  private variableNamesInfo: Map<string, IValueGetterNameInfo>;
  public getVariableNamesInfo(): Map<string, IValueGetterNameInfo> {
    if (!this.variableNamesInfo) {
      this.variableNamesInfo = new Map<string, IValueGetterNameInfo>();
    }
    return this.variableNamesInfo;
  }
  // One conditions pass for all the changed names at once. The optional name is the value that
  // changed first-hand: the question-level triggers (resetValueIf/setValueIf) use it to skip the
  // question that is being set. A batch has no such name and passes none.
  private runConditionOnValuesChanged(values: HashTable<any>, name?: string, isCalculatedValueAtLoad?: boolean): void {
    if (!!this.changesOnComplete) {
      for (const key in values) {
        this.changesOnComplete.names[key] = values[key];
      }
    }
    for (const key in values) {
      this.addValueChangedKey(key, values[key]);
    }
    if (this.isRunningConditions) {
      // At load, a calculated value's own write in the loop over the calculated values requests no
      // other pass: every element condition of the same pass runs after that loop and reads the new
      // value. Only a cycle or a read of a value calculated later needs another loop, and
      // runConditionsCore repeats those calculated values itself.
      if (!isCalculatedValueAtLoad) {
        this.isValueChangedOnRunningCondition = true;
      }
    } else if (this.dataAssignment?.isUpdatingQuestions) {
      // setDataCore runs a full pass right after, with every value loaded. A pass now would read calculated
      // values that are not recalculated yet.
      this.valueChangedKeys = undefined;
    } else {
      this.conditionOnValueChangedScope.run(() => this.runConditions());
      this.runQuestionsTriggers(name, !!name ? values[name] : undefined);
      this.valueChangedKeys = undefined;
    }
  }
  private runConditionsCore(properties: any) {
    var pages = this.pages;
    for (var i = 0; i < this.calculatedValues.length; i++) {
      this.calculatedValues[i].resetCalculation();
    }
    const atLoad = this.calculatedValuesAtLoad;
    if (!!atLoad) {
      atLoad.isCalculating = true;
      atLoad.changed.clear();
    }
    const positionsByName = CalculatedValue.getPositionsByName(this.calculatedValues);
    let calculatedRuns: Set<CalculatedValue>;
    try {
      calculatedRuns = CalculatedValue.collectRuns(() => {
        for (let i = 0; i < this.calculatedValues.length; i++) {
          this.calculatedValues[i].doCalculation(this.calculatedValues, properties, positionsByName);
        }
        if (!!atLoad) {
          this.repeatCalculatedValuesAtLoad(atLoad, properties, positionsByName);
        }
      });
    } finally {
      if (!!atLoad) {
        atLoad.isCalculating = false;
      }
    }
    const visibilityChangeCount = this.visibilityChangeCount;
    const expressionRuns = QuestionExpressionModel.collectRuns(() => {
      super.runConditionCore(properties);
      for (let i = 0; i < pages.length; i++) {
        pages[i].runCondition(properties);
      }
    });
    if (visibilityChangeCount !== this.visibilityChangeCount) {
      // A changed value requests another pass, so the conditions that read it run again
      calculatedRuns.forEach(item => item.runAfterVisibilityChanged(properties));
      expressionRuns.forEach((runProperties, item) => item.runAfterVisibilityChanged(runProperties));
    }
  }
  // Grows when a page, panel or question changes its visibility, or a question its visible rows, columns or inputs
  private visibilityChangeCount: number = 0;
  // Private: a records question reaches it through ISurveyVisibilityChanges.
  private getVisibilityChangeCount(): number {
    return this.visibilityChangeCount;
  }
  // Set while the load runs its conditions, unless the load runs its whole passes as before
  private calculatedValuesAtLoad: ICalculatedValuesAtLoad;
  private createCalculatedValuesAtLoad(): ICalculatedValuesAtLoad {
    // A handler can change the expression that runs, so what a calculated value reads is not known
    if (!this.onExpressionRunning.isEmpty) return undefined;
    const repeated = CalculatedValue.getRepeatedAtLoad(this.calculatedValues);
    return !!repeated ? { repeated: repeated, isCalculating: false, changed: new Set<string>() } : undefined;
  }
  // A repeat counts as a pass, so a cycle that does not settle stops where the passes stop
  private repeatCalculatedValuesAtLoad(atLoad: ICalculatedValuesAtLoad, properties: any, positionsByName: Map<string, Array<number>>): void {
    const repeated = atLoad.repeated;
    while(this.isAnyCalculatedValueChanged(atLoad) &&
      this.conditionRunnerCounter < settings.maxConditionRunCountOnValueChanged) {
      this.conditionRunnerCounter++;
      atLoad.changed.clear();
      for (let i = 0; i < repeated.length; i++) {
        repeated[i].resetCalculation();
      }
      for (let i = 0; i < repeated.length; i++) {
        repeated[i].doCalculation(this.calculatedValues, properties, positionsByName);
      }
    }
  }
  private isAnyCalculatedValueChanged(atLoad: ICalculatedValuesAtLoad): boolean {
    for (let i = 0; i < atLoad.repeated.length; i++) {
      if (atLoad.changed.has((atLoad.repeated[i].name || "").toLowerCase())) return true;
    }
    return false;
  }
  // Each value change used to walk every question. It walks only the questions whose triggers can run,
  // and the list is built again on the next walk after anything it depends on changes.
  private questionTriggersList: Array<Question>;
  private questionTriggersChangeCount: number = 0;
  questionTriggersChanged(): void {
    this.questionTriggersList = undefined;
    this.questionTriggersChangeCount++;
  }
  private getQuestionTriggersList(): Array<Question> {
    if (!this.questionTriggersList) {
      this.questionTriggersList = this.getAllQuestions().filter(q => q.canRunTriggers());
    }
    return this.questionTriggersList;
  }
  private runQuestionsTriggers(name?: string, value?: any, keys?: HashTable<any>): void {
    if (this.isDisplayMode || this.isDesignMode) return;
    let questions = this.getQuestionTriggersList();
    let changeCount = this.questionTriggersChangeCount;
    for (let i = 0; i < questions.length; i++) {
      questions[i].runTriggers(name, value, keys || this.valueChangedKeys?.keys);
      // A trigger set a value and its handlers changed the list. Walks nest, so the rebuilt list
      // replaces the survey's one and the array this walk iterates is never changed.
      if (changeCount !== this.questionTriggersChangeCount) {
        const newQuestions = this.getQuestionTriggersList();
        i = this.getQuestionTriggersIndexToContinue(questions, i, newQuestions) - 1;
        questions = newQuestions;
        changeCount = this.questionTriggersChangeCount;
      }
    }
  }
  // The index in the rebuilt list of the first question after the current one in the survey. When the
  // current question was removed, the walk continues from the next question of the old list that is
  // still in the survey.
  private getQuestionTriggersIndexToContinue(questions: Array<Question>, index: number, newQuestions: Array<Question>): number {
    const positions = new Map<Question, number>();
    this.getAllQuestions().forEach((q, i) => positions.set(q, i));
    let pos = positions.get(questions[index]);
    const isCurrentInSurvey = pos !== undefined;
    for (let i = index + 1; pos === undefined && i < questions.length; i++) {
      pos = positions.get(questions[i]);
    }
    if (pos === undefined) return newQuestions.length;
    for (let i = 0; i < newQuestions.length; i++) {
      const newPos = positions.get(newQuestions[i]);
      if (newPos > pos || !isCurrentInSurvey && newPos === pos) return i;
    }
    return newQuestions.length;
  }
  /**
   * @deprecated Self-hosted Form Library [no longer supports integration with SurveyJS Demo Service](https://surveyjs.io/stay-updated/release-notes/v2.0.0#form-library-removes-apis-for-integration-with-surveyjs-demo-service).
   * @hidden
   */
  public sendResult(postId: string = null, clientId: string = null, isPartial: boolean = false): void {
    if (!this.isEditMode) return;
    if (isPartial && this.onPartialSend) {
      this.onPartialSend.fire(this, null);
    }

    if (!postId && this.surveyPostId) {
      postId = this.surveyPostId;
    }
    if (!postId) return;
    if (clientId) {
      this.clientId = clientId;
    }
    if (isPartial && !this.clientId) return;
    this.reportWarningOnUsingService();
  }
  /**
   * @deprecated Self-hosted Form Library [no longer supports integration with SurveyJS Demo Service](https://surveyjs.io/stay-updated/release-notes/v2.0.0#form-library-removes-apis-for-integration-with-surveyjs-demo-service).
   * @hidden
   */
  public getResult(resultId: string, questionName: string): void {
    this.reportWarningOnUsingService();
  }
  /**
   * @deprecated Self-hosted Form Library [no longer supports integration with SurveyJS Demo Service](https://surveyjs.io/stay-updated/release-notes/v2.0.0#form-library-removes-apis-for-integration-with-surveyjs-demo-service).
   * @hidden
   */
  public loadSurveyFromService(surveyId: string = null, clientId: string = null): void {
    if (surveyId) {
      this.surveyId = surveyId;
    }
    if (clientId) {
      this.clientId = clientId;
    }
    this.reportWarningOnUsingService();
  }
  private reportWarningOnUsingService(): void {
    ConsoleWarnings.warn("Self-hosted Form Library no longer supports integration with SurveyJS Demo Service. Learn more: https://surveyjs.io/stay-updated/release-notes/v2.0.0#form-library-removes-apis-for-integration-with-surveyjs-demo-service");
  }
  protected onLoadingSurveyFromService() { }
  protected onLoadSurveyFromService() { }
  private resetVisibleIndexes() {
    var questions = this.getAllQuestions(true);
    for (var i = 0; i < questions.length; i++) {
      questions[i].setVisibleIndex(-1);
    }
    this.updateVisibleIndexes();
  }
  private updateVisibleIndexes(page?: IPage) {
    if (this.isLoadingFromJson || !!this.isEndLoadingFromJson) return;
    if (
      this.isRunningConditions &&
      this.onQuestionVisibleChanged.isEmpty &&
      this.onPageVisibleChanged.isEmpty
    ) {
      //Run update visible index only one time on finishing running conditions
      this.conditionUpdateVisibleIndexes = true;
      return;
    }
    if (this.isRunningElementsBindings) {
      this.updateVisibleIndexAfterBindings = true;
      return;
    }
    this.resetProgressTotal();
    this.updatePageVisibleIndexes();
    this.updatePageElementsVisibleIndexes(page);
    this.updateProgressText(true);
  }
  private updatePageElementsVisibleIndexes(page: IPage): void {
    if (this.showQuestionNumbers == "onPage") {
      var visPages = !!page ? [page] : this.visiblePages;
      for (var i = 0; i < visPages.length; i++) {
        visPages[i].setVisibleIndex(0);
      }
    } else {
      let index = this.getStartVisibleIndex();
      const pages = this.pages;
      for (let i = 0; i < pages.length; i++) {
        index += pages[i].setVisibleIndex(index);
      }
    }
  }
  private getStartVisibleIndex(): number {
    const val = this.showQuestionNumbers;
    return val === "on" || val === "recursive" ? 0 : -1;
  }
  private updatePageVisibleIndexes(): void {
    this.updateButtonsVisibility();
    let index = 0;
    let numIndex = 1;
    this.pages.forEach(page => {
    });
    for (var i = 0; i < this.pages.length; i++) {
      const page = this.pages[i];
      const isPageVisible = page.isVisible && (i > 0 || !page.isStartPage);
      if (!!page.questionStartIndex) {
        numIndex = 1;
      }
      page.visibleIndex = isPageVisible ? index++ : -1;
      page.num = isPageVisible ? numIndex++ : -1;
    }
  }
  public fromJSON(json: any, options?: ILoadFromJSONOptions): void {
    if (!json) return;
    this.resetHasLogo();
    this.resetPropertyValue("titleIsEmpty");
    this.elementIndex.clear();
    // A JSON without pages keeps the pages: they and their panels stay found and their questions do not, as
    // released. A JSON with pages removes them.
    this.pages.forEach(page => {
      this.elementIndex.add(page);
      this.innerPanelsAdded(page);
    });
    this.jsonErrors = null;
    this.sjsVersion = undefined;
    const jsonConverter = new JsonObject();
    const ownDefaults = this.getOwnPropertyDefaults();
    if (!!ownDefaults && !(options && options.propertyDefaults)) {
      // Elements read the survey's defaults while they load, before they are added to a page
      options = Object.assign({}, options, { propertyDefaults: ownDefaults });
    }
    jsonConverter.toObject(json, this, options);
    if (jsonConverter.errors.length > 0) {
      this.jsonErrors = jsonConverter.errors;
    }
    this.onStateAndCurrentPageChanged();
    this.endLoading();
    this.updateState();
    if (!!this.sjsVersion && !!settings.version) {
      if (Helpers.compareVerions(String(this.sjsVersion), settings.version) > 0) {
        ConsoleWarnings.warn("The version of the survey JSON schema (v"
          + this.sjsVersion + ") is newer than your current Form Library version ("
          + settings.version + "). Please update the Form Library to make sure that all survey features work as expected.");
      }
    }
  }
  public toJSON(options?: ISaveToJSONOptions): any {
    const res = super.toJSON(options);
    if (options?.storeLocaleStrings === "stringsOnly") {
      const locales = options.locales;
      if (Array.isArray(locales) && locales.length === 1) {
        res["locale"] = locales[0];
      }
    }
    return res;
  }
  /**
   * Applies a locale-strings-only JSON schema to the survey model.
   *
   * The JSON schema should contain only locale strings and identifier properties; all other properties are ignored. To generate a locale-strings-only schema, call the [`getLocalizationJSON(locales)`](#getLocalizationJSON) method.
   * @param json A JSON schema that contains locale strings.
   * @param locales *(Optional)* An array of locale identifiers to apply from the JSON schema.
   * @since 2.5.4
   */
  public mergeLocalizationJSON(json: any, locales?: Array<string>): void {
    const survey = new SurveyModel(json);
    if (!!survey.locale) {
      locales = [survey.locale];
    }
    if (Array.isArray(locales)) {
      const actualDefLocale = surveyLocalization.defaultLocale;
      const internalDefLocale = settings.localization.defaultLocaleName;
      if (actualDefLocale !== internalDefLocale) {
        for (let i = 0; i < locales.length; i++) {
          if (locales[i] === actualDefLocale) {
            locales[i] = internalDefLocale;
          }
        }
      }
    }
    this.mergeLocalizationObj(survey, locales);
  }
  protected isPropertyStoredInHash(name: string): boolean {
    return true;
  }
  startLoadingFromJson(json?: any): void {
    super.startLoadingFromJson(json);
    if (json && json.locale) {
      this.locale = json.locale;
    }
    // Applied before the pages load (toJSON writes it after them): a container decides whether it nests
    // when it is attached, and re-attaching after the load would create its questions again.
    if (json && json.dataNesting !== undefined) {
      this.dataNesting = json.dataNesting;
    }
    // only a survey that already has questions can hold a mask with a resolved format
    this.regionalFormatBeforeLoad = { json: this.getRegionalFormatJSON(), hadPages: this.pages.length > 0 };
    if (!!json) {
      // Applied here, before the property loop reaches the elements, exactly like `locale` above.
      // Masks and masked default values resolve their formats while the elements load, so the
      // position of the regionalFormat key in the JSON must not decide what a masked default
      // parses as. A JSON without the key means "no overrides" and drops the previous object -
      // the serializer never calls onSetValue for a key that is not there.
      if (!!json.regionalFormat) {
        this.replaceRegionalFormat(json.regionalFormat);
      } else {
        this.resetRegionalFormat();
      }
    }
  }
  public setJsonObject(jsonObj: any): void {
    this.fromJSON(jsonObj);
  }
  private isEndLoadingFromJson: string = null;
  endLoadingFromJson(): void {
    this.isEndLoadingFromJson = "processing";
    this.onFirstPageIsStartedChanged();
    super.endLoadingFromJson();
    if (this.hasCookie) {
      this.isCompletedBefore = true;
    }
    this.doElementsOnLoad();
    this.onQuestionsOnPageModeChanged("standard");
    this.isEndLoadingFromJson = "conditions";
    this.calculatedValuesAtLoad = this.createCalculatedValuesAtLoad();
    try {
      this.runConditions();
    } finally {
      this.calculatedValuesAtLoad = undefined;
    }
    this.notifyElementsOnAnyValueOrVariableChanged("");
    this.isEndLoadingFromJson = null;
    this.updateVisibleIndexes();
    this.updateCurrentPage();
    this.setCalculatedWidthModeUpdater();
    this.refreshRegionalFormatAfterLoad();
    this.onEndLoadingFromJson.fire(this, {});
  }
  private getProcessedTextValue(textValue: TextPreProcessorValue): void {
    this.getProcessedTextValueCore(textValue);
    if (!this.onProcessDynamicText.isEmpty) {
      var wasEmpty = this.isValueEmpty(textValue.value);
      this.onProcessDynamicText.fire(this, textValue);
      textValue.isExists =
        textValue.isExists || (wasEmpty && !this.isValueEmpty(textValue.value));
    }
  }
  private getProcessedTextValueCore(textValue: TextPreProcessorValue): void {
    const name = textValue.name.toLocaleLowerCase();
    if (["no", "require", "title"].indexOf(name) !== -1) {
      return;
    }
    // Inside a nesting container a name is the container's first, then the scopes around it up to the survey:
    // the survey's namesake must not replace an inner value.
    const scope = getTextElementDataScope(textValue.element);
    const context = !!scope ? scope.getValueGetterContext() : this.getValueGetterContext();
    const res = new ValueGetter().getValueInfo({ name: name, context: context, isText: true, isDisplayValue: textValue.returnDisplayValue });
    if (res.isFound) {
      textValue.isExists = true;
      textValue.value = res.value;
    }
  }
  private clearingUnusedValuesScope = new Scope();
  private get isClearingUnsedValues(): boolean {
    return this.clearingUnusedValuesScope.isActive;
  }
  private clearUnusedValues() {
    this.clearingUnusedValuesScope.run(() => {
      var questions = this.getAllQuestions();
      for (var i: number = 0; i < questions.length; i++) {
        questions[i].clearUnusedValues();
      }
      this.clearInvisibleQuestionValues();
    });
  }
  // For code outside: a question asks its value scope (Question.hasVisibleValueSharer).
  hasVisibleQuestionByValueName(question: IQuestion): boolean {
    return (<Question>question).hasVisibleValueSharer();
  }
  // What the completion clean-up gathers while it runs: a completed survey runs no conditions, so the names
  // whose values change and whether an element is hidden are collected here instead.
  private changesOnComplete: { names: HashTable<any>, isElementHidden: boolean };
  private clearInvisibleQuestionValues() {
    const reason = this.clearInvisibleValues === "none" ? "none" : "onComplete";
    const questions = this.getAllQuestions();
    // A cleared value can hide another question. The pass repeats, with the conditions that read the changed
    // names run between passes (keyed, as on a value change), while a pass clears something and the run after it
    // hides an element or writes a value. A pass that only clears again what the last run wrote (an expression
    // with a function runs on every run, so a hidden one is refilled) ends it: running the conditions once more
    // would refill it again, so a question that reads such a hidden expression keeps its value.
    // The passes are bounded by the number of questions, template questions counted once, for a cycle that refills
    // values by other means (an onValueChanged handler). A chain from one dynamic panel to the next ({prevPanel.x})
    // can be longer than that; its rest is kept, as before. Counting the panels would build them.
    // Not covered: a hidden matrix row or a hidden item of a question that changes no value when hidden (the single
    // matrix rows) ends the loop; it kept its value before as well.
    let maxPasses: number;
    let written: HashTable<any> = {};
    for (let pass = 1; ; pass++) {
      const cleared = this.collectChangesOnComplete(() => {
        for (let i = 0; i < questions.length; i++) {
          questions[i].clearValueIfInvisible(reason);
        }
      }).names;
      const isNewValueCleared = Object.keys(cleared).some(name => !Object.prototype.hasOwnProperty.call(written, name));
      if (!isNewValueCleared) return;
      if (maxPasses === undefined) {
        maxPasses = Math.max(1, this.getAllQuestions(false, true).length);
      }
      if (pass >= maxPasses) return;
      const res = this.collectChangesOnComplete(() => this.runConditionsOnComplete(cleared));
      if (!res.isElementHidden && Object.keys(res.names).length === 0) return;
      written = res.names;
    }
  }
  private collectChangesOnComplete(func: () => void): { names: HashTable<any>, isElementHidden: boolean } {
    const res = { names: {}, isElementHidden: false };
    const prev = this.changesOnComplete;
    this.changesOnComplete = res;
    try {
      func();
    } finally {
      this.changesOnComplete = prev;
    }
    return res;
  }
  private runningConditionsOnCompleteScope = new Scope();
  private get isRunningConditionsOnComplete(): boolean {
    return this.runningConditionsOnCompleteScope.isActive;
  }
  private runConditionsOnComplete(changed: HashTable<any>): void {
    // doComplete() can be called from a handler inside a value change: that change's keys come back after the run.
    // The restored object kept its lower-case keys: the run on complete writes into its own object
    const prevKeys = this.valueChangedKeys;
    this.valueChangedKeys = new ChangedKeys(changed, this.getVariableNamesInfo());
    try {
      this.runningConditionsOnCompleteScope.run(() => {
        this.conditionOnValueChangedScope.run(() => this.runConditions());
      });
    } finally {
      this.valueChangedKeys = prevKeys;
    }
  }
  private notifyElementHiddenOnComplete(): void {
    if (!!this.changesOnComplete) {
      this.changesOnComplete.isElementHidden = true;
    }
  }
  /**
   * Returns a variable value.
   *
   * [Variables help topic](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#variables (linkStyle))
   * @param name A variable name.
   * @return A variable value.
   * @see setVariable
   * @see getVariableNames
   */
  public getVariable(name: string): any {
    if (!name) return null;
    name = name.toLowerCase();
    const res = this.getVariableCore(name);
    expressionSurveyCachedValue(name, res, true);
    return res;
  }
  private getVariableCore(name: string): any {
    const res = this.variablesHash[name];
    if (!this.isValueEmpty(res)) return res;
    if (name.indexOf(".") > -1 || name.indexOf("[") > -1) {
      return new ValueGetter().getValue(name, createVariablesContext(this.variablesHash));
    }
    return res;
  }
  /**
   * Sets a variable value.
   *
   * [Variables](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#variables (linkStyle))
   * @param name A variable name.
   * @param newValue A new variable value.
   * @see getVariable
   * @see getVariableNames
   * @see setVariables
   */
  public setVariable(name: string, newValue: any): void {
    // "__proto__" is ignored: the plain "changed" object below would get its prototype replaced (Bug#11858)
    if (!name || isProtoKey(name.toLowerCase())) return;
    const oldValue = this.getVariable(name);
    name = this.setVariableCore(name, newValue);
    this.notifyElementsOnAnyValueOrVariableChanged(name, undefined, this.getLocStrChangesByName(name, newValue));
    if (!this.isTwoValueEqualsInSurvey(oldValue, newValue)) {
      const changed: HashTable<{ newValue: any, oldValue: any }> = {};
      changed[name] = { newValue: newValue, oldValue: oldValue };
      this.variablesChangedCore(changed, name);
    }
  }
  // What both setVariable and setVariables run once every variable is written: one conditions pass
  // over all the changed names, then the survey triggers, and only then the events, so a handler
  // always observes a settled model
  private variablesChangedCore(changed: HashTable<{ newValue: any, oldValue: any }>, name?: string): void {
    const values: HashTable<any> = {};
    for (const key in changed) {
      values[key] = changed[key].newValue;
    }
    // In the load's loop over the calculated values, only they write a single variable. A value set
    // by a trigger or a handler during that write is not theirs, so the loop counts as left meanwhile.
    const atLoad = this.calculatedValuesAtLoad;
    const isCalculatedValueAtLoad = !!atLoad && atLoad.isCalculating && !!name;
    if (isCalculatedValueAtLoad) {
      atLoad.changed.add(name);
      atLoad.isCalculating = false;
    }
    try {
      this.runConditionOnValuesChanged(values, name, isCalculatedValueAtLoad);
      this.checkTriggers(changed, false, false, false, name);
      for (const key in changed) {
        this.onVariableChanged.fire(this, { name: key, value: changed[key].newValue });
      }
    } finally {
      if (isCalculatedValueAtLoad) {
        atLoad.isCalculating = true;
      }
    }
  }
  // The only place that writes the variables hash. A variable shadows a data key with the same
  // name, so the data key is deleted under the name exactly as it was passed in, before the
  // variable name itself is lower-cased. Callers skip "__proto__" before calling it (Bug#11858).
  // createVariablesContext() relies on it: every key of the variables hash is lower-case.
  private setVariableCore(name: string, newValue: any): string {
    if (this.isValuesHashKey(this.valuesHash, name)) {
      delete this.valuesHash[name];
      this.valuesKeyIndex.reset();
    }
    name = name.toLowerCase();
    this.variablesHash[name] = newValue;
    return name;
  }
  /**
   * Sets multiple variables at once.
   *
   * Unlike multiple [`setVariable(name, value)`](#setVariable) calls, this method updates all variables before recalculating expressions and running triggers. Pass `true` as the `clearPrevious` parameter to remove variables that are not included in the `variables` object.
   *
   * [Variables](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#variables (linkStyle))
   * @param variables An object containing the variable names and their new values.
   * @param clearPrevious Pass `true` to remove all existing variables that are not included in `variables`.
   * @see getVariable
   * @see getVariableNames
   * @since 3.0.4
   */
  public setVariables(variables: { [name: string]: any }, clearPrevious: boolean = false): void {
    const hasNewValues = !!variables && typeof variables === "object";
    if (!hasNewValues && !clearPrevious) return;
    // Variable names are case-insensitive, so two keys that differ in case only are one variable
    // and the last of them wins - the same rule as in SurveyVariablePresets.validateVariables()
    const newValues: HashTable<any> = {};
    if (hasNewValues) {
      for (const key in variables) {
        // "__proto__" is skipped here and in the write loop below: assigning it to the plain
        // newValues/changed objects would replace their prototype (Bug#11858)
        if (!key || isProtoKey(key.toLowerCase())) continue;
        newValues[key.toLowerCase()] = variables[key];
      }
    }
    const changed: HashTable<{ newValue: any, oldValue: any }> = {};
    for (const name in newValues) {
      const oldValue = this.getVariable(name);
      if (!this.isTwoValueEqualsInSurvey(oldValue, newValues[name])) {
        changed[name] = { newValue: newValues[name], oldValue: oldValue };
      }
    }
    if (clearPrevious) {
      // Collect the removed names before the hash is dropped, otherwise their old values are gone
      for (const name in this.variablesHash) {
        if (Object.prototype.hasOwnProperty.call(newValues, name)) continue;
        const oldValue = this.getVariable(name);
        if (!Helpers.isTwoValueEquals(oldValue, undefined)) {
          changed[name] = { newValue: undefined, oldValue: oldValue };
        }
      }
      this.variablesHash = createHash();
    }
    if (hasNewValues) {
      for (const key in variables) {
        if (!key || isProtoKey(key.toLowerCase())) continue;
        this.setVariableCore(key, variables[key]);
      }
    }
    if (Object.keys(changed).length === 0) return;
    // One notification and one recalculation for the entire batch: elements and expressions never
    // see a state in which a part of the variables is set
    this.notifyElementsOnAnyValueOrVariableChanged("", undefined, this.getLocStrChanges(changed));
    this.variablesChangedCore(changed);
  }
  /**
   * Returns the names of all variables in the survey.
   *
   * [Variables help topic](https://surveyjs.io/form-library/documentation/design-survey/conditional-logic#variables (linkStyle))
   * @returns An array of variable names.
   * @see getVariable
   * @see setVariable
   */
  public getVariableNames(): Array<string> {
    var res = [];
    for (var key in this.variablesHash) {
      res.push(key);
    }
    return res;
  }
  //ISurvey data
  protected getUnbindValue(value: any): any {
    if (!!this.editingObj) return value;
    return Helpers.getUnbindValue(value);
  }
  /**
   * Returns a value (answer) for a question with a specified `name`.
   * @param name A question name.
   * @returns A question value (answer).
   * @see data
   * @see setValue
   */
  public getValue(name: string): any {
    if (!name || name.length == 0) return null;
    var value = this.getDataValueCore(this.valuesHash, name);
    const res = this.getUnbindValue(value);
    expressionSurveyCachedValue(name, res);
    return res;
  }
  /**
   * Sets a question value (answer).
   *
   * [View Demo](https://surveyjs.io/form-library/examples/create-a-scored-quiz/ (linkStyle))
   *
   * > This method executes all triggers and reevaluates conditions (`visibleIf`, `requiredIf`, and others). It also switches the survey to the next page if the [`autoAdvanceEnabled`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#autoAdvanceEnabled) property is enabled and all questions on the current page have correct answers.
   * @param name A question name.
   * @param newValue A new question value.
   * @param locNotification For internal use.
   * @param allowNotifyValueChanged For internal use.
   * @see data
   * @see getValue
   */
  public setValue(
    name: string,
    newQuestionValue: any,
    locNotification: boolean | "text" = false,
    allowNotifyValueChanged: boolean = true,
    writer?: IQuestion
  ): void {
    var newValue = newQuestionValue;
    // A question's write carries the question (ISurveyData.setValue): it is reported, not looked up by its name.
    // An object only: the parameter took a question's name before.
    const question = !!writer && typeof writer === "object" ? <Question>writer : undefined;
    const write: IValueWrite = { name: name, question: question, writer: this.rootDataScope.getWriter(name, question) };
    if (allowNotifyValueChanged) {
      newValue = this.questionOnValueChanging(name, newQuestionValue, undefined, write);
    }
    if (this.isValidateOnValueChanging && !this.validateOnValueChanging(write, newValue)) return;
    if (
      !this.editingObj &&
      this.isValueEqual(name, newValue) &&
      this.isTwoValueEquals(newValue, newQuestionValue) &&
      !this.isKeptEmptyValueRemoved(name, newValue)
    )
      return;
    var oldValue = this.getValue(name);
    if (this.isValueEmpyOnSetValue(name, newValue)) {
      this.deleteDataValueCore(this.valuesHash, name);
    } else {
      newValue = this.getUnbindValue(newValue);
      this.setDataValueCore(this.valuesHash, name, newValue);
    }
    locNotification = this.getLocNotification(locNotification, newValue, oldValue);
    this.updateOnSetValue(write, newValue, oldValue, locNotification, allowNotifyValueChanged);
  }
  // The dynamic panel that fires event for a value change of question: its parent, when the event has handlers.
  private getDynamicPanelFiring(question: IQuestion, event: EventBase<SurveyModel>): Question {
    let parentQ = (<Question>question).parentQuestion;
    // A choice panel's question writes its select question's data (ChoiceItem.bindPanel): inside a dynamic panel's
    // item that is the item, and the dynamic panel is the select question's parent question.
    if (!!parentQ && !parentQ.isDescendantOf("paneldynamic") && !!parentQ.data && (<Question>question).data === parentQ.data) {
      parentQ = parentQ.parentQuestion;
    }
    return !!parentQ && parentQ.isDescendantOf("paneldynamic") && !event.isEmpty ? parentQ : undefined;
  }
  /* The one reader of the old value of questionValueChanged: onDynamicPanelValueChanged (options.oldValue).
     Private: a records question reaches it through ISurveyOldValueReads. */
  private isQuestionOldValueRead(question: IQuestion): boolean {
    return !!this.getDynamicPanelFiring(question, this.onDynamicPanelValueChanged);
  }
  private getDynamicPanelOptions(question: IQuestion, event: EventBase<SurveyModel>, isComment?: boolean): any {
    const q = <Question>question;
    const parentQ = this.getDynamicPanelFiring(q, event);
    if (!parentQ) return undefined;
    const options = parentQ.getValueChangingOptions(q);
    if (options && isComment) {
      options.name = Helpers.getCommentKey(q.name);
    }
    return options;
  }
  questionValueChanging(question: IQuestion, newValue: any, isComment?: boolean): any {
    const options: any = this.getDynamicPanelOptions(question, this.onDynamicPanelValueChanging, isComment);
    if (options) {
      options.value = newValue;
      this.onDynamicPanelValueChanging.fire(this, options);
      return options.value;
    }
    return newValue;
  }
  questionValueChanged(question: IQuestion, oldValue: any, isComment?: boolean): void {
    const options: any = this.getDynamicPanelOptions(question, this.onDynamicPanelValueChanged, isComment);
    if (options) {
      options.value = isComment ? (<Question>question).comment : (<Question>question).value;
      options.oldValue = oldValue;
      this.onDynamicPanelValueChanged.fire(this, options);
    }
  }
  private deletingEmptyValuesScope = new Scope();
  // A clear made by the survey itself, not by the respondent: Question.clearValue(), clearIfInvisible,
  // clearIncorrectValues, removing a row or a panel. An empty value set while it runs removes the key from
  // the data even with keepEmptyValues on.
  runDeletingEmptyValues<T>(func: () => T): T {
    return this.deletingEmptyValuesScope.run(func);
  }
  // keepEmptyValues: an empty value ("", null, [], {}) set outside a system clear stays in the data.
  // undefined always removes the key: it is what Question.clearValue() assigns.
  isEmptyValueKept(val: any): boolean {
    return val !== undefined && !this.deletingEmptyValuesScope.isActive && !!this.runtimeSettings.keepEmptyValues;
  }
  // An empty value the key kept equals undefined and null (isValueEqual), yet a system clear removes it.
  private isKeptEmptyValueRemoved(name: string, newValue: any): boolean {
    if (!name || !this.runtimeSettings.keepEmptyValues) return false;
    return this.getDataValueCore(this.valuesHash, name) !== undefined && this.isValueEmpyOnSetValue(name, newValue);
  }
  private isValueEmpyOnSetValue(name: string, val: any): boolean {
    if (!this.isValueEmpty(val, false)) return false;
    if (!this.editingObj) {
      // A root container's object is removed only when it has no keys left (with the key on); a question's own
      // object value keeps the rule below. A question whose value name is a container key (allowed at runtime)
      // shares the container's object and gets its rule.
      const isContainerKept = isContainerObjectKept(this, val);
      if (isContainerKept !== undefined && this.isDataScopeKey(name)) return !isContainerKept;
      if (this.isEmptyValueKept(val)) return false;
    }
    if (!this.editingObj || val === null || val === undefined) return true;
    return this.editingObj.getDefaultPropertyValue(name) === val;
  }
  // A nested set of the same name notifies first and clears the key; the outer call then skips its notification
  private pendingValueNotifications: any = {};
  private updateOnSetValue(
    write: IValueWrite,
    newValue: any,
    oldValue: any,
    locNotification: any = false,
    allowNotifyValueChanged: boolean = true
  ) {
    const name = write.name;
    this.updateQuestionValue(name, newValue);
    if (locNotification === true || this.isDisposed || this.isRunningElementsBindings) return;
    if (!write.question && !write.questionName && this.rootDataScope.isCodeWriteQuestionName(name)) {
      write.questionName = name;
    }
    const assignment = this.dataAssignment;
    // One held notification for a name written several times, also again in the pass: the first old value and the
    // value after the pass
    const isHeld = !!assignment && (assignment.isUpdatingQuestions || !!assignment.written.get(name));
    if (!!assignment && !assignment.written.has(name)) {
      assignment.written.set(name, !isHeld ? undefined : () =>
        this.notifyOnSetValue(write, this.getValue(name), oldValue, locNotification, allowNotifyValueChanged, false));
    }
    if (isHeld) {
      this.runConditionOnValuesChanged(this.getWriteChangedKeys(name, newValue, oldValue).conditionKeys, name);
    } else {
      this.notifyOnSetValue(write, newValue, oldValue, locNotification, allowNotifyValueChanged, true);
    }
  }
  private notifyOnSetValue(write: IValueWrite, newValue: any, oldValue: any, locNotification: any,
    allowNotifyValueChanged: boolean, runConditions: boolean): void {
    const name = write.name;
    this.pendingValueNotifications[name] = true;
    if (runConditions) {
      this.checkTriggersAndRunConditions(name, newValue, oldValue, undefined, write);
    } else {
      this.checkTriggers(this.getWriteChangedKeys(name, newValue, oldValue).triggerKeys, false, false, false, name, false, write);
    }
    if (this.pendingValueNotifications[name]) {
      if (allowNotifyValueChanged) {
        this.notifyValueChanged(name, newValue, write.questionName, write);
      }
      if (locNotification !== "text") {
        this.tryGoNextPageAutomatic(name, write);
      }
      delete this.pendingValueNotifications[name];
    }
  }
  private isValueEqual(name: string, newValue: any): boolean {
    if (newValue === "" || newValue === undefined) newValue = null;
    // Compared only: the stored value is read without the copy getValue makes.
    var oldValue = !name ? null : this.getDataValueCore(this.valuesHash, name);
    if (oldValue === "" || oldValue === undefined) oldValue = null;
    if (newValue === null || oldValue === null) return newValue === oldValue;
    return this.isTwoValueEquals(newValue, oldValue);
  }
  protected doOnPageAdded(page: PageModel): void {
    // Named before it is attached: a by-name dataNesting mode nests the page's elements under the name.
    if (!page.name) page.name = this.generateNewName(this.pages, "page");
    page.setSurveyImpl(this);
    this.elementIndex.add(page);
    this.containerContentAdded(page, true);
    this.rootDataScope.elementAdded(page);
    this.updateVisibleIndexes();
    if (!!this.runningPages) return;
    if (!this.isLoadingFromJson) {
      this.updateCurrentPage();
    }
    if (this.canFireAddPage()) {
      var options = { page: page };
      this.onPageAdded.fire(this, options);
    }
  }
  private canFireAddPage(): boolean {
    return !this.isMovingPage;
  }
  protected doOnPageRemoved(page: PageModel): void {
    page.setSurveyImpl(null);
    if (!!this.runningPages) return;
    if (page === this.currentPage) {
      this.updateCurrentPage();
    }
    this.updateVisibleIndexes();
  }
  private generateNewName(elements: Array<any>, baseName: string): string {
    var keys: { [index: string]: any } = {};
    for (var i = 0; i < elements.length; i++) keys[elements[i]["name"]] = true;
    var index = 1;
    while(keys[baseName + index]) index++;
    return baseName + index;
  }
  public getNewGeneratedName(elements: Array<any>, baseName: string): string {
    return this.generateNewName(elements, baseName);
  }
  // Returns true when navigation is scheduled.
  // write: its writer is the question that asks, when the survey must not look it up by name.
  public tryGoNextPageAutomatic(name: string, write?: IValueWrite): boolean {
    if (!!this.isEndLoadingFromJson || !this.autoAdvanceEnabled || !this.currentPage) return false;
    const question = write?.writer || <Question>this.getQuestionByValueName(name);
    if (!question || (!!question && (!question.visible || !question.supportAutoAdvance()))) return false;
    if (!question.validate(false) && !question.supportGoNextPageError()) return false;
    if (!!this.currentSingleElement) return this.tryGoNextSingleElementAutomatic(question);
    var questions = this.getCurrentPageQuestions();
    if (questions.indexOf(question) < 0) return false;
    for (var i = 0; i < questions.length; i++) {
      if (questions[i].hasInput && questions[i].isEmpty()) return false;
    }
    if (this.isLastPage && (this.autoAdvanceEnabled !== true || !this.autoAdvanceAllowComplete)) return false;
    if (!this.validateActivePage(false)) return false;
    const curPage = this.currentPage;
    const goNextPage = () => {
      if (curPage !== this.currentPage) return;
      if (!this.isLastPage) {
        this.nextPage();
      } else {
        this.tryCompleteOrShowPreview();
      }
    };
    surveyTimerFunctions.safeTimeOut(goNextPage, settings.autoAdvanceDelay);
    return true;
  }
  private tryGoNextSingleElementAutomatic(question: Question): boolean {
    const element: any = this.currentSingleElement;
    const questions: Array<Question> = element.isPanel ? element.visibleQuestions : [element];
    // The value's first holder may be off screen: a shared valueName, or a nested inputPerPage step.
    const isOnScreen = (q: Question) => questions.indexOf(q) > -1 || q === element.singleInputQuestion;
    const holders = this.rootDataScope.getQuestionsSharingValue(question);
    if (!holders.some(isOnScreen)) return false;
    // A question as the element has no empty check: multipletext and inputPerPage decide through supportAutoAdvance.
    if (element.isPanel) {
      for (let i = 0; i < questions.length; i++) {
        if (questions[i].hasInput && questions[i].isEmpty()) return false;
      }
    }
    if (this.isLastElement && !this.autoAdvanceAllowComplete) return false;
    const input = element.singleInputQuestion;
    const goNextQuestion = () => {
      if (element !== this.currentSingleElement || input !== element.singleInputQuestion) return;
      if (!this.isLastElement) {
        this.performNext();
      } else {
        if (this.autoAdvanceAllowComplete) {
          this.tryCompleteOrShowPreview();
        }
      }
    };
    surveyTimerFunctions.safeTimeOut(goNextQuestion, settings.autoAdvanceDelay);
    return true;
  }
  private tryCompleteOrShowPreview(): void {
    if (this.showPreviewBeforeComplete) {
      this.showPreview();
    } else {
      this.tryComplete();
    }
  }
  /**
   * Returns a comment value from a question with a specified `name`.
   * @param name A question name.
   * @returns A comment.
   * @see setComment
   */
  public getComment(name: string): string {
    const res = this.getValue(Helpers.getCommentKey(name));
    return res || "";
  }
  /**
   * Sets a comment value to a question with a specified `name`.
   * @param name A question name.
   * @param newValue A new comment value.
   * @param locNotification For internal use.
   * @see getComment
   */
  public setComment(name: string, newValue: string, locNotification: boolean | "text" = false): void {
    if (!newValue) newValue = "";
    if (this.isTwoValueEquals(newValue, this.getComment(name))) return;
    const commentName = Helpers.getCommentKey(name);
    newValue = this.questionOnValueChanging(commentName, newValue, name);
    const oldValue = this.getComment(name);
    locNotification = this.getLocNotification(locNotification, newValue, oldValue);
    if (this.isValueEmpty(newValue)) {
      this.deleteDataValueCore(this.valuesHash, commentName);
    } else {
      this.setDataValueCore(this.valuesHash, commentName, newValue);
    }
    var questions = this.getQuestionsByValueName(name);
    if (!!questions) {
      for (var i: number = 0; i < questions.length; i++) {
        questions[i].updateCommentFromSurvey(newValue);
        this.validateQuestionOnValueChanged(questions[i]);
      }
    }
    if (!locNotification) {
      // The changed data key is the comment key; the main name is passed as related
      this.checkTriggersAndRunConditions(commentName, newValue, oldValue, name);
    }
    if (locNotification !== "text") {
      this.tryGoNextPageAutomatic(name);
    }
    var question = this.getQuestionByValueName(name);
    if (question) {
      this.fireOnValueChanged(commentName, newValue, question);
    }
  }
  /**
   * Deletes an answer from survey results.
   * @param {string} name An object property that stores the answer to delete. Pass a question's [`valueName`](https://surveyjs.io/form-library/documentation/api-reference/question#valueName) or [`name`](https://surveyjs.io/form-library/documentation/api-reference/question#name).
   */
  public clearValue(name: string): void {
    this.runDeletingEmptyValues((): void => {
      this.setValue(name, null);
      this.setComment(name, null);
    });
  }
  /**
   * Specifies whether to remove disabled choices from the value in [Dropdown](https://surveyjs.io/form-library/documentation/api-reference/dropdown-menu-model), [Checkboxes](https://surveyjs.io/form-library/documentation/api-reference/checkbox-question-model), and [Radio Button Group](https://surveyjs.io/form-library/documentation/api-reference/radio-button-question-model) questions.
   *
   * Default value: `false`
   *
   * > This property cannot be specified in the survey JSON schema. Use dot notation to specify it.
   * @since 2.0.0
   */
  @property({ defaultValue: false }) clearDisabledChoices: boolean;
  /**
   * @deprecated Use the [`clearDisabledChoices`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#clearDisabledChoices) property instead.
   * @hidden
   */
  public get clearValueOnDisableItems(): boolean {
    return this.clearDisabledChoices;
  }
  public set clearValueOnDisableItems(val: boolean) {
    this.clearDisabledChoices = val;
  }
  getQuestionClearIfInvisible(questionClearIf: string): string {
    if (this.isShowingPreview || this.runningPages) return "none";
    if (questionClearIf !== "default") return questionClearIf;
    return this.clearInvisibleValues;
  }
  questionVisibilityChanged(question: Question, newValue: boolean, resetIndexes: boolean): void {
    this.visibilityChangeCount++;
    if (!newValue) {
      this.notifyElementHiddenOnComplete();
    }
    if (resetIndexes) {
      this.updateVisibleIndexes(question.page);
    }
    if (!newValue && !this.isRunningConditionsOnComplete) {
      this.changeCurrentSingleElementOnVisibilityChanged();
    }
    this.onQuestionVisibleChanged.fire(this, {
      question: question,
      name: question.name,
      visible: newValue,
    });
  }
  pageVisibilityChanged(page: PageModel, newValue: boolean) {
    if (this.isLoadingFromJson) return;
    this.visibilityChangeCount++;
    if (!newValue) {
      this.notifyElementHiddenOnComplete();
    }
    // A completed survey keeps the page and element it completed on, also when the completion clean-up hides them.
    const canNavigate = !this.isRunningConditionsOnComplete;
    if (canNavigate && (newValue && !this.currentPage || page === this.currentPage)) {
      this.updateCurrentPage();
    }
    this.updateVisibleIndexes();
    if (!newValue && canNavigate) {
      this.changeCurrentSingleElementOnVisibilityChanged();
    }
    const el: any = this.currentSingleElement;
    const curPage = this.currentPage;
    if (canNavigate && !!el && !!curPage && el.page !== curPage) {
      this.currentSingleElement = curPage.getFirstVisibleElement();
    }
    this.onPageVisibleChanged.fire(this, {
      page: page,
      visible: newValue,
    });
    this.onPagesVisibleChangedCallback && this.onPagesVisibleChangedCallback();
  }
  panelVisibilityChanged(panel: PanelModel, newValue: boolean) {
    this.visibilityChangeCount++;
    if (!newValue) {
      this.notifyElementHiddenOnComplete();
    }
    if (!!panel.page) {
      this.updateVisibleIndexes(panel.page);
      if (!newValue && !this.isRunningConditionsOnComplete) {
        this.changeCurrentSingleElementOnVisibilityChanged();
      }
    }
    this.onPanelVisibleChanged.fire(this, { panel: panel, visible: newValue });
  }
  questionCreated(question: Question): any {
    this.onQuestionCreated.fire(this, { question: question });
  }
  // By isPanel, as the container decides between panelAdded and questionAdded. A page is a panel only once it has
  // a parent.
  ensureElementName(element: IElement): void {
    if (!!element.name) return;
    element.name = element.isPanel
      ? this.generateNewName(this.getAllPanels(false, true), "panel")
      : this.generateNewName(this.getAllQuestions(false, true), "question");
  }
  questionAdded(question: Question, index: number, parentPanel: any, rootPanel: any): void {
    this.ensureElementName(question);
    if (!!(<Question>question).page) {
      this.elementIndex.add(question);
    }
    this.rootDataScope.elementAdded(question);
    this.questionTriggersChanged();
    if (!this.isLoadingFromJson) {
      if (!this.currentPage) {
        this.updateCurrentPage();
      }
      this.updateVisibleIndexes(question.page);
      this.setCalculatedWidthModeUpdater();
    }
    if (this.canFireAddElement()) {
      this.onQuestionAdded.fire(this, {
        question: question,
        name: question.name,
        index: index,
        parent: parentPanel,
        page: rootPanel,
        parentPanel: parentPanel,
        rootPanel: rootPanel,
      });
    }
  }
  private canFireAddElement(): boolean {
    return !this.isMovingQuestion;
  }
  questionRemoved(question: Question): void {
    this.dropRemovedQuestionsWithPendingWrites();
    this.elementIndex.remove(question);
    this.rootDataScope.elementRemoved([question]);
    this.questionTriggersChanged();
    this.updateVisibleIndexes(question.page);
    this.onQuestionRemoved.fire(this, {
      question: question,
      name: question.name,
    });
  }
  questionRenamed(
    question: IQuestion,
    oldName: string,
    oldValueName: string
  ): any {
    // Taken out and added again (the index knows the names it holds the question under): a question it does not
    // hold yet (one inside a dynamic panel) is added, and the question goes after the others of its name, as released.
    this.elementIndex.remove(question);
    this.elementIndex.add(question);
    this.rootDataScope.questionRenamed(<Question>question);
  }
  // A name set while the JSON loads sends no notification, so a panel reports at its load end too. Only an element
  // the index holds moves: a panel of a dynamic panel's template is not added by its rename.
  elementRenamed(element: ISurveyElement): void {
    this.elementIndex.renamed(element);
    if (!(<any>element).isQuestion) {
      this.rootDataScope.panelRenamed(<PanelModelBase><any>element);
    }
  }
  // Which elements enter elementIndex is the survey's decision, made in the helpers below and the callbacks
  // that call them: survey.pages, the panels getAllPanels() returns, the questions questionAdded reports with a
  // page, the questions of a panel panelAdded reports (with a page or not), and any question questionRenamed
  // reports. It is asked by name only: the root data scope walks the pages for its keys.

  // The panels and questions inside a panel or a page. Also while the survey loads: a panel or a page removed
  // and added back during a load sends no notification for its content. add() skips an element already held.
  private containerContentAdded(container: PanelModelBase, addPanels: boolean): void {
    if (addPanels) {
      this.innerPanelsAdded(container);
    }
    container.questions.forEach(q => this.elementIndex.add(q));
  }
  private innerPanelsAdded(container: PanelModelBase): void {
    const panels: Array<IPanel> = [];
    container.addPanelsIntoList(panels);
    panels.forEach(panel => this.elementIndex.add(panel));
  }
  // The container and every element inside it leave the index; they are returned for the root data scope.
  private containerRemovedFromIndex(container: PanelModelBase): Array<IElement> {
    const inside = getElementsInside(<IElement><any>container);
    inside.forEach(el => this.elementIndex.remove(el));
    return inside;
  }
  panelAdded(panel: PanelModel, index: number, parentPanel: any, rootPanel: any): void {
    this.ensureElementName(panel);
    // As for a question, a panel without a page (in a dynamic panel's template or panels) is not added, the way
    // getAllPanels() does not return it. The questions inside are added either way, as released.
    const hasPage = !!panel.page;
    if (hasPage) {
      this.elementIndex.add(panel);
    }
    this.containerContentAdded(<PanelModelBase>(<any>panel), hasPage);
    this.rootDataScope.elementAdded(panel);
    this.questionTriggersChanged();
    this.updateVisibleIndexes(panel.page);
    if (this.canFireAddElement()) {
      this.onPanelAdded.fire(this, {
        panel: panel,
        name: panel.name,
        index: index,
        parent: parentPanel,
        page: rootPanel,
        parentPanel: parentPanel,
        rootPanel: rootPanel,
      });
    }
  }
  panelRemoved(panel: PanelModel): void {
    this.rootDataScope.elementRemoved(this.containerRemovedFromIndex(<PanelModelBase>(<any>panel)));
    this.dropRemovedQuestionsWithPendingWrites();
    this.questionTriggersChanged();
    this.updateVisibleIndexes(panel.page);
    this.onPanelRemoved.fire(this, { panel: panel, name: panel.name });
  }
  validateQuestion(question: Question, errors: Array<SurveyError>, fireCallback: boolean): void {
    if (!this.onValidateQuestion.isEmpty) {
      var options = {
        name: question.name,
        question: question,
        value: question.value,
        errors: errors,
        error: <any>null,
      };
      this.onValidateQuestion.fire(this, options);
      if (options.error) {
        errors.push(new CustomError(options.error, this));
      }
    }
    if (fireCallback) {
      this.beforeSettingQuestionErrors(question, errors);
    }
  }
  validatePanel(panel: PanelModel, errors: Array<SurveyError>, fireCallback: boolean): void {
    if (panel.isPanel && !this.onValidatePanel.isEmpty) {
      const options = {
        name: panel.name,
        panel: panel,
        error: <any>null,
        errors: errors
      };
      this.onValidatePanel.fire(this, options);
      if (options.error) {
        errors.push(new CustomError(options.error, this));
      }
    }
    if (fireCallback) {
      this.makeRequiredErrorsInvisible(errors);
    }
  }
  processHtml(html: string, reason?: string): string {
    if (!reason) reason = "";
    var options = { html: html, reason: reason };
    this.onProcessHtml.fire(this, options);
    return this.processText(options.html, true);
  }
  public getValueGetterContext(): IValueGetterContext {
    return new SurveyValueGetterContext(this, this.valuesHash, this.variablesHash, this.valuesKeyIndex,
      (name: string): Base => this.findOwnPageOrPanel(name));
  }
  // A property path's first name ({panel1.isVisible}): a page, else a panel, letter case ignored. In a nesting mode
  // one of the survey's own: the path is a property path, not a path of names.
  private findOwnPageOrPanel(name: string): Base {
    if (!isNameScopeMode(this)) {
      return this.elementIndex.find(name, isPageKind, true, false) || this.elementIndex.find(name, isPanelKind, true, false);
    }
    return this.ownNameScope.findOwnElement(name, isPageKind, true, false) || this.ownNameScope.findOwnElement(name, isPanelKind, true, false);
  }
  // The stored data alone: no question, variable or calculated value answers a name, so a key that
  // holds an empty value is found and a missing key is not. The hasValue('name') expression function reads it.
  public getDataValueGetterContext(): IValueGetterContext {
    return createDataContext(this.valuesHash, this.valuesKeyIndex);
  }
  processText(text: string, returnDisplayValue: boolean, context?: any): string {
    return this.processTextEx({ text: text, returnDisplayValue: returnDisplayValue, doEncoding: false, context: context }).text;
  }
  processTextEx(params: ITextProcessorProp): ITextProcessorResult {
    if (params.doEncoding === undefined) {
      params.doEncoding = settings.web.encodeUrlParams;
    }
    if (params.runAtDesign || !this.isDesignMode) {
      return this.textPreProcessor.processTextEx(params);
    }
    return { text: params.text, hasAllValuesOnLastRun: false };
  }
  private textPreProcessorValue: TextContextProcessor;
  private get textPreProcessor(): TextContextProcessor {
    if (!this.textPreProcessorValue) {
      this.textPreProcessorValue = new TextContextProcessor(this);
      this.textPreProcessorValue.onProcess = (textValue: TextPreProcessorValue) => {
        this.getProcessedTextValue(textValue);
      };
    }
    return this.textPreProcessorValue;
  }
  getSurveyMarkdownHtml(element: Question | PanelModel | PageModel | SurveyModel, text: string, name: string, item: any): string {
    const options: TextMarkdownEvent = {
      element: element,
      text: text,
      name: name,
      item: item,
      html: null
    };
    this.onTextMarkdown.fire(this, options);
    return options.html;
  }
  public getCorrectedAnswerCount(): number {
    return this.getCorrectAnswerCount();
  }
  /**
   * Returns the number of correct answers in a quiz.
   *
   * For more information about quizzes, refer to the following tutorial: [Create a Quiz](https://surveyjs.io/form-library/documentation/design-survey/create-a-quiz).
   * @returns The number of correct answers in a quiz.
   * @see getQuizQuestionCount
   * @see getIncorrectAnswerCount
   */
  public getCorrectAnswerCount(): number {
    return this.getCorrectedAnswerCountCore(true);
  }
  /**
   * Returns the number of quiz questions. A question counts if it is visible, has an input field, and specifies [`correctAnswer`](https://surveyjs.io/form-library/documentation/api-reference/checkbox-question-model#correctAnswer).
   *
   * This number may be different from `getQuizQuestions().length` because certain question types (for instance, matrix-like types) include more than one question.
   *
   * For more information about quizzes, refer to the following tutorial: [Create a Quiz](https://surveyjs.io/form-library/documentation/design-survey/create-a-quiz).
   * @returns The number of quiz questions.
   * @see getQuizQuestions
   */
  public getQuizQuestionCount(): number {
    var questions = this.getQuizQuestions();
    var res = 0;
    for (var i = 0; i < questions.length; i++) {
      res += (<Question>questions[i]).quizQuestionCount;
    }
    return res;
  }
  public getInCorrectedAnswerCount(): number {
    return this.getIncorrectAnswerCount();
  }
  public getInCorrectAnswerCount(): number {
    return this.getIncorrectAnswerCount();
  }
  /**
   * Returns the number of incorrect answers in a quiz.
   *
   * For more information about quizzes, refer to the following tutorial: [Create a Quiz](https://surveyjs.io/form-library/documentation/design-survey/create-a-quiz).
   * @returns The number of incorrect answers in a quiz.
   * @see getCorrectAnswerCount
   */
  public getIncorrectAnswerCount(): number {
    return this.getCorrectedAnswerCountCore(false);
  }
  onCorrectQuestionAnswer(question: IQuestion, options: any): void {
    if (this.onIsAnswerCorrect.isEmpty) return;
    options.question = question;
    this.onIsAnswerCorrect.fire(this, options);
  }
  private getCorrectedAnswerCountCore(isCorrect: boolean): number {
    var questions = this.getQuizQuestions();
    var counter = 0;
    for (let i = 0; i < questions.length; i++) {
      const q = <Question>questions[i];
      const correctCount = q.correctAnswerCount;
      if (isCorrect) {
        counter += correctCount;
      } else {
        counter += q.quizQuestionCount - correctCount;
      }
    }
    return counter;
  }
  getCorrectedAnswers(): number {
    return this.getCorrectedAnswerCount();
  }
  getInCorrectedAnswers(): number {
    return this.getInCorrectedAnswerCount();
  }
  /**
   * @deprecated Use the [`showTimer`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#showTimer) and [`timerLocation`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#timerLocation) properties instead.
   * @hidden
   */
  public get showTimerPanel(): string {
    if (!this.showTimer) return "none";
    return this.timerLocation;
  }
  public set showTimerPanel(val: string) {
    this.showTimer = val !== "none";
    if (this.showTimer) {
      this.timerLocation = val;
    }
  }
  /**
   * Specifies the timer's visibility. Applies only to [quiz surveys](https://surveyjs.io/form-library/documentation/design-survey-create-a-quiz).
   *
   * Default value: `false`
   *
   * If you set this property to `true`, the timer starts automatically when the survey begins. To specify time limits, use the [`timeLimit`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#timeLimit) and [`timeLimitPerPage`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#timeLimitPerPage) properties.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/make-quiz-javascript/ (linkStyle))
   *
   * The timer displays information about time spent on an individual page and the entire survey. If you want to display only the page timer or the survey timer, set the [`timerInfoMode`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#timerInfoMode) property to `"page"` or `"survey"`.
   *
   * You can enable the timer without displaying it. In this case, you need to specify the required time limits and use the [`startTimer()`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#startTimer) and [`stopTimer()`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#stopTimer) methods to control the timer.
   * @see timerLocation
   * @see timeSpent
   * @see onTimerTick
   */
  @property() showTimer: boolean;
  /**
   * Specifies the timer's position relative to the survey. Applies only if the [`showTimer`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#showTimer) property is set to `true`.
   *
   * Possible values:
   *
   * - `"top"` (default) - Displays the timer at the top of the survey.
   * - `"bottom"` - Displays the timer at the bottom of the survey.
   * @see onTimerTick
   */
  @property() timerLocation: string;
  public get isTimerPanelShowingOnTop(): boolean {
    return this.showTimer && this.timerLocation === "top";
  }
  public get isTimerPanelShowingOnBottom(): boolean {
    return this.showTimer && this.timerLocation === "bottom";
  }
  /**
   * Specifies whether the timer panel displays timers for the current page, the entire survey, or both. Applies only if the timer panel is [visible](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#showTimer).
   *
   * Possible values:
   *
   * - `"survey"` - Displays only the survey timer.
   * - `"page"` - Displays only the page timer.
   * - `"combined"` (default) - Displays both the survey and page timers.
   * @see timeSpent
   * @see onTimerTick
   * @see startTimer
   * @see stopTimer
   */
  public get timerInfoMode(): string {
    return this.getTimerInfoVal(this.getPropertyValue("timerInfoMode"));
  }
  public set timerInfoMode(val: string) {
    this.setPropertyValue("timerInfoMode", val);
  }
  private getTimerInfoVal(val: string): string {
    return val === "all" ? "combined" : val;
  }
  /**
   * @deprecated Use the [`timerInfoMode`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#timerInfoMode) property instead.
   * @hidden
   */
  public get showTimerPanelMode(): string {
    const res = this.timerInfoMode;
    return res === "combined" ? "all" : res;
  }
  public set showTimerPanelMode(val: string) {
    this.timerInfoMode = this.getTimerInfoVal(val);
  }
  /**
   * Enables the grid layout, which structures form elements using a column-based system.
   *
   * Default value: `false`
   *
   * Specify the [`gridLayoutColumns`](https://surveyjs.io/form-library/documentation/api-reference/page-model#gridLayoutColumns) property for pages and panels to configure layout columns. Set the [`colSpan`](https://surveyjs.io/form-library/documentation/api-reference/question#colSpan) property for an individual question or panel to adjust how many columns this survey element spans.
   */
  @property({
    onSet: (newValue: boolean, target: SurveyModel) => {
      target.updateGridColumns();
    }
  }) gridLayoutEnabled: boolean;
  public updateGridColumns(): void {
    this.pages.forEach(page => page.updateGridColumns());
  }
  /**
    * Specifies how to calculate the survey width.
    *
    * Possible values:
    *
    * - `"static"` - A survey has a [fixed width](#width).
    * - `"responsive"` - A survey occupies all available horizontal space and stretches or shrinks horizontally to fit in the screen size.
    * - `"auto"` (default) - Survey width depends on a question type and corresponds to the `"static"` or `"responsive"` mode.
  */
  // `custom/precise` - The survey width is specified by the width property. // in-future
  @property() widthMode: string;
  private calculatedWidthModeUpdater: ComputedUpdater;
  public setCalculatedWidthModeUpdater(): void {
    if (this.isLoadingFromJson) return;
    if (this.calculatedWidthModeUpdater)this.calculatedWidthModeUpdater.dispose();
    this.calculatedWidthModeUpdater = new ComputedUpdater(() => this.calculateWidthMode());
    this.calculatedWidthMode = <any>this.calculatedWidthModeUpdater;
  }
  @property() calculatedWidthMode: string;
  public calculateWidthMode(): string {
    if (this.widthMode == "auto") {
      let isResponsive = false;
      if (!this.isSingleVisibleInput) {
        this.pages.forEach((page) => {
          if (page.needResponsiveWidth())
            isResponsive = true;
        });
      }
      return isResponsive ? "responsive" : "static";
    }
    return this.widthMode;
  }
  /**
   * A survey width in CSS values.
   *
   * Default value: `undefined` (the survey inherits the width from its container)
   * @see onResize
   */
  @property() width: string;
  public get renderedWidth(): string {
    const isStaticWidth = this.getPropertyValue("calculatedWidthMode") == "static";
    let width: any = this.getPropertyValue("width");
    if (this.isScaled && this.responsiveStartWidth > 1) {
      let initialWidth = this.responsiveStartWidth;
      try {
        width = width || this.staticStartWidth;
        initialWidth = !isNaN(width) ? width : parseFloat(width.toString().replace("px", ""));
      } catch(e) { }
      return (isStaticWidth ? initialWidth : this.responsiveStartWidth) * this.widthScale / 100 + "px";
    }
    if (width && !isNaN(width)) width = width + "px";
    return isStaticWidth && width || undefined;
  }
  @property({
    defaultValue: 100, onSet(val: number, target: SurveyModel, prevVal: number) {
      target.pages.forEach(p => p.updateRootStyle());
    },
  }) widthScale: number;
  @property() staticStartWidth: number;
  public setStaticStartWidth(width: number): void {
    this.staticStartWidth = width;
  }
  @property() responsiveStartWidth: number;
  public setResponsiveStartWidth(width: number): void {
    this.responsiveStartWidth = width;
  }
  get isScaled(): boolean {
    return Math.abs(this.widthScale - 100) > 0.001;
  }
  public get timerInfo(): { spent: number, limit?: number } {
    return this.getTimerInfo();
  }
  public get timerClock(): { majorText: string, minorText?: string } {
    let major: string;
    let minor: string;
    if (!!this.currentPage) {
      let { spent, limit, minorSpent, minorLimit } = this.getTimerInfo();
      if (limit > 0) major = this.getDisplayClockTime(limit - spent);
      else { major = this.getDisplayClockTime(spent); }
      if (minorSpent !== undefined) {
        if (minorLimit > 0) {
          minor = this.getDisplayClockTime(minorLimit - minorSpent);
        } else {
          minor = this.getDisplayClockTime(minorSpent);
        }
      }
    }
    return { majorText: major, minorText: minor };
  }
  public get timerInfoText(): string {
    const options: TimerPanelInfoTextEvent = { text: this.getTimerInfoText() };
    this.onTimerPanelInfoText.fire(this, options);
    var loc = new LocalizableString(this, true);
    loc.text = options.text;
    return loc.textOrHtml;
  }
  private getTimerInfo(): { spent: number, limit?: number, minorSpent?: number, minorLimit?: number } {
    let page = this.currentPage;
    if (!page) return { spent: 0, limit: 0 };
    let pageSpent = page.timeSpent;
    let surveySpent = this.timeSpent;
    let pageLimitSec = page.getMaxTimeToFinish();
    let surveyLimit = this.timeLimit;
    if (this.timerInfoMode == "page") {
      return { spent: pageSpent, limit: pageLimitSec };
    }
    if (this.timerInfoMode == "survey") {
      return { spent: surveySpent, limit: surveyLimit };
    } else {
      if (pageLimitSec > 0 && surveyLimit > 0) {
        return { spent: pageSpent, limit: pageLimitSec, minorSpent: surveySpent, minorLimit: surveyLimit };
      } else if (pageLimitSec > 0) {
        return { spent: pageSpent, limit: pageLimitSec, minorSpent: surveySpent };
      } else if (surveyLimit > 0) {
        return { spent: surveySpent, limit: surveyLimit, minorSpent: pageSpent };
      } else {
        return { spent: pageSpent, minorSpent: surveySpent };
      }
    }
  }
  private getTimerInfoText() {
    var page = this.currentPage;
    if (!page) return "";
    var pageSpent = this.getDisplayTime(page.timeSpent);
    var surveySpent = this.getDisplayTime(this.timeSpent);
    var pageLimitSec = page.getMaxTimeToFinish();
    var pageLimit = this.getDisplayTime(pageLimitSec);
    var surveyLimit = this.getDisplayTime(this.timeLimit);
    if (this.timerInfoMode == "page")
      return this.getTimerInfoPageText(page, pageSpent, pageLimit);
    if (this.timerInfoMode == "survey")
      return this.getTimerInfoSurveyText(surveySpent, surveyLimit);
    if (this.timerInfoMode == "combined") {
      if (pageLimitSec <= 0 && this.timeLimit <= 0) {
        return this.getLocalizationFormatString("timerSpentAll",
          pageSpent,
          surveySpent
        );
      }
      if (pageLimitSec > 0 && this.timeLimit > 0) {
        return this.getLocalizationFormatString("timerLimitAll",
          pageSpent,
          pageLimit,
          surveySpent,
          surveyLimit
        );
      }
      let pageText = this.getTimerInfoPageText(page, pageSpent, pageLimit);
      let surveyText = this.getTimerInfoSurveyText(surveySpent, surveyLimit);
      return pageText + " " + surveyText;
    }
    return "";
  }
  private getTimerInfoPageText(
    page: PageModel,
    pageSpent: string,
    pageLimit: string
  ): string {
    return !!page && page.getMaxTimeToFinish() > 0
      ? this.getLocalizationFormatString("timerLimitPage", pageSpent, pageLimit)
      : this.getLocalizationFormatString("timerSpentPage", pageSpent, pageLimit);
  }
  private getTimerInfoSurveyText(
    surveySpent: string,
    surveyLimit: string
  ): string {
    const strName = this.timeLimit > 0 ? "timerLimitSurvey" : "timerSpentSurvey";
    return this.getLocalizationFormatString(strName, surveySpent, surveyLimit);
  }
  private getDisplayClockTime(val: number): string {
    if (val < 0) {
      val = 0;
    }
    const min: number = Math.floor(val / 60);
    const sec: number = val % 60;
    let secStr = sec.toString();
    if (sec < 10) {
      secStr = "0" + secStr;
    }
    return `${min}:${secStr}`;
  }
  private getDisplayTime(val: number): string {
    const min: number = Math.floor(val / 60);
    const sec: number = val % 60;
    let res: string = "";
    if (min > 0) {
      res += min + " " + this.getLocalizationString("timerMin");
    }
    if (res && sec == 0) return res;
    if (res) res += " ";
    return res + sec + " " + this.getLocalizationString("timerSec");
  }
  private timerModelValue: SurveyTimerModel;
  public get timerModel(): SurveyTimerModel {
    if (!this.timerModelValue) {
      this.timerModelValue = new SurveyTimerModel(this);
      this.timerModelValue.onTimerTick = (page: PageModel): void => {
        this.doTimer(page);
      };
    }
    return this.timerModelValue;
  }
  /**
   * Starts a timer that calculates how many seconds a respondent has spent on the survey. Applies only to [quiz surveys](https://surveyjs.io/form-library/documentation/design-survey-create-a-quiz).
   * @see stopTimer
   * @see timeLimit
   * @see timeLimitPerPage
   * @see timeSpent
   * @see onTimerTick
   */
  public startTimer() {
    if (this.isEditMode) {
      this.timerModel.start();
    }
  }
  startTimerFromUI() {
    if (this.showTimer && this.state === "running") {
      this.startTimer();
    }
  }
  /**
   * Stops the timer. Applies only to [quiz surveys](https://surveyjs.io/form-library/documentation/design-survey-create-a-quiz).
   * @see startTimer
   * @see timeLimit
   * @see timeLimitPerPage
   * @see timeSpent
   * @see onTimerTick
   */
  public stopTimer(): void {
    this.timerModel.stop();
  }
  /**
   * A time period that a respondent has spent on the survey so far; measured in seconds. Applies only to [quiz surveys](https://surveyjs.io/form-library/documentation/design-survey-create-a-quiz).
   *
   * Assign a number to this property if you need to start the quiz timer from a specific time (for instance, if you want to continue an interrupted quiz).
   *
   * You can also find out how many seconds a respondent has spent on an individual survey page. To do this, use the [`timeSpent`](https://surveyjs.io/form-library/documentation/api-reference/page-model#timeSpent) property of a [`PageModel`](https://surveyjs.io/form-library/documentation/api-reference/page-model) object.
   * @see timeLimit
   * @see timeLimitPerPage
   * @see startTimer
   */
  public get timeSpent(): number { return this.timerModel.spent; }
  public set timeSpent(val: number) { this.timerModel.spent = val; }
  /**
   * A time period that a respondent has to complete the survey; measured in seconds. Applies only to [quiz surveys](https://surveyjs.io/form-library/documentation/design-survey-create-a-quiz).
   *
   * Default value: 0 (time is unlimited)
   *
   * [View Demo](https://surveyjs.io/form-library/examples/make-quiz-javascript/ (linkStyle))
   * @see timeLimitPerPage
   * @see startTimer
   * @see timeSpent
   */
  @property({ defaultValue: 0 }) timeLimit: number;
  /**
   * @deprecated Use the [`timeLimit`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#timeLimit) property instead.
   * @hidden
   */
  public get maxTimeToFinish(): number {
    return this.timeLimit;
  }
  public set maxTimeToFinish(val: number) {
    this.timeLimit = val;
  }
  /**
   * A time period that a respondent has to complete each survey page; measured in seconds. Applies only to [quiz surveys](https://surveyjs.io/form-library/documentation/design-survey-create-a-quiz).
   *
   * Default value: 0 (time is unlimited)
   *
   * You can also use `PageModel`'s [`timeLimit`](https://surveyjs.io/form-library/documentation/api-reference/page-model#timeLimit) property to specify a time period for an individual survey page.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/make-quiz-javascript/ (linkStyle))
   * @see timeLimit
   * @see startTimer
   * @see timeSpent
   */
  @property({ defaultValue: 0 }) timeLimitPerPage: number;
  /**
   * @deprecated Use the [`timeLimitPerPage`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#timeLimitPerPage) property instead.
   * @hidden
   */
  public get maxTimeToFinishPage(): number {
    return this.timeLimitPerPage;
  }
  public set maxTimeToFinishPage(val: number) {
    this.timeLimitPerPage = val;
  }
  private doTimer(page: PageModel): void {
    this.onTimerTick.fire(this, {});
    if (this.timeLimit > 0 && this.timeLimit <= this.timeSpent) {
      this.timeSpent = this.timeLimit;
      this.tryComplete();
    }
    if (page) {
      var pageLimit = page.getMaxTimeToFinish();
      if (pageLimit > 0 && pageLimit == page.timeSpent) {
        if (this.isLastPage) {
          this.tryComplete();
        } else {
          this.nextPage();
        }
      }
    }
  }
  public get inSurvey(): boolean {
    return true;
  }
  //ISurveyImplementor
  getSurveyData(): ISurveyData {
    return this;
  }
  getSurvey(): ISurvey {
    return this;
  }
  getTextProcessor(): ITextProcessor {
    return this;
  }
  //ISurveyTriggerOwner
  getObjects(pages: string[], questions: string[]): any[] {
    var result: any[] = [];
    Array.prototype.push.apply(result, this.getPagesByNames(pages));
    Array.prototype.push.apply(result, this.getQuestionsByNames(questions));
    return result;
  }
  setTriggerValue(name: string, value: any, isVariable: boolean): void {
    if (!name) return;
    if (isVariable) {
      this.setVariable(name, value);
    } else {
      this.valueFromTriggerScope.run(() => {
        const info = new ValueGetter().getValueInfo({ name: name, context: this.getValueGetterContext(), createObjects: true });
        if (info.isFound && info.question) {
          info.question.value = value;
        } else {
          if (name.indexOf(".") < 0) {
            this.setValue(name, value);
          }
        }
      });
    }
  }
  copyTriggerValue(name: string, fromName: string, copyDisplayValue: boolean): void {
    if (!name || !fromName) return;
    const valueInfo = new ValueGetter().getValueInfo({ name: fromName, context: this.getValueGetterContext(), createObjects: true,
      isText: copyDisplayValue, isDisplayValue: copyDisplayValue });
    if (valueInfo.isFound) {
      this.setTriggerValue(name, Helpers.getUnbindValue(valueInfo.value), false);
    }
  }
  triggerExecuted(trigger: Trigger): void {
    this.onTriggerExecuted.fire(this, { trigger: trigger });
  }
  private valueFromTriggerScope = new Scope();
  public get isSettingValueFromTrigger(): boolean { return this.valueFromTriggerScope.isActive; }
  private focusingQuestionInfo: any;
  private isMovingQuestion: boolean;
  public startMovingQuestion(): void {
    this.isMovingQuestion = true;
  }
  public stopMovingQuestion(): void {
    this.isMovingQuestion = false;
  }
  get isQuestionDragging(): boolean { return this.isMovingQuestion; }

  private isMovingPage: boolean = false;
  public startMovingPage(): void {
    this.isMovingPage = true;
  }
  public stopMovingPage(): void {
    this.isMovingPage = false;
  }

  public needRenderIcons = true;

  private skippedPages: Array<{ from: any, to: any }> = [];

  /**
   * Focuses a question with a specified name. Switches the current page if needed.
   * @param name A question name.
   * @returns `false` if the survey does not contain a question with the specified name or this question is hidden; otherwise, `true`.
   * @see focusFirstQuestion
   * @see autoFocusFirstQuestion
   */
  public focusQuestion(name: string): boolean {
    return this.focusQuestionByInstance(this.getQuestionByName(name, true));
  }
  focusQuestionByInstance(question: Question, onError: boolean = false): boolean {
    // A hidden page cannot become current, so a question there would never be focused and its pending
    // focus would block later focus calls for this question
    if (!question || !question.page || !question.isVisibleWithParents) return false;
    const oldQuestion = this.focusingQuestionInfo?.question;
    if (oldQuestion === question) return false;
    this.focusingQuestionInfo = { question: question, onError: onError };
    const curElement = this.currentSingleElement;
    this.skippedPages.push({ from: curElement || this.currentPage, to: curElement ? question : question.page });
    const isNeedWaitForPageRendered = this.activePage !== question.page && !question.page.isStartPage;
    if (isNeedWaitForPageRendered) {
      this.currentPage = <PageModel>question.page;
    }
    if (this.isSingleVisibleQuestion && !this.isDesignMode) {
      this.currentSingleElement = question;
    }
    if (!isNeedWaitForPageRendered) {
      this.focusQuestionInfo();
    }
    return true;
  }
  private focusQuestionInfo(): void {
    const question = this.focusingQuestionInfo?.question;
    if (!!question && !question.isDisposed) {
      question.focus(this.focusingQuestionInfo.onError);
    }
    this.focusingQuestionInfo = undefined;
  }

  public questionEditFinishCallback(question: Question, event: any): void {
    const enterKeyAction = this.enterKeyAction || settings.enterKeyAction;
    if (enterKeyAction == "loseFocus") event.target.blur();
    if (enterKeyAction == "moveToNextEditor") {
      const allQuestions = this.currentPage.questions;
      const questionIndex = allQuestions.indexOf(question);
      if (questionIndex > -1 && questionIndex < allQuestions.length - 1) {
        allQuestions[questionIndex + 1].focus();
      } else {
        event.target.blur();
      }
    }
  }
  private elementWrapperComponentNameCore(componentName: string, element: any, wrapperName: string, reason?: string, item?: ItemValue): string {
    if (this.onElementWrapperComponentName.isEmpty) return componentName;
    const options = { componentName: componentName, element: element, wrapperName: wrapperName, reason: reason, item: item };
    this.onElementWrapperComponentName.fire(this, options);
    return options.componentName;
  }
  private elementWrapperDataCore(data: any, element: any, wrapperName: string, reason?: string, item?: ItemValue): any {
    if (this.onElementWrapperComponentData.isEmpty) return data;
    const options = { data: data, element: element, wrapperName: wrapperName, reason: reason, item: item };
    this.onElementWrapperComponentData.fire(this, options);
    return options.data;
  }
  public getElementWrapperComponentName(element: any, reason?: string): string {
    const res = reason === "logo-image" ? "sv-logo-image" : SurveyModel.TemplateRendererComponentName;
    return this.elementWrapperComponentNameCore(res, element, "component", reason);
  }
  public getQuestionContentWrapperComponentName(element: any): string {
    return this.elementWrapperComponentNameCore(SurveyModel.TemplateRendererComponentName, element, "content-component");
  }
  public getRowWrapperComponentName(row: QuestionRowModel): string {
    return this.elementWrapperComponentNameCore(SurveyModel.TemplateRendererComponentName, row, "row");
  }
  public getItemValueWrapperComponentName(item: ItemValue, question: QuestionSelectBase): string {
    return this.elementWrapperComponentNameCore(SurveyModel.TemplateRendererComponentName, question, "itemvalue", undefined, item);
  }
  public getElementWrapperComponentData(element: any, reason?: string): any {
    return this.elementWrapperDataCore(element, element, "component", reason);
  }
  public getRowWrapperComponentData(row: QuestionRowModel): any {
    return this.elementWrapperDataCore(row, row, "row");
  }
  public getItemValueWrapperComponentData(item: ItemValue, question: QuestionSelectBase): any {
    return this.elementWrapperDataCore(item, question, "itemvalue", undefined, item);
  }

  public searchText(text: string): Array<IFindElement> {
    if (!!text) text = text.toLowerCase();
    var res: Array<IFindElement> = [];
    for (var i = 0; i < this.pages.length; i++) {
      this.pages[i].searchText(text, res);
    }
    return res;
  }
  public skeletonComponentName = "sv-skeleton";
  public getSkeletonComponentName(element: ISurveyElement): string {
    return this.skeletonComponentName;
  }
  private get layoutElements(): Array<ISurveyLayoutElement> {
    return this.getPropertyValue("layoutElements", undefined, () => this.createLayoutElements());
  }
  private layoutCreationScope = new Scope();
  private createLayoutElements(): Array<ISurveyLayoutElement> {
    if (this.layoutCreationScope.isActive) return [];
    return this.layoutCreationScope.run(() => {
      const res = new Array<ISurveyLayoutElement>();
      res.push(...this.timerModel.createLayoutElements());
      res.push(...this.progressTextModel.createLayoutElements());
      res.push(...this.tocModel.createLayoutElements());
      res.push(...this.navigationLayoutModel.createLayoutElements());
      if (this.headerView !== "basic") {
        res.push(...this.createAdvancedHeader().createLayoutElements());
      }
      return res;
    });
  }
  private isElementInContainerByContainerProperty(layoutElement: ISurveyLayoutElement, container: LayoutElementContainer): boolean {
    return Array.isArray(layoutElement.container) && layoutElement.container.indexOf(container) !== -1 || layoutElement.container === container;
  }
  private isLayoutElementInContainer(layoutElement: ISurveyLayoutElement, container: LayoutElementContainer): boolean {
    if (!!layoutElement.isInContainer) {
      return layoutElement.isInContainer(container);
    }
    return this.isElementInContainerByContainerProperty(layoutElement, container);
  }

  /**
   * Adds an element to the survey layout.
   *
   * This method accepts an object with the following layout element properties:
   *
   * - `id`: `string` | `"timerpanel"` | `"progress-buttons"` | `"progress-questions"` | `"progress-pages"` | `"progress-correctquestions"` | `"progress-requiredquestions"` | `"toc-navigation"` | `"buttons-navigation"`\
   * A layout element identifier. You can use possible values to access and relocate or customize predefined layout elements.
   *
   * - `container`: `"header"` | `"footer"` | `"left"` | `"right"` | `"contentTop"` | `"contentBottom"`\
   * A layout container that holds the element. If you want to display the element within multiple containers, set this property to an array of possible values.
   *
   * - `component`: `string`\
   * The name of the component that renders the layout element.
   *
   * - `data`: `any`\
   * Data passed as props to `component`.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/progress-bar-with-percentage/ (linkStyle))
   * @param layoutElement A layout element configuration.
   * @returns The configuration of the previous layout element with the same `id`.
   */
  public addLayoutElement(layoutElement: ISurveyLayoutElement): ISurveyLayoutElement {
    const existingLayoutElement = this.removeLayoutElement(layoutElement.id);
    this.layoutElements.push(layoutElement);
    return existingLayoutElement;
  }
  public findLayoutElement(layoutElementId: string): ISurveyLayoutElement {
    const layoutElement = this.layoutElements.filter(a => a.id === layoutElementId)[0];
    return layoutElement;
  }
  public removeLayoutElement(layoutElementId: string): ISurveyLayoutElement {
    const layoutElement = this.findLayoutElement(layoutElementId);
    if (!!layoutElement) {
      const layoutElementIndex = this.layoutElements.indexOf(layoutElement);
      this.layoutElements.splice(layoutElementIndex, 1);
    }
    return layoutElement;
  }

  public getContainerContent(container: LayoutElementContainer): Array<ISurveyLayoutElement> {
    const containerLayoutElements = new Array<ISurveyLayoutElement>();
    for (const layoutElement of this.layoutElements) {
      if (this.isLayoutElementInContainer(layoutElement, container)) {
        containerLayoutElements.push(layoutElement);
      }
    }
    containerLayoutElements.sort((a, b) => (a.index || 0) - (b.index || 0));
    containerLayoutElements.forEach(el => {
      if (!!el.getData) {
        el.data = el.getData();
      }
    });
    return containerLayoutElements;
  }
  // What renderers iterate instead of getContainerContent: neighbouring elements of one
  // group come as a single part and share a wrapper, the rest come one per part.
  public getContainerContentGroups(container: LayoutElementContainer): Array<ISurveyLayoutElementGroup> {
    const result = new Array<ISurveyLayoutElementGroup>();
    this.getContainerContent(container).forEach(element => {
      const name = this.getLayoutElementGroupName(element, container);
      const last = result[result.length - 1];
      if (!!name && !!last && last.name === name) {
        last.elements.push(element);
        return;
      }
      result.push(!name ? { key: element.id, elements: [element] } : {
        key: "sv-components-group-" + name,
        name: name,
        css: "sv-components-group sv-components-group--" + name,
        elements: [element]
      });
    });
    return result;
  }
  private getLayoutElementGroupName(element: ISurveyLayoutElement, container: LayoutElementContainer): string | undefined {
    return this.progressTextModel.getLayoutElementGroupName(element.id, container);
  }
  public processPopupVisiblityChanged(question: Question, popup: PopupModel<any>, visible: boolean): void {
    if (visible) {
      this.onScrollCallback = () => {
        // The survey container scrolls on its own (the page around it may not). That scroll is what
        // closes a dropdown, unless the survey keeps the list and moves it with the input.
        if (this.updateDropdownPopupPositionOnScroll) {
          popup.recalculatePosition(false, true);
          return;
        }
        popup.hide();
      };
    } else {
      this.onScrollCallback = undefined;
    }

    this.onPopupVisibleChanged.fire(this, { question: question, popup: popup, visible: visible });
  }
  public processOpenDropdownMenu(question: Question, options: IDropdownMenuOptions): void {
    const newOptions = Object.assign({ question }, options);
    this.onOpenDropdownMenu.fire(this, newOptions as OpenDropdownMenuEvent);
    options.menuType = newOptions.menuType;
  }
  public getCssTitleExpandableSvg(): string {
    return null;
  }
  createCustomChoiceItem(options: CreateCustomChoiceItemEvent): any {
    this.onCreateCustomChoiceItem.fire(this, options);
  }

  private appliedTheme: ITheme | undefined;
  /**
   * Applies a specified theme to the survey.
   *
   * [Themes & Styles](https://surveyjs.io/form-library/documentation/manage-default-themes-and-styles (linkStyle))
   * @param theme An [`ITheme`](https://surveyjs.io/form-library/documentation/api-reference/itheme) object with theme settings.
   * @param baseTheme An optional [`ITheme`](https://surveyjs.io/form-library/documentation/api-reference/itheme) object used as the base theme. When specified, it is deep-merged with `theme`, and the merged result is applied.
   */
  public applyTheme(theme: ITheme, baseTheme?: ITheme): void {
    if (!theme && !baseTheme) return;

    const themeToApply = baseTheme ? mergeObjects({}, baseTheme, theme) : mergeObjects({}, theme);
    this.applyThemeCore(themeToApply, true);
  }
  public applyThemeCore(theme: ITheme, triggerResponsiveness: boolean): void {
    this._applyTheme(theme);
    if (triggerResponsiveness) {
      this.triggerResponsiveness(true);
    }
  }
  private _applyTheme(theme: ITheme): void {
    patchLegacyCSSVariables(theme.cssVariables, theme.isPanelless);
    Object.keys(theme).forEach((key: keyof ITheme) => {
      if (key === "header" || key === "isPanelless") {
        return;
      }
      if (key === "cssVariables") {
        this.cssVariables = { ...theme.cssVariables };
      } else {
        (this as any)[key] = theme[key];
      }
    });
    this.appliedTheme = theme;
    if ("header" in theme && !theme.headerView) {
      this.headerView = "advanced";
    }
    // The header is built from the applied theme in createAdvancedHeader, so it has to be re-created
    // here only when the layout elements are already in place.
    if (this.headerView !== "basic" && this.isLayoutElementsCreated) {
      this.removeLayoutElement("advanced-header");
      this.insertAdvancedHeader(this.createAdvancedHeader());
    }
    // Recomputed from the new theme's raw values on the next themeVariables read,
    // so the renderers deliver the fresh resets in the same render as the theme.
    this.resetVariables = undefined;
    this.themeChanged(theme);
  }
  public themeChanged(theme: ITheme): void {
    this.getAllQuestions().forEach(q => q.themeChanged(theme));
  }
  @property() private _themeStyle: string;
  public get themeStyle(): string {
    if (this._themeStyle === undefined) {
      // Empty when survey-core.css already delivers the variables: the renderers then
      // emit no <style> at all, which a strict `style-src` CSP would refuse.
      this._themeStyle = areBaseThemeVariablesInDocument() ? "" : createBaseThemeStyle();
    }
    return this._themeStyle;
  }
  private taskManager: SurveyTaskManagerModel = new SurveyTaskManagerModel();
  public waitAndExecute(action: any): void {
    this.taskManager.waitAndExecute(action);
  }

  /**
   * Disposes of the survey model.
   *
   * Call this method to release resources if your application contains multiple survey models or if you re-create a survey model at runtime.
   */
  public dispose(): void {
    this.unsubscribeFromReducedMotion();
    this.unConnectEditingObj();
    this.focusedQuestionScrollValue?.dispose();
    this.removeScrollEventListener();
    this.destroyResizeObserver();
    this.rootElement = undefined;
    if (this.layoutElements) {
      for (var i = 0; i < this.layoutElements.length; i++) {
        if (!!this.layoutElements[i].data && this.layoutElements[i].data !== this && this.layoutElements[i].data.dispose) {
          this.layoutElements[i].data.dispose();
        }
      }
      this.layoutElements.splice(0, this.layoutElements.length);
    }
    this.tocModelValue?.dispose();
    this.resetRegionalFormat();
    super.dispose();
    // Objects loaded with these defaults may outlive the survey: they read the global defaults from now on
    this.releasePropertyDefaults();
    this.editingObj = null;
    if (!this.pages) return;
    this.currentPage = null;
    for (var i = 0; i < this.pages.length; i++) {
      this.pages[i].setSurveyImpl(undefined);
      this.pages[i].dispose();
    }
    this.pages.splice(0, this.pages.length);
    if (this.disposeCallback) {
      this.disposeCallback();
    }
  }
  disposeCallback: () => void;

  private onScrollCallback: () => void;
  // private _lastScrollTop = 0;
  public _isElementShouldBeSticky(selector: string): boolean {
    if (!selector) return false;
    const topStickyContainer = this.scrollerElement?.querySelector(selector);
    if (!!topStickyContainer) {
      // const scrollDirection = this.rootElement.scrollTop > this._lastScrollTop ? "down" : "up";
      // this._lastScrollTop = this.rootElement.scrollTop;
      return !!this.scrollerElement && this.scrollerElement.scrollTop > 0 && topStickyContainer.getBoundingClientRect().y <= this.scrollerElement.getBoundingClientRect().y;
    }
    return false;
  }

  public get rootScrollDisabled() {
    return !(this.fitToContainer && this.formScrollDisabled);
  }
  public get formScrollDisabled() {
    return !this.backgroundImage || this.backgroundImageAttachment !== "fixed";
  }

  private focusedQuestionScrollValue: FocusedQuestionScrollController;
  private get focusedQuestionScroll(): FocusedQuestionScrollController {
    if (!this.focusedQuestionScrollValue) {
      this.focusedQuestionScrollValue = new FocusedQuestionScrollController(this);
    }
    return this.focusedQuestionScrollValue;
  }

  public onScroll(event?: Event): void {
    if (!!this.rootElement) {
      if (this._isElementShouldBeSticky(".sv-components-container-center")) {
        this.rootElement.classList && this.rootElement.classList.add("sv-root--sticky-top");
      } else {
        this.rootElement.classList && this.rootElement.classList.remove("sv-root--sticky-top");
      }
      if (!!this.tocModel) {
        this.tocModel.updateStickyTOCSize(this.rootElement);
      }
    }
    // A scroll event dispatched by script (the lazy rendering check) must not close an open popup.
    // A call without an event (the popup survey window) still closes it.
    if (this.onScrollCallback && event?.isTrusted !== false) {
      this.onScrollCallback();
    }
  }
  public addScrollEventListener(): void {
    this.scrollHandler = (event: Event) => { this.onScroll(event); };
    this.rootElement.addEventListener("scroll", this.scrollHandler);
    if (!!this.rootElement.getElementsByTagName("form")[0]) {
      this.rootElement.getElementsByTagName("form")[0].addEventListener("scroll", this.scrollHandler);
    }
    if (!!this.scrollerElement) {
      this.scrollerElement.addEventListener("scroll", this.scrollHandler);
    }
  }
  public removeScrollEventListener(): void {
    if (!!this.rootElement && !!this.scrollHandler) {
      this.rootElement.removeEventListener("scroll", this.scrollHandler);
      if (!!this.rootElement.getElementsByTagName("form")[0]) {
        this.rootElement.getElementsByTagName("form")[0].removeEventListener("scroll", this.scrollHandler);
      }
      if (!!this.scrollerElement) {
        this.scrollerElement.removeEventListener("scroll", this.scrollHandler);
      }
    }
  }
  public questionErrorComponent = "sv-question-error";
  private dropdownLoadingComponentValue = "sv-list-loading";
  /**
   * The name of a component used to display a loading indicator in drop-down lists.
   *
   * > This property can only be set in JavaScript code on a `SurveyModel` instance. It cannot be specified in the survey JSON schema.
   * @since 3.2.5
   */
  public get dropdownLoadingComponent(): string {
    return this.dropdownLoadingComponentValue;
  }
  public set dropdownLoadingComponent(val: string) {
    const newValue = val || "sv-list-loading";
    if (this.dropdownLoadingComponentValue === newValue) return;
    this.dropdownLoadingComponentValue = newValue;
    // The design-time questions too (choice panels, a dynamic panel's template); matrix columns are listed
    // there and are not questions. Each question forwards to its nested instances.
    this.getAllQuestions(false, true).forEach(q => {
      if (q.isQuestion) q.onSurveyDropdownLoadingComponentChanged();
    });
  }

  public confirmActionAsync(message: string, callback: (res: boolean) => void, options?: IConfirmDialogOptions): void {
    settings.confirmActionAsync(message, callback, { rootElement: this.rootElement, ...options });
  }
}

function isSingleVisibleQuestionMode(obj: any): boolean {
  const mode = obj && obj.questionsOnPageMode;
  return mode === "questionPerPage" || mode === "inputPerPage" || mode === "questionOnPage";
}
// Page-button settings also require progressBarType "pages". The question-position modes ignore that type.
function isProgressBarPropertyVisible(obj: any, pagesTypeOnly?: boolean): boolean {
  if (!obj || !obj.showProgressBar || isSingleVisibleQuestionMode(obj)) return false;
  return !pagesTypeOnly || obj.progressBarType === "pages";
}

function isStrCiEqual(a: string, b: string) {
  if (!a) return false;
  if (!b) return false;
  return a.toUpperCase() === b.toUpperCase();
}

Serializer.addClass("survey", [
  {
    name: "locale",
    // the spelling the Creator and getLocalizationJSON use for the default locale
    acceptedValues: [settings.localization.defaultLocaleName],
    choices: () => {
      return surveyLocalization.getLocales(true);
    },
    onGetValue: (obj: any): any => {
      return obj.locale == surveyLocalization.defaultLocale ? null : obj.locale;
    },
  },
  // Survey-wide format overrides and the region locale. Written only when a field is stored:
  // reading the property creates an empty object, and an empty object must not add a
  // "regionalFormat": {} key to every survey that ever read it. onSerializeValue bypasses the
  // serializer's default check, which treats an object whose every value is "" as empty and
  // would drop { thousandsSeparator: "" }.
  {
    name: "regionalFormat:regionalformat",
    className: "regionalformat",
    onGetValue: (obj: any): any => obj.getRegionalFormatJSON(),
    onSerializeValue: (obj: any): any => obj.getRegionalFormatJSON(),
    onSetValue: (obj: any, value: any): void => { obj.setRegionalFormatFromJson(value); },
  },
  { name: "title", serializationProperty: "locTitle", dependsOn: "locale" },
  {
    name: "description:text",
    serializationProperty: "locDescription",
    dependsOn: "locale",
  },
  { name: "logo:file", serializationProperty: "locLogo" },
  { name: "logoWidth", default: "auto", minValue: 0 },
  { name: "logoHeight", default: "40px", minValue: 0 },
  {
    name: "logoFit",
    default: "contain",
    choices: ["none", "contain", "cover", "fill"],
  },
  {
    name: "logoPosition",
    default: "left",
    choices: ["none", "left", "right", "top", "bottom"],
  },
  { name: "autoFocusFirstQuestion:boolean", alternativeName: "focusFirstQuestionAutomatic" },
  { name: "autoFocusFirstError:boolean", default: true, alternativeName: "focusOnFirstError" },
  { name: "completedHtml:html", serializationProperty: "locCompletedHtml" },
  {
    name: "completedBeforeHtml:html",
    serializationProperty: "locCompletedBeforeHtml",
  },
  {
    name: "completedHtmlOnCondition:htmlconditions",
    className: "htmlconditionitem", isArray: true
  },
  { name: "loadingHtml:html", serializationProperty: "locLoadingHtml" },
  { name: "pages:surveypages", className: "page", isArray: true, onSerializeValue: (obj: any): any => { return obj.originalPages || obj.pages; } },
  {
    name: "elements",
    alternativeName: "questions",
    baseClassName: "question",
    visible: false,
    isLightSerializable: false,
    onGetValue: function (obj: any): any {
      return null;
    },
    onSetValue: function (obj: any, value: any, jsonConverter: any) {
      obj.pages.splice(0, obj.pages.length);
      var page = obj.addNewPage("");
      jsonConverter.toObject({ questions: value }, page, jsonConverter?.options);
    },
  },
  {
    name: "triggers:triggers",
    baseClassName: "surveytrigger",
    classNamePart: "trigger",
  },
  {
    name: "calculatedValues:calculatedvalues",
    className: "calculatedvalue", isArray: true
  },
  { name: "sjsVersion", visible: false },
  { name: "$schema", visible: false },
  { name: "surveyId", visible: false },
  { name: "surveyPostId", visible: false },
  { name: "surveyShowDataSaving:boolean", visible: false },
  "cookieName",
  { name: "partialSendEnabled:boolean", alternativeName: "sendResultOnPageNext" },
  {
    name: "showNavigationButtons:boolean",
    default: true,
  },
  {
    name: "navigationButtonsLocation",
    default: "bottom",
    choices: ["top", "bottom", "topBottom"],
  },
  {
    name: "showPrevButton:boolean",
    default: true,
    visibleIf: (obj: any) => { return obj.showNavigationButtons !== "none"; }
  },
  { name: "showTitle:boolean", default: true },
  { name: "showPageTitles:boolean", default: true },
  { name: "showCompletePage:boolean", default: true, alternativeName: "showCompletedPage" },
  "navigateToUrl",
  {
    name: "navigateToUrlOnCondition:urlconditions",
    className: "urlconditionitem", isArray: true
  },
  {
    name: "questionOrder", alternativeName: "questionsOrder",
    default: "initial",
    choices: ["initial", "random"],
  },
  {
    name: "matrixDragHandleArea",
    visible: false,
    default: "entireItem",
    choices: ["entireItem", "icon"]
  },
  "showPageNumbers:boolean",
  {
    name: "showQuestionNumbers",
    default: "off",
    acceptedValues: [false, true],
    choices: ["on", "onPage", "recursive", "off"],
  },
  {
    name: "questionTitleLocation",
    default: "top",
    choices: ["top", "bottom", "left"],
  },
  {
    name: "questionDescriptionLocation",
    default: "underTitle",
    choices: ["underInput", "underTitle", "hidden"],
  },
  { name: "questionErrorLocation", default: "top", choices: ["top", "bottom"] },
  {
    name: "showProgressBar:boolean",
    default: false,
    onSetValue: (obj: any, value: any, jsonConv: any) => {
      obj && obj.setShowProgressBar(value);
    },

  },
  {
    name: "progressBarLocation",
    default: "auto",
    choices: (obj: any) => {
      const choices = ["auto", "aboveheader", "belowheader", "bottom", "topbottom"];
      if (!obj) return choices;
      const headerView = obj.headerView;
      const isAdvanced = headerView === undefined || headerView === null || headerView === ""
        || isStrCiEqual(String(headerView), "advanced");
      const type = typeof obj.progressBarType === "string" ? obj.progressBarType.toLowerCase() : "";
      const isQuestionProgress = isSingleVisibleQuestionMode(obj)
        || type === "questions"
        || type === "requiredquestions" || type === "requiredquestion"
        || type === "correctquestions" || type === "correctquestion";
      if (isAdvanced && isQuestionProgress) return choices.filter(item => item !== "belowheader");
      return choices;
    },
    visibleIf: (obj: any) => { return obj.showProgressBar; }
  },
  {
    name: "progressBarType",
    default: "pages",
    choices: [
      "pages",
      "questions",
      "requiredQuestions",
      "correctQuestions",
    ],
    visibleIf: (obj: any) => isProgressBarPropertyVisible(obj)
  },
  {
    name: "progressBarShowNavigationText:switch",
    alternativeName: "progressBarShowPageTitles",
    visibleIf: (obj: any) => isProgressBarPropertyVisible(obj, true)
  },

  {
    name: "progressBarShowPageNumbers:switch",
    visibleIf: (obj: any) => isProgressBarPropertyVisible(obj, true)
  },
  {
    name: "progressBarNavigationTextLocation",
    default: "top",
    choices: ["top", "bottom", "inline"],
    visibleIf: (obj: any) => isProgressBarPropertyVisible(obj, true) && obj.progressBarShowNavigationText === true
  },
  {
    name: "progressBarInheritWidthFrom",
    default: "container",
    choices: ["container", "survey"],
    visibleIf: (obj: any) => isProgressBarPropertyVisible(obj, true)
  },
  {
    name: "showTOC:switch",
    default: false
  },
  {
    name: "tocLocation", default: "left", choices: ["left", "right"],
    dependsOn: ["showTOC"],
    visibleIf: (survey: any) => { return !!survey && survey.showTOC; }
  },
  {
    name: "tocItemComponent",
    visible: false
  },
  { name: "readOnly:boolean" },
  {
    name: "readOnlyMode",
    default: "readonly",
    choices: ["readonly", "view"],
    dependsOn: ["readOnly"],
    visibleIf: (obj: any) => !!obj && !!obj.readOnly
  },
  { name: "mode", visible: false, isSerializable: false },
  { name: "storeOthersAsComment:boolean", default: true },
  { name: "maxTextLength:number", default: 0, minValue: 0 },
  { name: "maxCommentLength:number", default: 0, minValue: 0, alternativeName: "maxOthersLength" },
  {
    name: "autoAdvanceEnabled:boolean", alternativeName: "goNextPageAutomatic",
    onSetValue: function (obj: any, value: any) {
      if (value !== "autogonext") {
        value = Helpers.isTwoValueEquals(value, true);
      }
      if (value === "autogonext") {
        value = true;
      }
      obj.setPropertyValue("autoAdvanceEnabled", value);
    }
  },
  {
    name: "autoAdvanceAllowComplete:boolean", default: true, alternativeName: "allowCompleteSurveyAutomatic",
    visibleIf: (obj: any): boolean => obj.autoAdvanceEnabled === true
  },
  { name: "choiceShortcutsEnabled:boolean", default: false },
  { name: "showKeyboardHints:boolean", default: false },
  {
    name: "clearInvisibleValues",
    default: "onComplete",
    choices: ["none", "onComplete", "onHidden", "onHiddenContainer"],
  },
  {
    name: "checkErrorsMode",
    default: "onNextPage",
    choices: ["onNextPage", "onValueChanged", "onComplete"],
  },
  { name: "validateVisitedEmptyFields:boolean", dependsOn: "checkErrorsMode", visibleIf: (obj) => obj.checkErrorsMode === "onValueChanged" },
  {
    name: "textUpdateMode",
    default: "onBlur",
    choices: ["onBlur", "onTyping"],
  },
  { name: "autoGrowComment:boolean", default: false },
  { name: "allowResizeComment:boolean", default: true },
  { name: "commentAreaRows:number", minValue: 1 },
  {
    name: "startSurveyText",
    serializationProperty: "locStartSurveyText",
    visibleIf: (obj: any) => { return obj.firstPageIsStartPage; }
  },
  {
    name: "pagePrevText",
    serializationProperty: "locPagePrevText",
    visibleIf: (obj: any) => { return obj.showNavigationButtons !== "none" && obj.showPrevButton; }
  },
  {
    name: "pageNextText",
    serializationProperty: "locPageNextText",
    visibleIf: (obj: any) => { return obj.showNavigationButtons !== "none"; }
  },
  {
    name: "completeText",
    serializationProperty: "locCompleteText",
    visibleIf: (obj: any) => { return obj.showNavigationButtons !== "none"; }
  },
  {
    name: "previewText",
    serializationProperty: "locPreviewText",
    visibleIf: (obj: any) => { return obj.showPreviewBeforeComplete; }
  },
  {
    name: "editText",
    serializationProperty: "locEditText",
    visibleIf: (obj: any) => { return obj.showPreviewBeforeComplete; }
  },
  { name: "requiredMark", default: "*", alternativeName: "requiredText" },
  {
    name: "questionStartIndex",
    dependsOn: ["showQuestionNumbers"],
    visibleIf: (survey: any) => { return !survey || survey.showQuestionNumbers !== "off"; }
  },
  {
    name: "questionTitlePattern",
    default: "numTitleRequire",
    dependsOn: ["questionStartIndex", "requiredMark"],
    choices: (obj: any) => {
      if (!obj) return [];
      return obj.getQuestionTitlePatternOptions();
    },
  },
  {
    name: "questionTitleTemplate",
    visible: false,
    isSerializable: false,
    serializationProperty: "locQuestionTitleTemplate",
  },
  { name: "firstPageIsStartPage:boolean", default: false, alternativeName: "firstPageIsStarted" },
  {
    name: "isSinglePage:boolean",
    default: false,
    visible: false,
    isSerializable: false,
  },
  {
    name: "questionsOnPageMode",
    default: "standard",
    choices: ["standard", "singlePage", "questionPerPage", "inputPerPage"],
  },
  { name: "dataNesting", default: "none", choices: ["auto", "none", "panel", "page", "panelAndPage"] },
  {
    name: "showPreviewBeforeComplete:boolean",
    default: false,
    onSetValue: (obj: any, value: any, jsonConv: any) => {
      obj && obj.setShowPreviewBeforeComplete(value);
    },
  },
  {
    name: "previewMode",
    default: "allQuestions",
    choices: ["allQuestions", "answeredQuestions"],
    visibleIf: (obj: any) => { return obj.showPreviewBeforeComplete; }
  },
  { name: "showTimer:boolean" },
  { name: "timeLimit:number", alternativeName: "maxTimeToFinish", default: 0, minValue: 0, enableIf: (obj) => obj.showTimer },
  { name: "timeLimitPerPage:number", alternativeName: "maxTimeToFinishPage", default: 0, minValue: 0, enableIf: (obj) => obj.showTimer },
  { name: "timerLocation", default: "top", choices: ["top", "bottom"], enableIf: (obj) => obj.showTimer },
  { name: "timerInfoMode", alternativeName: "showTimerPanelMode",
    default: "combined", choices: ["page", "survey", "combined"], enableIf: (obj) => obj.showTimer },
  { name: "showTimerPanel", visible: false, isSerializable: false },
  {
    name: "widthMode",
    default: "auto",
    choices: ["auto", "static", "responsive"],
  },
  { name: "gridLayoutEnabled:boolean", default: false },
  { name: "width", visibleIf: (obj: any) => { return obj.widthMode === "static"; } },
  { name: "fitToContainer:boolean", default: true, visible: false },
  { name: "headerView", default: "advanced", choices: ["basic", "advanced"], visible: false },
  { name: "backgroundImage:file", visible: false },
  { name: "backgroundImageFit", default: "cover", choices: ["auto", "contain", "cover"], visible: false },
  { name: "backgroundImageAttachment", default: "scroll", choices: ["scroll", "fixed"], visible: false },
  { name: "backgroundOpacity:number", minValue: 0, maxValue: 1, default: 1, visible: false },
  { name: "showBrandInfo:boolean", default: false, visible: false }
]);
const progressBarLocationProp = Serializer.findProperty("survey", "progressBarLocation");
progressBarLocationProp.dependsOn = ["progressBarType", "headerView"];
Serializer.findProperty("survey", "progressBarType").addDependedProperty("progressBarLocation");
Serializer.findProperty("survey", "headerView").addDependedProperty("progressBarLocation");
// The sort dialog of a records question shows a survey of its own.
registerRecordsSortDialogSurvey((): SurveyModel => new SurveyModel());
