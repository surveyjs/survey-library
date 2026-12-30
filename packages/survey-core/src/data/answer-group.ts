import { Helpers } from "../helpers";
import { isProtoKey } from "../utils/utils";
import { isDataValueEqual } from "./data-compare";
import { DataScope } from "./data-scope";
import { RecordDataStore } from "./data-store";
import { pushDataToQuestions } from "./data-questions";
import { ValueNameIndex } from "./value-name-index";
import type { IElement, IQuestion, ISurvey, ISurveyData, ISurveyImpl, ITextProcessor } from "../base-interfaces";
import type { PanelModelBase } from "../panel";
import type { Question } from "../question";

// A question with its part of a value. data: the object of its group the part is in.
export interface IAnswerPart { question: Question, value: any, data?: any, isValueChanged?: boolean, isCommentChanged?: boolean }

// The answers of a panel or page with dataScopeEnabled: one object, kept under the panel's key in what holds the panel's
// answers (the survey or another group). It is the data of the questions inside, also of the ones in their choices.
export class AnswerGroup implements ISurveyData, ISurveyImpl {
  // What the panel is attached to. A removed page keeps the last one.
  public impl: ISurveyImpl;
  private index: ValueNameIndex;
  private groups: Array<AnswerGroup>;
  constructor(private panel: PanelModelBase) { }
  getSurveyData(): ISurveyData { return this; }
  getSurvey(): ISurvey { return this.impl.getSurvey(); }
  getTextProcessor(): ITextProcessor { return this.impl.getTextProcessor(); }
  getValueGetterContext(): any { return (<any>this.parent).getValueGetterContext(); }
  getFilteredProperties(): any { return this.parent.getFilteredProperties(); }

  public get key(): string { return this.panel.getValueName(); }
  private get parent(): ISurveyData { return this.impl.getSurveyData(); }
  private get parentGroup(): AnswerGroup { return getAnswerGroup(this.parent); }
  // The keys that lead to the object: the first one is the survey's
  public get path(): Array<string> { return (this.parentGroup?.path || []).concat(this.key); }

  readValue(name: string): any { return getField(this.parent.readValue(this.key), name); }
  getValue(name: string): any { return Helpers.getUnbindValue(this.readValue(name)); }
  setValue(name: string, newValue: any, locNotification: boolean | "text", allowNotifyValueChanged?: boolean, question?: IQuestion): any {
    const stored = this.parent.readValue(this.key);
    const data = Object.assign({}, Helpers.isValueObject(stored, true) ? stored : undefined);
    const scope = new DataScope(this.getSurvey(), new RecordDataStore(data));
    scope.merge(name, newValue);
    this.parent.setValue(this.key, scope.getKeys().length > 0 ? data : undefined, locNotification, allowNotifyValueChanged, question);
  }
  // The survey's value for a write of this group that made data from oldData, when a handler has replaced oldData with
  // stored: the keys the write changes go over it
  public applyChanges(data: any, oldData: any, stored: any, path: Array<string> = this.path.slice(1)): any {
    const res = Object.assign({}, stored);
    getChangedKeys(data, oldData).forEach(key => {
      const [value, oldValue, storedValue] = [data, oldData, stored].map(obj => getField(obj, key));
      // An empty value goes away with the object: it doesn't take a handler's answer with it
      if (value === undefined && Helpers.isValueEmpty(oldValue) && !Helpers.isValueEmpty(storedValue)) return;
      res[key] = key === path[0] ? this.applyChanges(value, oldValue, storedValue, path.slice(1)) : value;
      if (res[key] === undefined) delete res[key];
    });
    return Object.keys(res).length > 0 ? res : undefined;
  }
  getComment(name: string): string { return this.getValue(Helpers.getCommentKey(name)) || ""; }
  setComment(name: string, newValue: string, locNotification: boolean | "text", question?: IQuestion): any {
    this.setValue(Helpers.getCommentKey(name), newValue || undefined, locNotification, true, question);
  }
  // The questions whose value or comment differs in two objects of the group. It walks the keys: a question is slower to ask.
  public getChangedParts(data: any, oldData: any): Array<IAnswerPart> {
    const names = new Set<string>();
    const changed = getChangedKeys(data, oldData);
    changed.forEach(key => names.add(key).add(Helpers.getNameOfCommentKey(key) || key));
    const res: Array<IAnswerPart> = [];
    names.forEach(name => {
      const value = getField(data, name);
      const isValueChanged = changed.has(name);
      const isCommentChanged = changed.has(Helpers.getCommentKey(name));
      this.getIndex().get(name).forEach(question => res.push({ question, value, data, isValueChanged, isCommentChanged }));
      this.getGroups(name).forEach(group => res.push(...group.getChangedParts(value, getField(oldData, name))));
    });
    return res;
  }

  findQuestionByName(name: string): IQuestion {
    return this.getIndex().questions.filter(q => q.name === name)[0] || this.parent.findQuestionByName(name);
  }
  // Groups on one key share the object, so they share the value names too
  getQuestionsByValueName(name: string): Array<Question> {
    return [].concat(...this.getSameGroups().map(group => group.getIndex().get(name)));
  }
  private getSameGroups(): Array<AnswerGroup> {
    const parents: Array<ISurveyData> = this.parentGroup?.getSameGroups() || [this.parent];
    return [].concat(...parents.map(parent => parent.getGroups(this.key)));
  }
  getGroups(key: string): Array<AnswerGroup> {
    this.getIndex();
    return this.groups.filter(group => group.key === key);
  }
  // With the ones of the groups inside
  public getAllQuestions(): Array<Question> {
    return this.getIndex().questions.concat(...this.groups.map(group => group.getAllQuestions()));
  }
  // The questions take what is stored
  public pushData(): void {
    pushDataToQuestions(this.getAllQuestions(), q => q.updateFromSurvey(q.data));
  }
  // A question's binding names a value of its own group
  public checkBindings(name: string): void {
    this.getIndex().questions.forEach(q => q.checkBindings(name, this.readValue(name)));
  }
  markQuestionListDirty(): void { this.index = undefined; }
  private getIndex(): ValueNameIndex {
    if (!this.index) {
      const questions: Array<Question> = [];
      this.groups = [];
      this.collect(this.panel.elements, questions);
      this.index = new ValueNameIndex(questions, questions);
    }
    return this.index;
  }
  private collect(elements: Array<IElement>, questions: Array<Question>): void {
    elements.forEach(el => {
      const panel = <PanelModelBase><any>el;
      if (el.isQuestion) {
        questions.push(<Question>el);
        this.collect((<Question>el).getChoiceElements(), questions);
      } else if (!!panel.answerGroup) {
        this.groups.push(panel.answerGroup);
      } else {
        this.collect(panel.elements, questions);
      }
    });
  }
}
// The group a holder of answers is; undefined for the survey, a record or a composite
export function getAnswerGroup(data: any): AnswerGroup | undefined {
  return data instanceof AnswerGroup ? data : undefined;
}
// The survey and a group keep the objects of groups; a record and a composite don't
export function canHoldAnswerGroup(data: any): boolean {
  return !!data?.isSurvey || !!getAnswerGroup(data);
}
// A copy of the object the groups on one key share. Each answer is copied as it is outside of a group: a Date stays a Date.
export function copyGroupData(groups: Array<AnswerGroup>, data: any): any {
  if (groups.length === 0 || !Helpers.isValueObject(data, true) || data instanceof Date) return Helpers.getUnbindValue(data);
  const res: any = {};
  Object.keys(data).forEach(key => {
    if (data[key] === undefined || isProtoKey(key)) return;
    res[key] = copyGroupData([].concat(...groups.map(group => group.getGroups(key))), data[key]);
  });
  return res;
}
function getChangedKeys(data: any, oldData: any): Set<string> {
  return new Set(Object.keys(Object.assign({}, oldData, data)).filter(key => !isDataValueEqual(getField(data, key), getField(oldData, key))));
}
function getField(value: any, name: string): any {
  return Helpers.isValueObject(value, true) && Object.prototype.hasOwnProperty.call(value, name) ? value[name] : undefined;
}
