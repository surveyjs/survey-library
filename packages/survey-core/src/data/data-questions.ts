import { Helpers } from "../helpers";
import { getUnwrappedName, IValueGetterInfo } from "../conditions/conditionProcessValue";
import type { Question } from "../question";

// A one-part name inside a container is looked up as the survey looks it up: the unwrap postfix stripped, then a
// question by its value name, case-insensitive (setDataQuestion takes what the caller found). The caller reads the
// stored key when no question owns the name. No callback: a record's lookup runs for every name of every expression.
export function getDataQuestionName(name: string): string {
  return getUnwrappedName(name) ?? name;
}
export function setDataQuestion(res: IValueGetterInfo, question: Question): void {
  if (!question) return;
  res.isFound = true;
  res.obj = question;
  res.context = question.getValueGetterContext();
}
// A container's value formatted key by key, in place: getQuestion names the question that formats a key, and a key
// without one keeps its value. Under keysAsText a key whose question has another title is renamed to the title.
export function formatDataDisplayValue(keysAsText: boolean, value: any, getQuestion: (key: string) => Question): any {
  if (!Helpers.isValueObject(value, true)) return value;
  Object.keys(value).forEach((key: string): void => {
    const question = getQuestion(key);
    if (!question) return;
    const displayValue = question.getDisplayValue(keysAsText, value[key]);
    if (keysAsText && !!question.title && question.title !== key) {
      value[question.title] = displayValue;
      delete value[key];
    } else {
      value[key] = displayValue;
    }
  });
  return value;
}
