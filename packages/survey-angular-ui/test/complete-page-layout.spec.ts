import { TestBed } from "@angular/core/testing";
import { SurveyModule } from "src/angular-ui.module";
import { SurveyComponent } from "src/survey.component";
import { ActionContainer, SurveyModel } from "survey-core";

function addHeaderFooterLayoutElements(survey: SurveyModel): void {
  ["header", "footer"].forEach((container: any) => {
    const bar = new ActionContainer();
    bar.addAction({ id: container, title: container });
    survey.addLayoutElement({
      id: "custom-" + container,
      container: container,
      component: "sv-action-bar",
      data: bar
    });
  });
}

function getHeaderCompleteFooterOrder(root: HTMLElement): string {
  const parts = root.querySelectorAll(".sd-completedpage, .sd-action-bar");
  return Array.prototype.map.call(parts, (part: HTMLElement) =>
    part.classList.contains("sd-completedpage") ? "complete page" : part.textContent?.trim()
  ).join(", ");
}

describe("complete page layout", () => {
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

  it("renders the complete page between header and footer layout containers", () => {
    const fixture = TestBed.createComponent(SurveyComponent);
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "q1" }]
    });
    survey["needRenderIcons"] = false;
    addHeaderFooterLayoutElements(survey);
    survey.doComplete();
    fixture.componentInstance.model = survey;
    fixture.detectChanges();

    expect(getHeaderCompleteFooterOrder(fixture.nativeElement)).toBe("header, complete page, footer");
  });
});
