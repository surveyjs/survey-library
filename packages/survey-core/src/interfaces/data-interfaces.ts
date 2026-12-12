import type { Base } from "../base";
import type { IQuestion } from "../base-interfaces";
import type { IValueGetterContext } from "../conditions/conditionProcessValue";
import type { Question } from "../question";
import type { IDataScope } from "../nested-data/data-key-index";

export interface ISurveyVariables {
  getVariable(name: string): any;
  setVariable(name: string, newValue: any): void;
}
export interface ISurveyDataGetEditingObj {
  getEditingSurveyElement(): Base;
}
export interface ISurveyData {
  getValue(name: string): any;
  // writer: the question that writes; the survey reports it and does not look it up again.
  setValue(name: string, newValue: any, locNotification: boolean | "text", allowNotifyValueChanged?: boolean, writer?: IQuestion): any;
  getComment(name: string): string;
  setComment(name: string, newValue: string, locNotification: boolean | "text"): any;
  getFilteredProperties(): any;
  findQuestionByName(name: string): IQuestion;
  getValueGetterContext(): IValueGetterContext;
  // Nested data: the scope that holds the values written here. Optional: without it the survey's root holds them.
  getDataScope?(): IDataScope;
}
// One write of a survey data key, passed down the write's steps (the changing event, the validation, the
// triggers, the notification, auto-advance). name: the key written or requested. question: the question that
// wrote, carried by the write; onValueChanged reports it. questionName: a code write's report, the question named
// like the key when no container owns it. writer: the question that wrote, when the survey must not look it up by
// the key (inside a nesting container, or a question that asks to advance itself).
export interface IValueWrite {
  name: string;
  question?: Question;
  questionName?: string;
  writer?: Question;
}
export interface ITextProcessorProp {
  text: string;
  returnDisplayValue?: boolean;
  doEncoding?: boolean;
  runAtDesign?: boolean;
  replaceUndefinedValues?: boolean;
  context?: Base;
}
export interface ITextProcessorResult {
  text: string;
  hasAllValuesOnLastRun: boolean;
}
export interface ITextProcessor {
  processText(text: string, returnDisplayValue: boolean): string;
  processTextEx(params: ITextProcessorProp): ITextProcessorResult;
}
