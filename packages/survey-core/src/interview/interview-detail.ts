import type { Question, SurveyModel } from "survey-core";
import { MAX_NESTING_DEPTH } from "./interview-address";
import { getEntryObjects, isDynamicPanel } from "./interview-dynamic";
import { getRootQuestions } from "./interview-items";

// The one place a row's detail panel is brought into being. A matrix row creates its detail panel
// lazily, so until something asks for it the row's questions are the cells alone: the first
// description of a matrix with a detail panel would list the cells only. The interview creates the missing panels.
//
// Only inside a call that writes, before it settles, never in a read: creating a panel fires the
// host's onCreateDetailPanelCallback, runs surveyLoadCallback, applies a defaultValue and may send a
// choicesByUrl request. row.ensureDetailPanel() is no UI gesture: the row is not expanded and
// onMatrixDetailPanelVisibleChanged does not fire, where row.showDetailPanel() would expand it.

// hasPanel reads hasDetailPanel(row), which honors detailPanelMode, detailElements and the matrix's
// onHasDetailPanelCallback: a row the host excluded gets no panel from the interview either.
function ensureRowDetailPanel(row: any): void {
  if (!row || typeof row.ensureDetailPanel !== "function") return;
  if (!!row.detailPanel || row.hasPanel !== true) return;
  row.ensureDetailPanel();
}

// The panel of every visible row that has one, in every matrix the interview can reach. Per question
// the panels come first and the nested questions second, so a matrix inside a panel this pass has
// just created is reached in the same pass. A second pass over the same model creates nothing.
export function ensureDetailPanels(survey: SurveyModel): void {
  // The questions inside the selected choices are roots too, so a matrix among them gets its panels.
  getRootQuestions(survey).forEach(question => ensureInQuestion(question, 0));
}

// "depth" is the number of containers above the question (interview-address.ts). A container at the
// ceiling is not described inside, so no panel of its rows is created either.
function ensureInQuestion(question: Question, depth: number): void {
  if (depth >= MAX_NESTING_DEPTH) return;
  const target: any = question;
  if (Array.isArray(target.visibleRows)) {
    target.visibleRows.forEach((row: any) => ensureRowDetailPanel(row));
  }
  // The first read builds the panels of a dynamic panel nobody has rendered, and the nested walk
  // below reads the ones already built: a matrix in a panel nobody has read yet is reached all the
  // same, in the call that made the panel exist.
  if (isDynamicPanel(question)) getEntryObjects(question);
  question.getNestedQuestions(true, false).forEach(child => ensureInQuestion(child, depth + 1));
}
