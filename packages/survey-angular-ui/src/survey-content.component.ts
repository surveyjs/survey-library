
import { ChangeDetectorRef, Component, ElementRef, Inject, Injectable, Input, OnInit, Optional, SkipSelf, ViewChild, ViewContainerRef } from "@angular/core";
import { SurveyModel, SvgRegistry } from "survey-core";
import { BaseAngular } from "./base-angular";
import { AngularComponentFactory } from "./component-factory";
import { COMPONENT_DEPTH, SurveyBaseProviders } from "./component-depth";

// A survey drawn inside another survey is a div. A form inside a form is invalid HTML.
@Injectable()
export class SurveyFormMarker {}

@Component({
  providers: [...SurveyBaseProviders, SurveyFormMarker],
  selector: "survey-content",
  templateUrl: "./survey-content.component.html"
})
export class SurveyContentComponent extends BaseAngular<SurveyModel> implements OnInit {
  @Input() model!: SurveyModel;
  nestedForm = false;
  constructor(changeDetectorRef: ChangeDetectorRef, viewContainerRef?: ViewContainerRef, @Optional() @Inject(COMPONENT_DEPTH) depth?: number | null, @Optional() @SkipSelf() parentForm?: SurveyFormMarker) {
    super(changeDetectorRef, viewContainerRef, depth);
    this.nestedForm = !!parentForm;
  }
  @ViewChild("surveyContainer", { static: false }) rootEl!: ElementRef<HTMLDivElement>;
  private isSurveyUpdated: boolean = true;
  public key = 0;
  protected getModel(): SurveyModel {
    return this.model;
  }
  protected override onModelChanged(): void {
    if (!!this.previousModel) {
      this.previousModel.beforeDestroySurveyElement();
      this.previousModel.renderCallback = <any>undefined;
    }
    if (!!this.model) {
      this.model.renderCallback = () => {
        this.key++;
        this.detectChanges();
      };
    }
    this.isSurveyUpdated = true;
  }
  override ngOnDestroy(): void {
    super.ngOnDestroy();
    if (!!this.model) {
      this.model.beforeDestroySurveyElement();
      this.model.renderCallback = <any>undefined;
    }
  }
  override afterUpdate(): void {
    super.afterUpdate();
    if (!!this.model && this.isSurveyUpdated) {
      this.isSurveyUpdated = false;
      this.model.afterRenderSurvey(this.rootEl.nativeElement);
      this.model.startTimerFromUI();
    }
  }
}

AngularComponentFactory.Instance.registerComponent("survey", SurveyContentComponent);