import { EventBase, Helpers, isPlainObject, Question, SurveyModel } from "survey-core";
import { IPresencePeer } from "../presence/presence-envelope";
import { decodeValueKey } from "../data/value-record";
import { getContainerQuestions, getValueAt } from "../data/container-values";
import { describeValue, hasSameContent, IHistoryEntry } from "./history-entry";

export interface IHistoryOptions {
  // How many entries a session keeps. Oldest first out.
  historyLimit?: number;
  // Consecutive edits of one question by one author within this window collapse.
  historyMergeMs?: number;
}

// Every key whose value differs between the two objects, at any depth of plain objects: a
// question whose answer changed has its value name, or its comment key, among them.
function collectChangedKeys(oldValue: any, value: any, res: Set<string>): void {
  const oldObj = isPlainObject(oldValue) ? oldValue : {};
  const newObj = isPlainObject(value) ? value : {};
  const keys = new Set<string>(Object.keys(oldObj).concat(Object.keys(newObj)));
  keys.forEach((key) => {
    if (Helpers.checkIfValuesEqual(oldObj[key], newObj[key], { ignoreOrder: false, caseSensitive: true, trimStrings: false })) return;
    res.add(key);
    if (isPlainObject(oldObj[key]) || isPlainObject(newObj[key])) collectChangedKeys(oldObj[key], newObj[key], res);
  });
}

export const DEFAULT_HISTORY_LIMIT = 200;
export const DEFAULT_HISTORY_MERGE_MS = 1500;

// Who changed what, for the lifetime of one connection.
//
// Deliberately NOT a persisted log and NOT a relayed one: the server keeps a snapshot
// map, `init` replaces the local state wholesale, and neither carries authorship. So
// the history starts empty on every `init` and describes only what this participant
// has WITNESSED - which is the honest scope, and the one that costs nothing on the
// wire (the attribution rides on `from`, a field the relay already stamps).
//
// It owns no DOM and no transport: the plugin feeds it and the bar reads `entries`.
export class HistoryController {
  public onChanged: EventBase<HistoryController, { entries: ReadonlyArray<IHistoryEntry> }> =
    new EventBase<HistoryController, { entries: ReadonlyArray<IHistoryEntry> }>();

  private list: Array<IHistoryEntry> = [];
  private nextId = 1;
  private disposed = false;

  constructor(private survey: SurveyModel, private options: IHistoryOptions = {}) {}

  public get entries(): ReadonlyArray<IHistoryEntry> {
    return this.list;
  }

  // `author` is null for our own edit. An author we cannot resolve is a peer with an
  // empty name and slot 0, never null: "someone else" and "you" must not collapse.
  //
  // `oldValue` is the value the key held before, when the caller knows it. A container key
  // of a nesting mode has no question of its own, and the change is recorded under each
  // question inside its object whose answer differs from the old one. The sender and every
  // receiver compare the same two objects, so their logs agree.
  public record(author: IPresencePeer | null, key: string, value: any, oldValue?: any): void {
    if (this.disposed || typeof key !== "string") return;
    const decoded = decodeValueKey(key);
    const question = this.survey.getQuestionByValueName(decoded.name);
    const isContainerKey = !question && !decoded.isComment && this.survey.isDataScopeKey(decoded.name);
    const changed = isContainerKey ? this.getChangedContainerQuestions(decoded.name, value, oldValue) : [];
    if (changed.length > 0) {
      changed.forEach((item) => this.add(author, item.question, this.survey.getElementNamePath(item.question),
        item.isComment, describeValue(item.question, item.value, item.isComment)));
      return;
    }
    // The wire key carries a valueName; everything that points AT the question - the
    // overlay mark, the scroll on click - addresses it by name.
    const questionName = (!!question && question.name) || decoded.name;
    this.add(author, question, questionName, decoded.isComment, describeValue(question, value, decoded.isComment));
  }

  private add(author: IPresencePeer | null, question: Question | null, questionName: string, isComment: boolean, text: string): void {
    const clientId = !!author ? author.clientId : null;
    const at = Date.now();

    // Typing is one onValueChanged per keystroke when textUpdateMode is "onTyping",
    // so without this a single sentence would be a page of history. Only the tail is
    // merged, which keeps the list chronological.
    const last = this.list[this.list.length - 1];
    if (!!last && last.clientId === clientId && last.questionName === questionName &&
      last.isComment === isComment && at - last.at <= this.mergeMs) {
      last.at = at;
      last.text = text;
      this.changed();
      return;
    }

    this.list.push({
      id: this.nextId++,
      at,
      clientId,
      name: !!author ? author.name : "",
      colorIndex: !!author ? author.colorIndex : 0,
      questionName,
      isComment,
      title: (!!question && question.title) || questionName,
      text,
    });
    // A session can run for hours. An unbounded log is exactly what the protocol
    // refused when it chose a snapshot map over an append-only one.
    if (this.list.length > this.limit)this.list.splice(0, this.list.length - this.limit);
    this.changed();
  }

  // The questions inside a container's object whose answer or comment differs between the
  // two objects. A row that holds nothing is no answer, as for a top-level matrix.
  // The objects are compared first: only a question whose value name is a changed key is
  // looked at, since in the page modes the container is a whole page. Two containers on one
  // key share the object, so a path is recorded once, under the first question, as
  // getQuestionByValueName answers a shared value name.
  private getChangedContainerQuestions(key: string, value: any, oldValue: any): Array<{ question: Question, value: any, isComment: boolean }> {
    const res: Array<{ question: Question, value: any, isComment: boolean }> = [];
    const suffix = this.survey.commentSuffix;
    const changedKeys = new Set<string>();
    collectChangedKeys(oldValue, value, changedKeys);
    if (changedKeys.size === 0) return res;
    const isCandidate = (question: Question): boolean => {
      const name = question.getValueName();
      return changedKeys.has(name) || changedKeys.has(name + suffix);
    };
    const paths = new Set<string>();
    getContainerQuestions(this.survey, key, isCandidate).forEach(({ question, path }) => {
      const pathKey = JSON.stringify(path);
      if (paths.has(pathKey)) return;
      paths.add(pathKey);
      const newAnswer = getValueAt(value, path);
      if (!hasSameContent(getValueAt(oldValue, path), newAnswer)) res.push({ question, value: newAnswer, isComment: false });
      const commentPath = path.slice(0, path.length - 1).concat(path[path.length - 1] + suffix);
      const newComment = getValueAt(value, commentPath);
      if (!hasSameContent(getValueAt(oldValue, commentPath), newComment)) res.push({ question, value: newComment, isComment: true });
    });
    return res;
  }

  // Every `init` is authoritative and replaces the whole state, so entries recorded
  // before it describe a state that no longer exists.
  public clear(): void {
    if (this.list.length === 0) return;
    this.list = [];
    this.changed();
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.list = [];
  }

  private get limit(): number {
    return this.options.historyLimit ?? DEFAULT_HISTORY_LIMIT;
  }

  private get mergeMs(): number {
    return this.options.historyMergeMs ?? DEFAULT_HISTORY_MERGE_MS;
  }

  private changed(): void {
    this.onChanged.fire(this, { entries: this.list });
  }
}
