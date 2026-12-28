import * as React from "react";
import { ActionContainer, QuestionRecordsModel } from "survey-core";
import { ReactElementFactory } from "../element-factory";
import { SvgIcon } from "./svg-icon/svg-icon";
import { SurveyActionBar } from "./action-bar/action-bar";

interface IRecordsNothingFoundProps {
  question: QuestionRecordsModel;
  // Buttons under the message (a dynamic panel's Add), centered as in its No entries placeholder.
  toolbar?: ActionContainer;
}

/* What a records question shows in place of its records while a Filter Control's search or filter leaves none
   (QuestionRecordsModel.showNothingFound). The text is hidden from screen readers: the status region of the records
   container announces it (recordsStatusText). The buttons are not. */
export class RecordsNothingFound extends React.Component<IRecordsNothingFoundProps, any> {
  render(): React.JSX.Element {
    const question = this.props.question;
    const css = question.cssClasses;
    return (
      <div className={css.nothingFound}>
        <SvgIcon className={css.nothingFoundIcon} iconName="icon-search-24x24" size={"auto"}></SvgIcon>
        <div aria-hidden="true">{question.nothingFoundText}</div>
        {this.props.toolbar ? <SurveyActionBar model={this.props.toolbar}></SurveyActionBar> : null}
      </div>
    );
  }
}

ReactElementFactory.Instance.registerElement("sv-records-nothing-found", (props) => {
  return React.createElement(RecordsNothingFound, props);
});
