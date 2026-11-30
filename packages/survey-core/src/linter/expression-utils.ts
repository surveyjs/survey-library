import { ArrayOperand, BinaryOperand, ConditionsParser, Const, findNameByPath, FunctionFactory, FunctionOperand, getBuiltInVariableNames, getNameOfSuffixedKey, IExpressionError, IQuestionValueTypeInfo, isReturnColumnParam, Operand, parseValuePath, UnaryOperand, Variable } from "survey-core";
import { FUNCTION_NAME_ARGS, FunctionArgDef } from "./catalog";
import { ISurveyLintOptions, LintReproductionStep } from "./types";
import { SurveyLintHintReasons, SurveyLintReasons } from "./reasons";
import { ILintResolvedSettings } from "./lint-settings";
import { closestMatch } from "./levenshtein";
import {
  DataScopeRecord, ElementRecord, ExpressionSite, getEffectiveType, NameRef, ParsedRef, ParsedRefSegment, ScopeFrame,
  ScopeFrameArrayItem, ScopeFrameComposite, ScopeFrameItemValue, ScopeFrameMatrixRow, ScopeFramePanelDynamic,
  SegmentLevel, SurveyIndex, CIMap, CIMultiMap, TriggerRecord,
  ITEM_FIELD_TYPE, SCOPE_INDEX_VARIABLE_TYPE, SCOPE_ROW_VALUE_TYPE,
} from "./symbols";
import { getDataKey, getFrameItemFields, getFrameNames, getItemFields, getRowFields, getTotalFields, isOwnField } from "./record-fields";
import { findContainerOfScope, getContainerNestingKind, getDataContainer, getNestedScope, getOuterScopes, getOwnerDataScope,
  isInNestedObject, isInsideRecordScope } from "./data-nesting";
import { findFromNameScope, getNamePathFrom, getNameScopeLabel, getOwnerNameScope, isNameScopeMode } from "./name-scopes";
import { findDefinitionFieldByKey, getDefinitionFieldPaths, isUnknownDefinitionPath } from "./definition-variables";
import { isMatrixDropdown } from "./metadata";

export interface ParseOutcome {
  ast?: Operand;
  error?: { at?: number, message?: string };
}

export function parseExpressionText(text: string): ParseOutcome {
  const parser = new ConditionsParser();
  const ast = parser.parseExpression(text);
  if (ast) return { ast: ast };
  const err = parser.error;
  if (err) return { error: { at: err.at, message: err.code } };
  return { error: { message: "The expression cannot be parsed." } };
}

// An inArray filter written as an operand ("sumInArray({m}, 'a', {b} > 0)") sits in the AST of the
// expression that holds the call, yet the runtime runs it per item, in the item's scope - so it is
// no part of that expression. "site": the filter got a site of its own, which analyses all of it.
// "unknownItems": the array's items are unknown, so whatever in it depends on them is not analysed.
// Keyed by the operand, so every walk over the AST meets the mark, an iif() sub-site's included.
// The marks are set in a pass after the walk (addInArrayConditionSites), so nothing that runs
// before it may memoize what collectOperands returns (site.refs, functionArgRefs, subSites):
// the cached list would hold the filter's names as the parent's.
type ItemFilterKind = "site" | "unknownItems";
const itemFilterOperands = new WeakMap<Operand, ItemFilterKind>();

function collectAllOperands(ast: Operand): Array<Operand> {
  const list: Array<Operand> = [];
  ast.addOperandsToList(list);
  return list;
}

// The operands of an expression, without the subtrees of its inArray filters (see
// itemFilterOperands). keepUnknownItemFilters keeps a filter whose items are unknown, for the
// checks that do not depend on the items.
export function collectOperands(ast: Operand, keepUnknownItemFilters?: boolean): Array<Operand> {
  const list = collectAllOperands(ast);
  let skipped: Set<Operand> | undefined;
  list.forEach(op => {
    const kind = itemFilterOperands.get(op);
    if (!kind || (keepUnknownItemFilters && kind === "unknownItems")) return;
    if (!!skipped && skipped.has(op)) return;
    if (!skipped) skipped = new Set<Operand>();
    collectAllOperands(op).forEach(item => skipped.add(item));
  });
  return !!skipped ? list.filter(op => !skipped.has(op)) : list;
}

export function getVariableOperands(ast: Operand): Array<Variable> {
  return collectOperands(ast).filter((op): op is Variable => op instanceof Variable);
}

export function getFunctionOperands(ast: Operand, keepUnknownItemFilters?: boolean): Array<FunctionOperand> {
  return collectOperands(ast, keepUnknownItemFilters)
    .filter((op): op is FunctionOperand => op instanceof FunctionOperand);
}

// A value known at lint time. Boxed, so that a value of null or false is still a value.
export interface ConstValue {
  value: any;
}

export type OperatorSet = { [op: string]: boolean };

// The operator vocabulary, declared once: several rules and the satisfiability reasoning
// classify the same operators, and a set written twice is a set that drifts.
export const EQUALITY_OPERATORS: OperatorSet = { equal: true, notequal: true };
export const ORDERING_OPERATORS: OperatorSet = {
  greater: true, greaterorequal: true, less: true, lessorequal: true,
};
export const ARITHMETIC_OPERATORS: OperatorSet = {
  plus: true, minus: true, mul: true, div: true, mod: true, power: true,
};
// what a pair of bounds decides: an ordering comparison, plus "equal" asking for one point
// inside them. "notequal" is left out - a range holds more than one value, so it is always
// satisfiable.
export const RANGE_OPERATORS: OperatorSet = { ...ORDERING_OPERATORS, equal: true };

// The runtime resolver owns reference-path parsing (including how "[n]" indexes are
// read through Helpers.getNumber), so delegate instead of reimplementing it.
export function splitRefSegments(name: string): Array<ParsedRefSegment> {
  return parseValuePath(name);
}

// Element, row, column and item names may contain dots ("address.city"), so a name is found
// through the runtime's own walk over the segments, longest name first - the order the survey
// resolves a root name in. The order a container uses only decides between two names that both
// exist; whether a name is found does not depend on it. Answers the index of the last segment
// the found name spans, or -1.
function findDottedName(segments: Array<ParsedRefSegment>, start: number,
  isKnown: (name: string) => boolean): number {
  return findNameByPath(segments, start, true, isKnown);
}

// The dotted name segments 0..end spell.
function joinSegments(segments: Array<ParsedRefSegment>, end: number): string {
  return segments.slice(0, end + 1).map(seg => seg.name).join(".");
}

function findFrame<T extends ScopeFrame>(scope: Array<ScopeFrame>, kind: T["kind"]): T | undefined {
  for (let i = scope.length - 1; i >= 0; i--) {
    if (scope[i].kind === kind) return <T>scope[i];
  }
  return undefined;
}

function getStaticPanelAncestor(owner: ElementRecord): ElementRecord | undefined {
  // a multiple text item's expressions run in the survey data, outside every panel (walkMultipleTextItems)
  if (!!owner && owner.kind === "multipletextitem") return undefined;
  let current = owner ? owner.parent : undefined;
  while(current) {
    if (current.kind === "panel") return current;
    current = current.parent;
  }
  return undefined;
}

// Names, not values: element names and scope prefixes are matched case-insensitively by
// the runtime resolver no matter what settings.comparator says, so this must NOT become
// Helpers.isTwoValueEquals - that one honours caseSensitive/trimStrings and converts
// numbers, which is right for comparing question VALUES and wrong for names.
export function equalsCI(a: string, b: string): boolean {
  return !!a && !!b && a.toLowerCase() === b.toLowerCase();
}

// The runtime stores a question's comment under name + settings.commentSuffix and
// exposes that key next to the value - in the survey data, in a matrix row and in a
// dynamic-panel value alike. Returns the base name, or undefined when the suffix is absent.
// Matched case-insensitively, the way an expression resolves a name.
export function stripCommentSuffix(name: string, lintSettings: ILintResolvedSettings): string | undefined {
  return getNameOfSuffixedKey(name, lintSettings.commentSuffix, true);
}

// Whether a name is the comment key of an element of a row/panel object. The comment lives next
// to a question's or column's value; an item field a checkbox or an image map keeps in the object
// of a selected item has none (a choice comment is that object's "comment").
export function isCommentKeyOf(name: string, map: CIMultiMap<ElementRecord>, lintSettings: ILintResolvedSettings): boolean {
  const base = stripCommentSuffix(name, lintSettings);
  return base !== undefined && map.get(base).some(record => record.type !== ITEM_FIELD_TYPE);
}

// A matrix writes its total row next to its value under getValueName() +
// settings.matrix.totalsSuffix (onTotalValueChanged). Returns the base name, or undefined when
// the suffix is absent. Matched case-insensitively, the way an expression resolves a name.
export function stripTotalsSuffix(name: string, lintSettings: ILintResolvedSettings): string | undefined {
  return getNameOfSuffixedKey(name, lintSettings.matrixTotalsSuffix, true);
}

// The element of a row/panel object a totals key names ({panel.matrix1-total.col1}). The record
// accepts that key for any element of it (isRecordKeyOfType), so a data key needs no more; only a
// matrix ever writes it, so an expression passes owns to require one. Undefined for a name that
// is no totals key.
export function findTotalsKeyBase(name: string, map: CIMultiMap<ElementRecord>, lintSettings: ILintResolvedSettings,
  owns: (record: ElementRecord) => boolean = record => record.type !== ITEM_FIELD_TYPE): ElementRecord | undefined {
  const base = stripTotalsSuffix(name, lintSettings);
  return base === undefined ? undefined : map.get(base).find(owns);
}

// The two sources of host-variable names are a union: what the host listed by hand, and what
// the variable definition declares. Neither is more true than the other, and one host declaring
// a name twice is not a defect.
function isKnownVariable(name: string, index: SurveyIndex, options: ISurveyLintOptions): boolean {
  if (index.definitionVariables.has(name)) return true;
  return isListedVariable(name, options);
}

export function isListedVariable(name: string, options: ISurveyLintOptions): boolean {
  const vars = options.knownVariables;
  if (!Array.isArray(vars)) return false;
  return vars.some(v => typeof v === "string" && equalsCI(v, name));
}

// {users.nope}: a path below an object variable of the definition that names none of its fields. A
// variable also listed in knownVariables has a shape the host did not describe, so it is not checked.
function validateDefinitionObjectPath(ref: ParsedRef, index: SurveyIndex, options: ISurveyLintOptions): void {
  if (!isUnknownDefinitionPath(ref.segments, index) || isListedVariable(ref.segments[0].name, options)) return;
  ref.status = "unknown";
  ref.resolvedKind = undefined;
  ref.unknownSegmentIndex = 0;
  setSuggestion(ref, suggestForRef(ref, getDefinitionFieldPaths(index)));
}

// {pageno}, {locale} and the quiz counters: the survey answers these itself, so they
// carry no declaration in the JSON and must not be reported as unknown. The names come
// from the core's own table (SurveyModel's value getter), so the list cannot drift.
export function builtInVariableNames(): Array<string> {
  return getBuiltInVariableNames();
}

export function isBuiltInVariable(name: string): boolean {
  return !!name && builtInVariableNames().some(v => equalsCI(v, name));
}

// A page holds no value: the runtime answers a page name only behind the element-property
// prefix ({$page1.visible}), which never reaches the name lookup, so {page1} in an
// expression is nothing. A runtime name (nameOnly - a gotoName trigger target) does
// address a page by name.
function isRootRecordVisible(record: ElementRecord, nameOnly: boolean): boolean {
  return nameOnly || record.kind !== "page";
}

// "none": an element that answers a reference before a valueName - a question that stores a value, a panel, a
// page. A display-only question (html, image) holds no data key and answers last.
function isTopLevelNamed(record: ElementRecord): boolean {
  return record.kind !== "question" || isValueQuestion(record);
}

// "none": the root stage. A runtime name of one segment (a gotoName, a function argument: not ordered) is an element
// name first - isContainerReady('page1') names the page. Nothing nests in "none", so no container key comes between.
function findRootRecord(root: string, index: SurveyIndex, nameOnly: boolean, ordered: boolean): ElementRecord | undefined {
  // byName is a multimap: a page and a question may share a name, and only the
  // question answers an expression reference
  const named = index.byName.get(root).filter(record => isRootRecordVisible(record, nameOnly));
  if (!ordered) return named[0] || index.byValueName.first(root);
  return named.filter(record => isTopLevelNamed(record))[0] || index.byValueName.first(root) || named[0];
}

// A nesting mode: an element the survey data answers by its key, never by its name.
function isKeyedRecord(record: ElementRecord): boolean {
  return record.kind === "question" ? isValueQuestion(record) : !!getNestedScope(record);
}

// A nesting mode: the one question of that name outside the records (no name from outside reaches into a record).
// Several give none: which one was meant is a guess.
function getOnlyQuestionNamed(name: string, index: SurveyIndex): ElementRecord | undefined {
  const questions = index.flatNames.get(name).filter(record => record.kind === "question" && isValueQuestion(record));
  return questions.length === 1 ? questions[0] : undefined;
}

// A question's data path from the survey data; undefined inside a record, where it starts at the record.
function getSurveyDataPath(record: ElementRecord): Array<string> | undefined {
  const scope = record.dataScope;
  if (!scope || isInsideRecordScope(scope)) return undefined;
  return scope.path.concat([getDataKey(record)]);
}

// The objects of the survey data a site reads a bare name in, innermost first, ending with the survey data: a
// record is skipped (its own keys are reached through {panel.x} / {row.x}), and so are the objects inside it.
function getSiteSurveyScopes(site: { owner?: ElementRecord }, index: SurveyIndex): Array<DataScopeRecord> {
  return getOuterScopes(getOwnerDataScope(site.owner, index), index).filter(scope => !isInsideRecordScope(scope));
}

interface ScopedSuggestion {
  // what to write, in place of the segments 0..end of the reference
  name: string;
  end: number;
  // the name the reference was written with (a dotted one spans several segments)
  written: string;
  hint: string;
}

// A nesting mode: the question an unknown reference was meant to name, by the longest run of its first segments
// that names one, and what follows that run inside the reference's root segment (a -Comment or a -total key).
function findScopedTarget(ref: ParsedRef, index: SurveyIndex, namePath: boolean):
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

// A nesting mode: what an unknown name meant, when one question of the survey carries it, and how to write it from
// here. A data path (a reference, a setToName or a fromName) gets the variable getQuestionVariableName gives: the
// rest of the question's data path after the innermost scope around the site that still resolves to it, else its
// path from the survey data. A name property (gotoName, a function argument) gets the shortest path of names.
function getScopedSuggestion(ref: ParsedRef, site: { owner?: ElementRecord, scope: Array<ScopeFrame> }, index: SurveyIndex,
  options: ISurveyLintOptions, flags: ClassifyFlags): ScopedSuggestion | undefined {
  const found = findScopedTarget(ref, index, flags.target === "namePath");
  if (!found) return undefined;
  const { target, end, written, suffix } = found;
  if (flags.target === "namePath") {
    const path = getNamePathFrom(target, getOwnerNameScope(flags.from, index), index);
    if (equalsCI(path, written)) return undefined;
    return { name: path, end: end, written: written, hint: scopedQuestionHint(written, target, "write its path \"" + path + "\".") };
  }
  const container = getDataContainer(target);
  const path = getSurveyDataPath(target);
  if (!path) return undefined;
  const scopes = getSiteSurveyScopes(site, index);
  for (let i = 0; i < scopes.length; i++) {
    const scope = scopes[i];
    if (scope.path.length >= path.length || scope.path.some((key, k) => key !== path[k])) continue;
    const name = path.slice(scope.path.length).join(".") + suffix;
    const probe = classifyRefCore(name, site, index, options, { nameOnly: flags.nameOnly, target: flags.target, probe: true });
    if (probe.status !== "resolved" || probe.unknownSegmentIndex !== undefined) continue;
    // a -Comment key resolves to no element, a -total key to its matrix
    if (probe.resolvedTo !== target && !(suffix && probe.resolvedKind === "comment")) continue;
    if (equalsCI(name, written)) continue;
    const reached = scopes.indexOf(target.dataScope) > -1 && (!container || findContainerOfScope(site.owner, target.dataScope) === container);
    return { name: name, end: end, written: written, hint: reached
      ? "\"" + written + "\" is the name of a question whose data key is \"" + getDataKey(target) + "\" - reference it as {" + name + "}."
      : scopedQuestionHint(written, target, "reference it as {" + name + "}.") };
  }
  return undefined;
}

// A nesting mode: the hint for a name that reaches no question from here but is the name of target in another name
// scope. Of the containers sharing an object, it names the one that holds target.
function scopedQuestionHint(written: string, target: ElementRecord, howToWrite: string): string {
  const scope = target.dataScope;
  const owner = scope.kind === "survey" ? "the survey" : getNameScopeLabel(scope, getDataContainer(target));
  return "\"" + written + "\" is a question of " + owner + " - from here, " + howToWrite;
}

export interface NameCandidateFilter {
  // which indexed elements answer the name being suggested for
  accepts: (record: ElementRecord) => boolean;
  // a nesting mode, a name property (gotoName, a function argument): an element answers by its name only, so no
  // valueName joins the pool; otherwise a question with a valueName answers by that key only
  namePath?: boolean;
  // add the names that answer as data without being elements: valueNames, calculated
  // values, the host variables (options.knownVariables and the variable definition) and
  // the built-in variables
  values?: boolean;
}

// The pool a typo suggestion is drawn from. Each caller states which names would be a
// valid answer in its position - offering a question name for a page target, or a page
// name for an expression reference, would be a suggestion that cannot work.
export function nameCandidates(index: SurveyIndex, options: ISurveyLintOptions,
  filter: NameCandidateFilter): Array<string> {
  const res: Array<string> = [];
  const scoped = isNameScopeMode(index);
  const answersByName = (record: ElementRecord): boolean =>
    !scoped || !!filter.namePath || record.kind !== "question" || getDataKey(record) === record.name;
  index.byName.forEach((records, name) => {
    if (records.some(record => filter.accepts(record) && answersByName(record))) res.push(name);
  });
  if (!filter.values) return res;
  if (scoped && !!filter.namePath) {
    index.calculatedValues.forEach((_, name) => res.push(name));
    if (Array.isArray(options.knownVariables)) res.push(...options.knownVariables);
    res.push(...index.definitionVariables.names());
    res.push(...builtInVariableNames());
    return res;
  }
  index.byValueName.forEach((_, name) => res.push(name));
  index.rootScope.children.forEach((_, name) => res.push(name));
  index.calculatedValues.forEach((_, name) => res.push(name));
  if (Array.isArray(options.knownVariables)) res.push(...options.knownVariables);
  res.push(...index.definitionVariables.names());
  res.push(...builtInVariableNames());
  return res;
}

// The reference with segments start..end respelled. A reference and a trigger target both name a
// container and something inside it, so the suggestion replaces the names of those segments only,
// and all around them - an index, a postfix, the segments before and after - stays as the author
// wrote it. Nothing to respell, a segment without a position, or a spelling that changes nothing
// answers undefined, which is no repair.
export function respellRef(ref: ParsedRef, start: number, end: number,
  suggestion: string): string | undefined {
  const raw = ref.raw;
  const first = ref.segments[start];
  const last = ref.segments[end];
  if (!raw || !suggestion || !first || !last || first.from === undefined || last.to === undefined) {
    return undefined;
  }
  const res = raw.substring(0, first.from) + suggestion + raw.substring(last.to);
  return res === raw ? undefined : res;
}

// A typo suggestion and the last segment it replaces.
export interface RefSuggestion {
  name: string;
  end: number;
}

// The name closest to what the segments from start tried to address. A typo inside a dotted name
// ({address.cty}) is closest to the full registered name, so the longest run of segments is tried
// first, through the same walk that resolves the names.
export function suggestForSegments(segments: Array<ParsedRefSegment>, start: number,
  pool: Array<string>): RefSuggestion | undefined {
  let name: string;
  const end = findDottedName(segments, start, joined => {
    name = closestMatch(joined, pool);
    return !!name;
  });
  return end > -1 ? { name: name, end: end } : undefined;
}

export function suggestForRef(ref: ParsedRef, pool: Array<string>): RefSuggestion | undefined {
  return suggestForSegments(ref.segments, 0, pool);
}

// Whether a suggestion spells the segments it replaces as written. In a nesting mode the name as written may be in
// the pool and still reach nothing from here, so the caller drops such a suggestion.
export function isSuggestionAsWritten(ref: ParsedRef, suggestion: RefSuggestion): boolean {
  return equalsCI(suggestion.name, joinSegments(ref.segments, suggestion.end));
}

function setSuggestion(ref: ParsedRef, suggestion: RefSuggestion | undefined): void {
  ref.suggestion = suggestion ? suggestion.name : undefined;
  ref.suggestionEnd = suggestion ? suggestion.end : undefined;
}

// What a scope prefix made of the reference: "handled" means the root was one and "ref" is
// the answer; otherwise the inactive-scope fields say whether it looked like one.
interface ScopeResolution {
  handled: boolean;
  ref?: ParsedRef;
  // set when the root word looks like a scope prefix but the scope is not active
  inactiveHint?: string;
  inactiveHintReason?: string;
  inactiveHintName?: string;
}

const NOT_A_SCOPE: ScopeResolution = { handled: false };

// The text is what the English message shows; the reason is what a host localizes on.
function inactiveScope(reason: string, name: string, text: string): ScopeResolution {
  return { handled: false, inactiveHint: text, inactiveHintReason: reason, inactiveHintName: name };
}

// A row or panel variable inside an inArray filter: the filter runs against the item and then
// the survey, wherever the call sits, so the item's own fields are read by their bare names.
function inFilterScope(name: string, isPrefix: boolean): ScopeResolution {
  return inactiveScope(SurveyLintHintReasons.inArrayFilterScope, name, isPrefix
    ? "An inArray filter runs against the item and then the survey: write a field of the item without \"" + name + ".\"."
    : "\"" + name + "\" is not available inside an inArray filter, which runs against the item and then the survey.");
}

function scopedResolved(ref: ParsedRef, prefix: string): ParsedRef {
  ref.status = "scoped-resolved";
  ref.resolvedKind = "scope";
  ref.scopePrefix = prefix;
  return ref;
}

// suggestion: the typo suggestion, when the caller has it already; else it is drawn from candidates
function scopedUnknown(ref: ParsedRef, prefix: string, segmentIndex: number, candidates: Array<string>,
  suggestion?: RefSuggestion): ParsedRef {
  ref.status = "scoped-unknown";
  ref.scopePrefix = prefix;
  ref.unknownSegmentIndex = segmentIndex;
  setSuggestion(ref, suggestion || suggestForSegments(ref.segments, segmentIndex, candidates));
  return ref;
}

function validateInnerName(ref: ParsedRef, prefix: string, map: CIMultiMap<ElementRecord>,
  lintSettings: ILintResolvedSettings, withTotals: boolean): ParsedRef {
  if (ref.segments.length < 2) return scopedResolved(ref, prefix);
  // inner names may contain dots too ({row.col.a} for a column named "col.a")
  let record: ElementRecord | undefined;
  let recordName = "";
  const found = findDottedName(ref.segments, 1, name => {
    record = map.first(name);
    recordName = name;
    return !!record;
  });
  if (found > -1) {
    scopedResolved(ref, prefix);
    ref.resolvedTo = record;
    // a nesting panel's object inside the record: the path continues inside it ({panel.address.street}), and
    // in the objects whose keys differ from it in letter case only, which the runtime merges with it
    const unknown = record.kind === "dataObject" ? resolveInRecordObject(ref, found + 1, map.get(recordName), lintSettings) : undefined;
    if (!!unknown) return scopedUnknown(ref, prefix, unknown.index, [], unknown.suggestion);
    return ref;
  }
  // a comment lives next to its value inside the row/panel too ({row.col1-Comment}):
  // resolvedTo stays unset, the comment is a plain string, not the base question
  if (ref.segments.length === 2 && isCommentKeyOf(ref.segments[1].name, map, lintSettings)) {
    scopedResolved(ref, prefix);
    ref.resolvedKind = "comment";
    return ref;
  }
  // so does the total row of a matrix of a dynamic panel ({panel.matrix1-total.col1}): resolvedTo stays
  // unset, nothing types a total, but a column below it is checked as for {matrix1-total.col1}. A
  // matrix placed directly in a detail panel never writes its total row into the matrix row, so a row has
  // none. A matrix inside a nesting panel of the detail panel writes it into that panel's object
  // ({row.home.m-total.c}), which resolveInRecordObjects answers.
  const totalsBase = withTotals ? findTotalsKeyBase(ref.segments[1].name, map, lintSettings, record => !!getTotalFields(record)) : undefined;
  if (!!totalsBase) {
    const totals = getTotalFields(totalsBase);
    if (ref.segments.length > 2 && isUnknownName(ref, 2, totals)) {
      return scopedUnknown(ref, prefix, 2, totals.names());
    }
    return scopedResolved(ref, prefix);
  }
  return scopedUnknown(ref, prefix, 1, map.names());
}

// {panel.street} where street is inside a nesting panel of the template: no field of the record, but the
// runtime's {panel.x} also finds a panel question by its name at any depth (panel.questions), and reads
// its value. A matrix row has no such lookup: {row.street} stays unknown there.
function resolvePanelInnerQuestion(ref: ParsedRef, frame: ScopeFramePanelDynamic): ParsedRef {
  if (ref.status !== "scoped-unknown" || ref.unknownSegmentIndex !== 1) return ref;
  let question: ElementRecord;
  const end = findDottedName(ref.segments, 1, name => {
    question = frame.templateNames.get(name).filter(rec => rec.kind === "question" && isInNestedObject(rec))[0];
    return !!question;
  });
  if (end < 0) return ref;
  ref.unknownSegmentIndex = undefined;
  setSuggestion(ref, undefined);
  scopedResolved(ref, ref.scopePrefix);
  ref.resolvedTo = question;
  return ref;
}

// The synthetic element behind a standalone scope variable, memoized on the matrix/panel it
// belongs to: the domain and verdict caches key off record identity. It is a plain record
// literal (never a model object) that only the value-typing machinery reads.
function getScopeValueRecord(owner: ElementRecord, name: string, type: string,
  valueType: IQuestionValueTypeInfo, choices?: Array<any>): ElementRecord {
  if (!owner.scopeValueRecords) owner.scopeValueRecords = new CIMap<ElementRecord>();
  let record = owner.scopeValueRecords.get(name);
  if (!record) {
    record = {
      name: name, type: type, kind: "question", path: owner.path, json: {},
      parent: owner, scope: [], isUnknownType: false, valueType: valueType,
    };
    if (!!choices) {
      record.choicesInfo = {
        staticValues: choices.slice(), hasChoicesByUrl: false, lazy: false,
        shownSpecialItems: [],
      };
    }
    owner.scopeValueRecords.set(name, record);
  }
  return record;
}

function tryResolveScopePrefix(ref: ParsedRef, site: { owner?: ElementRecord, scope: Array<ScopeFrame> },
  lintSettings: ILintResolvedSettings): ScopeResolution {
  const vars = lintSettings.expressionVariables;
  const root = ref.segments[0].name;
  const scope = site.scope || [];
  const matrixFrame = findFrame<ScopeFrameMatrixRow>(scope, "matrixRow");
  const panelFrame = findFrame<ScopeFramePanelDynamic>(scope, "panelDynamic");
  const itemFrame = findFrame<ScopeFrameItemValue>(scope, "itemValue");
  const compositeFrame = findFrame<ScopeFrameComposite>(scope, "composite");
  // an inArray filter runs against the item and the survey, never against its owner's row or panel
  const inFilter = !!findFrame<ScopeFrameArrayItem>(scope, "arrayItem");

  const rowPrefixes = [vars.row, vars.prevRow, vars.nextRow, vars.totalRow];
  for (let i = 0; i < rowPrefixes.length; i++) {
    if (equalsCI(root, rowPrefixes[i])) {
      if (inFilter) return inFilterScope(rowPrefixes[i], true);
      if (!matrixFrame) return inactiveScope(SurveyLintHintReasons.rowScopePrefix, rowPrefixes[i],
        "\"" + rowPrefixes[i] + ".\" references are only available inside a matrix cell or a matrix detail panel.");
      // the total row holds the totals of the matrix's own columns, every other row its record
      const fields = equalsCI(rowPrefixes[i], vars.totalRow) ? getTotalFields(matrixFrame.owner) : getFrameItemFields(matrixFrame);
      return { handled: true, ref: validateInnerName(ref, rowPrefixes[i], fields, lintSettings, false) };
    }
  }
  const rowStandalone = [vars.rowIndex, vars.visibleRowIndex, vars.rowValue, vars.rowName, vars.rowTitle, vars.matrix];
  for (let i = 0; i < rowStandalone.length; i++) {
    if (equalsCI(root, rowStandalone[i])) {
      if (inFilter) return inFilterScope(rowStandalone[i], false);
      if (!matrixFrame) return inactiveScope(SurveyLintHintReasons.rowScopeStandalone, rowStandalone[i],
        "\"" + rowStandalone[i] + "\" is only available inside a matrix cell or a matrix detail panel.");
      const resolved = scopedResolved(ref, rowStandalone[i]);
      if (ref.segments.length === 1) {
        if (equalsCI(root, vars.rowIndex) || equalsCI(root, vars.visibleRowIndex)) {
          resolved.resolvedTo = getScopeValueRecord(matrixFrame.owner, root,
            SCOPE_INDEX_VARIABLE_TYPE, { shape: "scalar", scalarType: "number" });
        } else if (equalsCI(root, vars.rowValue) &&
          Array.isArray(matrixFrame.owner.matrixRowValues) && matrixFrame.owner.matrixRowValues.length > 0) {
          // only a matrix with listed rows pins {rowValue} down - a matrixdynamic row has none
          resolved.resolvedTo = getScopeValueRecord(matrixFrame.owner, root,
            SCOPE_ROW_VALUE_TYPE, { shape: "scalar", scalarType: "any" }, matrixFrame.owner.matrixRowValues);
        }
      }
      return { handled: true, ref: resolved };
    }
  }
  if (equalsCI(root, vars.panel)) {
    if (inFilter) return inFilterScope(vars.panel, true);
    if (panelFrame) return { handled: true, ref: resolvePanelInnerQuestion(validateInnerName(ref, vars.panel, getFrameItemFields(panelFrame), lintSettings, true), panelFrame) };
    const staticPanel = getStaticPanelAncestor(site.owner);
    if (staticPanel && staticPanel.panelDescendantNames) {
      if (ref.segments.length < 2) return { handled: true, ref: scopedResolved(ref, vars.panel) };
      if (findDottedName(ref.segments, 1, name => staticPanel.panelDescendantNames.has(name)) > -1) {
        return { handled: true, ref: scopedResolved(ref, vars.panel) };
      }
      const commentBase = stripCommentSuffix(ref.segments[1].name, lintSettings);
      if (commentBase && staticPanel.panelDescendantNames.has(commentBase)) {
        const commentRef = scopedResolved(ref, vars.panel);
        commentRef.resolvedKind = "comment";
        return { handled: true, ref: commentRef };
      }
      return { handled: true, ref: scopedUnknown(ref, vars.panel, 1, staticPanel.panelDescendantNames.names()) };
    }
    return inactiveScope(SurveyLintHintReasons.panelScopePrefix, vars.panel,
      "\"" + vars.panel + ".\" references are only available inside a dynamic panel or a panel container.");
  }
  const panelSiblings = [vars.prevPanel, vars.nextPanel];
  for (let i = 0; i < panelSiblings.length; i++) {
    if (equalsCI(root, panelSiblings[i])) {
      if (inFilter) return inFilterScope(panelSiblings[i], true);
      if (!panelFrame) return inactiveScope(SurveyLintHintReasons.panelSiblingPrefix, panelSiblings[i],
        "\"" + panelSiblings[i] + ".\" references are only available inside a dynamic panel.");
      return { handled: true, ref: validateInnerName(ref, panelSiblings[i], getFrameItemFields(panelFrame), lintSettings, true) };
    }
  }
  const panelStandalone = [vars.parentPanel, vars.panelIndex, vars.visiblePanelIndex];
  for (let i = 0; i < panelStandalone.length; i++) {
    if (equalsCI(root, panelStandalone[i])) {
      if (inFilter) return inFilterScope(panelStandalone[i], false);
      if (!panelFrame) return inactiveScope(SurveyLintHintReasons.panelStandalone, panelStandalone[i],
        "\"" + panelStandalone[i] + "\" is only available inside a dynamic panel.");
      const resolved = scopedResolved(ref, panelStandalone[i]);
      if (ref.segments.length === 1 &&
        (equalsCI(root, vars.panelIndex) || equalsCI(root, vars.visiblePanelIndex))) {
        resolved.resolvedTo = getScopeValueRecord(panelFrame.owner, root,
          SCOPE_INDEX_VARIABLE_TYPE, { shape: "scalar", scalarType: "number" });
      }
      return { handled: true, ref: resolved };
    }
  }
  const itemPrefixes = [vars.item, vars.choice, vars.column];
  for (let i = 0; i < itemPrefixes.length; i++) {
    if (equalsCI(root, itemPrefixes[i])) {
      if (!itemFrame) return inactiveScope(SurveyLintHintReasons.itemScope, itemPrefixes[i],
        "\"" + itemPrefixes[i] + "\" is only available inside choice/row/column conditions.");
      return { handled: true, ref: scopedResolved(ref, itemPrefixes[i]) };
    }
  }
  if (equalsCI(root, vars.composite)) {
    if (!compositeFrame) return inactiveScope(SurveyLintHintReasons.compositeScopePrefix, vars.composite,
      "\"" + vars.composite + ".\" references are only available inside a composite question.");
    if (compositeFrame.fieldNames.size === 0 || ref.segments.length < 2) {
      return { handled: true, ref: scopedResolved(ref, vars.composite) };
    }
    if (findDottedName(ref.segments, 1, name => compositeFrame.fieldNames.has(name)) > -1) {
      return { handled: true, ref: scopedResolved(ref, vars.composite) };
    }
    return { handled: true, ref: scopedUnknown(ref, vars.composite, 1, compositeFrame.fieldNames.names()) };
  }
  if (equalsCI(root, vars.self) || equalsCI(root, vars.parent) || equalsCI(root, vars.survey)) {
    return { handled: true, ref: scopedResolved(ref, root) };
  }
  return NOT_A_SCOPE;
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
interface RecordObjectUnknown {
  index: number;
  suggestion: RefSuggestion | undefined;
  level?: SegmentLevel;
}

// fields: a record's fields on one key, where objects whose keys differ in letter case only are one object to the
// runtime. A path into a nesting panel's object ("dataObject") never falls back to the record.
function resolveInRecordObject(ref: ParsedRef, start: number, fields: Array<ElementRecord>,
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
      return { index: start + 1, suggestion: suggestForSegments(segments, start + 1, totals.names()), level: "column" };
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
  return { index: start, suggestion: suggestForSegments(segments, start, names) };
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
  const suggestion = sub.suggestion !== undefined ? { name: sub.suggestion, end: end + sub.suggestionEnd } : undefined;
  return { index: end + sub.unknownSegmentIndex, suggestion: suggestion, level: sub.unknownSegmentLevel };
}

// The segment at index does not name anything inside the container the segment before it
// resolved to; level is what it was meant to name there. Candidates are the names that
// container does hold, for the typo suggestion, unless the caller has the suggestion already.
function markUnknownSegment(ref: ParsedRef, index: number, candidates: Array<string>,
  level: SegmentLevel, suggestion?: RefSuggestion): void {
  ref.status = "unknown";
  ref.unknownSegmentIndex = index;
  ref.unknownSegmentLevel = level;
  setSuggestion(ref, suggestion || suggestForSegments(ref.segments, index, candidates));
}

// The segments from start name nothing the container holds, not even joined into a dotted
// name. The segments stay as written: a found dotted name is not collapsed into one.
function isUnknownName(ref: ParsedRef, start: number, map: { has(name: string): boolean }): boolean {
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

function validateElementSubPath(ref: ParsedRef, record: ElementRecord, lintSettings: ILintResolvedSettings): void {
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

// Element/calculated-value names may themselves contain dots ("address.city"), and the
// survey prefers the longest registered name (findNameByPath, longest first), so it must
// win over "first segment plus sub-path". When a prefix of 2+ segments matches a
// registered name, collapse it into the root segment; the remaining segments stay a
// sub-path to validate as usual.
function collapseLongestRootName(ref: ParsedRef, index: SurveyIndex, options: ISurveyLintOptions): void {
  let joined = "";
  const last = findDottedName(ref.segments, 0, name => {
    joined = name;
    return index.byName.has(name) || index.byValueName.has(name) || index.rootScope.children.has(name) ||
      index.calculatedValues.has(name) || isKnownVariable(name, index, options);
  });
  if (last < 1) return;
  foldRootSegments(ref, last, joined);
}

// Segments 0..last become the one dotted root name they spell, at the position they span and
// with the index the last of them carries.
function foldRootSegments(ref: ParsedRef, last: number, name: string): void {
  const end = ref.segments[last];
  const root: ParsedRefSegment = { name: name };
  if (end.index !== undefined) root.index = end.index;
  if (ref.segments[0].from !== undefined) {
    root.from = ref.segments[0].from;
    root.to = end.to;
  }
  ref.segments = [root].concat(ref.segments.slice(last + 1));
}

function stripUnwrapPostfix(name: string, postfix: string): string {
  if (!!postfix && name.length > postfix.length && name.endsWith(postfix)) {
    return name.substring(0, name.length - postfix.length);
  }
  return name;
}

// The total-row data key of a matrixdropdown/matrixdynamic ({matrix1-total.col1}
// by default); the suffix comes from settings.matrix.totalsSuffix. The runtime keys
// the total row off getValueName(), so a matrix with a valueName is addressed by it.
function tryResolveMatrixTotal(ref: ParsedRef, root: string, index: SurveyIndex): boolean {
  const base = stripTotalsSuffix(root, index.settings);
  if (base === undefined) return false;
  const record = index.findByDataName(base);
  if (!record || !isMatrixWithTotals(record)) return false;
  // the total of a matrix inside a nesting container is stored inside the container's object
  if (isInNestedObject(record)) return false;
  ref.status = "resolved";
  ref.resolvedTo = record;
  ref.resolvedKind = "element";
  const totals = getTotalFields(record);
  if (ref.segments.length > 1 && !!totals && isUnknownName(ref, 1, totals)) {
    markUnknownSegment(ref, 1, totals.names(), "column");
  }
  return true;
}

// The comment data key of a question ({q1-Comment} by default): the runtime stores
// comments under name + settings.commentSuffix and exposes them to expressions.
// The comment value is a plain string, so resolvedTo stays unset - typing the ref
// as the base question would misfire the type/choice rules.
function tryResolveCommentSuffix(ref: ParsedRef, root: string, index: SurveyIndex): boolean {
  const base = stripCommentSuffix(root, index.settings);
  if (base === undefined) return false;
  if (!index.byName.has(base) && !index.byValueName.has(base)) return false;
  ref.status = "resolved";
  ref.resolvedKind = "comment";
  return true;
}

// ConditionRunner.runValues reads an inArray item's bare data keys before falling
// back to the survey context. These are not {row.x}/{panel.x} references.
function tryResolveArrayItem(ref: ParsedRef, scope: Array<ScopeFrame>, settings: ILintResolvedSettings): boolean {
  const frame = findFrame<ScopeFrameArrayItem>(scope || [], "arrayItem");
  if (!frame) return false;
  let joined = "";
  let record: ElementRecord | undefined;
  const last = findDottedName(ref.segments, 0, name => {
    joined = name;
    record = frame.names.first(name);
    return !!record;
  });
  if (last > -1) {
    foldRootSegments(ref, last, joined);
    scopedResolved(ref, "");
    ref.resolvedTo = record;
    validateElementSubPath(ref, record, settings);
    return true;
  }
  if (ref.segments.length === 1 && isCommentKeyOf(ref.segments[0].name, frame.names, settings)) {
    scopedResolved(ref, "");
    ref.resolvedKind = "comment";
    return true;
  }
  return false;
}

// Nested data: the names one object answers from segment start on, longest name first in each stage, in the
// runtime's order (PanelDataScopeValueGetterContext). scopes are the objects on one key: the runtime merges objects
// whose keys differ in letter case only. A path never falls back to an outer object.
// flags.childrenOnly: the survey data, whose questions the root stages answer. flags.fromRoot: the runtime's scope
// context has no totals step, so only a path from the survey data reaches a matrix total ({address.m-total.c}).
// flags.owners: the containers whose own keys answer, when containers on one key share the objects: a site's scope
// context holds its own container only (PanelDataScope.getValueGetterContext), and a key inside it the containers
// that container holds. Unset, every container on the key answers, as a path from outside merges them.
function resolveInDataScope(ref: ParsedRef, start: number, scopes: Array<DataScopeRecord>, index: SurveyIndex,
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

// A display-only question (html, image) holds no data key.
export function isValueQuestion(record: ElementRecord): boolean {
  return !record.valueType || record.valueType.shape !== "none";
}

// owners: only the keys these containers hold (resolveInDataScope)
function getDataScopeNames(scope: DataScopeRecord, owners?: Array<ElementRecord>): Array<string> {
  const isOwn = getOwnFilter(owners);
  if (!isOwn) return scope.questions.names().concat(scope.children.names());
  return scope.questions.names().filter(name => scope.questions.get(name).some(isOwn))
    .concat(scope.children.names().filter(name => scope.children.get(name).some(child => child.containers.some(isOwn))));
}

// Only a matrix with rows of columns writes a totals key.
function isMatrixWithTotals(record: ElementRecord): boolean {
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
function resolveInSiteDataScopes(ref: ParsedRef, site: { owner?: ElementRecord }, index: SurveyIndex): boolean {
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
function getItemDataPath(root: string, owner: ElementRecord | undefined, index: SurveyIndex): string | undefined {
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
function setNonNestingHint(ref: ParsedRef, root: string, index: SurveyIndex): void {
  if (index.dataNesting !== "none" || !!ref.scopeHint) return;
  // the walker takes a blank valueName for none (isNonEmptyString)
  const container = index.containers.find(cnt => !!getContainerNestingKind(cnt) && !!cnt.record &&
    typeof cnt.record.json.valueName === "string" && cnt.record.json.valueName.trim() !== "" &&
    equalsCI(cnt.record.json.valueName, root));
  if (!container) return;
  ref.scopeHint = "\"" + root + "\" is the valueName of " + container.record.type + " \"" + container.record.name +
    "\", which stores no object: the survey's dataNesting is \"none\".";
  ref.hintReason = SurveyLintHintReasons.containerKeyNotNesting;
  ref.hintName = root;
}

// nameOnly: the raw string is a runtime NAME (a trigger target), not an expression
// reference, so none of the expression-only sugar applies - no ":"/property-prefix
// skipping, no conversion-char or unwrap-postfix stripping, no trailing ".length",
// and no scope prefixes (a question may legitimately be named "survey").
// target: what such a name is (classifyTargetName); from: the element whose name property it is.
// probe: a check of a suggestion, which suggests nothing itself.
interface ClassifyFlags {
  nameOnly?: boolean;
  target?: TargetNameKind;
  from?: ElementRecord;
  probe?: boolean;
}
function classifyRefCore(raw: string, site: { owner?: ElementRecord, scope: Array<ScopeFrame> },
  index: SurveyIndex, options: ISurveyLintOptions, flags: ClassifyFlags): ParsedRef {
  const ref: ParsedRef = { raw: raw, segments: [], status: "skipped" };
  if (!raw) return ref;
  const nameOnly = flags.nameOnly === true;
  let name = raw;
  if (!nameOnly) {
    // {"key": 1}-style JSON object literals are not references
    if (name.indexOf(":") > -1) return ref;
    // element property references ({$q1.isVisible}) are out of scope for v1
    const propPrefix = index.settings.expressionElementPropertyPrefix;
    if (!!propPrefix && name[0] === propPrefix) return ref;
    const disableConversion = index.settings.expressionDisableConversionChar;
    if (!!disableConversion && name.length > 1 && name[0] === disableConversion) {
      name = name.substring(1);
    }
  }
  // positions are kept in raw, which still holds a stripped conversion char
  const offset = raw.length - name.length;
  ref.segments = parseValuePath(name, true);
  ref.segments.forEach(seg => {
    seg.from += offset;
    seg.to += offset;
  });
  if (ref.segments.length === 0 || !ref.segments[0].name) return ref;
  if (!nameOnly) {
    // a single trailing ".length" is valid whenever the base reference is
    if (ref.segments.length > 1 && ref.segments[ref.segments.length - 1].name === "length") {
      ref.segments = ref.segments.slice(0, ref.segments.length - 1);
      ref.readsLength = true;
    }
    const first = ref.segments[0];
    const rootName = stripUnwrapPostfix(first.name, index.settings.expressionVariables.unwrapPostfix);
    ref.segments[0] = {
      name: rootName, index: first.index, from: first.from, to: first.from + rootName.length,
    };
  }

  // a scope prefix answers the reference outright; otherwise what it says about an inactive
  // scope is the hint an unknown root is reported with, further down
  let scopeRes: ScopeResolution = NOT_A_SCOPE;
  if (!nameOnly) {
    if (tryResolveArrayItem(ref, site.scope, index.settings)) return ref;
    scopeRes = tryResolveScopePrefix(ref, site, index.settings);
    if (scopeRes.handled) return scopeRes.ref;
  }

  if (resolveInSiteDataScopes(ref, site, index)) return ref;

  collapseLongestRootName(ref, index, options);
  const root = ref.segments[0].name;

  const scoped = isNameScopeMode(index);
  let record: ElementRecord;
  if (scoped && flags.target === "namePath") {
    // a name or a path of names, from the owner's name scope outwards; a trigger is the survey's
    record = findFromNameScope(getOwnerNameScope(flags.from, index), name, index, rec => isRootRecordVisible(rec, true));
    if (!!record) {
      ref.status = "resolved";
      ref.resolvedTo = record;
      ref.resolvedKind = record.kind === "page" ? "page" : "element";
      ref.byNamePath = true;
      return ref;
    }
  } else if (scoped) {
    // the survey data by its keys; then an element of the survey's own scope that holds no key (a panel that
    // holds no data, a display-only question)
    if (resolveInDataScope(ref, 0, [index.rootScope], index, { fromRoot: true })) return ref;
    record = index.byName.get(root).filter(rec => isRootRecordVisible(rec, nameOnly) && !isKeyedRecord(rec))[0];
  } else {
    // a runtime name of one segment keeps the plain order (findRootRecord)
    record = findRootRecord(root, index, nameOnly, !nameOnly || ref.segments.length > 1 || flags.target === "dataPath");
  }
  if (record) {
    ref.status = "resolved";
    ref.resolvedTo = record;
    ref.resolvedKind = record.kind === "page" ? "page" : "element";
    if (record.kind !== "page") validateElementSubPath(ref, record, index.settings);
    return ref;
  }
  if (index.calculatedValues.has(root)) {
    ref.status = "resolved";
    ref.resolvedKind = "calculatedValue";
    return ref;
  }
  if (isKnownVariable(root, index, options)) {
    ref.status = "resolved";
    ref.resolvedKind = "knownVariable";
    // a runtime name (a trigger target) is a variable name of its own, never a path into one
    if (!nameOnly) validateDefinitionObjectPath(ref, index, options);
    return ref;
  }
  // A one-segment path only: the runtime answers a built-in for a single name, so
  // {pageno.x} is not one of them. Checked after the element/calculated-value lookup,
  // not before it: the runtime does let a built-in shadow a question of the same name,
  // but a trigger target with that name still addresses the question, and reading such
  // a reference as the question keeps the type rules working on it.
  if (ref.segments.length === 1 && isBuiltInVariable(root)) {
    ref.status = "resolved";
    ref.resolvedKind = "builtInVariable";
    return ref;
  }
  // a nesting mode read the totals and comment keys of the survey data by their keys above
  if (!scoped && tryResolveMatrixTotal(ref, root, index)) return ref;
  if (!scoped && tryResolveCommentSuffix(ref, root, index)) return ref;

  ref.status = "unknown";
  ref.unknownSegmentIndex = 0;
  if (scopeRes.inactiveHint) {
    ref.scopeHint = scopeRes.inactiveHint;
    ref.hintReason = scopeRes.inactiveHintReason;
    ref.hintName = scopeRes.inactiveHintName;
  }
  setNonNestingHint(ref, root, index);
  // a bare name that exists in the enclosing template/matrix scope needs its prefix
  const panelFrame = findFrame<ScopeFramePanelDynamic>(site.scope || [], "panelDynamic");
  const matrixFrame = findFrame<ScopeFrameMatrixRow>(site.scope || [], "matrixRow");
  const matrixFields = matrixFrame ? getFrameItemFields(matrixFrame) : undefined;
  const panelFields = panelFrame ? getFrameItemFields(panelFrame) : undefined;
  // a field a question sharing the value adds is no column or template question of the container
  if (matrixFields && matrixFields.has(root)) {
    ref.suggestion = index.settings.expressionVariables.row + "." + root;
    ref.scopeHint = "\"" + root + "\" is " + (isOwnField(matrixFrame.owner, matrixFields, root) ? "a column of this matrix"
      : "a field of this matrix row, written by a question sharing the matrix value") +
      " - reference it as {" + ref.suggestion + "}.";
    ref.hintReason = SurveyLintHintReasons.matrixColumn;
    ref.hintName = root;
  } else if (panelFields && panelFields.has(root)) {
    ref.suggestion = index.settings.expressionVariables.panel + "." + root;
    ref.scopeHint = "\"" + root + "\" is " + (isOwnField(panelFrame.owner, panelFields, root) ? "a question of this dynamic panel"
      : "a field of this dynamic panel, written by a question sharing the panel value") +
      " - reference it as {" + ref.suggestion + "}.";
    ref.hintReason = SurveyLintHintReasons.panelQuestion;
    ref.hintName = root;
  } else {
    const itemPath = getItemDataPath(root, site.owner, index);
    const field = !nameOnly && ref.segments.length === 1 ? findDefinitionFieldByKey(root, index) : undefined;
    const scopedName = !itemPath && !field && scoped && !flags.probe ? getScopedSuggestion(ref, site, index, options, flags) : undefined;
    if (!!itemPath) {
      setSuggestion(ref, { name: itemPath, end: 0 });
    } else if (!!field) {
      setSuggestion(ref, { name: field, end: 0 });
    } else if (!!scopedName) {
      setSuggestion(ref, { name: scopedName.name, end: scopedName.end });
      if (!ref.hintReason) {
        ref.scopeHint = scopedName.hint;
        ref.hintReason = SurveyLintHintReasons.questionVariableName;
        ref.hintName = scopedName.written;
        ref.hintVariable = scopedName.name;
      }
    } else {
      const pool = nameCandidates(index, options, { accepts: record => isRootRecordVisible(record, nameOnly), values: true,
        namePath: flags.target === "namePath" });
      if (!nameOnly) pool.push(...getDefinitionFieldPaths(index));
      const suggestion = suggestForRef(ref, pool);
      // a nesting mode: the name the reference was written with may be in the pool and still not reach anything here
      if (!scoped || !suggestion || !isSuggestionAsWritten(ref, suggestion)) {
        setSuggestion(ref, suggestion);
      }
    }
  }
  return ref;
}

export function classifyRef(raw: string, site: { owner?: ElementRecord, scope: Array<ScopeFrame> },
  index: SurveyIndex, options: ISurveyLintOptions): ParsedRef {
  return classifyRefCore(raw, site, index, options, {});
}

// What a runtime name is. "dataPath": a trigger's setToName / fromName addresses a value, which the runtime looks
// up as an expression reads it (setTriggerValue). "namePath": a gotoName or a function argument names an
// element - in a nesting mode by a path of names, from its owner's scope outwards.
export type TargetNameKind = "dataPath" | "namePath";

// Resolves a runtime name (a trigger target) through the same chain as expression
// references, so both stay consistent by construction. from: the element the name property belongs to; a
// trigger's is the survey.
export function classifyTargetName(raw: string, index: SurveyIndex, options: ISurveyLintOptions,
  target: TargetNameKind = "namePath", from?: ElementRecord): ParsedRef {
  return classifyRefCore(raw, { scope: [] }, index, options, { nameOnly: true, target: target, from: from });
}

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

export function classifySiteRefs(site: ExpressionSite, index: SurveyIndex, options: ISurveyLintOptions): Array<ParsedRef> {
  if (site.refs) return site.refs;
  if (!site.ast) {
    site.refs = [];
    return site.refs;
  }
  site.refs = getVariableOperands(site.ast).map(variable =>
    classifyRef(variable.variable, site, index, options));
  return site.refs;
}

// A subtree evaluated for its value at lint time. Wrapped rather than returned bare, because
// the value itself may be null or false; undefined means the expression threw, which is the
// runtime's own answer to a fragment that does not compute.
export function tryEvaluate(node: Operand, processValue?: any): ConstValue | undefined {
  try {
    return { value: node.evaluate(processValue) };
  } catch{
    return undefined;
  }
}

// A bound the JSON actually states. An empty string is what a cleared min/max field leaves
// behind, so it is no more a bound than a missing one.
export function hasBound(value: any): boolean {
  return value !== undefined && value !== null && value !== "";
}

// A reference that names one known element: reasoning about its value is only sound then.
export function isUsableRef(ref: ParsedRef | undefined): boolean {
  return !!ref && (ref.status === "resolved" || ref.status === "scoped-resolved");
}

// A usable reference that reads the element's own value, not a part of it: a sub-path or an
// index ({q.item}, {q[0]}) compares against a sub-value the linter does not model. A scoped
// ref ({row.col}) already resolves to the compared element itself.
export function isSimpleValueRef(ref: ParsedRef | undefined): boolean {
  if (!isUsableRef(ref)) return false;
  return ref.status !== "resolved" ||
    ref.segments.length === 1 && ref.segments[0].index === undefined;
}

// The element whose own value a sub-path reference reads: a matrix cell path lands on the
// column record (typed as its cell type), a dynamic panel path on the template question.
// Only the shapes where every row/panel shares one sub-element are modelled - which row or
// panel the index picks does not change what the cell can hold. Undefined elsewhere, and for
// a path reference/unknown already reports.
export function getSubPathRecord(ref: ParsedRef | undefined): ElementRecord | undefined {
  if (!ref || ref.status !== "resolved" || !ref.resolvedTo) return undefined;
  if (ref.unknownSegmentIndex !== undefined) return undefined;
  const record = ref.resolvedTo;
  if (record.isUnknownType) return undefined;
  const segments = ref.segments;
  const type = getEffectiveType(record);
  if (type === "matrixdropdown" && record.matrixColumns) {
    if (segments.length !== 3 || segments.some(seg => seg.index !== undefined)) return undefined;
    const fields = getRowFields(record, segments[1].name);
    return !!fields ? fields.first(segments[2].name) : undefined;
  }
  if ((type === "matrixdynamic" && record.matrixColumns || type === "paneldynamic" && record.templateNames) && segments.length > 2) {
    return getRecordObjectPathRecord(record, segments);
  }
  if (type === "matrixdynamic" && record.matrixColumns) {
    if (segments.length !== 2 || segments[0].index === undefined ||
      segments[1].index !== undefined) return undefined;
    return getItemFields(record).first(segments[1].name);
  }
  if (type === "paneldynamic" && record.templateNames) {
    if (segments.length !== 2 || segments[0].index === undefined ||
      segments[1].index !== undefined) return undefined;
    const sub = getItemFields(record).first(segments[1].name);
    return !!sub && sub.kind === "question" ? sub : undefined;
  }
  return undefined;
}

// {pd[0].address.street}, {mdyn[0].home.street2}: the question a path into a nesting panel's object inside one
// record lands on. It steps through the object as resolveInRecordObjects does: dotted names longest first, objects
// whose keys differ in letter case only merged, a question before an object. An index inside the object, or a
// sub-path of the question found, is not modelled.
function getRecordObjectPathRecord(record: ElementRecord, segments: Array<ParsedRefSegment>): ElementRecord | undefined {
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

// The element a reference compares against, sub-paths included: the referenced element itself
// for a simple ref, the cell column / template question for a modelled sub-path.
export function getRefValueRecord(ref: ParsedRef | undefined): ElementRecord | undefined {
  return isSimpleValueRef(ref) ? ref.resolvedTo : getSubPathRecord(ref);
}

// A site whose result gates something and which parsed: the walker sets exactly one of
// ast/parseError, so the ast test alone covers the parse failure.
export function isAnalyzableCondition(site: ExpressionSite): boolean {
  return !!site && site.kind === "condition" && !!site.ast;
}

// The classified refs of a site keyed by the raw name an operand carries, first ref wins.
// A Map, not an object literal: the keys are raw variable names from user expressions, so
// "constructor" must not collide with Object.prototype. Memoized on the site like refs.
export function getSiteRefByRaw(site: ExpressionSite, index: SurveyIndex,
  options: ISurveyLintOptions): Map<string, ParsedRef> {
  if (!site.refByRaw) {
    const refByRaw = new Map<string, ParsedRef>();
    classifySiteRefs(site, index, options).forEach(ref => {
      if (!refByRaw.has(ref.raw)) refByRaw.set(ref.raw, ref);
    });
    site.refByRaw = refByRaw;
  }
  return site.refByRaw;
}

// A name a function takes as a plain string argument: sumInArray({m1}, 'col1'),
// displayValue('q1'), isContainerReady('page1'). The runtime looks such a name up at call
// time, so a typo silently turns the call into undefined/0/"" instead of failing.
export interface FunctionArgRef {
  ref: ParsedRef;
  functionName: string;
  argIndex: number;
  // the element whose entries the name is read from, for an inArray call
  container?: ElementRecord;
}

// Variable extends Const, so the type tag - not instanceof - tells a written-out string from
// a {reference}: only the former is a name the author typed.
function getConstString(operand: Operand | undefined): string | undefined {
  if (!operand || operand.getType() !== "const") return undefined;
  const value = (<Const>operand).correctValue;
  return typeof value === "string" && !!value ? value : undefined;
}

// The names the item of an array-valued element answers with: the fields of a matrix row or a
// dynamic panel - its columns or template questions plus what the questions sharing its value add
// (record-fields.ts).
interface ArrayItemSource {
  record: ElementRecord;
  map: CIMultiMap<ElementRecord>;
}
function getArrayItemSource(operand: Operand | undefined, index: SurveyIndex, site: { owner?: ElementRecord, scope: Array<ScopeFrame> },
  options: ISurveyLintOptions): ArrayItemSource | undefined {
  if (!operand || !(operand instanceof Variable)) return undefined;
  const record = isNameScopeMode(index) ? findArrayVariable(operand.variable, site, index, options) : index.findByDataName(operand.variable);
  const map = !!record ? getItemFields(record) : undefined;
  if (!map) return undefined;
  return { record: record, map: map };
}

// A nesting mode: the element an inArray function's first argument reads, as the reference resolves at the site -
// a sibling's bare name inside a container, a data path from outside it. A path into an entry ({dp[0]}) is none.
function findArrayVariable(variable: string, site: { owner?: ElementRecord, scope: Array<ScopeFrame> }, index: SurveyIndex,
  options: ISurveyLintOptions): ElementRecord | undefined {
  const ref = classifyRef(variable, site, index, options);
  if (ref.status !== "resolved" || ref.resolvedKind !== "element" || ref.unknownSegmentIndex !== undefined) return undefined;
  return ref.segments.length === 1 && ref.segments[0].index === undefined ? ref.resolvedTo : undefined;
}

function classifyArrayItemName(name: string, map: CIMultiMap<ElementRecord>): ParsedRef {
  const ref: ParsedRef = { raw: name, segments: [{ name: name }], status: "resolved" };
  const record = map.first(name);
  if (record) {
    ref.resolvedTo = record;
    ref.resolvedKind = "element";
    return ref;
  }
  ref.status = "unknown";
  ref.unknownSegmentIndex = 0;
  ref.suggestion = closestMatch(name, map.names());
  return ref;
}

// getQuestionValueByContext walks up from the question the expression belongs to before it
// asks the survey, so a sibling column or a template question answers its bare name here.
// It is a question lookup (getQuestionByName), so the sub-elements by name, not the record's fields.
function classifyContainerName(name: string, site: { owner?: ElementRecord, scope: Array<ScopeFrame> },
  index: SurveyIndex, options: ISurveyLintOptions): ParsedRef {
  const scope = site.scope || [];
  const panelFrame = findFrame<ScopeFramePanelDynamic>(scope, "panelDynamic");
  const matrixFrame = findFrame<ScopeFrameMatrixRow>(scope, "matrixRow");
  const local = matrixFrame && getFrameNames(matrixFrame).has(name) ? getFrameNames(matrixFrame)
    : panelFrame && getFrameNames(panelFrame).has(name) ? getFrameNames(panelFrame) : undefined;
  if (local) return classifyArrayItemName(name, local);
  if (isNameScopeMode(index)) {
    const question = findInOwnerContainers(name, site.owner, index);
    if (!!question) {
      const ref: ParsedRef = { raw: name, segments: [{ name: name }], status: "resolved", resolvedTo: question, resolvedKind: "element" };
      return ref;
    }
  }
  // then the survey, which in a nesting mode asks from the owner outwards (findQuestionFromOwner)
  return classifyTargetName(name, index, options, "namePath", site.owner);
}

// A nesting mode: getQuestionValueByContext asks the owner's parent container for a question by its name, among all
// the questions inside it whatever their scopes, then the container of each dynamic panel or matrix around it.
function findInOwnerContainers(name: string, owner: ElementRecord | undefined, index: SurveyIndex): ElementRecord | undefined {
  const candidates = index.allElements.filter(record => record.kind === "question" && equalsCI(record.name, name));
  if (candidates.length === 0) return undefined;
  // under container, not inside a dynamic panel or a matrix of its own
  const isUnder = (record: ElementRecord, container: ElementRecord): boolean => {
    let current = record.parent;
    while(!!current && current !== container) {
      if (current.kind === "question") return false;
      current = current.parent;
    }
    return current === container;
  };
  let current = owner;
  // a survey's root elements have no page record: the page the survey creates holds them all
  while(!!current && current.kind !== "page") {
    const container = current.parent;
    const found = candidates.filter(record => isUnder(record, container))[0];
    if (!!found || !container) return found;
    // q.parentQuestion: the dynamic panel, matrix or select question around the container
    current = container;
    while(!!current && current.kind !== "question") current = current.parent;
  }
  return undefined;
}

function classifyFunctionArgName(name: string, def: FunctionArgDef, fn: FunctionOperand,
  site: { owner?: ElementRecord, scope: Array<ScopeFrame> }, index: SurveyIndex, options: ISurveyLintOptions):
  { ref: ParsedRef, container?: ElementRecord } | undefined {
  const scope = def.scope;
  if (scope === "arrayItem") {
    const source = getArrayItemSource(fn.paramValues[0], index, site, options);
    // an unresolved first argument is reported on its own; what it holds is unknown here
    if (!source) return undefined;
    return { ref: classifyArrayItemName(name, source.map), container: source.record };
  }
  if (scope === "container") return { ref: classifyContainerName(name, site, index, options) };
  return { ref: classifyTargetName(name, index, options, "namePath", def.fromOwner ? site.owner : undefined) };
}

export function classifyFunctionArgRefs(site: ExpressionSite, index: SurveyIndex,
  options: ISurveyLintOptions): Array<FunctionArgRef> {
  if (site.functionArgRefs) return site.functionArgRefs;
  const res: Array<FunctionArgRef> = [];
  if (site.ast) {
    getFunctionOperands(site.ast).forEach(fn => {
      const def = FUNCTION_NAME_ARGS.get((fn.functionName || "").toLowerCase());
      if (!def) return;
      const params = fn.paramValues || [];
      def.indexes.forEach(argIndex => {
        const name = getConstString(params[argIndex]);
        if (!name) return;
        // the third argument of an inArray function is a column only when it is not the
        // condition, which the runtime decides with this very function
        if (def.scope === "arrayItem" && argIndex > 1 &&
          !isReturnColumnParam(name, params[argIndex])) return;
        const arg = classifyFunctionArgName(name, def, fn, site, index, options);
        if (!arg) return;
        res.push({
          ref: arg.ref, functionName: fn.functionName, argIndex: argIndex, container: arg.container,
        });
      });
    });
  }
  site.functionArgRefs = res;
  return res;
}

// The condition an inArray function runs as a ConditionRunner over every entry of the element the
// first argument names: it is analysed as a site of its own, in that entry's scope. Which argument
// holds it is decided the way getInArrayParams decides it - the third one is the condition unless
// it names a return column. fromOperand: the filter is written as an operand, not as a string, so
// the runtime re-runs the expression on the survey names it reads (see getDependencyRefs).
export interface InArrayCondition {
  text: string;
  container: ElementRecord;
  map: CIMultiMap<ElementRecord>;
  fromOperand: boolean;
}

// The functions registered with returnType "boolean", looked up once per site.
function getBooleanFunctionNames(): Set<string> {
  const res = new Set<string>();
  FunctionFactory.Instance.getRegistrations().forEach(info => {
    if (info.returnType === "boolean") res.add(info.name.toLowerCase());
  });
  return res;
}

// Whether an operand gives a boolean whatever it reads. and/or answer one of their operands
// (a && b), so they are boolean only when both sides are.
function isBooleanOperand(op: Operand, booleanFunctions: Set<string>): boolean {
  if (op instanceof UnaryOperand) return true;
  if (op instanceof BinaryOperand) {
    if (op.isConjunction) {
      return isBooleanOperand(op.leftOperand, booleanFunctions) && isBooleanOperand(op.rightOperand, booleanFunctions);
    }
    return !op.isArithmetic;
  }
  if (op instanceof FunctionOperand) return booleanFunctions.has((op.functionName || "").toLowerCase());
  return false;
}

interface FilterContext {
  site: ExpressionSite;
  index: SurveyIndex;
  options: ISurveyLintOptions;
  booleanFunctions: Set<string>;
}

function isUnresolvedInParent(variable: Variable, ctx: FilterContext): boolean {
  return classifyRef(variable.variable, ctx.site, ctx.index, ctx.options).status === "unknown";
}

// Whether an operand cannot give a string when the runtime evaluates it in the scope of the
// expression that holds the call. getInArrayParams takes a filter argument that evaluates to a
// string as the filter's text and runs originalParams[i].toString() otherwise, so such an operand
// always runs per item, as it is written. A name that resolves in the parent's scope may hold a
// string; a name that resolves nowhere there is undefined.
function neverGivesString(op: Operand, ctx: FilterContext): boolean {
  if (!op) return true;
  if (isBooleanOperand(op, ctx.booleanFunctions)) return true;
  if (op instanceof Variable) return isUnresolvedInParent(op, ctx);
  if (op.getType() === "const") return typeof (<Const>op).correctValue !== "string";
  if (op instanceof BinaryOperand) return neverGivesString(op.leftOperand, ctx) && neverGivesString(op.rightOperand, ctx);
  if (op instanceof FunctionOperand && (op.functionName || "").toLowerCase() === "iif") {
    const params = op.paramValues || [];
    return neverGivesString(params[1], ctx) && neverGivesString(params[2], ctx);
  }
  return false;
}

// Whether an operand that may give a string reads an item field: a name that resolves nowhere in
// the parent's scope and that the item holds - any such name, when the items are unknown. The
// runtime runs it per item whenever it does not give a string, so its names are not the parent's.
function readsItemField(op: Operand, source: ArrayItemSource | undefined, ctx: FilterContext): boolean {
  return collectAllOperands(op).some(item => item instanceof Variable &&
    (!source || source.map.has(item.variable)) && isUnresolvedInParent(item, ctx));
}

// How an inArray filter argument is analysed. A part with a text is a filter of its own: a string
// as it is written, an operand that never gives a string as its source text. A skipped part is an
// operand that may give a string but reads item fields: which text runs is only known at run time,
// so it is not analysed. Of an iif() with a string branch, each branch is taken apart this way;
// its condition, and an operand that reads no item field, stay a part of the expression that
// holds the call.
interface FilterPart {
  text?: string;
  operand?: Operand;
  skip?: boolean;
}
function getFilterParts(op: Operand, source: ArrayItemSource | undefined, ctx: FilterContext,
  isBranch?: boolean): Array<FilterPart> {
  if (!op) return [];
  const text = getConstString(op);
  if (!!text) return [{ text: text }];
  if (op.getType() === "const") return [];
  if (neverGivesString(op, ctx)) return [{ text: op.toString(), operand: op }];
  if (!isBranch && op instanceof FunctionOperand && (op.functionName || "").toLowerCase() === "iif") {
    const res: Array<FilterPart> = [];
    (op.paramValues || []).slice(1, 3).forEach(branch =>
      getFilterParts(branch, source, ctx, true).forEach(part => res.push(part)));
    return res;
  }
  if (readsItemField(op, source, ctx)) return [{ operand: op, skip: true }];
  return [];
}

// The filters of a site's inArray calls. An operand that holds a filter is marked on the way (see
// itemFilterOperands), so the site's own rules leave it to the filter's site, and a call nested in
// a filter is found from that filter's site, not from this one.
export function takeInArrayConditions(site: ExpressionSite, index: SurveyIndex,
  options: ISurveyLintOptions): Array<InArrayCondition> {
  const res: Array<InArrayCondition> = [];
  if (!site.ast) return res;
  let ctx: FilterContext;
  // the calls come outermost first, so a filter is marked before the calls inside it are met
  const inFilters = new Set<Operand>();
  getFunctionOperands(site.ast).forEach(fn => {
    if (inFilters.has(fn)) return;
    const def = FUNCTION_NAME_ARGS.get((fn.functionName || "").toLowerCase());
    if (!def || def.scope !== "arrayItem") return;
    if (!ctx) ctx = { site: site, index: index, options: options, booleanFunctions: getBooleanFunctionNames() };
    const params = fn.paramValues || [];
    let conditionIndex = 2;
    const third = getConstString(params[2]);
    if (!!third && isReturnColumnParam(third, params[2])) conditionIndex = 3;
    const source = getArrayItemSource(params[0], index, site, options);
    getFilterParts(params[conditionIndex], source, ctx).forEach(part => {
      if (!!part.operand) {
        itemFilterOperands.set(part.operand, !!source && !part.skip ? "site" : "unknownItems");
        collectAllOperands(part.operand).forEach(op => inFilters.add(op));
      }
      if (!!source && !part.skip) {
        res.push({ text: part.text, container: source.record, map: source.map, fromOperand: !!part.operand });
      }
    });
  });
  return res;
}

// The references an expression depends on: its own, plus the ones its unquoted inArray filters
// read - the runtime evaluates such a filter in the expression's scope first (see
// neverGivesString), so a change of a survey name in it re-runs the expression. A name inside a
// string filter is no dependency, and neither is a name the item answers.
export function getDependencyRefs(site: ExpressionSite, index: SurveyIndex, options: ISurveyLintOptions): Array<ParsedRef> {
  const res = classifySiteRefs(site, index, options).slice();
  (site.operandFilterSites || []).forEach(filterSite => {
    const itemFrame = findFrame<ScopeFrameArrayItem>(filterSite.scope, "arrayItem");
    getDependencyRefs(filterSite, index, options).forEach(ref => {
      if (!!itemFrame && ref.segments.length > 0 && itemFrame.names.has(ref.segments[0].name)) return;
      res.push(ref);
    });
  });
  return res;
}

export function classifyNameRef(nameRef: NameRef, index: SurveyIndex, options: ISurveyLintOptions): ParsedRef {
  return classifyRef(nameRef.name, { owner: nameRef.owner, scope: nameRef.scope }, index, options);
}

export interface CarryForwardSource {
  source?: ElementRecord;
  // a nesting mode, no source: the path of names that finds the one question of that name, and the hint saying so
  suggestion?: string;
  hint?: string;
  // set when the name carried a row./panel. prefix; candidates are then the names
  // reachable through that prefix, not the survey-level question names
  scopePrefix?: string;
  candidates?: Array<string>;
}

// Mirrors QuestionRecordItem.findQuestionByName: inside a matrix row or a dynamic
// panel, "<variableName>.<name>" addresses a sibling within that row/panel and anything
// else falls through to the survey. The runtime compares that prefix case-sensitively,
// unlike an expression reference, so this does too. A question lookup by name, so the
// sub-elements by name, not the record's fields.
export function resolveCarryForwardSource(sourceName: string, owner: ElementRecord,
  index: SurveyIndex): CarryForwardSource {
  const vars = index.settings.expressionVariables;
  const scope = owner.scope || [];
  const rowPrefix = vars.row + ".";
  if (sourceName.indexOf(rowPrefix) === 0) {
    const frame = findFrame<ScopeFrameMatrixRow>(scope, "matrixRow");
    const inner = sourceName.substring(rowPrefix.length);
    return {
      source: frame ? getFrameNames(frame).first(inner) : undefined,
      scopePrefix: vars.row,
      candidates: frame ? getFrameNames(frame).names().map(name => rowPrefix + name) : [],
    };
  }
  const panelPrefix = vars.panel + ".";
  if (sourceName.indexOf(panelPrefix) === 0) {
    const frame = findFrame<ScopeFramePanelDynamic>(scope, "panelDynamic");
    const inner = sourceName.substring(panelPrefix.length);
    return {
      source: frame ? getFrameNames(frame).first(inner) : undefined,
      scopePrefix: vars.panel,
      candidates: frame ? getFrameNames(frame).names().map(name => panelPrefix + name) : [],
    };
  }
  if (!isNameScopeMode(index)) return { source: index.findByDataName(sourceName) };
  // a nesting mode: a name or a path of names, from the owner's name scope outwards
  const from = getOwnerNameScope(owner, index);
  const source = findFromNameScope(from, sourceName, index, record => record.kind === "question");
  if (!!source) return { source: source };
  const tail = sourceName.substring(sourceName.lastIndexOf(".") + 1);
  const target = getOnlyQuestionNamed(sourceName, index) || getOnlyQuestionNamed(tail, index);
  if (!target) return {};
  const path = getNamePathFrom(target, from, index);
  if (equalsCI(path, sourceName)) return {};
  return { suggestion: path, hint: scopedQuestionHint(target.name, target, "write its path \"" + path + "\".") };
}

export interface VariableComparison {
  variable: Variable;
  constSide: Operand;
  operator: string;
}

// Answers what a reference is worth when it names a source known at authoring time. Without
// one, a Variable is only ever a variable - which is how the rules read expressions until the
// constant sources are built.
export type ConstResolver = (variable: Variable) => ConstValue | undefined;

// A BinaryOperand with exactly one side that is still unknown at authoring time; the other side
// is returned as-is (it may be a Const, an ArrayOperand, a folded Variable, or any other operand
// - callers narrow). operators === undefined accepts any BinaryOperand.
export function matchVariableComparison(op: Operand, operators?: { [op: string]: boolean },
  resolve?: ConstResolver): VariableComparison | undefined {
  if (!(op instanceof BinaryOperand)) return undefined;
  if (operators && !operators[op.operator]) return undefined;
  const left = op.leftOperand;
  const right = op.rightOperand;
  const leftIsVar = left instanceof Variable && !getConstantOperandValue(left, resolve);
  const rightIsVar = right instanceof Variable && !getConstantOperandValue(right, resolve);
  if (leftIsVar && !rightIsVar) {
    return { variable: <Variable>left, constSide: right, operator: op.operator };
  }
  if (rightIsVar && !leftIsVar) {
    return { variable: <Variable>right, constSide: left, operator: op.operator };
  }
  return undefined;
}

// The operator as it reads from the variable side: "10 < {q}" constrains {q} from below just
// as "{q} > 10" does, and a caller that reasons about bounds needs the second form.
export function operatorFromVariableSide(op: BinaryOperand, match: VariableComparison): string {
  if (match.constSide === op.rightOperand) return op.operator;
  if (op.operator === "greater") return "less";
  if (op.operator === "less") return "greater";
  if (op.operator === "greaterorequal") return "lessorequal";
  if (op.operator === "lessorequal") return "greaterorequal";
  return op.operator;
}

// Variable extends Const, so a plain constant must exclude variables
function isPlainConst(op: Operand): boolean {
  return op instanceof Const && !(op instanceof Variable);
}

// The value of a single operand known at authoring time: a literal, or a reference the resolver
// folds.
export function getConstantOperandValue(op: Operand, resolve?: ConstResolver): ConstValue | undefined {
  if (op instanceof Variable) return !!resolve ? resolve(op) : undefined;
  return isPlainConst(op) ? { value: (<Const>op).correctValue } : undefined;
}

export function getConstValues(op: Operand, resolve?: ConstResolver): Array<any> | undefined {
  const single = getConstantOperandValue(op, resolve);
  // a reference folding to an array lists its members, exactly as an ArrayOperand
  // literal does - "{q} anyof {constArray}" compares member-by-member
  if (!!single) return Array.isArray(single.value) ? single.value.slice() : [single.value];
  if (op instanceof ArrayOperand) {
    const values: Array<any> = [];
    for (let i = 0; i < op.values.length; i++) {
      const item = getConstantOperandValue(op.values[i], resolve);
      if (!item) return undefined;
      values.push(item.value);
    }
    return values;
  }
  return undefined;
}

// best-effort: a single {var} op const comparison gives a concrete "set" step.
// The root is kept as written in the expression, not canonicalized.
export function buildTriggerSetStep(trigger: TriggerRecord, operators?: { [op: string]: boolean }): LintReproductionStep | undefined {
  const ast = trigger.expressionSite ? trigger.expressionSite.ast : undefined;
  if (!ast) return undefined;
  const match = matchVariableComparison(ast, operators);
  if (!match || !isPlainConst(match.constSide)) return undefined;
  const root = splitRefSegments(match.variable.variable)[0];
  if (!root || !root.name || root.name.indexOf(":") > -1) return undefined;
  return { set: { [root.name]: (<Const>match.constSide).correctValue } };
}

// What the core's own semantic check concludes about a condition.
export type CoreConditionVerdict =
  "alwaysFalse" | "alwaysTrue" | "notABoolean" | "meaninglessFragment";

// What folding the condition against the values known at authoring time concludes.
export type FoldConditionVerdict =
  "alwaysFalseViaConstants" | "alwaysTrueViaConstants" | "outOfRange" | "unsatisfiable";

export type ConditionSemanticsVerdict = CoreConditionVerdict | FoldConditionVerdict;

// The reason a verdict is reported under. The two vocabularies use the same words today,
// but they are separate contracts - a verdict is what the analysis concluded, a reason is
// what a host localizes on - so the mapping is written out rather than assumed. Declared as
// a full record, so a new verdict is a compile error here instead of a missing reason.
const VERDICT_REASONS: { [verdict in ConditionSemanticsVerdict]: string } = {
  alwaysFalse: SurveyLintReasons["expression/contradiction"].alwaysFalse,
  alwaysFalseViaConstants: SurveyLintReasons["expression/contradiction"].alwaysFalseViaConstants,
  outOfRange: SurveyLintReasons["expression/contradiction"].outOfRange,
  unsatisfiable: SurveyLintReasons["expression/contradiction"].unsatisfiable,
  alwaysTrue: SurveyLintReasons["expression/meaningless-condition"].alwaysTrue,
  alwaysTrueViaConstants: SurveyLintReasons["expression/meaningless-condition"].alwaysTrueViaConstants,
  notABoolean: SurveyLintReasons["expression/meaningless-condition"].notABoolean,
  meaninglessFragment: SurveyLintReasons["expression/meaningless-condition"].meaninglessFragment,
};

export function verdictToReason(verdict: ConditionSemanticsVerdict): string {
  return VERDICT_REASONS[verdict];
}

// A condition that can never hold, however that was established. Rules that act on
// unreachability test this instead of listing the verdicts themselves.
export function isAlwaysFalseVerdict(verdict: ConditionSemanticsVerdict | undefined): boolean {
  return verdict === "alwaysFalse" || verdict === "alwaysFalseViaConstants" ||
    verdict === "outOfRange" || verdict === "unsatisfiable";
}

// The verdict the core's own semantic check gives a condition, refined into which defect it is.
// Undefined when the core reports nothing, which keeps the linter at parity with
// Base.validateExpressions - including its deliberate silence on a lone boolean constant, the one
// form that is a switch the author meant rather than a defect.
//
// Only a condition is judged: a constant *expression* is legitimate (a calculated value of
// "1 + 2"), a constant *condition* is not.
export function getConditionSemanticsVerdict(site: ExpressionSite): CoreConditionVerdict | undefined {
  if (!isAnalyzableCondition(site)) return undefined;
  const ast = site.ast;
  const errors: Array<IExpressionError> = [];
  ast.addConditionSemanticErrors(errors);
  if (errors.length === 0) return undefined;
  // A condition built only from constants has its result fixed at authoring time, so it can be
  // evaluated without any answers: Const.evaluate() takes none, and the operands a constant tree
  // is made of ignore the process value they are handed. A function call is never constant
  // (FunctionOperand does not override isConstant), so nothing registered by the application runs
  // here - hasFunction() states that intent rather than relying on it.
  if (ast.isConstant() && !ast.hasFunction()) {
    const evaluated = tryEvaluate(ast);
    if (!evaluated) return "meaninglessFragment";
    return !!evaluated.value ? "alwaysTrue" : "alwaysFalse";
  }
  // Knowing the value beats knowing the shape, so this runs after the branch above: a constant
  // "1 + 1" is reported as alwaysTrue rather than as arithmetic. The core agrees - it adds the
  // arithmetic error only when the operand is not constant.
  if (ast instanceof BinaryOperand && ast.isArithmetic && !ast.isConjunction) {
    return "notABoolean";
  }
  return "meaninglessFragment";
}
