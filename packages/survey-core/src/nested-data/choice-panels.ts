import type { IElement } from "../base-interfaces";
import type { Question, IQuestionPlainData } from "../question";
import type { IPlainDataOptions } from "../interfaces/serialization-interfaces";
import type { PanelModelBase } from "../panel";

// The select question that holds el's choice panels: el, or a custom question's content question (the custom
// question's getPanels() creates none); null when el has none.
function getChoicePanelSelect(el: any): any {
  if (!el.isQuestion) return null;
  const select = el.contentQuestion || el;
  return typeof select.supportElementsInChoice === "function" && select.supportElementsInChoice() ? select : null;
}
// A choice panel holds no key itself (walkKeyLevel reaches its questions only), so an empty one changes no index.
// item.panel creates one on a read, as a shown choice or a matrix column's listeners do, many times on a load.
export function isEmptyChoicePanel(el: IElement): boolean {
  return !el.isQuestion && !!(<any>el).choiceItem && (<PanelModelBase><any>el).elements.length === 0;
}
// Whether a choice panel shares its question's data: a matrix cell's stay on the survey.
function isOnQuestionData(panel: PanelModelBase, question: any): boolean {
  return (panel.data || null) === (question.data || null);
}
// The created choice panels of a select question or of a custom question's content question, only those that share
// the question's data. callback returns true to stop; returns whether it stopped.
export function forEachChoicePanel(el: any, callback: (panel: PanelModelBase) => boolean | void): boolean {
  const select = getChoicePanelSelect(el);
  return !!select && select.getPanels().some((panel: PanelModelBase): boolean => isOnQuestionData(panel, el) && callback(panel) === true);
}

/* The plain data item of a question, then the items of its shown choice panels' questions, each right after its
   select question. Only the panels of selected choices: a deselected choice's value, kept until clearInvisibleValues
   clears it, is not listed. Only for a question whose choice panels' values are not survey keys: inside a nesting
   container or a record. At the top level they stay extra data keys of SurveyModel.getPlainData. */
export function addPlainDataWithChoicePanels(question: Question, options: IPlainDataOptions, res: Array<IQuestionPlainData>): void {
  const item = question.getPlainData(options);
  if (!!item) res.push(item);
  // The choice panels of forEachChoicePanel, only the shown ones.
  const select = getChoicePanelSelect(question);
  if (!select) return;
  select.choices.forEach((choice: any): void => {
    const panel: PanelModelBase = choice.createdPanel;
    if (!panel || !choice.isPanelShowing || !isOnQuestionData(panel, question)) return;
    panel.questions.forEach((q: Question): void => addPlainDataWithChoicePanels(q, options, res));
  });
}
