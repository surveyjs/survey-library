import { property } from "./decorators";
import { QuestionCommentModel } from "./question_comment";
import { QuestionFactory } from "./questionfactory";
import { RendererFactory } from "./rendererFactory";
import { Serializer } from "./jsonobject";
import { matrixDropdownColumnTypes } from "./question_matrixdropdowncolumn";
import { richTextCss } from "./rich-text/defaultCss";
import { getVisibleText } from "./rich-text/visible-text";
import { keyboardHint, IKeyboardHintData } from "./keyboard-hints";

export type RichTextToolbarVisibility = "always" | "onFocus" | "onTextSelection" | "never";

// A comment that edits and stores HTML. Registered with the rest of survey-core.
export class QuestionRichTextModel extends QuestionCommentModel {
  // "always": always visible, in the editor footer. This is the default.
  // "onFocus": floating toolbar shown while the editor has focus.
  // "onTextSelection": floating toolbar shown only while text is selected.
  // "never": no toolbar, formatting via keyboard shortcuts only.
  // A matrix cell defaults to "onTextSelection": the footer toolbar does not fit the row.
  @property() toolbarVisibility: RichTextToolbarVisibility;

  public getType(): string {
    return "richtext";
  }
  // The editor treats Ctrl and Cmd the same. The chip shows Ctrl, like the other hint keys.
  protected getKeyboardHintsCore(): IKeyboardHintData[] {
    const hints = [
      keyboardHint(this, "keyboardHintBoldText", ["ctrlB"]),
      keyboardHint(this, "keyboardHintItalicText", ["ctrlI"]),
      keyboardHint(this, "keyboardHintUnderlineText", ["ctrlU"])
    ];
    // Enter starts a paragraph or a list item in the block editor. Only the one-line editor advances on it.
    return this.acceptCarriageReturn ? hints : hints.concat(super.getKeyboardHintsCore());
  }
  // The limit and the counter are for the text a respondent sees, not for its tags.
  public updateRemainingCharacterCounter(newValue: string): void {
    super.updateRemainingCharacterCounter(getVisibleText(newValue, !this.acceptCarriageReturn));
  }
  // Comment theme classes (form box, input, grip). Rich-text names are added in updateCssClasses.
  protected getCssType(): string {
    return "comment";
  }
  public get resizeStyle(): "none" | "horizontal" | "vertical" | "both" {
    return this.renderedAllowResize ? "vertical" : "none";
  }
  // Ahead of the view-mode fallback, so display and read-only use the rich component too.
  // With no renderer registered, the comment textarea shows the stored value.
  public getComponentName(): string {
    const rich = RendererFactory.Instance.getRenderer("richtext", "default");
    if (rich !== "default") return rich;
    return "comment";
  }
  protected updateCssClasses(res: any, css: any): void {
    super.updateCssClasses(res, css);
    const grip = res.grip;
    for (const key in richTextCss) {
      if (key === "grip") continue;
      res[key] = richTextCss[key];
    }
    res.grip = grip ? grip + " " + richTextCss.grip : richTextCss.grip;
  }
}

// The column and its template question carry the cell default, so a matrix cell and the JSON
// of its column agree. A question in a matrix detail panel is not a cell and keeps "always".
function defaultToolbarVisibility(obj: any): RichTextToolbarVisibility {
  if (!obj) return "always";
  // The template exists before its column is attached to the matrix. isEditableTemplateElement
  // marks it then, so an explicit "always" is stored instead of matching an "always" default.
  if (obj.inMatrixMode || obj.isEditableTemplateElement) return "onTextSelection";
  if (isMatrixDropdownQuestion(obj.colOwner)) return "onTextSelection";
  return "always";
}
function isMatrixDropdownQuestion(question: any): boolean {
  return !!question && typeof question.getType === "function" && Serializer.isDescendantOf(question.getType(), "matrixdropdownbase");
}

Serializer.addClass(
  "richtext",
  [{
    name: "toolbarVisibility",
    default: "always",
    defaultFunc: defaultToolbarVisibility,
    choices: ["always", "onFocus", "onTextSelection", "never"]
  }],
  function () {
    return new QuestionRichTextModel("");
  },
  "comment"
);

QuestionFactory.Instance.registerQuestion("richtext", (name) => {
  return new QuestionRichTextModel(name);
});

matrixDropdownColumnTypes.richtext = {};
