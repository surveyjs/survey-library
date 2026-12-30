import type { LocalizableString } from "../localizablestring";
import type {
  MatrixDropdownRowModelBase,
  QuestionMatrixDropdownModelBase,
} from "../question_matrixdropdownbase";
import type { MatrixDropdownColumn } from "../question_matrixdropdowncolumn";
import type { SurveyError } from "../survey-error";
import type { Base } from "../base";
import type { IAction } from "../actions/action";
import type { PanelModel } from "../panel";
import type { QuestionPanelDynamicModel } from "../question_paneldynamic";
import type { PopupModel } from "../popup";
import type { ItemValue } from "../itemvalue";
import type { ISurveyRuntimeSettings } from "../survey-settings";
import type { PropertyDefaultsLayer } from "../survey-property-defaults";
import type { IElementIdOwner } from "../survey-id-generator";
import type {
  ISurveyElementLifecycle,
  ISurveyFileCallbacks,
  ISurveyMatrixCallbacks,
  ISurveyDynamicPanelCallbacks,
  ISurveyDataSourceCallbacks,
  ISurveyFilterCallbacks,
  ISurveyChoiceCallbacks,
  ISurveyCssCallbacks,
  ISurveyAfterRenderCallbacks,
} from "./survey-callbacks";
import type { ISurveyData, ITextProcessor } from "./data-interfaces";
import type { ISurveyErrorOwner, ISurveyValidation } from "./validation-interfaces";
import type { IDropdownMenuOptions, IScrollElementToTopOptions } from "./ui-interfaces";
import type { IElement, IPage, IPanel, IQuestion, ISurveyElement } from "./element-interfaces";

export interface ISurveyTitleSettings {
  requiredMark: string;
  questionTitlePattern: string;
  questionTitleLocation: string;
  questionDescriptionLocation: string;
  questionErrorLocation: string;
  showQuestionNumbers: string | boolean;
  getQuestionStartIndex(pageVisibleIndex: number): string;
  getElementTitleTagName(element: Base, tagName: string): string;
  beforeShowInplaceDescriptionEditorCallback?: (element: Base, show: boolean) => boolean;
  readonly showEmptyTitlesInDesignMode?: boolean;
  readonly showEmptyDescriptionsInDesignMode?: boolean;
  getQuestionDisplayValue(question: IElement, displayValue: any): any;
  getExpressionDisplayValue(
    question: IQuestion,
    value: any,
    displayValue: string
  ): string;
  getUpdatedQuestionTitle(question: IQuestion, title: string): string;
  getUpdatedQuestionNo(question: IQuestion, no: string): string;
  getUpdatedPanelNo(question: IPanel, no: string): string;
  getUpdatedPageNo(question: IPage, no: string): string;
  getUpdatedElementTitleActions(
    element: ISurveyElement,
    titleActions: Array<IAction>
  ): Array<IAction>;
  getUpdatedMatrixRowActions(
    question: QuestionMatrixDropdownModelBase,
    row: MatrixDropdownRowModelBase,
    actions: Array<IAction>
  ): Array<IAction>;
  // Optional: an application may implement the interface without it.
  getUpdatedMatrixColumnActions?(
    question: QuestionMatrixDropdownModelBase,
    column: MatrixDropdownColumn,
    actions: Array<IAction>
  ): Array<IAction>;
  getUpdatedPanelFooterActions(
    panel: PanelModel,
    actions: Array<IAction>,
    question?: QuestionPanelDynamicModel
  ): Array<IAction>;
}
export interface ISurveySingleInput {
  currentSingleQuestion: IQuestion | undefined;
  isSingleVisibleInput: boolean;
  updateNavigationElements(): void;
  currentSingleElement: IElement | undefined;
  supportsNestedSingleInput(question: IQuestion): boolean;
  updateNestedSingleQuestions(question: IQuestion, nestedQuestions: Array<IQuestion>): void;
}
export interface ISurvey extends ITextProcessor, ISurveyErrorOwner,
  ISurveyElementLifecycle, ISurveyFileCallbacks, ISurveyMatrixCallbacks,
  ISurveyDynamicPanelCallbacks, ISurveyDataSourceCallbacks, ISurveyFilterCallbacks, ISurveyChoiceCallbacks, ISurveyCssCallbacks,
  ISurveyAfterRenderCallbacks, ISurveyTitleSettings, ISurveyValidation,
  ISurveySingleInput, IElementIdOwner {

  //#region Page & navigation
  currentPage: IPage;
  activePage: IPage;
  pages: Array<IPage>;
  isPageStarted(page: IPage): boolean;
  state: string;
  cancelPreviewByPage(panel: IPanel): any;
  locEditText: LocalizableString;
  //#endregion

  //#region Settings
  // The survey's effective runtime settings (SurveyModel.runtimeSettings)
  readonly runtimeSettings: ISurveyRuntimeSettings;
  // The runtime settings comparisons pass on: undefined when the survey sets no key itself (the global settings apply)
  getOwnRuntimeSettings(): ISurveyRuntimeSettings;
  // The survey's own property defaults, or undefined. Optional: an owner's getSurvey() can return another object.
  getOwnPropertyDefaults?(): PropertyDefaultsLayer;
  // A system clear: an empty value set while func runs removes the key even with keepEmptyValues on
  runDeletingEmptyValues<T>(func: () => T): T;
  readonly isDeletingEmptyValues: boolean;
  //#endregion

  //#region Locale
  // the locale that drives formats (masks); regionalFormat.locale || locale on the survey
  getFormatLocale(): string;
  // a format override stored in the survey's regional format (an ILocaleData field name), or
  // undefined when the field inherits the locale data
  getRegionalFormatValue(field: string): string;
  //#endregion

  //#region Question lookup
  getQuestionByName(name: string): IQuestion;
  getQuestionsByValueName(valueName: string): IQuestion[];
  questionsByValueName(valueName: string): Array<IQuestion>;
  hasVisibleQuestionByValueName(question: IQuestion): boolean;
  getQuestionByValueNameFromArray(
    valueName: string,
    name: string,
    index: number
  ): IQuestion;
  getQuestionByValueNameFromRecord(
    valueName: string,
    name: string,
    recordIndex: number
  ): IQuestion;
  focusQuestionByInstance(question: IQuestion, onError: boolean): boolean;
  //#endregion

  //#region Question value changes
  getQuestionClearIfInvisible(questionClearIf: string): string;
  keepIncorrectValues: boolean;
  questionOrder: string;
  //#endregion

  //#region Rendering & appearance
  getSkeletonComponentName(element: ISurveyElement): string;
  getCss(): any;
  processHtml(html: string, reason: string): string;
  getSurveyMarkdownHtml(element: Base, text: string, name: string, item?: any): string;
  getRendererForString(element: Base, name: string, item?: ItemValue): string;
  getRendererContextForString(element: Base, locStr: LocalizableString, item?: ItemValue): any;
  gridLayoutEnabled: boolean;
  isLazyRendering: boolean;
  lazyRenderFirstBatchSize: number;
  rootElement?: HTMLElement;
  //#endregion

  //#region Display modes & flags
  isDisplayMode: boolean;
  getReadOnlyMode(): "readonly" | "view";
  isDesignMode: boolean;
  isLoadingFromJson: boolean;
  isEditingSurveyElement: boolean;
  isSettingData(): boolean;
  getDataAssignmentTriggers(): "none" | "computed" | undefined;
  areInvisibleElementsShowing: boolean;
  areEmptyElementsHidden: boolean;
  //#endregion

  //#region Text input settings
  isUpdateValueTextOnTyping: boolean;
  autoGrowComment: boolean;
  choiceShortcutsEnabled: boolean;
  showKeyboardHints: boolean;
  allowResizeComment: boolean;
  commentAreaRows: number;
  maxTextLength: number;
  maxCommentLength: number;
  //#endregion

  //#region Error handling
  getSurveyErrorCustomText(obj: Base, text: string, error: SurveyError): string;
  //#endregion

  //#region Expressions
  runExpression(expression: string, callback?: (res: any) => void): any;
  beforeExpressionRunning(obj: Base, propertyName: string, expression: string): string;
  startSetValueOnExpression(): void;
  finishSetValueOnExpression(): void;
  //#endregion

  //#region Misc callbacks
  multipleTextItemAdded(question: IQuestion, item: any): void;
  onCorrectQuestionAnswer(question: IQuestion, options: any): void;
  processPopupVisiblityChanged(question: IQuestion, popupModel: PopupModel, visible: boolean): void;
  processOpenDropdownMenu(question: IQuestion, options: IDropdownMenuOptions): void;
  scrollElementToTop(options: IScrollElementToTopOptions): any;
  scrollElementToTop(element: ISurveyElement, question?: IQuestion, page?: IPage, id?: string, scrollIfVisible?: boolean, scrollIntoViewOptions?: ScrollIntoViewOptions, passedRootElement?: HTMLElement, onScolledCallback?: () => void): any;
  //#endregion

  //#region Timer & randomization
  timeLimitPerPage: number;
  randomSeed: number;
  //#endregion
}
export interface ISurveyImpl {
  getSurveyData(): ISurveyData;
  getSurvey(): ISurvey;
  getTextProcessor(): ITextProcessor;
}
