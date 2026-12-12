import type { IElement, ISurvey } from "../base-interfaces";
import type { PanelModel } from "../panel";
import type { Question } from "../question";
import { ValueScope } from "../utils/scope";
import { DataKeysScope, ObjectDataScope, getDataHolder } from "./panel-data-scope";
import { asScopeObject } from "./data-object-utils";
import type { DataScopeKind } from "./data-key-index";

// What CompositeDataScope reads from its composite question (QuestionCompositeModel, question_custom.ts).
export interface ICompositeDataScopeOwner extends Question {
  readonly contentPanel: PanelModel;
  getValueForContentPanel(val: any): any;
  setValuesIntoQuestions(val: any): void;
}

// The content panel's values as keys of the composite's value. The composite stays its questions' data and keeps
// its own write pipeline (hooks, conversions, the Creator's editing object). It is no PanelDataScope but the end of a
// scope chain over the composite's value, as a record item is: a question directly in the content has it as its value
// scope, with a data path from the composite's value. A panel with valueName in the content nests: its object is one
// key of the composite's value, and its PanelDataScope has this scope as its parent.
export class CompositeDataScope extends ObjectDataScope {
  constructor(private owner: ICompositeDataScopeOwner) {
    super();
  }
  public get scopeKind(): DataScopeKind {
    return "composite";
  }
  // The value QuestionCompositeModel.setQuestionValue sets (runWhileSetting): the content scope's object until it
  // is set (getObject).
  private settingValue = new ValueScope<{ value: any }>();
  // The objects of the nesting panels' keys written while the composite writes or sets its value. A write inside
  // it (a hook, a cleared hidden question) changes no question of the content, so the composite's build reads the
  // object from here (getObject), as it reads a content question's value from the question.
  private nestedObjects: { [key: string]: any };
  // Public for QuestionCompositeModel.setQuestionValue. Until func returns, getObject reads newValue, not the
  // composite's value, and keeps the nesting panels' objects written inside (runWithNestedObjects).
  public runWhileSetting(newValue: any, func: () => void): void {
    this.settingValue.run({ value: newValue }, () => this.runWithNestedObjects(func));
  }
  // Public for QuestionCompositeModel.setValue. The nesting panels' objects written inside func are kept until the
  // outermost run ends.
  public runWithNestedObjects(func: () => void): void {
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
  // Public for QuestionCompositeModel.setValue. Kept only inside runWithNestedObjects, and only for a nesting
  // panel's key.
  public setNestedObject(name: string, newValue: any): boolean {
    if (!this.nestedObjects || this.getInner(name).length === 0) return false;
    this.nestedObjects[name] = newValue;
    return true;
  }
  // Public for QuestionCompositeModel.convertDataValue: a nesting panel's object written again since the write
  // began wins over the new value.
  public getNestedObjects(): { [key: string]: any } {
    return this.nestedObjects;
  }
  // The value being set while the composite pushes it into its questions: a nesting panel's questions read their
  // object from it, the composite's own value is still the old one. The objects the nesting panels wrote while the
  // composite writes go over it.
  // In the content's form (valueFromQuestion): the nesting panels' keys are the content's. No value is not converted.
  protected getObject(): any {
    const setting = this.settingValue.value;
    const stored = !!setting ? setting.value : this.owner.value;
    const obj = stored === undefined || stored === null ? stored : this.owner.getValueForContentPanel(stored);
    const nested = this.nestedObjects;
    const keys = !!nested ? Object.keys(nested) : [];
    if (keys.length === 0) return obj;
    const res = Object.assign({}, asScopeObject(obj));
    keys.forEach(key => res[key] = nested[key]);
    return res;
  }
  // A key change of a nesting panel inside: the composite pushes its value, so its questions do not write it back.
  public updateValuesFromData(): void {
    this.owner.setValuesIntoQuestions(this.owner.value);
  }
  protected getScopeElements(): Array<IElement> {
    const panel = this.owner.contentPanel;
    return !!panel ? panel.elements : [];
  }
  // A question inside a nesting panel is a key of that panel's object: the walk takes the panel as one key.
  protected isScopeQuestion(q: Question): boolean {
    return q.getValueScope() === this;
  }
  public getParentScope(): DataKeysScope {
    return null;
  }
  public getDataPath(): Array<string> {
    return [];
  }
  public getSurvey(): ISurvey {
    return this.owner.survey;
  }
  public getValueOwner(): Question {
    return this.owner;
  }
  // The composite's own holder decides: inside a record a composite keeps no empty value either. A custom question
  // that wraps the composite is its data but holds no scope: the walk goes on to the custom question's data.
  public getEmptyValuesSurvey(): ISurvey {
    let data: any = this.owner.data;
    while(!!data && data.isQuestion === true && typeof data.getDataScope !== "function") {
      data = data.data;
    }
    const holder = getDataHolder(data);
    return !!holder ? holder.getChainEnd().getEmptyValuesSurvey() : this.owner.survey;
  }
  /* Through the question's setters, so the question's own value-changed path runs: a hook's object written into a
     nesting panel comes back as the questions' writes. An undefined key does not set a question that is still empty
     (it may hold its default value). */
  protected setQuestionValue(q: Question, val: any): void {
    if (val !== undefined || !q.isEmpty()) {
      q.value = val;
    }
  }
  protected setQuestionComment(q: Question, comment: string): void {
    q.comment = comment;
  }
  // Public for QuestionCompositeModel.isValueChanging: a hook's object goes into a nesting panel's questions by this
  // scope's rule.
  public updateInnerValuesFrom(scope: ObjectDataScope, obj: any): void {
    scope.walk(obj, (q: Question, qObj: any): void => this.updateQuestionFrom(q, qObj));
  }
}
