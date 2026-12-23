import * as React from "react";
import { ReactQuestionFactory } from "./reactquestion_factory";
import { SurveyQuestionMatrixDropdownBase } from "./reactquestion_matrixdropdownbase";
import { QuestionMatrixDynamicModel } from "survey-core";
import { ReactElementFactory } from "./element-factory";
import { ReactSurveyElement } from "./reactquestion_element";
import { renderRecordsContent } from "./components/records-loading-overlay";

export class SurveyQuestionMatrixDynamic extends SurveyQuestionMatrixDropdownBase {
  constructor(props: any) {
    super(props);
    this.handleOnRowAddClick = this.handleOnRowAddClick.bind(this);
  }
  protected get matrix(): QuestionMatrixDynamicModel {
    return this.questionBase as QuestionMatrixDynamicModel;
  }
  handleOnRowAddClick(event: any) {
    this.matrix.addRowUI();
  }
  protected renderElement(): React.JSX.Element {
    const cssClasses = this.question.cssClasses;
    const mainDiv = this.matrix.showRowsTable
      ? <>{this.renderTableDiv()}{this.renderNothingFound()}</>
      : (this.matrix.showNoRowsPlaceholder ? this.renderNoRowsContent(cssClasses) : null);
    return (
      <div>
        {this.renderHeaderBar()}
        {this.renderSortBar()}
        {renderRecordsContent(this.matrix, mainDiv)}
        {this.renderFooterBar()}
      </div>
    );
  }
  // The footer exists only with the pager: the bottom toolbar and the pager in one row.
  // Without the pager the bottom toolbar is the next sibling of the table, as without paging.
  protected renderFooterBar(): React.JSX.Element | null {
    if (this.matrix.getShowToolbar("bottom") || this.matrix.showPager) {
      return <div className={this.matrix.cssClasses.footerBar}>
        {this.matrix.getShowToolbar("bottom") ? this.renderToolbar() : null}
        {this.matrix.showPager ? this.renderRecordsBar() : null}
      </div>;
    }
    return null;
  }
  protected renderToolbar(): React.JSX.Element | null {
    return ReactElementFactory.Instance.createElement("sv-action-bar", { model: this.matrix.toolbar });
  }
  protected renderHeaderBar(): React.JSX.Element | null {
    return this.matrix.getShowToolbar("top") ? <div className={this.matrix.cssClasses.headerBar}>{this.renderToolbar()}</div> : null;
  }

  protected renderNoRowsContent(cssClasses: any): React.JSX.Element {
    return ReactElementFactory.Instance.createElement("sv-placeholder-matrixdynamic", { cssClasses: cssClasses, question: this.matrix });
  }
}

ReactQuestionFactory.Instance.registerQuestion("matrixdynamic", (props) => {
  return React.createElement(SurveyQuestionMatrixDynamic, props);
});

export class SurveyQuestionMatrixDynamicPlaceholder extends ReactSurveyElement {
  constructor(props: any) {
    super(props);
  }
  protected renderElement(): React.JSX.Element {
    const cssClasses = this.props.cssClasses;
    const matrix = this.props.question as QuestionMatrixDynamicModel;
    const text: React.JSX.Element = this.renderLocString(matrix.locNoRowsText);
    const textDiv: React.JSX.Element = <div id={matrix.noRowsTextId} className={cssClasses.noRowsText}>{text}</div>;
    const toolbar: React.JSX.Element | undefined = matrix.getShowPlaceholderToolbar() ? ReactElementFactory.Instance.createElement("sv-action-bar", { model: matrix.toolbar }) : null;
    return (
      <div className={cssClasses.noRowsSection}>
        {textDiv}
        {toolbar}
      </div>
    );
  }
}

ReactElementFactory.Instance.registerElement("sv-placeholder-matrixdynamic",
  (props) => { return React.createElement(SurveyQuestionMatrixDynamicPlaceholder, props); });