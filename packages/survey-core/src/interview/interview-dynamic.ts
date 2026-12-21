import type { Question } from "survey-core";

// The one place that knows a dynamic container is a dynamic panel or a dynamic matrix. To the interview
// the two are the same thing, a list of entries that grows and shrinks, and the model spells it twice:
// visiblePanels / visibleRows, panelCount / rowCount, addPanel / addRow. Every read or write that
// depends on the spelling is here, with the branch inside, and the rest of the interview asks these
// functions. A leaf: it imports nothing of the interview, so every module may import it.

// Static panels inside an entry, not containers: the bound only stops a cycle in a broken model. It is
// not the ceiling of interview-address.ts, and importing that one would close an import cycle.
const MAX_PANEL_WALK = 20;

// Duck-typed, as the tester duck-types the same shapes: a dynamic container is known by the fact that
// it holds entries one adds, not by a table of type strings that a custom question type registered
// under another name would fall out of. A question, because PanelModelBase declares an addPanel of its
// own, so a page, a static panel and the panel of an entry all have one, and the panel of an entry
// does reach these checks (interview-address.ts isEntryMissing). isQuestion reads nothing and builds
// nothing.
function isQuestionWith(question: any, method: string): boolean {
  return !!question && question.isQuestion === true && typeof question[method] === "function";
}

export function isDynamicPanel(question: any): boolean {
  return isQuestionWith(question, "addPanel");
}

export function isDynamicMatrix(question: any): boolean {
  return isQuestionWith(question, "addRow");
}

// A container whose value is a list that grows and shrinks - a dynamic panel, a dynamic matrix. Its
// entries a respondent adds and removes one at a time, so it owns a summary step: the list of entries
// with add / remove / edit that the mode itself offers. By the method alone, never by visiblePanels or
// visibleRows: reading either builds the entries of a question nobody has rendered, and a template's
// own nested question must never be built by a look.
export function isDynamicContainer(question: any): boolean {
  return isDynamicPanel(question) || isDynamicMatrix(question);
}

// A dynamic panel or a dynamic matrix whose records belong to a data source (the records layer's
// public "dataSource"). The source owns them: the question refuses writes to its value, it may page
// them on its own terms, and the records are in survey.data only for some sources. The interview does
// not support it yet (OPEN 32): the container is one unsupported item with reason "dataSource", and
// nothing below it is an item. Duck-typed, as hasChoiceElements is.
export function hasDataSource(question: Question): boolean {
  const target: any = question;
  return !!target && !!target.dataSource;
}

// What the interviewee sees, in the order they see it: visiblePanels with templateVisibleIf applied,
// visibleRows with rowsVisibleIf applied. Read on a live container only: the first read builds the
// entries of a container nobody has rendered.
export function getEntryObjects(container: Question): Array<any> {
  const target: any = container;
  const res = isDynamicPanel(target) ? target.visiblePanels : target.visibleRows;
  return Array.isArray(res) ? res : [];
}

// The position, among the entries shown, of the entry that holds the child. -1 when no shown entry
// does: a cell of a total row, a row a rowsVisibleIf hides.
export function getEntryIndexOf(container: Question, child: any): number {
  const entries = getEntryObjects(container);
  if (!isDynamicPanel(container)) {
    // The cell's own row: setSurveyImpl(row) is what a cell question was built with, so "data" is the
    // row it belongs to.
    return entries.indexOf(child.data);
  }
  // The question may sit in a static panel inside the panel of the dynamic panel, so the parent chain
  // is walked until one of the panels is reached.
  let node = child.parent;
  for (let depth = 0; depth < MAX_PANEL_WALK && !!node; depth++) {
    const index = entries.indexOf(node);
    if (index > -1) return index;
    node = node.parent;
  }
  return -1;
}

export function removeEntry(container: Question, entry: any): void {
  const target: any = container;
  if (isDynamicPanel(target)) {
    // confirmDelete left undefined: the non-UI branch, no dialog - and nobody answers a dialog in Node.
    target.removePanel(entry);
    return;
  }
  // The index is the row's position now, not the one the agent sent; false skips the prompt. The call
  // still checks canRemoveRows and notifies the single-input mode.
  const index = target.visibleRows.indexOf(entry);
  if (index >= 0) target.removeRow(index, false);
}
