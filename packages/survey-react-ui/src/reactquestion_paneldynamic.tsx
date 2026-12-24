import * as React from "react";
import { SurveyElementBase, SurveyQuestionElementBase } from "./reactquestion_element";
import { SurveyModel, Question, QuestionPanelDynamicModel, Base, PanelModel } from "survey-core";
import { SurveyPanel } from "./panel";
import { ReactQuestionFactory } from "./reactquestion_factory";
import { SurveyActionBar } from "./components/action-bar/action-bar";
import { ReactElementFactory } from "./element-factory";
import { ReactSurveyElement } from "./reactquestion_element";
import { SurveyAction } from "./components/action-bar/action-bar-item";
import { ISurveyCreator } from "./reactquestion";
import { renderRecordsContent } from "./components/records-loading-overlay";

export class SurveyQuestionPanelDynamic extends SurveyQuestionElementBase {
  constructor(props: any) {
    super(props);
  }
  protected get question(): QuestionPanelDynamicModel {
    return this.questionBase as QuestionPanelDynamicModel;
  }
  protected getStateElement(): Base | null {
    return this.question;
  }
  componentDidMount() {
    super.componentDidMount();
    this.setState({ panelCounter: 0 });
    const self: SurveyQuestionPanelDynamic = this;
    this.question.panelCountChangedCallback = function () {
      self.updateQuestionRendering();
    };
    this.question.currentIndexChangedCallback = function () {
      self.updateQuestionRendering();
    };
    this.question.renderModeChangedCallback = function () {
      self.updateQuestionRendering();
    };
  }
  componentWillUnmount() {
    super.componentWillUnmount();
    this.question.panelCountChangedCallback = () => { };
    this.question.currentIndexChangedCallback = () => { };
    this.question.renderModeChangedCallback = () => { };
  }
  private updateQuestionRendering() {
    this.setState({
      panelCounter: this.state ? this.state.panelCounter + 1 : 1,
    });
  }
  protected renderElement(): React.JSX.Element {
    const panels: Array<React.JSX.Element> = [];
    const cssClasses = this.question.cssClasses;
    this.question.renderedPanels.forEach((panel, index) => {
      panels.push(<SurveyQuestionPanelDynamicItem
        key={panel.id}
        panel={panel}
        question={this.question}
        index={index}
        cssClasses={cssClasses}
        isDisplayMode={this.isDisplayMode}
        creator={this.creator}
      />);
    });
    const rangeTop: React.JSX.Element | null = this.question.isRangeShowing && this.question.isProgressTopShowing
      ? this.renderRange()
      : null;
    const navigation = this.renderNavigator();
    const noEntriesPlaceholder = this.renderPlaceholder(cssClasses);
    return (
      <div className={cssClasses.root}>
        {this.question.hasTabbedMenu ? <div className={this.question.getTabsContainerCss()}><SurveyActionBar model={this.question.tabbedMenu}></SurveyActionBar></div> : null }
        {this.renderSortBar()}
        {renderRecordsContent(this.question, <>
          {noEntriesPlaceholder}
          {rangeTop}
          <div className={this.question.cssClasses.panelsContainer}>
            {panels}
          </div>
        </>)}
        {navigation}
      </div>
    );
  }

  // The sort bar above the panels, while the question header is not on top or on the left.
  protected renderSortBar(): React.JSX.Element | null {
    if (this.question.sortBarLocation !== "top") return null;
    return <div className={this.question.cssClasses.sortBarTop}>
      <SurveyActionBar model={this.question.recordsBar.sortActions}></SurveyActionBar>
    </div>;
  }
  // The records bar in the footer: the pager.
  protected renderRecordsBar(): React.JSX.Element | null {
    return ReactElementFactory.Instance.createElement("sv-action-bar", { model: this.question.recordsBar.pagerActions });
  }

  protected renderRange(): React.JSX.Element {
    return (
      <div className={this.question.cssClasses.progress}>
        <div
          className={this.question.cssClasses.progressBar}
          style={{ width: this.question.progress }}
          role="progressbar"
          aria-label={this.question.progressBarAriaLabel}
        />
      </div>
    );
  }
  protected renderNavigator(): React.JSX.Element | null {
    if (!this.question.showFooter) return null;
    const range: React.JSX.Element | null = this.question.showFooterProgress ? this.renderRange() : null;
    return (<div className={this.question.cssClasses.footerBar}>
      {range}
      {this.question.showFooterButtons ? (<SurveyActionBar model={this.question.footerToolbar}></SurveyActionBar>) : null}
      {this.question.showPager ? this.renderRecordsBar() : null}
    </div>);
  }
  protected renderPlaceholder(cssClasses: any): React.JSX.Element | null {
    if (this.question.showNothingFound) {
      // "Nothing found" in place of No entries, with the Add button under the message as in the placeholder.
      const toolbar = this.question.getShowPlaceholderToolbar() ? this.question.footerToolbar : undefined;
      return ReactElementFactory.Instance.createElement("sv-records-nothing-found", { question: this.question, toolbar: toolbar });
    }
    if (this.question.getShowNoEntriesPlaceholder())
      return ReactElementFactory.Instance.createElement("sv-placeholder-paneldynamic", { cssClasses: cssClasses, question: this.question });
    return null;
  }
}

export class SurveyQuestionPanelDynamicItem extends SurveyElementBase<{ question: QuestionPanelDynamicModel, index: number, panel: PanelModel, cssClasses: any, isDisplayMode: boolean, creator: ISurveyCreator }, any> {
  private get question(): QuestionPanelDynamicModel {
    return this.props.question;
  }
  private get index(): number {
    return this.props.index;
  }
  private get panel() {
    return this.props.panel;
  }
  protected getSurvey(): SurveyModel | null {
    return !!this.question ? (this.question.survey as SurveyModel) : null;
  }
  protected getCss(): any {
    const survey = this.getSurvey();
    return !!survey ? survey.getCss() : {};
  }
  protected renderElement(): React.JSX.Element {
    const removeButton = this.renderButton();
    const separator: React.JSX.Element | null = this.question.showSeparator(this.index) ?
      (<hr className={this.question.cssClasses.separator} />) : null;
    return (
      <>
        <div className={this.question.getPanelWrapperCss(this.panel)}>
          <SurveyPanel
            element={this.panel}
            cssClasses={this.props.cssClasses}
            isDisplayMode={this.isDisplayMode}
            creator={this.props.creator}>
          </SurveyPanel>
          {removeButton}
        </div>
        {separator}
      </>
    );
  }
  protected renderButton(): React.JSX.Element | null {
    if (!this.question.canRenderRemovePanelOnRight(this.panel)) return null;
    return <SurveyAction item={this.question.getRemovePanelAction(this.panel)}></SurveyAction>;
  }
}

ReactQuestionFactory.Instance.registerQuestion("paneldynamic", props => {
  return React.createElement(SurveyQuestionPanelDynamic, props);
});

export class SurveyQuestionPanelDynamicPlaceholder extends ReactSurveyElement {
  constructor(props: any) {
    super(props);
  }
  protected renderElement(): React.JSX.Element {
    const cssClasses = this.props.cssClasses;
    const question = this.props.question;
    return (
      <div className={cssClasses.noEntriesPlaceholder}>
        <span id={question.noEntriesTextId}>{this.renderLocString(question.locNoEntriesText)}</span>
        {question.getShowPlaceholderToolbar() ? <SurveyActionBar model={question.footerToolbar}></SurveyActionBar> : null}
      </div>
    );
  }
}

ReactElementFactory.Instance.registerElement("sv-placeholder-paneldynamic",
  (props) => { return React.createElement(SurveyQuestionPanelDynamicPlaceholder, props); });