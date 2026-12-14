import * as React from "react";
import { SurveyQuestionElementBase } from "./reactquestion_element";
import { QuestionQrCodeModel } from "survey-core";
import { ReactQuestionFactory } from "./reactquestion_factory";
import { SvgIcon } from "./components/svg-icon/svg-icon";

export class SurveyQuestionQrCode extends SurveyQuestionElementBase {
  protected get question(): QuestionQrCodeModel {
    return this.questionBase as QuestionQrCodeModel;
  }

  protected renderElement(): React.JSX.Element {
    const cssClasses = this.question.cssClasses;
    const imageUrl = this.question.renderedImageUrl;
    const content = !!imageUrl ? (
      <img
        className={cssClasses.image}
        src={imageUrl}
        alt={this.question.renderedAltText}
        width={this.question.renderedSize}
        height={this.question.renderedSize}
      />
    ) : (
      <div className={cssClasses.noImage}>
        <SvgIcon iconName={cssClasses.noImageSvgIconId} size={48}></SvgIcon>
      </div>
    );
    return <div className={cssClasses.root}>{content}</div>;
  }
}

ReactQuestionFactory.Instance.registerQuestion("qrcode", (props) => {
  return React.createElement(SurveyQuestionQrCode, props);
});
