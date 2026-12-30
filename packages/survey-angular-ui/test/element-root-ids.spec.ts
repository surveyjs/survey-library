import { TestBed } from "@angular/core/testing";
import { SurveyModule } from "src/angular-ui.module";
import { SurveyComponent } from "src/survey.component";
import { SurveyModel } from "survey-core";

describe("element root ids", () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SurveyModule],
    }).compileComponents();
    (<any>window).ResizeObserver = function () {
      return {
        observe: () => {},
        disconnect: () => {},
        unobserve: () => {},
      };
    };
  });

  it("the survey body carries the renderedId of the active page, Bug#12700", () => {
    const fixture = TestBed.createComponent(SurveyComponent);
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "q1" }]
    });
    survey["needRenderIcons"] = false;
    survey.elementIdPrefix = "x-";
    fixture.componentInstance.model = survey;
    fixture.detectChanges();

    const pageId = survey.activePage.id;
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector("[id='x-" + pageId + "']")?.className).toBe(survey.bodyCss);
    expect(root.querySelector("[id='" + pageId + "']")).toBeNull();
  });
});
