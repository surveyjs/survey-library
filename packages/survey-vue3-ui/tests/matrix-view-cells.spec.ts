import { SurveyModel, QuestionMatrixDynamicModel } from "survey-core";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { mount, config } from "@vue/test-utils";
import { nextTick } from "vue";
import { surveyPlugin } from "../src/index";
import Survey from "@/Survey.vue";

// The scenarios of packages/survey-react-ui/tests/matrix-view-cells.spec.tsx, drawn by the Vue components.
const media = { matches: false, addEventListener: () => {}, removeEventListener: () => {} };
const prevMatchMedia = (window as any).matchMedia;
beforeAll(() => {
  config.global.plugins.push(surveyPlugin);
  (window as any).matchMedia = () => media;
  (window as any).ResizeObserver = function () {
    return { observe: () => {}, disconnect: () => {}, unobserve: () => {} };
  };
});
afterAll(() => {
  (window as any).matchMedia = prevMatchMedia;
});

describe("Matrix cells shown as text: errors", () => {
  it("shows the errors of cells that had no question when the table was rendered", async () => {
    const survey = new SurveyModel({ readOnly: true, readOnlyMode: "view", elements: [{
      type: "matrixdynamic", name: "matrix", rowCount: 0, columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "text" }]
    }] });
    survey.data = { matrix: [{ a: "x", b: "y" }] };
    const container = document.createElement("div");
    document.body.appendChild(container);
    const wrapper = mount(Survey, { attachTo: container, props: { model: survey } });
    await nextTick();
    const rowTexts = () => Array.from(container.querySelectorAll("tbody tr"))
      .map(tr => Array.from(tr.querySelectorAll("td")).map(td => (td.textContent || "").trim()));
    const cells = (survey.getQuestionByName("matrix") as QuestionMatrixDynamicModel).visibleRows[0].cells;
    expect(rowTexts()).toEqual([["x", "y"]]);
    cells[0].question.addError("Wrong a");
    await nextTick();
    expect(rowTexts()).toEqual([["Wrong a", ""], ["x", "y"]]);
    // The errors row is already visible.
    expect(cells[1].hasQuestion).toBe(false);
    cells[1].question.addError("Wrong b");
    await nextTick();
    expect(rowTexts()).toEqual([["Wrong a", "Wrong b"], ["x", "y"]]);
    wrapper.unmount();
    container.remove();
  });
});
