import { SurveyModel, QuestionSelectBase, settings } from "survey-core";
import React from "react";
import ReactDOM from "react-dom";
import { act } from "react-dom/test-utils";
// eslint-disable-next-line surveyjs/no-imports-from-entries
import { Survey as SurveyReact } from "../entries/index";
import { describe, it, expect, afterEach, beforeEach } from "vitest";

const containers: Array<HTMLElement> = [];
function render(survey: SurveyModel): HTMLElement {
  const container = document.createElement("div");
  document.body.appendChild(container);
  containers.push(container);
  act(() => {
    // eslint-disable-next-line react/no-deprecated
    ReactDOM.render(<SurveyReact model={survey} />, container);
  });
  return container;
}
let prevAnimationEnabled: boolean;
beforeEach(() => {
  prevAnimationEnabled = settings.animationEnabled;
  settings.animationEnabled = true;
});
afterEach(() => {
  containers.forEach(container => {
    act(() => {
      // eslint-disable-next-line react/no-deprecated
      ReactDOM.unmountComponentAtNode(container);
    });
    container.remove();
  });
  containers.length = 0;
  settings.animationEnabled = prevAnimationEnabled;
});
// The animated choice list is updated in a microtask (a debounced sync).
async function setValue(survey: SurveyModel, name: string, value: any): Promise<void> {
  await act(async () => {
    survey.setValue(name, value);
    await Promise.resolve();
  });
  await act(async () => { await Promise.resolve(); });
}
function renderedValues(survey: SurveyModel, name: string): Array<any> {
  return (survey.getQuestionByName(name) as QuestionSelectBase).renderedChoices.map(item => item.value);
}
function itemTexts(container: HTMLElement, name: string): Array<string> {
  const items = container.querySelectorAll(`div[data-name='${name}'] .sd-item .sd-item__control-label`);
  return Array.from(items).map(item => (item.textContent || "").trim());
}

describe("An animated choice list removes the choices that are gone, Bug#12544", () => {
  const choices = [{ value: "item1", text: "Item 1" }, { value: "item2", text: "Item 2" }, { value: "item3", text: "Item 3" }];
  it("carry forward from a radiogroup, mode selected", async () => {
    const survey = new SurveyModel({ elements: [
      { type: "radiogroup", name: "q1", choices: choices },
      { type: "checkbox", name: "selected", choicesFromQuestion: "q1", choicesFromQuestionMode: "selected" }
    ] });
    const container = render(survey);
    expect(survey.getQuestionByName("selected").animationAllowed, "the animation runs").toBe(true);
    await setValue(survey, "q1", "item1");
    expect(renderedValues(survey, "selected"), "#1").toEqual(["item1"]);
    expect(itemTexts(container, "selected"), "#1, markup").toEqual(["Item 1"]);
    await setValue(survey, "q1", "item2");
    expect(renderedValues(survey, "selected"), "#2").toEqual(["item2"]);
    expect(itemTexts(container, "selected"), "#2, markup").toEqual(["Item 2"]);
    await setValue(survey, "q1", "item3");
    expect(renderedValues(survey, "selected"), "#3").toEqual(["item3"]);
    expect(itemTexts(container, "selected"), "#3, markup").toEqual(["Item 3"]);
    survey.dispose();
  });
  it("carry forward from a radiogroup, mode unselected", async () => {
    const survey = new SurveyModel({ elements: [
      { type: "radiogroup", name: "q2", choices: choices },
      { type: "checkbox", name: "unselected", choicesFromQuestion: "q2", choicesFromQuestionMode: "unselected" }
    ] });
    const container = render(survey);
    await setValue(survey, "q2", "item1");
    expect(renderedValues(survey, "unselected"), "#1").toEqual(["item2", "item3"]);
    expect(itemTexts(container, "unselected"), "#1, markup").toEqual(["Item 2", "Item 3"]);
    await setValue(survey, "q2", "item2");
    expect(renderedValues(survey, "unselected"), "#2").toEqual(["item1", "item3"]);
    expect(itemTexts(container, "unselected"), "#2, markup").toEqual(["Item 1", "Item 3"]);
    survey.dispose();
  });
  it("choicesVisibleIf", async () => {
    const survey = new SurveyModel({ elements: [
      { type: "radiogroup", name: "q1", choices: choices },
      { type: "checkbox", name: "q2", choices: choices, choicesVisibleIf: "{item} = {q1}" }
    ] });
    const container = render(survey);
    await setValue(survey, "q1", "item1");
    expect(renderedValues(survey, "q2"), "#1").toEqual(["item1"]);
    await setValue(survey, "q1", "item2");
    expect(renderedValues(survey, "q2"), "#2").toEqual(["item2"]);
    expect(itemTexts(container, "q2"), "#2, markup").toEqual(["Item 2"]);
    survey.dispose();
  });
});
