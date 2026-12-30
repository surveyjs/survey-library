import * as React from "react";
import { Base, LocalizableString, QuestionDateTimePickerModel } from "survey-core";
import { SurveyElementBase, SurveyQuestionElementBase } from "./reactquestion_element";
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
  // Reading it here still subscribes the component to the draft properties.
  protected forceHiddenDependencies(): void {
    this.getRenderedTexts();
  }
  private getRenderedTexts(): Array<string> {
    const q = this.question;
    return q.isRange ? [q.renderedStartInputValue, q.renderedEndInputValue] : [q.renderedInputValue];
  }
  private renderInput(index: number, id: string, placeholder: string): React.JSX.Element {
    const q = this.question;
    return (
      <input
        key={id}
        id={id}
        type="text"
        autoComplete="off"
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
        aria-label={q.isRange ? q.getRangeInputAriaLabel(index) : q.a11y_input_ariaLabel}
        aria-labelledby={q.isRange ? q.getRangeInputAriaLabelledBy(index) : q.a11y_input_ariaLabelledBy}
        aria-describedby={q.a11y_input_ariaDescribedBy}
        aria-invalid={q.a11y_input_ariaInvalid}
        aria-errormessage={q.a11y_input_ariaErrormessage}
      />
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
  // A range field with its caption (Start / End) over it
  private renderRangePart(index: number, id: string, placeholder: string, labelId: string, locLabel: LocalizableString): React.JSX.Element {
    const q = this.question;
    return (
      <div key={id + "_part"} className={q.cssClasses.rangePart}>
        <label id={labelId} htmlFor={id} className={q.getRangeLabelClass()}>{SurveyElementBase.renderLocString(locLabel)}</label>
        {this.renderField(index, id, placeholder)}
      </div>
    );
  }
  private renderFields(): React.JSX.Element | Array<React.JSX.Element> {
    const q = this.question;
    if (!q.isRange) {
      return this.renderField(0, q.inputId, q.renderedPlaceholder);
    }
    return [
      this.renderRangePart(0, q.startInputId, q.renderedStartPlaceholder, q.startLabelId, q.locRangeStartLabel),
      <span key="separator" className={q.cssClasses.rangeSeparator}>{q.rangeSeparatorText}</span>,
      this.renderRangePart(1, q.endInputId, q.renderedEndPlaceholder, q.endLabelId, q.locRangeEndLabel)
    ];
  }
  protected renderElement(): React.JSX.Element {
    const q = this.question;
    return (
      <div key={q.isRange ? "range" : "single"} className={q.getRootClass()} ref={(div) => this.setControl(div)}>
        {q.isRange ? <div className={q.cssClasses.fields}>{this.renderFields()}</div> : this.renderFields()}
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
    const texts = this.getRenderedTexts();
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
