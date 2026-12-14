import { Component } from "@angular/core";
import { QuestionAngular } from "../question";
import { QuestionQrCodeModel } from "survey-core";
import { AngularComponentFactory } from "../component-factory";
import { SurveyBaseProviders } from "../component-depth";

@Component({
  providers: SurveyBaseProviders,
  selector: "sv-ng-qrcode-question",
  templateUrl: "./qrcode.component.html"
})
export class QrCodeQuestionComponent extends QuestionAngular<QuestionQrCodeModel> {}

AngularComponentFactory.Instance.registerComponent("qrcode-question", QrCodeQuestionComponent);
