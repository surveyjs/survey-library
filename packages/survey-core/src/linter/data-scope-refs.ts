import { findNameByPath } from "survey-core";
import {
  DataScopeRecord, ElementRecord, equalsCI, getEffectiveType, ParsedRef, ParsedRefSegment, SegmentLevel, SurveyIndex,
} from "./symbols";
import { getDataKey, getItemFields, getRowFields, getTotalFields, isValueQuestion, stripCommentSuffix,
  stripTotalsSuffix } from "./record-fields";
import { findContainerOfScope, getContainerNestingKind, getDataContainer, getOuterScopes, getOwnerDataScope,
  getWrittenValueName, isInsideRecordScope } from "./data-nesting";
import { SurveyLintHintReasons } from "./reasons";
import { ILintResolvedSettings } from "./lint-settings";
import { RefSuggestion, suggestForSegments } from "./name-fixer";
import { isMatrixDropdown } from "./metadata";

// How a reference resolves inside the objects of nested data (docs/design-survey-nested-data.md): a nesting
// container's object, a record's object, and the paths below the question found there. classifyRefCore in
// expression-utils.ts runs these steps in the runtime's order; the steps and the sub-path checks call each other,
// so they live together, with the segment helpers they share (findDottedName, foldRootSegments, markUnknownSegment,
// setSuggestion), which expression-utils.ts imports back.

// Element, row, column and item names may contain dots ("address.city"), so a name is found
// through the runtime's own walk over the segments, longest name first - the order the survey
// resolves a root name in. The order a container uses only decides between two names that both
// exist; whether a name is found does not depend on it. Answers the index of the last segment
// the found name spans, or -1.
export function findDottedName(segments: Array<ParsedRefSegment>, start: number,
  isKnown: (name: string) => boolean): number {
  return findNameByPath(segments, start, true, isKnown);
}

// The dotted name segments 0..end spell.
export function joinSegments(segments: Array<ParsedRefSegment>, end: number): string {
  return segments.slice(0, end + 1).map(seg => seg.name).join(".");
}

export function setSuggestion(ref: ParsedRef, suggestion: RefSuggestion | undefined): void {
  ref.suggestion = suggestion ? suggestion.names[0] : undefined;
  ref.suggestionEnd = suggestion ? suggestion.end : undefined;
}

// A nesting mode: the one question of that name outside the records (no name from outside reaches into a record).
// Several give none: which one was meant is a guess.
export function getOnlyQuestionNamed(name: string, index: SurveyIndex): ElementRecord | undefined {
  const questions = index.flatNames.get(name).filter(record => record.kind === "question" && isValueQuestion(record));
  return questions.length === 1 ? questions[0] : undefined;
}

// A question's data path from the survey data; undefined inside a record, where it starts at the record.
export function getSurveyDataPath(record: ElementRecord): Array<string> | undefined {
  const scope = record.dataScope;
  if (!scope || isInsideRecordScope(scope)) return undefined;
  return scope.path.concat([getDataKey(record)]);
}

// The objects of the survey data a site reads a bare name in, innermost first, ending with the survey data: a
// record is skipped (its own keys are reached through {panel.x} / {row.x}), and so are the objects inside it.
export function getSiteSurveyScopes(site: { owner?: ElementRecord }, index: SurveyIndex): Array<DataScopeRecord> {
  return getOuterScopes(getOwnerDataScope(site.owner, index), index).filter(scope => !isInsideRecordScope(scope));
}

// A nesting mode: the question an unknown reference was meant to name, by the longest run of its first segments
// that names one, and what follows that run inside the reference's root segment (a -Comment or a -total key).
export function findScopedTarget(ref: ParsedRef, index: SurveyIndex, namePath: boolean):
  { target: ElementRecord, end: number, written: string, suffix: string } | undefined {
  for (let end = ref.segments.length - 1; end >= 0; end--) {
    const written = joinSegments(ref.segments, end);
    const target = getOnlyQuestionNamed(written, index);
    if (!!target) return { target: target, end: end, written: written, suffix: "" };
  }
  if (namePath) return undefined;
  const root = ref.segments[0].name;
  const bases = [stripCommentSuffix(root, index.settings), stripTotalsSuffix(root, index.settings)];
  for (let i = 0; i < bases.length; i++) {
    const target = bases[i] !== undefined ? getOnlyQuestionNamed(bases[i], index) : undefined;
    if (!!target) return { target: target, end: 0, written: root, suffix: root.substring(bases[i].length) };
  }
  return undefined;
}

// {mdyn[0].col}, {pd[0].q}: a field of one record, and below a nesting panel's object the path inside it
// ({pd[0].address.street}). resolvedTo stays the dynamic panel or the matrix.
function validateRecordFieldPath(ref: ParsedRef, record: ElementRecord, level: SegmentLevel,
  lintSettings: ILintResolvedSettings): void {
  const fields = getItemFields(record);
  let field: ElementRecord;
  let fieldName = "";
  const end = findDottedName(ref.segments, 1, name => {
    field = fields.get(name).filter(rec => rec.kind === "dataObject")[0] || fields.first(name);
    fieldName = name;
    return !!field;
  });
  if (end < 0) {
    markUnknownSegment(ref, 1, fields.names(), level);
    return;
  }
  // the path is checked on a copy: resolvedTo stays the dynamic panel or the matrix (getSubPathRecord)
  const inner: ParsedRef = { raw: ref.raw, segments: ref.segments, status: ref.status };
  const unknown = resolveInRecordObject(inner, end + 1, fields.get(fieldName), lintSettings);
  if (!!unknown) markUnknownSegment(ref, unknown.index, [], unknown.level || "field", unknown.suggestion);
}

// An unknown segment of a path inside a record's object: its index, its typo suggestion and, for a
// segment below a question found in the object, what it was meant to name there.
export interface RecordObjectUnknown {
  index: number;
  suggestion: RefSuggestion | undefined;
  level?: SegmentLevel;
}

// fields: a record's fields on one key, where objects whose keys differ in letter case only are one object to the
// runtime. A path into a nesting panel's object ("dataObject") never falls back to the record.
export function resolveInRecordObject(ref: ParsedRef, start: number, fields: Array<ElementRecord>,
  lintSettings: ILintResolvedSettings): RecordObjectUnknown | undefined {
  const objects = fields.filter(field => field.kind === "dataObject").map(field => field.objectScope);
  if (objects.length === 0 || start >= ref.segments.length) return undefined;
  return resolveInRecordObjects(ref, start, objects, lintSettings);
}

// The steps of the runtime's order inside the objects on one key (PanelDataScopeValueGetterContext), shared by
// resolveInRecordObjects, resolveInDataScope and getRecordObjectPathRecord. A step looks a name up from segment start
// on, longest name first, in every object on the key: the runtime merges objects whose keys differ in letter case
// only.

// Only the keys of the containers whose own keys answer (resolveInDataScope); unset, every key answers.
type IsOwnRecord = (record: ElementRecord) => boolean;

// owners: the containers whose own keys answer; unset, every container on the key.
function getOwnFilter(owners: Array<ElementRecord> | undefined): IsOwnRecord | undefined {
  return !!owners ? record => owners.indexOf(getDataContainer(record)) > -1 : undefined;
}

// The question the name names, and the last segment the name spans. valued: a question that stores a value, else a
// display-only one (html, image).
function findQuestionStep(segments: Array<ParsedRefSegment>, start: number, scopes: Array<DataScopeRecord>, valued: boolean,
  isOwn?: IsOwnRecord): { end: number, question: ElementRecord } | undefined {
  let question: ElementRecord;
  const end = findDottedName(segments, start, name => {
    question = undefined;
    scopes.some(scope => !!(question = scope.questions.get(name).filter(rec => isValueQuestion(rec) === valued && (!isOwn || isOwn(rec)))[0]));
    return !!question;
  });
  return end > -1 ? { end: end, question: question } : undefined;
}

// The objects the key names, merged across the objects on one key, and the last segment the key spans.
function findChildrenStep(segments: Array<ParsedRefSegment>, start: number, scopes: Array<DataScopeRecord>,
  isOwn?: IsOwnRecord): { end: number, children: Array<DataScopeRecord> } | undefined {
  let children: Array<DataScopeRecord> = [];
  const end = findDottedName(segments, start, name => {
    children = [];
    scopes.forEach(scope => children.push(...scope.children.get(name).filter(child => !isOwn || child.containers.some(isOwn))));
    return children.length > 0;
  });
  return end > -1 ? { end: end, children: children } : undefined;
}

// The matrix whose totals key the name is: only a matrix with rows of columns writes one. No isOwn: only a path
// from the survey data reaches a totals key, and it has no owners.
function findTotalsMatrix(name: string, scopes: Array<DataScopeRecord>, lintSettings: ILintResolvedSettings): ElementRecord | undefined {
  const base = stripTotalsSuffix(name, lintSettings);
  if (base === undefined) return undefined;
  let matrix: ElementRecord;
  scopes.some(scope => !!(matrix = scope.questions.get(base).filter(rec => isMatrixWithTotals(rec))[0]));
  return matrix;
}

// Whether the name is the comment key of a question in the objects.
function hasCommentKey(name: string, scopes: Array<DataScopeRecord>, lintSettings: ILintResolvedSettings,
  isOwn?: IsOwnRecord): boolean {
  const base = stripCommentSuffix(name, lintSettings);
  return base !== undefined && scopes.some(scope => scope.questions.get(base).some(rec => !isOwn || isOwn(rec)));
}

// The runtime's order: a question by value name, an object by key, a display-only question, a totals key, a comment.
function resolveInRecordObjects(ref: ParsedRef, start: number, objects: Array<DataScopeRecord>,
  lintSettings: ILintResolvedSettings): RecordObjectUnknown | undefined {
  const segments = ref.segments;
  const valued = findQuestionStep(segments, start, objects, true);
  if (!!valued) return resolveRecordObjectQuestion(ref, valued.end, valued.question, lintSettings);
  const child = findChildrenStep(segments, start, objects);
  if (!!child) {
    ref.resolvedTo = child.children[0].valueRecord;
    return child.end < segments.length - 1 ? resolveInRecordObjects(ref, child.end + 1, child.children, lintSettings) : undefined;
  }
  // a display-only question (html, image) stores nothing: a container key answers before it
  const display = findQuestionStep(segments, start, objects, false);
  if (!!display) return resolveRecordObjectQuestion(ref, display.end, display.question, lintSettings);
  // the runtime stores a matrix's total row in the object once a cell of the matrix changes, and reads it
  // as raw data of the object: resolvedTo stays unset, nothing types a total
  const matrix = findTotalsMatrix(segments[start].name, objects, lintSettings);
  if (!!matrix) {
    ref.resolvedTo = undefined;
    const totals = getTotalFields(matrix);
    if (segments.length > start + 1 && !!totals && isUnknownName(ref, start + 1, totals)) {
      return { index: start + 1, suggestion: suggestForSegments(segments, start + 1, totals.names(), 1), level: "column" };
    }
    return undefined;
  }
  if (segments.length === start + 1 && hasCommentKey(segments[start].name, objects, lintSettings)) {
    ref.resolvedTo = undefined;
    ref.resolvedKind = "comment";
    return undefined;
  }
  let names: Array<string> = [];
  objects.forEach(obj => names = names.concat(getDataScopeNames(obj)));
  return { index: start, suggestion: suggestForSegments(segments, start, names, 1) };
}

// A question found inside a record's object at segment end: the segments after it are its sub-path,
// checked as for a question of the survey data ({address.mt.nope}) on the segments from the question on.
function resolveRecordObjectQuestion(ref: ParsedRef, end: number, question: ElementRecord,
  lintSettings: ILintResolvedSettings): RecordObjectUnknown | undefined {
  ref.resolvedTo = question;
  if (end >= ref.segments.length - 1) return undefined;
  const sub: ParsedRef = { raw: ref.raw, segments: ref.segments.slice(end), status: "resolved" };
  validateElementSubPath(sub, question, lintSettings);
  if (sub.unknownSegmentIndex === undefined) return undefined;
  const suggestion = sub.suggestion !== undefined ? { names: [sub.suggestion], end: end + sub.suggestionEnd } : undefined;
  return { index: end + sub.unknownSegmentIndex, suggestion: suggestion, level: sub.unknownSegmentLevel };
}

// The segment at index does not name anything inside the container the segment before it
// resolved to; level is what it was meant to name there. Candidates are the names that
// container does hold, for the typo suggestion, unless the caller has the suggestion already.
export function markUnknownSegment(ref: ParsedRef, index: number, candidates: Array<string>,
  level: SegmentLevel, suggestion?: RefSuggestion): void {
  ref.status = "unknown";
  ref.unknownSegmentIndex = index;
  ref.unknownSegmentLevel = level;
  setSuggestion(ref, suggestion || suggestForSegments(ref.segments, index, candidates, 1));
}

// The segments from start name nothing the container holds, not even joined into a dotted
// name. The segments stay as written: a found dotted name is not collapsed into one.
export function isUnknownName(ref: ParsedRef, start: number, map: { has(name: string): boolean }): boolean {
  return findDottedName(ref.segments, start, name => map.has(name)) < 0;
}

// An object value several questions share holds the keys of all of them: a key is a multiple-text
// item or a matrix row of one of them, and below a matrixdropdown row come the columns of the
// matrixdropdowns listing that row.
function validateMergedObjectPath(ref: ParsedRef, record: ElementRecord, type: string): void {
  const merged = record.mergedObject;
  let key = "";
  const keyEnd = findDottedName(ref.segments, 1, name => {
    key = name;
    return merged.keys.some(k => equalsCI(k, name));
  });
  if (keyEnd < 0) {
    markUnknownSegment(ref, 1, merged.keys, type === "multipletext" ? "item" : "row");
    return;
  }
  const columnStart = keyEnd + 1;
  const fields = getRowFields(record, key);
  if (ref.segments.length > columnStart && !!fields && isUnknownName(ref, columnStart, fields)) {
    markUnknownSegment(ref, columnStart, fields.names(), "column");
  }
}

export function validateElementSubPath(ref: ParsedRef, record: ElementRecord, lintSettings: ILintResolvedSettings): void {
  if (ref.segments.length < 2) return;
  const type = getEffectiveType(record);
  if (record.mergedObject) {
    validateMergedObjectPath(ref, record, type);
    return;
  }
  if (type === "multipletext" && record.multipleTextItems) {
    if (isUnknownName(ref, 1, record.multipleTextItems)) {
      markUnknownSegment(ref, 1, record.multipleTextItems.names(), "item");
    }
    return;
  }
  if ((type === "matrix" || type === "matrixdropdown") && Array.isArray(record.matrixRowValues)) {
    const rowNames = record.matrixRowValues.map(v => String(v));
    const rowEnd = findDottedName(ref.segments, 1, name => rowNames.some(row => equalsCI(row, name)));
    if (rowEnd < 0) {
      markUnknownSegment(ref, 1, rowNames, "row");
      return;
    }
    const columnStart = rowEnd + 1;
    const fields = getItemFields(record);
    if (type === "matrixdropdown" && ref.segments.length > columnStart && fields) {
      if (isUnknownName(ref, columnStart, fields)) {
        markUnknownSegment(ref, columnStart, fields.names(), "column");
      }
    }
    return;
  }
  if (type === "matrixdynamic" && record.matrixColumns) {
    // {mdyn[0].col} - the index is attached to the root segment
    if (ref.segments[0].index === undefined) return;
    validateRecordFieldPath(ref, record, "column", lintSettings);
    return;
  }
  if (type === "paneldynamic" && record.templateNames) {
    if (ref.segments[0].index === undefined) return;
    validateRecordFieldPath(ref, record, "templateQuestion", lintSettings);
    return;
  }
  if (record.componentFieldNames && record.componentFieldNames.size > 0) {
    if (isUnknownName(ref, 1, record.componentFieldNames)) {
      markUnknownSegment(ref, 1, record.componentFieldNames.names(), "field");
    }
    return;
  }
  // every other type (custom/unknown, expression, checkbox indexes, ...): stay lenient
}

// Segments 0..last become the one dotted root name they spell, at the position they span and
// with the index the last of them carries.
export function foldRootSegments(ref: ParsedRef, last: number, name: string): void {
  const end = ref.segments[last];
  const root: ParsedRefSegment = { name: name };
  if (end.index !== undefined) root.index = end.index;
  if (ref.segments[0].from !== undefined) {
    root.from = ref.segments[0].from;
    root.to = end.to;
  }
  ref.segments = [root].concat(ref.segments.slice(last + 1));
}

// Nested data: the names one object answers from segment start on, longest name first in each stage, in the
// runtime's order (PanelDataScopeValueGetterContext). scopes are the objects on one key: the runtime merges objects
// whose keys differ in letter case only. A path never falls back to an outer object.
// flags.childrenOnly: the survey data, whose questions the root stages answer. flags.fromRoot: the runtime's scope
// context has no totals step, so only a path from the survey data reaches a matrix total ({address.m-total.c}).
// flags.owners: the containers whose own keys answer, when containers on one key share the objects: a site's scope
// context holds its own container only (PanelDataScope.getValueGetterContext), and a key inside it the containers
// that container holds. Unset, every container on the key answers, as a path from outside merges them.
export function resolveInDataScope(ref: ParsedRef, start: number, scopes: Array<DataScopeRecord>, index: SurveyIndex,
  flags: { childrenOnly?: boolean, fromRoot?: boolean, owners?: Array<ElementRecord> }): boolean {
  const segments = ref.segments;
  const isOwn = getOwnFilter(flags.owners);
  const fold = (end: number) => foldRootSegments(ref, end, joinSegments(segments, end));
  const resolveQuestion = (step: { end: number, question: ElementRecord } | undefined): boolean => {
    if (!step) return false;
    fold(step.end);
    ref.status = "resolved";
    ref.resolvedTo = step.question;
    ref.resolvedKind = "element";
    validateElementSubPath(ref, step.question, index.settings);
    return true;
  };
  if (!flags.childrenOnly && resolveQuestion(findQuestionStep(segments, start, scopes, true, isOwn))) return true;
  // the runtime matches container keys ignoring case, and merges the objects of keys that differ in case
  const child = findChildrenStep(segments, start, scopes, isOwn);
  if (!!child) {
    const children = child.children;
    if (child.end === segments.length - 1) {
      fold(child.end);
      ref.status = "resolved";
      ref.resolvedTo = children[0].valueRecord;
      ref.resolvedKind = "element";
      return true;
    }
    let innerOwners: Array<ElementRecord>;
    if (!!isOwn) {
      innerOwners = [];
      children.forEach(inner => innerOwners.push(...inner.containers.filter(isOwn)));
    }
    if (resolveInDataScope(ref, child.end + 1, children, index, { fromRoot: flags.fromRoot, owners: innerOwners })) return true;
    fold(child.end);
    ref.resolvedTo = children[0].valueRecord;
    let names: Array<string> = [];
    children.forEach(inner => names = names.concat(getDataScopeNames(inner, innerOwners)));
    markUnknownSegment(ref, 1, names, "field");
    return true;
  }
  if (flags.childrenOnly) return false;
  // a display-only question (html, image) stores nothing: a container key answers before it
  if (resolveQuestion(findQuestionStep(segments, start, scopes, false, isOwn))) return true;
  if (flags.fromRoot && resolveTotalsInDataScope(ref, start, scopes, index)) return true;
  if (segments.length !== start + 1) return false;
  if (hasCommentKey(segments[start].name, scopes, index.settings, isOwn)) {
    fold(start);
    ref.status = "resolved";
    ref.resolvedKind = "comment";
    return true;
  }
  return false;
}

// owners: only the keys these containers hold (resolveInDataScope)
function getDataScopeNames(scope: DataScopeRecord, owners?: Array<ElementRecord>): Array<string> {
  const isOwn = getOwnFilter(owners);
  if (!isOwn) return scope.questions.names().concat(scope.children.names());
  return scope.questions.names().filter(name => scope.questions.get(name).some(isOwn))
    .concat(scope.children.names().filter(name => scope.children.get(name).some(child => child.containers.some(isOwn))));
}

// Only a matrix with rows of columns writes a totals key.
export function isMatrixWithTotals(record: ElementRecord): boolean {
  return isMatrixDropdown(getEffectiveType(record));
}

// A matrix's totals key inside a container's object ({address.m-total.c}): only a matrix writes one.
function resolveTotalsInDataScope(ref: ParsedRef, start: number, scopes: Array<DataScopeRecord>, index: SurveyIndex): boolean {
  const record = findTotalsMatrix(ref.segments[start].name, scopes, index.settings);
  if (!record) return false;
  foldRootSegments(ref, start, joinSegments(ref.segments, start));
  ref.status = "resolved";
  ref.resolvedTo = record;
  ref.resolvedKind = "element";
  const totals = getTotalFields(record);
  if (ref.segments.length > 1 && !!totals && isUnknownName(ref, 1, totals)) {
    markUnknownSegment(ref, 1, totals.names(), "column");
  }
  return true;
}

// An expression inside a nesting container reads its own object first, then the outer ones; the
// survey data comes last, through the root stages. Inside a record the objects up to the record answer
// ({street} inside a dynamic panel's nesting panel); the record itself is reached through {panel.x} /
// {row.x}, and the search goes on in the objects around the dynamic panel or the matrix. Each object answers
// with the keys of the site's own container only: another container on the same key is reached by the path.
export function resolveInSiteDataScopes(ref: ParsedRef, site: { owner?: ElementRecord }, index: SurveyIndex): boolean {
  // the objects only: the survey data comes last, through the root stages
  return getOuterScopes(getOwnerDataScope(site.owner, index), index).some(scope => {
    if (scope.kind !== "object") return false;
    const container = findContainerOfScope(site.owner, scope);
    return resolveInDataScope(ref, 0, [scope], index, { owners: !!container ? [container] : undefined });
  });
}

// A multiple text item's expressions run in the survey data (walkMultipleTextItems), so a key of the objects
// around its question is read there by its data path: {address.z} for {z}. Inside a record that path would need
// the record's index, so there is none.
export function getItemDataPath(root: string, owner: ElementRecord | undefined, index: SurveyIndex): string | undefined {
  if (!owner || owner.kind !== "multipletextitem") return undefined;
  const scopes = getOuterScopes(getOwnerDataScope(owner.parent, index), index);
  if (scopes.some(scope => scope.kind === "record")) return undefined;
  let res: string;
  scopes.some(scope => {
    if (scope.kind !== "object") return false;
    const question = scope.questions.get(root)[0];
    const child = scope.children.get(root)[0];
    const key = !!question ? getDataKey(question) : (!!child ? child.key : "");
    if (!!key) res = scope.path.concat([key]).join(".");
    return !!key;
  });
  return res;
}

// The hint for a name that is a valueName of a panel or a page that stores nothing under it: with
// "dataNesting": "none" no container nests.
export function setNonNestingHint(ref: ParsedRef, root: string, index: SurveyIndex): void {
  if (index.dataNesting !== "none" || !!ref.scopeHint) return;
  // the walker takes a blank valueName for none (getContainerValueNameKey)
  const container = index.containers.find(cnt => {
    if (!getContainerNestingKind(cnt) || !cnt.record) return false;
    const valueName = getWrittenValueName(cnt.record.json);
    return valueName.trim() !== "" && equalsCI(valueName, root);
  });
  if (!container) return;
  ref.scopeHint = "\"" + root + "\" is the valueName of " + container.record.type + " \"" + container.record.name +
    "\", which stores no object: the survey's dataNesting is \"none\".";
  ref.hintReason = SurveyLintHintReasons.containerKeyNotNesting;
  ref.hintName = root;
}

// {pd[0].address.street}, {mdyn[0].home.street2}: the question a path into a nesting panel's object inside one
// record lands on. It steps through the object as resolveInRecordObjects does: dotted names longest first, objects
// whose keys differ in letter case only merged, a question before an object. An index inside the object, or a
// sub-path of the question found, is not modelled.
export function getRecordObjectPathRecord(record: ElementRecord, segments: Array<ParsedRefSegment>): ElementRecord | undefined {
  if (segments[0].index === undefined || segments.slice(1).some(seg => seg.index !== undefined)) return undefined;
  const fields = getItemFields(record);
  let objects: Array<DataScopeRecord> = [];
  let end = findDottedName(segments, 1, name => {
    objects = fields.get(name).filter(rec => rec.kind === "dataObject").map(rec => rec.objectScope);
    return objects.length > 0;
  });
  const last = segments.length - 1;
  while(end > -1 && end < last) {
    const valued = findQuestionStep(segments, end + 1, objects, true);
    if (!!valued) return valued.end === last ? valued.question : undefined;
    const child = findChildrenStep(segments, end + 1, objects);
    if (!child) return undefined;
    end = child.end;
    objects = child.children;
  }
  return undefined;
}
