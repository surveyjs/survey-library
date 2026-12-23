import { Question, IVerifyDataContext } from "./question";
import { Serializer } from "./jsonobject";
import { property } from "./decorators";
import { Helpers } from "./helpers";
import { toCssClasses } from "./utils/cssClassBuilder";
import { LocalizableString } from "./localizablestring";
import { Base, ComputedUpdater } from "./base";
import { ActionContainer } from "./actions/container";
import { Action } from "./actions/action";

export interface ICharacterCounterAction extends Action {
  data: {
      counter: CharacterCounter,
      remainingCharacterCounter: string,
   };
}
export class CharacterCounter extends Base {
  @property() remainingCharacterCounter: string;
  public updateRemainingCharacterCounter(newValue: string, maxLength: number): void {
    this.remainingCharacterCounter = Helpers.getRemainingCharacterCounterText(newValue, maxLength);
  }
}

/**
 * A base class for the [Single-Line Input](https://surveyjs.io/form-library/documentation/questiontextmodel), [Long Text](https://surveyjs.io/form-library/documentation/questioncommentmodel), and [Rich Text](https://surveyjs.io/form-library/documentation/questionrichtextmodel) question types.
 */
export class QuestionTextBase extends Question {
  // The display value is the value (a mask depends on its settings, not on names)
  public hasDisplayTexts(): boolean { return false; }
  protected onPropertyValueChanged(name: string, oldValue: any, newValue: any): void {
    super.onPropertyValueChanged(name, oldValue, newValue);
    if (name === "maxLength") {
      this.updateRemainingCharacterCounter(this.value);
    }
  }
  protected isTextValue(): boolean {
    return true;
  }
  protected verifyValueCore(val: any, context: IVerifyDataContext): boolean {
    if (!super.verifyValueCore(val, context)) return false;
    // A custom widget and a question derived from this one, a JSON editor built on a comment question
    // for example, may keep a value of any shape, so only a numeric input reports the value shape.
    if (!context.checks.reportInvalidValueTypes || !!this.customWidget) return true;
    if (this.getValueType() !== "number" || this.isValueOfValueType(val)) return true;
    context.addIssue("invalidValueType", undefined, val, this);
    return false;
  }
  /**
   * The maximum text length measured in characters. Assign 0 if the length should be unlimited.
   *
   * Default value: -1 (inherits the actual value from the `SurveyModel`'s [`maxTextLength`](https://surveyjs.io/form-library/documentation/surveymodel#maxTextLength) property).
   *
   * [Long Text Demo](https://surveyjs.io/form-library/examples/add-open-ended-question-to-a-form/ (linkStyle))
   */
  @property() maxLength: number;
  public getMaxLength(): any {
    return Helpers.getMaxLength(this.maxLength, this.survey ? this.survey.maxTextLength : -1);
  }
  public characterCounter = new CharacterCounter();
  public updateRemainingCharacterCounter(newValue: string): void {
    this.characterCounter.updateRemainingCharacterCounter(newValue, this.getMaxLength());
  }

  /**
   * A placeholder for the input field.
   *
   * [View Demo](https://surveyjs.io/form-library/examples/text-entry-question/ (linkStyle))
   */
  @property({ localizable: true, onSet: (val, target) => target.resetRenderedPlaceholder() })
  public placeholder: string;
  public get placeHolder(): string { return this.placeholder; }
  public set placeHolder(val: string) { this.placeholder = val; }
  public get locPlaceHolder(): LocalizableString { return this.locPlaceholder; }

  public getType(): string {
    return "textbase";
  }
  isEmpty(): boolean {
    return super.isEmpty() || this.value === "";
  }
  /**
   * Specifies when to update the question value.
   *
   * Possible values:
   *
   * - `"onBlur"` - Updates the value after the input field loses focus.
   * - `"onTyping"` - Updates the value on every key press.
   * - `"default"` (default) - Inherits the value from the `SurveyModel`'s [`textUpdateMode`](https://surveyjs.io/form-library/documentation/surveymodel#textUpdateMode) property.
   *
   * > Do not use the `"onTyping"` mode if your survey contains many expressions. Expressions are re-evaluated each time a question value is changed. In `"onTyping"` mode, the question value changes frequently. This may cause performance degradation.
   */
  @property() textUpdateMode: string;
  protected getIsInputTextUpdate(): boolean {
    if (this.textUpdateMode == "default") return super.getIsInputTextUpdate();
    return this.textUpdateMode == "onTyping";
  }
  public get renderedPlaceholder(): string {
    const func = (): string => {
      return this.hasPlaceholder() ? this.placeHolder : undefined;
    };
    return this.getPropertyValue("renderedPlaceholder", undefined, func);
  }
  protected onReadOnlyChanged(): void {
    super.onReadOnlyChanged();
    this.resetRenderedPlaceholder();
  }
  public localeChanged(): void {
    super.localeChanged();
    this.resetRenderedPlaceholder();
  }
  protected supportEmptyValidation(): boolean { return true; }
  protected resetRenderedPlaceholder(): void {
    this.resetPropertyValue("renderedPlaceholder");
  }
  protected hasPlaceholder(): boolean {
    return !this.isReadOnly;
  }
  protected setNewValue(newValue: any): void {
    super.setNewValue(newValue);
    this.updateRemainingCharacterCounter(newValue);
  }
  protected setQuestionValue(newValue: any, updateIsAnswered: boolean = true): void {
    super.setQuestionValue(newValue, updateIsAnswered);
    this.updateRemainingCharacterCounter(newValue);
  }
  protected convertToCorrectValue(val: any): any {
    if (Array.isArray(val)) return val.join(this.getValueSeparator());
    return val;
  }
  protected getValueSeparator(): string { return ", "; }
  public getRootClass(): string {
    return toCssClasses(
      this.cssClasses.root,
      this.hasCssError() && this.cssClasses.onError,
      this.isDisabledStyle && this.cssClasses.rootDisabled,
      this.isReadOnlyStyle && this.cssClasses.rootReadOnly,
      this.isPreviewStyle && this.cssClasses.rootPreview
    );
  }
  public getControlClass(): string {
    return this.cssClasses.control;
  }

  //a11y
  public get isNewA11yStructure(): boolean {
    return true;
  }
  // EO a11y
  public onKeyDownPreprocess: (event: any) => void;
  private _inputActionsContainer: ActionContainer;
  protected createInputActions(): Array<Action> {
    const characterCounterAction: ICharacterCounterAction = new Action({
      component: "sv-character-counter",
      visible: new ComputedUpdater(() => !!this.getMaxLength()),
      data: {
        counter: this.characterCounter,
        remainingCharacterCounter: this.cssClasses.characterCounter
      }
    });
    return [characterCounterAction];
  }
  @property() _hasVisibleInputActions: boolean;
  public get hasVisibleInputActions(): boolean {
    return this.inputActionsContainer && this._hasVisibleInputActions;
  }
  protected createInputActionsContainer(): ActionContainer {
    const actionBar = new ActionContainer();
    actionBar.containerCss = this.cssClasses.group;
    actionBar.setActionsAppearance({ mode: "tertiary", style: "neutral", size: "small" });
    actionBar.actions = this.createInputActions();
    actionBar.registerFunctionOnPropertyValueChanged("isEmpty", () => {
      this._hasVisibleInputActions = actionBar.hasVisibleActions;
    });
    actionBar.flushUpdates();
    this._hasVisibleInputActions = actionBar.hasVisibleActions;
    return actionBar;
  }
  public get inputActionsContainer(): ActionContainer {
    if (!this._inputActionsContainer) {
      this._inputActionsContainer = Base.runUntracked(() => this.createInputActionsContainer());
    }
    return this._inputActionsContainer;
  }
  // The character counter watches the survey's maxTextLength. The disposed container stays in the field:
  // a renderer that reads it late gets no new container, which would subscribe again.
  public dispose(): void {
    super.dispose();
    if (!!this._inputActionsContainer) {
      this._inputActionsContainer.dispose();
    }
  }
  public updateElementCss(reNew?: boolean): void {
    super.updateElementCss(reNew);
    if (!!this._inputActionsContainer) {
      this._inputActionsContainer.containerCss = this.cssClasses.group;
    }
  }
}
Serializer.addClass(
  "textbase", [],
  function() {
    return new QuestionTextBase("");
  },
  "question"
);
