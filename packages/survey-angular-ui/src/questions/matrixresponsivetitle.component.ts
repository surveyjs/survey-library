import { Component, Input } from "@angular/core";
import { BaseAngular } from "../base-angular";
import { MatrixDropdownColumn, QuestionMatrixDropdownRenderedCell } from "survey-core";
import { SurveyBaseProviders } from "../component-depth";

// The column title in a cell of a matrix on a phone.
@Component({
  providers: SurveyBaseProviders,
  selector: "sv-ng-matrix-responsive-title",
  styles: [":host { display: none; }"],
  templateUrl: "./matrixresponsivetitle.component.html"
})
export class MatrixResponsiveTitleComponent extends BaseAngular<MatrixDropdownColumn> {
  @Input() cell!: QuestionMatrixDropdownRenderedCell;
  getModel() {
    return this.cell.column;
  }
}
