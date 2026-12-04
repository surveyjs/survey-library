import type { IPanel, ISurveyElement } from "./base-interfaces";
import { IncorrectValueError } from "./error";
import { Helpers, ISurveyDateProvider } from "./helpers";
import { ItemValue } from "./itemvalue";
import { Serializer } from "./jsonobject";
import { Question } from "./question";
import { QuestionSelectBase } from "./question_baseselect";
import { SurveyModel } from "./survey";
import { SurveyElement } from "./survey-element";
import { getLocaleString } from "./surveyStrings";

// A host application injects runtime values into a survey through setVariable() - a customer tier, a
// role, a number of employees - and the survey reads them in visibleIf, defaultValueExpression and
// calculated values. Those names appear nowhere in the survey JSON, so the tester and the linter
// cannot tell a legitimate host variable from a typo. This module carries what both of them need:
// the variable definition - one ordinary survey JSON whose questions are the variables - and the
// named presets of values for it. A definition question's data key (valueName when set, otherwise
// name) is the variable name; its type, choices and validators are everything that is known about
// the variable. There is no second schema. A panel or a page that nests its questions' values
// describes an object variable (see "Host Variables" in docs/design-survey-nested-data.md).
export interface ISurveyVariablePreset {
  name: string;
  description?: string;
  variables: { [name: string]: any };
}
export interface ISurveyVariablePresets {
  definition?: any;
  presets?: Array<ISurveyVariablePreset>;
}
export interface ISurveyVariableError {
  // the variable name or the path into an object variable, as the host sets it ("users.tier"), in
  // the definition's spelling
  variable: string;
  // the definition question's name; differs from "variable" with a valueName or inside an object variable. For an
  // object variable given a value that is no object, the name of the panel or page that describes it.
  question: string;
  // the error texts as the survey renders them
  errors: Array<string>;
}
export interface ISurveyVariableValidationResult {
  // keys of the checked object that are no variable of the definition, and keys inside an object variable that it
  // does not declare, as paths ("users.nope"); in input order and spelling
  unknownVariables: Array<string>;
  // the checked object without the keys listed in unknownVariables, in the input's spelling: what a host applies.
  // An object is a copy only when a key at or below it was removed, otherwise it is the caller's own; a non-object
  // argument is passed through as it is.
  variablesToApply?: any;
  errors: Array<ISurveyVariableError>;
  isValid: boolean;
}

// One data key of the definition: a variable at the root, a field of an object variable below it.
// A key may carry a question and a nesting container (the runtime allows it); two containers with one key are one node.
interface IVariableNode {
  key: string;
  parent?: IVariableNode;
  question?: Question;
  container?: SurveyElement;
  // lower-cased key -> node; Object.create(null), as the root table
  children: { [key: string]: IVariableNode };
}
// One input value as the model is given it (data, the definition's spelling) and as the host applies it (known).
interface IMappedValue {
  data: any;
  known: any;
}

// The runtime companion of the container above: it builds the definition model, derives the variable
// names from it and validates a set of values against it. It holds no notion of a "current preset",
// applies nothing to a survey and merges nothing - how a preset is chosen and what it is applied to
// is the consumer's business. It is not a Base: nothing here is serialized, reactive or eventful.
export class SurveyVariablePresets {
  private sourceValue: ISurveyVariablePresets;
  private dateProvider: ISurveyDateProvider;
  private definitionModel: SurveyModel;
  // The model is built lazily, once, on first need: the companion is created per test and per lint,
  // and most of them never need it.
  private surveyValue: SurveyModel;
  private isDisposedValue: boolean;
  private namesValue: Array<string>;
  private pathsValue: Array<string>;
  private dottedKeyElementsValue: Array<SurveyElement>;
  private rootValue: IVariableNode;

  // definitionModel is the definition the host built itself. A JSON definition is what a document
  // stores, but an application that already has the model - one with custom question types, custom
  // functions or a state its JSON cannot express - hands it over instead of a JSON to load again. It
  // wins over source.definition, which is then never loaded. What the host gives up is the model's
  // data: validateVariables clears it and assigns the values it checks, so a definition model is an
  // instrument, not a survey the host is showing to someone at the same time.
  constructor(source?: ISurveyVariablePresets,
    options?: { dateProvider?: ISurveyDateProvider, definitionModel?: SurveyModel }) {
    // The container is the host's object: it is never cloned and never written to. An absent one
    // becomes an empty container so that every method below reads it the same way.
    this.sourceValue = source || {};
    if (!!options) {
      this.dateProvider = options.dateProvider;
      this.definitionModel = options.definitionModel;
    }
  }
  public get source(): ISurveyVariablePresets {
    return this.sourceValue;
  }
  public get hasDefinition(): boolean {
    if (this.isDisposedValue) return false;
    return !!this.definitionModel || this.isRecord(this.sourceValue.definition);
  }
  // The definition's dataNesting as its model reads it (the serializer default when the definition omits it);
  // undefined without a definition. Builds the model on first need, as the variable lookups do.
  public get dataNesting(): string {
    const model = this.getModel();
    return !!model ? model.dataNesting : undefined;
  }
  // The root data keys: what the host passes to setVariables. An object variable is one name.
  public getVariableNames(): Array<string> {
    return this.getNames().slice();
  }
  // The leaves a condition can test: every question of the definition outside a record, as its data path joined
  // with "." ("users.tier"), in document order. Without nesting it equals getVariableNames().
  public getVariablePaths(): Array<string> {
    this.getNames();
    return this.pathsValue.slice();
  }
  // The definition elements that declare no variable because their data key holds a dot ("a.b"), in
  // document order. An element inside one of them is not listed: the outer one is the defect.
  public getDottedKeyElements(): Array<SurveyElement> {
    this.getNames();
    return this.dottedKeyElementsValue.slice();
  }
  // name is a root key or a path into an object variable; every segment matches ignoring case, as
  // the runtime reads a variable's object. An object variable is a variable, but no question.
  public hasVariable(name: string): boolean {
    return !!this.findNode(name);
  }
  public getVariableQuestion(name: string): Question {
    const node = this.findNode(name);
    return !!node ? node.question : undefined;
  }
  // The question, or the panel or page that describes an object variable ("users"), for a root key
  // or a path. The definition model stays private: this is how a consumer reaches one of its elements.
  public getVariableElement(name: string): SurveyElement {
    const node = this.findNode(name);
    return !!node ? node.question || node.container : undefined;
  }
  // Preset names are case-sensitive: a name is an identifier the author typed, like a start name in
  // the tester. Variable names are not: setVariable() lower-cases what the host sets.
  public getPresetNames(): Array<string> {
    return this.getPresets().map(preset => preset.name);
  }
  public getPreset(name: string): ISurveyVariablePreset {
    if (!name) return undefined;
    const presets = this.getPresets();
    for (let i = 0; i < presets.length; i++) {
      if (presets[i].name === name) return presets[i];
    }
    return undefined;
  }
  public validateVariables(variables: any): ISurveyVariableValidationResult {
    const res: ISurveyVariableValidationResult = { unknownVariables: [], variablesToApply: variables, errors: [], isValid: true };
    // A non-object argument is nothing to check, not something wrong: a test or a preset that carries
    // no variables validates clean.
    if (this.isRecord(variables)) {
      const invalidNodes: Array<IVariableNode> = [];
      const mapped = this.mapRecord(variables, this.getRoot(), "", res, invalidNodes);
      res.variablesToApply = mapped.known;
      const model = this.getModel();
      if (!!model) {
        this.assignData(model, mapped.data);
        // fireCallback must be true: Question.validateElementCore assigns this.errors only under that
        // flag, so with false every question reads as clean afterwards. Asynchronous validators of the
        // definition are not awaited - the synchronous verdict is what a preset check reports.
        model.validate(true, false);
        this.collectErrors(model, res.errors, invalidNodes);
      }
    }
    res.isValid = res.unknownVariables.length === 0 && res.errors.length === 0;
    return res;
  }
  public dispose(): void {
    // A disposed companion never builds a second model - hasDefinition is false from here on - so
    // every definition-derived method behaves as with no definition. The presets are plain data and
    // keep working: they need no model.
    this.isDisposedValue = true;
    this.namesValue = undefined;
    this.pathsValue = undefined;
    this.dottedKeyElementsValue = undefined;
    this.rootValue = undefined;
    // Only a model this companion created is disposed: a definition model the host handed in is the
    // host's object and may well outlive the check it was borrowed for.
    if (!!this.surveyValue && this.surveyValue !== this.definitionModel) {
      this.surveyValue.dispose();
    }
    this.surveyValue = undefined;
    this.definitionModel = undefined;
  }
  // Not Helpers.isValueObject: that one is "instanceof Object", and a dictionary built with
  // Object.create(null) - which is what a careful consumer hands over, so that a variable named
  // "constructor" cannot read back off a prototype - is not an instance of anything.
  private isRecord(val: any): boolean {
    return !!val && typeof val === "object" && !Array.isArray(val);
  }
  private getPresets(): Array<ISurveyVariablePreset> {
    const presets = this.sourceValue.presets;
    if (!Array.isArray(presets)) return [];
    return presets.filter(preset => !!preset && !!preset.name);
  }
  private getModel(): SurveyModel {
    if (!!this.surveyValue) return this.surveyValue;
    if (!this.hasDefinition) return undefined;
    let survey = this.definitionModel;
    if (!!survey) {
      // A model the host handed in is taken as it is - nothing is loaded into it and nothing is
      // copied. A clock given next to it still applies: the definition's expressions run again on
      // every validateVariables call, while whatever ran when the host built the model read the clock
      // the model had then.
      if (!!this.dateProvider) {
        survey.dateProvider = this.dateProvider;
      }
    } else {
      survey = new SurveyModel();
      // The clock is pinned before the JSON is loaded: an expression that runs while the model is
      // being built - a defaultValueExpression calling today() - has to read the same moment as the
      // rest.
      if (!!this.dateProvider) {
        survey.dateProvider = this.dateProvider;
      }
      // A deep copy: the serializer normalizes what it loads, and the container belongs to the host.
      survey.fromJSON(Helpers.getUnbindValue(this.sourceValue.definition));
    }
    // Set here and on a host model too, because the verdict depends on it: without it a select
    // question clears a value outside its choices instead of reporting it (clearIncorrectValues), and
    // an unlisted value would vanish and validate clean. After fromJSON, so that a definition carrying
    // the property itself does not turn it off.
    survey.keepIncorrectValues = true;
    this.surveyValue = survey;
    return survey;
  }
  private buildNames(): void {
    this.namesValue = [];
    this.pathsValue = [];
    this.dottedKeyElementsValue = [];
    // Object.create(null): a variable named "constructor" or "toString" has to be addressable rather
    // than resolve to a prototype member.
    this.rootValue = { key: "", children: Object.create(null) };
    const model = this.getModel();
    if (!model) return;
    // Keyed by data paths, in document order: a question is a leaf, a panel or a page that nests is an object
    // variable, and a container that does not nest is transparent. The walk never enters a question: a dynamic
    // panel, a matrix or a composite is one variable, as the values inside it are part of its value.
    model.pages.forEach(page => this.addElement(page));
  }
  private addElement(element: SurveyElement): void {
    const path = element.getDataPath();
    // A variable key holds no dot, so a path joined with "." names one key per segment. An element whose own key
    // holds one ("a.b") declares no variable, and the walk does not enter it (the linter's variable/dotted-key).
    if (path.length > 0 && path[path.length - 1].indexOf(".") > -1) {
      this.dottedKeyElementsValue.push(element);
      return;
    }
    if (element.isQuestion) {
      if (path.length === 0) return;
      const node = this.addNode(path);
      // Two definition questions sharing a data key are one variable, as they are one data key.
      if (!node.question) {
        node.question = <Question>element;
        this.pathsValue.push(this.getNodePath(node));
      }
      return;
    }
    if (path.length > 0) {
      const node = this.addNode(path);
      // Two containers with one key share one object: the first one describes it.
      if (!node.container) node.container = element;
    }
    if (element.isPanel || element.isPage) {
      (<IPanel><ISurveyElement>element).elements.forEach(el => this.addElement(<SurveyElement><ISurveyElement>el));
    }
  }
  private addNode(path: Array<string>): IVariableNode {
    let node = this.rootValue;
    path.forEach(key => {
      const lowerKey = key.toLowerCase();
      let child = node.children[lowerKey];
      if (!child) {
        child = { key: key, parent: node, children: Object.create(null) };
        node.children[lowerKey] = child;
        const isRoot = node === this.rootValue;
        if (isRoot) {
          this.namesValue.push(key);
        }
      }
      node = child;
    });
    return node;
  }
  // The path of a node in the definition's spelling: the first element that wrote a key spells it.
  private getNodePath(node: IVariableNode): string {
    const keys: Array<string> = [];
    for (let cur = node; !!cur && cur !== this.rootValue; cur = cur.parent) {
      keys.unshift(cur.key);
    }
    return keys.join(".");
  }
  // No key holds a dot, so each segment of the path is one key.
  private findNode(name: string): IVariableNode {
    if (!name || typeof name !== "string") return undefined;
    let node = this.getRoot();
    const segments = name.toLowerCase().split(".");
    for (let i = 0; i < segments.length && !!node; i++) {
      node = node.children[segments[i]];
    }
    return node;
  }
  private getNames(): Array<string> {
    if (!this.namesValue) {
      this.buildNames();
    }
    return this.namesValue;
  }
  private getRoot(): IVariableNode {
    this.getNames();
    return this.rootValue;
  }
  // The input keys of one object in the definition's spelling: the value hash and a nesting container's object are
  // case-sensitive, so { Users: { Tier: "gold" } } as written would leave the question "tier" empty while the
  // runtime reads {users.tier} from it. Of two input keys differing only by case the last in input order wins. An
  // input key is a literal key, never a path: "users.tier" is unknown, since no variable key holds a dot.
  // The same walk gives the input without its unknown keys (known, in the input's spelling): an object is copied only
  // when a key at or below it is unknown, and a copy has no prototype, so that an input key "__proto__" stays a key.
  private mapRecord(values: any, parent: IVariableNode, prefix: string,
    res: ISurveyVariableValidationResult, invalidNodes: Array<IVariableNode>): IMappedValue {
    const data: any = {};
    const known: any = Object.create(null);
    let isKnownChanged = false;
    Object.keys(values).forEach(key => {
      const node = parent.children[key.toLowerCase()];
      if (!node) {
        // in the input's spelling at every level, so that a consumer can address the key it was given
        res.unknownVariables.push(prefix + key);
        isKnownChanged = true;
        return;
      }
      const mapped = this.mapValue(values[key], node, prefix + key, res, invalidNodes);
      data[node.key] = mapped.data;
      known[key] = mapped.known;
      // Object.is, not !==: a NaN value is unchanged and must not make a copy
      if (!Object.is(mapped.known, values[key])) isKnownChanged = true;
    });
    return { data: data, known: isKnownChanged ? known : values };
  }
  private mapValue(value: any, node: IVariableNode, inputPath: string,
    res: ISurveyVariableValidationResult, invalidNodes: Array<IVariableNode>): IMappedValue {
    // A question owns its value as a whole: a multiple text's or a dynamic panel's object is checked by the question
    // itself. With a nesting container on the same key (allowed at runtime, a linter error) the owner is ambiguous,
    // so the keys are neither respelled nor checked.
    if (!!node.question || !node.container) return { data: value, known: value };
    // An absent object variable is no value: its fields validate as empty, a required one included.
    if (value === undefined || value === null) return { data: value, known: value };
    if (!this.isRecord(value)) {
      // One error on the object variable: its fields stay empty, and collectErrors skips the errors that follow from
      // that (a required field). Made before the data is assigned, so it does not depend on the container's visibility.
      invalidNodes.push(node);
      const error = new IncorrectValueError(null, <any>node.container);
      res.errors.push({ variable: this.getNodePath(node), question: node.container.name, errors: [error.locText.textOrHtml] });
      return { data: undefined, known: value };
    }
    return this.mapRecord(value, node, inputPath + ".", res, invalidNodes);
  }
  private assignData(model: SurveyModel, data: any): void {
    // Errors are cleared by hand: validate() rewrites the errors of the questions it reaches, but a
    // question that this call hides by a visibleIf is not reached and would keep the errors of the
    // previous call.
    model.pages.forEach(page => page.clearErrors());
    // The same three steps on every call, the first one included, so that a verdict never depends on
    // what the previous call left behind.
    model.clear(true, true);
    // Raw values: the definition validates, it does not convert. What the caller applies to its own
    // survey is the caller's decision.
    model.data = data;
  }
  private collectErrors(model: SurveyModel, errors: Array<ISurveyVariableError>, invalidNodes: Array<IVariableNode>): void {
    const visibleQuestions = model.getAllQuestions(true);
    model.getAllQuestions().forEach(question => {
      const path = question.getDataPath();
      // a question under a dotted key is no variable, so its errors are nobody's
      if (path.some(key => key.indexOf(".") > -1)) return;
      if (this.isInInvalidNode(path, invalidNodes)) return;
      // getAllErrors(), not errors: a dynamic panel or a matrix keeps its own errors empty and reports
      // through the nested question that failed. Every nested error is attributed to the variable that
      // owns it - the variable is the unit the host sets, and which cell failed is in the error text.
      const texts = question.getAllErrors().map(error => error.locText.textOrHtml);
      if (visibleQuestions.indexOf(question) > -1) {
        this.addChoiceErrors(question, texts);
      }
      if (texts.length === 0) return;
      // the path the host sets; for a question outside an object variable that is its value name
      errors.push({ variable: path.length > 0 ? path.join(".") : question.getValueName(), question: question.name, errors: texts });
    });
  }
  // Whether the question's key lies under an object variable that was given a value that is no object.
  private isInInvalidNode(path: Array<string>, invalidNodes: Array<IVariableNode>): boolean {
    if (invalidNodes.length === 0) return false;
    let node = this.getRoot();
    for (let i = 0; i < path.length - 1 && !!node; i++) {
      node = node.children[path[i].toLowerCase()];
      if (invalidNodes.indexOf(node) > -1) return true;
    }
    return false;
  }
  // No validator checks that a value is one of the choices: the survey clears such a value instead,
  // and this model keeps it (keepIncorrectValues). So the membership is checked here, and only for the
  // questions validate() reached - a question hidden by a visibleIf is not checked either.
  private addChoiceErrors(question: Question, texts: Array<string>): void {
    if (!Serializer.isDescendantOf(question.getType(), "selectbase")) return;
    const select = <QuestionSelectBase>question;
    // Choices the question does not have say nothing about the value: one that loads them on demand
    // has none until something asks, and one that loads them from a url has none until the service
    // answers - isReady is what says whether it did. A host that serves that url - the tester answers
    // it from the case - gets the loaded choices checked like any others.
    if (select.choicesLazyLoadEnabled) return;
    if (!!select.choicesByUrl.url && !select.isReady) return;
    const value = select.value;
    if (Helpers.isValueEmpty(value)) return;
    const values = Array.isArray(value) ? value : [value];
    values.forEach(val => {
      if (Helpers.isValueEmpty(val)) return;
      // visibleChoices already carries the other/none/refuse/don't-know items the question shows.
      if (!!ItemValue.getItemByValue(select.visibleChoices, val)) return;
      // A question that keeps the "other" answer in its own value (storeOthersAsComment = false) has a
      // value that is deliberately not a choice, and the model maps it back to the other item itself.
      if (select.isOtherSelected && !select.getStoreOthersAsComment()) return;
      texts.push((<any>getLocaleString("variableValueNotInChoices", question.getLocale()))["format"](val));
    });
  }
}
