import type { IElement } from "../base-interfaces";
import type { PanelModel } from "../panel";
import type { Question } from "../question";
import { Helpers } from "../helpers";
import { ValueScope } from "../utils/scope";
import { ObjectDataScope, getActiveDataScope } from "./panel-data-scope";
import { asScopeObject } from "./data-object-utils";

// What CompositeDataScope reads from its composite question (QuestionCompositeModel, question_custom.ts).
export interface ICompositeDataScopeOwner {
  readonly contentPanel: PanelModel;
  readonly value: any;
  getValueForContentPanel(val: any): any;
  setValuesIntoQuestions(val: any): void;
}

// The content panel's values as keys of the composite's value. The composite stays its questions' data and keeps
// its own write pipeline (hooks, conversions, the Creator's editing object). It is no PanelDataScope but a root
// scope over the composite's value, as a record item is: a question directly in the content keeps the survey as its
// value scope. A panel with valueName in the content nests: its object is one key of the composite's value, and its
// PanelDataScope has this scope as its parent.
export class CompositeDataScope extends ObjectDataScope {
  constructor(private owner: ICompositeDataScopeOwner) {
    super();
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
    return !getActiveDataScope(q.data);
  }
  // The composite sets a value through the question's setters, so the question's own value-changed path
  // runs. An undefined key does not clear a question that is still empty (it may hold its default value).
  protected updateQuestionFrom(q: Question, obj: any): void {
    const key = q.getValueName();
    const val = !!obj ? obj[key] : undefined;
    const commentVal = !!obj && obj[Helpers.getCommentKey(key)] || "";
    if (!this.isScopeValueEqual(q.value, val) && (val !== undefined || !q.isEmpty())) {
      q.value = val;
    }
    if (q.comment !== commentVal) {
      q.comment = commentVal;
    }
  }
}
