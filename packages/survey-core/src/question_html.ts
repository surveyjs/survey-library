import { QuestionNonValue } from "./questionnonvalue";
import { Serializer } from "./jsonobject";
import { property } from "./decorators";
import { QuestionFactory } from "./questionfactory";
import { LocalizableString } from "./localizablestring";
import { toCssClasses } from "./utils/cssClassBuilder";

/**
  * A class that describes the HTML question type. Unlike other question types, HTML cannot have a title or value.
 *
 * [View Demo](https://surveyjs.io/form-library/examples/questiontype-html/ (linkStyle))
 */
export class QuestionHtmlModel extends QuestionNonValue {
  public ignoreHtmlProgressing: boolean;
  public getType(): string {
    return "html";
  }
  public getProcessedText(text: string, context?: any, encodeHtml?: boolean): string {
    if (this.ignoreHtmlProgressing) return text;
    return super.getProcessedText(text, context, encodeHtml);
  }
  /**
   * HTML markup to display.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/add-html-form-field/ (linkStyle))
   *
   * > If you get the markup from a third party, ensure that it does not contain malicious code.
   */
  @property({ localizable: { onCreate: (obj: QuestionHtmlModel, locStr: LocalizableString) => {
    locStr.isHtmlMarkup = true;
    locStr.onGetTextCallback = (str: string): string => {
      return !!obj.survey && !obj.ignoreHtmlProgressing
        ? obj.processHtml(str)
        : str;
    };
    // It processes the names of its own text. An onProcessHtml handler can read any value: then the survey
    // refreshes every string
    locStr.isTextCallbackPure = true;
  } } }) html: string;

  public get processedHtml() {
    return this.processHtml(this.html);
  }
  private processHtml(html: string): string {
    return this.survey ? this.survey.processHtml(html, "html-question") : this.html;
  }
  public get isNewA11yStructure(): boolean {
    return true;
  }
  public get renderCssRoot(): string {
    return toCssClasses(this.cssClasses.root, this.getIsNested() && this.cssClasses.nested) || undefined;
  }
  public get renderedHtml(): string {
    return this.getLocStringHtml(this.locHtml);
  }
}
Serializer.addClass(
  "html",
  [
    { name: "html:html", serializationProperty: "locHtml" },
    { name: "showNumber", visible: false },
    { name: "state", visible: false },
    { name: "titleLocation", visible: false },
    { name: "descriptionLocation", visible: false },
    { name: "errorLocation", visible: false },
    { name: "indent", visible: false },
    { name: "width", visible: false },
  ],
  function () {
    return new QuestionHtmlModel("");
  },
  "nonvalue"
);
QuestionFactory.Instance.registerQuestion("html", name => {
  return new QuestionHtmlModel(name);
});
