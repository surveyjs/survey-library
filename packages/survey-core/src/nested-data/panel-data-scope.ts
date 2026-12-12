import type { IQuestion, IElement, ISurvey, ISurveyImpl, ISurveyData, ISurveyDataElement, ITextProcessor } from "../base-interfaces";
import type { PanelModelBase } from "../panel";
import type { IDataScopeHost } from "./survey-root-data-scope";
import type { IObjectValueContext, IValueGetterContext } from "../conditions/conditionProcessValue";
import type { Question } from "../question";
import { Helpers } from "../helpers";
import { DataScopeKind, IDataScope, IDataKeyLevel, getElementDataScope, isKnownDataKey, walkKeyLevel } from "./data-key-index";
import { ElementIndex } from "./element-index";
import { ObjectKeyKind, asScopeObject, setObjectKey } from "./data-object-utils";
import { PanelDataScopeValueGetterContext } from "./data-scope-contexts";
import { INameScope, ElementKind, findElementInNameScope, isNameScopeMode, isQuestionElement } from "./name-scope";

// The nested-data module, split by what changes together: data-nesting-key.ts (the dataNesting rule),
// element-index.ts (a scope's key index and its key hashes), data-key-index.ts (IDataScope, the key-level contract,
// the unknown-key rule), unknown-keys.ts (the walk of the keys no level knows and its report), choice-panels.ts
// (a select question's choice panels), record-key-level.ts (the static keys of a template's records),
// data-object-utils.ts (plain-object paths, the keep-empty rule), data-scope-contexts.ts / data-scope-metadata.ts
// (the expression contexts, the design-time chain), composite-data-scope.ts (a composite question's content scope);
// this file: the runtime scopes and the survey as their host.

// Here, not next to IDataScopeHost: SurveyRootDataScope extends a class of this file, so importing the function from
// survey-root-data-scope.ts would make a runtime cycle.
export function getDataScopeHost(survey: ISurvey): IDataScopeHost {
  // ISurvey is implemented only by SurveyModel at runtime, and SurveyModel implements IDataScopeHost.
  return !!survey ? <IDataScopeHost><any>survey : undefined;
}
// The scope that holds the values written through data (ISurveyData.getDataScope); undefined for data that does not
// tell (a multiple text item, a custom question, no data): the survey's root holds those values.
export function getDataHolder(data: ISurveyData): DataKeysScope {
  return !!data && typeof data.getDataScope === "function" ? <DataKeysScope>data.getDataScope() : undefined;
}
// The holder below the survey's root, whose key index an element's change drops; null at the root: its index keeps
// its own rules (the in-place append, reKey).
export function getObjectHolder(data: ISurveyData): DataKeysScope {
  const res = getDataHolder(data);
  return !!res && res.scopeKind !== "root" ? res : null;
}
// The nearest active scope of the element a text is processed for. A column or a choice answers with the question
// that owns it.
export function getTextElementDataScope(el: any): PanelDataScope {
  while(!!el && !el.isSurvey && !el.isQuestion && !el.isPanel && !el.isPage) {
    el = el.colOwner || el.locOwner;
  }
  const res = !!el && !el.isSurvey ? getDataHolder(el.data) : null;
  return !!res && res.scopeKind === "nesting" ? <PanelDataScope>res : null;
}

// A data scope (IDataScope). The instance half: the index of its keys (ElementIndex), built on the first read.
// ObjectDataScope adds the object half: the values as keys of one object. The survey's root (SurveyRootDataScope)
// keeps the root's keys and reads the values through the survey.
export abstract class DataKeysScope implements IDataKeyLevel, IDataScope {
  public abstract get scopeKind(): DataScopeKind;
  protected abstract getScopeElements(): Array<IElement>;
  // Whether the scope holds this question's value (the walk reached it through panels that do not nest).
  protected abstract isScopeQuestion(q: Question): boolean;
  public abstract getParentScope(): DataKeysScope;
  public abstract getDataPath(): Array<string>;
  public abstract getValue(name: string): any;
  public abstract getComment(name: string): string;
  public abstract getQuestionsSharingValue(question: Question): Array<Question>;
  public abstract readQuestionsSharingValue(question: Question): Array<Question>;
  // The survey's root, a record item or a composite's content.
  public getChainEnd(): DataKeysScope {
    const parent = this.getParentScope();
    return !!parent ? parent.getChainEnd() : this;
  }
  // The end of a chain answers: the question whose value its object is (a record item's records question, a
  // composite); null for the survey's root.
  public getValueOwner(): Question {
    return null;
  }
  // The end of a chain answers: the survey whose keepEmptyValues decides for an empty value written inside it; null
  // inside a record: a record item removes every empty value, so a scope inside one keeps none either.
  public getEmptyValuesSurvey(): ISurvey {
    return null;
  }
  // The index of this scope's keys: its questions and the active containers directly inside it. An element appended
  // last is added in place; any other change of the scope's elements drops it, and the next read builds it again.
  private keyIndex: ElementIndex;
  public getDataKeyIndex(): ElementIndex {
    if (!this.keyIndex) {
      this.keyIndex = this.buildDataKeyIndex();
    }
    return this.keyIndex;
  }
  protected buildDataKeyIndex(): ElementIndex {
    const res = new ElementIndex();
    this.walkScope(res, this.getScopeElements());
    return res;
  }
  public resetDataKeyIndex(): void {
    this.keyIndex = undefined;
  }
  protected get builtDataKeyIndex(): ElementIndex {
    return this.keyIndex;
  }
  // The unknown-key rule (IDataScope): an element's key, a question's comment or totals key.
  public isKnownKey(key: string): boolean {
    return isKnownDataKey(this.getDataKeyIndex(), key);
  }
  // The active containers on a key.
  public getInner(key: string, caseInsensitive?: boolean): Array<PanelDataScope> {
    return this.getDataKeyIndex().getScopes(key, caseInsensitive);
  }
  public getQuestion(key: string, caseInsensitive?: boolean): Question {
    return this.getDataKeyIndex().getQuestions(key, caseInsensitive)[0];
  }
  // The walk of a scope's elements (walkKeyLevel): the questions whose values it holds and the active containers
  // directly inside it. Every element it reaches is held by name too, the panels that hold no data included. A
  // select question's choice panels' questions are keys of the scope that holds the select question.
  protected walkScope(index: ElementIndex, elements: Array<IElement>): void {
    const panelKey = (panel: PanelModelBase): string => {
      const scope = panel.getNestingScope();
      return !!scope && scope.isActive && this.isOwnDataScope(scope) ? scope.key : "";
    };
    walkKeyLevel(elements, panelKey, (el: any, key: string): void => {
      if (this.isScopeName(el)) index.add(el);
      if (el.isQuestion || !!key) index.addKeyed(el, key);
    }, (q: Question): boolean => this.isScopeQuestion(q));
  }
  // Whether an active scope the walk reaches is one of this scope's keys: its parent scope is this one.
  protected isOwnDataScope(scope: PanelDataScope): boolean {
    return scope.getParentScope() === this;
  }
  // A matrix row holds its cells by key, not by name: only its detail panel is a name scope.
  protected isScopeName(el: ISurveyDataElement): boolean {
    return true;
  }
  public dataKeyElementAdded(el: IElement): void {
    const index = this.keyIndex;
    if (!index) return;
    if (this.isLastScopeElement(el)) {
      this.walkScope(index, [el]);
    } else {
      this.resetDataKeyIndex();
    }
  }
  // Whether el comes after every other element of the scope in document order: it, and each panel above it up
  // to the scope's elements, is the last element of its parent.
  private isLastScopeElement(el: IElement): boolean {
    const top = this.getScopeElements();
    const last = top[top.length - 1];
    let cur: any = el;
    while(!!cur) {
      if (cur === last) return true;
      const parent = cur.parent;
      const elements = !!parent ? parent.elements : null;
      if (!elements || elements[elements.length - 1] !== cur) return false;
      cur = parent;
    }
    return false;
  }
  // The index's elements in order, copied: a callback may change the scope.
  protected getIndexElements(): Array<ISurveyDataElement> {
    return [].concat(this.getDataKeyIndex().elements);
  }
}

// The values of a group of elements kept as keys of one object: a question reads
// object[valueName], its comment object[valueName + commentSuffix]. PanelDataScope keeps the object under its
// key in its parent's data; a composite question keeps it as its value (CompositeDataScope, composite-data-scope.ts); a
// record item (a dynamic panel's item, a matrix row) keeps it as its record (QuestionRecordItem, question_records.ts).
export abstract class ObjectDataScope extends DataKeysScope implements INameScope {
  protected abstract getObject(): any;
  public abstract getSurvey(): ISurvey;
  getValue(name: string): any {
    return this.getObjectKey(this.getObject(), name);
  }
  getComment(name: string): string {
    return this.getValue(Helpers.getCommentKey(name)) || "";
  }
  // A nesting scope asks the end of its chain. At a record item or a composite's content the questions are the survey
  // root's on the value name, as they have always been for a question there.
  public getQuestionsSharingValue(question: Question): Array<Question> {
    const parent = this.getParentScope();
    return !!parent ? parent.getQuestionsSharingValue(question) : [].concat(this.readQuestionsSharingValue(question));
  }
  public readQuestionsSharingValue(question: Question): Array<Question> {
    const parent = this.getParentScope();
    if (!!parent) return parent.readQuestionsSharingValue(question);
    return getDataScopeHost(this.getSurvey())?.getRootDataScope().getRootQuestions(question) || [];
  }
  // The key as stored, not a copy: a record item's getValue has always read it so, and a composite's content
  // question may share it (the Creator binds Base values). Never null: a dynamic panel tells an undefined value apart.
  protected getObjectKey(obj: any, name: string): any {
    return !!obj ? obj[name] : undefined;
  }
  public findOwnElement(name: string, isKind: ElementKind, caseInsensitive?: boolean, exactFirst?: boolean): any {
    return this.getDataKeyIndex().find(name, isKind, caseInsensitive, exactFirst);
  }
  // A question of this scope, by a bare name or a path of names below it.
  public findScopeQuestion(name: string): Question {
    return findElementInNameScope(this, name, isQuestionElement);
  }
  // The questions read their values from the stored object again; the scopes inside follow.
  public updateValuesFromData(): void {
    this.updateValuesFrom(this.getObject());
  }
  // The questions read their values from obj, a question inside a nesting panel from obj's key, by this scope's
  // rule (updateQuestionFrom): a record pushed into its questions reaches the questions of its nesting panels.
  public updateValuesFrom(obj: any): void {
    this.walk(obj, (q: Question, qObj: any): void => this.updateQuestionFrom(q, qObj));
  }
  // The one walk of the scope's questions, at any depth: each comes with the object that holds its key and the
  // scope that holds it. An inner scope's object is obj's key.
  public walk(obj: any, onQuestion: (q: Question, obj: any, scope: ObjectDataScope) => void): void {
    this.getIndexElements().forEach(el => {
      const inner = getElementDataScope(el);
      if (!!inner) {
        inner.walk(asScopeObject(!!obj ? obj[inner.key] : undefined), onQuestion);
      } else {
        onQuestion(<Question>el, obj, this);
      }
    });
  }
  /* The one rule that puts a stored object into a question, in every container and in a push and a build alike:
     the key as stored (no key, no value) and the comment as stored. Through updateValueFromSurvey, not the setters:
     the question writes nothing back and its value counts as not changed directly. A nesting panel and a composite
     compare first (isPushCompared). The comment goes in after the value, as in the survey (RD7, RD8): only into a
     question that shows one (requireUpdateCommentValue), and a comment the question derived from the value (a value
     that is no choice goes into the other comment) stays when the object has none. */
  protected updateQuestionFrom(q: Question, obj: any, isFill?: boolean): void {
    const name = q.getValueName();
    const val = this.getPushedValue(obj, name);
    // Read before the value: the value may derive a comment (RD7). Only for a question that takes one (RD8).
    const takesComment = q.requireUpdateCommentValue;
    const oldComment = takesComment ? q.comment : undefined;
    if (!this.isPushCompared() || !this.isScopeValueEqual(q.value, val)) {
      this.setQuestionValue(q, val, isFill);
    }
    if (takesComment) {
      const comment = this.getObjectKey(obj, Helpers.getCommentKey(name)) || "";
      if ((!!comment || this.isScopeValueEqual(oldComment, q.comment)) && q.comment !== comment) {
        this.setQuestionComment(q, comment, isFill);
      }
    }
    this.onQuestionPushed(q, val, isFill);
  }
  // How a question takes a pushed value and comment. A composite and a matrix row's fill go through the setters.
  protected setQuestionValue(q: Question, val: any, isFill?: boolean): void {
    q.updateValueFromSurvey(val, false);
  }
  protected setQuestionComment(q: Question, comment: string, isFill?: boolean): void {
    q.updateCommentFromSurvey(comment);
  }
  /* Whether a question that already shows the pushed value is left as it is: a nesting panel is pushed into on every
     write of its object, and an empty value set again into a records question inside it would write it back. A record
     sets each question (QuestionRecordItem): a stored "" reaches the question. */
  protected isPushCompared(): boolean {
    return true;
  }
  // The value a question takes from obj: a matrix row's cell takes a copy.
  protected getPushedValue(obj: any, name: string): any {
    return this.getObjectKey(obj, name);
  }
  // After a question took its value: a dynamic panel's question refreshes its UI, a matrix row's cell is told.
  protected onQuestionPushed(q: Question, val: any, isFill?: boolean): void { }
  public notifyValueChanged(): void {
    this.notifyValueChangedFrom(this.getObject());
  }
  public notifyValueChangedFrom(obj: any): void {
    this.walk(obj, (q: Question, qObj: any, scope: ObjectDataScope): void => q.onSurveyValueChanged(scope.getObjectKey(qObj, q.getValueName())));
  }
  // The names an expression inside a nesting panel reads this scope's objects by ({street}, {address},
  // {address.street}), at any depth: a write of the scope's object may change any of them.
  public getNestedDataNames(): Array<string> {
    const res: Array<string> = [];
    const add = (scope: PanelDataScope): void => {
      res.push(scope.key);
      scope.getDataKeyIndex().elements.forEach((el: ISurveyDataElement): void => {
        const inner = getElementDataScope(el);
        if (!!inner) {
          add(inner);
        } else {
          res.push((<Question>el).name, el.getValueName());
        }
      });
    };
    this.getIndexElements().forEach((el: ISurveyDataElement): void => {
      const scope = getElementDataScope(el);
      if (!!scope) add(scope);
    });
    return res;
  }
  public forEachQuestion(callback: (q: Question) => void): void {
    this.walk(undefined, callback);
  }
  // Not isTwoValueEquals: a matrix row (a record item, question_records.ts) has its own rule under that name.
  protected isScopeValueEqual(x: any, y: any): boolean {
    return Helpers.checkIfValuesEqual(x, y, { ignoreOrder: false, caseSensitive: true, trimStrings: false, doNotConvertNumbers: true });
  }
}

// The index of a scope that holds no keys: shared, so it is only read.
export const noKeys = new ElementIndex();
// The data of the elements of a nesting panel or page: they read and write parentData.getValue(key)[name]. It
// composes over the parent's ISurveyData, so a container inside a container needs no special code. The scope is
// inactive (passes every call through to the parent) while the owner has no key: the owner keeps one scope once it
// has had a key, and switching nesting on or off does not re-attach its elements.
export class PanelDataScope extends ObjectDataScope implements ISurveyImpl, ISurveyData, IObjectValueContext, IDataScope {
  private parentImpl: ISurveyImpl;
  constructor(public readonly owner: PanelModelBase) {
    super();
  }
  public get scopeKind(): DataScopeKind {
    return "nesting";
  }
  // Read live: the owner's place is stored at attach, the rest is a property read.
  public get key(): string {
    return this.owner.getDataScopeKey();
  }
  public get isActive(): boolean {
    return !!this.key;
  }
  public setParent(impl: ISurveyImpl): void {
    this.parentImpl = impl;
  }
  public get parentData(): ISurveyData {
    return !!this.parentImpl ? this.parentImpl.getSurveyData() : null;
  }
  // The holder of the parent data: the nearest active scope above, the survey's root, the record item the scope is
  // inside, or the content scope of the composite it is in.
  public getParentScope(): DataKeysScope {
    return getDataHolder(this.parentData) || null;
  }
  // ["page1", "address"]; inside a record from the record (["address"]): a survey path would need the record's
  // index, which a sort, a filter or a page changes. Inside a composite from the composite's value: a write goes
  // through the composite question.
  public getDataPath(): Array<string> {
    const parent = this.getParentScope();
    const res = !!parent ? parent.getDataPath() : [];
    if (this.isActive) res.push(this.key);
    return res;
  }
  protected getObject(): any {
    const data = this.parentData;
    if (!data) return undefined;
    return asScopeObject(data.getValue(this.key));
  }
  // A copy, as the survey's getValue gives one: the object is part of the survey data.
  protected getObjectKey(obj: any, name: string): any {
    return !!obj ? Helpers.getUnbindValue(obj[name]) : undefined;
  }
  //ISurveyImpl
  getSurveyData(): ISurveyData {
    return this;
  }
  // An inactive scope passes the call on, as it passes everything else.
  getDataScope(): DataKeysScope {
    return this.isActive ? this : this.getParentScope();
  }
  getSurvey(): ISurvey {
    return !!this.parentImpl ? this.parentImpl.getSurvey() : null;
  }
  getTextProcessor(): ITextProcessor {
    return !!this.parentImpl ? this.parentImpl.getTextProcessor() : null;
  }
  //ISurveyData
  getValue(name: string): any {
    if (!this.isActive) return !!this.parentData ? this.parentData.getValue(name) : undefined;
    return super.getValue(name);
  }
  setValue(name: string, newValue: any, locNotification: boolean | "text", allowNotifyValueChanged?: boolean, writer?: IQuestion): any {
    const data = this.parentData;
    if (!data) return;
    if (!this.isActive) return data.setValue(name, newValue, locNotification, allowNotifyValueChanged, writer);
    // The kind matters for an empty value only. By key: a question whose value name equals a container key
    // here (allowed at runtime, a linter error) shares the container's object and gets its rule.
    const isContainer = Helpers.isValueEmpty(newValue) && this.getDataKeyIndex().getScopes(name).length > 0;
    this.setObjectValue(name, newValue, isContainer ? "container" : "value", locNotification, allowNotifyValueChanged, writer);
  }
  private setObjectValue(name: string, newValue: any, kind: ObjectKeyKind, locNotification: boolean | "text", allowNotifyValueChanged: boolean, writer: IQuestion): void {
    const data = this.parentData;
    if (!data) return;
    // A copy of the stored object with one key changed: the scope never rebuilds it from its questions, so keys no
    // question owns (and another container's on the key) are kept. An empty object goes as is: the parent removes it.
    const survey = Helpers.isValueEmpty(newValue) ? this.getChainEnd().getEmptyValuesSurvey() : null;
    data.setValue(this.key, setObjectKey(this.getObject(), name, newValue, survey, kind), locNotification, allowNotifyValueChanged, writer);
  }
  getComment(name: string): string {
    if (!this.isActive) return !!this.parentData ? this.parentData.getComment(name) : "";
    return super.getComment(name);
  }
  setComment(name: string, newValue: string, locNotification: boolean | "text"): any {
    if (!this.isActive) {
      const data = this.parentData;
      return !!data ? data.setComment(name, newValue, locNotification) : undefined;
    }
    if (this.getComment(name) === (newValue || "")) return;
    // A comment write reports the first question on the value name, as SurveyModel.setComment does.
    const question = this.getDataKeyIndex().getQuestions(name)[0];
    // An empty comment key is removed whatever keepEmptyValues says, as SurveyModel.setComment does.
    this.setObjectValue(Helpers.getCommentKey(name), newValue, "comment", locNotification, true, question);
  }
  getFilteredProperties(): any {
    return !!this.parentData ? this.parentData.getFilteredProperties() : {};
  }
  // A scope that holds data answers for its own questions first, by a bare name or a path below it; then the
  // scopes around it.
  findQuestionByName(name: string): IQuestion {
    if (this.isActive && isNameScopeMode(this.getSurvey())) {
      const res = this.findScopeQuestion(name);
      if (!!res) return res;
    }
    return !!this.parentData ? this.parentData.findQuestionByName(name) : null;
  }
  //IObjectValueContext
  // An inactive scope resolves as its parent does. An active one answers with its own questions and the
  // containers inside it first, then falls back to the parent.
  getValueGetterContext(): IValueGetterContext {
    if (this.isActive) return new PanelDataScopeValueGetterContext([this]);
    return this.getParentValueGetterContext();
  }
  public getParentValueGetterContext(): IValueGetterContext {
    return this.parentData?.getValueGetterContext();
  }
  // The stored object, as an expression reads it.
  public getObjectValue(): any {
    const data = this.parentData;
    return !!data ? data.getValue(this.key) : undefined;
  }
  // An inactive scope holds no keys and keeps no instance: its elements are its active parent's. The shared empty
  // instance is only read.
  public getDataKeyIndex(): ElementIndex {
    if (this.isActive) return super.getDataKeyIndex();
    this.resetDataKeyIndex();
    return noKeys;
  }
  protected getScopeElements(): Array<IElement> {
    return this.isActive ? this.owner.elements : [];
  }
  protected isScopeQuestion(q: Question): boolean {
    return q.getValueScope() === this;
  }
  // Whether the question's value is in this scope's object, directly or in the object of a scope inside it.
  public containsQuestion(question: Question): boolean {
    let scope = getDataHolder(question.data);
    while(!!scope) {
      if (scope === this) return true;
      scope = scope.getParentScope();
    }
    return false;
  }
}
