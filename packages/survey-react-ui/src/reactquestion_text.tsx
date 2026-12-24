import * as React from "react";
import { SurveyQuestionUncontrolledElement } from "./reactquestion_element";
import { QuestionTextModel } from "survey-core";
import { ReactQuestionFactory } from "./reactquestion_factory";
import { SurveyActionBar } from "./components/action-bar/action-bar";

export class SurveyQuestionText extends SurveyQuestionUncontrolledElement<
  QuestionTextModel
> {
  //controlRef: React.RefObject<HTMLInputElement>;
  constructor(props: any) {
    super(props);
    //this.controlRef = React.createRef();
  }
  protected renderInput() {
    const inputClass = (this.question as QuestionTextModel).getControlClass();

    const placeholder = this.question.renderedPlaceholder;
    if (this.question.isReadOnlyRenderDiv()) {
      return <div>{this.question.inputValue}</div>;
    }
    const input = (
      <input
        id={this.question.inputId}
        // disabled={this.isDisplayMode}
        disabled={this.question.isDisabledAttr}
        readOnly={this.question.isReadOnlyAttr}
        className={inputClass}
        type={this.question.inputType}
        //ref={this.controlRef}
        ref={(input) => (this.setControl(input))}
        style={this.question.inputStyle}
        maxLength={this.question.getMaxLength()}
        min={this.question.renderedMin}
        max={this.question.renderedMax}
        step={this.question.renderedStep}
        size={this.question.inputSize}
        placeholder={placeholder}
        list={this.question.dataListId}
        autoComplete={this.question.autocomplete}
        spellCheck={this.question.spellcheck}
        onBlur={(event) => { this.question.onBlur(event); }}
        onFocus={(event) => { this.question.onFocus(event); }}
        onChange={this.question.onChange}
        onClick={this.question.readOnlyBlocker}
        onPointerDown={this.question.readOnlyBlocker}
        onKeyUp={this.question.onKeyUp}
        onKeyDown={this.question.onKeyDown}
        onCompositionUpdate={(event) => this.question.onCompositionUpdate(event.nativeEvent)}
        aria-required={this.question.a11y_input_ariaRequired}
        aria-label={this.question.a11y_input_ariaLabel}
        aria-labelledby={this.question.a11y_input_ariaLabelledBy}
        aria-describedby={this.question.a11y_input_ariaDescribedBy}
        aria-invalid={this.question.a11y_input_ariaInvalid}
        aria-errormessage={this.question.a11y_input_ariaErrormessage}
      />
    );
    if (!this.question.maskHintModel.hasHint) return input;
    return (
      <div className={this.question.cssClasses.maskWrapper}>
        {input}
        {this.renderMaskHint()}
      </div>
    );
  }
  protected renderMaskHint(): React.JSX.Element | null {
    const hint = this.question.maskHintModel;
    if (!hint.tail) return null;
    return (
      <div className={this.question.cssClasses.maskHint} aria-hidden="true">
        <span className={this.question.cssClasses.maskHintOffset}>{hint.text}</span>
        <span>{hint.tail}</span>
      </div>
    );
  }
  protected renderGroup(): React.JSX.Element {
    return this.question.hasVisibleInputActions ? <SurveyActionBar model={this.question.inputActionsContainer}></SurveyActionBar> : null;
  }
  protected renderElement(): React.JSX.Element {
    return (
      <div className={this.question.getRootClass()} onClick={(event) => this.question.onContainerClick(event as any as Event)}>
        {this.renderInput()}
        {this.renderDataList()}
        {this.renderGroup()}
      </div>
    );
  }
  protected setValueCore(newValue: any) {
    this.question.inputValue = newValue;
  }
  protected getValueCore(): any {
    return this.question.maskHintModel.text;
  }
  private renderDataList(): React.JSX.Element | null {
    if (!this.question.dataListId) return null;
    var items = this.question.dataList;
    if (items.length == 0) return null;
    var options: Array<React.JSX.Element> = [];
    for (var i = 0; i < items.length; i++) {
      options.push(<option key={"item" + i} value={items[i]}></option>);
    }
    return <datalist id={this.question.dataListId}>{options}</datalist>;
  }
  componentDidUpdate(prevProps: any, prevState: any): void {
    super.componentDidUpdate(prevProps, prevState);
    if (this.question && this.question instanceof QuestionTextModel) {
      this.question?.updateInputValueFromMask();
    }
  }
  // protected updateDomElement() {
  //   this.control = this.controlRef.current;
  //   super.updateDomElement();
  // }
}

ReactQuestionFactory.Instance.registerQuestion("text", (props) => {
  return React.createElement(SurveyQuestionText, props);
});
