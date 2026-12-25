import type { Question, SurveyModel } from "survey-core";
import { getEntryIndexOf, getEntryObjects, isDynamicContainer, isDynamicMatrix } from "./interview-dynamic";

// The address of an input names it in answer(name, value), in errors[].name and in the answered map:
// "email" at the top level, "medications[0].dose" in an entry of a dynamic panel or matrix,
// "matrix.row1.column1" in a matrix dropdown, "contact.email" in a multiple text or a composite, and
// any nesting of those. getAddress() writes addresses and resolveAddress() reads them; nothing else
// composes one.
//
// The grammar is the twin of the tester's (src/tester/test-targets.ts). The two cannot import each
// other, so interviewAddressTests.ts pins them against each other. Two differences are deliberate:
// an entry is indexed among the entries shown (visiblePanels / visibleRows), as the summary step's
// "remove" and "edit" index them, where the tester counts every panel; and a segment that holds ".",
// "[", "]" or a quote is a JSON string ('contact."e.mail"'), which the tester has no form for.

// The one ceiling of the interview. A question's depth is the number of containers above it, so a
// root is at depth 0. Nothing deeper than MAX_NESTING_DEPTH exists for the interview: getAddress()
// writes no address for it, parseAddress() reads none, and the inventory (interview-items.ts) and the
// detail-panel pass (interview-detail.ts) stop at the ceiling. No survey reaches it; it stops a cycle
// in a broken model from hanging the caller. Same value as the tester's MAX_TARGET_DEPTH.
export const MAX_NESTING_DEPTH = 20;
// A segment is written bare unless it carries one of the characters the grammar itself uses.
const BARE_SEGMENT_REGEX = /^[^.[\]"]+$/;
const DIGITS_REGEX = /^\d+$/;

interface IInterviewAddressSegment {
  name: string;
  // the entry of a dynamic container the next segment lives in
  index?: number;
}

interface IInterviewAddressResolution {
  question?: Question;
  // The text is malformed, or an index is past the entries there are now. The second is not
  // "unknown": the summary step's "add" action makes the entry exist, not an answer to an address.
  isBad?: boolean;
}

// Names are arbitrary text, "__proto__" and "constructor" included. A lookup without a prototype
// reads undefined for a missing name, and a write never lands on a shared built-in.
export function createNameLookup<T>(): { [name: string]: T } {
  return Object.create(null);
}

// Derived from the model, never remembered: each container above the question adds its name and the
// entry the question sits in. Undefined when a container of the chain cannot be addressed: no address
// is better than one that resolves to another input.
export function getAddress(question: Question): string | undefined {
  if (!question || !question.name) return undefined;
  let path = quoteSegment(question.name);
  let current: any = question;
  // One hop per container above the question: the loop reads a parent MAX_NESTING_DEPTH times at
  // most, and a question at the ceiling returns on the check after the last hop.
  for (let depth = 0; depth <= MAX_NESTING_DEPTH; depth++) {
    const parent: any = getParentContainer(current);
    if (!parent) return path;
    if (!parent.name) return undefined;
    const segment = getContainerSegment(parent, current);
    if (segment === undefined) return undefined;
    path = quoteSegment(parent.name) + segment + "." + path;
    current = parent;
  }
  return undefined;
}

// The name a panel's own errors are reported under - a required panel left empty, an onValidatePanel
// error. A panel is not an input and the grammar has no segment for it, so it is named the way a
// question in its place would be: its name at the top level, "people[0].contact" inside an entry.
// "question" is a question inside the panel, and it supplies the entry. A panel with no name - the
// panel of an entry, a choice's panel - is reported under the entry, or under the owner of the choice.
export function getPanelAddress(panel: any, question: Question): string | undefined {
  const container = getParentContainer(question);
  let prefix = "";
  if (!!container) {
    const containerAddress = getAddress(container);
    const segment = getContainerSegment(container, question);
    if (!containerAddress || segment === undefined) return undefined;
    prefix = containerAddress + segment;
  }
  if (!!panel.name) return (!!prefix ? prefix + "." : "") + quoteSegment(panel.name);
  if (!!prefix) return prefix;
  return !!question.parentQuestion ? getAddress(question.parentQuestion) : undefined;
}

// The container a question is an input of: its parentQuestion, except for a question inside a choice
// of a radiogroup or a checkbox. The model makes the select question its parentQuestion, so that the
// inputPerPage mode walks it as a step of its owner, but its value stays at the top level of data.
// For the interview it is a root, addressed by its bare name. Every parent hop of the interview goes
// through here rather than reading parentQuestion.
export function getParentContainer(question: Question): Question | undefined {
  const parent: any = !!question ? question.parentQuestion : undefined;
  if (!parent || isInChoiceOf(question, parent)) return undefined;
  return parent;
}

// A choice panel carries its choice (ChoiceItem.createPanel sets "choiceItem" on it), and the choice
// names its owner. Static panels between the question and the choice panel are walked through.
function isInChoiceOf(question: Question, owner: Question): boolean {
  let node: any = question.parent;
  for (let depth = 0; depth < MAX_NESTING_DEPTH && !!node; depth++) {
    const choice = node.choiceItem;
    if (!!choice) return choice.choiceOwner === owner;
    node = node.parent;
  }
  return false;
}

// What identifies, inside the parent, the entry the child belongs to. "" for a container whose
// children are named and unique - a multiple text, a composite, a single-choice matrix, whose
// synthesized row question is named after the row.
function getContainerSegment(parent: any, child: any): string | undefined {
  if (isDynamicContainer(parent)) {
    const index = getEntryIndexOf(parent, child);
    // An entry segment: "medications" and 0 give "medications[0]".
    return index < 0 ? undefined : "[" + index + "]";
  }
  // The one container whose inputs are not questions of the JSON: the mode synthesizes a radiogroup
  // or a checkbox per row, named after the row, so the row needs no segment of its own.
  if (isSingleChoiceMatrix(parent)) return "";
  const rows = getVisibleRows(parent);
  if (!!rows) {
    // The cell's own row: setSurveyImpl(row) is what a cell question was built with, so "data" is
    // the row it belongs to.
    const index = rows.indexOf(child.data);
    if (index >= 0) {
      const rowName = getRowName(rows[index]);
      // A row segment: "matrix" and "row1" give "matrix.row1"; a name with a delimiter is quoted.
      return rowName === undefined ? undefined : "." + quoteSegment(rowName);
    }
    // A cell of no visible row - a total row, a row a rowsVisibleIf hides - has no address, as the
    // tester has no name for it.
    return undefined;
  }
  return "";
}

function isSingleChoiceMatrix(question: any): boolean {
  return !!question && typeof question.getMatrixSingleInputQuestions === "function";
}

function getVisibleRows(question: any): Array<any> | undefined {
  return !!question && Array.isArray(question.visibleRows) ? question.visibleRows : undefined;
}

function getRowName(row: any): string | undefined {
  const name = !!row ? row.rowName : undefined;
  if (name === undefined || name === null || String(name) === "") return undefined;
  return String(name);
}

function quoteSegment(name: string): string {
  return BARE_SEGMENT_REGEX.test(name) ? name : JSON.stringify(name);
}

// The grammar, read back. Returns undefined for anything the format does not accept: an empty
// segment, an unterminated quote, an index that is not a run of digits, a stray bracket.
function parseAddress(text: string): Array<IInterviewAddressSegment> | undefined {
  if (typeof text !== "string" || text.length === 0) return undefined;
  const res: Array<IInterviewAddressSegment> = [];
  let pos = 0;
  while(pos < text.length) {
    const name = readSegmentName(text, pos);
    if (!name) return undefined;
    pos = name.pos;
    const segment: IInterviewAddressSegment = { name: name.value };
    if (text.charAt(pos) === "[") {
      const close = text.indexOf("]", pos);
      const digits = close < 0 ? "" : text.substring(pos + 1, close);
      if (close < 0 || !DIGITS_REGEX.test(digits)) return undefined;
      segment.index = parseInt(digits, 10);
      pos = close + 1;
    }
    res.push(segment);
    // The grammar refuses an address it would never write: nothing deeper than the ceiling exists.
    if (res.length > MAX_NESTING_DEPTH + 1) return undefined;
    if (pos === text.length) return res;
    if (text.charAt(pos) !== ".") return undefined;
    pos++;
    // A trailing "." has no segment after it.
    if (pos === text.length) return undefined;
  }
  return undefined;
}

function readSegmentName(text: string, pos: number): { value: string, pos: number } | undefined {
  if (text.charAt(pos) === "\"") {
    let i = pos + 1;
    while(i < text.length) {
      const char = text.charAt(i);
      if (char === "\\") { i += 2; continue; }
      if (char === "\"") {
        try {
          const value = JSON.parse(text.substring(pos, i + 1));
          return typeof value === "string" && value.length > 0 ? { value: value, pos: i + 1 } : undefined;
        } catch(e) {
          return undefined;
        }
      }
      i++;
    }
    return undefined;
  }
  let end = pos;
  while(end < text.length && ".[]\"".indexOf(text.charAt(end)) < 0) {
    end++;
  }
  return end > pos ? { value: text.substring(pos, end), pos: end } : undefined;
}

// Walks the live structure, not the mode's navigation list or the interview's inventory: a revisit
// may name a question of a complete, valid panel, which getSingleInputQuestions() leaves out, and
// whether an address names anything must not depend on where the respondent stands.
export function resolveAddress(survey: SurveyModel, text: string): IInterviewAddressResolution {
  const segments = parseAddress(text);
  if (!segments) return { isBad: true };
  let current: any = undefined;
  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i];
    if (i > 0 && isEntryMissing(current, segment.name)) return { isBad: true };
    current = i === 0 ? (<any>survey).getQuestionByName(segment.name) : resolveChild(current, segment.name);
    if (!current) return {};
    if (segment.index !== undefined) {
      const entries = getEntries(current);
      // An index on something that holds no entries is a malformed address, and an index past the
      // entries there are now is one too: the summary step's "add" is how an entry comes into being.
      if (!entries || segment.index >= entries.length) return { isBad: true };
      current = entries[segment.index];
    }
  }
  // A panel of a dynamic panel or a row of a matrix is a container, not an input: "medications[0]"
  // names something real and answers nothing.
  return isQuestion(current) ? { question: current } : {};
}

// A dynamic container is followed by the index of an entry, and a matrix dropdown by the name of a
// row. "medications.dose", "items.quantity" and "matrix.column1" leave the entry out, and what they
// name exists once per entry: the address is malformed, not a way to say "the first one". A name after
// a matrix dropdown that is neither a row nor a column - a hidden row, a typo - names nothing.
function isEntryMissing(obj: any, name: string): boolean {
  if (isDynamicContainer(obj)) return true;
  if (!isMatrixDropdown(obj) || !!findRowByName(obj.visibleRows, name)) return false;
  const columns: Array<any> = Array.isArray(obj.columns) ? obj.columns : [];
  return columns.some(column => !!column && column.name === name);
}

// The matrix whose rows are named: a question with visibleRows that is neither of the other two. A
// panel has visibleRows as well - its layout rows - and is not a question.
function isMatrixDropdown(obj: any): boolean {
  return isQuestion(obj) && !!getVisibleRows(obj) && !isDynamicMatrix(obj) && !isSingleChoiceMatrix(obj);
}

function resolveChild(obj: any, name: string): any {
  if (!obj) return undefined;
  if (isSingleChoiceMatrix(obj)) {
    return findByName(obj.getMatrixSingleInputQuestions(undefined, true), name);
  }
  // A matrix dropdown names its rows and nothing else (isEntryMissing).
  if (isMatrixDropdown(obj)) return findRowByName(obj.visibleRows, name);
  // A panel and a row of a matrix both answer getQuestionByName, and a row answers it for its cells
  // and for the questions of its detail panel.
  if (typeof obj.getQuestionByName === "function") {
    const question = obj.getQuestionByName(name);
    if (!!question) return question;
  }
  // A multiple text names its editors, a composite its content questions.
  if (typeof obj.getNestedQuestions === "function") {
    return findByName(obj.getNestedQuestions(true, false), name);
  }
  return undefined;
}

function getEntries(obj: any): Array<any> | undefined {
  return isDynamicContainer(obj) ? getEntryObjects(obj) : undefined;
}

function findByName(questions: Array<any>, name: string): any {
  if (!Array.isArray(questions)) return undefined;
  for (let i = 0; i < questions.length; i++) {
    if (!!questions[i] && questions[i].name === name) return questions[i];
  }
  return undefined;
}

function findRowByName(rows: Array<any>, name: string): any {
  for (let i = 0; i < rows.length; i++) {
    if (getRowName(rows[i]) === name) return rows[i];
  }
  return undefined;
}

// getValueType() is declared by Question and by nothing else the resolution can land on: a panel of
// a dynamic panel and a row of a matrix are both containers of questions and neither has one.
function isQuestion(obj: any): boolean {
  return !!obj && typeof obj.getValueType === "function";
}
