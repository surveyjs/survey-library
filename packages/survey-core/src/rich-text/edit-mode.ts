import type { Base } from "../base";
import type { LocalizableString } from "../localizablestring";
import type { QuestionCommentModel } from "../question_comment";
import { Serializer } from "../jsonobject";

export type RichTextEditMode = "none" | "inline" | "block";

function hasProperty(obj: Base, name: string): boolean {
  const typeName = obj && typeof obj.getType === "function" ? obj.getType() : undefined;
  return !!typeName && !!name && !!Serializer.findProperty(typeName, name);
}

function isTypeOf(obj: any, typeName: string): boolean {
  return !!obj && typeof obj.getType === "function" && obj.getType() === typeName;
}

const panelDynamicNames: { [name: string]: string } = { title: "templateTitle", description: "templateDescription" };

// A string can belong to one object while its property is declared on another one. Resolve the property:
// - the None, Other, Refuse, Don't know and Select All items: noneText, otherText... of the question;
// - a column's template question and the input of a multiple text item: title of the column or the item;
// - the template of a dynamic panel and the panels made from it: templateTitle and templateDescription.
export function getDeclaredProperty(owner: Base, name: string): { owner: Base, name: string } {
  const obj = owner as any;
  if (!obj) return { owner: owner, name: name };
  if (obj.isPanel) {
    const question = !obj.parent && !!panelDynamicNames[name] ? obj.parentQuestion : undefined;
    if (isTypeOf(question, "paneldynamic")) return { owner: question, name: panelDynamicNames[name] };
  }
  const holder = isTypeOf(obj.locOwner, "matrixdropdowncolumn") ? obj.locOwner : isTypeOf(obj.data, "multipletextitem") ? obj.data : undefined;
  if (holder && hasProperty(holder, name)) return { owner: holder, name: name };
  if (!hasProperty(owner, name) && hasProperty(obj.locOwner, name)) return { owner: obj.locOwner, name: name };
  return { owner: owner, name: name };
}

export function getDefaultEditMode(owner: Base, name: string, _locStr?: LocalizableString): RichTextEditMode {
  const typeName = owner && typeof owner.getType === "function" ? owner.getType() : undefined;
  const type = typeName && name ? Serializer.findProperty(typeName, name)?.type : undefined;
  if (type === "inlinehtml") return "inline";
  if (type === "html") return "block";
  return "none";
}

export function getCommentEditMode(question: QuestionCommentModel): RichTextEditMode {
  return question.acceptCarriageReturn === false ? "inline" : "block";
}
