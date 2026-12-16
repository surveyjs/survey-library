import type { JsonObjectProperty } from "../jsonobject";
import { Serializer } from "../jsonobject";

// Only localizable strings are display text. name, locale, width and the rest stay plain.
// A string is one line; a text property already allows line breaks, so it becomes a block.
function setRichContentType(prop: JsonObjectProperty): void {
  if (!prop.isLocalizable || prop.isArray) return;
  if (prop.type === "string") prop.type = "inlinehtml";
  else if (prop.type === "text") prop.type = "html";
}

export function setupRichContent(...classNames: string[]): void {
  const names = classNames.length > 0 ? classNames : Serializer.getAllClasses();
  for (let i = 0; i < names.length; i++) {
    const cls = Serializer.findClass(names[i]);
    if (!cls) continue;
    const props = cls.properties;
    for (let j = 0; j < props.length; j++) setRichContentType(props[j]);
  }
}
