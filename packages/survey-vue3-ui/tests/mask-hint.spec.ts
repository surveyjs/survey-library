import { SurveyModel } from "survey-core";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import "survey-core/i18n/german";
import { surveyPlugin } from "../src/index";
import Survey from "@/Survey.vue";

const prevMatchMedia = (window as any).matchMedia;
beforeAll(() => {
  (window as any).matchMedia = () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} });
  (<any>window).ResizeObserver = function () {
    return { observe: () => {}, disconnect: () => {}, unobserve: () => {} };
  };
});
afterAll(() => {
  (window as any).matchMedia = prevMatchMedia;
});

const mountSurvey = (survey: SurveyModel) => {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const wrapper = mount(Survey, { attachTo: container, props: { model: survey }, global: { plugins: [surveyPlugin] } });
  return { container, wrapper };
};
const hintText = (container: HTMLElement) => container.querySelector(".sd-formbox__mask-hint span:last-child")?.textContent;
const typeChar = async (input: HTMLInputElement, ch: string) => {
  input.dispatchEvent(new InputEvent("beforeinput", { data: ch, inputType: "insertText", bubbles: true, cancelable: true }));
  await flushPromises();
};

describe("Vue: the mask hint", () => {
  it("renders the hint, follows typing, the locale and the mask type", async () => {
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "phone", maskType: "pattern", maskSettings: { pattern: "999-99" } },
        { type: "text", name: "date", maskType: "datetime", maskSettings: { pattern: "dd.mm.yyyy" } }
      ]
    });
    const { container, wrapper } = mountSurvey(survey);
    await flushPromises();
    const phone = container.querySelectorAll("input")[0] as HTMLInputElement;
    const date = container.querySelectorAll("input")[1] as HTMLInputElement;

    expect(phone.value, "the element shows the entered part").toBe("");
    expect(hintText(container), "the hint is rendered on mount").toBe("___-__");

    phone.focus();
    await typeChar(phone, "1");
    await typeChar(phone, "2");
    expect(phone.value).toBe("12");
    expect(container.querySelector("[data-name='phone'] .sd-formbox__mask-hint span:last-child")?.textContent, "the hint follows typing").toBe("_-__");

    expect(container.querySelector("[data-name='date'] .sd-formbox__mask-hint span:last-child")?.textContent).toBe("dd.mm.yyyy");
    survey.locale = "de";
    await flushPromises();
    expect(container.querySelector("[data-name='date'] .sd-formbox__mask-hint span:last-child")?.textContent, "the hint follows the locale").toBe("TT.MM.JJJJ");
    expect(date).toBeTruthy();

    const q = survey.getQuestionByName("phone") as any;
    q.maskType = "numeric";
    await flushPromises();
    expect(container.querySelector("[data-name='phone'] .sd-formbox__mask"), "a numeric mask has no hint wrapper").toBeNull();
    q.maskType = "pattern";
    q.maskSettings.pattern = "999-99";
    await flushPromises();
    expect(container.querySelector("[data-name='phone'] .sd-formbox__mask-hint span:last-child")?.textContent, "the hint returns with the pattern mask").toBe("___-__");

    wrapper.unmount();
    container.remove();
  });
});
