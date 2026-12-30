import type { Base } from "../base";
import type { IQuestion } from "../base-interfaces";
import type { AnswerGroup } from "../data/answer-group";

export interface ISurveyVariables {
  getVariable(name: string): any;
  setVariable(name: string, newValue: any): void;
}
export interface ISurveyDataGetEditingObj {
  getEditingSurveyElement(): Base;
}
export interface ISurveyData {
  getValue(name: string): any;
  // The stored value, not a copy. The survey and a group (AnswerGroup) have it: only they hold groups.
  readValue?(name: string): any;
  // The groups that keep their answers here under the key
  getGroups?(key: string): Array<AnswerGroup>;
  // question: the question that writes. Several questions may have the value name.
  setValue(name: string, newValue: any, locNotification: boolean | "text", allowNotifyValueChanged?: boolean, question?: IQuestion): any;
  getComment(name: string): string;
  setComment(name: string, newValue: string, locNotification: boolean | "text", question?: IQuestion): any;
  getFilteredProperties(): any;
  findQuestionByName(name: string): IQuestion;
  // The questions that store their values here under the value name. Without it no question shares a value here.
  getQuestionsByValueName?(valueName: string): Array<IQuestion>;
  // A question here got another name or value name.
  markQuestionListDirty?(): void;
  // False while the record is hidden and its questions can't tell: a matrix row. The parents of the other questions tell it.
  areQuestionsShown?(): boolean;
}
export interface ITextProcessorProp {
  text: string;
  returnDisplayValue?: boolean;
  // encodeURIComponent(): the text is a URL
  doEncoding?: boolean;
  // The text is HTML markup: the inserted values are shown as text and can't add markup or scripts
  encodeHtml?: boolean;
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
