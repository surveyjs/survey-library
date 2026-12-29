import { property } from "./decorators";
import { QuestionCommentModel } from "./question_comment";
import { QuestionFactory } from "./questionfactory";
import { RendererFactory } from "./rendererFactory";
import { Serializer } from "./jsonobject";
import { matrixDropdownColumnTypes } from "./question_matrixdropdowncolumn";
import { richTextCss } from "./rich-text/defaultCss";
import { getVisibleText } from "./rich-text/visible-text";
import { keyboardHint, advanceKeyboardHints, IKeyboardHintData } from "./keyboard-hints";

export type RichTextToolbarVisibility = "always" | "onFocus" | "onTextSelection" | "never";

/**
 * The Rich Text question lets respondents format their answers with bold, italics, links, and lists. SurveyJS stores each answer as an HTML string in the survey data.
 *
 * [Demo: Rich Text Question](https://surveyjs.io/form-library/examples/rich-text-question/ (linkStyle))
 *
 * Rich Text questions work out of the box. To enable rich text formatting in supported titles, descriptions, and other UI text, call `setupRichContent()` before you create the survey:
 *
 * ```js
 * import { SurveyModel, setupRichContent } from "survey-core";
 *
 * setupRichContent();
 *
 * const survey = new SurveyModel({
 *   title: "<strong>Customer feedback</strong>",
 *   elements: [
 *     {
 *       type: "comment",
 *       name: "feedback",
 *       title: "What could we <strong>improve</strong>?",
 *       description: "Please include <em>one example</em>."
 *     }
 *   ]
 * });
 * ```
 *
 * [Demo: Rich Text in Survey Content](https://surveyjs.io/form-library/examples/rich-text-in-survey-content/ (linkStyle))
 *
 * [Demo: Rich Text Editing in Survey Creator](https://surveyjs.io/survey-creator/examples/rich-text-editing/ (linkStyle))
 */
export class QuestionRichTextModel extends QuestionCommentModel {
  /**
   * Specifies when the formatting toolbar appears while respondents edit a Rich Text answer.
   *
   * Possible values:
   *
   * - `"always"` (default) &mdash; Keeps the toolbar visible below the editing area.
   * - `"onFocus"` &mdash; Show a floating toolbar when the editor receives focus.
   * - `"onTextSelection"` &mdash; Shows a floating toolbar when respondents select text in the editor.
   * - `"never"` &mdash; Hides the toolbar. Respondents can use keyboard shortcuts for bold, italics, and underline.
   *
   * [Demo: Rich Text Question](https://surveyjs.io/form-library/examples/rich-text-question/ (linkStyle))
   */
  @property() toolbarVisibility: RichTextToolbarVisibility;

  public getType(): string {
    return "richtext";
  }
  // The editor treats Ctrl and Cmd the same. The chip shows Ctrl, like the other hint keys.
  // Enter inserts a new line unless auto-advance takes it; then Shift+Enter keeps the line break.
  protected getKeyboardHintsCore(): IKeyboardHintData[] {
    const hints = [
      keyboardHint(this, "keyboardHintBoldText", ["ctrlB"]),
      keyboardHint(this, "keyboardHintItalicText", ["ctrlI"]),
      keyboardHint(this, "keyboardHintUnderlineText", ["ctrlU"])
    ];
    if (!this.canAdvanceOnEnter()) {
      hints.push(keyboardHint(this, "keyboardHintNewLineText", ["enter"]));
      return hints;
    }
    if (this.acceptCarriageReturn) {
      hints.push(keyboardHint(this, "keyboardHintNewLineText", ["shiftEnter"]));
    }
    return hints.concat(advanceKeyboardHints(this));
  }
  // The limit and the counter are for the text a respondent sees, not for its tags.
  public updateRemainingCharacterCounter(newValue: string): void {
    // Without a limit there is no counter. The visible text needs the HTML parsed, which is slow, and this runs
    // on every value change.
    const text = this.getMaxLength() > 0 ? getVisibleText(newValue, !this.acceptCarriageReturn) : newValue;
    super.updateRemainingCharacterCounter(text);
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
