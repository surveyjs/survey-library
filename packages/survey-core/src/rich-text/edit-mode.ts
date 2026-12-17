import type { Base } from "../base";
import type { LocalizableString } from "../localizablestring";
import type { QuestionCommentModel } from "../question_comment";
import { Serializer } from "../jsonobject";

export type RichTextEditMode = "none" | "inline" | "block";

function hasProperty(obj: Base, name: string): boolean {
  const typeName = obj && typeof obj.getType === "function" ? obj.getType() : undefined;
  return !!typeName && !!name && !!Serializer.findProperty(typeName, name);
}

// The None, Other, Refuse, Don't know and Select All items own their text string, but its property
// (noneText, otherText...) is declared on the question. Resolve the object that declares the property.
export function getPropertyOwner(owner: Base, name: string): Base {
  if (!owner || hasProperty(owner, name)) return owner;
  const locOwner = (owner as any).locOwner;
  return hasProperty(locOwner, name) ? locOwner : owner;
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
