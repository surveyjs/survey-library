import * as React from "react";
import { Base, ListModel, TimeSectionsModel } from "survey-core";
import { ReactElementFactory } from "../../element-factory";
import { SurveyElementBase } from "../../reactquestion_element";
import { List } from "../list/list";

interface ITimeSectionsProps {
  model: TimeSectionsModel;
}

export class SurveyTimeSections extends SurveyElementBase<ITimeSectionsProps, any> {
  public get model(): TimeSectionsModel {
    return this.props.model;
  }
  protected getStateElement(): Base {
    return this.model;
  }
  componentDidMount(): void {
    super.componentDidMount();
    this.model.scrollToSelected();
  }
  componentDidUpdate(prevProps: ITimeSectionsProps, prevState: any): void {
    super.componentDidUpdate(prevProps, prevState);
    this.model.scrollToSelected();
  }
  protected renderElement(): React.JSX.Element {
    return (
      <div className={this.model.rootCss}>
        {this.model.sections.map((list: ListModel) => (
          <List key={list.listAriaLabel} model={list}></List>
        ))}
      </div>
    );
  }
}

ReactElementFactory.Instance.registerElement("sv-time-sections", (props) => {
  return React.createElement(SurveyTimeSections, props);
});
