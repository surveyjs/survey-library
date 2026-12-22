import { Question, IConditionObject, ValidationContext } from "./question";
import { Serializer } from "./jsonobject";
import { SurveyError } from "./survey-error";

/**
 * A base class for question types that cannot have a value ([Html](https://surveyjs.io/form-library/documentation/questionhtmlmodel), [Image](https://surveyjs.io/form-library/documentation/questionimagemodel), [Filter](https://surveyjs.io/form-library/documentation/questionfiltermodel)).
 *
 * This class does not implement new functionality&mdash;it only redefines default values of certain properties inherited from the [`Question`](https://surveyjs.io/form-library/documentation/question) class.
 */
export class QuestionNonValue extends Question {
  public hasDisplayTexts(): boolean { return false; }
  constructor(name: string) {
    super(name);
  }
  public get supportClearTitleAction(): boolean {
    return false;
  }
  public getType(): string {
    return "nonvalue";
  }
  protected get supportsQuestionView(): boolean {
    return false;
  }
  public get hasInput(): boolean {
    return false;
  }
  // It stores no value, so there is nothing to filter by.
  public get isFilterable(): boolean {
    return false;
  }
  // A non-value question shows no title by default. A descendant that does - the Filter control -
  // answers true here instead of re-implementing Question's title logic.
  protected get supportTitle(): boolean { return false; }
  public get hasTitle(): boolean {
    return this.supportTitle ? super.hasTitle : false;
  }
  public get isValueSortable(): boolean {
    return false;
  }
  public getTitleLocation(): string {
    return this.supportTitle ? super.getTitleLocation() : "";
  }
  public get hasComment(): boolean {
    return false;
  }
  protected validateElementCore(context: ValidationContext): boolean {
    return true;
  }
  public getAllErrors(): Array<SurveyError> {
    return [];
  }
  public supportAutoAdvance(): boolean {
    return false;
  }
  public addConditionObjectsByContext(
    objects: Array<IConditionObject>,
    context: any
  ) { }
  public getConditionJson(operator: string = null, path: string = null): any {
    return null;
  }
  public get ariaRole(): string {
    return null;
  }
  public get ariaRequired(): any {
    return null;
  }
}
Serializer.addClass(
  "nonvalue",
  [
    { name: "allowClear:boolean", visible: false, isSerializable: false },
    { name: "title", visible: false },
    { name: "description", visible: false },
    { name: "valueName", visible: false },
    { name: "enableIf", visible: false },
    { name: "defaultValue", visible: false },
    { name: "correctAnswer", visible: false },
    { name: "clearIfInvisible", visible: false },
    { name: "isRequired", visible: false, isSerializable: false },
    { name: "requiredErrorText", visible: false },
    { name: "readOnly", visible: false },
    { name: "requiredIf", visible: false },
    { name: "validators", visible: false },
    { name: "titleLocation", visible: false },
    { name: "showTitle", visible: false, isSerializable: false },
    { name: "showCommentArea", visible: false },
    { name: "useDisplayValuesInDynamicTexts", alternativeName: "useDisplayValuesInTitle", visible: false },
  ],
  function () {
    return new QuestionNonValue("");
  },
  "question"
);
