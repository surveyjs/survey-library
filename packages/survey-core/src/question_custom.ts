import { Question, IConditionObject, QuestionValueGetterContext, QuestionArrayGetterContext, QuestionValueType, NestedElementVisit, NestedWalkBuild, IVerifyDataContext } from "./question";
import { Serializer, CustomPropertiesCollection, JsonObjectProperty } from "./jsonobject";
import { Base, ArrayChanges } from "./base";
import {
  ISurveyImpl,
  ISurveyData,
  ISurvey,
  ITextProcessor,
  IPanel,
  IElement,
  IQuestion,
  IProgressInfo
} from "./base-interfaces";
import { SurveyElement } from "./survey-element";
import { PanelModel } from "./panel";
import { PanelLayoutColumnModel } from "./panel-layout-column";
import { Helpers, HashTable } from "./helpers";
import { ItemValue } from "./itemvalue";
import type { ISelectQuestion } from "./question_baseselect";
import { TextContextProcessor } from "./textPreProcessor";
import { toCssClasses } from "./utils/cssClassBuilder";
import { LocalizableString } from "./localizablestring";
import { SurveyError } from "./survey-error";
import { CustomError } from "./error";
import { ConsoleWarnings } from "./console-warnings";
import { settings } from "./settings";
import { ChangedKeys, IValueGetterContext, IValueGetterContextGetValueParams, IValueGetterInfo, PropertyGetterContext } from "./conditions/conditionProcessValue";
import { ValidationContext } from "./question";
import { Scope, ValueScope } from "./utils/scope";
import { ObjectDataScope, getEmptyValuesSurvey, getActiveDataScope, getDataScopeHost } from "./nested-data/panel-data-scope";
import { setObjectKey, asScopeObject, deleteObjectPaths } from "./nested-data/data-object-utils";
import { forEachUnknownKey } from "./nested-data/data-key-index";
import { PanelDataScopeValueGetterContext } from "./nested-data/data-scope-contexts";

/**
 * An interface used to create custom question types.
 *
 * Refer to the following articles for more information:
 *
 * - [Create Specialized Question Types](https://surveyjs.io/form-library/documentation/customize-question-types/create-specialized-question-types)
 * - [Create Composite Question Types](https://surveyjs.io/form-library/documentation/customize-question-types/create-composite-question-types)
 */
export interface ICustomQuestionTypeConfiguration {
  /**
   * A name used to identify a custom question type.
   *
   * @see title
   */
  name: string;
  /**
   * A title used for this custom question type in the UI. When `title` is not specified, the `name` property value is used.
   *
   * @see name
   */
  title?: string;
  /**
   * The name of an icon to use for the custom question type.
   *
   * [UI Icons](https://surveyjs.io/form-library/documentation/icons (linkStyle))
   */
  iconName?: string;
  internal?: boolean;
  /**
   * A function that is called when the custom question type is initialized. Use it to add, remove, or modify the type's properties (see [Override Base Question Properties](https://surveyjs.io/form-library/documentation/customize-question-types/create-composite-question-types#override-base-question-properties)).
   */
  onInit?(): void;
  /**
   * Specifies whether the custom question type is available in the Toolbox and the Add Question menu in Survey Creator.
   *
   * Default value: `true`
   *
   * Set this property to `false` if your custom question type is used only to customize Property Grid content and is not meant for a survey.
   */
  showInToolbox?: boolean;
  /* eslint-disable */
  /**
   * A default title for questions created with this question type. Survey authors can change the default title in the JSON object or in Survey Creator's Property Grid.
   *
   * You can specify the question title with a string value or with an object that defines different titles for different locales:
   *
   * ```js
   * import { ComponentCollection } from "survey-core";
   *
   * ComponentCollection.Instance.add({
   *   // ...
   *   defaultQuestionTitle: "Default title"
   * });
   * // ===== OR =====
   * ComponentCollection.Instance.add({
   *   // ...
   *   defaultQuestionTitle: {
   *     en: "Default title",
   *     de: "Standardtitel",
   *     fr: "Titre par défaut"
   *   }
   * });
   * ```
   */
  /* eslint-enable */
  defaultQuestionTitle?: any;
  /**
   * An array of property names to inherit from a base question or a Boolean value that specifies whether or not to inherit all properties.
   *
   * Default value: `false`
   *
   * When you create a [custom specialized question type](https://surveyjs.io/form-library/documentation/customize-question-types/create-specialized-question-types), you base it on another question type configured within the [`questionJSON`](#questionJSON) object. If the custom question type should inherit all properties from the base type, set the `inheritBaseProps` property to `true`. If you want to inherit only certain properties, set the `inheritBaseProps` property to an array of their names.
   *
   * > If `inheritBaseProps` is set to `true`, properties declared in the `questionJSON` object are hidden in Survey Creator. To make them editable, include their names explicitly in the `inheritBaseProps` array.
   *
   * [Create Specialized Question Types](https://surveyjs.io/form-library/documentation/customize-question-types/create-specialized-question-types (linkStyle))
   */
  inheritBaseProps?: false | true | Array<string>;
  /**
   * A function that is called when the custom question is created. Use it to access questions nested within a [composite question type](https://surveyjs.io/form-library/documentation/customize-question-types/create-composite-question-types).
   *
   * Parameters:
   *
   * - `question`: [Question](https://surveyjs.io/Documentation/Library?id=Question)\
   * The custom question.
   */
  onCreated?(question: Question): void;
  /**
   * A function that is called when JSON schemas are loaded.
   *
   * Parameters:
   *
   * - `question`: [Question](https://surveyjs.io/Documentation/Library?id=Question)\
   * A custom question.
   */
  onLoaded?(question: Question): void;
  /**
   * A function that is called after the entire question is rendered.
   *
   * Parameters:
   *
   * - `question`: [Question](https://surveyjs.io/Documentation/Library?id=Question)\
   * A custom question.
   * - `htmlElement`: `any`\
   * An HTML element that represents the custom question.
   */
  onAfterRender?(question: Question, htmlElement: any): void;
  /**
   * A function that is called each time a question nested within a [composite question](https://surveyjs.io/form-library/documentation/customize-question-types/create-composite-question-types) is rendered.
   *
   * Parameters:
   *
   * - `question`: [Question](https://surveyjs.io/Documentation/Library?id=Question)\
   * A composite question.
   * - `element`: [Question](https://surveyjs.io/Documentation/Library?id=Question)\
   * A nested question.
   * - `htmlElement`: `any`\
   * An HTML element that represents a nested question.
   */
  onAfterRenderContentElement?(
    question: Question,
    element: Question,
    htmlElement: any
  ): void;
  /**
   * A function that is called each time a question nested within a [composite question](https://surveyjs.io/form-library/documentation/customize-question-types/create-composite-question-types) requires an update of its CSS classes.
   *
   * Parameters:
   *
   * - `question`: [Question](https://surveyjs.io/Documentation/Library?id=Question)\
   * A composite question.
   * - `element`: [Question](https://surveyjs.io/Documentation/Library?id=Question)\
   * A nested question.
   * - `cssClasses`: `any`\
   * An object with CSS classes applied to a nested question, for example, `{ root: "class1", button: "class2" }`. You can modify this object to apply custom CSS classes.
   */
  onUpdateQuestionCssClasses?(question: Question, element: Question, cssClasses: any): void;
  /**
   * A function that is called when a custom question type property is changed. Use it to handle property changes.
   *
   * Parameters:
   *
   * - `question`: [Question](https://surveyjs.io/Documentation/Library?id=Question)\
   * A custom question.
   * - `propertyName`: `string`\
   * The name of the changed property.
   * - `newValue`: `any`\
   * A new value for the property.
   */
  onPropertyChanged?(
    question: Question,
    propertyName: string,
    newValue: any
  ): void;
  /**
   * A function that is called after the question value is changed in the UI.
   *
   * Parameters:
   *
   * - `question`: [Question](https://surveyjs.io/Documentation/Library?id=Question)\
   * A custom question.
   * - `name`: `string`\
   * The question's [name](https://surveyjs.io/Documentation/Library?id=Question#name).
   * - `newValue`: `any`\
   * A new value for the question.
   *
   * If you want to perform some actions when the value is changed in code as well as in the UI, implement the [`onValueSet`](https://surveyjs.io/form-library/documentation/api-reference/icustomquestiontypeconfiguration#onValueSet) function.
   */
  onValueChanged?(question: Question, name: string, newValue: any): void;
  /**
   * A function that is called before a question value is changed in the UI.
   *
   * This function should return the value you want to save: `newValue`, a custom value, or `undefined` if you want to clear the question value.
   *
   * Parameters:
   *
   * - `question`: [Question](https://surveyjs.io/Documentation/Library?id=Question)\
   * A custom question.
   * - `name`: `string`\
   * The question's [name](https://surveyjs.io/Documentation/Library?id=Question#name).
   * - `newValue`: `any`\
   * A new value for the question.
   */
  onValueChanging?(question: Question, name: string, newValue: any): any;
  /**
   * A function that is called when an [ItemValue](https://surveyjs.io/Documentation/Library?id=itemvalue) property is changed.
   *
   * Parameters:
   *
   * - `question`: [Question](https://surveyjs.io/Documentation/Library?id=Question)\
   * A custom question.
   * - `options.obj`: [ItemValue](https://surveyjs.io/Documentation/Library?id=itemvalue)\
   * An `ItemValue` object.
   * - `options.propertyName`: `string`\
   * The name of the property to which an array of `ItemValue` objects is assigned (for example, `"choices"` or `"rows"`).
   * - `options.name`: `string`\
   * The name of the changed property: `"text"` or `"value"`.
   * - `options.newValue`: `any`\
   * A new value for the property.
   */
  onItemValuePropertyChanged?(
    question: Question,
    options: { obj: ItemValue, propertyName: string, name: string, newValue: any }
  ): void;
  /**
   * A function that allows you to override the default `getDisplayValue()` implementation.
   */
  getDisplayValue?: ((keyAsText: boolean, value: any) => any) | ((question: Question) => any);
  /**
   * JSON schemas of nested questions. Specify this property to create a [composite question type](https://surveyjs.io/form-library/documentation/customize-question-types/create-composite-question-types).
   */
  elementsJSON?: any;
  /**
   * A function that allows you to create nested questions if you do not specify the `elementsJSON` property.
   *
   * @see elementsJSON
   */
  createElements?: any;
  /**
   * A JSON schema for a built-in question type on which the custom question type is based.
   *
   * Refer to the [Create Specialized Question Types](https://surveyjs.io/form-library/documentation/customize-question-types/create-specialized-question-types) help topic for more information.
   */
  questionJSON?: any;
  /**
   * A function that allows you to create a custom question if you do not specify the `questionJSON` property.
   *
   * @see questionJSON
   */
  createQuestion?: any;
  /**
   * A function that allows you to display different error texts based on conditions.
   * @param question A custom question. Use the `question.value` property to access the question's value.
   * @returns An error text.
   */
  getErrorText?(question: Question): string;
  /**
   * A function that is called after the question value is set.
   *
   * Parameters:
   *
   * - `question`: [Question](https://surveyjs.io/Documentation/Library?id=Question)\
   * A custom question.
   * - `newValue`: `any`\
   * A new value for the question.
   *
   * Unlike the [`onValueChanged`](https://surveyjs.io/form-library/documentation/api-reference/icustomquestiontypeconfiguration#onValueChanged) function, which is called only when the question value is changed in the UI, `onValueSet` is called when the value is changed in code as well.
   *
   * [View Demo](https://surveyjs.io/survey-creator/examples/smart-search-input/ (linkStyle))
   */
  onValueSet?(question: Question, newValue: any): void;
  onSetQuestionValue?(question: Question, newValue: any): void;
  valueToQuestion?(val: any): any;
  valueFromQuestion?(val: any): any;
  getValue?(val: any): any;
  setValue?(val: any): any;
  numberQuestionsWithHiddenTitle?: boolean;
}

export class ComponentQuestionJSON {
  private dynamicProperties: Array<JsonObjectProperty>;
  public constructor(public name: string, public json: ICustomQuestionTypeConfiguration) {
    var self = this;
    Serializer.addClass(
      name,
      [],
      function (json: any) {
        return ComponentCollection.Instance.createQuestion(
          !!json ? json.name : "",
          self
        );
      },
      "question"
    );
    const metaClass = Serializer.findClass(name);
    if (!!metaClass) {
      metaClass.getInheritedPropertiesCallback = (): Array<JsonObjectProperty> => self.getDynamicProperties();
    }
    this.onInit();
  }
  public onInit() {
    if (!this.json.onInit) return;
    this.json.onInit();
  }
  public onCreated(question: Question) {
    if (!this.json.onCreated) return;
    this.json.onCreated(question);
  }
  public onLoaded(question: Question) {
    if (!this.json.onLoaded) return;
    this.json.onLoaded(question);
  }
  public onAfterRender(question: Question, htmlElement: any): void {
    if (!this.json.onAfterRender) return;
    this.json.onAfterRender(question, htmlElement);
  }
  public onAfterRenderContentElement(
    question: Question,
    element: Question,
    htmlElement: any
  ): void {
    if (!this.json.onAfterRenderContentElement) return;
    this.json.onAfterRenderContentElement(question, element, htmlElement);
  }
  public onUpdateQuestionCssClasses(question: Question, element: Question, css: any): void {
    if (!this.json.onUpdateQuestionCssClasses) return;
    this.json.onUpdateQuestionCssClasses(question, element, css);
  }
  public onSetQuestionValue(question: Question, newValue: any): void {
    if (this.json.onSetQuestionValue) {
      this.json.onSetQuestionValue(question, newValue);
    }
    if (this.json.onValueSet) {
      this.json.onValueSet(question, newValue);
    }
  }
  public onPropertyChanged(
    question: Question,
    propertyName: string,
    newValue: any
  ): void {
    if (!this.json.onPropertyChanged) return;
    this.json.onPropertyChanged(question, propertyName, newValue);
  }
  public onValueChanged(question: Question, name: string, newValue: any): void {
    if (!this.json.onValueChanged) return;
    this.json.onValueChanged(question, name, newValue);
  }
  public onValueChanging(question: Question, name: string, newValue: any): any {
    if (!this.json.onValueChanging) return newValue;
    return this.json.onValueChanging(question, name, newValue);
  }
  public onGetErrorText(question: Question): string {
    if (!this.json.getErrorText) return undefined;
    return this.json.getErrorText(question);
  }
  public onItemValuePropertyChanged(
    question: Question,
    item: ItemValue,
    propertyName: string,
    name: string,
    newValue: any
  ): void {
    if (!this.json.onItemValuePropertyChanged) return;
    this.json.onItemValuePropertyChanged(question, {
      obj: item,
      propertyName: propertyName,
      name: name,
      newValue: newValue,
    });
  }
  public getDisplayValue(keyAsText: boolean, value: any, question: Question) {
    if (!this.json.getDisplayValue) return question.getDisplayValue(keyAsText, value);
    return (this.json as any).getDisplayValue(question);
  }
  public get defaultQuestionTitle(): any {
    return this.json.defaultQuestionTitle;
  }
  public setValueToQuestion(val: any): any {
    const converter = this.json.valueToQuestion || this.json.setValue;
    return !!converter ? converter(val) : val;
  }
  public getValueFromQuestion(val: any): any {
    const converter = this.json.valueFromQuestion || this.json.getValue;
    return !!converter ? converter(val) : val;
  }
  public get isComposite(): boolean {
    return !!this.json.elementsJSON || !!this.json.createElements;
  }
  public getDynamicProperties(): Array<JsonObjectProperty> {
    if (!Array.isArray(this.dynamicProperties)) {
      this.dynamicProperties = this.calcDynamicProperties();
    }
    return this.dynamicProperties;
  }
  public getNumberQuestionsWithHiddenTitle(res: boolean): boolean {
    const jsonRes = this.json.numberQuestionsWithHiddenTitle;
    return jsonRes === undefined ? res : jsonRes;
  }
  private calcDynamicProperties(): Array<JsonObjectProperty> {
    const baseProps = this.json.inheritBaseProps;
    if (!baseProps || !this.json.questionJSON) return [];
    const type = this.json.questionJSON.type;
    if (!type) return [];
    if (Array.isArray(baseProps)) {
      const props: Array<JsonObjectProperty> = [];
      baseProps.forEach(name => {
        const prop = Serializer.findProperty(type, name);
        if (prop) {
          props.push(prop);
        }
      });
      return props;
    }
    const invalidNames = [];
    for (let key in this.json.questionJSON) {
      invalidNames.push(key);
    }
    return Serializer.getDynamicPropertiesByTypes(this.name, type, invalidNames);
  }
}

export class ComponentCollection {
  public static Instance: ComponentCollection = new ComponentCollection();
  private customQuestionValues: Array<ComponentQuestionJSON> = [];
  public onCreateComposite: (
    name: string,
    questionJSON: ComponentQuestionJSON
  ) => QuestionCompositeModel;
  public onCreateCustom: (
    name: string,
    questionJSON: ComponentQuestionJSON
  ) => QuestionCustomModel;
  public onAddingJson: (name: string, isComposite: boolean) => void;
  public add(json: ICustomQuestionTypeConfiguration): void {
    if (!json) return;
    let name = json.name;
    if (!name) {
      throw "Attribute name is missed";
    }
    name = name.toLowerCase();
    if (!!this.getCustomQuestionByName(name)) {
      throw "There is already registered custom question with name '" +
      name +
      "'";
    }
    if (!!Serializer.findClass(name)) {
      throw "There is already class with name '" + name + "'";
    }
    var customQuestion = new ComponentQuestionJSON(name, json);
    if (!!this.onAddingJson)
      this.onAddingJson(name, customQuestion.isComposite);
    this.customQuestionValues.push(customQuestion);
  }
  public remove(componentName: string): boolean {
    if (!componentName) return false;
    const index = this.getCustomQuestionIndex(componentName.toLowerCase());
    if (index < 0) return false;
    this.removeByIndex(index);
    return true;
  }
  public get items(): Array<ComponentQuestionJSON> {
    return this.customQuestionValues;
  }
  public getCustomQuestionByName(name: string): ComponentQuestionJSON {
    const index = this.getCustomQuestionIndex(name);
    return index >= 0 ? this.customQuestionValues[index] : undefined;
  }
  private getCustomQuestionIndex(name: string): number {
    for (var i = 0; i < this.customQuestionValues.length; i++) {
      if (this.customQuestionValues[i].name === name) return i;
    }
    return -1;
  }
  private removeByIndex(index: number): void {
    Serializer.removeClass(this.customQuestionValues[index].name);
    this.customQuestionValues.splice(index, 1);
  }
  public clear(includeInternal?: boolean): void {
    for (let i = this.customQuestionValues.length - 1; i >= 0; i--) {
      if (includeInternal || !this.customQuestionValues[i].json.internal) {
        this.removeByIndex(i);
      }
    }
  }
  public createQuestion(
    name: string,
    questionJSON: ComponentQuestionJSON
  ): Question {
    if (!!questionJSON.isComposite)
      return this.createCompositeModel(name, questionJSON);
    return this.createCustomModel(name, questionJSON);
  }
  protected createCompositeModel(
    name: string,
    questionJSON: ComponentQuestionJSON
  ): QuestionCompositeModel {
    if (!!this.onCreateComposite)
      return this.onCreateComposite(name, questionJSON);
    return new QuestionCompositeModel(name, questionJSON);
  }
  protected createCustomModel(
    name: string,
    questionJSON: ComponentQuestionJSON
  ): QuestionCustomModel {
    if (!!this.onCreateCustom) return this.onCreateCustom(name, questionJSON);
    return new QuestionCustomModel(name, questionJSON);
  }
}

export abstract class QuestionCustomModelBase extends Question
  implements ISurveyImpl, ISurveyData, IPanel {
  private locQuestionTitle: LocalizableString;
  constructor(name: string, public customQuestion: ComponentQuestionJSON) {
    super(name);
    CustomPropertiesCollection.createProperties(this);
    this.locQuestionTitle = this.createLocalizableString("questionTitle");
    this.locQuestionTitle.setJson(this.customQuestion.defaultQuestionTitle);
    this.createWrapper();
    if (!!this.customQuestion) {
      this.customQuestion.onCreated(this);
    }
  }
  public getType(): string {
    return !!this.customQuestion ? this.customQuestion.name : "custom";
  }
  protected get supportsQuestionView(): boolean {
    return false;
  }
  public locStrsChanged(changes?: ChangedKeys): void {
    super.locStrsChanged(changes);
    if (!!this.getElement()) {
      this.getElement().locStrsChanged(changes);
    }
  }
  public randomSeedChanged(): void {
    if (!!this.getElement()) {
      this.getElement().randomSeedChanged();
    }
  }
  public localeChanged(): void {
    super.localeChanged();
    if (!!this.getElement()) {
      this.getElement().localeChanged();
    }
  }
  protected getDefaultTitle(): string {
    if (!this.locQuestionTitle.isEmpty) {
      return this.getProcessedText(this.locQuestionTitle.textOrHtml);
    }
    return super.getDefaultTitle();
  }
  public addUsedLocales(locales: Array<string>): void {
    super.addUsedLocales(locales);
    if (!!this.getElement()) {
      this.getElement().addUsedLocales(locales);
    }
  }
  public needResponsiveWidth(): boolean {
    const el: any = this.getElement();
    return !!el ? el.needResponsiveWidth() : false;
  }
  protected createWrapper(): void { }
  // The content question or the content panel goes with the question.
  public dispose(): void {
    super.dispose();
    this.getElement()?.dispose();
  }
  protected onPropertyValueChanged(name: string, oldValue: any, newValue: any): void {
    super.onPropertyValueChanged(name, oldValue, newValue);
    if (!!this.customQuestion && !this.isLoadingFromJson) {
      this.customQuestion.onPropertyChanged(this, name, newValue);
    }
  }
  public itemValuePropertyChanged(
    item: ItemValue,
    name: string,
    oldValue: any,
    newValue: any
  ) {
    super.itemValuePropertyChanged(item, name, oldValue, newValue);
    if (!!this.customQuestion && !this.isLoadingFromJson) {
      this.customQuestion.onItemValuePropertyChanged(
        this,
        item,
        item.ownerPropertyName,
        name,
        newValue
      );
    }
  }
  protected onFirstRenderingCore(): void {
    super.onFirstRenderingCore();
    const el = this.getElement();
    if (!!el) {
      el.onFirstRendering();
    }
  }
  public onHidingContent(): void {
    super.onHidingContent();
    const el: any = this.getElement();
    if (!!el) {
      el.onHidingContent();
    }
  }
  public getProgressInfo(): IProgressInfo {
    let res = super.getProgressInfo();
    if (!!this.getElement()) {
      res = this.getElement().getProgressInfo();
    }
    if (this.isRequired && res.requiredQuestionCount == 0) {
      res.requiredQuestionCount = 1;
      if (!this.isEmpty()) {
        res.answeredQuestionCount = 1;
      }
    }
    return res;
  }
  protected abstract getElement(): SurveyElement;
  protected initElement(el: SurveyElement) {
    if (!el) return;
    el.setSurveyImpl(this);
  }
  public setSurveyImpl(value: ISurveyImpl, isLight?: boolean) {
    super.setSurveyImpl(value, isLight);
    this.initElement(this.getElement());
  }
  private isLoadedCalled: boolean;
  private onCustomQuestionLoaded(): void {
    if (!this.isLoadedCalled && !!this.customQuestion && !!this.survey) {
      this.customQuestion.onLoaded(this);
      this.isLoadedCalled = true;
    }
  }
  public onSurveyLoad(): void {
    super.onSurveyLoad();
    this.isLoadedCalled = false;
    if (!!this.getElement()) {
      this.getElement().onSurveyLoad();
    }
    this.onCustomQuestionLoaded();
  }
  public setSurveyCore(value: ISurvey): void {
    super.setSurveyCore(value);
    if (this.isLoadedCalled === false && value) {
      this.onCustomQuestionLoaded();
    }
  }
  public afterRenderQuestionElement(el: HTMLElement) {
    //Do nothing
  }
  public afterRenderCore(el: any): void {
    super.afterRenderCore(el);
    if (!!this.customQuestion) {
      this.customQuestion.onAfterRender(this, el);
    }
  }
  protected onUpdateQuestionCssClasses(element: Question, css: any): void {
    if (!!this.customQuestion) {
      this.customQuestion.onUpdateQuestionCssClasses(this, element, css);
    }
  }
  protected setQuestionValue(newValue: any, updateIsAnswered = true) {
    super.setQuestionValue(newValue, updateIsAnswered);
    this.updateElementCss();
    if (!!this.customQuestion) {
      this.customQuestion.onSetQuestionValue(this, newValue);
    }
  }
  private newValueScope = new Scope();
  private get isSettingNewValue(): boolean {
    return this.newValueScope.isActive;
  }
  protected setNewValue(newValue: any) {
    this.newValueScope.run(() => super.setNewValue(newValue));
    this.updateElementCss();
  }
  protected onCheckForErrors(errors: Array<SurveyError>, isOnValueChanged: boolean, fireCallback: boolean): void {
    super.onCheckForErrors(errors, isOnValueChanged, fireCallback);
    if (!!this.customQuestion) {
      const text = this.customQuestion.onGetErrorText(this);
      if (!!text) {
        errors.push(new CustomError(text, this));
      }
    }
  }
  //ISurveyImpl
  getSurveyData(): ISurveyData {
    return this;
  }
  getTextProcessor(): ITextProcessor {
    return this.textProcessor;
  }
  //ISurveyData
  getValue(name: string): any {
    return this.value;
  }
  setValue(name: string, newValue: any, locNotification: boolean | "text", allowNotifyValueChanged?: boolean): any {
    if (!this.data) return;
    if (!!this.customQuestion) {
      this.customQuestion.onValueChanged(this, name, newValue);
    }
    var newName = this.convertDataName(name);
    let valueForSurvey = this.convertDataValue(name, newValue);
    if (this.valueToDataCallback) {
      valueForSurvey = this.valueToDataCallback(valueForSurvey);
    }
    // The custom question is the writer: inside a nesting container the survey reports it, not a lookup by name.
    this.data.setValue(newName, valueForSurvey, locNotification, allowNotifyValueChanged, this);
    this.updateIsAnswered();
    this.updateElementCss();
  }
  // A value set through an inner question bypasses Question.setNewValue, so the survey is not notified
  // about the custom question's own value change (e.g. onDynamicPanelValueChanged is not raised).
  // The old value is taken from data: the question value may already be updated by the inner question.
  protected getValueFromData(): any {
    return !!this.data ? this.getUnbindValue(this.data.getValue(this.getValueName())) : undefined;
  }
  protected notifySurveyOnValueChanged(oldValue: any): void {
    if (!this.isSettingNewValue && !!this.survey && !this.isEqualToValue(oldValue)) {
      this.survey.questionValueChanged(this, oldValue);
    }
  }
  protected getQuestionByName(name: string): IQuestion {
    return undefined;
  }
  protected isValueChanging(name: string, newValue: any): boolean {
    if (!!this.customQuestion) {
      const qValue = newValue;
      newValue = this.customQuestion.onValueChanging(this, name, newValue);
      if (!this.isTwoValueEqualsInSurvey(newValue, qValue)) {
        const q = this.getQuestionByName(name);
        if (!!q) {
          q.value = newValue;
          return true;
        }
      }
    }
    return false;
  }
  protected convertDataName(name: string): string {
    return this.getValueName();
  }
  protected convertDataValue(name: string, newValue: any): any {
    return newValue;
  }
  getComment(name: string): string {
    return !!this.data ? this.data.getComment(this.getValueName()) : "";
  }
  setComment(name: string, newValue: string, locNotification: boolean | "text"): any {
    if (!this.data) return;
    this.data.setComment(this.getValueName(), newValue, locNotification);
  }
  getFilteredProperties(): any {
    return !!this.data ? this.data.getFilteredProperties() : {};
  }
  findQuestionByName(name: string): IQuestion {
    return !!this.data ? this.data.findQuestionByName(name) : null;
  }
  //IPanel
  addElement(element: IElement, index: number) { }
  removeElement(element: IElement): boolean {
    return false;
  }
  getQuestionTitleLocation(): string {
    return "left";
  }
  getQuestionTitleWidth(): string {
    return undefined;
  }
  getColumsForElement(el: IElement): Array<PanelLayoutColumnModel> {
    return [];
  }
  updateColumns() { }
  getQuestionStartIndex(): string {
    return this.getStartIndex();
  }
  getChildrenLayoutType(): string {
    return "row";
  }
  elementWidthChanged(el: IElement) { }
  get elements(): Array<IElement> {
    return [];
  }
  indexOf(el: IElement): number {
    return -1;
  }
  validateContainerOnly(): void {
    // do nothing
  }
  getQuestionErrorLocation(): string {
    return this.getErrorLocation();
  }
  protected getContentAriaHidden(): boolean {
    return this.isDesignMode || super.getContentAriaHidden();
  }
  protected getContentDisplayValueCore(keyAsText: boolean, value: any, question: Question): any {
    if (!question) return super.getDisplayValueCore(keyAsText, value);
    return this.customQuestion.getDisplayValue(keyAsText, value, question);
  }
}

export class QuestionCustomModel extends QuestionCustomModelBase {
  public hasDisplayTexts(): boolean { return !!this.contentQuestion && this.contentQuestion.hasDisplayTexts(); }
  private questionWrapper: Question;
  private hasJSONTitle: boolean;
  public getTemplate(): string {
    return "custom";
  }
  public getDynamicProperties(): Array<JsonObjectProperty> {
    return this.customQuestion.getDynamicProperties() || [];
  }
  public getDynamicType(): string {
    return this.questionWrapper ? this.questionWrapper.getType() : "question";
  }
  // A single component is answered exactly as the question it wraps is.
  public getValueType(): QuestionValueType {
    return !!this.contentQuestion ? this.contentQuestion.getValueType() : super.getValueType();
  }
  public get hasPlainInput(): boolean {
    return !!this.contentQuestion ? this.contentQuestion.hasPlainInput : super.hasPlainInput;
  }
  public get isFilterable(): boolean {
    return !!this.contentQuestion ? this.contentQuestion.isFilterable : super.isFilterable;
  }
  public get hasNestedFilterFields(): boolean {
    return !!this.contentQuestion ? this.contentQuestion.hasNestedFilterFields : super.hasNestedFilterFields;
  }
  /* The wrapped question decides: a wrapped signaturepad, html or image reports a string value type
     while it excludes itself. */
  public get isValueSortable(): boolean {
    return !!this.contentQuestion ? this.contentQuestion.isValueSortable : super.isValueSortable;
  }
  public isSelectQuestion(): boolean {
    return !!this.contentQuestion && this.contentQuestion.isSelectQuestion();
  }
  private get contentSelectQuestion(): ISelectQuestion {
    return this.isSelectQuestion() ? <ISelectQuestion><any>this.contentQuestion : undefined;
  }
  public getValueChoices(): Array<ItemValue> {
    return this.contentSelectQuestion?.getValueChoices();
  }
  public get hasUnknownChoices(): boolean {
    return this.contentSelectQuestion?.hasUnknownChoices === true;
  }
  public isOtherItem(item: ItemValue): boolean {
    return this.contentSelectQuestion?.isOtherItem(item) === true;
  }
  public isNoneItem(item: ItemValue): boolean {
    return this.contentSelectQuestion?.isNoneItem(item) === true;
  }
  public getOriginalObj(): Base {
    return this.questionWrapper;
  }
  public getOriginalByProperty(propName: string): Base {
    const inProps = this.customQuestion?.json?.inheritBaseProps;
    let isInheritedProp = inProps === true || (Array.isArray(inProps) && inProps.indexOf(propName) > -1);
    if (!isInheritedProp && !!Serializer.findProperty("question", propName)) return this;
    return super.getOriginalByProperty(propName);
  }
  protected createWrapper(): void {
    this.questionWrapper = this.createQuestion();
    this.createDynamicProperties(this.questionWrapper);
    if (this.getDynamicProperties().length > 0) {
      this.questionWrapper.onPropertyValueChangedCallback = (name: string, oldValue: any, newValue: any, sender: Base, arrayChanges: ArrayChanges): void => {
        const prop = this.getDynamicProperty(name);
        if (prop) {
          this.propertyValueChanged(name, oldValue, newValue, arrayChanges);
        }
      };
    }
  }
  private getDynamicProperty(name: string): JsonObjectProperty {
    const props = this.getDynamicProperties();
    for (let i = 0; i < props.length; i ++) {
      if (props[i].name === name) return props[i];
    }
    return null;
  }
  protected getElement(): SurveyElement {
    return this.contentQuestion;
  }
  supportAutoAdvance(): boolean {
    return !!this.contentQuestion && this.contentQuestion.supportAutoAdvance();
  }
  onAnyValueChanged(name: string, questionName: string, question?: IQuestion): void {
    super.onAnyValueChanged(name, questionName, question);
    if (!!this.contentQuestion) {
      this.contentQuestion.onAnyValueChanged(name, questionName, question);
    }
  }
  protected getQuestionByName(name: string): IQuestion {
    return this.contentQuestion;
  }
  // The content question stores the value of the custom question, so it reports at the same
  // location: its getDataSegment() is undefined and verifyDataCore() adds no key for it.
  // The content question holds the wrapper's value.
  protected forEachNestedElementCore(visit: NestedElementVisit, build: NestedWalkBuild): boolean | void {
    const question = this.contentQuestion;
    return !!question && visit({ element: question, role: "content", segment: undefined, location: "same", visible: true });
  }
  protected getDefaultTitle(): string {
    if (this.hasJSONTitle && this.contentQuestion) {
      return this.getProcessedText(this.contentQuestion.title);
    }
    return super.getDefaultTitle();
  }
  setValue(name: string, newValue: any, locNotification: boolean | "text", allowNotifyValueChanged?: boolean): any {
    if (this.isValueChanging(name, newValue)) return;
    const oldValue = this.getValueFromData();
    super.setValue(name, newValue, locNotification, allowNotifyValueChanged);
    this.notifySurveyOnValueChanged(oldValue);
  }
  updateCommentFromSurvey(newValue: any): any {
    super.updateCommentFromSurvey(newValue);
    const q = this.contentQuestion;
    if (!!q) {
      q.updateCommentFromSurvey(newValue);
    }
  }
  public get requireUpdateCommentValue(): boolean { return this.contentQuestion?.requireUpdateCommentValue; }
  protected onSetData(): void {
    super.onSetData();
    if (!!this.survey && !this.isEmpty()) {
      this.setValue(this.name, this.value, false, this.allowNotifyValueChanged);
    }
  }
  protected validateElementCore(context: ValidationContext): boolean {
    if (!this.contentQuestion) return true;
    var res = this.contentQuestion.validateElement(context);
    this.errors = [];
    for (var i = 0; i < this.contentQuestion.errors.length; i++) {
      this.errors.push(this.contentQuestion.errors[i]);
    }
    res = res && super.validateElementCore(context);
    this.updateElementCss();
    return res;
  }
  // getAllErrors() is not extended: validateElementCore copies the content question's errors into the wrapper's own.
  public clearErrors(): void {
    super.clearErrors();
    this.contentQuestion?.clearErrors();
  }
  public focus(onError = false): void {
    if (!!this.contentQuestion) {
      this.contentQuestion.focus(onError);
    } else {
      super.focus(onError);
    }
  }
  public afterRenderCore(el: any): void {
    super.afterRenderCore(el);
    if (!!this.contentQuestion) {
      this.contentQuestion.afterRender(el);
    }
  }
  public get contentQuestion(): Question {
    return this.questionWrapper;
  }
  // The content question's own parent is this question and does not change: a move of this question is its move
  // (a select content question's choice panels take this question's parent, ChoiceItem.bindPanel).
  protected onParentChanged(): void {
    super.onParentChanged();
    (<any>this.contentQuestion)?.onParentChanged();
  }
  public get ariaTitleId(): string {
    if (this.contentQuestion) {
      return this.contentQuestion.ariaTitleId;
    }
    return this.renderedId + "_ariaTitle11";
  }
  public get ariaDescriptionId(): string {
    if (this.contentQuestion) {
      return this.contentQuestion.ariaDescriptionId;
    }
    return this.renderedId + "_ariaDescription";
  }
  public get commentId(): string {
    if (this.contentQuestion) {
      return this.contentQuestion.commentId;
    }
    return this.renderedId + "_comment";
  }
  protected createQuestion(): Question {
    var json = this.customQuestion.json;
    var res: any = null;
    if (!!json.questionJSON) {
      this.hasJSONTitle = !!json.questionJSON.title;
      let qType = json.questionJSON.type;
      if (!qType || !Serializer.findClass(qType))
        throw "type attribute in questionJSON is empty or incorrect";
      res = <Question>Serializer.createClass(qType);
      res.fromJSON(json.questionJSON);
      res = this.checkCreatedQuestion(res);
    } else {
      if (!!json.createQuestion) {
        res = this.checkCreatedQuestion(json.createQuestion());
      }
    }
    this.initElement(res);
    if (!!res) {
      res.isContentElement = true;
      if (!res.name) {
        res.name = "question";
      }
      res.onUpdateCssClassesCallback = (css: any): void => {
        this.onUpdateQuestionCssClasses(res, css);
      };
      res.hasCssErrorCallback = (): boolean => this.errors.length > 0;
      res.setValueChangedDirectlyCallback = (val: boolean): void => { this.setValueChangedDirectly(val); };
    }

    return res;
  }
  private checkCreatedQuestion(res: Question): Question {
    if (!res) return res;
    if (!res.isQuestion) {
      if (Array.isArray(res.questions) && res.questions.length > 0) {
        res = res.questions[0];
      } else {
        res = Serializer.createClass("text");
      }
      ConsoleWarnings.error("Could not create component: '" + this.getType() + "'. questionJSON should be a question.");
    }
    return res;
  }
  public onSurveyLoad() {
    super.onSurveyLoad();
    if (!this.contentQuestion) return;
    if (this.isEmpty() && !this.contentQuestion.isEmpty()) {
      this.value = this.getContentQuestionValue();
    }
  }
  protected runConditionCore(properties: HashTable<any>): void {
    super.runConditionCore(properties);
    if (!!this.contentQuestion) {
      this.contentQuestion.runCondition(properties);
    }
  }
  public getConditionJson(operator: string = null, path: string = null): any {
    if (!!this.contentQuestion && this.isContentConditionPath(path)) {
      return this.contentQuestion.getConditionJson(operator, path);
    }
    return super.getConditionJson(operator, path);
  }
  private isContentConditionPath(path: string): boolean {
    if (!path) return false;
    return path !== this.name && path !== this.getValueName();
  }
  public addConditionObjectsByContext(objects: Array<IConditionObject>, context: any): void {
    if (!!this.contentQuestion) {
      const nestedObjs: Array<IConditionObject> = [];
      this.contentQuestion.addConditionObjectsByContext(nestedObjs, context);
      const contentNames = [this.contentQuestion.getValueName()];
      for (let i = 0; i < nestedObjs.length; i++) {
        const obj = nestedObjs[i];
        obj.name = this.replaceContentPrefix(obj.name, contentNames, this.getValueName());
        obj.text = this.replaceContentPrefix(obj.text, [this.contentQuestion.processedTitle], this.processedTitle);
        obj.question = this;
        objects.push(obj);
      }
      return;
    }
    super.addConditionObjectsByContext(objects, context);
  }
  private replaceContentPrefix(name: string, contentNames: Array<string>, newName: string): string {
    if (!name) return name;
    for (let i = 0; i < contentNames.length; i++) {
      const contentName = contentNames[i];
      if (!contentName) continue;
      if (name === contentName) return newName;
      if (name.indexOf(contentName + ".") === 0) {
        return newName + name.substring(contentName.length);
      }
    }
    return name;
  }
  protected convertDataName(name: string): string {
    const q = this.contentQuestion;
    if (!q || name === this.getValueName()) return super.convertDataName(name);
    var newName = name.replace(q.getValueName(), this.getValueName());
    return newName.indexOf(this.getValueName()) == 0
      ? newName
      : super.convertDataName(name);
  }
  protected convertDataValue(name: string, newValue: any): any {
    return this.convertDataName(name) == super.convertDataName(name)
      ? this.getContentQuestionValue()
      : newValue;
  }
  protected getContentQuestionValue(): any {
    if (!this.contentQuestion) return undefined;
    let val = this.contentQuestion.value;
    if (!!this.customQuestion) val = this.customQuestion.getValueFromQuestion(val);
    return val;
  }
  protected setContentQuestionValue(val: any): void {
    if (!this.contentQuestion) return;
    if (!!this.customQuestion) val = this.customQuestion.setValueToQuestion(val);
    this.contentQuestion.value = val;
  }
  protected canSetValueToSurvey(): boolean {
    return false;
  }
  protected setQuestionValue(newValue: any, updateIsAnswered = true) {
    super.setQuestionValue(newValue, updateIsAnswered);
    if (!this.isLoadingFromJson && !!this.contentQuestion &&
      !this.isTwoValueEquals(this.getContentQuestionValue(), newValue)
    ) {
      this.setContentQuestionValue(this.getUnbindValue(newValue));
    }
  }
  onSurveyValueChanged(newValue: any): void {
    super.onSurveyValueChanged(newValue);
    if (!!this.contentQuestion) {
      this.contentQuestion.onSurveyValueChanged(newValue);
    }
  }
  // The content question takes the value directly (setQuestionValue), not from the survey: its choice panels'
  // questions, keys next to this question's value (ChoiceItem.bindPanel), read theirs here.
  updateValueFromSurvey(newValue: any, clearData: boolean = false): void {
    super.updateValueFromSurvey(newValue, clearData);
    const q: any = this.contentQuestion;
    if (!!q && typeof q.updateValueForPanels === "function") q.updateValueForPanels(clearData, false);
  }
  protected getValueCore(): any {
    if (!!this.contentQuestion) return this.getContentQuestionValue();
    return super.getValueCore();
  }
  // Created on first use: the base constructor calls onCreated, which can get here before this class's field initializers run.
  private valueChangedDirectlySettingScopeValue: Scope;
  private get valueChangedDirectlySettingScope(): Scope {
    if (!this.valueChangedDirectlySettingScopeValue) {
      this.valueChangedDirectlySettingScopeValue = new Scope();
    }
    return this.valueChangedDirectlySettingScopeValue;
  }
  protected setValueChangedDirectly(val: boolean): void {
    if (this.valueChangedDirectlySettingScope.isActive) return;
    this.valueChangedDirectlySettingScope.run(() => {
      super.setValueChangedDirectly(val);
      if (!!this.contentQuestion) {
        (<any>this.contentQuestion).setValueChangedDirectly(val);
      }
    });
  }
  private createDynamicProperties(el: SurveyElement): void {
    if (!el) return;
    const props = this.getDynamicProperties();
    if (Array.isArray(props)) {
      Serializer.addDynamicPropertiesIntoObj(this, el, props);
    }
  }
  protected initElement(el: SurveyElement): void {
    super.initElement(el);
    if (!!el) {
      (<Question>el).parent = this;
      (<Question>el).afterRenderQuestionCallback = (
        question: Question,
        element: any
      ) => {
        if (!!this.customQuestion) {
          this.customQuestion.onAfterRenderContentElement(
            this,
            question,
            element
          );
        }
      };
      (<Question>el).onGetNoCallback = (no: string): string => { return this.no; };
    }
  }
  public updateElementCss(reNew?: boolean): void {
    if (!!this.contentQuestion) {
      this.questionWrapper.updateElementCss(reNew);
    }
    super.updateElementCss(reNew);
  }
  protected updateElementCssCore(cssClasses: any) {
    super.updateElementCssCore(this.getCssClasses());
  }
  protected getCssClasses(): any {
    return !!this.contentQuestion ? this.contentQuestion.cssClasses : super.getCssClasses();
  }
  protected getDisplayValueCore(keyAsText: boolean, value: any): any {
    return super.getContentDisplayValueCore(keyAsText, value, this.contentQuestion);
  }
}

export class CompositeValueGetterContext extends QuestionValueGetterContext {
  constructor (protected question: Question) {
    super(question);
  }
  public getObj(): Base { return this.question; }
  // With the names an expression inside a nesting panel of the content reads the composite's value by ({w},
  // {box.w}): a change of the composite's value may change any of them. A survey where no container ever nested
  // pays nothing: this runs on every expression check of a write.
  public getContextKeys(keys?: any): { [key: string]: any } {
    const res: { [key: string]: any } = { [settings.expressionVariables.composite]: this.question };
    if (!getDataScopeHost(this.question.survey)?.isDataScopeUsed()) return res;
    (<QuestionCompositeModel>this.question)["getNestedDataNames"](keys).forEach((name: string) => {
      if (!!name) {
        res[name] = this.question;
      }
    });
    return res;
  }
  public getValue(params: IValueGetterContextGetValueParams): IValueGetterInfo {
    const cq = <QuestionCompositeModel>this.question;
    const path = params.path;
    if (path.length > 0 && (path.length > 1 || !params.isRoot)) {
      const isCompPrefix = path[0].name === settings.expressionVariables.composite;
      if (isCompPrefix) {
        path.shift();
      }
      params.isRoot = false;
      if (params.isProperty) return new PropertyGetterContext(cq.contentPanel).getValue(params);
      // A path into a nesting panel's object ({box.w}, {composite.box.w}) goes on in the panel's scope.
      const inner = path.length > 1 ? cq.getContentDataScope().getInner(path[0].name, true) : [];
      if (inner.length > 0) return new PanelDataScopeValueGetterContext(inner).getValue({ ...params, path: path.slice(1) });
      return new QuestionArrayGetterContext(cq.contentPanel.questions).getValue(params);
    }
    return { isFound: false };
  }
}

// The content panel's values as keys of the composite's value. The composite stays its questions' data and keeps
// its own write pipeline (hooks, conversions, the Creator's editing object). It is no PanelDataScope but a root
// scope over the composite's value, as a record item is: a question directly in the content keeps the survey as its
// value scope. A panel with valueName in the content nests: its object is one key of the composite's value, and its
// PanelDataScope has this scope as its parent.
class CompositeDataScope extends ObjectDataScope {
  constructor(private question: QuestionCompositeModel) {
    super();
  }
  // The value being set while the composite pushes it into its questions: a nesting panel's questions read their
  // object from it, the composite's own value is still the old one. The objects the nesting panels wrote while the
  // composite writes go over it.
  // In the content's form (valueFromQuestion): the nesting panels' keys are the content's. No value is not converted.
  protected getObject(): any {
    const setting = this.question["valueSettingScope"].value;
    const stored = !!setting ? setting.value : this.question.value;
    const obj = stored === undefined || stored === null ? stored : this.question["getValueForContentPanel"](stored);
    const nested: { [key: string]: any } = this.question["nestedObjects"];
    const keys = !!nested ? Object.keys(nested) : [];
    if (keys.length === 0) return obj;
    const res = Object.assign({}, asScopeObject(obj));
    keys.forEach(key => res[key] = nested[key]);
    return res;
  }
  // A key change of a nesting panel inside: the composite pushes its value, so its questions do not write it back.
  public updateValuesFromData(): void {
    this.question["setValuesIntoQuestions"](this.question.value);
  }
  // The keys no element knows inside the objects of the nesting panels' keys, by their path in obj. obj's own keys
  // are not checked: the composite rebuilds them from its content questions on the next write.
  public getNestedUnknownKeys(obj: any): Array<{ path: Array<string>, value: any }> {
    const res: Array<{ path: Array<string>, value: any }> = [];
    const owner = asScopeObject(obj);
    if (!owner) return res;
    Object.keys(owner).forEach(key => {
      const inner = this.getInner(key);
      if (inner.length > 0) {
        forEachUnknownKey(inner, owner[key], [key], (path: Array<string>, value: any): void => { res.push({ path, value }); });
      }
    });
    return res;
  }
  // The key as stored, not a copy: a content question may share it (the Creator binds Base values). Never null:
  // a dynamic panel tells an undefined value apart.
  protected getObjectKey(obj: any, name: string): any {
    return !!obj ? obj[name] : undefined;
  }
  protected getScopeElements(): Array<IElement> {
    const panel = this.question.contentPanel;
    return !!panel ? panel.elements : [];
  }
  // A question inside a nesting panel is a key of that panel's object: the walk takes the panel as one key.
  protected isScopeQuestion(q: Question): boolean {
    return !getActiveDataScope(q.data);
  }
  // The composite sets a value through the question's setters, so the question's own value-changed path
  // runs. An undefined key does not clear a question that is still empty (it may hold its default value).
  protected updateQuestionFrom(q: Question, obj: any): void {
    const key = q.getValueName();
    const val = !!obj ? obj[key] : undefined;
    const commentVal = !!obj && obj[Helpers.getCommentKey(key)] || "";
    if (!this.isScopeValueEqual(q.value, val) && (val !== undefined || !q.isEmpty())) {
      q.value = val;
    }
    if (q.comment !== commentVal) {
      q.comment = commentVal;
    }
  }
}

export class QuestionCompositeModel extends QuestionCustomModelBase {
  private panelWrapper: PanelModel;
  private textProcessing: TextContextProcessor;
  constructor(name: string, public customQuestion: ComponentQuestionJSON) {
    super(name, customQuestion);
    this.textProcessing = new TextContextProcessor(this);
  }
  protected createWrapper(): void {
    this.panelWrapper = this.createPanel();
  }
  public getTemplate(): string {
    return "composite";
  }
  protected getElement(): SurveyElement {
    return this.contentPanel;
  }
  protected getCssRoot(cssClasses: any): string {
    return toCssClasses(
      super.getCssRoot(cssClasses),
      cssClasses.composite
    );
  }
  protected getCssHeader(cssClasses: any): string {
    return toCssClasses(super.getCssHeader(cssClasses), cssClasses.compositeHeader);
  }

  public get contentPanel(): PanelModel {
    return this.panelWrapper;
  }
  public getValueType(): QuestionValueType {
    return "object";
  }
  protected validateElementCore(context: ValidationContext): boolean {
    const res = super.validateElementCore(context);
    const pnl = this.contentPanel;
    return !!pnl ? pnl.validateElement(context) && res : res;
  }
  public getAllErrors(): Array<SurveyError> {
    return super.getAllErrors().concat(this.getNestedErrors());
  }
  public clearErrors(): void {
    super.clearErrors();
    this.forEachNestedElement(info => info.element.clearErrors(), { build: "none", visibleOnly: false });
  }
  // The questions of the content panel keep their values one segment deeper, under the key of the
  // composite question. A key of the composite value that none of them owns is not reported: the
  // composite question does not check its keys today and clearing one would drop the whole value.
  protected forEachNestedElementCore(visit: NestedElementVisit, build: NestedWalkBuild): boolean | void {
    const panel = this.contentPanel;
    return !!panel && visit({ element: panel, role: "content", segment: undefined, location: "nested", visible: true });
  }
  public getFirstQuestionToFocus(withError: boolean): Question {
    return this.getFirstNestedQuestionToFocus(withError) || super.getFirstQuestionToFocus(withError);
  }
  public updateElementCss(reNew?: boolean) {
    super.updateElementCss(reNew);
    if (this.contentPanel) {
      this.contentPanel.updateElementCss(reNew);
    }
  }
  public dispose(): void {
    this.unConnectEditingObj();
    super.dispose();
  }
  private editingObjValue: Base;
  private onEditingObjPropertyChanged: (sender: Base, options: any) => void;
  private updateEditingObj(): Base {
    let survey = <any>this.survey;
    if (survey && typeof survey.getEditingSurveyElement !== "function") {
      survey = null;
    }
    const obj = survey?.getEditingSurveyElement();
    if (!obj) return undefined;
    let newObj: Base = (<any>obj)[this.getValueName()];
    if (!!newObj && !newObj.onPropertyChanged) {
      newObj = undefined;
    }
    if (newObj !== this.editingObjValue) {
      this.unConnectEditingObj();
      this.editingObjValue = newObj;
      if (!!newObj) {
        this.onEditingObjPropertyChanged = (sender: Base, options: any): void => {
          this.setNewValueIntoQuestion(options.name, (<any>this.editingObjValue)[options.name]);
        };
        newObj.onPropertyChanged.add(this.onEditingObjPropertyChanged);
      }
    }

    return this.editingObjValue;
  }
  private unConnectEditingObj(): void {
    if (!!this.editingObjValue && !this.editingObjValue.isDisposed) {
      this.editingObjValue.onPropertyChanged.remove(this.onEditingObjPropertyChanged);
    }
  }
  getEditingSurveyElement(): Base {
    return this.editingObjValue;
  }
  getTextProcessor(): ITextProcessor {
    return this.textProcessing;
  }
  findQuestionByName(name: string): IQuestion {
    const res = this.getQuestionByName(name);
    if (!!res) return res;
    return super.findQuestionByName(name);
  }
  protected clearValueIfInvisibleCore(reason: string): void {
    super.clearValueIfInvisibleCore(reason);
    const questions = this.contentPanel.questions;
    for (var i = 0; i < questions.length; i++) {
      questions[i].clearValueIfInvisible(reason);
    }
  }
  onAnyValueChanged(name: string, questionName: string, question?: IQuestion): void {
    super.onAnyValueChanged(name, questionName, question);
    var questions = this.contentPanel.questions;
    for (var i = 0; i < questions.length; i++) {
      questions[i].onAnyValueChanged(name, questionName, question);
    }
  }
  public get isContainer(): boolean { return true; }
  protected createPanel(): PanelModel {
    var res = <PanelModel>Serializer.createClass("panel");
    res.showQuestionNumbers = "off";
    res.renderWidth = "100%";
    var json = this.customQuestion.json;
    if (!!json.elementsJSON) {
      res.fromJSON({ elements: json.elementsJSON });
    }
    if (!!json.createElements) {
      json.createElements(res, this);
    }
    this.initElement(res);
    this.setIsContentElement(res);
    res.readOnly = this.isReadOnly;
    res.onGetNoCallback = (no: string): string => { return this.no; };
    res.questions.forEach(q => {
      q.setParentQuestion(this);
      q.onUpdateCssClassesCallback = (css: any): void => { this.onUpdateQuestionCssClasses(q, css); };
    });
    this.setAfterRenderCallbacks(res);
    return res;
  }
  protected getHasTitleOnCalcNo(): boolean {
    const res = super.getHasTitleOnCalcNo();
    return (!!this.customQuestion) ? this.customQuestion.getNumberQuestionsWithHiddenTitle(res) : res;
  }
  protected onReadOnlyChanged() {
    if (!!this.contentPanel) {
      this.contentPanel.readOnly = this.isReadOnly;
    }
    super.onReadOnlyChanged();
  }
  updateValueFromSurvey(newValue: any, clearData = false): void {
    this.updateEditingObj();
    super.updateValueFromSurvey(newValue, clearData);
  }
  public onSurveyLoad(): void {
    if (!!this.contentPanel) {
      this.contentPanel.readOnly = this.isReadOnly;
      this.setIsContentElement(this.contentPanel);
    }
    super.onSurveyLoad();
    if (!!this.contentPanel) {
      const val = this.getContentPanelValue();
      if (!Helpers.isValueEmpty(val)) {
        this.value = val;
      }
    }
  }
  private setIsContentElement(panel: PanelModel) {
    panel.isContentElement = true;
    var elements = panel.elements;
    for (var i = 0; i < elements.length; i++) {
      var el = elements[i];
      if (el.isPanel) {
        this.setIsContentElement(<PanelModel>el);
      } else {
        (<Question>el).isContentElement = true;
      }
    }
  }
  public setVisibleIndex(val: number): number {
    if (this.isVisibleIndexNegative(val)) return super.setVisibleIndex(-1);
    let res = super.setVisibleIndex(val);
    if (this.isVisible && !!this.contentPanel) {
      res += this.contentPanel.setVisibleIndex(val + 1);
    }
    return res;
  }
  protected runConditionCore(properties: HashTable<any>): void {
    super.runConditionCore(properties);
    if (!!this.contentPanel) {
      this.contentPanel.runCondition(properties);
    }
  }
  onSurveyValueChanged(newValue: any): void {
    super.onSurveyValueChanged(newValue);
    this.dataScope.notifyValueChangedFrom(newValue);
  }
  getValue(name: string): any {
    return this.dataScope.getValue(name);
  }
  // The names of CompositeDataScope.getNestedDataNames, kept for the walk of one value change (keys: its changed
  // keys): every element of the content asks for them with the same changes.
  private nestedDataNames: { keys: any, names: Array<string> };
  // Only when the composite's value, or a container's that holds it, changed: no other write reaches them.
  private getNestedDataNames(keys: any): Array<string> {
    const cached = this.nestedDataNames;
    if (!!keys && !!cached && cached.keys === keys) return cached.names;
    const isChanged = !keys || this["isOwnOrContainerValueChanged"](new ChangedKeys(keys), this.getSurvey());
    const names = isChanged ? this.dataScope.getNestedDataNames() : [];
    this.nestedDataNames = !!keys ? { keys: keys, names: names } : undefined;
    return names;
  }
  // Created on first use, as newValueSettingScope below.
  private dataScopeValue: CompositeDataScope;
  // The scope that holds the content questions' keys: an element added to the content goes into its instance.
  public getContentDataScope(): ObjectDataScope {
    return this.dataScope;
  }
  private get dataScope(): CompositeDataScope {
    if (!this.dataScopeValue) {
      this.dataScopeValue = new CompositeDataScope(this);
    }
    return this.dataScopeValue;
  }
  protected getQuestionByName(name: string): IQuestion {
    return !!this.contentPanel ? this.contentPanel.getQuestionByName(name) : undefined;
  }
  // A nesting panel's key: the object the hook gives goes into the panel's questions, whose writes come back here,
  // as a content question takes the hook's value.
  protected isValueChanging(name: string, newValue: any): boolean {
    const inner = !!this.customQuestion ? this.dataScope.getInner(name) : [];
    if (inner.length === 0) return super.isValueChanging(name, newValue);
    const changed = this.customQuestion.onValueChanging(this, name, newValue);
    if (this.isTwoValueEqualsInSurvey(changed, newValue)) return false;
    inner.forEach(scope => scope["updateValuesFromCore"](asScopeObject(changed), this.dataScope));
    return true;
  }
  // Created on first use: the base constructor calls onCreated, which can get here before this class's field initializers run.
  private newValueSettingScopeValue: Scope;
  private get newValueSettingScope(): Scope {
    if (!this.newValueSettingScopeValue) {
      this.newValueSettingScopeValue = new Scope();
    }
    return this.newValueSettingScopeValue;
  }
  setValue(name: string, newValue: any, locNotification: any, allowNotifyValueChanged?: boolean): any {
    if (this.newValueSettingScope.isActive) {
      if (!this.setNestedObject(name, newValue)) {
        this.setNewValueIntoQuestion(name, newValue);
      }
      return;
    }
    if (this.isValueChanging(name, newValue)) return;
    const oldValue = this.getValueFromData();
    this.runWithNestedObjects(() => {
      this.setNestedObject(name, newValue);
      this.newValueSettingScope.run(() => {
        if (!this.isEditingSurveyElement && !!this.contentPanel) {
          let index = 0;
          const maxTimes = this.contentPanel.questions.length + 1;
          while(index < maxTimes && this.updateValueCoreWithPanelValue()) index ++;
        }
        this.setNewValueIntoQuestion(name, newValue);
        super.setValue(name, newValue, locNotification, allowNotifyValueChanged);
      });
    });
    this.notifySurveyOnValueChanged(oldValue);
    this.runPanelTriggers(settings.expressionVariables.composite + "." + name, newValue);
    if (this.isEditingSurveyElement) {
      this.runCondition(this.getFilteredProperties());
    }
  }
  setComment(name: string, newValue: string): any {
    const commentName = Helpers.getCommentKey(name);
    const stored = this.value;
    if (!stored && !newValue || !!newValue && !!stored && stored[commentName] === newValue) return;
    let val = this.getUnbindValue(stored);
    if (!!val && val.getType) {
      // The Creator's editing object: a Base value is changed in place.
      if (!!newValue) {
        val[commentName] = newValue;
      } else {
        delete val[commentName];
      }
    } else {
      val = setObjectKey(val, commentName, newValue, this.getEmptyValuesSurvey(), "comment");
    }
    const q = <Question>this.getQuestionByName(name);
    if (!!q && q.comment !== newValue) {
      q.comment = newValue;
    }
    if (!this.newValueSettingScope.isActive) {
      this.value = val;
    }
  }
  getComment(name: string): string {
    const q = <Question>this.getQuestionByName(name);
    return !!q ? q.comment : this.dataScope.getComment(name);
  }
  private runPanelTriggers(name: string, value: any): void {
    if (!!this.contentPanel) {
      this.contentPanel.questions.forEach(q => {
        q.runTriggers(name, value);
      });
    }
  }
  private updateValueCoreWithPanelValue(): boolean {
    const panelValue = this.getContentPanelValue();
    if (this.isTwoValueEquals(this.getValueCore(), panelValue)) return false;
    this.setValueCore(panelValue);
    return true;
  }
  private getContentPanelValue(val?: any): any {
    if (!val) val = this.buildContentPanelValue(this.getStoredValue());
    return this.customQuestion.setValueToQuestion(val);
  }
  private buildContentPanelValue(stored: any): any {
    return this.addKeptEmptyValues(this.contentPanel.getValue(), stored);
  }
  // The composite's value as the survey data holds it, in the question's form. Not the value core: the content
  // panel's build rewrites it before each write, and it still holds a value a system clear removed.
  private getStoredValue(): any {
    return !!this.data ? this.valueFromDataCore(this.data.getValue(this.getValueName())) : undefined;
  }
  private getValueForContentPanel(val: any): any {
    return this.customQuestion.getValueFromQuestion(val);
  }
  private getEmptyValuesSurvey(): ISurvey {
    return getEmptyValuesSurvey(this.data, this.survey);
  }
  // The answers come from the content panel's build, not the stored value: a content question can change while
  // the composite writes (an onValueChanged hook sets a sibling, which newValueSettingScope keeps out of the data),
  // so only the build sees it. The build skips an empty question, so a kept empty value comes from the stored value,
  // for a key a content question owns. Not from the questions' values: an untouched checkbox's value is [], and a
  // question keeps a value a system clear removed.
  private addKeptEmptyValues(val: any, stored: any): any {
    if (this.isEditingSurveyElement || !this.contentPanel) return val;
    const survey = this.getEmptyValuesSurvey();
    if (!survey || !survey.runtimeSettings.keepEmptyValues) return val;
    const src = asScopeObject(this.getValueForContentPanel(Helpers.getUnbindValue(stored)));
    if (!src) return val;
    this.contentPanel.questions.forEach(q => {
      const key = q.getValueName();
      const item = src[key];
      if (item === undefined || !Helpers.isValueEmpty(item) || key in val) return;
      val[key] = Helpers.getUnbindValue(item);
    });
    return val;
  }
  // The objects of the nesting panels' keys written while the composite writes or sets its value. A write inside
  // it (a hook, a cleared hidden question) changes no question of the content, so the composite's build reads the
  // object from here (CompositeDataScope.getObject), as it reads a content question's value from the question.
  private nestedObjects: { [key: string]: any };
  private runWithNestedObjects(func: () => void): void {
    if (!!this.nestedObjects) {
      func();
      return;
    }
    this.nestedObjects = {};
    try {
      func();
    } finally {
      this.nestedObjects = undefined;
    }
  }
  private setNestedObject(name: string, newValue: any): boolean {
    if (!this.nestedObjects || this.isEditingSurveyElement || this.dataScope.getInner(name).length === 0) return false;
    this.nestedObjects[name] = newValue;
    return true;
  }
  private setNewValueIntoQuestion(name: string, newValue: any): void {
    var q = this.getQuestionByName(name);
    if (!!q && !this.isTwoValueEquals(newValue, q.value)) {
      q.value = newValue;
    }
  }
  public addConditionObjectsByContext(
    objects: Array<IConditionObject>,
    context: any
  ): void {
    if (!this.contentPanel) return;
    var questions = this.contentPanel.questions;
    var prefixName = this.name;
    var prefixText = this.title;
    for (var i = 0; i < questions.length; i++) {
      objects.push({
        name: prefixName + "." + questions[i].name,
        text: prefixText + "." + questions[i].title,
        question: questions[i],
      });
    }
  }
  // Without a content panel a composite question lists nothing, itself included.
  protected isListedAsNestedQuestion(includeItSelf: boolean): boolean {
    return includeItSelf && !!this.contentPanel;
  }
  // The object written is built from the content panel's values, not from the stored value: a key no content
  // question owns is dropped.
  protected convertDataValue(name: string, newValue: any): any {
    let val = !!this.contentPanel && !this.isEditingSurveyElement ?
      this.contentPanel.getValue() : this.getValueForContentPanel(this.value);
    // A nesting panel's object may have been written again since the write began (a hook set one of its questions).
    const nested = this.nestedObjects;
    if (!!nested && Object.prototype.hasOwnProperty.call(nested, name)) newValue = nested[name];
    if (!this.isEditingSurveyElement && !(!!val && val.getType)) {
      // A whitespace-only answer is empty here (Question.isValueEmpty trims): it is no answer, not a kept "".
      if (this.isValueEmpty(newValue) && !Helpers.isValueEmpty(newValue)) newValue = undefined;
      return this.getContentPanelValue(setObjectKey(this.addKeptEmptyValues(val || {}, this.getStoredValue()), name, newValue, this.getEmptyValuesSurvey()));
    }
    // The Creator's editing object keeps an empty value, and a Base object is changed in place.
    if (!val) val = {};
    if (!val.getType) {
      val = Helpers.getUnbindValue(val);
    }
    if (this.isValueEmpty(newValue) && !this.isEditingSurveyElement) {
      delete val[name];
    } else {
      val[name] = newValue;
    }
    return this.getContentPanelValue(val);
  }
  protected setQuestionValue(newValue: any, updateIsAnswered = true): void {
    this.valueSettingScope.run({ value: newValue }, () => this.runWithNestedObjects(() => {
      this.setValuesIntoQuestions(newValue);
      if (!this.isEditingSurveyElement && !!this.contentPanel) {
        // The kept empty values come from the value being set: the data still holds the old value here.
        newValue = this.getContentPanelValue(this.buildContentPanelValue(newValue));
      }
    }));
    super.setQuestionValue(newValue, updateIsAnswered);
  }
  // A key no question knows inside a nesting panel's object is reported with its path. The composite's own keys
  // are not: the composite does not check them, and clearing one would drop the whole value.
  protected verifyValueCore(val: any, context: IVerifyDataContext): boolean {
    if (!super.verifyValueCore(val, context)) return false;
    if (!context.checks.reportUnknownProperties || this.isEditingSurveyElement) return true;
    this.dataScope.getNestedUnknownKeys(this.getValueForContentPanel(val)).forEach(({ path, value }) => {
      const objPath = path.slice(0, path.length - 1);
      objPath.forEach(segment => context.pushSegment(segment));
      context.addIssue("unknownProperty", path[path.length - 1], value, this);
      objPath.forEach(() => context.popSegment());
    });
    return true;
  }
  // The unknown keys inside the nesting panels' objects go in one write; an object left empty goes too.
  protected clearIncorrectValuesCore(): void {
    const val = this.getValueForContentPanel(Helpers.getUnbindValue(this.value));
    const paths = this.dataScope.getNestedUnknownKeys(val).map(item => item.path);
    if (paths.length === 0) {
      super.clearIncorrectValuesCore();
      return;
    }
    deleteObjectPaths(val, paths);
    this.value = this.getContentPanelValue(val);
  }
  private setValuesIntoQuestions(newValue: any): void {
    if (!this.contentPanel || this.newValueSettingScope.isActive) return;
    newValue = this.getValueForContentPanel(newValue);
    this.newValueSettingScope.run(() => this.dataScope.updateValuesFrom(newValue));
  }
  // The value setQuestionValue sets, as the content scope's object until it is set (CompositeDataScope.getObject).
  // Created on first use, as newValueSettingScope.
  private valueSettingScopeValue: ValueScope<{ value: any }>;
  private get valueSettingScope(): ValueScope<{ value: any }> {
    if (!this.valueSettingScopeValue) {
      this.valueSettingScopeValue = new ValueScope<{ value: any }>();
    }
    return this.valueSettingScopeValue;
  }
  public getValueGetterContext(): IValueGetterContext {
    return new CompositeValueGetterContext(this);
  }
  protected getDisplayValueCore(keyAsText: boolean, value: any): any {
    return super.getContentDisplayValueCore(keyAsText, value, <any>this.contentPanel);
  }
  private setAfterRenderCallbacks(panel: PanelModel) {
    if (!panel || !this.customQuestion) return;
    var questions = panel.questions;
    for (var i = 0; i < questions.length; i++) {
      questions[i].afterRenderQuestionCallback = (
        question: Question,
        element: any
      ) => {
        this.customQuestion.onAfterRenderContentElement(
          this,
          question,
          element
        );
      };
    }
  }
  public get ariaRole(): string {
    return "group";
  }
}
