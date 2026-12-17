import type { JsonObjectProperty } from "../jsonobject";
import { Serializer } from "../jsonobject";
import { SurveyModel } from "../survey";

// Only localizable strings are display text. name, locale, width and the rest stay plain.
// Rich content is the markdown text: a string created with useMarkdown false stays plain.
// A string is one line; a text property already allows line breaks, so it becomes a block.
function setRichContentType(prop: JsonObjectProperty, sample: any): void {
  if (!prop.isLocalizable || prop.isArray) return;
  if (prop.type !== "string" && prop.type !== "text") return;
  if (!hasMarkdown(sample, prop)) return;
  prop.type = prop.type === "string" ? "inlinehtml" : "html";
}

function hasMarkdown(sample: any, prop: JsonObjectProperty): boolean {
  if (!sample) return false;
  let loc = prop.serializationProperty ? sample[prop.serializationProperty] : undefined;
  if (!loc && typeof sample.getLocalizableString === "function") {
    loc = sample.getLocalizableString(prop.name);
  }
  return !!loc && !!loc.useMarkdown;
}

// survey and question register no creator. A descendant still builds the same localizable strings.
function createSample(className: string): any {
  const direct = Serializer.createClass(className);
  if (direct) return direct;
  const children = Serializer.getChildrenClasses(className, true);
  for (let i = 0; i < children.length; i++) {
    const child = Serializer.createClass(children[i].name);
    if (child) return child;
  }
  if (className.toLowerCase() === "survey") return new SurveyModel();
  return null;
}

export function setupRichContent(...classNames: string[]): void {
  const names = classNames.length > 0 ? classNames : Serializer.getAllClasses();
  for (let i = 0; i < names.length; i++) {
    const cls = Serializer.findClass(names[i]);
    if (!cls) continue;
    const sample = createSample(names[i]);
    const props = cls.properties;
    for (let j = 0; j < props.length; j++) setRichContentType(props[j], sample);
    if (sample && typeof sample.dispose === "function") sample.dispose();
  }
}
