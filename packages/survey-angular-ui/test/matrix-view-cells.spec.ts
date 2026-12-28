import { TestBed } from "@angular/core/testing";
import { SurveyModule } from "src/angular-ui.module";
import { SurveyComponent } from "src/survey.component";
import { QuestionMatrixDynamicModel, SurveyModel } from "survey-core";

// The scenarios of packages/survey-react-ui/tests/matrix-view-cells.spec.tsx, drawn by the Angular components.
describe("matrix cells shown as text: errors", () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SurveyModule],
    }).compileComponents();
  });

  it("shows the errors of cells that had no question when the table was rendered", async () => {
    const fixture = TestBed.createComponent(SurveyComponent);
    const survey = new SurveyModel({ readOnly: true, readOnlyMode: "view", elements: [{
      type: "matrixdynamic", name: "matrix", rowCount: 0, columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "text" }]
    }] });
    survey.data = { matrix: [{ a: "x", b: "y" }] };
    fixture.componentInstance.model = survey;
    fixture.detectChanges();
    const rowTexts = () => Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll("tbody tr"))
      .map(tr => Array.from(tr.querySelectorAll("td")).map(td => (td.textContent || "").trim()));
    const waitForUpdate = () => new Promise(resolve => setTimeout(resolve, 50));
    const cells = (survey.getQuestionByName("matrix") as QuestionMatrixDynamicModel).visibleRows[0].cells;
    expect(rowTexts()).toEqual([["x", "y"]]);
    cells[0].question.addError("Wrong a");
    await waitForUpdate();
    expect(rowTexts()).toEqual([["Wrong a", ""], ["x", "y"]]);
    // The errors row is already visible.
    expect(cells[1].hasQuestion).toBe(false);
    cells[1].question.addError("Wrong b");
    await waitForUpdate();
    expect(rowTexts()).toEqual([["Wrong a", "Wrong b"], ["x", "y"]]);
  });
});
