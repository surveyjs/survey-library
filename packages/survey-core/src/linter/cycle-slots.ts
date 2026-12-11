import { ElementRecord, ParsedRef, SurveyIndex } from "./symbols";
import { ISurveyLintOptions } from "./types";
import { getDataKey } from "./record-fields";
import { isNameScopeMode } from "./name-scopes";
import { classifyTargetName } from "./expression-utils";

// The slot the cycle rules link a write and a read by. "none": the element's name. A nesting mode: its data path, so
// namesakes in two containers are two slots, and a container's object is a slot of its own that holds the slots of
// its keys (cycleSlotsOverlap). Inside a record the path starts at the record, so the record's owner leads it.
export function getCycleSlot(record: ElementRecord, index: SurveyIndex): string {
  if (!isNameScopeMode(index) || !record.dataScope) return record.name.toLowerCase();
  const scope = record.kind === "dataObject" ? record.objectScope : record.dataScope;
  const path = record.kind === "dataObject" ? scope.path : scope.path.concat([getDataKey(record)]);
  let root = scope;
  while(!!root.parent) root = root.parent;
  const res = path.join(".").toLowerCase();
  return root.kind === "record" ? root.recordOwner.path + "/" + res : res;
}

// The slot of an expression reference: the element it resolves to, else fallback() - in a nesting mode the path as
// written, which names a variable, a calculated value or a key no question holds.
export function getRefCycleSlot(ref: ParsedRef, index: SurveyIndex, fallback: () => string): string {
  if (!!ref.resolvedTo && !!ref.resolvedTo.name) return getCycleSlot(ref.resolvedTo, index);
  return isNameScopeMode(index) ? ref.segments.map(seg => seg.name).join(".").toLowerCase() : fallback();
}

// Whether a write of one slot changes the value read from another. A nesting mode adds a key inside the object
// written ({address.city} for setToName "address") and the object a key is written into ({address} for
// "address.city"). The slots are compared as strings, so a root key with a dot ({a.b}) meets a write of "a": the
// runtime's changed-key test (ChangedKeys) matches a name's dot-prefixes the same way.
export function cycleSlotsOverlap(write: string, read: string, index: SurveyIndex): boolean {
  if (write === read) return true;
  return isNameScopeMode(index) && (read.indexOf(write + ".") === 0 || write.indexOf(read + ".") === 0);
}

// The slot the cycle rules use for a trigger's setToName / fromName: the element it lands on (getCycleSlot). A name
// that addresses no element gets the caller's fallback, so a variable a trigger touches still links the graph; in a
// nesting mode the name as written, which is the key the runtime writes.
export function canonicalTargetSlot(name: string, index: SurveyIndex, options: ISurveyLintOptions, fallback: string): string {
  if (typeof name !== "string" || !name) return fallback;
  const ref = classifyTargetName(name, index, options, "dataPath");
  if (ref.status !== "resolved" || ref.unknownSegmentIndex !== undefined || !ref.resolvedTo || !ref.resolvedTo.name) {
    return isNameScopeMode(index) ? name.toLowerCase() : fallback;
  }
  return getCycleSlot(ref.resolvedTo, index);
}
