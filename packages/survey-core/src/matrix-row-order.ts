import { Helpers } from "./helpers";
import type { ISurvey } from "./base-interfaces";

// What the row order reads from its matrix.
export interface IMatrixRowOrderOwner {
  readonly rowOrder: string;
  readonly survey: ISurvey;
  readonly randomSeed: number;
  readonly isLoadingFromJson: boolean;
}

/* rowOrder of a matrix and a matrixdropdown. The order is applied to a copy of the rows items when the
   matrix builds its rows, so rows keep the order they were written in (toJSON). The built rows depend
   on rowOrder, and a random order on the seed and design mode as well: rebuild makes the matrix build
   them again when one of these changes. */
export class MatrixRowOrder {
  constructor(private owner: IMatrixRowOrderOwner, private rebuild: () => void) { }
  public get isRandom(): boolean {
    return this.owner.rowOrder.toLowerCase() === "random";
  }
  public sort(array: Array<any>): Array<any> {
    if (!!this.owner.survey && this.owner.survey.isDesignMode) return array;
    return this.isRandom ? Helpers.randomizeArray<any>(array, this.owner.randomSeed) : array;
  }
  public rowOrderChanged(): void {
    if (!this.owner.isLoadingFromJson) {
      this.rebuild();
    }
  }
  // The seed changed or design mode switched.
  public randomInputsChanged(): void {
    if (this.isRandom) {
      this.rowOrderChanged();
    }
  }
  // Only another survey changes the seed and design mode: a preview or a page mode switch sets the same one again.
  public surveyChanged(oldSurvey: ISurvey): void {
    if (!!this.owner.survey && this.owner.survey !== oldSurvey) {
      this.randomInputsChanged();
    }
  }
}
