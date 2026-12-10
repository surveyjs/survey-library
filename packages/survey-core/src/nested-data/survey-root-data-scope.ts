import type { Question } from "../question";
import type { PanelModelBase } from "../panel";
import type { SurveyModel } from "../survey";
import { ValueGetter } from "../conditions/conditionProcessValue";
import { Helpers, HashTable } from "../helpers";
import type { PanelDataScope } from "./panel-data-scope";
import { DataKeysScope, getActiveDataScope, getRootObjectScope, getKeyHolderScope } from "./panel-data-scope";
import type { ISurveyDataElement, IElement, IPanel } from "../base-interfaces";
import { IDataScope, getElementDataScope, getInnerLevels } from "./data-key-index";
import { isEmptyChoicePanel } from "./choice-panels";
import { asScopeObject } from "./data-object-utils";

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

// What elements tell the survey's root scope (SurveyRootDataScope) about nesting and ask it, through IDataScopeHost.
export interface IRootDataScope {
  used(): void;
  dataScopeChanged(panel?: PanelModelBase, isKeyChanged?: boolean): void;
  dataScopeKeysChanged(panel: PanelModelBase): void;
  elementAdded(el: IElement): void;
  elementMoved(el: IElement): void;
  readQuestionsSharingValue(question: Question): Array<Question>;
}
// The survey as the host of the data scopes, as elements reach it (getDataScopeHost): the root's data scope itself,
// its nesting mode and its root scope. SurveyModel implements it.
export interface IDataScopeHost extends IDataScope {
  readonly dataNesting: string;
  isDataScopeUsed(): boolean;
  getRootDataScope(): IRootDataScope;
}

// The survey's part of nested data: the root's keys (top-level questions and root containers), the root containers
// by key and by path, and the keys a write of a container key changes for triggers and conditions. It follows the
// survey's notifications in the data scopes' instances (ElementIndex): an element appended last in a scope's
// document order is added in place, and so is a root question's new key; any other change drops the instance,
// which the base's walk builds again on its next read.
export class SurveyRootDataScope extends DataKeysScope implements IRootDataScope {
  private isUsedValue: boolean = false;
  // getStoredValue: a root key's stored value, without the copy the survey's getValue makes.
  constructor(private host: SurveyModel, private getStoredValue: (key: string) => any) {
    super();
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
    return q.getValueScope() === this.host;
  }
  protected isOwnDataScope(scope: PanelDataScope): boolean {
    return !scope.getParentActiveScope();
  }
  // The survey's flat structure holds the root's names.
  protected isScopeName(el: ISurveyDataElement): boolean {
    return false;
  }
  // The instance of the scope the element joined takes it in place when it comes last in document order, and is
  // dropped otherwise. Below the root the instances of the scopes inside the element are dropped too.
  public elementAdded(el: IElement): void {
    if (isEmptyChoicePanel(el)) return;
    const scope = getKeyHolderScope((<any>el).data);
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
    getKeyHolderScope((<any>el).data)?.resetDataKeyIndex();
    this.resetDataKeyIndex();
  }
  // The root's instance holds no names: the question takes its new key in place, since a build would walk every page
  // after each rename followed by a read. Below the root the holder's instance is dropped.
  public questionRenamed(question: Question): void {
    getKeyHolderScope(question.data)?.resetDataKeyIndex();
    this.builtDataKeyIndex?.reKey(question, question.getValueName());
  }
  // Not for a panel that has a scope: its key change drops the instance that holds it by name, once.
  public panelRenamed(panel: PanelModelBase): void {
    if (!panel.getDataScope()) {
      getKeyHolderScope(panel.data)?.resetDataKeyIndex();
    }
  }
  // The root's instance is dropped as a whole: a question whose data is the container's scope can be outside the
  // container (a template question moved onto a page), and its value scope follows that scope.
  public dataScopeKeysChanged(panel: PanelModelBase): void {
    panel.getDataScope()?.resetDataKeyIndex();
    getKeyHolderScope(panel.data)?.resetDataKeyIndex();
    this.resetDataKeyIndex();
  }
  // The instances of the containers' scopes.
  private dropScopes(elements: Array<IElement>): void {
    elements.forEach(el => {
      if (!el.isQuestion) {
        (<PanelModelBase><any>el).getDataScope()?.resetDataKeyIndex();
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
    this.forEachPagePanel(panel => panel.getDataScope()?.resetDataKeyIndex());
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
  // The scopes whose object is at the data path: [] gives the survey, ["page1", "address"] the containers with the
  // key "address" inside the root containers with the key "page1" (each may be more than one).
  public getScopesByPath(path: Array<string>): Array<IDataScope> {
    if (path.length === 0) return [this.host];
    // The survey's keys are the root's (SurveyModel.getDataKeyIndex).
    let res = this.getInner(path[0]);
    for (let i = 1; i < path.length && res.length > 0; i++) {
      res = getInnerLevels(res, path[i]);
    }
    return res;
  }
  // Every scope at the value scope's data path is asked: two containers that share a key share their object. A
  // question in a record or a composite is looked up at the root: its data path starts at the record or the
  // composite's value, not the survey.
  public getQuestionsSharingValue(question: Question): Array<Question> {
    return this.isRootValue(question) ? [].concat(this.getRootQuestions(question)) : this.getQuestionsSharingValueByPath(question);
  }
  // The same list without a copy: read it, do not change it. A matrix row's or a panel's expression falls back to
  // the questions bound to its owner's value on each read of a record read as a value.
  public readQuestionsSharingValue(question: Question): Array<Question> {
    return this.isRootValue(question) ? this.getRootQuestions(question) : this.getQuestionsSharingValueByPath(question);
  }
  // Whether the question's data path is empty: its value is a key of the survey data, or the question is in a record
  // or a composite, below any nesting container there.
  private isRootValue(question: Question): boolean {
    return !getActiveDataScope(question.data) || !!getRootObjectScope(question.data);
  }
  // The root's list on the value name, as its index stores it.
  private getRootQuestions(question: Question): Array<Question> {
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

  // Only a writer whose data path goes below the key: a top-level writer would change the question onValueChanging
  // reports and which questions sharing a value name are validated.
  public getWriter(valueName: string, question: Question): Question {
    if (!question || !this.isUsedValue) return undefined;
    const path = question.getDataPath();
    return path.length > 1 && path[0] === valueName ? question : undefined;
  }
  // A code write of a key reports the question named like it, unless the key is a container key. The survey finds
  // by a bare name only its own questions, whose values are keys of the survey data.
  public isCodeWriteQuestionName(name: string): boolean {
    return !this.isUsedValue || !this.isScopeKey(name);
  }

  // The changed keys below a container key, with their old and new values: the value name and the name of each
  // inner question whose value or comment changed (and its comment key), and the key of each inner container whose
  // object changed, so an expression reading {street} re-runs.
  public getChangedKeys(key: string, newValue: any, oldValue: any): HashTable<{ newValue: any, oldValue: any }> {
    const res: HashTable<{ newValue: any, oldValue: any }> = {};
    if (!this.isUsedValue) return res;
    const getMember = (obj: any, name: string): any => asScopeObject(obj)?.[name];
    const add = (name: string, oldVal: any, newVal: any): void => {
      if (!Object.prototype.hasOwnProperty.call(res, name)) res[name] = { newValue: newVal, oldValue: oldVal };
    };
    const isEqual = (x: any, y: any): boolean => Helpers.isTwoValueEquals(x, y, false, true, false);
    const collect = (scope: PanelDataScope, oldObj: any, newObj: any): void => scope.getDataKeyIndex().elements.forEach(el => {
      const inner = getElementDataScope(el);
      if (!!inner) {
        const oldVal = getMember(oldObj, inner.key);
        const newVal = getMember(newObj, inner.key);
        if (isEqual(oldVal, newVal)) return;
        add(inner.key, oldVal, newVal);
        collect(inner, oldVal, newVal);
        return;
      }
      const q = <Question>el;
      const valueName = q.getValueName();
      const oldVal = getMember(oldObj, valueName);
      const newVal = getMember(newObj, valueName);
      const commentKey = Helpers.getCommentKey(valueName);
      const oldComment = getMember(oldObj, commentKey);
      const newComment = getMember(newObj, commentKey);
      const isCommentChanged = !isEqual(oldComment, newComment);
      if (isEqual(oldVal, newVal) && !isCommentChanged) return;
      add(valueName, oldVal, newVal);
      if (q.name !== valueName) add(q.name, oldVal, newVal);
      if (isCommentChanged) {
        add(commentKey, oldComment, newComment);
        if (q.name !== valueName) add(Helpers.getCommentKey(q.name), oldComment, newComment);
      }
    });
    this.getRootScopes(key).forEach(scope => collect(scope, oldValue, newValue));
    return res;
  }
  // Each key of the question's data path with its value, not its name: a trigger is the survey's, and the survey does
  // not find an inner question by its name. A key already there stays. belowRoot: only a path that goes below the
  // root (runTriggers and performNext take the root keys from the data and the question's name).
  public addTriggerKeys(keys: any, question: Question, belowRoot?: boolean): boolean {
    const path = question.getDataPath();
    if (path.length === 0 || belowRoot && path.length < 2) return false;
    const has = (name: string): boolean => Object.prototype.hasOwnProperty.call(keys, name);
    const add = (name: string, val: any): void => {
      if (!has(name)) keys[name] = val;
    };
    // A root key is read once: several questions (and containers) may share it.
    if (!has(path[0])) keys[path[0]] = this.host.getValue(path[0]);
    // Below the root, the stored value (not keys[path[0]]: runTriggers holds the filtered values there).
    let val = this.getStoredValue(path[0]);
    for (let i = 1; i < path.length; i++) {
      val = asScopeObject(val)?.[path[i]];
      add(path[i], val);
    }
    return true;
  }
  // Whether the changed keys are only the ones a write of name's question reports (its data path and its name). A
  // top-level question's write reports one key, which the trigger checks itself.
  public isOwnValueKeys(name: string, keys: Array<string>): boolean {
    if (!this.isUsedValue || !name || keys.length === 0) return false;
    const info = new ValueGetter().getValueInfo({ name: name, context: this.host.getValueGetterContext() });
    const q = <Question>info.question;
    const own = !!q ? q.getDataPath() : [];
    if (own.length < 2) return false;
    // Not the comment key: a comment change of the target runs the trigger, as it does for a top-level one.
    own.push(q.name);
    return keys.every(key => own.indexOf(key) > -1);
  }
}
