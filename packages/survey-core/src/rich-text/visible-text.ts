import { DomDocumentHelper } from "../global_variables_utils";
import { sanitizeHtml } from "./sanitizer";

const BLOCK_TAGS: { [tag: string]: boolean } = { p: true, li: true, div: true, h1: true, h2: true, h3: true, h4: true, h5: true, h6: true };

export function visibleText(root: HTMLElement): string {
  let out = "";
  const walk = (node: Node, isRoot: boolean): void => {
    if (node.nodeType === 3) {
      const text = node.textContent || "";
      if (!text) return;
      out += text;
      return;
    }
    if (node.nodeType !== 1) return;
    const tag = (node as Element).tagName.toLowerCase();
    if (tag === "br") {
      if ((node as HTMLElement).hasAttribute("data-rt-pad") || holdsEmptyLine(node as HTMLElement, root)) return;
      out += "\n";
      return;
    }
    if (!isRoot && BLOCK_TAGS[tag] && out) out += "\n";
    const children = node.childNodes;
    for (let i = 0; i < children.length; i++) walk(children[i], false);
  };
  walk(root, true);
  return out;
}

// The only break of a paragraph or a list item keeps that line open for the caret. The block is the line
// break already, so the break is not one more character.
function holdsEmptyLine(br: HTMLElement, root: HTMLElement): boolean {
  const parent = br.parentNode as HTMLElement;
  return !!parent && parent !== root && BLOCK_TAGS[parent.tagName.toLowerCase()] && parent.childNodes.length === 1;
}

// The text of a stored value as the editor shows it.
export function getVisibleText(html: string, inline: boolean): string {
  if (!html || !DomDocumentHelper.isAvailable()) return html;
  const holder = DomDocumentHelper.createElement("div");
  holder.innerHTML = sanitizeHtml(String(html), { inline: inline });
  return visibleText(holder);
}
