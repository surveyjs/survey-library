import type { Question } from "../question";
import { withChoiceQuestions } from "./data-questions";

// The questions stored under a value name, in the given order. As in the survey, an exact name wins over one that
// differs in letter case only.
export function findQuestionsByValueName(questions: Array<Question>, valueName: string, caseInsensitive?: boolean): Array<Question> {
  const res = questions.filter(q => q.getValueName() === valueName);
  if (!caseInsensitive || res.length > 0) return res;
  const name = valueName.toLowerCase();
  return questions.filter(q => q.getValueName().toLowerCase() === name);
}
// The same over a list that doesn't change, for a record's value reads ({panel.x}). A single any-case hit isn't checked again.
// The questions inside the choices of the list's questions are found too, as the survey finds them.
export class ValueNameIndex {
  private lists = new Map<string, Array<Question>>();
  constructor(public questions: Array<Question>, stored: Array<Question> = withChoiceQuestions(questions)) {
    stored.forEach(q => {
      const name = q.getValueName().toLowerCase();
      const list = this.lists.get(name);
      if (!!list) list.push(q);
      else this.lists.set(name, [q]);
    });
  }
  public get(valueName: string, caseInsensitive?: boolean): Array<Question> {
    const list = this.lists.get(valueName.toLowerCase());
    if (!list) return [];
    if (caseInsensitive && list.length === 1) return [list[0]];
    return findQuestionsByValueName(list, valueName, caseInsensitive);
  }
}
