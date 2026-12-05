import { Question, SurveyModel } from "survey-core";

// In a nesting mode a container's key is a key of survey.data that no question owns: the questions inside the
// container keep their values in its object (dataNesting, a panel or page valueName). The wire carries that object
// under the key, so whatever this plugin does per question has to walk into it. Without nesting there are no such
// keys and every function here finds nothing.

export interface IContainerQuestion {
  question: Question;
  // The keys from the container's object down to the question's value: ["street"], ["inner", "street"].
  path: Array<string>;
}

function getRootScopes(survey: SurveyModel, key: string): Array<any> {
  if (!key || !survey.isDataScopeUsed()) return [];
  return survey.getRootDataScope().getRootScopes(key);
}

// The questions whose values live inside the object under a container key, nested containers included. Two
// containers on one key share the object, so both are walked. In the page modes a container is a whole page and
// this runs per keystroke: filter is asked first, and the data path is built only for the questions it keeps.
export function getContainerQuestions(survey: SurveyModel, key: string, filter?: (question: Question) => boolean): Array<IContainerQuestion> {
  const res: Array<IContainerQuestion> = [];
  const seen = new Set<Question>();
  getRootScopes(survey, key).forEach((scope) => scope.forEachQuestion((question: Question) => {
    if (seen.has(question) || (!!filter && !filter(question))) return;
    seen.add(question);
    const path = question.getDataPath();
    if (path.length > 1 && path[0] === key) res.push({ question, path: path.slice(1) });
  }));
  return res;
}

// Whether a question's value lives inside the object under a container key.
export function isInContainer(survey: SurveyModel, key: string, question: Question): boolean {
  return getRootScopes(survey, key).some((scope) => scope.containsQuestion(question));
}

export function isPlainObject(value: any): boolean {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

export function getValueAt(value: any, path: Array<string>): any {
  let res = value;
  for (let i = 0; i < path.length; i++) {
    if (!isPlainObject(res)) return undefined;
    res = res[path[i]];
  }
  return res;
}

// A copy of value with item at path, the objects on the way copied or created. A value that is not an object (one
// loaded under a container key) is returned as it is: no question of the container reads it until an inner edit
// replaces it, and padding it here would send the peers an object the sender does not hold.
export function setValueAt(value: any, path: Array<string>, item: any): any {
  if (path.length === 0) return item;
  if (value !== undefined && value !== null && !isPlainObject(value)) return value;
  const res = !!value ? { ...value } : {};
  const key = path[0];
  const inner = setValueAt(res[key], path.slice(1), item);
  if (path.length > 1 && inner === res[key]) return value;
  res[key] = inner;
  return res;
}
