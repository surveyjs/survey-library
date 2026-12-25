import type { Question, SurveyModel } from "survey-core";
import type { IInterviewChanges } from "./interview-types";
import { IInterviewInput, isOnStartPage } from "./interview-items";
import { createNameLookup, getParentContainer } from "./interview-address";
import { describeQuestion } from "./question-description";

// The state the model has no notion of: the inputs the interviewee skipped, the inputs an edit still has
// to ask, and the snapshot / diff pair that turns one write into its change report.

// "visible": a question that is not an item yet still needs a "before" entry, or becoming visible
// would look the same as having always been there.
interface IInterviewStateEntry {
  address: string;
  required: boolean;
  visible: boolean;
}

// The model has no "skipped": a question walked past is just empty, yet the next input asked must
// not be the one just skipped. Keyed by the question, not its address: an address is a position,
// and removing an entry would hand the skip of medications[0].dose to the entry that moves into its
// place. A summary step's "done" is the container question's, at any depth.
export class InterviewQuestionSet {
  private items = createNameLookup<boolean>();

  public has(question: Question): boolean {
    return this.items[getQuestionKey(question)] === true;
  }
  public add(question: Question): void {
    this.items[getQuestionKey(question)] = true;
  }
  public remove(question: Question): void {
    delete this.items[getQuestionKey(question)];
  }
}

// The question's id, except for the radiogroup or checkbox the mode synthesizes per row of a
// single-choice matrix: the matrix disposes of those and builds new ones whenever its visible rows or
// columns change, so the row is named instead - the matrix's id and the row name, which is all the
// address says of it too.
function getQuestionKey(question: Question): string {
  const parent: any = getParentContainer(question);
  if (!!parent && typeof parent.getMatrixSingleInputQuestions === "function") {
    return parent.id + "." + question.name;
  }
  return question.id;
}

// The inventory plus every invisible root, so that a question a write makes visible has something
// to be compared with.
export function takeSnapshot(survey: SurveyModel, inputs: Array<IInterviewInput>): Array<IInterviewStateEntry> {
  const res: Array<IInterviewStateEntry> = [];
  const seen = createNameLookup<boolean>();
  inputs.forEach(input => {
    seen[input.address] = true;
    res.push({ address: input.address, required: input.item.required === true, visible: true });
  });
  survey.getAllQuestions().forEach(question => {
    if (question.isVisibleInSurvey || isOnStartPage(question) || seen[question.name] === true) return;
    // Described rather than read property by property: "required" means whatever the description
    // layer says it means, here and in the items, or the two would drift. includeReadOnly, because
    // an invisible question that is also read-only still has to have a "before" entry.
    const description = describeQuestion(question, { includeReadOnly: true });
    if (!description) return;
    seen[question.name] = true;
    res.push({ address: question.name, required: description.required === true, visible: false });
  });
  return res;
}

// Reported in item order: the "after" order for what appeared or became required, the "before"
// order for what is gone. becameRequired compares (visible, required), not "required" alone: an
// invisible required question was not being asked for, so the write that reveals it makes it
// required for the interviewee (the Issue#11818 transcript lists petType in both).
export function diffSnapshots(before: Array<IInterviewStateEntry>, after: Array<IInterviewStateEntry>): IInterviewChanges {
  const beforeMap = toMap(before);
  const afterMap = toMap(after);
  const res: IInterviewChanges = { becameVisible: [], becameHidden: [], becameRequired: [] };
  after.forEach(entry => {
    if (!entry.visible) return;
    const was = beforeMap[entry.address];
    if (!was || !was.visible) {
      res.becameVisible.push(entry.address);
    }
    if (entry.required && (!was || !was.visible || !was.required)) {
      res.becameRequired.push(entry.address);
    }
  });
  before.forEach(entry => {
    if (!entry.visible) return;
    const is = afterMap[entry.address];
    if (!is || !is.visible) {
      res.becameHidden.push(entry.address);
    }
  });
  return res;
}

export function noChanges(): IInterviewChanges {
  return { becameVisible: [], becameHidden: [], becameRequired: [] };
}

function toMap(entries: Array<IInterviewStateEntry>): { [address: string]: IInterviewStateEntry } {
  const res = createNameLookup<IInterviewStateEntry>();
  entries.forEach(entry => { res[entry.address] = entry; });
  return res;
}
