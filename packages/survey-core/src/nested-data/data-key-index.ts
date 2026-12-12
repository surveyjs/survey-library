import type { IElement } from "../base-interfaces";
import type { Question } from "../question";
import type { PanelDataScope } from "./panel-data-scope";
import type { PanelModelBase } from "../panel";
import type { ElementIndex } from "./element-index";
import { getNameOfSuffixedKey } from "../helpers";
import { settings } from "../settings";
import { forEachChoicePanel } from "./choice-panels";

// What a data scope holds the values of: the survey's root, an active PanelDataScope ("nesting"), a record item
// (a dynamic panel's item, a matrix row) or a composite's content.
export type DataScopeKind = "root" | "nesting" | "record" | "composite";
// A data scope: the survey's root, an active PanelDataScope, a record item (a dynamic panel's item, a matrix row) or
// a composite's content. Its elements' values are keys of its data, found through its index. The scopes are a chain
// (getParentScope): getDataPath() gives the keys from the end of the chain down to the scope.
export interface IDataScope {
  // The holder's kind: code that needs it asks this, never the class.
  readonly scopeKind: DataScopeKind;
  getDataKeyIndex(): ElementIndex;
  getDataPath(): Array<string>;
  getValue(name: string): any;
  getComment(name: string): string;
  // The unknown-key rule: clearIncorrectValues(true) keeps a known key, setData() reports another.
  isKnownKey(key: string): boolean;
  // The questions that hold the same value as question, question included: a nesting scope asks the end of its
  // chain. Inside a record or a composite they are the survey root's questions on the value name.
  getQuestionsSharingValue(question: Question): Array<Question>;
  // The same list without a copy: read it, do not change it.
  readQuestionsSharingValue(question: Question): Array<Question>;
  // The scope whose object holds this scope's key; null where data paths start: the survey's root, a record item and
  // a composite's content.
  getParentScope(): IDataScope;
}
// An element that owns a key of its data scope (the survey data, or a nesting container's object): a
// question under its value name, a nesting panel or page under its key. The survey
// dispatches a written key to both through this.
export interface ISurveyDataElement {
  readonly isQuestion: boolean;
  // A container: its key, or "" when it does not nest.
  getValueName(): string;
  // A container: its questions are told, and the ones that show an error are validated again.
  onSurveyValueChanged(newValue: any): void;
  // A container: its questions read their values from its object again.
  updateValueFromSurvey(newValue: any, clearData: boolean): void;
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
export function getElementDataScope(el: ISurveyDataElement): PanelDataScope {
  return !el.isQuestion ? (<PanelModelBase>el).getNestingScope() : null;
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
