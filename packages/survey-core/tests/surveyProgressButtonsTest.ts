import { SurveyModel } from "../src/survey";
import { ProgressButtons } from "../src/progress-buttons";

import { describe, test, expect, vi, beforeEach, afterEach } from "vitest";
describe("ProgressButtons", () => {
  test("ProgressButtons list elements", () => {
    const json: any = {
      "pages": [
        {
          "name": "page1",
          "elements": [
            {
              "type": "text",
              "name": "question1"
            }
          ]
        },
        {
          "name": "page2",
          "elements": [
            {
              "type": "text",
              "name": "question2"
            }
          ]
        },
        {
          "name": "page3",
          "elements": [
            {
              "type": "text",
              "name": "question3"
            }
          ]
        }
      ]
    };
    const survey: SurveyModel = new SurveyModel(json);
    const progress: ProgressButtons = new ProgressButtons(survey);
    expect(progress.getListElementCss(0), "1) Page 1 style is current (no answers yet)").toBe(survey.css.progressButtonsListElementCurrent);
    expect(progress.getListElementCss(1), "1) Page 2 style is empty").toBe("");
    expect(progress.getListElementCss(2), "1) Page 3 style is empty").toBe("");

    survey.setValue("question1", "answer");
    expect(progress.getListElementCss(0), "2) Page 1 style is passed and current").toBe(survey.css.progressButtonsListElementPassed + " " + survey.css.progressButtonsListElementCurrent);

    progress.clickListElement(2);
    expect(survey.currentPageNo, "currentPageNo #1").toBe(2);
    expect(progress.getListElementCss(0), "3) Page 1 style is passed").toBe(survey.css.progressButtonsListElementPassed);
    expect(progress.getListElementCss(1), "3) Page 2 style is empty (skipped)").toBe("");
    expect(progress.getListElementCss(2), "3) Page 3 style is current (no answers)").toBe(survey.css.progressButtonsListElementCurrent);

    progress.clickListElement(0);
    expect(survey.currentPageNo, "currentPageNo #2").toBe(0);
    expect(progress.getListElementCss(0), "4) Page 1 style is passed and current").toBe(survey.css.progressButtonsListElementPassed + " " +
    survey.css.progressButtonsListElementCurrent);
    expect(progress.getListElementCss(1), "4) Page 2 style is empty (never rendered)").toBe("");
    expect(progress.getListElementCss(2), "4) Page 3 style is empty (visited without answers)").toBe("");
  });
  test("ProgressButtons list elements non clickable", () => {
    let json: any = {
      "pages": [
        {
          "name": "page1",
          "elements": [
            {
              "type": "text",
              "name": "question1"
            }
          ]
        },
        {
          "name": "page2",
          "elements": [
            {
              "type": "text",
              "name": "question2"
            }
          ]
        },
        {
          "name": "page3",
          "elements": [
            {
              "type": "text",
              "name": "question3"
            }
          ]
        }
      ]
    };
    let survey: SurveyModel = new SurveyModel(json);
    survey.onServerValidateQuestions.add((_: any, options: any) => options.complete());
    let progress: ProgressButtons = new ProgressButtons(survey);
    expect(progress.getListElementCss(0), "1) Page 1 style is current").toBe(survey.css.progressButtonsListElementCurrent);
    expect(progress.getListElementCss(1), "1) Page 2 style is empty").toBe("");
    expect(progress.getListElementCss(2), "1) Page 3 style is non clickable").toBe(survey.css.progressButtonsListElementNonClickable);
  });
  test("getTabIndex returns 0 for current page and -1 for others", () => {
    const survey = new SurveyModel({
      pages: [
        { name: "page1", elements: [{ type: "text", name: "q1" }] },
        { name: "page2", elements: [{ type: "text", name: "q2" }] },
        { name: "page3", elements: [{ type: "text", name: "q3" }] }
      ]
    });
    const progress = new ProgressButtons(survey);
    expect(progress.getTabIndex(0)).toBe(0);
    expect(progress.getTabIndex(1)).toBe(-1);
    expect(progress.getTabIndex(2)).toBe(-1);

    survey.currentPageNo = 2;
    expect(progress.getTabIndex(0)).toBe(-1);
    expect(progress.getTabIndex(1)).toBe(-1);
    expect(progress.getTabIndex(2)).toBe(0);
  });
  test("isPageSelected returns true only for current page", () => {
    const survey = new SurveyModel({
      pages: [
        { name: "page1", elements: [{ type: "text", name: "q1" }] },
        { name: "page2", elements: [{ type: "text", name: "q2" }] }
      ]
    });
    const progress = new ProgressButtons(survey);
    expect(progress.isPageSelected(0)).toBe(true);
    expect(progress.isPageSelected(1)).toBe(false);

    survey.currentPageNo = 1;
    expect(progress.isPageSelected(0)).toBe(false);
    expect(progress.isPageSelected(1)).toBe(true);
  });
  test("getButtonAriaLabel returns navigationTitle or fallback", () => {
    const survey = new SurveyModel({
      pages: [
        { name: "page1", navigationTitle: "Introduction", elements: [{ type: "text", name: "q1" }] },
        { name: "page2", elements: [{ type: "text", name: "q2" }] }
      ]
    });
    const progress = new ProgressButtons(survey);
    expect(progress.getButtonAriaLabel(survey.visiblePages[0])).toBe("Introduction");
    expect(progress.getButtonAriaLabel(survey.visiblePages[1])).toBe("page2");
  });
  test("onKeyDown navigates focus with arrow keys", () => {
    const survey = new SurveyModel({
      pages: [
        { name: "page1", elements: [{ type: "text", name: "q1" }] },
        { name: "page2", elements: [{ type: "text", name: "q2" }] },
        { name: "page3", elements: [{ type: "text", name: "q3" }] }
      ]
    });
    const progress = new ProgressButtons(survey);

    const focusedElements: string[] = [];
    const container = document.createElement("div");
    container.setAttribute("role", "tablist");
    for (let i = 0; i < 3; i++) {
      const btn = document.createElement("button");
      btn.dataset.pageIndex = String(i);
      btn.focus = () => focusedElements.push(String(i));
      container.appendChild(btn);
    }
    document.body.appendChild(container);

    const createKeyEvent = (key: string, targetIndex: number): KeyboardEvent => {
      const event = new KeyboardEvent("keydown", { key, bubbles: true });
      Object.defineProperty(event, "target", { value: container.children[targetIndex] });
      return event;
    };

    // ArrowRight from index 0 -> focuses index 1
    progress.onKeyDown(createKeyEvent("ArrowRight", 0));
    expect(focusedElements[focusedElements.length - 1]).toBe("1");

    // ArrowRight from index 2 -> wraps to index 0
    progress.onKeyDown(createKeyEvent("ArrowRight", 2));
    expect(focusedElements[focusedElements.length - 1]).toBe("0");

    // ArrowLeft from index 0 -> wraps to index 2
    progress.onKeyDown(createKeyEvent("ArrowLeft", 0));
    expect(focusedElements[focusedElements.length - 1]).toBe("2");

    // ArrowDown from index 1 -> focuses index 2
    progress.onKeyDown(createKeyEvent("ArrowDown", 1));
    expect(focusedElements[focusedElements.length - 1]).toBe("2");

    // ArrowUp from index 1 -> focuses index 0
    progress.onKeyDown(createKeyEvent("ArrowUp", 1));
    expect(focusedElements[focusedElements.length - 1]).toBe("0");

    // Home from index 2 -> focuses index 0
    progress.onKeyDown(createKeyEvent("Home", 2));
    expect(focusedElements[focusedElements.length - 1]).toBe("0");

    // End from index 0 -> focuses index 2
    progress.onKeyDown(createKeyEvent("End", 0));
    expect(focusedElements[focusedElements.length - 1]).toBe("2");

    document.body.removeChild(container);
  });
  test("onKeyDown does nothing for non-arrow keys", () => {
    const survey = new SurveyModel({
      pages: [
        { name: "page1", elements: [{ type: "text", name: "q1" }] },
        { name: "page2", elements: [{ type: "text", name: "q2" }] }
      ]
    });
    const progress = new ProgressButtons(survey);

    const container = document.createElement("div");
    container.setAttribute("role", "tablist");
    const btn = document.createElement("button");
    btn.dataset.pageIndex = "0";
    let focused = false;
    btn.focus = () => { focused = true; };
    container.appendChild(btn);

    const btn2 = document.createElement("button");
    btn2.dataset.pageIndex = "1";
    btn2.focus = () => { focused = true; };
    container.appendChild(btn2);
    document.body.appendChild(container);

    const event = new KeyboardEvent("keydown", { key: "Tab", bubbles: true });
    Object.defineProperty(event, "target", { value: container.children[0] });
    progress.onKeyDown(event);
    expect(focused).toBe(false);

    document.body.removeChild(container);
  });
  test("showItemDescriptions returns true when showItemTitles is true and false otherwise", () => {
    const survey = new SurveyModel({
      pages: [
        { name: "page1", elements: [{ type: "text", name: "q1" }] },
        { name: "page2", elements: [{ type: "text", name: "q2" }] }
      ],
      progressBarShowNavigationText: false
    });
    const progress = new ProgressButtons(survey);
    expect(progress.showItemDescriptions).toBe(false);

    survey.progressBarShowNavigationText = true;
    expect(progress.showItemDescriptions).toBe(true);
  });
  test("ProgressButtons progressText is updated on current page change", () => {
    const survey = new SurveyModel({
      pages: [
        { name: "page1", elements: [{ type: "text", name: "question1" }] },
        { name: "page2", elements: [{ type: "text", name: "question2" }] },
        { name: "page3", elements: [{ type: "text", name: "question3" }] }
      ]
    });
    const progress = new ProgressButtons(survey);

    expect(progress.progressText).toBe("Page 1 of 3");

    survey.nextPage();

    expect(progress.progressText).toBe("Page 2 of 3");
  });
  test("ProgressButtons passed pages survive uiState save & restore", () => {
    const json: any = {
      pages: [
        { name: "page1", elements: [{ type: "text", name: "question1" }] },
        { name: "page2", elements: [{ type: "text", name: "question2" }] },
        { name: "page3", elements: [{ type: "text", name: "question3" }] }
      ]
    };
    // MERGE(V3): this test (and "ProgressButtons restores the actually active page" below)
    // conflicts every merge. V3 captures visited pages as `{ shown: true }` and drives state by
    // navigation (currentPage/currentPageNo); master (V2) captures `{ passed: true }` and drives
    // state via ProgressButtons.clickListElement. Keep the V3 body on merge.
    // Source survey: visit page3 directly (page2 stays unvisited), leave all questions empty.
    const survey1: SurveyModel = new SurveyModel(json);
    survey1.currentPage = survey1.pages[2];
    const uiState: any = survey1.uiState;
    // Visited pages are captured as "shown", the skipped one is not.
    expect(uiState.pages.page1.shown, "page1 is captured as shown").toBe(true);
    expect(uiState.pages.page3.shown, "page3 is captured as shown").toBe(true);
    expect(uiState.pages.page2, "page2 was not visited, so it is not captured").toBe(undefined);

    // Target survey: a fresh model that restores the saved UI state.
    const survey2: SurveyModel = new SurveyModel(json);
    const progress2: ProgressButtons = new ProgressButtons(survey2);
    expect(progress2.isListElementPassed(2), "page3 is not passed before restore").toBe(false);

    survey2.uiState = uiState;
    // The visited page is restored as shown, but it is passed only once it has an answer.
    expect(survey2.pages[2].wasShown, "page3 is restored as shown").toBe(true);
    expect(progress2.isListElementPassed(2), "page3 is not passed after restore - it has no answers").toBe(false);
    expect(progress2.isListElementPassed(1), "page2 stays not passed after restore").toBe(false);
    // The survey is restored on the last passed page.
    expect(survey2.currentPageNo, "currentPageNo is restored to the last passed page").toBe(2);
    survey2.setValue("question3", "answer");
    expect(progress2.isListElementPassed(2), "page3 is passed once it has an answer").toBe(true);
  });
  test("Progress bar 'passed' style is not applied to a not-yet-visited page when its value is set via code, Issue#11740", () => {
    const json: any = {
      progressBarType: "pages",
      pages: [
        { name: "patient", title: "Patient", elements: [{ type: "text", name: "firstName" }] },
        { name: "history", title: "History", elements: [{ type: "comment", name: "currentMedications" }] },
        { name: "consent", title: "Consent", elements: [{ type: "boolean", name: "consentTreatment", isRequired: true }] },
      ],
    };
    const survey: SurveyModel = new SurveyModel(json);
    const progress: ProgressButtons = new ProgressButtons(survey);

    // After init no page is passed: the current (first) page has no answers, the others are not visited yet.
    expect(progress.isListElementPassed(0), "first page without answers is not passed after init").toBe(false);
    expect(progress.isListElementPassed(1), "history page is not passed after init").toBe(false);
    expect(progress.isListElementPassed(2), "consent page is not passed after init").toBe(false);

    // Setting a value via code on a not-yet-visited page does not mark it as passed.
    survey.setValue("currentMedications", "Aspirin");
    expect(progress.isListElementPassed(1), "history page is still not passed - the value was set via code").toBe(false);
    expect(survey.visiblePages[1].wasShown, "it is not marked as visited").toBe(false);
  });
  test("Progress bar does not mark an unvisited page as passed just because of a default value", () => {
    const survey: SurveyModel = new SurveyModel({
      pages: [
        { elements: [{ type: "text", name: "q1" }] },
        { elements: [{ type: "text", name: "q2", defaultValue: "x" }] },
      ],
    });
    const progress: ProgressButtons = new ProgressButtons(survey);
    expect(progress.isListElementPassed(0), "the current page without answers is not passed").toBe(false);
    expect(progress.isListElementPassed(1), "the unvisited page with a default value is not passed").toBe(false);
  });
  test("Progress bar does not mark an unvisited page as passed because of a calculated expression value", () => {
    const survey: SurveyModel = new SurveyModel({
      pages: [
        { elements: [{ type: "text", name: "q1" }] },
        { elements: [{ type: "expression", name: "date", expression: "currentDate()" }, { type: "html", name: "info", html: "<p>text</p>" }] },
      ],
    });
    const progress: ProgressButtons = new ProgressButtons(survey);
    expect(progress.isListElementPassed(0), "the current page without answers is not passed").toBe(false);
    expect(progress.isListElementPassed(1), "the unvisited page with an expression question is not passed").toBe(false);
  });
  test("Progress bar does not mark unvisited pages as passed when their values are set via API, Issue#11740", () => {
    const survey: SurveyModel = new SurveyModel({
      progressBarType: "pages",
      pages: [
        { name: "page1", elements: [{ type: "text", name: "q1" }] },
        { name: "page2", elements: [{ type: "text", name: "q2" }] },
        { name: "page3", elements: [{ type: "text", name: "q3" }] },
      ],
    });
    const progress: ProgressButtons = new ProgressButtons(survey);
    // Custom application logic loads data from its API and puts it into questions
    // that live on pages the respondent has not visited yet.
    survey.setValue("q2", "value from API");
    survey.setValue("q3", "value from API");
    expect(progress.isListElementPassed(0), "the current page without answers is not passed").toBe(false);
    expect(progress.isListElementPassed(1), "page2 got its value via API and is not passed").toBe(false);
    expect(progress.isListElementPassed(2), "page3 got its value via API and is not passed").toBe(false);
    survey.nextPage();
    expect(progress.isListElementPassed(1), "page2 is passed once it is shown").toBe(true);
    expect(progress.isListElementPassed(2), "page3 is still not passed").toBe(false);
  });
  test("Setting and merging survey.data marks pages with answers as visited, Issue#11740", () => {
    const survey: SurveyModel = new SurveyModel({
      progressBarType: "pages",
      pages: [
        { name: "page1", elements: [{ type: "text", name: "q1" }] },
        { name: "page2", elements: [{ type: "text", name: "q2" }] },
        { name: "page3", elements: [{ type: "text", name: "q3" }] },
      ],
    });
    const progress: ProgressButtons = new ProgressButtons(survey);
    // Assigning survey.data restores a previously saved state: answered pages are passed.
    survey.data = { q2: "stored answer" };
    expect(progress.isListElementPassed(0), "the current page without answers is not passed").toBe(false);
    expect(progress.isListElementPassed(1), "page2 answer is restored from data - the page is passed").toBe(true);
    expect(progress.isListElementPassed(2), "page3 has no answer - it is not passed").toBe(false);
    survey.mergeData({ q3: "merged answer" });
    expect(progress.isListElementPassed(2), "page3 answer is merged into data - the page is passed").toBe(true);
  });
  test("Progress bar does not mark unvisited pages as passed when a trigger sets their values, Issue#11740", () => {
    const survey: SurveyModel = new SurveyModel({
      pages: [
        { name: "page1", elements: [{ type: "text", name: "q1" }] },
        { name: "page2", elements: [{ type: "text", name: "q2" }] },
      ],
      triggers: [{ type: "setvalue", expression: "{q1} = 'a'", setToName: "q2", setValue: "value from trigger" }],
    });
    const progress: ProgressButtons = new ProgressButtons(survey);
    survey.setValue("q1", "a");
    expect(survey.getValue("q2"), "the trigger has set the value").toBe("value from trigger");
    expect(progress.isListElementPassed(1), "page2 got its value from a trigger and is not passed").toBe(false);
  });
  test("Progress bar does not mark a visited page without answers as passed", () => {
    const survey: SurveyModel = new SurveyModel({
      pages: [
        { name: "page1", elements: [{ type: "text", name: "q1" }] },
        { name: "page2", elements: [{ type: "text", name: "q2", defaultValue: "x" }] },
        { name: "page3", elements: [{ type: "text", name: "q3" }] },
      ],
    });
    const progress: ProgressButtons = new ProgressButtons(survey);
    expect(progress.isListElementPassed(0), "page1 without answers is not passed").toBe(false);
    survey.setValue("q1", "answer");
    expect(progress.isListElementPassed(0), "page1 is passed once it has an answer").toBe(true);
    survey.nextPage();
    expect(progress.isListElementPassed(1), "page2 with a default value only is not passed").toBe(false);
    survey.nextPage();
    survey.prevPage();
    expect(progress.isListElementPassed(2), "visited page3 without answers is not passed").toBe(false);
    expect(progress.isListElementPassed(1), "page2 with a default value only is still not passed").toBe(false);
    survey.setValue("q2", "y");
    expect(progress.isListElementPassed(1), "page2 is passed once its value is changed").toBe(true);
    survey.clearValue("q1");
    expect(progress.isListElementPassed(0), "page1 is not passed once its answer is cleared").toBe(false);
  });
  test("Progress bar does not mark a page with an unanswered required question as passed", () => {
    const survey: SurveyModel = new SurveyModel({
      pages: [
        {
          name: "page1", elements: [
            { type: "text", name: "q1" },
            { type: "text", name: "q2", isRequired: true },
            { type: "text", name: "q3", isRequired: true, visibleIf: "{q1} != 'hide'" },
            { type: "panel", name: "panel1", elements: [{ type: "text", name: "q4", isRequired: true }] },
          ]
        },
        { name: "page2", elements: [{ type: "text", name: "q5" }] },
      ],
    });
    const progress: ProgressButtons = new ProgressButtons(survey);
    survey.setValue("q1", "answer");
    expect(progress.isListElementPassed(0), "required questions are not answered").toBe(false);
    survey.setValue("q2", "answer");
    survey.setValue("q4", "answer");
    expect(progress.isListElementPassed(0), "the required q3 is not answered").toBe(false);
    survey.setValue("q1", "hide");
    expect(progress.isListElementPassed(0), "the unanswered required q3 is invisible").toBe(true);
    survey.setValue("q1", "answer");
    survey.setValue("q3", "answer");
    expect(progress.isListElementPassed(0), "all required questions are answered").toBe(true);
    survey.clearValue("q4");
    expect(progress.isListElementPassed(0), "the required q4 in a panel is cleared").toBe(false);
    expect(survey.getQuestionByName("q4").errors, "no errors are shown").toHaveLength(0);
  });
  test("ProgressButtons changes a property on survey value change to update the list elements", () => {
    const survey: SurveyModel = new SurveyModel({
      pages: [
        { name: "page1", elements: [{ type: "text", name: "q1" }] },
        { name: "page2", elements: [{ type: "text", name: "q2" }] },
      ],
    });
    const handlersCount = survey.onValueChanged.length;
    const progress: ProgressButtons = new ProgressButtons(survey);
    let counter = 0;
    progress.onPropertyChanged.add(() => counter++);
    survey.setValue("q1", "answer");
    expect(counter, "a property is changed on value change").toBe(1);
    expect(survey.onValueChanged.length, "subscribed to survey.onValueChanged").toBe(handlersCount + 1);
    progress.dispose();
    expect(survey.onValueChanged.length, "unsubscribed from survey.onValueChanged on dispose").toBe(handlersCount);
  });
  test("ProgressButtons restores the actually active page, not the furthest visited", () => {
    const json: any = {
      pages: [
        { name: "page1", elements: [{ type: "text", name: "q1" }] },
        { name: "page2", elements: [{ type: "text", name: "q2" }] },
        { name: "page3", elements: [{ type: "text", name: "q3" }] },
        { name: "page4", elements: [{ type: "text", name: "q4" }] },
        { name: "page5", elements: [{ type: "text", name: "q5" }] }
      ]
    };
    // Visit page1 -> page3 -> page4 -> back to page3, WITHOUT focusing questions or
    // entering values, so the restore relies purely on the saved current page (not on
    // activeElementName, which would restore the last focused question's page).
    const survey1: SurveyModel = new SurveyModel(json);
    survey1.currentPageNo = 2; // page3
    survey1.currentPageNo = 3; // page4
    survey1.currentPageNo = 2; // back to page3 (the actually active page)
    const uiState: any = survey1.uiState;
    expect(uiState.activeElementName, "no question was focused").toBe(undefined);
    expect(uiState.currentPageName, "the actually active page is captured").toBe("page3");
    // page4 was visited (further than the active page) and is still marked shown.
    expect(uiState.pages.page4.shown, "page4 stays shown").toBe(true);

    const survey2: SurveyModel = new SurveyModel(json);
    survey2.uiState = uiState;
    // Restored on page3 (the active page), NOT page4 (the furthest visited).
    expect(survey2.currentPageNo, "restored on the active page, not the furthest visited").toBe(2);
  });

  test("The page buttons view is not used in the questionPerPage mode, Bug#11773", () => {
    const json: any = {
      showProgressBar: true,
      pages: [
        { name: "page1", elements: [{ type: "text", name: "q1" }] },
        { name: "page2", elements: [{ type: "text", name: "q2" }] }
      ]
    };
    const survey: SurveyModel = new SurveyModel(json);
    expect(survey.getProgressTypeComponent(), "standard mode").toBe("sv-progress-pages");

    survey.questionsOnPageMode = "questionPerPage";
    expect(survey.getProgressTypeComponent(), "questionPerPage").toBe("sv-progress-questions");

    survey.questionsOnPageMode = "inputPerPage";
    expect(survey.getProgressTypeComponent(), "inputPerPage").toBe("sv-progress-questions");

    survey.questionsOnPageMode = "standard";
    expect(survey.getProgressTypeComponent(), "back to standard").toBe("sv-progress-pages");
  });

  test("A page with a required dynamic matrix / panel and required inner questions is passed when answered, Bug#12483", () => {
    const json: any = {
      showProgressBar: true,
      pages: [
        { name: "contactsPage", elements: [{
          type: "matrixdynamic", name: "contacts", isRequired: true, rowCount: 1,
          columns: [
            { name: "name", cellType: "text", isRequired: true },
            { name: "email", cellType: "text", isRequired: true }
          ]
        }] },
        { name: "peoplePage", elements: [{
          type: "paneldynamic", name: "people", isRequired: true, panelCount: 1,
          templateElements: [
            { type: "text", name: "name", isRequired: true },
            { type: "text", name: "role", isRequired: true }
          ]
        }] },
        { name: "lastPage", elements: [{ type: "text", name: "notes" }] }
      ]
    };
    const survey = new SurveyModel(json);
    const progress = new ProgressButtons(survey);
    survey.mergeData({ contacts: [{ name: "Ann", email: "ann@example.com" }], people: [{ name: "Bob", role: "Dev" }] });
    expect((<any>survey.getQuestionByName("contacts")).visibleRows.length, "matrix rows are built").toBe(1);
    expect((<any>survey.getQuestionByName("people")).panels.length, "dynamic panels are built").toBe(1);

    expect(survey.pages[0].getProgressInfo().requiredQuestionCount, "matrix page: required").toBe(2);
    expect(survey.pages[0].getProgressInfo().requiredAnsweredQuestionCount, "matrix page: required answered").toBe(2);
    expect(survey.pages[1].getProgressInfo().requiredQuestionCount, "panel page: required").toBe(2);
    expect(survey.pages[1].getProgressInfo().requiredAnsweredQuestionCount, "panel page: required answered").toBe(2);

    survey.nextPage();
    survey.nextPage();
    expect(survey.currentPageNo, "on the last page").toBe(2);
    expect(progress.isListElementPassed(0), "matrix page is passed").toBe(true);
    expect(progress.isListElementPassed(1), "dynamic panel page is passed").toBe(true);
  });

  test("A required container keeps the required count of its inner questions, Bug#12483", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "panel", name: "panel1", isRequired: true, elements: [
          { type: "text", name: "q1", isRequired: true },
          { type: "text", name: "q2", isRequired: true }
        ] },
        { type: "multipletext", name: "mt", isRequired: true, items: [
          { name: "a", isRequired: true },
          { name: "b", isRequired: true }
        ] },
        { type: "panel", name: "panel2", isRequired: true, elements: [
          { type: "text", name: "q3" },
          { type: "text", name: "q4" }
        ] }
      ]
    });
    const panel1 = survey.getPanelByName("panel1");
    const mt = survey.getQuestionByName("mt");
    const panel2 = survey.getPanelByName("panel2");

    survey.setValue("q1", "x");
    expect(panel1.getProgressInfo().requiredQuestionCount, "panel: one of two answered, required").toBe(2);
    expect(panel1.getProgressInfo().requiredAnsweredQuestionCount, "panel: one of two answered, required answered").toBe(1);
    survey.setValue("q2", "y");
    expect(panel1.getProgressInfo().requiredAnsweredQuestionCount, "panel: both answered").toBe(2);

    survey.setValue("mt", { a: "1", b: "2" });
    expect(mt.getProgressInfo().requiredQuestionCount, "multipletext: required").toBe(2);
    expect(mt.getProgressInfo().requiredAnsweredQuestionCount, "multipletext: required answered").toBe(2);

    expect(panel2.getProgressInfo().requiredQuestionCount, "panel without required inner questions counts as one required").toBe(1);
    expect(panel2.getProgressInfo().requiredAnsweredQuestionCount, "nothing answered").toBe(0);
    survey.setValue("q3", "z");
    expect(panel2.getProgressInfo().requiredAnsweredQuestionCount, "one inner question answered").toBe(1);
  });
  const pagesShownByAnswerJson = {
    showQuestionNumbers: "on",
    pages: [
      { name: "page1", elements: [{ type: "radiogroup", name: "q1", choices: ["a", "b"] }] },
      { name: "page2", visibleIf: "{q1} = 'a'", elements: [{ type: "text", name: "q2" }] },
      { name: "page3", visibleIf: "{q1} = 'a'", elements: [{ type: "text", name: "q3" }] },
      { name: "page4", visibleIf: "{q1} = 'a'", elements: [{ type: "text", name: "q4" }] },
      { name: "page5", elements: [{ type: "text", name: "q5" }] }
    ]
  };
  test("The progress bar model keeps visible indexes updated once per condition run when pages change visibility", () => {
    const survey = new SurveyModel(pagesShownByAnswerJson);
    const progress: ProgressButtons = survey.progressBar;
    expect(progress.items.map(page => page.name), "pages before the answer").toEqual(["page1", "page5"]);
    expect(survey.onPageVisibleChanged.isEmpty, "the progress bar does not handle onPageVisibleChanged").toBe(true);
    const q5 = survey.getQuestionByName("q5");
    const setVisibleIndex = vi.spyOn(q5, "setVisibleIndex");
    survey.setValue("q1", "a");
    expect(setVisibleIndex, "one visible index update for three pages shown").toHaveBeenCalledTimes(1);
    expect(q5.visibleIndex, "q5 index after the shown pages").toBe(4);
    expect(progress.items.map(page => page.name), "pages after the answer").toEqual(["page1", "page2", "page3", "page4", "page5"]);
  });
  test("Progress bar items are calculated when read, not on every page visibility change", () => {
    const survey = new SurveyModel(pagesShownByAnswerJson);
    const progress: ProgressButtons = survey.progressBar;
    const navigationPages = vi.spyOn(survey, "navigationPages", "get");
    survey.setValue("q1", "a");
    expect(navigationPages, "three pages are shown, the items are not read").toHaveBeenCalledTimes(0);
    expect(progress.items.map(page => page.name), "items after pages are shown").toEqual(["page1", "page2", "page3", "page4", "page5"]);
    expect(progress.items.map(page => page.name), "items read again").toEqual(["page1", "page2", "page3", "page4", "page5"]);
    expect(navigationPages, "one calculation for two reads").toHaveBeenCalledTimes(1);
    survey.setValue("q1", "b");
    expect(progress.items.map(page => page.name), "items after pages are hidden").toEqual(["page1", "page5"]);
    expect(navigationPages, "calculated again after the change").toHaveBeenCalledTimes(2);
  });
  test("ProgressButtons marks inline steps without a navigation description", () => {
    const survey = new SurveyModel({
      showProgressBar: true,
      progressBarType: "pages",
      progressBarShowNavigationText: true,
      progressBarNavigationTextLocation: "inline",
      pages: [
        { name: "page1", navigationTitle: "Step 1", elements: [{ type: "text", name: "q1" }] },
        { name: "page2", navigationTitle: "Step 2", navigationDescription: "Details", elements: [{ type: "text", name: "q2" }] }
      ]
    });
    const progress = new ProgressButtons(survey);
    const noDescription = survey.css.progressButtonsListElementNoDescription;
    expect(noDescription, "the css class is defined").toBe("sd-progress-buttons__list-element--no-description");
    expect(progress.getListElementCss(0), "inline step without a description").toContain(noDescription);
    expect(progress.getListElementCss(1), "inline step with a description").not.toContain(noDescription);

    survey.progressBarNavigationTextLocation = "top";
    expect(progress.getListElementCss(0), "not inline: no class").not.toContain(noDescription);

    survey.progressBarNavigationTextLocation = "inline";
    survey.progressBarShowNavigationText = false;
    expect(progress.getListElementCss(0), "navigation text is hidden: no class").not.toContain(noDescription);
  });

  describe("scroll the current step into view", () => {
    const stepWidth = 100;
    const containerWidth = 250;
    const createPages = () => [1, 2, 3, 4, 5].map(i => ({ name: "page" + i, elements: [{ type: "text", name: "q" + i }] }));
    let host: HTMLElement;

    // The markup the renderers produce, inside a host element that clips its content and has a scroll offset of its own.
    // The current css class stays on the first step: a renderer may update the classes after the scroll.
    const renderSteps = (survey: SurveyModel, currentClass: string): HTMLElement => {
      const setRect = (el: HTMLElement, getLeft: () => number, width: number) => {
        el.getBoundingClientRect = () => ({ left: getLeft(), right: getLeft() + width, top: 0, bottom: 20, width: width, height: 20 } as DOMRect);
        Object.defineProperty(el, "clientWidth", { value: width });
      };
      host = document.createElement("div");
      host.style.overflowX = "hidden";
      host.innerHTML = "<div class='root'><div role='tablist'><div class='container'><ul></ul></div></div></div>";
      Object.defineProperty(host, "scrollWidth", { value: 1000 });
      setRect(host, () => 0, 50);
      document.body.appendChild(host);
      const container = host.querySelector(".container") as HTMLElement;
      container.style.overflowX = "auto";
      const steps = survey.progressBar.items.length;
      Object.defineProperty(container, "scrollWidth", { value: steps * stepWidth });
      setRect(container, () => 0, containerWidth);
      for (let i = 0; i < steps; i++) {
        const li = document.createElement("li");
        li.className = i === 0 ? currentClass : "";
        li.innerHTML = "<button data-page-index='" + i + "'></button>";
        setRect(li, () => i * stepWidth - container.scrollLeft, stepWidth);
        container.querySelector("ul")!.appendChild(li);
      }
      survey.rootElement = host.querySelector(".root") as HTMLElement;
      return container;
    };
    beforeEach(() => {
      vi.useFakeTimers();
    });
    afterEach(() => {
      vi.useRealTimers();
      host?.remove();
    });

    ["step--current", "my-step my-step--current", "md:font-bold"].forEach(currentClass => {
      test("on a page change, css class: " + currentClass, () => {
        const survey = new SurveyModel({ showProgressBar: true, progressBarType: "pages", pages: createPages() });
        survey.css = { progressButtonsListElementCurrent: currentClass };
        const container = renderSteps(survey, currentClass);
        survey.currentPageNo = 4;
        vi.runAllTimers();
        expect(container.scrollLeft, "the last step is aligned to the right edge").toBe(5 * stepWidth - containerWidth);
        survey.currentPageNo = 1;
        vi.runAllTimers();
        expect(container.scrollLeft, "the second step is aligned to the left edge").toBe(stepWidth);
        expect(host.scrollLeft, "the host element is not scrolled").toBe(0);
        survey.dispose();
      });
    });
    test("when the preview is shown and cancelled", () => {
      const survey = new SurveyModel({
        showProgressBar: true, progressBarType: "pages", showPreviewBeforeComplete: true, showPreviewInNavigation: true, pages: createPages()
      });
      const container = renderSteps(survey, "step--current");
      survey.currentPageNo = 4;
      vi.runAllTimers();
      expect(container.scrollLeft, "the last page").toBe(5 * stepWidth - containerWidth);
      survey.showPreview();
      vi.runAllTimers();
      expect(survey.state, "the preview is shown").toBe("preview");
      expect(container.scrollLeft, "the preview step").toBe(6 * stepWidth - containerWidth);
      survey.cancelPreview(0);
      vi.runAllTimers();
      expect(survey.currentPageNo, "the first page is current").toBe(0);
      expect(container.scrollLeft, "the first page").toBe(0);
      survey.dispose();
    });
  });
});
