import type { Question, IVerifyDataContext } from "../question";
import type { IDataKeyLevel } from "./data-key-index";
import { getInnerLevels } from "./data-key-index";
import { asScopeObject } from "./data-object-utils";

// The keys of obj that no level knows, and inside the objects of the keys that name inner levels, at any depth.
// path: the keys from where the caller starts to obj; onUnknown gets the key's path, its value and the object
// that holds it. onInner, when given, goes down a key's object itself (walkInner) and may do something around
// it; the key's object is read when walkInner runs. Returns whether a key was unknown.
export function forEachUnknownKey(levels: Array<IDataKeyLevel>, obj: any, path: Array<string>,
  onUnknown: (path: Array<string>, value: any, owner: any) => void,
  onInner?: (path: Array<string>, owner: any, walkInner: () => boolean) => boolean): boolean {
  const owner = asScopeObject(obj);
  if (!owner) return false;
  let res = false;
  Object.keys(owner).forEach(key => {
    const inner = getInnerLevels(levels, key);
    if (inner.length > 0) {
      const keyPath = path.concat([key]);
      const walkInner = (): boolean => forEachUnknownKey(inner, owner[key], keyPath, onUnknown, onInner);
      const isChanged = !!onInner ? onInner(keyPath, owner, walkInner) : walkInner();
      res = res || isChanged;
    } else if (!levels.some(level => level.isKnownKey(key))) {
      res = true;
      onUnknown(path.concat([key]), owner[key], owner);
    }
  });
  return res;
}
// A key inside a nesting panel's object that no element of the levels knows, by its path from the owner's object
// (["address", "foo"]), with the key's value.
export interface IRecordNestedKey {
  path: Array<string>;
  value: any;
}
// The keys no level knows inside the objects of obj's nesting keys, at any depth.
// obj's own keys are the owner's rule: a record's isRecordKeyUnknown; a composite rebuilds them from its questions.
export function getNestedUnknownKeys(level: IDataKeyLevel, obj: any): Array<IRecordNestedKey> {
  const res: Array<IRecordNestedKey> = [];
  const owner = asScopeObject(obj);
  if (!owner) return res;
  Object.keys(owner).forEach(key => {
    const inner = level.getInner(key);
    if (inner.length > 0) {
      forEachUnknownKey(inner, owner[key], [key], (path: Array<string>, value: any): void => { res.push({ path, value }); });
    }
  });
  return res;
}
// Reports the nested keys as unknown properties of question, each by its path below the context's segments.
export function reportNestedUnknownKeys(keys: Array<IRecordNestedKey>, context: IVerifyDataContext, question: Question): void {
  keys.forEach(({ path, value }) => {
    const objPath = path.slice(0, path.length - 1);
    objPath.forEach(segment => context.pushSegment(segment));
    context.addIssue("unknownProperty", path[path.length - 1], value, question);
    objPath.forEach(() => context.popSegment());
  });
}
