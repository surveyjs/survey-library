import { Component, Input } from "@angular/core";
import { CalendarItem, CalendarViewModel } from "survey-core";
import { BaseAngular } from "../../base-angular";
import { SurveyBaseProviders } from "../../component-depth";

@Component({
  providers: SurveyBaseProviders,
  selector: "sv-ng-calendar-item",
  templateUrl: "./calendar-item.component.html",
  styleUrls: ["../../hide-host.scss"]
})
export class CalendarItemComponent extends BaseAngular<CalendarItem> {
  @Input() item!: CalendarItem;
  @Input() calendar!: CalendarViewModel;

  protected getModel(): CalendarItem {
    return this.item;
  }
  public press(event: MouseEvent): void {
    if (event.button !== 0) return;
    this.calendar.pressItem(this.item);
  }
  public release(): void {
    this.calendar.releaseItem(this.item);
  }
  public select(event: MouseEvent): void {
    if (this.calendar.model.range && this.item.kind === "day") return;
    if (event.detail > 1) return;
    this.calendar.selectItem(this.item);
  }
  public doubleClick(): void {
    this.calendar.doubleClickItem(this.item);
  }
  public hover(): void {
    this.calendar.hoverItem(this.item);
  }
}
