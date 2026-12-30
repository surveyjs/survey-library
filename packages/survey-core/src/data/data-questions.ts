import { Helpers } from "../helpers";
import { getUnwrappedName, IValueGetterInfo } from "../conditions/conditionProcessValue";
import { isDataValueEqual } from "./data-compare";
import type { Question } from "../question";

// A one-part name inside a container is looked up as the survey looks it up: the unwrap postfix stripped, then a
// question by its value name, case-insensitive. The caller reads the stored key when no question owns the name.
export function setDataQuestion(res: IValueGetterInfo, name: string, container: { getQuestionsByValueName(name: string, caseInsensitive?: boolean): Array<Question> }): void {
  const question = container.getQuestionsByValueName(getUnwrappedName(name) ?? name, true)?.[0];
  if (!question) return;
  res.isFound = true;
  res.obj = question;
  res.context = question.getValueGetterContext();
}
// The questions inside the choices of a container's questions.
export function getChoiceQuestions(questions: Array<Question>): Array<Question> {
  return [].concat(...questions.map(q => q.getChoiceQuestions()));
}
// The questions of a container and the ones inside their choices: they store in the same container.
export function withChoiceQuestions(questions: Array<Question>): Array<Question> {
  const res: Array<Question> = [];
  questions.forEach(q => { res.push(q, ...q.getChoiceQuestions()); });
  return res;
}
// What the questions hold by value name, the first question on a name wins. The comment is the one the question writes
// into its data: a select's other text kept in its value is not.
export function getQuestionsValue(questions: Array<Question>): any {
  const res: any = {};
  questions.forEach(question => {
    const valueName = question.getValueName();
    if (!question.isEmpty() && !(valueName in res)) {
      res[valueName] = question.value;
    }
    const comment = question.getPropertyValue("comment");
    if (!!comment) {
      res[Helpers.getCommentKey(valueName)] = comment;
    }
  });
  return res;
}
// A write by one of the questions on a value name: the others take a copy, since a checkbox puts "other" into the array it takes.
export function updateSharedQuestions(questions: Array<Question>, value: any): void {
  questions.forEach(q => { if (!isDataValueEqual(q.value, value)) q.updateValueFromSurvey(q["getUnbindValue"](value)); });
}
// A container's new data goes into its questions one by one. A question that hasn't taken its value yet still holds the
// previous one and doesn't clean it when a question before it changes: that write would replace its new value.
export function pushDataToQuestions(questions: Array<Question>, push: (question: Question) => void): void {
  questions.forEach(q => { q.isValueStale = true; });
  try {
    questions.forEach(q => { q.isValueStale = false; push(q); });
  } finally {
    questions.forEach(q => { q.isValueStale = false; });
  }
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
