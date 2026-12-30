import { SurveyModel, QuestionMatrixDynamicModel } from "survey-core";
import React from "react";
import ReactDOM from "react-dom";
import { act } from "react-dom/test-utils";
// eslint-disable-next-line surveyjs/no-imports-from-entries
import { Survey as SurveyReact } from "../entries/index";
import { describe, it, expect, afterEach, beforeAll, afterAll } from "vitest";

// A matrix in view mode shows its cells as text. The question of a cell is created when something reads it, after the
// table is rendered: the errors row has to show the errors of that question.

// jsdom has no matchMedia; the survey subscribes to the reduced-motion media query while it is rendered.
const media = { matches: false, addEventListener: () => { }, removeEventListener: () => { } };
const prevMatchMedia = (window as any).matchMedia;
beforeAll(() => {
  (window as any).matchMedia = () => media;
});
afterAll(() => {
  (window as any).matchMedia = prevMatchMedia;
});

let container: HTMLElement | undefined;
function render(): QuestionMatrixDynamicModel {
  const survey = new SurveyModel({ readOnly: true, readOnlyMode: "view", elements: [{
    type: "matrixdynamic", name: "matrix", rowCount: 0, columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "text" }]
  }] });
  survey.data = { matrix: [{ a: "x", b: "y" }] };
  container = document.createElement("div");
  document.body.appendChild(container);
  act(() => {
    // eslint-disable-next-line react/no-deprecated
    ReactDOM.render(<SurveyReact model={survey} />, container as HTMLElement);
  });
  return survey.getQuestionByName("matrix") as QuestionMatrixDynamicModel;
}
afterEach(() => {
  if (container) {
    // eslint-disable-next-line react/no-deprecated
    ReactDOM.unmountComponentAtNode(container);
    container.remove();
    container = undefined;
  }
});
function rowTexts(): Array<Array<string | null>> {
  return Array.from((container as HTMLElement).querySelectorAll("tbody tr")).map(tr => Array.from(tr.querySelectorAll("td")).map(td => td.textContent));
}
function addError(matrix: QuestionMatrixDynamicModel, cellIndex: number, text: string): void {
  act(() => { matrix.visibleRows[0].cells[cellIndex].question.addError(text); });
}

describe("Matrix cells shown as text: errors", () => {
  it("shows the error of a cell that had no question when the table was rendered", () => {
    const matrix = render();
    expect(rowTexts()).toEqual([["x", "y"]]);
    expect(matrix.visibleRows[0].cells[0].hasQuestion).toBe(false);
    addError(matrix, 0, "Wrong a");
    expect(rowTexts()).toEqual([["Wrong a", ""], ["x", "y"]]);
  });
  it("shows the error of another cell in an errors row that is already visible", () => {
    const matrix = render();
    addError(matrix, 0, "Wrong a");
    expect(matrix.visibleRows[0].cells[1].hasQuestion).toBe(false);
    addError(matrix, 1, "Wrong b");
    expect(rowTexts()).toEqual([["Wrong a", "Wrong b"], ["x", "y"]]);
    act(() => { matrix.visibleRows[0].cells[0].question.clearErrors(); });
    expect(rowTexts()).toEqual([["", "Wrong b"], ["x", "y"]]);
  });
});
