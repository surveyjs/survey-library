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
  protected getStateElements(): Array<Base> {
    if (!this.model.hasDateTimeTabs) return [this.model];
    return ([this.model] as Array<Base>).concat(this.model.dateTimeTabSources);
  }
  private renderTab(tab: string, text: string): React.JSX.Element {
    const selected = this.model.dateTimeTab === tab;
    return (
      <button type="button" role="tab" key={tab}
        id={this.model.getDateTimeTabId(tab)}
        aria-selected={selected}
        aria-controls={this.model.getDateTimeTabPanelId(tab)}
        tabIndex={selected ? 0 : -1}
        className={"sv-datetime__tab" + (selected ? " sv-datetime__tab--selected" : "")}
        onClick={() => this.model.selectDateTimeTab(tab)}
        onKeyDown={(event) => this.model.onDateTimeTabKeyDown(event.nativeEvent)}>
        <span className="sv-datetime__tab-text">{text}</span>
      </button>
    );
  }
  private renderTabPanel(tab: string, className: string, content: React.JSX.Element): React.JSX.Element {
    const hidden = this.model.dateTimeTab !== tab;
    return (
      <div role="tabpanel" id={this.model.getDateTimeTabPanelId(tab)} aria-labelledby={this.model.getDateTimeTabId(tab)}
        className={className + (hidden ? " sv-datetime__panel--hidden" : "")}>
        {content}
      </div>
    );
  }
  // A phone sheet: the Date | Time tabs, then the calendar or the time
  private renderTabs(): React.JSX.Element {
    return (
      <div className={this.model.dateTimeTabsRootCss}>
        <div className="sv-datetime__tabs" role="tablist">
          {this.renderTab("date", this.model.dateTimeDateTabText)}
          {this.renderTab("time", this.model.dateTimeTimeTabText)}
        </div>
        <div className="sv-datetime__panels">
          {this.renderTabPanel("date", "sv-datetime__date", <SurveyCalendar model={this.model.calendarViewModel}></SurveyCalendar>)}
          {this.renderTabPanel("time", "sv-datetime__time", this.renderTime())}
        </div>
      </div>
    );
  }
  private renderTime(): React.JSX.Element {
    return this.model.timeView === "multiSection"
      ? <SurveyTimeSections model={this.model.timeSectionsModel}></SurveyTimeSections>
      : <List model={this.model.timeListModel}></List>;
  }
  protected renderElement(): React.JSX.Element {
    if (this.model.hasDateTimeTabs) return this.renderTabs();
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
