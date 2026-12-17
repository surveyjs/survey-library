import type { Base } from "../base";
import type { LocalizableString } from "../localizablestring";
import { getDefaultEditMode, getDeclaredProperty } from "./edit-mode";
import type { RichTextEditMode } from "./edit-mode";
import { sanitizeHtml } from "./sanitizer";

// Canonical tags compare equal to the input, but plain text would show those tags.
// Equality alone would skip them. A tag or a character reference the HTML parser would read is not plain text.
export function renderedHtml(text: string, inline: boolean): string | undefined {
  const html = sanitizeHtml(text, { inline: inline });
  if (html !== text || /<[A-Za-z/!?]|&(#|[A-Za-z])/.test(html)) return html;
  return undefined;
}

type StringEditModeResolver = (
  owner: Base,
  name: string,
  locStr: LocalizableString,
  defaultMode: RichTextEditMode
) => RichTextEditMode;

// RichText.getEditMode is replaceable. Until that class is loaded, the serializer type decides.
let stringEditModeResolver: StringEditModeResolver;

export function setStringEditModeResolver(resolver: StringEditModeResolver): void {
  stringEditModeResolver = resolver;
}

// html and inlinehtml properties. undefined leaves the string on the plain-text path.
export function htmlForProperty(stringOwner: Base, name: string, text: string): string | undefined {
  if (!stringOwner || !name || !text) return undefined;
  const declared = getDeclaredProperty(stringOwner, name);
  const locStr = typeof stringOwner.getLocalizableString === "function" ? stringOwner.getLocalizableString(name) : undefined;
  const defaultMode = getDefaultEditMode(declared.owner, declared.name, locStr);
  const mode = stringEditModeResolver
    ? stringEditModeResolver(declared.owner, declared.name, locStr, defaultMode)
    : defaultMode;
  if (mode === "none") return undefined;
  return renderedHtml(text, mode !== "block");
}
