import { SurveyModel, QuestionMatrixDynamicModel } from "survey-core";
import React from "react";
import ReactDOM from "react-dom";
import { act } from "react-dom/test-utils";
// eslint-disable-next-line surveyjs/no-imports-from-entries
import { Survey as SurveyReact } from "../entries/index";
import { describe, it, expect, afterEach, beforeAll, afterAll } from "vitest";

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
function render(json: any, setup?: (survey: SurveyModel) => void): QuestionMatrixDynamicModel {
  const survey = new SurveyModel({ elements: [Object.assign({
    type: "matrixdynamic", name: "matrix", rowCount: 0,
    columns: [{ name: "product", cellType: "text" }, { name: "price", cellType: "text", inputType: "number" }]
  }, json)] });
  survey.data = { matrix: [{ product: "b", price: 20 }, { product: "a", price: 30 }, { product: "c", price: 10 }] };
  if (setup) setup(survey);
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
function headers(): Array<HTMLTableCellElement> {
  return Array.prototype.slice.call((container as HTMLElement).querySelectorAll("thead th"));
}
function click(button: HTMLButtonElement, init?: MouseEventInit): void {
  act(() => {
    button.dispatchEvent(new MouseEvent("click", Object.assign({ bubbles: true }, init)));
  });
}

describe("Matrix: column header actions", () => {
  it("the actions are rendered next to the title or the sort button, and a click runs them only", () => {
    const setup = (survey: SurveyModel) => {
      survey.onGetMatrixColumnActions.add((_, options) => {
        if (options.column.name === "price") {
          options.actions.push({ id: "hide", title: "Hide", action: () => { options.column.visible = false; } });
        }
      });
    };
    [false, true].forEach(allowSort => {
      const matrix = render({ allowSort }, setup);
      expect(headers()[0].querySelector(".sd-action-bar"), "no actions in product").toBeNull();
      expect(headers()[1].textContent, "the title is kept").toContain("price");
      const button = headers()[1].querySelector(".sd-action-bar button") as HTMLButtonElement;
      expect(button.textContent, "the action").toContain("Hide");
      expect(!!button.parentElement?.closest("button"), "not nested in the sort button").toBe(false);
      click(button);
      expect(headers().length, "the column is hidden").toBe(1);
      expect(matrix.sortCriteria.length, "the rows are not sorted").toBe(0);
      // eslint-disable-next-line react/no-deprecated
      ReactDOM.unmountComponentAtNode(container as HTMLElement);
      (container as HTMLElement).remove();
    });
  });
});
