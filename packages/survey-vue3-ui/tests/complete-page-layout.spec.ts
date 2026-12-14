import { SurveyModel, ActionContainer } from "survey-core";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { mount, config } from "@vue/test-utils";
import { surveyPlugin } from "../src/index";
import Survey from "@/Survey.vue";

const media = {
  matches: false,
  addEventListener: () => {},
  removeEventListener: () => {}
};
const prevMatchMedia = (window as any).matchMedia;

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

beforeAll(() => {
  config.global.plugins.push(surveyPlugin);
  (window as any).matchMedia = () => media;
  (<any>window).ResizeObserver = function () {
    return {
      observe: () => {},
      disconnect: () => {},
      unobserve: () => {},
    };
  };
});
afterAll(() => {
  (window as any).matchMedia = prevMatchMedia;
});

describe("complete page layout", () => {
  it("renders the complete page between header and footer layout containers", () => {
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "q1" }]
    });
    survey["needRenderIcons"] = false;
    addHeaderFooterLayoutElements(survey);
    survey.doComplete();

    const container = document.createElement("div");
    document.body.appendChild(container);
    const wrapper = mount(Survey, { attachTo: container, props: { model: survey } });

    expect(getHeaderCompleteFooterOrder(container)).toBe("header, complete page, footer");

    wrapper.unmount();
    container.remove();
    survey.dispose();
  });
});
