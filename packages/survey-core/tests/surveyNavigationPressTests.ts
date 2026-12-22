import { SurveyModel } from "../src/survey";
import { settings } from "../src/settings";

import { describe, test, expect, afterEach } from "vitest";

// A renderer calls doMouseDown on the button's mousedown and the action on its click;
// a blur between them commits the value of the focused question.
function pressButton(survey: SurveyModel, id: string): void {
  survey.navigationBar.getActionById(id).doMouseDown({});
}
function clickButton(survey: SurveyModel, id: string): void {
  survey.navigationBar.getActionById(id).action();
}

describe("Navigation button press", () => {
  const autoAdvanceDelay = settings.autoAdvanceDelay;
  afterEach(() => {
    settings.autoAdvanceDelay = autoAdvanceDelay;
  });
  const twoPagesJson = {
    pages: [
      { name: "page1", elements: [
        { type: "text", name: "q1" },
        { type: "text", name: "q2", visibleIf: "{q1} = 'yes'" }
      ] },
      { name: "page2", elements: [{ type: "text", name: "q3" }] }
    ]
  };
  test("Next: a question shown on the current page during the press keeps the page, Bug#12587", () => {
    const survey = new SurveyModel(twoPagesJson);
    pressButton(survey, "sv-nav-next");
    survey.setValue("q1", "yes");
    expect(survey.getQuestionByName("q2").isVisible, "q2 is shown").toBe(true);
    clickButton(survey, "sv-nav-next");
    expect(survey.currentPage.name, "the click is dropped").toBe("page1");
    pressButton(survey, "sv-nav-next");
    clickButton(survey, "sv-nav-next");
    expect(survey.currentPage.name, "the next click goes on").toBe("page2");
  });
  test("Next: a click without a press goes on, Bug#12587", () => {
    const survey = new SurveyModel(twoPagesJson);
    pressButton(survey, "sv-nav-next");
    survey.setValue("q1", "yes");
    clickButton(survey, "sv-nav-next");
    expect(survey.currentPage.name, "the click is dropped").toBe("page1");
    clickButton(survey, "sv-nav-next");
    expect(survey.currentPage.name, "a keyboard click goes on").toBe("page2");
  });
  test("Next: a question hidden during the press does not keep the page, Bug#12587", () => {
    const survey = new SurveyModel(twoPagesJson);
    survey.setValue("q1", "yes");
    pressButton(survey, "sv-nav-next");
    survey.setValue("q1", "no");
    expect(survey.getQuestionByName("q2").isVisible, "q2 is hidden").toBe(false);
    clickButton(survey, "sv-nav-next");
    expect(survey.currentPage.name, "page2").toBe("page2");
  });
  test("Next: a question shown on another page during the press does not keep the page, Bug#12587", () => {
    const survey = new SurveyModel({
      pages: [
        { name: "page1", elements: [{ type: "text", name: "q1" }] },
        { name: "page2", elements: [
          { type: "text", name: "q2" },
          { type: "text", name: "q3", visibleIf: "{q1} = 'yes'" }
        ] }
      ]
    });
    pressButton(survey, "sv-nav-next");
    survey.setValue("q1", "yes");
    expect(survey.getQuestionByName("q3").isVisible, "q3 is shown").toBe(true);
    clickButton(survey, "sv-nav-next");
    expect(survey.currentPage.name, "page2").toBe("page2");
  });
  test("Next: a panel shown on the current page during the press keeps the page, Bug#12587", () => {
    const survey = new SurveyModel({
      pages: [
        { name: "page1", elements: [
          { type: "text", name: "q1" },
          { type: "panel", name: "panel1", visibleIf: "{q1} = 'yes'", elements: [{ type: "text", name: "q2" }] }
        ] },
        { name: "page2", elements: [{ type: "text", name: "q3" }] }
      ]
    });
    pressButton(survey, "sv-nav-next");
    survey.setValue("q1", "yes");
    expect(survey.getPanelByName("panel1").isVisible, "panel1 is shown").toBe(true);
    clickButton(survey, "sv-nav-next");
    expect(survey.currentPage.name, "the click is dropped").toBe("page1");
  });
  test("Next: nextPage() called from code is not affected by the press, Bug#12587", () => {
    const survey = new SurveyModel(twoPagesJson);
    pressButton(survey, "sv-nav-next");
    survey.setValue("q1", "yes");
    expect(survey.nextPage()).toBe(true);
    expect(survey.currentPage.name, "page2").toBe("page2");
  });
  test("Next: the page switched by auto-advance during the press is not left by the click, Bug#12587", () => {
    settings.autoAdvanceDelay = 0;
    const survey = new SurveyModel({
      autoAdvanceEnabled: true,
      pages: [
        { name: "page1", elements: [{ type: "text", name: "q1" }] },
        { name: "page2", elements: [{ type: "text", name: "q2" }] },
        { name: "page3", elements: [{ type: "text", name: "q3" }] }
      ]
    });
    pressButton(survey, "sv-nav-next");
    survey.setValue("q1", "a");
    expect(survey.currentPage.name, "auto-advance").toBe("page2");
    clickButton(survey, "sv-nav-next");
    expect(survey.currentPage.name, "the click is dropped").toBe("page2");
  });
  test("Next: the question switched by auto-advance during the press is not left by the click, Bug#12587", () => {
    settings.autoAdvanceDelay = 0;
    const survey = new SurveyModel({
      autoAdvanceEnabled: true,
      questionsOnPageMode: "questionPerPage",
      elements: [
        { type: "text", name: "q1" },
        { type: "text", name: "q2" },
        { type: "text", name: "q3" }
      ]
    });
    pressButton(survey, "sv-nav-next");
    survey.setValue("q1", "a");
    expect(survey.currentSingleElement.name, "auto-advance").toBe("q2");
    clickButton(survey, "sv-nav-next");
    expect(survey.currentSingleElement.name, "the click is dropped").toBe("q2");
  });
  test("Next: a dropped click validates the value changes again, Bug#12587", () => {
    const survey = new SurveyModel({
      checkErrorsMode: "onValueChanged",
      pages: [
        { name: "page1", elements: [
          { type: "text", name: "q1" },
          { type: "text", name: "q2", visibleIf: "{q1} notempty", validators: [{ type: "numeric", maxValue: 5 }] }
        ] },
        { name: "page2", elements: [{ type: "text", name: "q3" }] }
      ]
    });
    pressButton(survey, "sv-nav-next");
    survey.setValue("q1", "a");
    clickButton(survey, "sv-nav-next");
    expect(survey.currentPage.name, "the click is dropped").toBe("page1");
    survey.setValue("q2", 10);
    expect(survey.getQuestionByName("q2").errors.length, "q2 is validated on value changed").toBe(1);
  });
  test("Previous: the click uses its press, a keyboard click on Next goes on, Bug#12587", () => {
    const survey = new SurveyModel({
      pages: [
        { name: "page1", elements: [{ type: "text", name: "q1" }] },
        { name: "page2", elements: [{ type: "text", name: "q2" }] },
        { name: "page3", elements: [{ type: "text", name: "q3" }] }
      ]
    });
    survey.currentPageNo = 1;
    pressButton(survey, "sv-nav-prev");
    clickButton(survey, "sv-nav-prev");
    expect(survey.currentPage.name, "page1").toBe("page1");
    clickButton(survey, "sv-nav-next");
    expect(survey.currentPage.name, "a keyboard click on Next goes on").toBe("page2");
  });
  test("Previous: the page switched by auto-advance during the press is not left by the click, Bug#12587", () => {
    settings.autoAdvanceDelay = 0;
    const survey = new SurveyModel({
      autoAdvanceEnabled: true,
      pages: [
        { name: "page1", elements: [{ type: "text", name: "q1" }] },
        { name: "page2", elements: [{ type: "text", name: "q2" }] },
        { name: "page3", elements: [{ type: "text", name: "q3" }] }
      ]
    });
    survey.currentPageNo = 1;
    pressButton(survey, "sv-nav-prev");
    survey.setValue("q2", "a");
    expect(survey.currentPage.name, "auto-advance").toBe("page3");
    clickButton(survey, "sv-nav-prev");
    expect(survey.currentPage.name, "the click is dropped").toBe("page3");
  });
  test("Complete: a question shown during the press does not complete the survey, Bug#12587", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "q1" },
        { type: "text", name: "q2", visibleIf: "{q1} = 'yes'" }
      ]
    });
    pressButton(survey, "sv-nav-complete");
    survey.setValue("q1", "yes");
    clickButton(survey, "sv-nav-complete");
    expect(survey.state, "the click is dropped").toBe("running");
    pressButton(survey, "sv-nav-complete");
    clickButton(survey, "sv-nav-complete");
    expect(survey.state, "the next click completes").toBe("completed");
  });
  test("Preview: a question shown during the press does not show the preview, Bug#12587", () => {
    const survey = new SurveyModel({
      showPreviewBeforeComplete: true,
      elements: [
        { type: "text", name: "q1" },
        { type: "text", name: "q2", visibleIf: "{q1} = 'yes'" }
      ]
    });
    pressButton(survey, "sv-nav-preview");
    survey.setValue("q1", "yes");
    clickButton(survey, "sv-nav-preview");
    expect(survey.isShowingPreview, "the click is dropped").toBe(false);
    pressButton(survey, "sv-nav-preview");
    clickButton(survey, "sv-nav-preview");
    expect(survey.isShowingPreview, "the next click shows the preview").toBe(true);
  });
});
