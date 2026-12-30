import { AfterViewInit, Component, Input } from "@angular/core";
import { ListModel, TimeSectionsModel } from "survey-core";
import { BaseAngular } from "../../base-angular";
import { AngularComponentFactory } from "../../component-factory";

@Component({
  selector: "sv-ng-time-sections",
  templateUrl: "./time-sections.component.html",
  styles: [":host { display: contents; }"]
})
export class TimeSectionsComponent extends BaseAngular<TimeSectionsModel> implements AfterViewInit {
  @Input() model!: TimeSectionsModel;

  protected getModel(): TimeSectionsModel {
    return this.model;
  }
  public trackList = (_: number, list: ListModel) => {
    return list.listAriaLabel;
  };
  public override ngAfterViewInit(): void {
    super.ngAfterViewInit();
    this.model.scrollToSelected();
  }
}

AngularComponentFactory.Instance.registerComponent("sv-time-sections", TimeSectionsComponent);
