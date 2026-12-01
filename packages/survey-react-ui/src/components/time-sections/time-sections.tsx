import * as React from "react";
import { Base, TimeSectionsModel } from "survey-core";
import { ReactElementFactory } from "../../element-factory";
import { SurveyElementBase } from "../../reactquestion_element";

interface ITimeSectionsProps {
  model: TimeSectionsModel;
}

export class SurveyTimeSections extends SurveyElementBase<ITimeSectionsProps, any> {
  private rootRef: React.RefObject<HTMLDivElement>;
  constructor(props: ITimeSectionsProps) {
    super(props);
    this.rootRef = React.createRef();
  }
  public get model(): TimeSectionsModel {
    return this.props.model;
  }
  protected getStateElement(): Base {
    return this.model;
  }
  componentDidMount(): void {
    super.componentDidMount();
    scrollTimeSection(this.rootRef.current);
  }
  componentDidUpdate(prevProps: ITimeSectionsProps, prevState: any): void {
    super.componentDidUpdate(prevProps, prevState);
    scrollTimeSection(this.rootRef.current);
  }
  protected renderElement(): React.JSX.Element {
    const model = this.model;
    return (
      <div className={model.rootCss} ref={this.rootRef}>
        {model.sections.map(section => (
          <div key={section.id} className={model.columnCss} role="listbox" aria-label={section.id}>
            {section.items.map(item => (
              <div
                key={item.id}
                className={model.getItemClass(item)}
                role="option"
                aria-selected={item.selected}
                data-selected={item.selected ? "true" : undefined}
                data-focused={item.focused ? "true" : undefined}
                onClick={() => model.select(section.id, item.id)}
              >
                {item.text}
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  }
}

function scrollTimeSection(root: HTMLElement): void {
  if (!root) return;
  const focused = root.querySelector("[data-focused='true']") as HTMLElement;
  const selected = root.querySelectorAll("[data-selected='true']");
  if (!!focused) focused.scrollIntoView({ block: "nearest" });
  else selected.forEach(item => (item as HTMLElement).scrollIntoView({ block: "nearest" }));
}

ReactElementFactory.Instance.registerElement("sv-time-sections", (props) => {
  return React.createElement(SurveyTimeSections, props);
});
