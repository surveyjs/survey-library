import { JsonObjectProperty, Serializer } from "./jsonobject";
import { property } from "./decorators";
import { ArrayChanges, Base } from "./base";
import { EventBase } from "./event";
import { IAction } from "./actions/action";
import { AdaptiveActionContainer } from "./actions/adaptive-container";
import {
  ISurveyElement,
  IElement,
  IPage,
  IPanel,
  IProgressInfo,
  ISurvey,
  ISurveyData,
  ISurveyImpl,
  ITextProcessor,
  ITitleOwner, IElementUIState,
  ISurveyTitleSettings,
  ISurveyElementLifecycle,
  ISurveyCssCallbacks,
  ISurveySingleInput
} from "./base-interfaces";
import { SurveyError } from "./survey-error";
import { Helpers, HashTable } from "./helpers";
import { settings } from "./settings";
import { ILocalizableOwner, LocalizableString } from "./localizablestring";
import type { ChangedKeys } from "./conditions/conditionProcessValue";
import { ActionContainer } from "./actions/container";
import { toCssClasses } from "./utils/cssClassBuilder";
import { SurveyModel } from "./survey";
import { IAnimationConsumer, AnimationBoolean } from "./utils/animation";
import { classesToSelector } from "./utils/dom-utils";
import { scrollElementToViewCore } from "./utils/scroll-utils";
import { focusElement } from "./utils/focus-utils";
import { cleanHtmlElementAfterAnimation, prepareElementForVerticalAnimation } from "./utils/animation-dom";
import { DomDocumentHelper, DomWindowHelper } from "./global_variables_utils";
import { PanelModel } from "./panel";
import { IValueGetterContext } from "./conditions/conditionProcessValue";
import { ItemValue } from "./itemvalue";
import type { IDataScope } from "./nested-data/data-key-index";
import { getDataHolder, getDataScopeHost } from "./nested-data/panel-data-scope";

// The readOnlyMode serializer property shared by questions and panels; a new object per class.
export function getReadOnlyModePropertyInfo(): any {
  return {
    name: "readOnlyMode",
    default: "default",
    choices: ["default", "readonly", "view"],
    dependsOn: ["readOnly"],
    visibleIf: (obj: any) => !!obj && !!obj.readOnly
  };
}
export function makeNameValid(str: string): string {
  if (!str) return str;
  // A number is a valid name: the Creator's undo sets back a numeric value loaded from JSON
  str = String(str).trim().replace(/[\{\}]+/g, "");
  while(!!str && str[0] === settings.expressionDisableConversionChar) {
    str = str.substring(1);
  }
  return str;
}

/**
 * A base class for the [`SurveyElement`](https://surveyjs.io/form-library/documentation/surveyelement) and [`SurveyModel`](https://surveyjs.io/form-library/documentation/surveymodel) classes.
 */
export abstract class SurveyElementCore extends Base implements ILocalizableOwner {
  constructor() {
    super();
    this.createLocTitleProperty();
  }
  protected createLocTitleProperty(): LocalizableString {
    return this.createLocalizableString("title", this, true);
  }
  public getAllowLineBreaks(name: string): boolean {
    return Serializer.findProperty(this.getType(), name)?.type === "text";
  }
  /**
   * A title for the survey element. If `title` is undefined, the `name` property value is displayed instead.
   *
   * Empty pages and panels do not display their titles or names.
   *
   * @see [Configure Question Titles](https://surveyjs.io/form-library/documentation/design-survey-question-titles)
  */
  public get title(): string {
    return this.getLocalizableStringText("title", this.getDefaultTitleValue());
  }
  public set title(val: string) {
    this.setTitleValue(val);
  }
  get locTitle(): LocalizableString {
    return this.getLocalizableString("title");
  }
  get locRenderedTitle(): LocalizableString {
    return this.locTitle;
  }
  protected getDefaultTitleValue(): string { return undefined; }
  protected setTitleValue(val: string): void {
    this.setLocalizableStringText("title", val);
  }
  /**
   * Returns `true` if the survey element has a description.
   * @see description
  */
  public get hasDescription(): boolean {
    return this.getPropertyValue("hasDescription", undefined, () => this.calcDescriptionVisibility());
  }
  public set hasDescription(val: boolean) {
    this.setPropertyValue("hasDescription", val);
  }
  protected calcDescriptionVisibility(): boolean {
    // The rendered text at runtime: dynamic text that resolves to an empty string shows no description.
    // A designer edits the text itself, so there the text counts.
    const newDescription = this.isDesignMode ? this.description : this.locDescription.renderedHtml;
    let showPlaceholder = false;
    if (this.isDesignMode) {
      const property: JsonObjectProperty = Serializer.findProperty(this.getType(), "description");
      showPlaceholder = !!(property?.placeholder);
    }
    let res = !!newDescription || (showPlaceholder && this.isDesignMode);
    if (this.isDesignMode) {
      const survey = this.getSurvey();
      if (!!survey && !!survey.beforeShowInplaceDescriptionEditorCallback) {
        res = survey.beforeShowInplaceDescriptionEditorCallback(this, res);
      }
    }
    return res;
  }
  protected resetDescriptionVisibility(): void {
    this.resetPropertyValue("hasDescription");
  }
  private updateDescriptionVisibility(): void {
    this.refreshLazyPropertyValue("hasDescription", () => this.calcDescriptionVisibility());
  }
  protected onLocalizableStringRenderedTextChanged(name: string): void {
    super.onLocalizableStringRenderedTextChanged(name);
    if (name === "description") {
      this.updateDescriptionVisibility();
    }
  }
  protected propertyValueChanged(name: string, oldValue: any, newValue: any, arrayChanges?: ArrayChanges, target?: Base): void {
    super.propertyValueChanged(name, oldValue, newValue, arrayChanges, target);
    // beforeShowInplaceDescriptionEditorCallback may check the title
    if (name === "title" && this.isDesignMode) {
      this.updateDescriptionVisibility();
    }
  }
  /**
   * Explanatory text displayed under the title.
   * @see hasDescription
   */
  @property({ localizable: { markdown: true } }) description: string;
  get locDescription(): LocalizableString {
    return this.getLocalizableString("description");
  }
  public get titleTagName(): string {
    let titleTagName = this.getDefaultTitleTagName();
    const survey = this.getSurvey();
    return !!survey ? survey.getElementTitleTagName(this, titleTagName) : titleTagName;
  }
  protected getDefaultTitleTagName(): string {
    return (<any>settings.titleTags)[this.getType()];
  }
  public get hasTitle(): boolean { return this.title.length > 0; }
  public get hasTitleActions(): boolean { return false; }
  public get hasTitleEvents(): boolean {
    return this.hasTitleActions;
  }
  public getTitleToolbar(): AdaptiveActionContainer { return null; }
  public getTitleOwner(): ITitleOwner { return undefined; }
  public get isTitleOwner(): boolean { return !!this.getTitleOwner(); }
  public get isTitleRenderedAsString(): boolean { return this.getIsTitleRenderedAsString(); }
  public toggleState(): boolean { return undefined; }
  public get cssClasses(): any { return {}; }
  public get cssTitle(): string { return ""; }
  public get ariaTitleId(): string { return undefined; }
  public get ariaDescriptionId(): string { return undefined; }
  public get titleTabIndex(): number { return undefined; }
  public get titleAriaExpanded(): any { return undefined; }
  public get titleAriaRole(): any { return undefined; }
  public get ariaLabel(): string {
    return this.locTitle.renderedHtml;
  }
  public get titleAriaLabel(): string | null {
    return this.ariaLabel;
  }
  protected getIsTitleRenderedAsString(): boolean { return !this.isTitleOwner; }
  //ILocalizableOwner
  public abstract getLocale(): string;
  public abstract getMarkdownHtml(text: string, name: string, item?: any): string;
  public abstract getRenderer(name: string): string;
  public abstract getRendererContext(locStr: LocalizableString): any;
  public abstract getProcessedText(text: string, context?: any): string;
}

/**
 * A base class for all survey elements.
 */
export class SurveyElement<E = any> extends SurveyElementCore implements ISurveyElement {
  stateChangedCallback: () => void;

  public static getProgressInfoByElements(
    children: Array<SurveyElement>,
    isRequired: boolean
  ): IProgressInfo {
    const info: IProgressInfo = Base.createProgressInfo();
    for (let i = 0; i < children.length; i++) {
      if (!children[i].isVisible) continue;
      const childInfo: IProgressInfo = children[i].getProgressInfo();
      info.questionCount += childInfo.questionCount;
      info.answeredQuestionCount += childInfo.answeredQuestionCount;
      info.requiredQuestionCount += childInfo.requiredQuestionCount;
      info.requiredAnsweredQuestionCount +=
        childInfo.requiredAnsweredQuestionCount;
    }
    if (isRequired && info.questionCount > 0 && info.requiredQuestionCount == 0) {
      info.requiredQuestionCount = 1;
      info.requiredAnsweredQuestionCount = info.answeredQuestionCount > 0 ? 1 : 0;
    }
    return info;
  }
  private surveyImplValue: ISurveyImpl;
  private surveyDataValue: ISurveyData;
  private surveyValue: ISurvey;
  private textProcessorValue: ITextProcessor;
  private selectedElementInDesignValue: SurveyElement = this;

  public readOnlyChangedCallback: () => void;

  public static ScrollElementToTop(element: Element, scrollIfVisible?: boolean, scrollIntoViewOptions?: ScrollIntoViewOptions, doneCallback?: () => void): boolean {
    return SurveyElement.ScrollElementToViewCore(element, false, scrollIfVisible, scrollIntoViewOptions, doneCallback);
  }
  public static ScrollElementToViewCore(el: Element, checkLeft: boolean, scrollIfVisible?: boolean, scrollIntoViewOptions?: ScrollIntoViewOptions, doneCallback?: () => void): boolean {
    return scrollElementToViewCore(el, checkLeft, scrollIfVisible, scrollIntoViewOptions, doneCallback);
  }
  public static GetFirstNonTextElement(elements: any, removeSpaces: boolean = false): any {
    if (!elements || !elements.length || elements.length == 0) return null;
    if (removeSpaces) {
      let tEl = elements[0];
      if (tEl.nodeName === "#text") tEl.data = "";
      tEl = elements[elements.length - 1];
      if (tEl.nodeName === "#text") tEl.data = "";
    }
    for (let i = 0; i < elements.length; i++) {
      if (elements[i].nodeName != "#text" && elements[i].nodeName != "#comment")
        return elements[i];
    }
    return null;
  }
  public static FocusElement(elementId: string | (() => HTMLElement), isTimeOut?: boolean, containerEl?: HTMLElement, scrollIntoScroller?: boolean): boolean {
    return focusElement(elementId, isTimeOut, {
      containerEl: containerEl,
      scrollIntoScroller: scrollIntoScroller,
      scrollIntoView: (el: HTMLElement) => { SurveyElement.ScrollElementToViewCore(el, true, false); }
    });
  }
  public get effectiveColSpan(): number {
    const res = this.getPropertyValueWithoutDefault("effectiveColSpan");
    if (res !== undefined) return res;
    this.setRootStyle();
    return this.getPropertyValue("effectiveColSpan");
  }
  // effectiveColSpan is computed from colSpan. A value set from JSON, the property grid or Serializer goes to colSpan.
  public set effectiveColSpan(val: number) {
    this.colSpan = val;
  }
  /**
   * Specifies how many columns this survey element spans in the grid layout. Applies only if you set the `SurveyModel`'s [`gridLayoutEnabled`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#gridLayoutEnabled) property to `true` and define the [`gridLayoutColumns`](https://surveyjs.io/form-library/documentation/api-reference/page-model#gridLayoutColumns) array for the parent page or panel.
   *
   * Default value: 1
   */
  @property({ defaultValue: 1 }) colSpan: number;

  constructor(name: string) {
    super();
    this.setPropertyValueDirectly("name", this.getValidName(name));
  }
  protected onPropertyValueChanged(name: string, oldValue: any, newValue: any): void {
    super.onPropertyValueChanged(name, oldValue, newValue);
    const updateRootStyleProps = ["minWidth", "maxWidth", "renderWidth", "allowRootStyle", "parent"];
    if (updateRootStyleProps.indexOf(name) > -1) {
      this.updateRootStyle();
    }
    if (name === "state") {
      this.updateElementCss(false);
      this.notifyStateChanged(oldValue);
      if (this.stateChangedCallback)this.stateChangedCallback();
    }
    if (name === "isReadOnly") {
      this.onReadOnlyChanged();
    }
    if (name === "readOnlyMode") {
      this.onReadOnlyModeChanged();
    }
    if (name === "errors") {
      this.updateVisibleErrors();
    }
    if (name === "isSingleInRow") {
      this.updateElementCss(false);
    }
    if (name === "effectiveColSpan") {
      this.colSpan = newValue;
    }
  }
  protected isPropertyStoredInHash(name: string): boolean {
    return name !== "bindings";
  }
  protected getSkeletonComponentNameCore(): string {
    if (this.survey) {
      return this.survey.getSkeletonComponentName(this);
    }
    return "sv-skeleton";
  }
  protected canUpdateValueOnVisibleChanged(): boolean {
    return !this.isLoadingFromJson && !!this.survey && !this.survey.isSettingData();
  }
  private parentQuestionValue: E = null;
  /**
   * A Dynamic Panel, Dynamic Matrix, or Dropdown Matrix that includes the current question.
   *
   * This property is `null` for standalone questions.
   */
  public get parentQuestion(): E {
    return this.parentQuestionValue;
  }
  setParentQuestion(val: E): void {
    this.parentQuestionValue = val;
    this.onParentQuestionChanged();
  }
  protected onParentQuestionChanged(): void { }
  public getPanelInDesignMode(): PanelModel { return null; }
  public updateElementVisibility(): void {
    this.setPropertyValue("isVisible", this.isVisible);
  }

  public get skeletonComponentName(): string {
    return this.getSkeletonComponentNameCore();
  }
  /**
   * Gets and sets the survey element's expand state.
   *
   * Possible values:
   *
   * - `"default"` (default) - The survey element is displayed in full and cannot be collapsed in the UI.
   * - `"expanded"` - The survey element is displayed in full and can be collapsed in the UI.
   * - `"collapsed"` - The survey element displays only `title` and `description` and can be expanded in the UI.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/set-properties-on-multiple-questions-using-panel/ (linkStyle))
   * @hidefor PageModel
   * @see toggleState
   * @see collapse
   * @see expand
   * @see isCollapsed
   * @see isExpanded
   */
  public get state(): string {
    return this.getPropertyValue("state");
  }
  public set state(val: string) {
    this.setPropertyValue("state", val);
    this.renderedIsExpanded = !this.isCollapsed;
  }
  protected notifyStateChanged(prevState: string): void {
  }
  /**
   * Returns `true` if the survey element is collapsed.
   * @hidefor PageModel
   * @see state
   * @see toggleState
   * @see collapse
   * @see expand
   * @see isExpanded
   */
  public get isCollapsed(): boolean {
    return this.state === "collapsed" && !this.isDesignMode && !this.isSingleInputMode;
  }
  protected get isSingleInputMode(): boolean { return this.singleInput?.isSingleVisibleInput; }
  /**
   * Returns `true` if the survey element is expanded.
   * @hidefor PageModel
   * @see state
   * @see toggleState
   * @see collapse
   * @see expand
   * @see isCollapsed
   */
  public get isExpanded(): boolean {
    return this.state === "expanded" && !this.isSingleInputMode;
  }
  /**
   * Collapses the survey element.
   *
   * In collapsed state, the element displays only `title` and `description`.
   * @hidefor PageModel
   * @see title
   * @see description
   * @see state
   * @see toggleState
   * @see expand
   * @see isCollapsed
   * @see isExpanded
   */
  public collapse() {
    if (this.isDesignMode) return;
    this.state = "collapsed";
  }
  /**
   * Expands the survey element.
   * @see state
   * @see toggleState
   * @see collapse
   * @see isCollapsed
   * @see isExpanded
   */
  public expand() {
    this.state = "expanded";
  }
  /**
   * Toggles the survey element's `state` between collapsed and expanded.
   * @hidefor PageModel
   * @see state
   * @see collapse
   * @see expand
   * @see isCollapsed
   * @see isExpanded
   */
  public toggleState(): boolean {
    if (this.isCollapsed) {
      this.expand();
      return true;
    }
    if (this.isExpanded) {
      this.collapse();
      return false;
    }
    return true;
  }
  public get uiState(): IElementUIState {
    return this.getUIState();
  }
  public set uiState(data: IElementUIState) {
    this.setUIState(data);
  }
  protected getUIState(): IElementUIState {
    if (this.state !== "default") {
      return { collapsed: this.state === "collapsed" };
    }
    return undefined;
  }
  protected setUIState(data: IElementUIState): void {
    if (data && data.collapsed !== undefined) {
      this.state = data.collapsed ? "collapsed" : "expanded";
    }
  }
  public get shortcutText(): string {
    return this.title || this.name;
  }
  private titleToolbarValue: AdaptiveActionContainer;
  public getTitleToolbar(): AdaptiveActionContainer {
    if (!this.titleToolbarValue) {
      Base.runUntracked(() => {
        this.titleToolbarValue = <AdaptiveActionContainer>this.createActionContainer(true);
        this.titleToolbarValue.setActionsAppearance({ style: "neutral", size: "small", mode: "secondary" });
        this.titleToolbarValue.locOwner = this;
        this.titleToolbarValue.containerCss = (this.isPanel ? this.cssClasses.panel.titleBar : this.cssClasses.titleBar) || "sv-action-title-bar";
        this.titleToolbarValue.setItems(this.getTitleActions());
        this.titleToolbarValue.flushUpdates();
        this.titleToolbarValue.registerFunctionOnPropertyValueChanged("isEmpty", () => {
          this.resetHasVisibleTitleActions();
        });
      });
    }
    return this.titleToolbarValue;
  }
  protected createActionContainer(allowAdaptiveActions?: boolean): ActionContainer {
    return this.initActionContainer(allowAdaptiveActions ? new AdaptiveActionContainer() : new ActionContainer());
  }
  // Gives a container the survey's action bar classes, and this element as its owner when it has none.
  // The owner is how its actions reach the survey: without it an action's renderedId comes from the
  // shared fallback generator, which differs between the server and the client and breaks SSR hydration.
  protected initActionContainer<T extends ActionContainer>(actionContainer: T): T {
    if (this.survey && !!this.survey.getCss().actionBar) {
      actionContainer.cssClasses = this.survey.getCss().actionBar;
    }
    if (!actionContainer.locOwner) {
      actionContainer.locOwner = this;
    }
    return actionContainer;
  }
  public get titleActions(): Array<any> {
    return this.getArrayPropertyValue("titleActions");
  }
  private isTitleActionRequested: boolean;
  public getTitleActions(): Array<any> {
    if (!this.isTitleActionRequested) {
      this.updateTitleActions();
      this.isTitleActionRequested = true;
    }
    return this.titleActions;
  }
  protected getDefaultTitleActions(): Array<IAction> {
    return [];
  }
  private updateTitleActions() {
    let actions: Array<IAction> = this.getDefaultTitleActions();
    if (!!this.survey) {
      actions = this.titleSettings.getUpdatedElementTitleActions(this, actions);
    }
    if (Array.isArray(this.getPropertyValueWithoutDefault("titleActions"))) {
      this.setArrayPropertyValue("titleActions", actions);
    } else {
      //titleActions are requested lazily (hasTitleActions is read during rendering), do not notify UI subscribers on creating them
      const titleActions = this.titleActions;
      Array.prototype.push.apply(titleActions, actions);
    }
  }
  public locStrsChanged(changes?: ChangedKeys): void {
    super.locStrsChanged(changes);
    if (!!this.titleToolbarValue) {
      this.titleToolbarValue.locStrsChanged(changes);
    }
    // An error text can interpolate values ({calculatedValue}) the same way a title does.
    // Read the stored array only: the errors getter creates it, and it has no default value.
    const errors: Array<SurveyError> = this.getPropertyValueWithoutDefault("errors");
    errors?.forEach(err => err.updateRenderedText());
  }
  public get hasTitleActions(): boolean {
    return this.getTitleActions().length > 0;
  }
  public get hasVisibleTitleActions() {
    return this.getPropertyValue("hasVisibleTitleActions", undefined, () => {
      return this.hasTitleActions && this.getTitleToolbar().hasVisibleActions;
    });
  }
  private resetHasVisibleTitleActions() {
    this.resetPropertyValue("hasVisibleTitleActions");
  }
  public get hasTitleEvents(): boolean {
    return this.state !== undefined && this.state !== "default";
  }
  public get titleTabIndex(): number {
    return !this.isPage && this.state !== "default" ? 0 : undefined;
  }
  public get titleAriaExpanded(): any {
    if (this.isPage || this.state === "default") return undefined;
    return this.state === "expanded" ? "true" : "false";
  }

  public get titleAriaRole(): any {
    if (this.isPage || this.state === "default") return undefined;
    return "button";
  }

  public setSurveyImpl(value: ISurveyImpl, isLight?: boolean): void {
    this.surveyImplValue = value;
    if (!this.surveyImplValue) {
      this.setSurveyCore(null);
      this.surveyDataValue = null;
      this.textProcessorValue = null;
    } else {
      this.surveyDataValue = this.surveyImplValue.getSurveyData();
      this.setSurveyCore(this.surveyImplValue.getSurvey());
      this.textProcessorValue = this.createTextProcessor();
      this.onSetData();
    }
    if (!!this.survey) {
      this.resetDescriptionVisibility();
      this.clearCssClasses();
    }
    this.runWithoutAnimations(() => { this.renderedIsExpanded = !this.isCollapsed; });
  }
  public getValueGetterContext(): IValueGetterContext {
    const data = this.data;
    return !!data ? data.getValueGetterContext() : super.getValueGetterContext();
  }
  // The data context adds its own names ({row}, {panel}, {composite}). They are checked next to the
  // keys, not merged into them, and the context reads the raw keys
  protected canSkipExpressionByKeys(runner: any, keys: any, vars?: string[], isClearedKeyChanged?: boolean): boolean {
    if (!keys) return false;
    const data = this.data;
    if (!!data) {
      const dataContext = data.getValueGetterContext();
      if (typeof dataContext?.getContextKeys === "function") {
        const changedKeys = this.getChangedKeys(keys);
        return super.canSkipExpressionByKeys(runner, changedKeys, vars, isClearedKeyChanged, dataContext.getContextKeys(changedKeys.keys));
      }
    }
    return super.canSkipExpressionByKeys(runner, keys, vars, isClearedKeyChanged);
  }
  // ILocalizableOwner: the names the data context adds ({row}, {panel}, {composite}), the way
  // canSkipExpressionByKeys reads them. Kept for the walk of one value change: every string of the
  // element is checked against the same changes.
  private textContextKeys: { changes: ChangedKeys, keys: HashTable<any> };
  public getTextContextKeys(changes: ChangedKeys): HashTable<any> {
    if (changes.isUnknown) return undefined;
    const cached = this.textContextKeys;
    if (!!cached && cached.changes === changes) return cached.keys;
    let keys: HashTable<any> = undefined;
    const data: any = this.data;
    // The survey's context adds no names
    if (!!data && !data.isSurvey && typeof data.getValueGetterContext === "function") {
      const dataContext = data.getValueGetterContext();
      if (typeof dataContext?.getContextKeys === "function") {
        keys = dataContext.getContextKeys(changes.keys);
      }
    }
    this.textContextKeys = { changes: changes, keys: keys };
    return keys;
  }
  protected get shouldHandleFocusScroll(): boolean {
    return !!(this.survey as SurveyModel)?.autoCenterFocusedQuestion;
  }
  protected createTextProcessor(): ITextProcessor {
    return this.surveyImplValue.getTextProcessor();
  }
  protected canRunConditions(): boolean {
    return super.canRunConditions() && !!this.data;
  }
  public getDataFilteredProperties(): any {
    var props = !!this.data ? this.data.getFilteredProperties() : {};
    props.question = this;
    return props;
  }
  protected get surveyImpl() {
    return this.surveyImplValue;
  }
  public get data(): ISurveyData {
    return this.surveyDataValue;
  }
  // Nested data. The data scope that holds this element's own value, as its data tells (ISurveyData.getDataScope):
  // the survey's root, the nearest active PanelDataScope above it, its record item or its composite's content.
  public getValueScope(): IDataScope {
    return getDataHolder(this.data) || getDataScopeHost(this.survey)?.getRootDataScope();
  }
  // The keys from the survey data down to this element's value: ["q1"], ["page1", "address", "street"].
  // Empty for an element with no key of its own (a container that does not nest).
  public getDataPath(): Array<string> {
    const key = this.getDataKey();
    const scope = !!key ? this.getValueScope() : null;
    if (!scope) return [];
    const res = scope.getDataPath();
    res.push(key);
    return res;
  }
  // The element's own key in its value scope: a question's value name, a nesting container's key.
  protected getDataKey(): string {
    return "";
  }
  /**
   * Returns the survey object.
   */
  public get survey(): ISurvey {
    return this.getSurvey();
  }
  public get titleSettings(): ISurveyTitleSettings {
    return this.survey as ISurveyTitleSettings;
  }
  public get lifecycleCallbacks(): ISurveyElementLifecycle {
    return this.survey as ISurveyElementLifecycle;
  }
  public get cssCallbacks(): ISurveyCssCallbacks {
    return this.survey as ISurveyCssCallbacks;
  }
  public get singleInput(): ISurveySingleInput {
    return this.survey as ISurveySingleInput;
  }
  public getSurvey(live: boolean = false): ISurvey {
    if (!!this.surveyValue) return this.surveyValue;
    if (!!this.surveyImplValue) {
      this.setSurveyCore(this.surveyImplValue.getSurvey());
    }
    return this.surveyValue;
  }
  protected setSurveyCore(value: ISurvey): void {
    this.surveyValue = value;
    if (!!this.surveyChangedCallback) {
      this.surveyChangedCallback();
    }
  }
  public get skeletonHeight(): string {
    let skeletonHeight: string = undefined;
    if (!!this.survey && (this.survey as any).skeletonHeight) {
      skeletonHeight = (this.survey as any).skeletonHeight + "px";
    }
    return skeletonHeight;
  }
  public isContentElement: boolean = false;
  public isEditableTemplateElement: boolean = false;
  public isInteractiveDesignElement: boolean = true;
  protected get isInternal(): boolean {
    return this.isContentElement;
  }
  public get areInvisibleElementsShowing(): boolean {
    const pQ = this.parentQuestion as any;
    if (!!pQ && pQ.areInvisibleElementsShowing === false) return false;
    return !!this.survey && this.survey.areInvisibleElementsShowing && (!this.isDesignMode || !this.isContentElement);
  }
  public get isVisible(): boolean {
    return true;
  }
  // The element and every element above it are visible. A nested element (a dynamic panel's inner panel,
  // a matrix cell) has no parent, so the walk goes on through its owner question. The parent chain of a
  // matrix detail panel or a composite's content panel ends before the owner question, and a choice panel's
  // parent skips it, so the owner is checked on its own there. When the parent leads to the same owner,
  // the walk reaches it anyway and the extra check is skipped.
  public get isVisibleWithParents(): boolean {
    let el: SurveyElement = this;
    while(!!el) {
      if (!el.isVisible) return false;
      const owner = <SurveyElement><any>el.parentQuestion;
      const parent: any = el.parent;
      if (!!owner && !!parent && parent.parentQuestion !== owner && !owner.isVisibleWithParents) return false;
      el = <SurveyElement><any>(parent || owner);
    }
    return true;
  }
  /**
   * Returns `true` if the survey element or its parent element is read-only.
   *
   * If you want to switch a survey element to the read-only state based on a condition, specify the [`enableIf`](https://surveyjs.io/form-library/documentation/question#enableIf) property. Refer to the following help topic for information: [Conditional Visibility](https://surveyjs.io/form-library/documentation/design-survey-conditional-logic#conditional-visibility).
   * @see readOnly
   * @see readOnlyMode
   * @readonly
   */
  public get isReadOnly(): boolean {
    return this.readOnly;
  }
  /**
   * Makes the survey element read-only.
   *
   * If you want to switch a survey element to the read-only state based on a condition, specify the [`enableIf`](https://surveyjs.io/form-library/documentation/question#enableIf) property. Refer to the following help topic for information: [Conditional Visibility](https://surveyjs.io/form-library/documentation/design-survey-conditional-logic#conditional-visibility).
   * @see readOnlyMode
   * @see isReadOnly
   */
  public get readOnly(): boolean {
    return this.getPropertyValue("readOnly");
  }
  public set readOnly(val: boolean) {
    if (this.readOnly == val) return;
    this.setPropertyValue("readOnly", val);
    if (!this.isLoadingFromJson) {
      this.setPropertyValue("isReadOnly", this.isReadOnly);
    }
  }
  /**
   * Specifies how the survey element is displayed when it is read-only.
   *
   * Possible values:
   *
   * - `"default"` (default) - Inherits the mode from the parent panel, page, or survey, in this order.
   * - `"readonly"` - Displays the usual input controls, but disabled for editing.
   * - `"view"` - Displays answers as plain text or other non-interactive visuals.
   *
   * This property applies only when the survey element is read-only, including when this state is inherited from a parent element or the survey.
   *
   * To make the element read-only, set its [`readOnly`](#readOnly) property to `true` or specify an [`enableIf`](#enableIf) condition that evaluates to `false`.
   * @see isReadOnly
   * @since 3.2.4
   */
  public get readOnlyMode(): "default" | "readonly" | "view" {
    return this.getPropertyValue("readOnlyMode");
  }
  public set readOnlyMode(val: "default" | "readonly" | "view") {
    this.setPropertyValue("readOnlyMode", val);
  }
  public getReadOnlyMode(): "readonly" | "view" {
    const own = this.readOnlyMode;
    if (own === "view" || own === "readonly") return own;
    const owner = <SurveyElement><any>(this.parent || this.parentQuestion);
    if (!!owner) return owner.getReadOnlyMode();
    return !!this.survey ? this.survey.getReadOnlyMode() : "readonly";
  }
  // Called down the element tree when readOnlyMode changes on the element or on any of its ancestors.
  public onReadOnlyModeChanged(): void { }
  protected onReadOnlyChanged() {
    if (!!this.readOnlyChangedCallback) {
      this.readOnlyChangedCallback();
    }
  }
  private get css(): any {
    return !!this.survey ? this.survey.getCss() : {};
  }
  public get cssClassesValue(): any {
    return this.getPropertyValue("cssClassesValue", undefined, () => this.createCssClassesValue());
  }
  private isCalculatingCssClasses: boolean;
  private createCssClassesValue(): any {
    const callOnCalc = this.isCalculatingCssClasses;
    this.isCalculatingCssClasses = true;
    try {
      const res = this.calcCssClasses(this.css);
      if (!callOnCalc) {
        this.onCalcCssClasses(res);
      }
      this.updateElementCssCore(res);
      return res;
    } finally {
      this.isCalculatingCssClasses = false;
    }
  }
  protected onCalcCssClasses(classes: any): void {}
  /**
   * Returns an object in which keys are UI elements and values are CSS classes applied to them.
   *
   * Use the following events of the [`SurveyModel`](https://surveyjs.io/form-library/documentation/surveymodel) object to override CSS classes:
   *
   * - [`onUpdateQuestionCssClasses`](https://surveyjs.io/form-library/documentation/surveymodel#onUpdateQuestionCssClasses)
   * - [`onUpdatePanelCssClasses`](https://surveyjs.io/form-library/documentation/surveymodel#onUpdatePanelCssClasses)
   * - [`onUpdatePageCssClasses`](https://surveyjs.io/form-library/documentation/surveymodel#onUpdatePageCssClasses)
   * - [`onUpdateChoiceItemCss`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#onUpdateChoiceItemCss)
   *
   * [View Demo](https://surveyjs.io/form-library/examples/customize-survey-with-css/ (linkStyle))
   */
  public get cssClasses(): any {
    if (!this.survey || this.isDisposed) return this.calcCssClasses(this.css);
    return this.cssClassesValue;
  }
  public get cssTitleNumber(): any {
    const css = this.cssClasses;
    if (css.number) return css.number;
    return css.panel ? css.panel.number : undefined;
  }
  public get cssRequiredMark(): any {
    const css = this.cssClasses;
    return css.requiredMark || (css.panel && css.panel.requiredMark);
  }
  public get showTitleExpandableSvg(): boolean {
    return this.state !== "default" && !this.isSingleInputMode;
  }
  public get titleExpandableSvgIconName(): string {
    return this.isExpanded ? "icon-collapse-16x16" : "icon-expand-16x16";
  }
  public getCssTitleExpandableSvgContainer(): string {
    return this.cssClasses.titleExpandableSvgContainer;
  }
  public getCssTitleExpandableSvg(): string {
    return this.cssClasses.titleExpandableSvg;
  }
  protected calcCssClasses(css: any): any { return undefined; }
  protected updateElementCssCore(cssClasses: any): void { }
  public get cssError(): string { return ""; }
  public updateElementCss(reNew?: boolean): void {
    this.clearCssClasses();
  }
  protected clearCssClasses(): void {
    this.resetPropertyValue("cssClassesValue");
  }
  protected getIsLoadingFromJson(): boolean {
    if (super.getIsLoadingFromJson()) return true;
    return this.surveyValue ? this.surveyValue.isLoadingFromJson : false;
  }
  /**
   * A survey element identifier.
   *
   * > Question names must be unique.
   */
  public get name(): string {
    return this.getPropertyValue("name", "");
  }
  public set name(val: string) {
    var oldValue = this.name;
    val = this.getValidName(val);
    this.dataKeyChanging("name", val);
    this.setPropertyValue("name", val);
    if (oldValue !== this.name) {
      this.markParentQuestionListDirty();
    }
    if (!this.isLoadingFromJson && !!oldValue) {
      this.onNameChanged(oldValue);
    }
  }
  // Calls survey.onDataKeyChangingCallback before propName ("name" or "valueName") becomes val, when the data key
  // changes. The value is checked as setPropertyValue checks it (makeNameValid), so newKey is the key after the set.
  protected dataKeyChanging(propName: string, val: any): void {
    const callback = this.survey?.onDataKeyChangingCallback;
    if (!callback || this.isLoadingFromJson) return;
    const prop = this.getPropertyByName(propName);
    if (!!prop) val = prop.settingValue(this, val);
    const valueName = this.getPropertyValue("valueName", "");
    const oldKey = this.getDataKeyFor(valueName, this.name);
    const newKey = propName === "name" ? this.getDataKeyFor(valueName, val) : this.getDataKeyFor(val, this.name);
    if (!!oldKey && !!newKey && oldKey !== newKey) {
      callback(this, oldKey, newKey);
    }
  }
  // The data key the element would have with these valueName and name; "" for an element that has none.
  protected getDataKeyFor(valueName: string, name: string): string {
    return "";
  }
  protected getValidName(name: string): string {
    // A number is valid JSON for a name, so it is kept as its string. Any other value that is not a string is not a name.
    if (typeof name === "number") name = String(name);
    else if (name !== undefined && name !== null && typeof name !== "string") name = "";
    if (!!name) {
      name = name.trim();
      const sep = settings.itemValueSeparator;
      if (!!sep && name.indexOf(sep) > -1) {
        name = name.replace(sep, "");
      }
    }
    return name;
  }
  protected onNameChanged(oldValue: string) { }
  // The parent panels index their questions by value name (PanelModelBase.getQuestionsByValueName),
  // also while loading and without a survey.
  protected markParentQuestionListDirty(): void {
    const parent = this.parent;
    if (!!parent && !!parent.markQuestionListDirty) {
      parent.markQuestionListDirty();
    }
  }
  protected updateBindingValue(valueName: string, value: any) {
    if (
      !!this.data &&
      !this.isTwoValueEquals(value, this.data.getValue(valueName))
    ) {
      this.data.setValue(valueName, value, false);
    }
  }
  /**
   * Validation errors. Call the `validate()` method to validate survey element data.
   * @see validate
   */
  public get errors(): Array<SurveyError> {
    return this.getArrayPropertyValue("errors");
  }
  public set errors(val: Array<SurveyError>) {
    const isEmptied = this.errors.length > 0 && val.length === 0;
    this.setArrayPropertyValue("errors", val);
    if (isEmptied) {
      this.updateContainsErrors();
    }
  }
  public get renderedErrors(): Array<SurveyError> {
    return this.getArrayPropertyValue("renderedErrors");
  }
  public set renderedErrors(val: Array<SurveyError>) {
    this.setArrayPropertyValue("renderedErrors", val);
  }
  public calcRenderedErrors(): Array<SurveyError> {
    const currentType = this.currentNotificationType;
    return this.errors.filter((e=> {
      return e.visible && e.notificationType === currentType;
    }));
  }
  public get currentNotificationType(): string {
    return this.getPropertyValue("currentNotificationType", undefined, () => this.calcCurrentNotificationType());
  }
  private calcCurrentNotificationType(): string {
    let currentType = "";
    const types = ["info", "warning", "error"];

    for (let i = 0; i < this.errors.length; i++) {
      const error = this.errors[i];
      if (!error.visible) continue;
      const newType = error.notificationType;
      if (!currentType) { currentType = newType; continue; }
      const newTypeIndex = types.indexOf(newType);
      const currentTypeIndex = types.indexOf(currentType);
      if (newTypeIndex > currentTypeIndex) currentType = newType;
    }
    return currentType;
  }
  @property({ defaultValue: false }) hasVisibleErrors: boolean;
  protected updateVisibleErrors() {
    this.resetPropertyValue("currentNotificationType");
    var counter = 0;
    for (var i = 0; i < this.errors.length; i++) {
      if (this.errors[i].visible) counter++;
    }
    this.hasVisibleErrors = counter > 0;
    this.renderedErrors = this.calcRenderedErrors();
  }
  /**
   * Returns `true` if the survey element or its child elements have validation errors.
   *
   * This property contains the result of the most recent validation. This result may be outdated. Call the `validate` method to get an up-to-date value.
   * @see errors
   */
  public get containsErrors(): boolean {
    return this.getPropertyValue("containsErrors", false);
  }
  public updateContainsErrors() {
    this.setPropertyValue("containsErrors", this.getContainsErrors());
  }
  protected getContainsErrors(): boolean {
    return this.errors.length > 0;
  }
  public get selectedElementInDesign(): SurveyElement {
    return this.selectedElementInDesignValue;
  }
  public set selectedElementInDesign(val: SurveyElement) {
    this.selectedElementInDesignValue = val;
  }
  public updateCustomWidgets(): void { }

  public onSurveyLoad(): void { }
  private wasRenderedValue: boolean;
  public get wasRendered(): boolean { return !!this.wasRenderedValue; }
  protected resetWasRendered(): void {
    this.wasRenderedValue = false;
  }
  public onFirstRendering(): void {
    if (!this.wasRendered && !this.isLoadingFromJson) {
      this.wasRenderedValue = true;
      this.onFirstRenderingCore();
    }
  }
  protected onFirstRenderingCore(): void {}
  endLoadingFromJson(): void {
    super.endLoadingFromJson();
    if (!this.survey) {
      this.onSurveyLoad();
    }
  }
  public setVisibleIndex(index: number): number {
    return 0;
  }
  protected getPageVisibleIndex(): number { return -1; }
  protected getStartIndex(): string {
    if (!!this.parent) return this.parent.getQuestionStartIndex();
    if (!!this.survey) return this.titleSettings.getQuestionStartIndex(this.getPageVisibleIndex());
    return "";
  }
  public delete(doDispose: boolean): void { }
  //ILocalizableOwner
  locOwner: ILocalizableOwner;
  /**
   * Returns the survey's [locale](https://surveyjs.io/form-library/documentation/surveymodel#locale).
   *
   * If a default locale is used, this method returns an empty string. To get the applied locale in this case, use the following code:
   *
   * ```js
   * import { surveyLocalization } from 'survey-core';
   * const defaultLocale = surveyLocalization.defaultLocale;
   * ```
   *
   * @see [Localization & Globalization](https://surveyjs.io/form-library/documentation/localization)
   */
  public getLocale(): string {
    return this.survey
      ? (<ILocalizableOwner>(<any>this.survey)).getLocale()
      : this.locOwner
        ? this.locOwner.getLocale()
        : "";
  }
  public getMarkdownHtml(text: string, name: string, item?: any): string {
    return this.survey
      ? this.survey.getSurveyMarkdownHtml(this, text, name, item)
      : this.locOwner
        ? this.locOwner.getMarkdownHtml(text, name, item)
        : undefined;
  }
  public getRenderer(name: string, item?: ItemValue): string {
    return this.survey && typeof this.survey.getRendererForString === "function"
      ? this.survey.getRendererForString(this, name, item)
      : this.locOwner && typeof this.locOwner.getRenderer === "function"
        ? this.locOwner.getRenderer(name)
        : null;
  }
  public getRendererContext(locStr: LocalizableString, item?: ItemValue): any {
    return this.survey && typeof this.survey.getRendererContextForString === "function"
      ? this.survey.getRendererContextForString(this, locStr, item)
      : this.locOwner && typeof this.locOwner.getRendererContext === "function"
        ? this.locOwner.getRendererContext(locStr)
        : locStr;
  }
  public getProcessedText(text: string, context?: any): string {
    if (this.isLoadingFromJson) return text;
    if (this.textProcessor)
      return this.textProcessor.processTextEx(
        { text: text, returnDisplayValue: this.getUseDisplayValuesInDynamicTexts(), context: context || this, doEncoding: false }
      ).text;
    if (this.locOwner) return this.locOwner.getProcessedText(text, context);
    return text;
  }
  protected getUseDisplayValuesInDynamicTexts(): boolean { return true; }
  protected removeSelfFromList(list: Array<any>) {
    if (!list || !Array.isArray(list)) return;
    const index: number = list.indexOf(this);
    if (index > -1) {
      list.splice(index, 1);
    }
  }
  protected get textProcessor(): ITextProcessor {
    return this.textProcessorValue;
  }
  protected onSetData(): void { }
  public get parent(): IPanel {
    return this.getPropertyValue("parent", null);
  }
  public set parent(val: IPanel) {
    this.setPropertyValue("parent", val);
  }

  protected getPage(parent: IPanel): IPage {
    while(parent && parent.parent) parent = parent.parent;
    if (parent && parent.isPage) return <IPage>(<any>parent);
    return null;
  }
  protected moveToBase(
    parent: IPanel,
    container: IPanel,
    insertBefore: any = null
  ): boolean {
    if (!container) return false;
    parent.removeElement(<IElement>(<any>this));
    let index = -1;
    if (Helpers.isNumber(insertBefore)) {
      index = parseInt(insertBefore);
    }
    if (index == -1 && !!insertBefore && !!insertBefore.getType) {
      index = container.indexOf(insertBefore);
    }
    container.addElement(<IElement>(<any>this), index);
    return true;
  }

  protected setPage(parent: IPanel, newPage: IPage): void {
    const oldPage: IPage = this.getPage(parent);
    (<any>this).prevSurvey = this.survey;

    //fix for the creator v1: https://github.com/surveyjs/survey-creator/issues/1744
    if (typeof newPage === "string") {
      const survey = this.getSurvey();
      survey.pages.forEach((page: IPage) => {
        if (<any>newPage === page.name) newPage = page;
      });
    }
    // A page name that does not resolve, such as a page that is not loaded yet, leaves the element where it is.
    if (!!newPage && typeof newPage.addElement !== "function") {
      (<any>this).prevSurvey = undefined;
      return;
    }

    // The same page: nothing moves, and the element's later removals and adds notify the survey again.
    if (oldPage === newPage) {
      (<any>this).prevSurvey = undefined;
      return;
    }
    if (parent) parent.removeElement(<IElement>(<any>this));
    if (newPage) {
      newPage.addElement(<IElement>(<any>this), -1);
    }
    (<any>this).prevSurvey = undefined;
    // The move sent no add or remove notification: the data scopes' instances follow the element.
    getDataScopeHost(this.survey)?.getRootDataScope().elementMoved(<IElement>(<any>this));
  }
  protected getSearchableLocKeys(keys: Array<string>) {
    keys.push("title");
    keys.push("description");
  }
  public get hasParent() {
    return (this.parent && !this.parent.isPage) || (this.parent === undefined);
  }
  @property({ defaultValue: true }) isSingleInRow: boolean;

  private shouldAddRunnerStyles(): boolean {
    return !this.isDesignMode;
  }

  public isInternalNested: boolean;
  private canHaveFrameStyles() {
    if (<any>this.singleInput?.currentSingleElement === this) return true;
    if (this.isInternalNested === true) return false;
    return (this.parent !== undefined && (!this.hasParent || this.parent && (this.parent as PanelModel).showPanelAsPage));
  }

  protected getHasFrameV2(): boolean {
    return this.shouldAddRunnerStyles() && this.canHaveFrameStyles();
  }
  protected getIsNested(): boolean {
    return this.shouldAddRunnerStyles() && !this.canHaveFrameStyles();
  }
  protected getCssRoot(cssClasses: { [index: string]: string }): string {
    const isExpanadable = !!this.isCollapsed || !!this.isExpanded;
    return toCssClasses(
      this.getHasFrameV2() && cssClasses.withFrame,
      !!this.isCollapsed && cssClasses.collapsed,
      isExpanadable && this.isAnimatingCollapseExpand && cssClasses.expandableAnimating,
      !!this.isExpanded && this.renderedIsExpanded && cssClasses.expanded,
      isExpanadable && cssClasses.expandable,
      this.getIsNested() && cssClasses.nested
    );
  }

  /**
   * Sets survey element width in CSS values.
   *
   * Default value: ""
   * @see minWidth
   * @see maxWidth
  */
  @property({ defaultValue: "" }) width: string;
  /**
   * Gets or sets minimum survey element width in CSS values.
   *
   * Default value: "" (the element uses the theme's `--sjs-element-min-width` value)
   * @see maxWidth
   * @see renderWidth
   * @see width
   */
  @property({ defaultValue: "" }) minWidth: string;
  /**
   * Gets or sets maximum survey element width in CSS values.
   *
   * Default value: "" (the element width is not limited)
   * @see minWidth
   * @see renderWidth
   * @see width
   */
  @property({ defaultValue: "" }) maxWidth: string;

  /**
   * Returns a calculated width of the rendered survey element in CSS values.
   * @see width
   * @see minWidth
   * @see maxWidth
   */
  @property({ defaultValue: "" }) renderWidth: string;

  /**
   * Increases or decreases an indent of survey element content from the left edge. Accepts positive integer values and 0.
   */
  @property() indent: number;
  @property({ defaultValue: 0 }) rightIndent: number;
  public getRootStyle(): object {
    const style: any = {};
    if (!!this.paddingLeft) { style["--sv-element-add-padding-left"] = this.paddingLeft; }
    if (!!this.paddingRight) { style["--sv-element-add-padding-right"] = this.paddingRight; }
    return style;
  }
  get paddingLeft(): string {
    return this.getPropertyValue("paddingLeft", undefined, () => this.calcPaddingLeft());
  }
  protected calcPaddingLeft(): string {
    return "";
  }
  get paddingRight(): string {
    return this.getPropertyValue("paddingRight", undefined, () => this.calcPaddingRight());
  }
  set paddingRight(val: string) {
    this.setPropertyValue("paddingRight", val);
  }
  protected calcPaddingRight(): string {
    return "";
  }
  protected resetIndents(): void {
    this.resetPropertyValue("paddingLeft");
    this.resetPropertyValue("paddingRight");
  }

  @property({ defaultValue: true }) allowRootStyle: boolean;
  public get rootStyle(): any {
    return this.getPropertyValue("rootStyle", undefined, () => this.calcRootStyle());
  }
  public set rootStyle(val: any) { this.setPropertyValue("rootStyle", val); }
  public updateRootStyle(): void {
    if (!this.getPropertyValueWithoutDefault("rootStyle")) {
      this.resetPropertyValue("effectiveColSpan");
    } else {
      this.setRootStyle();
    }
  }
  private setRootStyle() {
    const style = this.calcRootStyle();
    if (!Helpers.isTwoValueEquals(this.rootStyle, style)) {
      this.rootStyle = style;
    }
  }
  /**
   * A total width, in percent, of the grid layout columns this element occupies, or 0 when the grid layout is disabled.
   */
  private get gridColumnsWidth(): number {
    if (!this.parent) return 0;
    const columns = this.parent.getColumsForElement(this as any);
    return columns.reduce((sum, col) => col.effectiveWidth + sum, 0);
  }
  /**
   * Returns `true` if the element occupies a part of a grid layout row. Such elements are sized by their columns.
   */
  public get isInGridColumn(): boolean {
    const width = this.gridColumnsWidth;
    return !!width && width !== 100;
  }
  /**
   * Returns `false` for elements that shrink to their content instead of getting the default element min-width.
   */
  protected get hasMinWidth(): boolean { return true; }
  /**
   * The default element min-width, which makes an element wrap onto its own row when the row gets too narrow,
   * applies only to elements sized by the flex basis. Grid columns and panels shrink to their content instead.
   * An element with its own minWidth replaces the default with an inline style.
   */
  private get hasDefaultMinWidth(): boolean {
    return this.hasMinWidth && !this.minWidth && !this.isInGridColumn && this.allowRootStyle && !!this.renderWidth;
  }
  public getWrapperCss(): string {
    const css = this.survey?.getCss() || {};
    return toCssClasses(css.elementWrapper, this.hasDefaultMinWidth && css.elementWrapperMinWidth, this.cssClasses.questionWrapper);
  }
  /**
   * Returns the minWidth CSS value for an element that overrides the default min-width. It is scaled the same way as the theme's default.
   */
  private calcMinWidth(): string {
    if (!this.minWidth) return "";
    let minWidth = "" + this.minWidth;
    if (minWidth === "auto") return "";
    if (minWidth.indexOf("px") > -1 && !!this.survey) {
      const minWidthNum = parseFloat(minWidth.replace("px", ""));
      if (!isNaN(minWidthNum)) {
        minWidth = minWidthNum * (this.survey as any).widthScale / 100 + "px";
      }
    }
    return "min(100%, " + minWidth + ")";
  }
  protected calcRootStyle(): any {
    const style: { [index: string]: any } = {};
    const gridWidth = this.gridColumnsWidth;
    if (!!gridWidth && gridWidth !== 100) {
      style["flexGrow"] = 1;
      style["flexShrink"] = 0;
      style["flexBasis"] = gridWidth + "%";
    } else if (this.allowRootStyle && this.renderWidth) {
      style["flexGrow"] = 1;
      style["flexShrink"] = 1;
      style["flexBasis"] = this.renderWidth;
    }
    if (Object.keys(style).length > 0) {
      const minWidth = this.calcMinWidth();
      if (!!minWidth) {
        style["minWidth"] = minWidth;
      }
      if (!!this.maxWidth) {
        style["maxWidth"] = this.maxWidth;
      }
    }
    return style;
  }
  private isContainsSelection(el: any) {
    let elementWithSelection: any = undefined;
    const _document = DomDocumentHelper.getDocument();
    if (DomDocumentHelper.isAvailable() && !!_document && (_document as any)["selection"]) {
      elementWithSelection = (_document as any)["selection"].createRange().parentElement();
    } else {
      var selection = DomWindowHelper.getSelection();
      if (!!selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        if (range.startOffset !== range.endOffset) {
          elementWithSelection = range.startContainer.parentNode;
        }
      }
    }
    return elementWithSelection == el;
  }
  public get clickTitleFunction(): any {
    if (this.needClickTitleFunction()) {
      return (event?: MouseEvent) => {
        (event as any).isHandledByTitle = true;
        if (!!event && this.isContainsSelection(event.target)) {
          return;
        }
        return this.processTitleClick();
      };
    }
    return undefined;
  }
  protected needClickTitleFunction(): boolean {
    return this.state !== "default" && this.state !== "collapsed";
  }
  protected needClickRootFunction(): boolean {
    return this.state == "collapsed";
  }
  protected processTitleClick() {
    if (this.state !== "default") {
      this.toggleState();
    }
  }
  public get clickRootFunction(): any {
    if (this.needClickRootFunction()) {
      return (event?: MouseEvent) => {
        if ((event as any).isHandledByTitle) {
          delete (event as any).isHandledByTitle;
          return;
        }
        if (!!event && this.isContainsSelection(event.target)) {
          return;
        }
        return this.processTitleClick();
      };
    }
    return undefined;
  }
  public get hasAdditionalTitleToolbar(): boolean {
    return false;
  }
  public get additionalTitleToolbar(): ActionContainer {
    return this.getAdditionalTitleToolbar();
  }
  protected getAdditionalTitleToolbar(): ActionContainer | null {
    return null;
  }
  protected getCssHeader(cssClasses: any): string {
    const isExpandable = this.state !== "default";
    return toCssClasses(cssClasses.header, isExpandable && cssClasses.headerExpandable);
  }
  protected getCssTitle(cssClasses: any): string {
    if (!cssClasses) return "";
    const isExpandable = this.state !== "default";
    const numInlineLimit = 4;
    return toCssClasses(
      cssClasses.title,
      (((<any>this).no || "").length > numInlineLimit || isExpandable) && cssClasses.titleNumInline,
      isExpandable && cssClasses.titleExpandable,
      this.isExpanded && cssClasses.titleExpanded,
      this.isCollapsed && cssClasses.titleCollapsed,
      this.isDisabledStyle && cssClasses.titleDisabled,
      this.isReadOnly && cssClasses.titleReadOnly,
      this.containsErrors && cssClasses.titleOnError
    );
  }
  public get isDisabledStyle(): boolean {
    return this.getIsDisableAndReadOnlyStyles(false)[1];
  }
  public get isReadOnlyStyle(): boolean {
    return this.getIsDisableAndReadOnlyStyles(false)[0];
  }
  protected getIsDisableAndReadOnlyStyles(itemReadOnly: boolean): Array<boolean> {
    const isPreview = this.isPreviewStyle;
    const isReadOnly = itemReadOnly || this.isReadOnly;
    const isReadOnlyStyle = isReadOnly && !isPreview;
    // const isDisableStyle = this.isDefaultV2Theme && (isReadOnly || isPreview); this was useful for the old theme
    return [isReadOnlyStyle, false];
  }
  public get isPreviewStyle(): boolean {
    return !!this.survey && this.survey.state === "preview";
  }
  public localeChanged(): void {
    super.localeChanged();
    this.resetDescriptionVisibility();
    if (this.errors.length > 0) {
      this.errors.forEach(err => {
        err.updateText();
      });
    }
  }

  private wrapperElement?: HTMLElement;
  public setWrapperElement(element?: HTMLElement) {
    this.wrapperElement = element;
  }
  public getWrapperElement(): HTMLElement {
    return this.wrapperElement;
  }

  @property() private _renderedIsExpanded: boolean = true;
  private _isAnimatingCollapseExpand: boolean = false;
  private set isAnimatingCollapseExpand(val: boolean) {
    if (val !== this._isAnimatingCollapseExpand) {
      this._isAnimatingCollapseExpand = val;
      this.updateElementCss(false);
    }
  }
  private get isAnimatingCollapseExpand() {
    return this._isAnimatingCollapseExpand || this._renderedIsExpanded != this.isExpanded;
  }
  protected notifyElementContentVisibilityChanged() {
    if (this.survey) {
      this.lifecycleCallbacks.elementContentVisibilityChanged(this);
    }
  }
  protected onElementExpanded(elementIsRendered: boolean) {
    this.notifyElementContentVisibilityChanged();
  }
  protected onElementCollapsed() {
    this.notifyElementContentVisibilityChanged();
  }
  private getExpandCollapseAnimationOptions(): IAnimationConsumer {
    const beforeRunAnimation = (el: HTMLElement) => {
      this.isAnimatingCollapseExpand = true;
      prepareElementForVerticalAnimation(el);
    };
    const afterRunAnimation = (el: HTMLElement) => {
      this.isAnimatingCollapseExpand = false;
      cleanHtmlElementAfterAnimation(el);
    };
    return {
      getRerenderEvent: () => this.onElementRerendered,
      getEnterOptions: () => {
        const cssClasses = this.isPanel ? this.cssClasses.panel : this.cssClasses;
        return {
          cssClass: cssClasses.contentEnter,
          onBeforeRunAnimation: beforeRunAnimation,
          onAfterRunAnimation: (el) => {
            afterRunAnimation(el);
            this.onElementExpanded(true);
          },
        };
      },
      getLeaveOptions: () => {
        const cssClasses = this.isPanel ? this.cssClasses.panel : this.cssClasses;
        return {
          cssClass: cssClasses.contentLeave,
          onBeforeRunAnimation: beforeRunAnimation,
          onAfterRunAnimation: (el) => {
            afterRunAnimation(el);
            this.onElementCollapsed();
          },
        };
      },
      getAnimatedElement: () => {
        const cssClasses = this.isPanel ? this.cssClasses.panel : this.cssClasses;
        if (cssClasses.expandableContent) {
          const selector = classesToSelector(cssClasses.expandableContent);
          if (selector) {
            return this.rootElement?.querySelector(`:scope ${selector}`);
          }
        }
        return undefined;
      },
      isAnimationEnabled: () => this.isExpandCollapseAnimationEnabled
    };
  }

  private get isExpandCollapseAnimationEnabled() {
    return this.animationAllowed && !this.isDesignMode;
  }

  private animationCollapsed = new AnimationBoolean(this.getExpandCollapseAnimationOptions(), (val) => {
    this._renderedIsExpanded = val;
    if (this.animationAllowed) {
      if (val) {
        this.isAnimatingCollapseExpand = true;
      } else {
        this.updateElementCss(false);
      }
    }
  }, () => this.renderedIsExpanded);
  public set renderedIsExpanded(val: boolean) {
    const oldValue = this._renderedIsExpanded;
    this.animationCollapsed.sync(val);
    if (!this.isExpandCollapseAnimationEnabled) {
      if (oldValue !== val) {
        if (!oldValue)
          this.onElementExpanded(false);
        else
          this.onElementCollapsed();
      }
    }
  }

  public get renderedIsExpanded(): boolean {
    return !!this._renderedIsExpanded;
  }
  protected getIsAnimationAllowed(): boolean {
    return super.getIsAnimationAllowed() && !!this.survey && !(this.survey as SurveyModel)["isEndLoadingFromJson"];
  }

  public onAfterRenderElement: EventBase<SurveyElement<E>, any> = this.addEvent<SurveyElement<E>, any>();
  protected rootElement: HTMLElement;
  public afterRenderCore(element: HTMLElement): void {
    this.rootElement = element;
    this.onAfterRenderElement.fire(this, { htmlElement: element });
  }
  public beforeDestroy() {
    this.rootElement = undefined;
  }

  public dispose(): void {
    super.dispose();
    if (this.titleToolbarValue) {
      this.titleToolbarValue.dispose();
    }
  }
  public get randomSeed(): number {
    let seed = this.getOwner()?.randomSeed || 0;
    const key = this.getType() + this.name;
    for (let i = 0; i < key.length; i++) {
      seed = (seed << 5) - seed + key.charCodeAt(i);
      seed |= 0;
    }
    return seed;
  }
  public randomSeedChanged(): void {}
}

export class RenderingCompletedAwaiter {
  constructor(private _elements: Array<SurveyElement>, private _renderedHandler: () => void, waitingTimeout = 100) {
    this._elements.forEach(element => {
      // An element that is in the DOM already won't fire onAfterRenderElement again: waiting for it would only
      // delay the handler until the timeout. A renderer may unmount an element without beforeDestroy, so check
      // that its root element is still connected.
      if (element.onAfterRenderElement && !element["rootElement"]?.isConnected) {
        element.onAfterRenderElement.add(this._elementRenderedHandler);
        this._elementsToRenderCount++;
      }
    });
    if (this._elementsToRenderCount > 0) {
      this._elementsToRenderTimer = setTimeout(() => {
        if (this._elementsToRenderCount > 0) {
          this.visibleElementsRendered();
        }
      }, waitingTimeout);
    } else {
      this.visibleElementsRendered();
    }
  }
  private _elementsToRenderCount = 0;
  private _elementsToRenderTimer: any = undefined;
  private _elementRenderedHandler = (s: SurveyElement, o: any) => {
    s.onAfterRenderElement?.remove(this._elementRenderedHandler);
    this._elementsToRenderCount--;
    if (this._elementsToRenderCount <= 0) {
      this.visibleElementsRendered();
    }
  };
  private stopWaitingForElementsRendering() {
    if (this._elementsToRenderTimer) {
      clearTimeout(this._elementsToRenderTimer);
      this._elementsToRenderTimer = undefined;
    }
    this._elements.forEach(element => {
      element.onAfterRenderElement?.remove(this._elementRenderedHandler);
    });
    this._elementsToRenderCount = 0;
  }
  private visibleElementsRendered(): void {
    const renderedHandler = this._renderedHandler;
    this.dispose();
    if (typeof renderedHandler == "function") {
      renderedHandler();
    }
  }
  public dispose(): void {
    this.stopWaitingForElementsRendering();
    this._elements = undefined;
    this._renderedHandler = undefined;
  }
}