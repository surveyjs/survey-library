import { Component, Input } from "@angular/core";
import { QuestionDateTimePickerModel } from "survey-core";
import { BaseAngular } from "../../base-angular";
import { AngularComponentFactory } from "../../component-factory";

@Component({
  selector: "sv-ng-datetime",
  templateUrl: "./datetime.component.html",
  styles: [":host { display: contents; }"]
})
export class DateTimeComponent extends BaseAngular<QuestionDateTimePickerModel> {
  @Input() model!: QuestionDateTimePickerModel;
  public readonly tabs: Array<string> = ["date", "time"];

  protected getModel(): QuestionDateTimePickerModel {
    return this.model;
  }
}

AngularComponentFactory.Instance.registerComponent("sv-datetime", DateTimeComponent);
