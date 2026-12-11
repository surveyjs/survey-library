import type { Question } from "../question";
import type { SurveyModel } from "../survey";
import type { PanelDataScope } from "./panel-data-scope";
import type { SurveyRootDataScope } from "./survey-root-data-scope";
import { ValueGetter } from "../conditions/conditionProcessValue";
import { Helpers, HashTable } from "../helpers";
import { getElementDataScope } from "./data-key-index";
import { asScopeObject } from "./data-object-utils";

// The survey's writes and triggers on nested data: which question a write reports, and the keys a write of a
// container key changes for triggers and conditions. They read the survey's root scope (SurveyRootDataScope).
export class DataScopeWrites {
  // getStoredValue: a root key's stored value, without the copy the survey's getValue makes.
  constructor(private root: SurveyRootDataScope, private host: SurveyModel, private getStoredValue: (key: string) => any) {
  }

  // Only a writer whose data path goes below the key: a top-level writer would change the question onValueChanging
  // reports and which questions sharing a value name are validated.
  public getWriter(valueName: string, question: Question): Question {
    if (!question || !this.root.isUsed) return undefined;
    const path = question.getDataPath();
    return path.length > 1 && path[0] === valueName ? question : undefined;
  }
  // A code write of a key reports the question named like it, unless the key is a container key. The survey finds
  // by a bare name only its own questions, whose values are keys of the survey data.
  public isCodeWriteQuestionName(name: string): boolean {
    return !this.root.isUsed || !this.root.isScopeKey(name);
  }

  // The changed keys below a container key, with their old and new values: the value name and the name of each
  // inner question whose value or comment changed (and its comment key), and the key of each inner container whose
  // object changed, so an expression reading {street} re-runs.
  public getChangedKeys(key: string, newValue: any, oldValue: any): HashTable<{ newValue: any, oldValue: any }> {
    const res: HashTable<{ newValue: any, oldValue: any }> = {};
    if (!this.root.isUsed) return res;
    const getMember = (obj: any, name: string): any => asScopeObject(obj)?.[name];
    const add = (name: string, oldVal: any, newVal: any): void => {
      if (!Object.prototype.hasOwnProperty.call(res, name)) res[name] = { newValue: newVal, oldValue: oldVal };
    };
    const isEqual = (x: any, y: any): boolean => Helpers.isTwoValueEquals(x, y, false, true, false);
    const collect = (scope: PanelDataScope, oldObj: any, newObj: any): void => scope.getDataKeyIndex().elements.forEach(el => {
      const inner = getElementDataScope(el);
      if (!!inner) {
        const oldVal = getMember(oldObj, inner.key);
        const newVal = getMember(newObj, inner.key);
        if (isEqual(oldVal, newVal)) return;
        add(inner.key, oldVal, newVal);
        collect(inner, oldVal, newVal);
        return;
      }
      const q = <Question>el;
      const valueName = q.getValueName();
      const oldVal = getMember(oldObj, valueName);
      const newVal = getMember(newObj, valueName);
      const commentKey = Helpers.getCommentKey(valueName);
      const oldComment = getMember(oldObj, commentKey);
      const newComment = getMember(newObj, commentKey);
      const isCommentChanged = !isEqual(oldComment, newComment);
      if (isEqual(oldVal, newVal) && !isCommentChanged) return;
      add(valueName, oldVal, newVal);
      if (q.name !== valueName) add(q.name, oldVal, newVal);
      if (isCommentChanged) {
        add(commentKey, oldComment, newComment);
        if (q.name !== valueName) add(Helpers.getCommentKey(q.name), oldComment, newComment);
      }
    });
    this.root.getRootScopes(key).forEach(scope => collect(scope, oldValue, newValue));
    return res;
  }
  // Each key of the question's data path with its value, not its name: a trigger is the survey's, and the survey does
  // not find an inner question by its name. A key already there stays. belowRoot: only a path that goes below the
  // root (runTriggers and performNext take the root keys from the data and the question's name).
  public addTriggerKeys(keys: any, question: Question, belowRoot?: boolean): boolean {
    const path = question.getDataPath();
    if (path.length === 0 || belowRoot && path.length < 2) return false;
    const has = (name: string): boolean => Object.prototype.hasOwnProperty.call(keys, name);
    const add = (name: string, val: any): void => {
      if (!has(name)) keys[name] = val;
    };
    // A root key is read once: several questions (and containers) may share it.
    if (!has(path[0])) keys[path[0]] = this.host.getValue(path[0]);
    // Below the root, the stored value (not keys[path[0]]: runTriggers holds the filtered values there).
    let val = this.getStoredValue(path[0]);
    for (let i = 1; i < path.length; i++) {
      val = asScopeObject(val)?.[path[i]];
      add(path[i], val);
    }
    return true;
  }
  // Whether the changed keys are only the ones a write of name's question reports (its data path and its name). A
  // top-level question's write reports one key, which the trigger checks itself.
  public isOwnValueKeys(name: string, keys: Array<string>): boolean {
    if (!this.root.isUsed || !name || keys.length === 0) return false;
    const info = new ValueGetter().getValueInfo({ name: name, context: this.host.getValueGetterContext() });
    const q = <Question>info.question;
    const own = !!q ? q.getDataPath() : [];
    if (own.length < 2) return false;
    // Not the comment key: a comment change of the target runs the trigger, as it does for a top-level one.
    own.push(q.name);
    return keys.every(key => own.indexOf(key) > -1);
  }
}
