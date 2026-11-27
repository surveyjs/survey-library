import { DomDocumentHelper, Question, SurveyModel } from "survey-core";

// The DOM attribute every renderer puts on a question's root node. It is the only DOM
// contract the collaboration feature relies on, so it lives in one place.
export const QUESTION_ROOT_SELECTOR = "[data-name]";

export interface ICommittedEditor {
  question: Question;
  // The TOP-LEVEL question this editor belongs to. For an editor inside a composite it
  // is the composite, not the nested question; for a plain question it IS the question.
  top: Question;
  // The key that question's value travels under - its value name, not its `name`: the
  // two differ as soon as a schema sets valueName, and the wire speaks value names.
  // Inside a nesting container it is the container's key.
  topName: string;
  // The keys from the value under topName down to the edited question's value: [] for a
  // top-level question, ["street"] for a composite's field or a container's question.
  path: Array<string>;
  // The answer itself, or the question's comment / "Other" box.
  field: "value" | "comment";
  text: string;
}

// Resolves the text editor the local user currently has focus in, if any.
//
// Matching is by element id: survey-core renders the answer input with question.inputId
// and the comment box with question.commentId. The answer match is additionally
// restricted to `textbase` descendants (the text and comment question types), because
// other types reuse inputId for controls that are NOT the answer - a dropdown puts it on
// its filter box, where the typed text is a search string that must never become a value.
//
// Deliberately NOT survey.getAllQuestions(_, _, true): that call runs
// page.onFirstRendering() on EVERY page, which would defeat lazyRenderEnabled on every
// single remote keystroke. Instead we walk up to the outermost [data-name] node - the
// top-level question - and ask IT for its nested questions. survey-core implements that
// walk for every composite type, so this still finds editors inside composite components,
// matrix rows (the real visibleRows cells, not the column templates), dynamic panels and
// multipletext items, without this module knowing anything about the schema.
function findFocusedEditor(survey: SurveyModel): ICommittedEditor | null {
  const doc = DomDocumentHelper.getDocument();
  if (!doc) return null;
  const el = doc.activeElement as HTMLInputElement | HTMLTextAreaElement;
  if (!el || (el.tagName !== "INPUT" && el.tagName !== "TEXTAREA") || !el.id) return null;

  let node: Element | null = el.closest ? el.closest(QUESTION_ROOT_SELECTOR) : null;
  if (!node) return null;
  let parent = node.parentElement ? node.parentElement.closest(QUESTION_ROOT_SELECTOR) : null;
  while(!!parent) {
    node = parent;
    parent = node.parentElement ? node.parentElement.closest(QUESTION_ROOT_SELECTOR) : null;
  }
  const top = findQuestionOfNode(survey, node);
  if (!top) return null;

  const candidates = top.getNestedQuestions(false, true, true);
  for (let i = 0; i < candidates.length; i++) {
    const question: any = candidates[i];
    const field = question.inputId === el.id && question.isDescendantOf("textbase") ? "value"
      : (question.commentId === el.id ? "comment" : undefined);
    if (!field) continue;
    // Inside a nesting container the top question's value is a key of the container's object.
    const topPath = top.getDataPath();
    const path = topPath.slice(1);
    if (question !== top) path.push(question.getValueName());
    const topName = topPath.length > 1 ? topPath[0] : top.getValueName();
    return { question: candidates[i], top: top, topName: topName, path: path, field: field, text: el.value };
  }
  return null;
}

// The question a rendered question root stands for. Its data-name is the question's bare
// name, which in a nesting mode the survey resolves only for its own questions: an inner
// question is reached by its path of names, and a bare name may find the survey's
// namesake. The node's id is the question's renderedId, so it settles which one it is.
// A node with no id (not drawn by a renderer) is taken by its name, as before.
export function findQuestionOfNode(survey: SurveyModel, node: Element): Question | null {
  const name = node.getAttribute("data-name");
  if (!name) return null;
  const byName = survey.getQuestionByName(name);
  const id = node.id;
  if (!id || (!!byName && byName.renderedId === id)) return byName;
  // Top-level questions only, so no page is rendered for the walk.
  const questions = survey.getAllQuestions(false, false, false);
  for (let i = 0; i < questions.length; i++) {
    if (questions[i].name === name && questions[i].renderedId === id) return questions[i];
  }
  return byName;
}

// Commits the focused editor's on-screen text into the model.
//
// SurveyJS commits a text input only on blur (textUpdateMode defaults to "onBlur"), so
// mid-typing the characters exist ONLY in the DOM - the model still holds the previous
// value. That is harmless until something repaints, and applying a peer's answer does
// exactly that: properties change on the SurveyModel, the question tree re-renders, and
// the renderer writes the model value back over the focused input (it diffs against the
// live DOM value and never checks document.activeElement). The half-typed answer
// disappears - which is what made a peer ticking checkboxes wipe whatever someone else
// was typing.
//
// Committing first makes model and DOM agree, so that write is skipped and both the text
// and the caret survive.
//
// This deliberately goes through the normal setters, so it emits like any other local
// edit. It must NOT be silent: an unsent value would also stop blur from changing
// anything, onValueChanged would never fire for it, and the answer would never reach the
// peers at all.
//
// inputValue rather than value where it exists: its setter unmasks masked input and
// coerces the question's value type, so handing it raw DOM text is safe. Types without it
// (comment) take the text as their value.
// Returns what it committed, so the caller can tell whether the rescued text shares a
// key with the message it is about to apply - see writeEditorText.
export function commitFocusedEditor(survey: SurveyModel): ICommittedEditor | null {
  const focused = findFocusedEditor(survey);
  if (!focused) return null;
  writeEditorText(focused);
  return focused;
}

// Writes a committed editor's text back into the model.
//
// Called twice for one remote message when the peer's value lands on the SAME key the
// rescued text belongs to, which only happens inside a composite: its whole object
// travels under one key, so applying the peer's object replaces the field being typed.
// Re-writing the text afterwards is what keeps the caret's own field with the person
// typing it, while every other field of the composite comes from the peer.
export function writeEditorText(committed: ICommittedEditor): void {
  const editor: any = committed.question;
  if (committed.field === "comment") {
    if (editor.comment !== committed.text) editor.comment = committed.text;
  } else if ("inputValue" in editor) {
    if (editor.inputValue !== committed.text) editor.inputValue = committed.text;
  } else if (editor.value !== committed.text) {
    editor.value = committed.text;
  }
}
