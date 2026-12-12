import type { Question } from "../question";
import type { PanelModelBase } from "../panel";
import type { SurveyModel } from "../survey";
import type { PanelDataScope } from "./panel-data-scope";
import { DataKeysScope, getDataHolder, getObjectHolder } from "./panel-data-scope";
import type { ISurveyDataElement, IElement, IPanel } from "../base-interfaces";
import type { DataScopeKind, IDataKeyLevel } from "./data-key-index";
import { IDataScope, getInnerLevels } from "./data-key-index";
import { isEmptyChoicePanel } from "./choice-panels";
import { forEachUnknownKey as walkUnknownKeys } from "./unknown-keys";

/* A key change: read makes the questions read their values again (the data does not move), and a default applies
   where one of rekeyed - the questions whose key changed - now reads none. As on an attach (onSetData): asked
   before the read, not in design mode, and not for a value set or cleared directly. */
export function readQuestionsOnKeyChange(rekeyed: Array<Question>, read: () => void): void {
  const defaults = rekeyed.filter(q => !q.isDesignMode && !!q.survey && !q.isLoadingFromJson && q.canApplyDefaultValue());
  read();
  defaults.forEach(q => q.updateValueWithDefaults());
}
// The element and every element inside it: a container's panels, a container before the panels inside it, then its
// questions. A choice panel's questions are in its select question's scope, which the walk of that scope reaches
// through the select question.
export function getElementsInside(el: IElement): Array<IElement> {
  if (el.isQuestion) return [el];
  const container = <PanelModelBase><any>el;
  const panels: Array<IPanel> = [];
  container.addPanelsIntoList(panels);
  return [el].concat(<Array<IElement>><any>panels, container.questions);
}
export function updateQuestionsFromData(questions: Array<Question>, clearData: boolean): void {
  questions.forEach(q => {
    const data = q.getValueScope();
    const valueName = q.getValueName();
    q.updateValueFromSurvey(data.getValue(valueName), clearData);
    if (q.requireUpdateCommentValue) {
      q.updateCommentFromSurvey(data.getComment(valueName));
    }
  });
}

// The survey's root scope (SurveyRootDataScope) as elements reach it through IDataScopeHost: the root of the scope
// chain, what they tell it about nesting, and the root's questions on a value name.
export interface IRootDataScope extends IDataScope {
  used(): void;
  dataScopeChanged(panel?: PanelModelBase, isKeyChanged?: boolean): void;
  dataScopeKeysChanged(panel: PanelModelBase): void;
  elementAdded(el: IElement): void;
  elementMoved(el: IElement): void;
  getRootQuestions(question: Question): Array<Question>;
}
// The survey as the host of the data scopes, as elements reach it (getDataScopeHost): its nesting mode and its root
// scope. SurveyModel implements it.
export interface IDataScopeHost {
  readonly dataNesting: string;
  isDataScopeUsed(): boolean;
  getRootDataScope(): IRootDataScope;
}

// The survey's part of nested data: the root's keys (top-level questions and root containers), the root containers
// by key and by path, and the survey's walks over them. The keys a write of a container key changes for triggers
// and conditions are DataScopeWrites' (data-scope-writes.ts). It follows the survey's notifications in the data
// scopes' instances (ElementIndex): an element appended last in a scope's document order is added in place, and so
// is a root question's new key; any other change drops the instance, which the base's walk builds again on its next
// read.
export class SurveyRootDataScope extends DataKeysScope implements IRootDataScope {
  private isUsedValue: boolean = false;
  constructor(private host: SurveyModel) {
    super();
  }
  public get scopeKind(): DataScopeKind {
    return "root";
  }

  // Whether a container of this survey has nested once: the records skip their nesting walks until then.
  public get isUsed(): boolean {
    return this.isUsedValue;
  }
  // On the first attach of a nesting container the root is built again: a walk made before found no active scope.
  public used(): void {
    if (this.isUsedValue) return;
    this.isUsedValue = true;
    this.resetDataKeyIndex();
  }
  protected getScopeElements(): Array<IElement> {
    return <Array<IElement>><any>this.host.pages;
  }
  // A root question's value is a key of the survey data; before a container has nested, every question's is.
  protected isScopeQuestion(q: Question): boolean {
    return q.getValueScope() === this;
  }
  // The root of the chain: the values are the survey's.
  public getParentScope(): DataKeysScope {
    return null;
  }
  public getDataPath(): Array<string> {
    return [];
  }
  public getValue(name: string): any {
    return this.host.getValue(name);
  }
  public getComment(name: string): string {
    return this.host.getComment(name);
  }
  public getEmptyValuesSurvey(): SurveyModel {
    return this.host;
  }
  // The root's keys, and a calculated value that is a part of the result. Also the key of a value computed on
  // complete: a calculated value's write deletes the key, and a flagged value writes at completion only.
  public isKnownKey(key: string): boolean {
    if (super.isKnownKey(key)) return true;
    const calcValue = this.host.getCalculatedValueByName(key);
    return !!calcValue && (calcValue.includeIntoResult || calcValue.calculateOnComplete);
  }
  // The survey's flat structure holds the root's names.
  protected isScopeName(el: ISurveyDataElement): boolean {
    return false;
  }
  // The instance of the scope the element joined takes it in place when it comes last in document order, and is
  // dropped otherwise. Below the root the instances of the scopes inside the element are dropped too.
  public elementAdded(el: IElement): void {
    if (isEmptyChoicePanel(el)) return;
    const scope = getObjectHolder((<any>el).data);
    if (!!scope) {
      scope.dataKeyElementAdded(el);
      this.dropScopes(getElementsInside(el));
      return;
    }
    // An element with no data (a dynamic panel's template question) is in no walk of the pages.
    if (!(<any>el).data) return;
    // A read while el was attached (a dynamic panel's readiness) may have built the root with a part of el in it
    // (a question taken off its page: it stays bound to the survey), ahead of el's elements that were not attached
    // yet: an append would not keep document order.
    if (this.holdsInside(el)) {
      this.resetDataKeyIndex();
    } else {
      this.dataKeyElementAdded(el);
    }
  }
  // Below the root, the container already dropped the instance that held the element; the instances of the scopes
  // inside it are dropped here, and the root's when it holds the element or one inside it.
  // inside: the removed element and every element inside it (getElementsInside).
  public elementRemoved(inside: Array<IElement>): void {
    const index = this.builtDataKeyIndex;
    this.dropScopes(inside);
    if (!!index && inside.some(el => index.has(<ISurveyDataElement><any>el))) {
      this.resetDataKeyIndex();
    }
  }
  // setPage moved the element or took it off its page, unnotified (the container it left and a panel's attach drop
  // theirs). Here the new holder's instance goes, and the root's: the element left it or takes a new place in it.
  public elementMoved(el: IElement): void {
    getObjectHolder((<any>el).data)?.resetDataKeyIndex();
    this.resetDataKeyIndex();
  }
  // The root's instance holds no names: the question takes its new key in place, since a build would walk every page
  // after each rename followed by a read. Below the root the holder's instance is dropped.
  public questionRenamed(question: Question): void {
    getObjectHolder(question.data)?.resetDataKeyIndex();
    this.builtDataKeyIndex?.reKey(question, question.getValueName());
  }
  // Not for a panel that has a scope: its key change drops the instance that holds it by name, once.
  public panelRenamed(panel: PanelModelBase): void {
    if (!panel.getNestingScope()) {
      getObjectHolder(panel.data)?.resetDataKeyIndex();
    }
  }
  // The root's instance is dropped as a whole: a question whose data is the container's scope can be outside the
  // container (a template question moved onto a page), and its value scope follows that scope.
  public dataScopeKeysChanged(panel: PanelModelBase): void {
    panel.getNestingScope()?.resetDataKeyIndex();
    getObjectHolder(panel.data)?.resetDataKeyIndex();
    this.resetDataKeyIndex();
  }
  // The instances of the containers' scopes.
  private dropScopes(elements: Array<IElement>): void {
    elements.forEach(el => {
      if (!el.isQuestion) {
        (<PanelModelBase><any>el).getNestingScope()?.resetDataKeyIndex();
      }
    });
  }
  private holdsInside(el: IElement): boolean {
    const index = this.builtDataKeyIndex;
    return !!index && getElementsInside(el).some(inner => inner !== el && index.has(<ISurveyDataElement><any>inner));
  }
  // A container's key or the survey's dataNesting (no panel) changed: the containers whose key changed
  // re-attach their elements, and the values of the questions follow. The data does not move.
  // isKeyChanged: whether panel's own key changed (a rename that keeps its valueName key does not change it).
  public dataScopeChanged(panel?: PanelModelBase, isKeyChanged: boolean = true): void {
    let rekeyed: Array<PanelModelBase> = !!panel && isKeyChanged ? [panel] : [];
    if (!panel) {
      rekeyed = this.updateDataScopeAttachments();
      // The panels inside a record are not attached again: a records question builds its objects' instances again.
      // Matrix columns and multiple text items are listed there and are not questions.
      this.host.getAllQuestions(false, true).forEach(q => {
        if (q.isQuestion) q.resetDataKeyIndexes();
      });
      this.resetDataKeyIndex();
    } else {
      this.dataScopeKeysChanged(panel);
    }
    if (!this.isUsedValue || this.host.isLoadingFromJson) return;
    const questions = !!panel ? panel.questions : this.host.getAllQuestions();
    const rekeyedQuestions = new Set<Question>();
    rekeyed.forEach(container => container.questions.forEach(q => rekeyedQuestions.add(q)));
    readQuestionsOnKeyChange(Array.from(rekeyedQuestions), () => updateQuestionsFromData(questions, false));
  }
  // The containers whose key changed.
  private updateDataScopeAttachments(): Array<PanelModelBase> {
    const rekeyed: Array<PanelModelBase> = [];
    this.forEachPagePanel(panel => { if (panel.updateDataScopeAttachment()) rekeyed.push(panel); });
    // Built again after the whole walk: a read while it went down saw a panel deeper in that was not attached yet.
    this.forEachPagePanel(panel => panel.getNestingScope()?.resetDataKeyIndex());
    return rekeyed;
  }
  // The pages and every panel inside them, a container before the panels inside it.
  private forEachPagePanel(callback: (panel: PanelModelBase) => void): void {
    this.host.pages.forEach(page => {
      const panels: Array<IPanel> = [];
      page.addPanelsIntoList(panels);
      [<PanelModelBase>page].concat(<Array<PanelModelBase>><any>panels).forEach(panel => callback(panel));
    });
  }

  public getRootScopes(key: string): Array<PanelDataScope> {
    return this.getDataKeyIndex().getScopes(key);
  }
  public isScopeKey(key: string): boolean {
    return this.getRootScopes(key).length > 0;
  }
  // The questions whose values live inside the object under a container key, nested containers included, with the
  // keys from that object down to each value: ["street"], ["inner", "street"]. Two containers on one key share the
  // object, so both are walked. In the page modes a container is a whole page: filter is asked first, and the data
  // path is built only for the questions it keeps.
  public getKeyQuestions(key: string, filter?: (question: Question) => boolean): Array<{ question: Question, path: Array<string> }> {
    const res: Array<{ question: Question, path: Array<string> }> = [];
    if (!key || !this.isUsedValue) return res;
    const seen = new Set<Question>();
    this.getRootScopes(key).forEach(scope => scope.forEachQuestion((question: Question) => {
      if (seen.has(question) || (!!filter && !filter(question))) return;
      seen.add(question);
      const path = question.getDataPath();
      if (path.length > 1 && path[0] === key) res.push({ question, path: path.slice(1) });
    }));
    return res;
  }
  // The scopes whose object is at the data path: [] gives the root, ["page1", "address"] the containers with the
  // key "address" inside the root containers with the key "page1" (each may be more than one).
  public getScopesByPath(path: Array<string>): Array<IDataScope> {
    if (path.length === 0) return [this];
    let res = this.getInner(path[0]);
    for (let i = 1; i < path.length && res.length > 0; i++) {
      res = getInnerLevels(res, path[i]);
    }
    return res;
  }
  // Every scope at the value scope's data path is asked: two containers that share a key share their object. Asked
  // for a question of the root or of a nesting scope inside it: a record's or a composite's end of the chain answers
  // for the questions inside them.
  public getQuestionsSharingValue(question: Question): Array<Question> {
    return this.isRootValue(question) ? [].concat(this.getRootQuestions(question)) : this.getQuestionsSharingValueByPath(question);
  }
  // A matrix row's or a panel's expression falls back to the questions bound to its owner's value on each read of a
  // record read as a value.
  public readQuestionsSharingValue(question: Question): Array<Question> {
    return this.isRootValue(question) ? this.getRootQuestions(question) : this.getQuestionsSharingValueByPath(question);
  }
  private isRootValue(question: Question): boolean {
    return question.getValueScope() === this;
  }
  // The root's list on the value name, as its index stores it, not copied.
  public getRootQuestions(question: Question): Array<Question> {
    return this.getDataKeyIndex().getQuestions(question.getValueName());
  }
  // A question inside an active nesting container that is no part of a record or a composite.
  private getQuestionsSharingValueByPath(question: Question): Array<Question> {
    const res: Array<Question> = [];
    let scopes = this.getScopesByPath(question.getValueScope().getDataPath());
    // A container no index reaches (one taken off its page): its own scope holds the value.
    if (scopes.length === 0) scopes = [question.getValueScope()];
    scopes.forEach(scope => res.push(...scope.getDataKeyIndex().getQuestions(question.getValueName())));
    return res;
  }

  // Copied once a container has nested: a loop over them may change the root's index in place. Without nesting the
  // list goes as stored, as released (SurveyModel.getQuestionsByValueName too).
  public getKeyElementsSnapshot(key: string): Array<ISurveyDataElement> {
    return this.getSnapshot(this.getDataKeyIndex().getElements(key));
  }
  // The questions on a root key, by the same rule. caseInsensitive: asked only when the exact key finds none.
  public getKeyQuestionsSnapshot(key: string, caseInsensitive: boolean): Array<Question> {
    const index = this.getDataKeyIndex();
    let res = index.getQuestions(key);
    if (res.length === 0 && caseInsensitive) res = index.getQuestions(key, true);
    return this.getSnapshot(res);
  }
  private getSnapshot<T>(list: Array<T>): Array<T> {
    return this.isUsedValue ? [].concat(list) : list;
  }
  // Whether a nesting container with the key sits in the panel, directly or inside panels that do not nest:
  // a container under the key in the index of the scope the panel's elements write into, inside the panel.
  public hasContainerInside(panel: PanelModelBase, key: string): boolean {
    if (!this.isUsedValue) return false;
    const scope = getDataHolder(panel.getNestingScope() || panel.data) || this;
    return scope.getDataKeyIndex().getScopes(key).some(inner => {
      let el: any = inner.owner;
      while(!!el) {
        if (el === panel) return true;
        el = el.parent;
      }
      return false;
    });
  }
  // The keys of obj (the survey data) that no element knows, at the top and at any depth of its containers' objects
  // (forEachUnknownKey). The top level is the root's index plus the survey's calculated values (isKnownKey); below it
  // the scopes are the levels.
  public forEachUnknownKey(obj: any, onUnknown: (path: Array<string>, value: any, owner: any) => void,
    onInner: (path: Array<string>, owner: any, walkInner: () => boolean) => boolean): boolean {
    const index = this.getDataKeyIndex();
    const top: IDataKeyLevel = { getInner: (key: string) => index.getScopes(key), isKnownKey: (key: string) => this.isKnownKey(key) };
    return walkUnknownKeys([top], obj, [], onUnknown, onInner);
  }
  // Calls back with the inner question that wrote, and with each question of the containers on the key that shows an
  // error, to validate it again: containers that share a key share the object, and the write may have fixed the
  // error. Once per write, whatever the number of containers.
  public forEachQuestionToRevalidate(key: string, writer: Question, callback: (q: Question) => void): void {
    if (!this.isUsedValue) return;
    const scopes = this.getRootScopes(key);
    if (scopes.length === 0) return;
    if (!!writer && scopes.some(s => s.containsQuestion(writer))) {
      callback(writer);
    }
    scopes.forEach(s => s.forEachQuestion((q: Question) => {
      if (q !== writer && q.errors.length > 0) {
        callback(q);
      }
    }));
  }
}
