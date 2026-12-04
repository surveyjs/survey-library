import type { IElement, ISurveyDataElement } from "../base-interfaces";
import type { Question, IQuestionPlainData, IVerifyDataContext } from "../question";
import type { IPlainDataOptions } from "../interfaces/serialization-interfaces";
import type { PanelDataScope } from "./panel-data-scope";
import type { PanelModelBase } from "../panel";
import type { ElementIndex } from "./element-index";
import { HashTable, getNameOfSuffixedKey } from "../helpers";
import { settings } from "../settings";
import { asScopeObject } from "./data-object-utils";

// A data scope: the survey, the root, or an active PanelDataScope. Its elements' values are
// keys of its data, found through its index; getDataPath() gives the keys from the survey data down to it.
export interface IDataScope {
  getDataKeyIndex(): ElementIndex;
  getDataPath(): Array<string>;
  getValue(name: string): any;
  getComment(name: string): string;
  // The unknown-key rule: clearIncorrectValues(true) keeps a known key, setData() reports another.
  isKnownKey(key: string): boolean;
  // The questions that hold the same value as question, question included: a scope that holds no data passes
  // the call on, in the end to the survey.
  getQuestionsSharingValue(question: Question): Array<Question>;
}
// A key an element of the index owns, or a question's comment or totals key: the part of the unknown-key
// rule every scope shares.
export function isKnownDataKey(index: ElementIndex, key: string): boolean {
  if (index.getElements(key).length > 0) return true;
  return [settings.commentSuffix, settings.matrix.totalsSuffix].some(suffix => {
    const name = !!suffix ? getNameOfSuffixedKey(key, suffix) : undefined;
    return !!name && index.getQuestions(name).length > 0;
  });
}
// One level of the keys of an object: a data scope (PanelDataScope, or the survey's own keys) or a records level
// (RecordKeyLevel). getInner gives the levels of a key that names inner levels: the containers on the key.
export interface IDataKeyLevel {
  getInner(key: string, caseInsensitive?: boolean): Array<IDataKeyLevel>;
  isKnownKey(key: string): boolean;
}
// The levels that share one key read as one: the inner levels on the key of all of them.
export function getInnerLevels<T>(levels: Array<{ getInner(key: string, caseInsensitive?: boolean): Array<T> }>, key: string, caseInsensitive?: boolean): Array<T> {
  const res: Array<T> = [];
  levels.forEach(level => res.push(...level.getInner(key, caseInsensitive)));
  return res;
}
// The levels that share one key read as one: the question of the first level that has one, undefined when none has.
export function getLevelsQuestion(levels: Array<{ getQuestion(key: string, caseInsensitive?: boolean): Question }>, key: string, caseInsensitive?: boolean): Question {
  for (let i = 0; i < levels.length; i++) {
    const res = levels[i].getQuestion(key, caseInsensitive);
    if (!!res) return res;
  }
  return undefined;
}
// The keys of obj that no level knows, and inside the objects of the keys that name inner levels, at any depth.
// path: the keys from where the caller starts to obj; onUnknown gets the key's path, its value and the object
// that holds it. onInner, when given, goes down a key's object itself (walkInner) and may do something around
// it; the key's object is read when walkInner runs. Returns whether a key was unknown.
export function forEachUnknownKey(levels: Array<IDataKeyLevel>, obj: any, path: Array<string>,
  onUnknown: (path: Array<string>, value: any, owner: any) => void,
  onInner?: (path: Array<string>, owner: any, walkInner: () => boolean) => boolean): boolean {
  const owner = asScopeObject(obj);
  if (!owner) return false;
  let res = false;
  Object.keys(owner).forEach(key => {
    const inner = getInnerLevels(levels, key);
    if (inner.length > 0) {
      const keyPath = path.concat([key]);
      const walkInner = (): boolean => forEachUnknownKey(inner, owner[key], keyPath, onUnknown, onInner);
      const isChanged = !!onInner ? onInner(keyPath, owner, walkInner) : walkInner();
      res = res || isChanged;
    } else if (!levels.some(level => level.isKnownKey(key))) {
      res = true;
      onUnknown(path.concat([key]), owner[key], owner);
    }
  });
  return res;
}
// A key inside a nesting panel's object that no element of the levels knows, by its path from the owner's object
// (["address", "foo"]), with the key's value.
export interface IRecordNestedKey {
  path: Array<string>;
  value: any;
}
// The keys no level knows inside the objects of obj's nesting keys, at any depth.
// obj's own keys are the owner's rule: a record's isRecordKeyUnknown; a composite rebuilds them from its questions.
export function getNestedUnknownKeys(level: IDataKeyLevel, obj: any): Array<IRecordNestedKey> {
  const res: Array<IRecordNestedKey> = [];
  const owner = asScopeObject(obj);
  if (!owner) return res;
  Object.keys(owner).forEach(key => {
    const inner = level.getInner(key);
    if (inner.length > 0) {
      forEachUnknownKey(inner, owner[key], [key], (path: Array<string>, value: any): void => { res.push({ path, value }); });
    }
  });
  return res;
}
// Reports the nested keys as unknown properties of question, each by its path below the context's segments.
export function reportNestedUnknownKeys(keys: Array<IRecordNestedKey>, context: IVerifyDataContext, question: Question): void {
  keys.forEach(({ path, value }) => {
    const objPath = path.slice(0, path.length - 1);
    objPath.forEach(segment => context.pushSegment(segment));
    context.addIssue("unknownProperty", path[path.length - 1], value, question);
    objPath.forEach(() => context.popSegment());
  });
}
export function getElementDataScope(el: ISurveyDataElement): PanelDataScope {
  return !el.isQuestion ? (<PanelModelBase>el).getDataScope() : null;
}
// The select question that holds el's choice panels: el, or a custom question's content question (the custom
// question's getPanels() creates none); null when el has none.
function getChoicePanelSelect(el: any): any {
  if (!el.isQuestion) return null;
  const select = el.contentQuestion || el;
  return typeof select.supportElementsInChoice === "function" && select.supportElementsInChoice() ? select : null;
}
// A choice panel holds no key itself (walkKeyLevel reaches its questions only), so an empty one changes no index.
// item.panel creates one on a read, as a shown choice or a matrix column's listeners do, many times on a load.
export function isEmptyChoicePanel(el: IElement): boolean {
  return !el.isQuestion && !!(<any>el).choiceItem && (<PanelModelBase><any>el).elements.length === 0;
}
// Whether a choice panel shares its question's data: a matrix cell's stay on the survey.
function isOnQuestionData(panel: PanelModelBase, question: any): boolean {
  return (panel.data || null) === (question.data || null);
}
// The created choice panels of a select question or of a custom question's content question, only those that share
// the question's data. callback returns true to stop; returns whether it stopped.
export function forEachChoicePanel(el: any, callback: (panel: PanelModelBase) => boolean | void): boolean {
  const select = getChoicePanelSelect(el);
  return !!select && select.getPanels().some((panel: PanelModelBase): boolean => isOnQuestionData(panel, el) && callback(panel) === true);
}
/* The one walk of a level of keys, in document order: visit gets each element it reaches with its key, a question's
   value name or panelKey(panel). A panel without a key holds no data of its own: the walk goes through it. A
   question's choice panels are walked right after it, as panels without a key: a choice panel never nests.
   isLevelQuestion, when given, leaves out a question that isn't on the level, with its choice panels. visit returns
   true to stop the walk; returns whether it stopped. */
export function walkKeyLevel<K>(elements: Array<IElement>, panelKey: (panel: PanelModelBase) => K,
  visit: (el: any, key: K | string) => boolean | void, isLevelQuestion?: (q: Question) => boolean): boolean {
  return (elements || []).some((el: any): boolean => {
    if (el.isPanel || el.isPage) {
      const key = panelKey(el);
      return visit(el, key) === true || (!key && walkKeyLevel(el.elements, panelKey, visit, isLevelQuestion));
    }
    if (!el.isQuestion || (!!isLevelQuestion && !isLevelQuestion(el))) return false;
    return visit(el, el.getValueName()) === true ||
      forEachChoicePanel(el, (panel: PanelModelBase): boolean => walkKeyLevel(panel.elements, panelKey, visit, isLevelQuestion));
  });
}

/* The plain data item of a question, then the items of its shown choice panels' questions, each right after its
   select question. Only the panels of selected choices: a deselected choice's value, kept until clearInvisibleValues
   clears it, is not listed. Only for a question whose choice panels' values are not survey keys: inside a nesting
   container or a record. At the top level they stay extra data keys of SurveyModel.getPlainData. */
export function addPlainDataWithChoicePanels(question: Question, options: IPlainDataOptions, res: Array<IQuestionPlainData>): void {
  const item = question.getPlainData(options);
  if (!!item) res.push(item);
  // The choice panels of forEachChoicePanel, only the shown ones.
  const select = getChoicePanelSelect(question);
  if (!select) return;
  select.choices.forEach((choice: any): void => {
    const panel: PanelModelBase = choice.createdPanel;
    if (!panel || !choice.isPanelShowing || !isOnQuestionData(panel, question)) return;
    panel.questions.forEach((q: Question): void => addPlainDataWithChoicePanels(q, options, res));
  });
}

const noElements: Array<any> = Object.freeze(<Array<any>>[]) as Array<any>;
// Elements under their keys, exact and lower-case: the names of an ElementIndex, or one kind of its keys.
// Null-prototype hashes (Bug#11858).
export class DataKeyHash<T = ISurveyDataElement> {
  private exact: HashTable<Array<T>> = Object.create(null);
  private lower: HashTable<Array<T>> = Object.create(null);
  // Whether el was not under key yet.
  public add(key: string, el: T): boolean {
    if (!DataKeyHash.addTo(this.exact, key, el)) return false;
    DataKeyHash.addTo(this.lower, key.toLowerCase(), el);
    return true;
  }
  // As add, at el's rank in each list: before the first element ranked after it. An undefined rank goes last.
  public insert(key: string, el: T, rank: (el: T) => number): void {
    if (!DataKeyHash.insertInto(this.exact, key, el, rank)) return;
    DataKeyHash.insertInto(this.lower, key.toLowerCase(), el, rank);
  }
  // The lower-case list is left alone when el is not under the exact key: another key may differ in case only.
  public remove(key: string, el: T): void {
    if (DataKeyHash.removeFrom(this.exact, key, el)) {
      DataKeyHash.removeFrom(this.lower, key.toLowerCase(), el);
    }
  }
  // Whether no key holds an element: a key whose last element is removed is deleted.
  public isEmpty(): boolean {
    return Object.keys(this.exact).length === 0;
  }
  // The list as stored, or a shared empty one: callers only read it.
  public get(key: string, caseInsensitive?: boolean): Array<T> {
    if (!key) return noElements;
    return (caseInsensitive ? this.lower[String(key).toLowerCase()] : this.exact[key]) || noElements;
  }
  private static addTo<T>(hash: HashTable<Array<T>>, key: string, el: T): boolean {
    const list = hash[key];
    if (!list) {
      hash[key] = [el];
      return true;
    }
    if (list.indexOf(el) > -1) return false;
    list.push(el);
    return true;
  }
  private static insertInto<T>(hash: HashTable<Array<T>>, key: string, el: T, rank: (el: T) => number): boolean {
    const list = hash[key];
    if (!list) {
      hash[key] = [el];
      return true;
    }
    if (list.indexOf(el) > -1) return false;
    const elRank = rank(el);
    let index = list.length;
    if (elRank !== undefined) {
      while(index > 0 && !(rank(list[index - 1]) <= elRank)) index--;
    }
    list.splice(index, 0, el);
    return true;
  }
  private static removeFrom<T>(hash: HashTable<Array<T>>, key: string, el: T): boolean {
    const list = hash[key];
    const index = !!list ? list.indexOf(el) : -1;
    if (index < 0) return false;
    list.splice(index, 1);
    if (list.length === 0) delete hash[key];
    return true;
  }
}
