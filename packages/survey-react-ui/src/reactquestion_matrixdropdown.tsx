import * as React from "react";
import { SurveyQuestionMatrixDropdownBase } from "./reactquestion_matrixdropdownbase";
import { ReactQuestionFactory } from "./reactquestion_factory";
import { renderRecordsContent } from "./components/records-loading-overlay";

export class SurveyQuestionMatrixDropdown extends SurveyQuestionMatrixDropdownBase {
  constructor(props: any) {
    super(props);
  }
  // A fragment: a matrix that does not page renders the table alone, as before the pager. The records container
  // only while a Filter Control is bound (hasRecordsContent): its status region announces "Nothing found".
  protected renderElement(): React.JSX.Element {
    return (
      <>
        {this.renderSortBar()}
        {renderRecordsContent(this.question, <>{this.renderTableDiv()}{this.renderNothingFound()}</>)}
        {this.renderFooterBar()}
      </>
    );
  }
  protected renderFooterBar() {
    if (this.question.showPager) {
      return <div className={this.question.cssClasses.footerBar}>
        {this.renderRecordsBar()}
      </div>;
    }
  }
}

ReactQuestionFactory.Instance.registerQuestion("matrixdropdown", props => {
  return React.createElement(SurveyQuestionMatrixDropdown, props);
});
