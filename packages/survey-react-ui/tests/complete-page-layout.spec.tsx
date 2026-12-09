import { ActionContainer, SurveyModel } from "survey-core";
import React from "react";
import ReactDOM from "react-dom";
import { act } from "react-dom/test-utils";
// eslint-disable-next-line surveyjs/no-imports-from-entries
import { Survey as SurveyReact } from "../entries/index";
import { describe, it, expect, afterEach, beforeAll, afterAll } from "vitest";

const media = {
  matches: false,
  addEventListener: () => {},
  removeEventListener: () => {}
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

function addHeaderFooterLayoutElements(survey: SurveyModel): void {
  ["header", "footer"].forEach((containerName: any) => {
    const bar = new ActionContainer();
    bar.addAction({ id: containerName, title: containerName });
    survey.addLayoutElement({
      id: "custom-" + containerName,
      container: containerName,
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
  it("renders the complete page between header and footer layout containers", () => {
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "q1" }]
    });
    survey["needRenderIcons"] = false;
    addHeaderFooterLayoutElements(survey);
    survey.doComplete();
    render(survey);

    expect(getHeaderCompleteFooterOrder(container as HTMLElement)).toBe("header, complete page, footer");
    survey.dispose();
  });
});
