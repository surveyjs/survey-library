import type { ISurvey } from "../base-interfaces";
import type { PanelModelBase } from "../panel";
import type { Question } from "../question";

// How records are built: a records question (QuestionRecordsModel: a dynamic panel, a matrix) builds them from its
// template, and a record item holds each one. nested-data reads a records question through IRecordsOwner and does
// not import the class.
export interface IRecordsOwner {
  // The panel the records are built from: a dynamic panel's template, a matrix's detail panel in any
  // detailPanelMode (it is the records' shape, shown or not); undefined while the question has none.
  getRecordsTemplate(): PanelModelBase;
}
// A records question, told by its member.
function asRecordsOwner(el: any): IRecordsOwner {
  return !!el && el.isQuestion && typeof el.getRecordsTemplate === "function" ? el : null;
}
// A records question's template: the name scope it opens, and the panel a template check compares with; undefined
// for another question.
export function getRecordsTemplate(el: any): PanelModelBase {
  const owner = asRecordsOwner(el);
  return !!owner ? owner.getRecordsTemplate() : undefined;
}
// A record item (a dynamic panel's item, a matrix row), told by a member only QuestionRecordItem has: an
// ObjectDataScope check would match a composite's scope too.
export const isRecordItem = (data: any): boolean => typeof data?.getVariableName === "function";
// The records question a template is built for: a dynamic panel's template has it as its parent question, a matrix's
// detail panel template as its design owner.
function getTemplateOwner(panel: PanelModelBase): Question {
  const owners: Array<any> = [panel.selectedElementInDesign, panel.parentQuestion];
  for (const owner of owners) {
    if (getRecordsTemplate(owner) === panel) return owner;
  }
  return null;
}
// A dynamic panel's template, or a matrix's detail panel template.
export function isRecordTemplate(panel: PanelModelBase): boolean {
  return !!getTemplateOwner(panel);
}
// A template's records question is its owner; a record panel's is its record item's (a dynamic panel's new panel
// has none before its item is created). null for an element that is not a panel.
export function getRecordsOwner(el: any): Question {
  if (!el || !el.isPanel) return null;
  const panel: PanelModelBase = el;
  const owner = getTemplateOwner(panel);
  if (!!owner) return owner;
  const data: any = !panel.parent ? panel.data : null;
  return isRecordItem(data) ? data.data : null;
}
// A detail panel template has no survey, nor has a template inside one: the walk climbs the design owners to
// one that has. It follows the design owner, so a choice panel in a detail panel template finds it too.
export function getTemplateOwnerSurvey(panel: PanelModelBase): ISurvey {
  let el: any = panel;
  for (;;) {
    while(!!el.parent) el = el.parent;
    const owner: any = el.selectedElementInDesign;
    if (!owner || owner === el) return undefined;
    if (!!owner.survey) return owner.survey;
    el = owner;
  }
}
