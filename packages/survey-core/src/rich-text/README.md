# Rich text

The rich-text API ships in `survey-core`. Loading the library registers a `richtext` question and the `RichText` helpers. It does not turn existing survey strings into HTML.

## Loading

```ts
import { QuestionRichTextModel, RichText } from "survey-core";
```

In a script tag the UMD build is `survey-core.js` and the helpers are also on `SurveyRichText`. The editor styles ship in `survey-core.css`.

## `richtext` question

`QuestionRichTextModel` extends the comment question. The answer is an HTML string. All comment properties still apply (`placeholder`, `rows`, `maxLength`, `autoGrow`, `allowResize`, `acceptCarriageReturn`, read-only, and display mode).

```json
{ "type": "richtext", "name": "notes", "title": "Notes", "toolbarVisibility": "onFocus" }
```

`toolbarVisibility` controls the formatting bar:

| Value | Behavior |
|---|---|
| `"always"` | Always visible in the footer. Default. |
| `"onFocus"` | Floating bar while the editor has focus. |
| `"onTextSelection"` | Floating bar only while text is selected. Default for a matrix cell. |
| `"never"` | No bar. Bold, italic, and underline still work from the keyboard (Ctrl/Cmd+B, I, U). |

`"always"` is the default and is omitted from JSON. A matrix dropdown or dynamic matrix cell defaults to `"onTextSelection"`.

With `acceptCarriageReturn: false` the editor is one line: no paragraphs and no lists. Otherwise it is a block editor.

The toolbar commands are bold, italic, underline, strikethrough, link, bulleted list, numbered list, and clear formatting. Lists are available only in block mode. A link must use `http://`, `https://`, or `mailto:`. Typing one converts it after a space or Enter, and when the field blurs. Pasting one converts it immediately. Pasting a link over selected text keeps that text and uses the pasted address. Hovering a link shows a bar under it: copy the address, the address, edit, and delete. Edit opens the link dialog, which edits the address and the link text. A command applied to a selection leaves that selection in place, so the same text can take another format and a bar shown on text selection stays open.

If the stored value contains markup the editor cannot change (a table, a style, a script), the question opens in source mode and shows the raw HTML. The respondent can choose "Edit as rich text", which drops the unsupported formatting. Blurring the field without that choice leaves the original value unchanged.

## `RichText` helpers

`RichText` is a static class. Loading survey-core does not subscribe it to `onTextMarkdown`.

### Render survey strings

A localizable string renders as HTML when its serializer type is `"html"` or `"inlinehtml"`. No `onTextMarkdown` handler is required.

- A property whose serializer type is `"html"` renders as a block (`<p>`, lists, line breaks).
- A property whose type is `"inlinehtml"` renders as one line (marks and links; blocks become `<br>`).
- Every other property, including ordinary `"text"` titles and descriptions, stays plain. Markdown is not interpreted.

Rendering needs a browser DOM. Without one (server-side rendering), these strings are rendered as plain text, so a server response shows the tags until the page renders in the browser.

`setupRichContent` opts the localizable properties of the named classes in at once. A property whose type is `"string"` becomes `"inlinehtml"`. A property whose type is `"text"` becomes `"html"`. With no arguments it does this for every class in the serializer.

```ts
import { setupRichContent } from "survey-core";

setupRichContent("survey", "page");
```

To opt a single property in, change its serializer type:

```ts
Serializer.findProperty("question", "title").type = "inlinehtml";
Serializer.findProperty("survey", "description").type = "html";
Serializer.findProperty("page", "description").type = "html";
Serializer.findProperty("itemvalue", "text").type = "inlinehtml";
```

Replace `RichText.getEditMode` to decide per string. It receives the owner, the property name, the `LocalizableString`, and the default mode, and must return `"none"`, `"inline"`, or `"block"`. `RichText.getStringEditMode(owner, name, locStr)` is the resolved mode.

An `onTextMarkdown` handler that sets `options.html` still replaces this rendering for that string. Call `RichText.sanitizeHtml` from the handler when you want the same cleanup.

### Sanitize

```ts
RichText.sanitizeHtml(html);                  // block
RichText.sanitizeHtml(html, { inline: true }); // one line
RichText.getDisallowedHtml(html);             // ["script", "style", "javascript", ...]
```

`sanitizeHtml` returns the subset the editor can store. `getDisallowedHtml` lists what was rejected and does not return the cleaned HTML. The allowed markup is:

- Marks: `strong`/`b`, `em`/`i`, `u`, `s`/`strike`/`del`. Synonyms are rewritten to `strong`, `em`, and `s`.
- Links: `a` with `http`, `https`, or `mailto`. `javascript:`, `data:`, and event handlers are removed. Kept links get `target="_blank"` and `rel="noopener noreferrer"`.
- Blocks: `p`, `div`, `br`, `ul`, `ol`, `li`. Nested lists are flattened.

Anything else is dropped and its text is kept. Tables and headings become paragraphs. `script`, `style`, and similar elements are removed entirely. In inline mode, paragraphs and list items become line breaks.

### Find stored markup the editor cannot keep

```ts
const issues = RichText.findUnsupported(survey);
// { element, name, locale, text }
```

This walks localizable strings that have HTML in any locale, plus `richtext` answers. Supported markup is not reported. Use it before changing a property type to `html` or `inlinehtml`, so existing tables, styles, and scripts are visible before display strips them.

### Attach an editor to any element

For a string editor outside a question, such as a property grid:

```ts
const handle = RichText.attachEditor(element, {
  mode: "inline",          // or "block"
  onInput: () => {},       // the element changed; read element.innerHTML yourself
  onState: () => {}        // toolbarOpen changed
});

handle.toolbar;            // ActionContainer
handle.toolbarOpen;        // true only while text is selected
handle.detach();
```

This editor does not read or write a question value. The host owns the HTML in the element. The toolbar is shown on text selection. `onInput` fires for edits; blur does not rewrite the element's HTML.

## Localization

`RichText.setRichTextStrings` patches the editor UI strings (toolbar labels, link dialog, source-mode notice):

```ts
RichText.setRichTextStrings({
  richTextBold: "Fett",
  richTextSourceMode: "Dieser Text enthält Formatierung, die der Editor nicht ändern kann."
});
```

The keys are `richTextToolbar`, `richTextBold`, `richTextItalic`, `richTextUnderline`, `richTextStrikethrough`, `richTextLink`, `richTextBulletedList`, `richTextNumberedList`, `richTextClearFormatting`, `richTextLinkUrl`, `richTextLinkText`, `richTextRemoveLink`, `richTextCopyLink`, `richTextEditLink`, `richTextLinkPlaceholder`, `richTextLinkInvalid`, `richTextSourceMode`, and `richTextEditAnyway`.
