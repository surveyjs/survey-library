import { ILocalizableOwner, ILocalizableStringChange, LocalizableString } from "./localizablestring";
import { Helpers, HashTable } from "./helpers";
import {
  CustomPropertiesCollection,
  JsonObject,
  JsonObjectProperty,
  JsonMetadataClass,
  Serializer,
} from "./jsonobject";
import { settings } from "./settings";
import { ISurveyRuntimeSettings, getRuntimeSettingsOfSurvey } from "./survey-settings";
import { PropertyDefaultsLayer } from "./survey-property-defaults";
import { propertyDefaultsState } from "./survey-property-defaults-state";
import { ItemValue } from "./itemvalue";
import { IElement, IFindElement, IProgressInfo, ISurvey, ILoadFromJSONOptions, ISaveToJSONOptions } from "./base-interfaces";
import { ExpressionRunner } from "./expressions/expressionRunner";
import { IExpressionError } from "./expressions/expressionError";
import { expressionObjectCachedValue, isExpressionCallingElementReader, isExpressionObjectCacheCollecting } from "./functionsfactory";
import { getLocaleString } from "./surveyStrings";
import { ConsoleWarnings } from "./console-warnings";
import { IObjectValueContext, IValueGetterContext, IValueGetterNameInfo, VariableGetterContext } from "./conditions/conditionProcessValue";
import { ChangedKeys } from "./conditions/conditionProcessValue";
import { EventBase, Event, EventAsync } from "./event";
import { IElementIdOwner, SurveyIdGenerator } from "./survey-id-generator";
import { isAnimationEnabled } from "./utils/reduced-motion";
import { Scope } from "./utils/scope";

export interface IPropertyValueChangedEvent {
  name: string;
  newValue: any;
}
export interface IPropertyArrayValueChangedEvent {
  name: string;
  newValue: Array<any>;
  arrayChanges: ArrayChanges;
  valueFromHash: Array<any>;
}

interface IExpressionRunnerInfo {
  onExecute: (obj: Base, res: any) => void;
  canRun?: (obj: Base) => boolean;
  useStrictDependencies?: boolean;
  onReset?: (obj: Base) => void;
}
// The runner of an expression property and the state of its runs
interface IExpressionRunState {
  runner: ExpressionRunner;
  // The property value of the last run, to tell a changed expression from one that has run
  ranExpression?: string;
  // Set from the start of a run until its result is applied
  isRunning?: boolean;
  // Set while an async run waits for its function results
  isAsyncInFlight?: boolean;
  // A run requested while the async run was in flight: it runs instead of applying that run's result
  rerun?: () => void;
}

export interface IExpressionValidationOptions {
  variables: boolean;
  functions: boolean;
  semantics: boolean;
}

/**
 * An interface that describes the result returned by the [`validateExpressions`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#validateExpressions) method.
 * @since 2.5.7
 */
export interface IExpressionValidationResult {
  /**
   * A SurveyJS object (question, panel, page, collection item, or the survey itself) that contains the validated expression.
   */
  obj: Base;
  /**
   * The name of the property that holds the expression.
   */
  propertyName: string;
  /**
   * A list of validation errors detected in the expression.
   *
   * Each error object in this array may contain the following properties:
   *
   * - `errorType`: `ExpressionErrorType`\
   * The type of validation error: 0 &ndash; `SyntaxError`, 1 &ndash; `UnknownFunction`, 2 &ndash; `UnknownVariable`, or 3 &ndash; `SemanticError`.
   *
   * - `functionName`: `string`\
   * The name of the unknown function. Present only when `errorType` is `UnknownFunction`.
   *
   * - `variableName`: `string`\
   * The name of the unknown variable. Present only when `errorType` is `UnknownVariable`.
   */
  errors: IExpressionError[];
}

export class Bindings {
  private properties: Array<JsonObjectProperty> = null;
  private values: any = null;
  constructor(private obj: Base) { }
  public getType(): string {
    return "bindings";
  }
  public get isSurveyObj(): boolean { return true; }
  public getNames(): Array<string> {
    var res: Array<string> = [];
    this.fillProperties();
    for (var i = 0; i < this.properties.length; i++) {
      if (this.properties[i].isVisible("", this.obj)) {
        res.push(this.properties[i].name);
      }
    }
    return res;
  }
  public getProperties(): Array<JsonObjectProperty> {
    var res: Array<JsonObjectProperty> = [];
    this.fillProperties();
    for (var i = 0; i < this.properties.length; i++) {
      res.push(this.properties[i]);
    }
    return res;
  }
  public setBinding(propertyName: string, valueName: string) {
    if (!this.values)this.values = {};
    const oldValue = this.getJson();
    if (oldValue === valueName) return;
    if (!!valueName) {
      this.values[propertyName] = valueName;
    } else {
      delete this.values[propertyName];
      if (Object.keys(this.values).length == 0) {
        this.values = null;
      }
    }
    this.onChangedJSON(oldValue);
  }
  public isEmpty(): boolean {
    if (!this.values) return true;
    for (var key in this.values) return false;
    return true;
  }
  public getValueNameByPropertyName(propertyName: string): string {
    if (!this.values) return undefined;
    return this.values[propertyName];
  }
  public getPropertiesByValueName(valueName: string): Array<string> {
    if (!this.values) return [];
    var res: Array<string> = [];
    for (var key in this.values) {
      if (this.values[key] == valueName) {
        res.push(key);
      }
    }
    return res;
  }
  public getJson(): any {
    if (this.isEmpty()) return undefined;
    const res: any = {};
    this.getNames().forEach(key => {
      if (this.values[key] !== undefined) {
        res[key] = this.values[key];
      }
    });
    return res;
  }
  public setJson(value: any, isLoading?: boolean): void {
    const oldValue = this.getJson();
    this.values = null;
    if (!!value) {
      this.getNames().forEach(key => {
        if (value[key] !== undefined) {
          if (!this.values)this.values = {};
          this.values[key] = value[key];
        }
      });
    }
    if (!isLoading && !Helpers.isTwoValueEquals(oldValue, this.values)) {
      this.onChangedJSON(oldValue);
    }
  }
  private fillProperties() {
    if (this.properties !== null) return;
    this.properties = [];
    var objProperties = Serializer.getPropertiesByObj(this.obj);
    for (var i = 0; i < objProperties.length; i++) {
      if (objProperties[i].isBindable) {
        this.properties.push(objProperties[i]);
      }
    }
  }
  private onChangedJSON(oldValue: any): void {
    if (this.obj) {
      this.obj.onBindingChanged(oldValue, this.getJson());
    }
  }
}

interface IPropChangeHandler {
  name: string;
  func: (...args: any[]) => void;
  key: string;
}

export class Dependencies {
  private static DependenciesCount = 0;
  constructor(public currentDependency: () => void, public target: Base, public property: string) {
  }
  dependencies: Array<{ obj: Base, prop: string, id: string }> = [];
  id: string = "" + (++Dependencies.DependenciesCount);
  // Objects already in "dependencies", per property: an updater can read thousands of properties,
  // and scanning the array for a duplicate on every read is O(N^2).
  // Keyed by property first: updaters read few property names from many objects
  // (e.g. survey width mode reads "elements"/"startWithNewLine"/"rows" of every element), so there are few sets.
  private dependencyKeys: Map<string, Set<Base>> = new Map<string, Set<Base>>();
  addDependency(target: Base, property: string): void {
    if (this.target === target && this.property === property)
      return;
    let objs = this.dependencyKeys.get(property);
    if (!objs) {
      objs = new Set<Base>();
      this.dependencyKeys.set(property, objs);
    }
    if (objs.has(target))
      return;
    objs.add(target);

    this.dependencies.push({
      obj: target,
      prop: property,
      id: this.id
    });
    target.registerPropertyChangedHandlers([property], this.currentDependency, this.id);

  }
  public dispose(): void {
    this.dependencies.forEach(dependency => {
      dependency.obj.unregisterPropertyChangedHandlers([dependency.prop], dependency.id);
    });
    // this.currentDependency = undefined;
  }
}

export class ComputedUpdater<T = any> {
  public static readonly ComputedUpdaterType = "__dependency_computed";
  private dependencies: Dependencies = undefined;
  constructor(private _updater: () => T) {
  }
  readonly type = ComputedUpdater.ComputedUpdaterType;
  public get updater(): () => T {
    return this._updater;
  }
  public setDependencies(dependencies: Dependencies): void {
    this.clearDependencies();
    this.dependencies = dependencies;
  }
  private clearDependencies() {
    if (this.dependencies) {
      this.dependencies.dispose();
      this.dependencies = undefined;
    }
  }
  dispose(): any {
    this.clearDependencies();
    this._updater = undefined;
  }
}

export interface IPropertyAccessListener {
  onPropertyAccessed(model: Base, propertyName: string): void;
  blockTracking(): void;
  releaseTracking(): void;
}

export interface IPropertyAccessTracker {
  startTracking(): void;
  stopTracking(): void;
  unsubscribe(): void;
  subscribe(): void;
}

// A render collects what it reads into pendingProperties; the commit (subscribe) swaps it in.
// A render that React throws away (concurrent rendering, an error boundary) leaves the committed subscriptions working.
export class PropertyAccessTracker implements IPropertyAccessListener, IPropertyAccessTracker {
  // What the last committed render read. These models hold the tracker's callback while it is subscribed.
  private trackedProperties: Map<Base, Set<string>> = new Map();
  // What the current or last render read, until it is committed.
  private pendingProperties: Map<Base, Set<string>> | undefined;
  private prevListener: IPropertyAccessListener;
  constructor(private onTrackedPropertyChanged: (model: Base, options: IPropertyArrayValueChangedEvent) => void) {}
  private isSubscribed: boolean = false;
  private onPropertyChanged = (model: Base, options: IPropertyArrayValueChangedEvent) => {
    // A model notifies a copy of its callbacks: an earlier callback can unsubscribe this tracker
    // (e.g. a parent's sync re-render destroys its component) and it must not be notified after that.
    if (!this.isSubscribed || PropertyAccessTracker.isTracking) return;
    // A render that is not committed yet may already show the new value of a property the committed one did not read.
    if (this.trackedProperties.get(model)?.has(options.name) || this.pendingProperties?.get(model)?.has(options.name)) {
      this.onTrackedPropertyChanged(model, options);
    }
  };
  private static get isTracking() {
    return !!Base.currentPropertyAccessListener;
  }
  public onPropertyAccessed(model: Base, propertyName: string) {
    if (this.isTrackingBlocked() || !this.pendingProperties) return;
    let names = this.pendingProperties.get(model);
    if (!names) {
      names = new Set();
      this.pendingProperties.set(model, names);
    }
    names.add(propertyName);
  }
  public startTracking() {
    this.prevListener = Base.currentPropertyAccessListener;
    Base.currentPropertyAccessListener = this;
    this.pendingProperties = new Map();
  }
  public stopTracking() {
    Base.currentPropertyAccessListener = this.prevListener;
  }
  // Without a render since the last call, it subscribes to the committed models again:
  // React StrictMode and <Activity> unmount and mount a component again without rendering it.
  public subscribe() {
    const pending = this.pendingProperties;
    if (!!pending) {
      this.pendingProperties = undefined;
      this.removeCallbacks();
      this.trackedProperties = pending;
    }
    for (const model of this.trackedProperties.keys()) {
      model.addOnArrayChangedCallback(this.onPropertyChanged);
      model.addOnPropertyValueChangedCallback(this.onPropertyChanged);
    }
    this.isSubscribed = true;
  }
  // Keeps the committed properties, so that a mount without a render subscribes to them again.
  public unsubscribe() {
    this.isSubscribed = false;
    this.pendingProperties = undefined;
    this.removeCallbacks();
  }
  private removeCallbacks(): void {
    for (const model of this.trackedProperties.keys()) {
      model.removeOnPropertyValueChangedCallback(this.onPropertyChanged);
      model.removeOnArrayChangedCallback(this.onPropertyChanged);
    }
  }
  private trackingLock: number = 0;
  isTrackingBlocked() {
    return this.trackingLock > 0;
  }
  blockTracking() {
    this.trackingLock++;
  }
  releaseTracking() {
    this.trackingLock--;
  }
}

/**
 * A base class for all SurveyJS objects.
 */
export class Base implements IObjectValueContext {
  private static UniqueId = 0;
  private uniqueIdValue: number = Base.UniqueId++;
  private static defaultIdGeneratorValue: SurveyIdGenerator;
  public static get defaultIdGenerator(): SurveyIdGenerator {
    if (!Base.defaultIdGeneratorValue) {
      Base.defaultIdGeneratorValue = new SurveyIdGenerator();
    }
    return Base.defaultIdGeneratorValue;
  }
  public static currentPropertyAccessListener: IPropertyAccessListener;
  private static currentDependencis: Dependencies = undefined;
  public static finishCollectDependencies(): Dependencies {
    const deps = Base.currentDependencis;
    Base.currentDependencis = undefined;
    return deps;
  }
  public static startCollectDependencies(updater: () => void, target: Base, property: string): void {
    if (Base.currentDependencis !== undefined) {
      throw new Error("Attempt to collect nested dependencies. Nested dependencies are not supported.");
    }
    Base.currentDependencis = new Dependencies(updater, target, property);
  }
  protected static collectDependency(target: Base, property: string): void {
    if (Base.currentDependencis === undefined) return;
    Base.currentDependencis.addDependency(target, property);
  }
  public dependencies: { [key: string]: ComputedUpdater } = {};
  private expressionDependencies: { [key: string]: { obj: Base, propertyName: string } } = {};
  public static get commentSuffix(): string {
    return settings.commentSuffix;
  }
  public static set commentSuffix(val: string) {
    settings.commentSuffix = val;
  }
  public static get commentPrefix(): string {
    return Base.commentSuffix;
  }
  public static set commentPrefix(val: string) {
    Base.commentSuffix = val;
  }
  public static createItemValue: (item: any, type?: string) => any;
  public static itemValueLocStrChanged: (arr: Array<any>, changes?: ChangedKeys) => void;
  /**
   * Returns `true` if a passed `value` is an empty string, array, or object or if it equals to `undefined` or `null`.
   *
   * @param value A value to be checked.
   * @param trimString *(Optional)* When this parameter is `true`, the method ignores whitespace characters at the beginning and end of a string value. Pass `false` to disable this functionality.
   */
  public isValueEmpty(value: any, trimString: boolean = true): boolean {
    if (trimString) {
      value = this.trimValue(value);
    }
    return Helpers.isValueEmpty(value);
  }
  public equals(obj: Base): boolean {
    if (!obj) return false;
    if (this.isDisposed || obj.isDisposed) return false;
    if (this.getType() != obj.getType()) return false;
    return this.equalsCore(obj);
  }
  protected equalsCore(obj: Base): boolean {
    if ((<any>this).name !== (<any>obj).name) return false;
    return Helpers.checkIfValuesEqual(this.toJSON(), obj.toJSON(), { ignoreOrder: false, caseSensitive: true, trimStrings: false });
  }
  protected trimValue(value: any): any {
    return Helpers.trimValue(value);
  }
  public static createPropertiesHash() {
    return {};
  }

  private propertyHash: { [index: string]: any } = Base.createPropertiesHash();
  private localizableStrings: { [index: string]: LocalizableString };
  private arraysInfo: { [index: string]: any };
  private eventList: Array<EventBase<any>> = [];
  private expressionInfo: { [index: string]: IExpressionRunnerInfo };
  private isDisposedValue: boolean;
  private classMetaData: JsonMetadataClass;
  // A map by name, then by slot: shared objects (the survey, a page, a matrix) carry thousands of keyed handlers.
  // A truthy key is its own slot; an entry without one is its own slot. Empty name maps are kept, so a running
  // dispatch never loses its map when the last handler removes itself and another one is registered.
  private propChangeHandlers: Map<string, Map<any, IPropChangeHandler>>;
  // A snapshot for tests only.
  private get onPropChangeFunctions(): Array<IPropChangeHandler> {
    if (!this.propChangeHandlers) return undefined;
    const res = new Array<IPropChangeHandler>();
    this.propChangeHandlers.forEach(handlers => {
      handlers.forEach(entry => {
        res.push({ name: entry.name, func: entry.func, key: entry.key });
      });
    });
    return res;
  }
  protected isLoadingFromJsonValue: boolean = false;
  public loadingOwner: Base = null;

  protected jsonObj: any;
  /**
   * An event that is raised when a property of this SurveyJS object has changed.
   *
   * Parameters:
   *
   * - `sender`: `this`\
   * A SurveyJS object whose property has changed.
   * - `options.name`: `string`\
   * The name of the changed property.
   * - `options.newValue`: `any`\
   * A new value for the property.
   * - `options.oldValue`: `any`\
   * An old value of the property. If the property is an array, `oldValue` contains the same array as `newValue` does.
   *
   * If you need to add and remove property change event handlers dynamically, use the [`registerPropertyChangedHandlers`](#registerPropertyChangedHandlers) and [`unregisterPropertyChangedHandlers`](#unregisterPropertyChangedHandlers) methods instead.
   */
  public onPropertyChanged: EventBase<Base> = this.addEvent<Base>();
  public onNestedPropertyChanged: EventBase<Base> = this.addEvent<Base>();
  /**
   * An event that is raised when an [`ItemValue`](https://surveyjs.io/form-library/documentation/itemvalue) property is changed.
   *
   * Parameters:
   *
   * - `sender`: `this`\
   * A SurveyJS object whose property contains an array of `ItemValue` objects.
   * - `options.obj`: [`ItemValue`](https://surveyjs.io/form-library/documentation/itemvalue)\
   * An `ItemValue` object.
   * - `options.propertyName`: `string`\
   * The name of the property to which an array of `ItemValue` objects is assigned (for example, `"choices"` or `"rows"`).
   * - `options.name`: `"text"` | `"value"`\
   * The name of the changed property.
   * - `options.newValue`: `any`\
   * A new value for the property.
   */
  public onItemValuePropertyChanged: Event<
    (sender: Base, options: any) => any,
    Base,
    any
  > = this.addEvent<Base>();

  getPropertyValueCoreHandler: (propertiesHash: any, name: string) => any;

  setPropertyValueCoreHandler: (
    propertiesHash: any,
    name: string,
    val: any
  ) => void;
  createArrayCoreHandler: (propertiesHash: any, name: string) => Array<any>;
  surveyChangedCallback: () => void;

  private isCreating = true;

  public constructor() {
    CustomPropertiesCollection.createProperties(this);
    this.onBaseCreating();
    this.isCreating = false;
  }
  public dispose(): void {
    for (var i = 0; i < this.eventList.length; i++) {
      this.eventList[i].clear();
    }
    this.onPropertyValueChangedCallback = undefined;
    this.isDisposedValue = true;
    Object.keys(this.dependencies).forEach(key => this.dependencies[key].dispose());
    Object.keys(this.expressionDependencies).forEach(key => {
      const item = this.expressionDependencies[key];
      if (!item.obj.isDisposed) {
        item.obj.unRegisterFunctionOnPropertyValueChanged(item.propertyName, key);
      }
    });
    this.expressionDependencies = {};
    Object.keys(this.propertyHash).forEach(key => {
      const propVal = this.getPropertyValueCore(this.propertyHash, key);
      if (!!propVal && propVal.type == ComputedUpdater.ComputedUpdaterType) {
        (propVal as ComputedUpdater).dispose();
      }
    });
  }
  public get isDisposed(): boolean {
    return this.isDisposedValue === true;
  }
  public get uniqueId(): number {
    return this.uniqueIdValue;
  }
  public static getIdGeneratorBySurvey(survey: any): SurveyIdGenerator {
    return (survey && survey.idGenerator) || Base.defaultIdGenerator;
  }
  // The number and the prefix of an id come from this one object. Without it: the shared generator and no prefix.
  public getElementIdOwner(): IElementIdOwner { return this.getSurvey(); }
  protected getIdGenerator(): SurveyIdGenerator {
    return Base.getIdGeneratorBySurvey(this.getElementIdOwner());
  }
  protected getIdPrefix(): string { return this.getType(); }
  public get id(): string {
    return this.getPropertyValue("id", undefined, () => this.generateElementId());
  }
  public set id(val: string) { this.setPropertyValue("id", val); }
  protected generateElementId(): string {
    return this.getIdGenerator().next(this.getIdPrefix());
  }
  protected composeElementId(id: string): string {
    const owner = this.getElementIdOwner();
    return owner ? owner.getElementId(id) : id;
  }
  public get renderedId(): string {
    return this.composeElementId(this.id);
  }
  public get isSurveyObj(): boolean { return true; }
  protected addEvent<T, Options = any>(onCallbacksChanged?: () => void): EventBase<T, Options> {
    const res = new EventBase<T, Options>();
    this.eventList.push(res);
    res.onCallbacksChanged = onCallbacksChanged;
    res.isFireCounted = this.isSurvey;
    return res;
  }
  protected addAsyncEvent<T, Options = any>(): EventAsync<T, Options> {
    const res = new EventAsync<T, Options>();
    this.eventList.push(res);
    res.isFireCounted = this.isSurvey;
    return res;
  }
  protected onBaseCreating(): void { }
  /**
   * Returns the object type as it is used in the JSON schema.
   */
  public getType(): string {
    return "base";
  }
  /**
   * Returns the survey element that owns this element. Returns `undefined` if called on a `SurveyModel` instance.
   * @returns The owner survey element, or `undefined` if none exists.
   * @since 2.5.8
   */
  public getOwner(): any {
    return undefined;
  }
  /**
   * Returns `true` if the survey element is a page.
   *
   * This property returns `false` for [`PageModel`](https://surveyjs.io/form-library/documentation/api-reference/page-model) objects in the following cases:
   *
   * - `SurveyModel`'s [`questionsOnPageMode`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#questionsOnPageMode) is set to `"singlePage"`.
   * - The page is included in a [preview of given answers](https://surveyjs.io/form-library/documentation/design-survey/create-a-multi-page-survey#preview-page).
   *
   * In those cases, the survey creates an internal `PageModel` object to show all questions on one page, and all regular pages become panels.
   */
  public get isPage(): boolean { return false; }
  /**
   * Returns `true` if the survey element is a panel or acts as one.
   *
   * This property returns `true` for `PageModel` objects in the following cases:
   *
   * - `SurveyModel`'s [`questionsOnPageMode`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#questionsOnPageMode) is set to `"singlePage"`.
   * - The page is included in a [preview of given answers](https://surveyjs.io/form-library/documentation/design-survey/create-a-multi-page-survey#preview-page).
   *
   * In those cases, the survey creates an internal `PageModel` object to show all questions on one page, and all regular pages become panels.
   */
  public get isPanel(): boolean { return false; }
  /**
   * Returns `true` if the survey element is a question.
   */
  public get isQuestion(): boolean { return false; }
  /**
   * Returns `true` if the element is a survey.
   */
  public get isSurvey(): boolean { return false; }
  /**
   * Use this method to find out if the current object is of a given `typeName` or inherited from it.
   *
   * @param typeName One of the values listed in the [getType()](https://surveyjs.io/form-library/documentation/question#getType) description.
   * @returns `true` if the current object is of a given `typeName` or inherited from it.
   * @see getType
   */
  public isDescendantOf(typeName: string): boolean {
    return Serializer.isDescendantOf(this.getType(), typeName);
  }
  public getSurvey(isLive: boolean = false): ISurvey {
    return null;
  }
  public getValueGetterContext(): IValueGetterContext {
    const survey = <IObjectValueContext><any>this.getSurvey();
    if (!survey) return new VariableGetterContext({});
    const surveyContext = survey.getValueGetterContext();
    if (!surveyContext || !surveyContext.getObj) return surveyContext;
    const self = this;
    surveyContext.getObj = () => self;
    return surveyContext;
  }
  /**
   * Returns `true` if the survey is being designed in Survey Creator.
   */
  public get isDesignMode(): boolean {
    const survey = this.getSurvey();
    return !!survey && survey.isDesignMode;
  }
  /**
   * Returns `true` if the object is included in a survey.
   *
   * This property may return `false`, for example, when you [create a survey model dynamically](https://surveyjs.io/form-library/documentation/design-survey-create-a-simple-survey#create-or-change-a-survey-model-dynamically).
   */
  public get inSurvey(): boolean {
    return !!this.getSurvey(true);
  }
  private bindingsValue: Bindings;
  public get bindings(): Bindings {
    if (!this.bindingsValue) {
      this.bindingsValue = new Bindings(this);
    }
    return this.bindingsValue;
  }
  protected isBindingEmpty(): boolean {
    return !this.bindingsValue || this.bindingsValue.isEmpty();
  }
  checkBindings(valueName: string, value: any): void { }
  protected canUpdateBindings(): boolean { return true; }
  protected updateBindings(propertyName: string, value: any): void {
    if (!this.bindingsValue || !this.canUpdateBindings()) return;
    var valueName = this.bindings.getValueNameByPropertyName(propertyName);
    if (!!valueName) {
      this.updateBindingValue(valueName, value);
    }
  }
  protected updateBindingValue(valueName: string, value: any) { }
  public getTemplate(): string {
    return this.getType();
  }
  /**
   * Returns `true` if the object configuration is being loaded from JSON.
   */
  public get isLoadingFromJson(): boolean {
    return this.isLoadingFromJsonValue || this.getIsLoadingFromJson();
  }
  protected getIsLoadingFromJson(): boolean {
    if (!!this.loadingOwner && this.loadingOwner.isLoadingFromJson) return true;
    return this.isLoadingFromJsonValue;
  }
  startLoadingFromJson(json?: any): void {
    this.isLoadingFromJsonValue = true;
    this.jsonObj = json;
  }
  endLoadingFromJson() {
    this.isLoadingFromJsonValue = false;
  }
  // The matrix and the dynamic panel call it on their inner panels by element access: the compiler
  // checks the signature; tests/data-source/internal-access.test.ts checks that the member exists.
  protected mergeLocalizationObj(obj: Base, locales?: Array<string>): void {
    this.mergeLocalizationInObjectCore(obj, locales);
    this.mergeLocalizationInArrays(obj, locales);
    const orgObj = obj.getOriginalObj();
    const org = this.getOriginalObj();
    if (orgObj !== obj && org !== this) {
      org.mergeLocalizationObj(orgObj, locales);
    }
    this.mergeLocalizationWithInnerObjects(obj, locales);
  }
  protected mergeLocalizationWithInnerObjects(_src: Base, _locales?: Array<string>): void {}
  private mergeLocalizationInObjectCore(obj: Base, locales?: Array<string>): void {
    if (!this.canMergeObj(obj)) return;
    const locStrs = obj.localizableStrings;
    if (!locStrs) return;
    for (const key in locStrs) {
      const prop = this.getPropertyByName(key);
      if (!!prop) {
        const name = prop.serializationProperty || prop.name;
        const locStr: LocalizableString = this[name];
        if (!!locStr) {
          locStr.mergeWith(locStrs[key], locales);
        }
      }
    }
  }
  private canMergeObj(obj: Base): boolean {
    if (!obj || typeof obj.mergeLocalizationObj !== "function") return false;
    const self: any = this;
    if (obj["name"] && self.name !== obj["name"]) return false;
    return true;
  }
  private mergeLocalizationInArrays(obj: Base, locales?: Array<string>): void {
    const arraysInfo = obj.arraysInfo;
    if (!arraysInfo) return;
    for (const key in arraysInfo) {
      const prop = this.getPropertyByName(key);
      if (!!prop && prop.isArray) {
        const src = obj[key];
        const dest = this[key];
        if (Array.isArray(src) && Array.isArray(dest)) {
          for (let i = 0; i < Math.min(src.length, dest.length); i++) {
            dest[i].mergeLocalizationObj(src[i], locales);
          }
        }
      }
    }
  }
  /**
   * Returns a JSON schema that corresponds to the current survey element.
   * @param options An [`ISaveToJSONOptions`](https://surveyjs.io/form-library/documentation/api-reference/isavetojsonoptions) object with configuration options.
   * @returns A JSON schema of the survey element.
   * @see fromJSON
   */
  public toJSON(options?: ISaveToJSONOptions): any {
    return new JsonObject().toJsonObject(this, options);
  }
  /**
   * Returns a JSON schema that contains only locale strings and the minimal set of properties required to identify survey elements.
   *
   * This method is syntactic sugar for calling the [`toJSON()`](#toJSON) method with the `storeLocaleStrings` option set to `"stringsOnly"`.
   *
   * To apply a locale-strings-only schema to a survey model, call the [`mergeLocalizationJSON(json, locales)`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#mergeLocalizationJSON) method.
   * @param locales *(Optional)* An array of locale identifiers to include in the JSON schema.
   * @returns A locale-strings-only JSON schema.
   * @since 2.5.4
   */
  public getLocalizationJSON(locales?: Array<string>): any {
    return this.toJSON({ storeLocaleStrings: "stringsOnly", locales: locales });
  }
  /**
   * Assigns a new JSON schema to the current survey element.
   *
   * The JSON schema should contain only serializable properties of this survey element. Event handlers and properties that do not belong to the survey element are ignored.
   *
   * @param json A JSON schema that you want to apply to the current survey element.
   * @param options An object with configuration options.
   * @param {boolean} options.validatePropertyValues Pass `true` if you want to validate property values. Use the [`jsonErrors`](#jsonErrors) array to access validation errors.
   * @see toJSON
   */
  public fromJSON(json: any, options?: ILoadFromJSONOptions): void {
    new JsonObject().toObject(json, this, options);
    this.onSurveyLoad();
  }
  public onSurveyLoad() { }
  /**
   * Creates a new object that has the same type and properties as the current SurveyJS object.
   */
  public clone(): Base {
    var clonedObj = <Base>Serializer.createClass(this.getType());
    clonedObj.fromJSON(this.toJSON(), this.getLoadOptionsForCopy());
    return clonedObj;
  }
  /**
   * Returns a `JsonObjectProperty` object with metadata about a serializable property that belongs to the current SurveyJS object.
   *
   * If the property is not found, this method returns `null`.
   * @param propName A property name.
   */
  public getPropertyByName(propName: string): JsonObjectProperty {
    const classInfo = this.getClassMetaData();
    return !!classInfo ? classInfo.findProperty(propName) : null;
  }
  private getClassMetaData(): JsonMetadataClass {
    const type = this.getType();
    if (!this.classMetaData || this.classMetaData.name !== type) {
      this.classMetaData = Serializer.findClass(type);
    }
    return this.classMetaData;
  }
  public isPropertyVisible(propName: string): boolean {
    const prop = this.getPropertyByName(propName);
    return !!prop ? prop.isVisible("", this) : false;
  }
  public static createProgressInfo(): IProgressInfo {
    return {
      questionCount: 0,
      answeredQuestionCount: 0,
      requiredQuestionCount: 0,
      requiredAnsweredQuestionCount: 0,
    };
  }
  public getProgressInfo(): IProgressInfo {
    return Base.createProgressInfo();
  }
  public localeChanged(): void { }
  // changes: the names a value change changed. Only the strings they can change refresh; the other
  // work of an override runs in every case. Without them (a locale or page change) every string refreshes.
  public locStrsChanged(changes?: ChangedKeys): void {
    if (!!this.arraysInfo) {
      for (let key in this.arraysInfo) {
        let item = this.arraysInfo[key];
        if (item && item.isItemValues) {
          var arr = this.getPropertyValue(key);
          if (arr && !!Base.itemValueLocStrChanged)
            Base.itemValueLocStrChanged(arr, changes);
        }
      }
    }
    if (!!this.localizableStrings) {
      for (let key in this.localizableStrings) {
        let item = this.getLocalizableString(key);
        if (item) item.strChanged(changes);
      }
    }
  }
  protected getValueAsString(value: any): string {
    if (value === undefined || value === null) return "";
    return typeof value === "object" ? JSON.stringify(value) : value.toString();
  }
  /**
   * Returns the value of a property with a specified name.
   *
   * If the property is not found or does not have a value, this method returns either `undefined`, `defaultValue` specified in the property configuration, or a value passed as the `defaultValue` parameter.
   *
   * @param name A property name.
   * @param defaultValue *(Optional)* A value to return if the property is not found or does not have a value.
   */
  public getPropertyValue(name: string, defaultValue?: any, calcFunc?: ()=> any): any {
    const res = this.getPropertyValueWithoutDefault(name);
    if (!!calcFunc && this.isDisposedValue) {
      calcFunc = undefined;
    }
    if (!!calcFunc && Array.isArray(res) && res.length === 0 && (<any>res).isReset === true) {
      delete (<any>res).isReset;
      this.setArrayPropertyDirectly(name, Base.runUntracked(calcFunc), false);
      return res;
    }
    if (this.isValueUndefined(res)) {
      const locStr = this.localizableStrings ? this.localizableStrings[name] : undefined;
      if (locStr) return locStr.text;
      if (!this.isValueUndefined(defaultValue)) return defaultValue;
      if (!!calcFunc) {
        const newVal = Base.runUntracked(calcFunc);
        if (newVal !== undefined) {
          if (Array.isArray(newVal)) {
            const array = this.createNewArray(name);
            array.splice(0, 0, ...newVal);
            return array;
          } else {
            this.setPropertyValueDirectly(name, newVal, true);
            return newVal;
          }
        }
      }
      const propDefaultValue = this.getDefaultPropertyValue(name);
      if (propDefaultValue !== undefined) return propDefaultValue;
    }
    return res;
  }
  // Runs func without recording the properties it reads into the current UI tracker, if any.
  // A component that reads a calculated property depends on the property itself, not on what calcFunc reads;
  // blocking only around calcFunc keeps plain reads during a render free of the block/release calls.
  public static runUntracked<T>(func: () => T): T {
    const listener = Base.currentPropertyAccessListener;
    if (!listener) return func();
    listener.blockTracking();
    try {
      return func();
    } finally {
      listener.releaseTracking();
    }
  }
  public static runWithUpdateAccess<T>(func: () => T): T {
    const listener = Base.currentPropertyAccessListener;
    if (!listener) return func();
    Base.currentPropertyAccessListener = undefined;
    try {
      return func();
    } finally {
      Base.currentPropertyAccessListener = listener;
    }
  }
  protected isValueUndefined(value: any): boolean {
    return Helpers.isValueUndefined(value);
  }
  public getDefaultPropertyValue(name: string): any {
    // A survey's own property defaults. With no live layer anywhere, this is one compare and the old path below.
    // A value from a layer never reads or writes the class cache below: that cache is shared by every survey.
    if (propertyDefaultsState.liveLayerCount > 0) {
      const layer = this.getPropertyDefaultsLayer();
      if (!!layer) {
        const layerRes = layer.resolve(this, name);
        if (layerRes !== PropertyDefaultsLayer.notCovered) return layerRes;
      }
    }
    const classInfo = this.getClassMetaData();
    const entry = !!classInfo && !!classInfo["defaultValues"] ? classInfo["defaultValues"].get(name) : undefined;
    if (!!entry) {
      const cachedProp = entry.prop;
      if (!cachedProp) return entry.value;
      if (!cachedProp.defaultValueFunc && cachedProp.defaultValueValue === entry.defaultValue && cachedProp.type === entry.type &&
        !this.localizableStrings?.[name]) return entry.value;
    }
    const prop = this.getPropertyByName(name);
    const res = this.getDefaultPropertyValueCore(prop, name);
    // getPropertyByName may have refilled the class's properties, and with them its map of defaults
    const defaultValues = !!this.classMetaData ? this.classMetaData["defaultValues"] : undefined;
    if (!!defaultValues) {
      if (!prop) {
        defaultValues.set(name, { prop: null, value: res });
      } else if (this.isDefaultPropertyValueCacheable(prop, name, res)) {
        defaultValues.set(name, { prop: prop, value: res, defaultValue: prop.defaultValueValue, type: prop.type });
      } else {
        defaultValues.delete(name);
      }
    }
    return res;
  }
  // Set by a JSON load with the propertyDefaults option (JsonObject.toObjectCore)
  public propertyDefaultsOfLoad: PropertyDefaultsLayer;
  // The defaults of the survey the object is in; an object not in a survey yet uses the defaults it was loaded with
  protected getPropertyDefaultsLayer(): PropertyDefaultsLayer {
    const survey = this.getSurvey();
    if (!survey) return this.propertyDefaultsOfLoad;
    return typeof survey.getOwnPropertyDefaults === "function" ? survey.getOwnPropertyDefaults() : undefined;
  }
  // The load options for a copy that is added to this object's survey after it loads (a clone, a dynamic panel,
  // a row's detail panel, a matrix cell): the copy compares its JSON with the survey's defaults while it loads.
  protected getLoadOptionsForCopy(): ILoadFromJSONOptions {
    if (propertyDefaultsState.liveLayerCount === 0) return undefined;
    const propertyDefaults = this.getPropertyDefaultsLayer();
    return !!propertyDefaults ? { propertyDefaults: propertyDefaults } : undefined;
  }
  // The survey's own default of the property for this object, or propertyDefaultNotSet. For serialization: a value
  // equal to it is the default in this survey and is not written. A column keeps its values on its template question.
  public getSurveyPropertyDefault(name: string): any {
    const obj = this.getOriginalByProperty(name);
    const layer = obj.getPropertyDefaultsLayer();
    return !!layer ? layer.resolve(obj, name) : PropertyDefaultsLayer.notCovered;
  }
  private isDefaultPropertyValueCacheable(prop: JsonObjectProperty, name: string, res: any): boolean {
    if (prop.isCustom || prop.isLocalizable || !!prop.defaultValueFunc || !!prop.onGetValue || !!prop.className) return false;
    if (this.localizableStrings?.[name]) return false;
    return res === null || typeof res !== "object" && typeof res !== "function";
  }
  private getDefaultPropertyValueCore(prop: JsonObjectProperty, name: string): any {
    if (!prop || prop.isCustom && this.isCreating) return undefined;
    if (!!prop.defaultValueFunc) return prop.defaultValueFunc(this);
    const dValue = prop.getDefaultValue(this);
    if (!this.isValueUndefined(dValue) && !Array.isArray(dValue)) return dValue;
    let locStr = this.localizableStrings ? this.localizableStrings[name] : undefined;
    if (!locStr && prop.isLocalizable && !!prop.serializationProperty) {
      //localizable strings declared via the property decorator are created on the first access
      locStr = (<any>this)[prop.serializationProperty];
    }
    if (locStr && locStr.localizationName) {
      const defaultStr = this.getLocalizationString(locStr.localizationName);
      if (!!defaultStr) return defaultStr;
    }
    if (prop.type == "boolean" || prop.type == "switch") return false;
    if (prop.isCustom && !!prop.onGetValue) return prop.onGetValue(this);
    return undefined;
  }
  public hasDefaultPropertyValue(name: string): boolean {
    return this.getDefaultPropertyValue(name) !== undefined;
  }
  public resetPropertyValue(name: string): void {
    const locStr = this.localizableStrings ? this.localizableStrings[name] : undefined;
    if (locStr) {
      this.setLocalizableStringText(name, undefined);
      locStr.clear();
    } else {
      this.setPropertyValue(name, undefined);
    }
  }
  // Resets a localizable string that its getter creates on the first read: until then there is nothing to reset
  protected resetLocalizableProperty(name: string): void {
    if (!this.getLocalizableString(name)) return;
    this.resetPropertyValue(name);
  }
  // The counterpart of a lazy getter (getPropertyValue with calcFunc). A value that was read is calculated
  // again and written only when it differs, so its readers are notified on a real change only, while
  // resetPropertyValue always notifies them. A value nobody has read stays lazy.
  protected refreshLazyPropertyValue(name: string, calcFunc: () => any): void {
    if (this.getPropertyValueWithoutDefault(name) === undefined) return;
    this.setPropertyValue(name, Base.runUntracked(calcFunc));
  }
  // The text a localizable string renders has changed: the text was set, or a value or the locale it shows
  // changed. A property calculated from the rendered text refreshes here (refreshLazyPropertyValue).
  protected onLocalizableStringRenderedTextChanged(name: string): void { }
  protected isPropertyStoredInHash(name: string): boolean {
    return false;
  }
  // For an object that is its own original, JsonObject's loop calls isOwnSerializablePropertyEmpty directly, so an override
  // of this method is seen by getSerializableValue only. A property whose value is not kept in the hash overrides
  // isPropertyStoredInHash instead, which both checks call.
  public getIsSerializablePropertyEmpty(prop: JsonObjectProperty): boolean {
    // Every getOriginalByProperty returns this object when it is its own original.
    if (this.getOriginalObj() === this) return this.isOwnSerializablePropertyEmpty(prop, !this.isPropertyReadObserved());
    const name = prop.name;
    const orgObj = this.getOriginalByProperty(name);
    if (prop.isLocalizable && !prop.isMultipleText) {
      // getOriginalByProperty can return a wrapper. The value for a question-level
      // loc string (description, requiredErrorText) stays on this object.
      const locStr = this.getLocalizableString(name) || orgObj !== this && orgObj.getLocalizableString(name);
      return !locStr;
    }
    if (orgObj === this && this.isPropertyStoredInHash(name)) return this.getPropertyValueWithoutDefault(name) == undefined;
    return false;
  }
  // For internal use: the empty check of a property when this object is its own original (getOriginalObj() returns it).
  // getIsSerializablePropertyEmpty and JsonObject's loop that skips empty properties both call it, so they decide the same way.
  // readHash: the caller has found that nothing observes this object's reads (isPropertyReadObserved is false),
  // so the stored value is read from the hash, which is what getPropertyValueWithoutDefault returns then.
  public isOwnSerializablePropertyEmpty(prop: JsonObjectProperty, readHash?: boolean): boolean {
    const name = prop.name;
    if (prop.isLocalizable && !prop.isMultipleText) return !this.getLocalizableString(name);
    if (!this.isPropertyStoredInHash(name)) return false;
    return (readHash ? this.propertyHash[name] : this.getPropertyValueWithoutDefault(name)) == undefined;
  }
  // For internal use: whether a read of this object's properties through getPropertyValueWithoutDefault is observed. The observers
  // are a dependency collection (a ComputedUpdater assigned through a @property setter), the UI PropertyAccessTracker
  // (also while runUntracked blocks it), the object cache of a running useCache expression function, and a getPropertyValueCoreHandler.
  // An instance method, not a static: JsonObject has only a type import of Base (base.ts imports jsonobject.ts).
  public isPropertyReadObserved(): boolean {
    return !!this.getPropertyValueCoreHandler || Base.currentDependencis !== undefined || !!Base.currentPropertyAccessListener ||
      isExpressionObjectCacheCollecting();
  }
  public getOriginalObj(): Base {
    return this;
  }
  public getOriginalByProperty(propName: string): Base {
    const obj = this.getOriginalObj();
    if (obj === this) return this;
    if (!!obj.getPropertyByName(propName)) return obj;
    // The original object can take the property from its own original object: the template question of a matrix column
    // with a specialized cell type (questionJSON + inheritBaseProps) gets it from the question it wraps.
    const res = obj.getOriginalByProperty(propName);
    return res !== obj ? res : this;
  }
  protected getPropertyValueWithoutDefault(name: string): any {
    const res = this.getPropertyValueCore(this.propertyHash, name);
    expressionObjectCachedValue(this, name, res);
    return res;
  }
  protected getPropertyValueCore(propertiesHash: any, name: string): any {
    // Test for a running collection first: isLoadingFromJson walks up to the survey on every read
    if (Base.currentDependencis !== undefined && !this.isLoadingFromJson) {
      Base.collectDependency(this, name);
    }
    if (Base.currentPropertyAccessListener) {
      Base.currentPropertyAccessListener.onPropertyAccessed(this, name);
    }
    if (this.getPropertyValueCoreHandler)
      return this.getPropertyValueCoreHandler(propertiesHash, name);
    else return propertiesHash[name];
  }
  protected setPropertyValueCore(propertiesHash: any, name: string, val: any, isCalcValue?: boolean): void {
    let reportError = false;
    if (this.setPropertyValueCoreHandler) {
      reportError = this.isDisposedValue;
      if (!reportError) {
        this.setPropertyValueCoreHandler(propertiesHash, name, val);
      }
    } else {
      if (propertiesHash[name] !== val) {
        propertiesHash[name] = val;
        if (!isCalcValue && !!this.onPropertyValueCoreChanged) {
          reportError = this.isDisposedValue;
          if (!reportError) {
            Base.fireUICallbacks(() => this.onPropertyValueCoreChanged, this, { name, newValue: val });
          }
        }
      }
    }
    if (reportError) {
      ConsoleWarnings.disposedObjectChangedProperty(name, this.getType());
    }
  }
  protected getItemValuesPropertyValue(name: string): Array<ItemValue> {
    let res = this.getPropertyValue(name);
    if (!Array.isArray(res)) {
      res = this.createItemValues(name);
      this.setPropertyValueDirectly(name, res);
    }
    return res;
  }
  protected getArrayPropertyValue(name: string, onPush?: (item: any) => void, onRemove?: (item: any) => void): Array<any> {
    let res = this.getPropertyValue(name);
    if (!Array.isArray(res)) {
      //The array is created lazily on reading (often during rendering), it is not a change, do not notify UI subscribers
      res = this.createNewArray(name, onPush, onRemove, true);
      this.setPropertyValueDirectly(name, res, true);
    }
    return res;
  }
  protected setArrayPropertyValue(name: string, val: any): void {
    const arr = this[name];
    const arrayInfo = this.arraysInfo[name];
    if (!arrayInfo || this.isTwoValueEquals(arr, val)) return;
    this.setArray(name, arr, val, arrayInfo.isItemValues, arrayInfo.onPush);
  }
  public get isEditingSurveyElement(): boolean {
    var survey = this.getSurvey();
    return !!survey && survey.isEditingSurveyElement;
  }
  public iteratePropertiesHash(func: (hash: any, key: string) => void) {
    var keys: string[] = [];
    for (var key in this.propertyHash) {
      keys.push(key);
    }
    keys.forEach((key) => func(this.propertyHash, key));
  }
  /**
   * Assigns a new value to a specified property.
   * @param name A property name.
   * @param val A new value for the property.
   */
  public setPropertyValue(name: string, val: any): void {
    if (this.isDisposedValue) return;
    if (!this.isLoadingFromJson) {
      const prop = this.getPropertyByName(name);
      if (!!prop) {
        val = prop.settingValue(this, val);
      }
    }
    var oldValue = this.getPropertyValue(name);
    if (
      oldValue &&
      Array.isArray(oldValue) &&
      !!this.arraysInfo &&
      (!val || Array.isArray(val))
    ) {
      if (!this.isTwoValueEquals(oldValue, val)) {
        this.setArrayPropertyDirectly(name, val);
      } else if (val === undefined && Array.isArray(oldValue)) {
        (oldValue as any).isReset = true;
      }
    } else {
      if (val !== oldValue) {
        this.setPropertyValueDirectly(name, val);
        /* A new Base instance is a change. Comparing two Base objects serializes both of them (equalsCore
           compares toJSON()), and classes not registered in Serializer (Action, PopupModel) serialize to {},
           so any two of them compared equal. Other values keep the value comparison. */
        if ((oldValue instanceof Base && val instanceof Base) || !this.isTwoValueEquals(oldValue, val)) {
          this.propertyValueChanged(name, oldValue, val);
        }
      }
    }
  }
  protected setArrayPropertyDirectly(name: string, val: any, sendNotification: boolean = true): void {
    var arrayInfo = this.arraysInfo[name];
    this.setArray(
      name,
      this.getPropertyValue(name),
      val,
      arrayInfo ? arrayInfo.isItemValues : false,
      arrayInfo ? sendNotification && arrayInfo.onPush : null
    );
  }
  protected setPropertyValueDirectly(name: string, val: any, isCalcValue?: boolean): void {
    this.setPropertyValueCore(this.propertyHash, name, val, isCalcValue);
  }
  protected clearPropertyValue(name: string) {
    this.setPropertyValueCore(this.propertyHash, name, null);
    delete this.propertyHash[name];
  }
  // locChange: set when a localizable string changed - the locale that changed and its texts
  public onPropertyValueChangedCallback(
    name: string,
    oldValue: any,
    newValue: any,
    sender: Base,
    arrayChanges: ArrayChanges,
    locChange?: ILocalizableStringChange
  ) { }
  public itemValuePropertyChanged(
    item: ItemValue,
    name: string,
    oldValue: any,
    newValue: any
  ) {
    this.onItemValuePropertyChanged.fire(this, {
      obj: item,
      name: name,
      oldValue: oldValue,
      newValue: newValue,
      propertyName: item.ownerPropertyName,
    });
  }
  // Created on the first sync: most Base objects never sync properties, and there are many of them.
  private syncPropertiesScope: Scope;
  protected executeOnSyncPropertiesChanged(func: () => void): void {
    if (!this.syncPropertiesScope) {
      this.syncPropertiesScope = new Scope();
    }
    if (!this.syncPropertiesScope.isActive) {
      this.syncPropertiesScope.run(func);
    }
  }
  protected onPropertyValueChanged(name: string, oldValue: any, newValue: any, arrayChanges?: ArrayChanges): void { }
  protected propertyValueChanged(name: string, oldValue: any, newValue: any, arrayChanges?: ArrayChanges, target?: Base, locChange?: ILocalizableStringChange): void {
    if (this.isLoadingFromJson) return;
    this.updateBindings(name, newValue);
    this.onPropertyValueChanged(name, oldValue, newValue, arrayChanges);
    const options: any = {
      name: name,
      oldValue: oldValue,
      newValue: newValue,
      arrayChanges: arrayChanges,
      target: target
    };
    // An owner that re-fires a change of its inner element (a column's template question) passes locChange on
    if (!!locChange) options.locChange = locChange;
    this.onPropertyChanged.fire(this, options);
    this.doPropertyValueChangedCallback(
      name,
      oldValue,
      newValue,
      arrayChanges,
      this,
      locChange
    );
    this.checkConditionPropertyChanged(name);
    const handlers = this.propChangeHandlers?.get(name);
    if (!handlers) return;
    // Map.forEach is live: an entry removed before its turn does not fire, an entry added during the pass fires.
    handlers.forEach(entry => entry.func(newValue, arrayChanges));
  }
  public onBindingChanged(oldValue: any, newValue: any): void {
    if (this.isLoadingFromJson) return;
    this.doPropertyValueChangedCallback("bindings", oldValue, newValue);
  }
  protected get isInternal(): boolean {
    return false;
  }
  private doPropertyValueChangedCallback(
    name: string,
    oldValue: any,
    newValue: any,
    arrayChanges?: ArrayChanges,
    target?: Base,
    locChange?: ILocalizableStringChange
  ) {
    const fireCallback = (obj: Base): void => {
      if (!!obj && !!obj.onPropertyValueChangedCallback) {
        obj.onPropertyValueChangedCallback(name, oldValue, newValue, target, arrayChanges, locChange);
      }
    };
    if (this.isInternal) {
      fireCallback(this);
      return;
    }
    if (!target) target = this;
    var notifier: any = this.getSurvey();
    if (!notifier) notifier = this;
    fireCallback(notifier);
    if (notifier !== this) {
      fireCallback(this);
    }
  }
  public addExpressionProperty(name: string, onExecute: (obj: Base, res: any) => void, canRun?: (obj: Base) => boolean, useStrictDependencies?: boolean, onReset?: (obj: Base) => void): void {
    if (!this.expressionInfo) {
      this.expressionInfo = {};
    }
    this.expressionInfo[name] = { onExecute: onExecute, canRun: canRun, useStrictDependencies: useStrictDependencies, onReset: onReset };
  }
  public validateExpression(name: string, expression: string, options: IExpressionValidationOptions): IExpressionValidationResult | undefined {
    if (!expression) return undefined;
    const prop = this.getPropertyByName(name);
    const isCondition = !!prop && prop.type == "condition";
    const runner = this.createExpressionRunner(expression);
    const errors = runner.validate(this.getValueGetterContext(), options, isCondition);
    return errors.length ? { obj: this, propertyName: name, errors: errors } : undefined;
  }
  /**
   * Validates expressions used in the survey.
   *
   * This method detects the following types of errors:
   *
   * - Unknown variable\
   * The expression references an undefined variable or an unknown question, panel, or page name.
   *
   * - Unknown function\
   * The expression references an unregistered function.
   *
   * - Semantic error\
   * The expression is syntactically valid but has no meaningful effect because it always evaluates to the same value.
   *
   * - Syntax error\
   * The expression contains invalid syntax, such as unmatched parentheses, missing operands, or invalid operators.
   *
   * You can disable checks for unknown variables, unknown functions, and semantic errors by passing an `options` object with the `variables`, `functions`, or `semantics` property set to `false`. Syntax errors are always validated.
   *
   * ```js
   * // ...
   * // Omitted: `SurveyModel` creation
   * // ...
   *
   * // Validate syntax errors only
   * const res = survey.validateExpressions({
   *   variables: false,
   *   functions: false,
   *   semantics: false
   * });
   * ```
   * @param options Configuration options that control which validation checks are performed.
   * @param {boolean} options.variables Pass `false` to disable validation of unknown variables.
   * @param {boolean} options.functions Pass `false` to disable validation of unknown functions.
   * @param {boolean} options.semantics Pass `false` to disable validation of semantic errors.
   * @returns An [`IExpressionValidationResult`](https://surveyjs.io/form-library/documentation/api-reference/IExpressionValidationResult) array.
   * @since 2.5.7
   */
  public validateExpressions(options: IExpressionValidationOptions = { functions: true, variables: true, semantics: true }): IExpressionValidationResult[] {
    const result: IExpressionValidationResult[] = [];
    Serializer.getPropertiesByObj(this).forEach(prop => {
      if (prop.isExpression) {
        const errors = this.validateExpression(prop.name, this[prop.name], options);
        if (errors) {
          result.push(errors);
        }
      }
    });
    for (let child of this.getAllChildren()) {
      const errors = child.validateExpressions(options);
      if (errors && errors.length > 0) {
        result.push(...errors);
      }
    }
    return result;
  }
  protected getAllChildren(): Base[] {
    return [];
  }
  /* An expression of the object or of its children (the ones validateExpressions walks) calls a registered
     function that may read element state, async ones included. The runners are the object's own: each
     expression is parsed once and follows its text. */
  protected hasExpressionCallingElementReader(): boolean {
    const props = Serializer.getPropertiesByObj(this);
    for (let i = 0; i < props.length; i++) {
      if (!props[i].isExpression) continue;
      const runner = this.getExpressionByProperty(props[i].name);
      if (!!runner && isExpressionCallingElementReader(runner)) return true;
    }
    return this.getAllChildren().some((child: Base): boolean => child.hasExpressionCallingElementReader());
  }
  public getDataFilteredProperties(): any {
    return {};
  }
  protected runConditionCore(properties: HashTable<any>): void {
    if (!this.expressionInfo) return;
    for (var key in this.expressionInfo) {
      this.runConditionItemCore(key, properties);
    }
  }
  protected canRunConditions(): boolean {
    return !this.isDesignMode;
  }
  private checkConditionPropertyChanged(propName: string): void {
    if (!this.expressionInfo || !this.expressionInfo[propName]) return;
    if (!this.canRunConditions()) return;
    const info = this.expressionInfo[propName];
    if (!this.getPropertyValue(propName)) {
      if (info.onReset) info.onReset(this);
      return;
    }
    this.runConditionItemCore(propName, this.getDataFilteredProperties());
  }
  protected runConditionItemCore(propName: string, properties: HashTable<any>): void {
    const info = this.expressionInfo[propName];
    const expression = this.getPropertyValue(propName);
    if (!expression) return;
    if (!!info.canRun && !info.canRun(this)) return;
    if (info.useStrictDependencies && this.hasRunExpression(propName) && this.canSkipRunningExpression(propName)) return;
    this.runExpressionByProperty(propName, properties, (res) => {
      info.onExecute(this, res);
    });
  }
  // An expression this object has not run yet (an element created inside a value-change pass, a changed
  // expression) is never skipped by the pass keys: its result is still the property default.
  // The skip check itself creates the hash entry, so "has an entry" does not mean "has run".
  private hasRunExpression(propName: string): boolean {
    const info = !!this.runExpressionHash ? this.runExpressionHash[propName] : undefined;
    return !!info && info.ranExpression === this[propName];
  }
  protected canSkipRunningExpression(propName: string): boolean {
    const keys = this.getValueChangedKeys();
    if (!keys) return false;
    return this.canSkipExpressionByKeys(this.getExpressionByProperty(propName), keys);
  }
  // The survey's value-change pass (SurveyModel.getValueChangedKeys), or undefined outside of it
  protected getValueChangedKeys(): ChangedKeys {
    const survey: any = this.getSurvey();
    return !!survey && typeof survey.getValueChangedKeys === "function" ? survey.getValueChangedKeys() : undefined;
  }
  // keys: the survey's pass, or keys of the caller's own (a trigger's), checked once by an object over them
  protected canSkipExpressionByKeys(runner: ExpressionRunner, keys: ChangedKeys | any, vars?: string[], isClearedKeyChanged?: boolean, contextKeys?: HashTable<any>): boolean {
    if (!keys) return false;
    return this.getChangedKeys(keys).canSkip(runner, vars, isClearedKeyChanged, contextKeys);
  }
  protected getChangedKeys(keys: ChangedKeys | any): ChangedKeys {
    return keys instanceof ChangedKeys ? keys : new ChangedKeys(keys, this.getSurveyVariableNamesInfo());
  }
  // The parsed variable names shared by every runner of the survey (SurveyModel.getVariableNamesInfo),
  // also for the names a trigger passes. Without a survey (a new Base()) each runner keeps its own items.
  protected getSurveyVariableNamesInfo(): Map<string, IValueGetterNameInfo> {
    const survey: any = this.getSurvey();
    return !!survey && typeof survey.getVariableNamesInfo === "function" ? survey.getVariableNamesInfo() : undefined;
  }
  private asynExpressionHash: any;
  private doBeforeAsynRun(id: number): void {
    if (!this.asynExpressionHash)this.asynExpressionHash = {};
    const isChanged = !this.isAsyncExpressionRunning;
    this.asynExpressionHash[id] = true;
    if (isChanged) {
      this.onAsyncRunningChanged();
    }
  }
  private doAfterAsynRun(id: number): void {
    if (!!this.asynExpressionHash) {
      delete this.asynExpressionHash[id];
      if (!this.isAsyncExpressionRunning) {
        this.onAsyncRunningChanged();
      }
    }
  }
  protected onAsyncRunningChanged(): void { }
  // Stable read-only state: true while an asynchronous expression of this object is in flight.
  // SurveyModel.getRunningAsyncOperations() reads it on every expression owner, so a rename or a
  // semantics change here is a breaking change of that API.
  public get isAsyncExpressionRunning(): boolean {
    return !!this.asynExpressionHash && Object.keys(this.asynExpressionHash).length > 0;
  }
  private asyncRunIdCounter: number = 0;
  protected createExpressionRunner(expression: string): ExpressionRunner {
    const res = new ExpressionRunner(expression);
    // The run id correlates async start/complete callbacks within this object's asynExpressionHash.
    // Source it from a per-owner counter so it is unique across all of this object's runners without
    // relying on a module-level static.
    res.getRunId = (): number => ++this.asyncRunIdCounter;
    res.onBeforeAsyncRun = (id: number): void => { this.doBeforeAsynRun(id); };
    res.onAfterAsyncRun = (id: number): void => { this.doAfterAsynRun(id); };
    return res;
  }
  private runExpressionHash: HashTable<IExpressionRunState>;
  protected getExpressionFromSurvey(propName: string): string {
    let expression = this[propName];
    if (!expression) return "";
    const survey = this.getSurvey();
    return !!survey ? survey.beforeExpressionRunning(this, propName, expression) : expression;
  }
  protected runExpressionByProperty(propName: string, properties: HashTable<any>,
    onExecute: (value: any) => void, canRun?: (runner: ExpressionRunner) => boolean): boolean {
    if (!this[propName]) return false;
    const expression = this.getExpressionFromSurvey(propName);
    if (!!expression) {
      const info = this.getExpressionInfoByProperty(propName, expression);
      info.ranExpression = this[propName];
      const runner = info.runner;
      if (info.isRunning) {
        // A request made while the run is synchronous (its own result changing a value it reads) is ignored
        if (info.isAsyncInFlight && (!canRun || canRun(runner)) && this.isAsyncRunStale(runner, () => this.canSkipRunningExpression(propName))) {
          info.rerun = () => { this.runExpressionByProperty(propName, properties, onExecute); };
        }
      } else if (!canRun || canRun(runner)) {
        const doRun = () => runner.runContext(this.getValueGetterContext(), this.getPropertiesCopy(properties, propName));
        if (!runner.canRun()) {
          doRun();
          return false;
        }
        info.isRunning = true;
        runner.onRunComplete = (value: any) => {
          const rerun = info.rerun;
          info.rerun = undefined;
          info.isAsyncInFlight = false;
          if (rerun) {
            // The result is computed from the old values: the cache of an async function keeps it,
            // the property does not get it
            info.isRunning = false;
            rerun();
            return;
          }
          try {
            onExecute(value);
          } finally {
            info.isRunning = false;
          }
        };
        try {
          doRun();
        } catch(e) {
          // An async run ends in onRunComplete, a synchronous throw never gets there
          info.isRunning = false;
          throw e;
        }
        // A run that has not ended by now waits for its async functions
        info.isAsyncInFlight = info.isRunning;
      }
    }
    return true;
  }
  protected getPropertiesCopy(properties: HashTable<any>, propName?: string): HashTable<any> {
    const copy: HashTable<any> = {};
    for (const key in properties) {
      copy[key] = properties[key];
    }
    if (propName) {
      copy.propertyName = propName;
    }
    return copy;
  }
  protected getExpressionByProperty(propName: string): ExpressionRunner {
    // Use the raw property value: resolving it via getExpressionFromSurvey would fire
    // survey.onExpressionRunning for a dependency check without an actual run. When the
    // event has subscribers that may rewrite expressions, dependency checks are disabled
    // entirely (see SurveyModel.getValueChangedKeys).
    const expression = this[propName];
    if (!expression) return null;
    return this.getExpressionInfoByProperty(propName, expression).runner;
  }
  // A run requested while an async run of the same expression is in flight replaces that run's result:
  // the function reads the values at the start. It is not needed when the expression reads no value,
  // or when none of the values it reads changed (canSkip)
  protected isAsyncRunStale(runner: ExpressionRunner, canSkip: () => boolean): boolean {
    const variables = runner.getVariables();
    return Array.isArray(variables) && variables.length > 0 && !canSkip();
  }
  private getExpressionInfoByProperty(propName: string, expression: string): IExpressionRunState {
    if (!this.runExpressionHash) {
      this.runExpressionHash = {};
    }
    let info = this.runExpressionHash[propName];
    if (!info) {
      info = { runner: this.createExpressionRunner(expression) };
      this.runExpressionHash[propName] = info;
    } else {
      info.runner.expression = expression;
    }
    return info;
  }
  /**
   * Registers a single value change handler for one or multiple properties.
   *
   * The `registerPropertyChangedHandlers` and [`unregisterPropertyChangedHandlers`](#unregisterPropertyChangedHandlers) methods allow you to manage property change event handlers dynamically. If you only need to attach an event handler without removing it afterwards, you can use the [`onPropertyChanged`](#onPropertyChanged) event instead.
   * @param propertyNames An array of one or multiple property names.
   * @param handler A function to call when one of the listed properties change. Accepts a new property value as an argument.
   * @param key *(Optional)* A key that identifies the current registration. If a function for one of the properties is already registered with the same key, the function will be overwritten. You can also use the key to subsequently unregister handlers.
   * @see unregisterPropertyChangedHandlers
   */
  public registerPropertyChangedHandlers(propertyNames: Array<string>, handler: any, key: string = null): void {
    for (var i = 0; i < propertyNames.length; i++) {
      this.registerFunctionOnPropertyValueChanged(propertyNames[i], handler, key);
    }
  }
  /**
   * Unregisters value change event handlers for the specified properties.
   * @param propertyNames An array of one or multiple property names.
   * @param key *(Optional)* A key of the registration that you want to cancel.
   * @see registerPropertyChangedHandlers
   */
  public unregisterPropertyChangedHandlers(propertyNames: Array<string>, key: string = null): void {
    for (var i = 0; i < propertyNames.length; i++) {
      this.unRegisterFunctionOnPropertyValueChanged(propertyNames[i], key);
    }
  }
  public registerFunctionOnPropertyValueChanged(name: string, func: any, key: string = null): void {
    if (!this.propChangeHandlers) {
      this.propChangeHandlers = new Map<string, Map<any, IPropChangeHandler>>();
    }
    let handlers = this.propChangeHandlers.get(name);
    if (!handlers) {
      handlers = new Map<any, IPropChangeHandler>();
      this.propChangeHandlers.set(name, handlers);
    }
    if (key) {
      const item = handlers.get(key);
      if (item) {
        item.func = func;
        return;
      }
    }
    const entry: IPropChangeHandler = { name: name, func: func, key: key };
    // Only a truthy key replaces; null, undefined and "" entries stack, each one in its own slot.
    handlers.set(key ? key : entry, entry);
  }
  public registerFunctionOnPropertiesValueChanged(names: Array<string>, func: any, key: string = null): void {
    this.registerPropertyChangedHandlers(names, func, key);
  }
  public unRegisterFunctionOnPropertyValueChanged(name: string, key: string = null): Array<any> {
    const handlers = this.propChangeHandlers?.get(name);
    if (!handlers) return undefined;
    let slot: any = undefined;
    if (key) {
      if (handlers.has(key)) slot = key;
    } else {
      // Stacked entries are rare: scan this name only. "==" lets null and undefined match each other, not "".
      for (const [itemSlot, item] of handlers) {
        if (!item.key && item.key == key) {
          slot = itemSlot;
          break;
        }
      }
    }
    if (slot === undefined) return undefined;
    const removed = handlers.get(slot);
    handlers.delete(slot);
    return [removed];
  }
  public unRegisterFunctionOnPropertiesValueChanged(names: Array<string>, key: string = null): void {
    this.unregisterPropertyChangedHandlers(names, key);
  }
  public addPropertyDependency(obj: Base, propertyName: string): void {
    if (!obj || !propertyName || !(obj instanceof Base)) return;
    const id = this.uniqueId + "_" + obj.uniqueId + "_" + propertyName;
    if (!this.expressionDependencies[id]) {
      obj.registerFunctionOnPropertyValueChanged(propertyName, () => {
        this.onDependencyValueChanged(obj, propertyName);
      }, id);
      this.expressionDependencies[id] = { obj, propertyName };
    }
  }
  protected onDependencyValueChanged(obj: Base, propertyName: string): void {
    this.runConditionCore(this.getDataFilteredProperties());
    this.locStrsChanged();
  }
  public createCustomLocalizableObj(name: string): LocalizableString {
    const locStr = this.getLocalizableString(name);
    if (locStr) return locStr;
    return this.createLocalizableString(name, <ILocalizableOwner>(<any>this), false, true);
  }
  public getLocale(): string {
    const locOwner = this.getSurvey();
    return !!locOwner ? locOwner.getLocale() : "";
  }
  public getLocalizationString(strName: string): string {
    return getLocaleString(strName, this.getLocale());
  }
  public getLocalizationFormatString(strName: string, ...args: any[]): string {
    const str: any = this.getLocalizationString(strName);
    if (!str || !str.format) return "";
    return str.format(...args);
  }
  // Do not remove: public API for custom classes, although nothing in our own packages calls it.
  // A custom question calls it in the constructor to define a localizable property, see
  // docs/customize-question-types-add-custom-properties-to-a-form.md ("Define a Custom Localizable Property")
  // and the "Implement a Descriptive Text Element" demo. It was removed as unused in #12294 (v3.2.6), and that code
  // failed with "this.createLocString is not a function". Our own classes create strings on demand: getOrCreateLocStr.
  protected createLocString(params: { name: string, owner?: ILocalizableOwner, supportsMarkdown?: boolean, translationKey?: string, hasTranslation?: boolean }): LocalizableString {
    const defaultStr = params.translationKey || params.hasTranslation;
    return this.createLocalizableString(params.name, params.owner, params.supportsMarkdown, defaultStr);
  }
  protected createLocalizableString(
    name: string,
    owner?: ILocalizableOwner,
    supportsMarkdown: boolean = false,
    defaultStr: boolean | string = false
  ): LocalizableString {
    if (!owner) {
      owner = <ILocalizableOwner>(<any>this);
    }
    let locName = undefined;
    if (defaultStr) {
      locName = defaultStr === true ? name : defaultStr;
    }
    const locStr = this.createLocalizableStringCore(owner, name, supportsMarkdown, locName);
    const prop = this.getPropertyByName(name);
    locStr.disableLocalization = prop && prop.isLocalizable === false;
    locStr.allowEmpty = !!prop && prop.allowEmpty === true;
    return locStr;
  }
  protected createLocalizableStringCore(owner: ILocalizableOwner, name: string, supportsMarkdown: boolean, locName?: string): LocalizableString {
    const locStr = new LocalizableString(owner, supportsMarkdown, name, locName);
    if (!!name) {
      locStr.onStrChanged = (oldValue: string, newValue: string, locChange?: ILocalizableStringChange) => {
        this.propertyValueChanged(name, oldValue, newValue, undefined, undefined, locChange);
      };
      // The text, or a value it shows, has changed: a component that read the string (getLocStringText) renders it
      // again. The string keeps its value outside the property hash, so setPropertyValueCore does not notify the UI.
      locStr.onRenderedTextChanged = () => {
        if (this.isDisposedValue) return;
        this.onLocalizableStringRenderedTextChanged(name);
        if (!!this.onPropertyValueCoreChanged) {
          Base.fireUICallbacks(() => this.onPropertyValueCoreChanged, this, { name, newValue: undefined });
        }
      };
    }
    if (!this.localizableStrings) {
      this.localizableStrings = {};
    }
    this.localizableStrings[name] = locStr;
    return locStr;
  }
  public getLocalizableString(name: string): LocalizableString {
    const ls = this.localizableStrings;
    return !!ls ? ls[name] : null;
  }
  // The string of a property this object takes from its original object (getOriginalByProperty):
  // a matrix column's title is its template question's string
  protected getOriginalLocalizableString(name: string): LocalizableString {
    const obj = this.getOriginalObj();
    if (!obj || obj === this) return null;
    const orgObj = this.getOriginalByProperty(name);
    return !!orgObj && orgObj !== this ? orgObj.getLocalizableString(name) : null;
  }
  protected getOrCreateLocStr(name: string, supportsMarkdown: boolean = false, defaultStr: boolean | string = false, onCreate?: (newLocStr: LocalizableString) => void): LocalizableString {
    let locStr = this.getLocalizableString(name);
    if (!locStr) {
      locStr = this.createLocalizableString(name, undefined, supportsMarkdown, defaultStr);
      if (onCreate) {
        onCreate(locStr);
      }
    }
    return locStr;
  }
  protected locStrChanged(name: string): void {
    const locStr = this.getLocalizableString(name);
    if (locStr) {
      locStr.strChanged();
    }
  }
  protected isLocStrEmpty(name: string): boolean {
    const locStr = this.getLocalizableString(name);
    return !locStr || locStr.isEmpty;
  }
  public getLocalizableStringText(name: string, defaultStr: string = ""): string {
    return this.getLocStringText(this.getLocalizableString(name), defaultStr);
  }
  public setLocalizableStringText(name: string, value: string) {
    this.setLocStringText(this.getLocalizableString(name), value);
  }
  protected getLocStringText(locStr: LocalizableString, defaultStr: string = ""): string {
    this.locStringAccessed(locStr);
    return locStr?.text || defaultStr;
  }
  protected getLocStringHtml(locStr: LocalizableString): string {
    this.locStringAccessed(locStr);
    return locStr?.textOrHtml || "";
  }
  // A read of a localizable string's value; the value is not in the property hash, so getPropertyValueCore does not see it.
  // A getter that reads the string some other way (calculatedText) calls it, or a component that rendered it is not redrawn.
  protected locStringAccessed(locStr: LocalizableString): void {
    const name = locStr?.name;
    if (!name) return;
    Base.collectDependency(this, name);
    if (Base.currentPropertyAccessListener) {
      Base.currentPropertyAccessListener.onPropertyAccessed(this, name);
    }
  }
  protected setLocStringText(locStr: LocalizableString, value: string) {
    if (!locStr) return;
    let oldValue = locStr.text;
    if (oldValue != value) {
      locStr.text = value;
    }
  }
  public addUsedLocales(locales: Array<string>): void {
    if (!!this.localizableStrings) {
      for (let key in this.localizableStrings) {
        let item = this.getLocalizableString(key);
        if (item)this.addLocStringToUsedLocales(item, locales);
      }
    }
    if (!!this.arraysInfo) {
      for (let key in this.arraysInfo) {
        const prop = this.getPropertyByName(key);
        if (!prop || !prop.isPropertySerializable(this)) continue;
        let items = this.getPropertyValue(key);
        if (!items || !items.length) continue;
        for (let i = 0; i < items.length; i++) {
          let item = items[i];
          if (item && item.addUsedLocales) {
            item.addUsedLocales(locales);
          }
        }
      }
    }
  }
  public searchText(text: string, founded: Array<IFindElement>) {
    var strs: Array<LocalizableString> = [];
    this.getSearchableLocalizedStrings(strs);
    for (var i = 0; i < strs.length; i++) {
      if (strs[i].setFindText(text)) {
        founded.push({ element: this, str: strs[i] });
      }
    }
  }
  private getSearchableLocalizedStrings(arr: Array<LocalizableString>) {
    if (!!this.localizableStrings) {
      let keys: Array<string> = [];
      this.getSearchableLocKeys(keys);
      for (var i = 0; i < keys.length; i++) {
        let item = this.getLocalizableString(keys[i]);
        if (item) arr.push(item);
      }
    }
    if (!this.arraysInfo) return;
    let keys: Array<string> = [];
    this.getSearchableItemValueKeys(keys);
    for (var i = 0; i < keys.length; i++) {
      var items = this.getPropertyValue(keys[i]);
      if (!items) continue;
      for (var j = 0; j < items.length; j++) {
        arr.push(items[j].locText);
      }
    }
  }
  protected getSearchableLocKeys(keys: Array<string>) { }
  protected getSearchableItemValueKeys(keys: Array<string>) { }
  private addLocStringToUsedLocales(
    locStr: LocalizableString,
    locales: Array<string>
  ) {
    var locs = locStr.getLocales();
    for (var i = 0; i < locs.length; i++) {
      if (locales.indexOf(locs[i]) < 0) {
        locales.push(locs[i]);
      }
    }
  }
  protected createItemValues(name: string): Array<any> {
    var self = this;
    var result = this.createNewArray(name, function (item: any) {
      item.locOwner = self;
      item.ownerPropertyName = name;
      if (typeof item.getSurvey == "function") {
        const survey: any = item.getSurvey();
        if (!!survey && typeof survey.makeReactive == "function") {
          survey.makeReactive(item);
        }
      }
    });
    this.arraysInfo[name].isItemValues = true;
    return result;
  }
  // UI components subscribe here, thousands per survey or page in a large survey.
  // A Set keeps add and remove O(1); an EventBase scans its array on both.
  private static fireUICallbacks<T>(getCallbacks: () => Set<(sender: Base, options: T) => void>, sender: Base, options: T): void {
    // Iterate a copy, as EventBase.fire does: a callback that re-renders a component removes and re-adds
    // itself, and a live Set iteration would call it again for this change.
    const callbacks = Array.from(getCallbacks());
    for (let i = 0; i < callbacks.length; i++) {
      callbacks[i](sender, options);
      if (!getCallbacks()) return;
    }
  }
  private onArrayChanged: Set<(sender: Base, options: IPropertyArrayValueChangedEvent) => void>;
  public addOnArrayChangedCallback(callback: (sender: Base, options: IPropertyArrayValueChangedEvent) => void) {
    if (!this.onArrayChanged) {
      this.onArrayChanged = new Set();
    }
    this.onArrayChanged.add(callback);
  }
  public removeOnArrayChangedCallback(callback: (sender: Base, options: IPropertyArrayValueChangedEvent) => void) {
    if (!!this.onArrayChanged) {
      this.onArrayChanged.delete(callback);
      if (this.onArrayChanged.size === 0) {
        this.onArrayChanged = undefined;
      }
    }
  }
  private notifyArrayChanged(name: string, ar: any, arrayChanges: ArrayChanges) {
    !!this.onArrayChanged && Base.fireUICallbacks(() => this.onArrayChanged, this, { arrayChanges, name, newValue: ar, valueFromHash: this.propertyHash[name] });
  }
  private onPropertyValueCoreChanged: Set<(sender: Base, options: IPropertyValueChangedEvent) => void>;
  public addOnPropertyValueChangedCallback(callback: (sender: Base, options: IPropertyValueChangedEvent) => void) {
    if (!this.onPropertyValueCoreChanged) {
      this.onPropertyValueCoreChanged = new Set();
    }
    this.onPropertyValueCoreChanged.add(callback);
  }
  public removeOnPropertyValueChangedCallback(callback: (sender: Base, options: IPropertyValueChangedEvent) => void) {
    if (!!this.onPropertyValueCoreChanged) {
      this.onPropertyValueCoreChanged.delete(callback);
      if (this.onPropertyValueCoreChanged.size === 0) {
        this.onPropertyValueCoreChanged = undefined;
      }
    }
  }
  protected createNewArrayCore(name: string, isCalcValue?: boolean): Array<any> {
    var res = null;
    if (!!this.createArrayCoreHandler) {
      res = this.createArrayCoreHandler(this.propertyHash, name);
    }
    if (!res) {
      res = new Array<any>();
      this.setPropertyValueCore(this.propertyHash, name, res, isCalcValue);
    }
    return res;
  }
  protected ensureArray(
    name: string,
    onPush: any = null,
    onRemove: any = null
  ) {
    if (this.arraysInfo && this.arraysInfo[name]) {
      return;
    }

    return this.createNewArray(name, onPush, onRemove);
  }

  protected createNewArray(
    name: string,
    onPush: any = null,
    onRemove: any = null,
    isCalcValue?: boolean
  ): Array<any> {
    var newArray = this.createNewArrayCore(name, isCalcValue);
    if (!this.arraysInfo) {
      this.arraysInfo = {};
    }
    this.arraysInfo[name] = { onPush: onPush, isItemValues: false };
    var self = this;
    // Runs after the native call: every item is in place when the callbacks and subscribers see the array.
    const onItemsChanged = (index: number, itemsToAdd: Array<any>, deletedItems: Array<any>): void => {
      if (self.isDisposedValue) return;
      if (onRemove) {
        for (var i = 0; i < deletedItems.length; i++) {
          onRemove(deletedItems[i]);
        }
      }
      if (onPush) {
        for (var i = 0; i < itemsToAdd.length; i++) {
          onPush(itemsToAdd[i], index + i);
        }
      }
      const arrayChanges = new ArrayChanges(index, deletedItems.length, itemsToAdd, deletedItems);
      self.propertyValueChanged(name, newArray, newArray, arrayChanges);
      self.notifyArrayChanged(name, newArray, arrayChanges);
    };
    newArray.push = function (...items: Array<any>): number {
      const oldLength = newArray.length;
      var result = Object.getPrototypeOf(newArray).push.call(newArray, ...items);
      if (items.length > 0) onItemsChanged(oldLength, items, []);
      return result;
    };
    newArray.shift = function (): any {
      const oldLength = newArray.length;
      var result = Object.getPrototypeOf(newArray).shift.call(newArray);
      if (oldLength > 0) onItemsChanged(0, [], [result]);
      return result;
    };
    newArray.unshift = function (...items: Array<any>): number {
      var result = Object.getPrototypeOf(newArray).unshift.call(newArray, ...items);
      if (items.length > 0) onItemsChanged(0, items, []);
      return result;
    };
    newArray.pop = function (): any {
      const oldLength = newArray.length;
      var result = Object.getPrototypeOf(newArray).pop.call(newArray);
      if (oldLength > 0) onItemsChanged(oldLength - 1, [], [result]);
      return result;
    };
    // The native splice tells an omitted deleteCount from an undefined one, so the arguments go as they came.
    newArray.splice = function (...args: Array<any>): Array<any> {
      const index = self.getSpliceIndex(args[0], newArray.length);
      var result = Object.getPrototypeOf(newArray).splice.call(newArray, ...args);
      onItemsChanged(index, args.slice(2), result);
      return result;
    };

    return newArray;
  }
  private getSpliceIndex(start: any, length: number): number {
    // || 0: NaN, and the -0 that a start between -1 and 0 truncates to
    const index = Math.trunc(Number(start)) || 0;
    return index < 0 ? Math.max(length + index, 0) : Math.min(index, length);
  }
  protected getItemValueType(): string {
    return undefined;
  }
  protected setArray(
    name: string,
    dest: any[],
    src: any[],
    isItemValues: boolean,
    onPush: any
  ) {
    var deletedItems = [].concat(dest);
    Object.getPrototypeOf(dest).splice.call(dest, 0, dest.length);
    if (!!src) {
      for (var i = 0; i < src.length; i++) {
        var item = src[i];
        if (isItemValues) {
          if (!!Base.createItemValue) {
            item = Base.createItemValue(item, this.getItemValueType());
          }
        }
        Object.getPrototypeOf(dest).push.call(dest, item);
        if (onPush) onPush(dest[i]);
      }
      delete (<any>dest).isReset;
    } else {
      (<any>dest).isReset = true;
    }
    const arrayChanges = new ArrayChanges(
      0,
      deletedItems.length,
      dest,
      deletedItems
    );
    this.propertyValueChanged(name, deletedItems, dest, arrayChanges);
    this.notifyArrayChanged(name, dest, arrayChanges);
  }
  // Value-change checks: case and trimming are always explicit, so the survey's comparator settings do not apply here
  protected isTwoValueEquals(
    x: any,
    y: any,
    caseInSensitive: boolean = false,
    trimString: boolean = false,
    ignoreOrder: boolean = false
  ): boolean {
    return Helpers.checkIfValuesEqual(x, y, { ignoreOrder: ignoreOrder, caseSensitive: !caseInSensitive, trimStrings: trimString, doNotConvertNumbers: true });
  }
  // Compares values as the survey does: caseSensitive and trimStrings come from its settings.
  // The settings apply to two strings only (also inside two arrays or objects), so other pairs do not read them.
  protected isTwoValueEqualsInSurvey(x: any, y: any): boolean {
    if (x === y) return true;
    const tX = typeof x;
    const tY = typeof y;
    const mayCompareStrings = tX === "string" && tY === "string" || tX === "object" && tY === "object" && x !== null && y !== null;
    return Helpers.checkIfValuesEqual(x, y, { ignoreOrder: false, settings: mayCompareStrings ? this.getSurveyRuntimeSettings() : undefined });
  }
  // The settings of the survey this object belongs to; undefined (the global settings) without one
  protected getSurveyRuntimeSettings(): ISurveyRuntimeSettings {
    return getRuntimeSettingsOfSurvey(this.getSurvey());
  }
  private static copyObject(dst: any, src: any) {
    for (var key in src) {
      var source = src[key];
      if (typeof source === "object") {
        source = {};
        this.copyObject(source, src[key]);
      }
      dst[key] = source;
    }
  }
  protected copyCssClasses(dest: any, source: any): void {
    if (!source) return;
    if (typeof source === "string" || source instanceof String) {
      dest["root"] = source;
    } else {
      Base.copyObject(dest, source);
    }
  }
  public getElementsInDesign(includeHidden: boolean = false): Array<IElement> {
    return [];
  }
  public get animationAllowed(): boolean {
    return this.getIsAnimationAllowed();
  }
  protected getIsAnimationAllowed(): boolean {
    return isAnimationEnabled() && this.animationAllowedLock >= 0 && !this.isLoadingFromJson && !this.isDisposed && !!this.onElementRerendered;
  }
  private animationAllowedLock: number = 0;
  public blockAnimations(): void {
    this.animationAllowedLock--;
  }
  public releaseAnimations(): void {
    this.animationAllowedLock++;
  }
  public runWithoutAnimations<T>(func: () => T): T {
    this.blockAnimations();
    try {
      return func();
    } finally {
      this.releaseAnimations();
    }
  }
  public onElementRerenderedEventLock = 0;
  public get onElementRerenderedEventEnabled () {
    return this.onElementRerenderedEventLock > 0;
  }
  public enableOnElementRerenderedEvent(): void {
    this.onElementRerenderedEventLock++;
  }
  public disableOnElementRerenderedEvent(): void {
    this.onElementRerenderedEventLock--;
    if (this.onElementRerenderedEventLock === 0) {
      this._onElementRerendered.fire(this, { isCancel: true });
    }
  }
  protected _onElementRerendered: EventBase<Base> = new EventBase();
  public get onElementRerendered(): EventBase<Base> {
    return this.onElementRerenderedEventEnabled ? this._onElementRerendered : undefined;
  }
  public afterRerenderCallback = () => { this.afterRerender(); };
  public afterRerender(): void {
    this.onElementRerendered?.fire(this, { isCancel: false });
  }
}

export class ArrayChanges<T = any> {
  constructor(
    public index: number,
    public deleteCount: number,
    public itemsToAdd: T[],
    public deletedItems: T[]
  ) { }
}
