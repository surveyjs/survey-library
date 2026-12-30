import * as React from "react";
import { Base, QuestionDateTimePickerModel } from "survey-core";
import { SurveyQuestionElementBase } from "./reactquestion_element";
import { ReactQuestionFactory } from "./reactquestion_factory";
import { SurveyActionBar } from "./components/action-bar/action-bar";
import { Popup } from "./components/popup/popup";
import "./components/calendar/calendar";
import "./components/time-sections/time-sections";
import "./components/datetime/datetime";

export class SurveyQuestionDateTimePicker extends SurveyQuestionElementBase {
  private inputs: Array<HTMLInputElement | null> = [];

  protected get question(): QuestionDateTimePickerModel {
    return this.questionBase as QuestionDateTimePickerModel;
  }
  protected getStateElement(): Base {
    return this.question;
  }
  // The input text is written to the DOM, not rendered as a value attribute.
  // Reading the hint still subscribes the component to the displayed parts.
  protected forceHiddenDependencies(): void {
    this.question.getMaskHintModels().forEach(hint => { hint.text; hint.tail; });
  }
  private getDisplayedTexts(): Array<string> {
    return this.question.getMaskHintModels().map(hint => hint.text);
  }
  private renderMaskHint(index: number): React.JSX.Element | null {
    const q = this.question;
    const hint = q.getMaskHintModel(index);
    if (!hint.tail) return null;
    return (
      <div className={q.cssClasses.maskHint} aria-hidden="true">
        <span className={q.cssClasses.maskHintOffset}>{hint.text}</span>
        <span>{hint.tail}</span>
      </div>
    );
  }
  private renderInput(index: number, id: string, placeholder: string): React.JSX.Element {
    const q = this.question;
    const input = (
      <input
        key={id}
        id={id}
        type="text"
        autoComplete="off"
        spellCheck="false"
        className={q.getControlClass()}
        placeholder={placeholder}
        disabled={q.isDisabledAttr}
        readOnly={q.isReadOnlyAttr}
        ref={(input) => { this.inputs[index] = input; }}
        onBlur={(event) => { q.onBlur(event); }}
        onFocus={(event) => { q.onFocus(event); }}
        onKeyDown={q.onKeyDown}
        onKeyUp={q.onKeyUp}
        aria-required={q.a11y_input_ariaRequired}
        aria-label={q.a11y_input_ariaLabel}
        aria-labelledby={q.a11y_input_ariaLabelledBy}
        aria-describedby={q.a11y_input_ariaDescribedBy}
        aria-invalid={q.a11y_input_ariaInvalid}
        aria-errormessage={q.a11y_input_ariaErrormessage}
      />
    );
    if (!q.getMaskHintModel(index).hasHint) return input;
    return (
      <div className={q.cssClasses.maskWrapper}>
        {input}
        {this.renderMaskHint(index)}
      </div>
    );
  }
  private renderField(index: number, id: string, placeholder: string): React.JSX.Element {
    const q = this.question;
    return (
      <div key={id} className={q.getFieldClass()}>
        {this.renderInput(index, id, placeholder)}
        <SurveyActionBar model={q.getEditorButtons(index)}></SurveyActionBar>
      </div>
    );
  }
  private renderFields(): React.JSX.Element | Array<React.JSX.Element> {
    const q = this.question;
    if (!q.range) {
      return this.renderField(0, q.inputId, q.renderedPlaceholder);
    }
    return [
      this.renderField(0, q.startInputId, q.renderedStartPlaceholder),
      <span key="separator" className={q.cssClasses.rangeSeparator}>{q.rangeSeparatorText}</span>,
      this.renderField(1, q.endInputId, q.renderedEndPlaceholder)
    ];
  }
  protected renderElement(): React.JSX.Element {
    const q = this.question;
    return (
      <div key={q.range ? "range" : "single"} className={q.getRootClass()} ref={(div) => this.setControl(div)}>
        {q.range ? <div className={q.cssClasses.fields}>{this.renderFields()}</div> : this.renderFields()}
        {q.isInputReadOnly ? null : <Popup model={q.popupModel}></Popup>}
      </div>
    );
  }
  componentDidMount(): void {
    super.componentDidMount();
    this.syncInputs();
  }
  componentDidUpdate(prevProps: any, prevState: any): void {
    super.componentDidUpdate(prevProps, prevState);
    this.syncInputs();
  }
  // The mask writes an entry in progress to the focused input directly; the model gets it on blur.
  private syncInputs(): void {
    const texts = this.getDisplayedTexts();
    this.inputs.forEach((input, index) => {
      const isFocused = !!input && input.ownerDocument.activeElement === input;
      if (!!input && !isFocused && index < texts.length && input.value !== texts[index]) {
        input.value = texts[index];
      }
    });
  }
}

ReactQuestionFactory.Instance.registerQuestion("datetimepicker", (props) => {
  return React.createElement(SurveyQuestionDateTimePicker, props);
});
