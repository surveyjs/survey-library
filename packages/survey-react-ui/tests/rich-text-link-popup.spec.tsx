import { SurveyModel } from "survey-core";
import React from "react";
import ReactDOM from "react-dom";
import { act } from "react-dom/test-utils";
// eslint-disable-next-line surveyjs/no-imports-from-entries
import { Survey as SurveyReact } from "../entries/index";
import { describe, it, expect, afterEach, beforeAll, afterAll } from "vitest";

const mediaListeners = new Set<() => void>();
const media = {
  matches: false,
  addEventListener: (type: string, listener: () => void) => { if (type === "change") mediaListeners.add(listener); },
  removeEventListener: (type: string, listener: () => void) => { if (type === "change") mediaListeners.delete(listener); }
};
const prevMatchMedia = (window as any).matchMedia;
beforeAll(() => {
  (window as any).matchMedia = () => media;
});
afterAll(() => {
  (window as any).matchMedia = prevMatchMedia;
});

let container: HTMLElement | undefined;
function render(survey: SurveyModel): void {
  if (!container) {
    container = document.createElement("div");
    document.body.appendChild(container);
  }
  act(() => {
    // eslint-disable-next-line react/no-deprecated
    ReactDOM.render(<SurveyReact model={survey} />, container as HTMLElement);
  });
}
afterEach(() => {
  if (container) {
    act(() => {
      // eslint-disable-next-line react/no-deprecated
      ReactDOM.unmountComponentAtNode(container as HTMLElement);
    });
    container.remove();
    container = undefined;
  }
});

describe("rich text link popup", () => {
  it("draws the link survey without a nested form", () => {
    const survey = new SurveyModel({ elements: [{ type: "richtext", name: "q" }] });
    render(survey);
    const root = container as HTMLElement;
    expect(root.querySelectorAll("form")).toHaveLength(1);
    const link = root.querySelector("button[aria-label='Link']") as HTMLButtonElement;
    act(() => { link.click(); });
    expect(root.querySelectorAll("form")).toHaveLength(1);
    expect(root.textContent).toContain("URL");
    expect(root.textContent).toContain("Remove link");
  });
});
