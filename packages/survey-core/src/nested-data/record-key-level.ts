import type { IElement, ISurveyDataElement } from "../base-interfaces";
import type { Question } from "../question";
import type { PanelModelBase } from "../panel";
import type { IDataKeyLevel } from "./data-key-index";
import { isKnownDataKey, forEachUnknownKey, forEachChoicePanel, walkKeyLevel } from "./data-key-index";
import { ElementIndex } from "./element-index";
import { asScopeObject } from "./data-object-utils";

// A key inside a nesting panel's object of a record that no element of the levels knows, by its path from the
// record (["address", "foo"]), with the key's value.
interface IRecordNestedKey {
  path: Array<string>;
  value: any;
}

// The keys of one level of the records a template builds: its questions under their value names and its nesting
// panels under their keys, each with the level of its own keys. A choice panel never nests: its elements join the
// select question's level. Built from the elements whatever they are attached to: a dynamic panel's template, a
// matrix's detail panel template, or the panel of one record.
export class RecordKeyLevel implements IDataKeyLevel {
  // Its keys only: no lookup of a level goes by name.
  public readonly index = new ElementIndex();
  private levels = new Map<ISurveyDataElement, RecordKeyLevel>();
  constructor(elements: Array<IElement>) {
    this.addElements(elements);
  }
  private addElements(elements: Array<IElement>): void {
    walkKeyLevel(elements, getRecordPanelKey, (el: any, key: string): void => {
      if (el.isQuestion) {
        this.index.addKeyed(el, key);
      } else if (!!key) {
        this.index.addKeyed(el, key);
        this.levels.set(el, new RecordKeyLevel(el.elements));
      }
    });
  }
  // The levels of the nesting panels on a key: panels sharing a key share its object.
  public getInner(key: string, caseInsensitive?: boolean): Array<RecordKeyLevel> {
    return this.index.getElements(key, caseInsensitive).filter(el => !el.isQuestion).map(el => this.levels.get(el));
  }
  public getQuestion(key: string, caseInsensitive?: boolean): Question {
    return this.index.getQuestions(key, caseInsensitive)[0] || undefined;
  }
  public isKnownKey(key: string): boolean {
    return isKnownDataKey(this.index, key);
  }
  // The keys no element of the levels knows inside the objects of obj's nesting keys, with their values.
  // obj's own keys are the owner's rule (isRecordKeyUnknown).
  public getNestedUnknownKeys(obj: any): Array<IRecordNestedKey> {
    const res: Array<IRecordNestedKey> = [];
    const record = asScopeObject(obj);
    if (!!record) {
      Object.keys(record).forEach(key => {
        const levels = this.getInner(key);
        if (levels.length > 0) {
          forEachUnknownKey(levels, record[key], [key], (path: Array<string>, value: any): void => { res.push({ path, value }); });
        }
      });
    }
    return res;
  }
}
// A panel's key of the records built from its template: the key it nests under, or "".
function getRecordPanelKey(panel: PanelModelBase): string {
  return panel.getRecordDataNestingKey();
}
// Whether a panel among the elements nests, a choice panel's included. At any depth.
export function hasRecordDataNesting(elements: Array<IElement>): boolean {
  return walkKeyLevel(elements, getRecordPanelKey, (el: any, key: string): boolean => !el.isQuestion && !!key);
}
// Whether the records built from the elements need a key level: a panel among them nests, or a select question holds
// a choice panel, whose questions are keys of the record that no question of the template's panel lists. At any depth.
export function hasRecordKeyLevel(elements: Array<IElement>): boolean {
  return walkKeyLevel(elements, getRecordPanelKey, (el: any, key: string): boolean =>
    el.isQuestion ? forEachChoicePanel(el, (panel: PanelModelBase): boolean => panel.elements.length > 0) : !!key);
}
// Whether the element's value is a key of a nesting panel's object, not of the record. The element is one of
// template.questions: getRecordDataNestingKey() doesn't know a composite's inner question is inside a composite.
export function isInRecordNestingPanel(element: Question, template: PanelModelBase): boolean {
  return getRecordNestingKeys(element, template).length > 0;
}
// The record nesting keys of the panels between an element and its records template, outer first. The climb
// goes up from the element's parent and stops at the template, or at the top when the template is not above it.
export function getRecordNestingKeys(el: any, template: any): Array<string> {
  const keys: Array<string> = [];
  let panel: any = el.parent;
  while(!!panel && panel !== template) {
    const key = panel.getRecordDataNestingKey();
    if (!!key) keys.unshift(key);
    panel = panel.parent;
  }
  return keys;
}
