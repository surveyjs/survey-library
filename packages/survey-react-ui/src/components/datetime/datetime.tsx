import * as React from "react";
import { Base, QuestionDateTimePickerModel } from "survey-core";
import { ReactElementFactory } from "../../element-factory";
import { SurveyElementBase } from "../../reactquestion_element";
import { SurveyCalendar } from "../calendar/calendar";
import { List } from "../list/list";
import { SurveyTimeSections } from "../time-sections/time-sections";

interface IDateTimeProps {
  model: QuestionDateTimePickerModel;
}

export class SurveyDateTime extends SurveyElementBase<IDateTimeProps, any> {
  public get model(): QuestionDateTimePickerModel {
    return this.props.model;
  }
  protected getStateElement(): Base {
    return this.model;
  }
  protected renderElement(): React.JSX.Element {
    const sections = this.model.timeView === "multiSection";
    return (
      <div className="sv-datetime">
        <SurveyCalendar model={this.model.calendarViewModel}></SurveyCalendar>
        <div className="sv-datetime__time">
          {sections
            ? <SurveyTimeSections model={this.model.timeSectionsModel}></SurveyTimeSections>
            : <List model={this.model.timeListModel}></List>}
        </div>
      </div>
    );
  }
}

ReactElementFactory.Instance.registerElement("sv-datetime", (props) => {
  return React.createElement(SurveyDateTime, props);
});
