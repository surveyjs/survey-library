import { ChangeDetectorRef, Component, ViewEncapsulation } from "@angular/core";
import { DefaultDark, DefaultDarkPanelless, DefaultLightPanelless } from "survey-core/themes";
import "survey-core/rich-text";
import { TestComponent } from "./test.component";

@Component({
  selector: "test-default",
  templateUrl: "./test.component.html",
  styleUrls: ["./testdefault.component.scss"],
  encapsulation: ViewEncapsulation.None
})
export class TestDefaultComponent extends TestComponent {
  constructor(changeDetectorRef: ChangeDetectorRef) {
    super(changeDetectorRef);
    (window as any).SurveyTheme = (window as any).SurveyTheme || {}; 
    (window as any).SurveyTheme.DefaultLightPanelless = DefaultLightPanelless;
    (window as any).SurveyTheme.DefaultDark = DefaultDark;
    (window as any).SurveyTheme.DefaultDarkPanelless = DefaultDarkPanelless;
  }
}