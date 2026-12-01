import { AfterViewChecked, Component, ElementRef, Input, ViewChild } from "@angular/core";
import { TimeSectionsModel } from "survey-core";
import { BaseAngular } from "../../base-angular";
import { AngularComponentFactory } from "../../component-factory";

@Component({
  selector: "sv-ng-time-sections",
  templateUrl: "./time-sections.component.html",
  styles: [":host { display: contents; }"]
})
export class TimeSectionsComponent extends BaseAngular<TimeSectionsModel> implements AfterViewChecked {
  @Input() model!: TimeSectionsModel;
  @ViewChild("root") rootRef!: ElementRef<HTMLElement>;

  protected getModel(): TimeSectionsModel {
    return this.model;
  }
  public override ngAfterViewChecked(): void {
    super.ngAfterViewChecked();
    const root = this.rootRef?.nativeElement;
    if (!root) return;
    const focused = root.querySelector("[data-focused='true']") as HTMLElement;
    if (!!focused) {
      focused.scrollIntoView({ block: "nearest" });
      return;
    }
    root.querySelectorAll("[data-selected='true']").forEach(item => (item as HTMLElement).scrollIntoView({ block: "nearest" }));
  }
}

AngularComponentFactory.Instance.registerComponent("sv-time-sections", TimeSectionsComponent);
