import { Component, Input } from "@angular/core";
import { ActionContainer, QuestionRecordsModel } from "survey-core";
import { BaseAngular } from "../../base-angular";
import { AngularComponentFactory } from "../../component-factory";
import { SurveyBaseProviders } from "../../component-depth";

/* "Nothing found" in place of the records (QuestionRecordsModel.showNothingFound). The text is hidden from screen
   readers: the status region of the records container announces it. The buttons under it (a dynamic panel's Add)
   are not. */
@Component({
  providers: SurveyBaseProviders,
  selector: "sv-ng-records-nothing-found",
  templateUrl: "./records-nothing-found.component.html",
  styleUrls: ["../../hide-host.scss"],
})
export class RecordsNothingFoundComponent extends BaseAngular {
  @Input() question!: QuestionRecordsModel;
  @Input() toolbar?: ActionContainer;

  getModel() {
    return this.question;
  }
}

AngularComponentFactory.Instance.registerComponent("sv-records-nothing-found", RecordsNothingFoundComponent);
