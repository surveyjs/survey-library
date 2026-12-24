import { Component, ElementRef, Input, OnChanges, SimpleChanges, ViewChild } from "@angular/core";
import { PageModel, SurveyModel } from "survey-core";
import { BaseAngular } from "./base-angular";
import { AngularComponentFactory } from "./component-factory";
import { SurveyBaseProviders } from "./component-depth";
@Component({
  providers: SurveyBaseProviders,
  selector: "sv-page, page, sv-ng-page",
  templateUrl: "./page.component.html",
  styleUrls: ["./hide-host.scss"]
})
export class PageComponent extends BaseAngular<PageModel> {
  @Input() model!: PageModel;
  @Input() survey?: SurveyModel;
  @ViewChild("pageContainer", { static: false, read: ElementRef }) pageContainerRef!: ElementRef<HTMLDivElement>;
  protected getModel(): PageModel {
    return this.model;
  }
  private isAfterRenderPending: boolean = false;
  protected override onModelChanged(): void {
    // The view still shows the previous page here: an element with the same id (a question shown in
    // the preview and then on its page) would take the focus and lose it on rerender. afterViewChecked
    // reports the page once its view is updated.
    if (!!this.pageContainerRef && this.pageContainerRef.nativeElement) {
      this.isAfterRenderPending = true;
    }
  }
  protected override afterViewInit(): void {
    if (this.model.survey) {
      this.model.afterRender(this.pageContainerRef?.nativeElement);
    }
  }
  protected override afterViewChecked(): void {
    if (!this.isAfterRenderPending) return;
    this.isAfterRenderPending = false;
    if (!!this.pageContainerRef && this.pageContainerRef.nativeElement) {
      this.model.afterRender(this.pageContainerRef.nativeElement);
    }
  }
  override ngOnDestroy() {
    super.ngOnDestroy();
    this.model.beforeDestroy();
  }
}

AngularComponentFactory.Instance.registerComponent("sv-page", PageComponent);