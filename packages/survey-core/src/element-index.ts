import type { ISurveyElement } from "./base-interfaces";
import type { HashTable } from "./helpers";
import { PageModel } from "./page";
import { AnswerGroup, getAnswerGroup } from "./data/answer-group";
import type { PanelModelBase } from "./panel";
import type { Question } from "./question";

export type ElementKind = "question" | "panel" | "page";
// Not isPage and isPanel: a page inside the single page or the preview has a parent, and it is a panel there.
// Not getType(): a custom page class has its own type.
function getKind(el: ISurveyElement): ElementKind {
  if (el.isQuestion) return "question";
  return el instanceof PageModel ? "page" : "panel";
}

// Elements by a key, exact and lower-case. A key gives a list: questions share value names, and a loaded JSON may
// repeat a name. Null-prototype hashes: "constructor" must not resolve to an Object.prototype member (Bug#11858).
class ElementHash {
  private exact: HashTable<Array<ISurveyElement>> = Object.create(null);
  private lower: HashTable<Array<ISurveyElement>> = Object.create(null);
  // The key each element is held under: its name may have changed since
  private keys = new Map<ISurveyElement, string>();

  public has(el: ISurveyElement): boolean {
    return this.keys.has(el);
  }
  public set(el: ISurveyElement, key: string): void {
    key = key || "";
    if (this.keys.get(el) === key) return;
    this.delete(el);
    this.keys.set(el, key);
    this.addTo(this.exact, key, el);
    this.addTo(this.lower, key.toLowerCase(), el);
  }
  public delete(el: ISurveyElement): void {
    const key = this.keys.get(el);
    if (key === undefined) return;
    this.keys.delete(el);
    this.removeFrom(this.exact, key, el);
    this.removeFrom(this.lower, key.toLowerCase(), el);
  }
  // The elements of the kind in the order they were added, or null. An exact match wins over a case-insensitive one.
  public get(key: string, kind: ElementKind, caseInsensitive?: boolean): Array<any> {
    if (!key) return null;
    const res = this.exact[key]?.filter(el => getKind(el) === kind);
    if (!!res && res.length > 0) return res;
    const lowerRes = caseInsensitive ? this.lower[key.toLowerCase()]?.filter(el => getKind(el) === kind) : undefined;
    return !!lowerRes && lowerRes.length > 0 ? lowerRes : null;
  }
  private addTo(hash: HashTable<Array<ISurveyElement>>, key: string, el: ISurveyElement): void {
    if (!hash[key]) hash[key] = [];
    hash[key].push(el);
  }
  private removeFrom(hash: HashTable<Array<ISurveyElement>>, key: string, el: ISurveyElement): void {
    const list = hash[key];
    list.splice(list.indexOf(el), 1);
    if (list.length === 0) delete hash[key];
  }
}

// The questions, panels and pages an owner finds by name and by value name
export class ElementIndex {
  private names = new ElementHash();
  private valueNames = new ElementHash();

  public has(el: ISurveyElement): boolean {
    return this.names.has(el);
  }
  // With the elements inside it, the ones in the choices of a question included. The elements of a template stay out.
  public add(el: ISurveyElement): void {
    this.set(el);
    this.getChildren(el).forEach(child => this.add(child));
  }
  public remove(el: ISurveyElement): void {
    this.delete(el);
    this.getChildren(el).forEach(child => this.remove(child));
  }
  // The element only, without the elements inside it
  public delete(el: ISurveyElement): void {
    this.names.delete(el);
    this.valueNames.delete(el);
  }
  // An element that is not in the index stays out of it
  public rename(el: ISurveyElement): void {
    if (this.has(el)) { this.set(el); }
  }
  public getByName(name: string, kind: ElementKind, caseInsensitive?: boolean): any {
    const res = this.names.get(name, kind, caseInsensitive);
    return !!res ? res[0] : null;
  }
  public getAllByValueName(valueName: string, kind: ElementKind, caseInsensitive?: boolean): Array<any> {
    return this.valueNames.get(valueName, kind, caseInsensitive);
  }
  public getGroups(valueName: string): Array<AnswerGroup> {
    const kinds: Array<ElementKind> = ["page", "panel"];
    return [].concat(...kinds.map(kind => this.valueNames.get(valueName, kind) || [])).map(el => el.answerGroup).filter(group => !!group);
  }
  // A group (AnswerGroup) finds the elements inside it: here they have no key, so no name finds them
  private set(el: ISurveyElement): void {
    const isGrouped = !!getAnswerGroup((<Question | PanelModelBase><any>el).data);
    this.names.set(el, isGrouped ? "" : el.name);
    this.valueNames.set(el, isGrouped ? "" : (<Question | PanelModelBase><any>el).getValueName());
  }
  private getChildren(el: ISurveyElement): Array<ISurveyElement> {
    return el.isQuestion ? (<Question>el).getChoiceElements() : (<PanelModelBase><any>el).elements;
  }
}
