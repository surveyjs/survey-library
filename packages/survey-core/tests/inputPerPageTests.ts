import { SurveyModel } from "../src/survey";
import { PageModel } from "../src/page";
import { PanelModel } from "../src/panel";
import { Question } from "../src/question";
import { QuestionRatingModel } from "../src/question_rating";
import { QuestionMatrixDynamicModel } from "../src/question_matrixdynamic";
import { QuestionSingleInputSummary } from "../src/questionSingleInputSummary";
import { QuestionPanelDynamicModel } from "../src/question_paneldynamic";
import { QuestionMatrixDropdownModel } from "../src/question_matrixdropdown";
import { QuestionCheckboxModel } from "../src/question_checkbox";
import { Serializer } from "../src/jsonobject";
import { FunctionFactory, registerFunction } from "../src/functionsfactory";

import { describe, test, expect } from "vitest";
import { QuestionRadiogroupModel } from "../src/question_radiogroup";
describe("Input Per Page Tests", () => {
  function getSingleQuestion(page: PageModel): Question {
    if (page.visibleRows.length === 0) return <any>undefined;
    const q = <Question>page.visibleRows[0].elements[0];
    return q.singleInputQuestion || q;
  }

  test("singleInput should work the same as singleQuestion for standard questions", () => {
    const survey = new SurveyModel({
      questionsOnPageMode: "inputPerPage",
      elements: [
        { type: "text", name: "q1" },
        { type: "text", name: "q2" }
      ]
    });
    expect(survey.isSingleVisibleQuestion, "one question per page").toBe(true);
    const page: PageModel = survey.currentPage;
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is q1").toBe("q1");
    expect(page.visibleRows.length, "Just one visible row").toBe(1);
    expect(page.visibleRows[0].elements[0].name, "visible question is q1").toBe("q1");
    expect(getSingleQuestion(page).name, "getSingleQuestion is q1").toBe("q1");
    survey.performNext();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is q2").toBe("q2");
    expect(page.visibleRows[0].elements[0].name, "visible question is q2").toBe("q2");
    expect(getSingleQuestion(page).name, "getSingleQuestion is q2").toBe("q2");
  });
  test("singleInput works in designer as standard", () => {
    const survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON({
      questionsOnPageMode: "inputPerPage",
      elements: [
        { type: "text", name: "q1" },
        { type: "text", name: "q2" }
      ]
    });
    const page: PageModel = survey.currentPage;
    expect(survey.currentSingleQuestion?.name, "currentSingleQuestion is undefined").toBeFalsy();
    expect(page.visibleRows.length, "There are two rows").toBe(2);
    expect(page.visibleRows[0].elements[0].name, "visible question is q1").toBe("q1");
    expect(page.visibleRows[1].elements[0].name, "visible question is q2").toBe("q2");
  });
  test("singleInput for panel dynamic", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "paneldynamic", name: "panel1", title: "Root Panel",
          displayMode: "tab",
          panelCount: 1,
          templateElements: [
            { type: "text", name: "q1" },
            { type: "text", name: "q2" }
          ]
        },
        { type: "text", name: "q3" }
      ],
      questionsOnPageMode: "inputPerPage",
    });
    survey.css = { question: { nested: "q-nested", withFrame: "q-frame" } };
    expect(survey.isSingleVisibleInput, "isSingleVisibleInput is true").toBe(true);
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("panel1");
    expect(panel.panelCount, "panelCount is 1").toBe(1);
    expect(panel.panels.length, "There is one panel").toBe(1);
    const page: PageModel = survey.currentPage;
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is panel1, #1").toBe("panel1");
    let el = page.visibleRows[0].elements[0];
    expect(el.name, "page visible row is panel1, #1").toBe("panel1");
    expect(panel.singleInputQuestion.name, "singleInputQuestion, #1.1").toBe("q1");
    panel.singleInputQuestion.value = "a";
    survey.performNext();
    survey.performNext();
    expect(panel.singleInputQuestion.name, "singleInputQuestion, #1").toBe("panel1");
    expect(panel.getRootCss().indexOf("sd-question--single-input") > -1, "summary step keeps rootSingleInput, #1, Bug#11824").toBe(true);
    expect(panel.isRenderModeTab, "isRenderModeTab, #1").toBe(false);
    const rootCss = panel.singleInputQuestion.getRootCss();
    expect(rootCss.indexOf("q-frame") > -1, "rootCss has q-frame, #1").toBe(false);
    expect(rootCss.indexOf("q-nested") > -1, "rootCss has q-nested, #1").toBe(false);
    expect(panel.locRenderedTitle.textOrHtml, "panel title, #1").toBe("Root Panel");
    expect(panel.singleInputSummary, "wrapper panel title, #1").toBeTruthy();

    panel.singleInputSummary.items[0].btnEdit.action();
    el = <PanelModel>page.visibleRows[0].elements[0];
    expect(el.name, "page visible row is panel1, #2").toBe("panel1");
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is panel1, #2.1").toBe("panel1");
    expect(panel.singleInputQuestion.name, "singleInputQuestion, #2.1").toBe("q1");
    expect(panel.singleInputLocTitle.textOrHtml, "wrapper panel single title, #2.1").toBe("Panel 1");
    expect(panel.locRenderedTitle.textOrHtml, "wrapper panel title, #2.1").toBe("Panel 1");

    survey.performNext();
    el = <PanelModel>page.visibleRows[0].elements[0];
    expect(el.name, "page visible row is panel1, #2.2").toBe("panel1");
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is panel1, #2.2").toBe("panel1");
    expect(panel.singleInputQuestion.name, "singleInputQuestion, #2.2").toBe("q2");

    survey.performPrevious();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is panel1, #3").toBe("panel1");
    expect(panel.singleInputQuestion.name, "singleInputQuestion, #3").toBe("q1");

    survey.performNext();
    survey.performNext();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is panel1, #4").toBe("panel1");
    expect(panel.singleInputQuestion.name, "singleInputQuestion, #4").toBe("panel1");

    survey.performNext();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is q3, #5").toBe("q3");
    expect(survey.getQuestionByName("q3").singleInputQuestion?.name, "singleInputQuestion, #5").toBeFalsy();
  });
  test("singleInput and navigation buttons visibilty", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "paneldynamic", name: "panel1",
          panelCount: 1,
          templateElements: [
            { type: "text", name: "q1" },
            { type: "text", name: "q2" },
            { type: "text", name: "q3" }
          ]
        }
      ],
      questionsOnPageMode: "inputPerPage",
    });
    const panel = survey.getQuestionByName("panel1");
    expect(panel.locRemovePanelText.textOrHtml, "locRemovePanelText").toBe("Remove");
    expect(panel.singleInputQuestion.name, "singleInputQuestion, #0.1").toBe("q1");
    panel.singleInputQuestion.value = "a";
    survey.performNext();
    survey.performNext();
    survey.performNext();
    expect(panel.singleInputQuestion.name, "singleInputQuestion, #0").toBe("panel1");
    expect(survey.isShowPrevButton, "prev buttton, #0").toBe(false);
    expect(survey.isShowNextButton, "next buttton, #0").toBe(false);
    expect(survey.isCompleteButtonVisible, "complete buttton, #0").toBe(true);
    panel.singleInputSummary.items[0].btnEdit.action();
    expect(panel.singleInputQuestion.name, "singleInputQuestion, #1").toBe("q1");
    expect(survey.isShowPrevButton, "prev buttton, #1").toBe(true);
    expect(survey.isShowNextButton, "next buttton, #1").toBe(true);
    expect(survey.isCompleteButtonVisible, "complete buttton, #1").toBe(false);
    survey.performNext();
    expect(panel.singleInputQuestion.name, "singleInputQuestion, #2").toBe("q2");
    expect(survey.isShowPrevButton, "prev buttton, #2").toBe(true);
    expect(survey.isShowNextButton, "next buttton, #2").toBe(true);
    expect(survey.isCompleteButtonVisible, "complete buttton, #2").toBe(false);
    survey.performNext();
    expect(panel.singleInputQuestion.name, "singleInputQuestion, #3").toBe("q3");
    expect(survey.isShowPrevButton, "prev buttton, #3").toBe(true);
    expect(survey.isShowNextButton, "next buttton, #3").toBe(true);
    expect(survey.isCompleteButtonVisible, "complete buttton, #3").toBe(false);
    survey.performNext();
    expect(panel.singleInputQuestion.name, "singleInputQuestion, #4").toBe("panel1");
    expect(survey.isShowPrevButton, "prev buttton, #4").toBe(false);
    expect(survey.isShowNextButton, "next buttton, #4").toBe(false);
    expect(survey.isCompleteButtonVisible, "complete buttton, #4").toBe(true);
    panel.singleInputSummary.items[0].btnEdit.action();
    survey.performNext();
    survey.performNext();
    expect(panel.singleInputQuestion?.name, "singleInputQuestion, #5").toBe("q3");
    survey.performPrevious();
    expect(panel.singleInputQuestion.name, "singleInputQuestion, #6").toBe("q2");
    expect(survey.isShowPrevButton, "prev buttton, #6").toBe(true);
    expect(survey.isShowNextButton, "next buttton, #6").toBe(true);
    expect(survey.isCompleteButtonVisible, "complete buttton, #6").toBe(false);
    survey.performPrevious();
    expect(panel.singleInputQuestion.name, "singleInputQuestion, #7").toBe("q1");
    expect(survey.isShowPrevButton, "prev buttton, #7").toBe(true);
    expect(survey.isShowNextButton, "next buttton, #7").toBe(true);
    expect(survey.isCompleteButtonVisible, "complete buttton, #7").toBe(false);
  });
  test("singleInput and navigation buttons visibilty & visibleIf", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "paneldynamic", name: "panel1",
          panelCount: 1,
          templateElements: [
            { type: "text", name: "q1" },
            { type: "text", name: "q2", visibleIf: "{panel.q1} notempty" },
          ]
        }
      ],
      questionsOnPageMode: "inputPerPage",
    });
    const panel1 = survey.getQuestionByName("panel1");
    const addBtn = survey.navigationBar.getActionById("sv-singleinput-add");
    expect(panel1.singleInputQuestion.name, "singleInputQuestion, #1").toBe("q1");
    expect(survey.isShowPrevButton, "prev buttton, #1").toBe(false);
    expect(survey.isShowNextButton, "next buttton, #1").toBe(true);
    expect(survey.isCompleteButtonVisible, "complete buttton, #1").toBe(false);
    expect(addBtn.visible, "addBtn visible #1, panel is empty").toBe(false);
    panel1.singleInputQuestion.value = "a";
    expect(survey.isShowPrevButton, "prev buttton, #2").toBe(false);
    expect(survey.isShowNextButton, "next buttton, #2").toBe(true);
    expect(survey.isCompleteButtonVisible, "complete buttton, #2").toBe(false);
    expect(addBtn.visible, "addBtn visible #2").toBe(false);
    survey.performNext();
    expect(panel1.singleInputQuestion.name, "singleInputQuestion, #3").toBe("q2");
    expect(survey.isShowPrevButton, "prev buttton, #3").toBe(true);
    expect(survey.isShowNextButton, "next buttton, #3").toBe(true);
    expect(survey.isCompleteButtonVisible, "complete buttton, #3").toBe(false);
    expect(addBtn.visible, "addBtn visible #3").toBe(false);
    survey.performNext();
    expect(panel1.singleInputQuestion.name, "singleInputQuestion, #4").toBe("panel1");
    expect(survey.isShowPrevButton, "prev buttton, #4").toBe(false);
    expect(survey.isShowNextButton, "next buttton, #4").toBe(false);
    expect(survey.isCompleteButtonVisible, "complete buttton, #4").toBe(true);
    expect(addBtn.visible, "addBtn visible #4").toBe(true);
  });
  test("singleInput and panel dynamic with templateTitle", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "paneldynamic", name: "panel1",
          panelCount: 2,
          templateTitle: "Item: {panelIndex} - {panel.q1}",
          templateElements: [
            { type: "text", name: "q1" },
          ]
        }
      ],
      questionsOnPageMode: "inputPerPage",
    });
    const panel = survey.getQuestionByName("panel1");
    expect(panel.singleInputQuestion.name, "The q1 is in the row, #1").toBe("q1");
    expect(panel.singleInputLocTitle.textOrHtml, "wrapper panel single title, #1.1").toBe("Item: 1 - ");
    expect(panel.locRenderedTitle.textOrHtml, "wrapper panel title, #1.1").toBe("Item: 1 - ");
    let q1 = panel.singleInputQuestion;
    q1.value = "abc";
    expect(panel.singleInputLocTitle.textOrHtml, "wrapper panel single title, #1.2").toBe("Item: 1 - abc");
    expect(panel.locRenderedTitle.textOrHtml, "wrapper panel title, #1.2").toBe("Item: 1 - abc");
    survey.performNext();
    expect(panel.singleInputLocTitle.textOrHtml, "wrapper panel single title, #2.2").toBe("Item: 2 - ");
    expect(panel.locRenderedTitle.textOrHtml, "wrapper panel title, #2.2").toBe("Item: 2 - ");
    q1 = panel.singleInputQuestion;
    q1.value = "edf";
    expect(panel.singleInputLocTitle.textOrHtml, "wrapper panel single title, #2.2").toBe("Item: 2 - edf");
    expect(panel.locRenderedTitle.textOrHtml, "wrapper panel title, #2.2").toBe("Item: 2 - edf");
    survey.performNext();

    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is panel1, #3").toBe("panel1");
    expect(panel.singleInputQuestion.name, "show summary, #3").toBe("panel1");
    expect(panel.locRenderedTitle.textOrHtml, "panel title, #3").toBe("panel1");
    panel.singleInputSummary.items[0].btnEdit.action();
    expect(panel.singleInputQuestion.name, "The q1 is in the row, #4").toBe("q1");
    survey.performNext();
    survey.performNext();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is panel1, #5").toBe("panel1");
    expect(panel.singleInputQuestion.name, "show summary, #5").toBe("panel1");
    expect(panel.locRenderedTitle.textOrHtml, "panel title, #5").toBe("panel1");
    panel.singleInputSummary.items[1].btnEdit.action();
    expect(panel.singleInputQuestion.name, "The q1 is in the row, #6").toBe("q1");
  });
  test("singleInput and panel dynamic & add panels in navigation bar", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "paneldynamic", name: "panel1",
          panelCount: 2,
          templateElements: [
            { type: "text", name: "q1", defaultValue: "val1" }
          ]
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    const panel1 = <QuestionPanelDynamicModel>survey.getQuestionByName("panel1");
    const bar = survey.navigationBar;
    expect(bar.getActionById("sv-singleinput-add"), "addBtn exists, #1").toBeTruthy();
    expect(panel1.singleInputQuestion.name, "singleInputQuestion, #1").toBe("panel1");
    survey.questionsOnPageMode = "standard";
    expect(bar.getActionById("sv-singleinput-add")?.id, "addBtn exists, #2").toBeFalsy();
    expect(survey.currentSingleQuestion?.name, "currentSingleQuestion #2").toBeUndefined();
    expect(panel1.singleInputQuestion?.name, "singleInputQuestion, #2").toBeUndefined();
    survey.questionsOnPageMode = "inputPerPage";
    expect(panel1.singleInputQuestion.name, "singleInputQuestion, #3").toBe("panel1");
    const addBtn = bar.getActionById("sv-singleinput-add");
    expect(addBtn, "addBtn exists, #3").toBeTruthy();
    panel1.singleInputSummary.items[0].btnEdit.action();
    expect(addBtn.visible, "addBtn visible #1").toBe(false);
    survey.performNext();
    expect(addBtn.visible, "addBtn visible #2").toBe(true);
    addBtn.action();
    expect(panel1.panelCount, "New panel is added, #3").toBe(3);
    expect(addBtn.visible, "addBtn visible #3").toBe(false);
    panel1.removePanel(0);
    expect(panel1.panelCount, "Last panel is removed").toBe(2);
    expect(addBtn.visible, "addBtn visible #4").toBe(false);
    survey.performNext();
    expect(addBtn.visible, "addBtn visible #5").toBe(true);
  });
  test("singleInput and panel dynamic & empty panel/add panel/remove panel", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "paneldynamic", name: "panel1",
          templateElements: [
            { type: "text", name: "q1" },
            { type: "text", name: "q2" }
          ]
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    const panel1 = <QuestionPanelDynamicModel>survey.getQuestionByName("panel1");
    expect(panel1.panelCount, "panelCount #1").toBe(0);
    const bar = survey.navigationBar;
    const addBtn = bar.getActionById("sv-singleinput-add");
    const page: PageModel = survey.currentPage;
    expect(addBtn.visible, "addBtn visible #1").toBe(true);
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion, #1").toBe("panel1");
    expect(page.visibleRows.length, "Just one visible row, #1").toBe(1);
    expect(page.visibleRows[0].elements[0].name, "visible question in row, #1").toBe("panel1");
    expect(panel1.singleInputQuestion.name, "singleInputQuestion, #1").toBe("panel1");
    expect(survey.isShowPrevButton, "prev buttton, #1").toBe(false);
    expect(survey.isShowNextButton, "next buttton, #1").toBe(false);
    panel1.addPanelUI();
    expect(panel1.panelCount, "panelCount #2").toBe(1);
    expect(addBtn.visible, "addBtn visible #2").toBe(false);
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion, #2").toBe("panel1");
    expect(panel1.singleInputQuestion.name, "singleInputQuestion, #2").toBe("q1");
    expect(survey.isShowPrevButton, "prev buttton, #2").toBe(true);
    expect(survey.isShowNextButton, "next buttton, #2").toBe(true);
    panel1.removePanel(0);
    expect(panel1.panelCount, "panelCount #3").toBe(0);
    expect(addBtn.visible, "addBtn visible #3").toBe(true);
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion, #3").toBe("panel1");
    expect(page.visibleRows.length, "Just one visible row, #3").toBe(1);
    expect(page.visibleRows[0].elements[0].name, "visible question in row, #3").toBe("panel1");
    expect(panel1.singleInputQuestion.name, "singleInputQuestion, #3").toBe("panel1");
    expect(survey.isShowPrevButton, "prev buttton, #3").toBe(false);
    expect(survey.isShowNextButton, "next buttton, #3").toBe(false);
  });
  test("singleInput and panel dynamic & validation", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "paneldynamic", name: "panel1",
          panelCount: 1,
          templateElements: [
            { type: "text", name: "q1", isRequired: true },
            { type: "text", name: "q2", isRequired: true }
          ]
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    const panel1 = survey.getQuestionByName("panel1");
    expect(panel1.panelCount, "panelCount #1").toBe(1);
    const bar = survey.navigationBar;
    const addBtn = bar.getActionById("sv-singleinput-add");
    const page: PageModel = survey.currentPage;
    expect(addBtn.visible, "addBtn visible #1").toBe(false);
    expect(getSingleQuestion(page).name, "getSingleQuestion is q1").toBe("q1");
    expect(panel1.singleInputLocTitle.textOrHtml, "wrapper panel title, #1").toBe("Panel 1");
    expect(survey.performNext(), "next #2").toBe(false);
    expect(getSingleQuestion(page).name, "getSingleQuestion is q1, #2").toBe("q1");
    expect(getSingleQuestion(page).errors.length, "getSingleQuestion errors, #2").toBe(1);
    getSingleQuestion(page).value = "a";
    expect(survey.performNext(), "next #3").toBe(true);
    expect(getSingleQuestion(page).name, "getSingleQuestion is q2, #3").toBe("q2");
    expect(addBtn.visible, "addBtn visible #3").toBe(false);
    survey.performNext();
    addBtn.action();
    expect(getSingleQuestion(page).name, "getSingleQuestion is q2, #4").toBe("q2");
    expect(getSingleQuestion(page).errors.length, "getSingleQuestion errors, #4").toBe(1);
    expect(addBtn.visible, "addBtn visible #4").toBe(false);
    getSingleQuestion(page).value = "b";
    survey.performNext();
    addBtn.action();
    expect(getSingleQuestion(page).name, "getSingleQuestion is q1, #5").toBe("q1");
    expect(addBtn.visible, "addBtn visible #5").toBe(false);
    expect(panel1.panelCount, "panelCount #5").toBe(2);
    expect(panel1.singleInputLocTitle.textOrHtml, "wrapper panel title, #2").toBe("Panel 2");
    getSingleQuestion(page).value = "c";
    survey.performNext();
    getSingleQuestion(page).value = "d";
    expect(survey.tryComplete(), "compete").toBe(true);
    expect(survey.data, "survey.data").toEqual({ panel1: [{ q1: "a", q2: "b" }, { q1: "c", q2: "d" }] });
  });
  test("singleInput and focus on errors", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "paneldynamic", name: "panel1",
          panelCount: 1,
          templateElements: [
            { type: "text", name: "q1", isRequired: true },
            { type: "text", name: "q2", isRequired: true }
          ]
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    const panel1 = survey.getQuestionByName("panel1");
    expect(panel1.panelCount, "panelCount #1").toBe(1);
    expect(panel1.singleInputQuestion.name, "singleInputQuestion, #0").toBe("q1");
    survey.validate(true, true);
    expect(panel1.singleInputQuestion.name, "singleInputQuestion, #1").toBe("q1");
    panel1.singleInputQuestion.value = "a";
    survey.validate(true, true);
    expect(panel1.singleInputQuestion.name, "singleInputQuestion, #2").toBe("q2");
    panel1.singleInputQuestion.value = "b";
    survey.performNext();
    panel1.addPanel();
    survey.validate(true, true);
    expect(panel1.singleInputQuestion.name, "singleInputQuestion, #4").toBe("q1");
    panel1.singleInputQuestion.value = "c";
    survey.validate(true, true);
    expect(panel1.singleInputQuestion.name, "singleInputQuestion, #5").toBe("q2");
    panel1.singleInputQuestion.value = "d";
    survey.performNext();
    expect(survey.tryComplete(), "compete").toBe(true);
    expect(survey.data, "survey.data").toEqual({ panel1: [{ q1: "a", q2: "b" }, { q1: "c", q2: "d" }] });
  });
  test("singleInput and focus on errors on singleInputAddItem & tryComplete", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "paneldynamic", name: "panel1",
          panelCount: 1,
          templateElements: [
            { type: "text", name: "q1", isRequired: true },
            { type: "text", name: "q2", isRequired: true }
          ]
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    const panel1 = survey.getQuestionByName("panel1");
    expect(panel1.panelCount, "panelCount #1").toBe(1);
    expect(panel1.singleInputQuestion.name, "singleInputQuestion, #1").toBe("q1");
    const errQuestion = panel1.singleInputQuestion;
    errQuestion.value = "a";
    expect(errQuestion.errors.length, "singleInputQuestion, #1.1").toBe(0);
    survey.validate(true, true);
    expect(panel1.singleInputQuestion.name, "singleInputQuestion, #2").toBe("q2");
    panel1.singleInputQuestion.value = "b";
    survey.performNext();
    panel1.singleInputAddItem();
    survey.tryComplete();
    expect(panel1.singleInputQuestion.name, "singleInputQuestion, #4").toBe("q1");
    panel1.singleInputQuestion.value = "c";
    survey.tryComplete();
    expect(panel1.singleInputQuestion.name, "singleInputQuestion, #5").toBe("q2");
    panel1.singleInputQuestion.value = "d";
    survey.performNext();
    expect(survey.tryComplete(), "compete").toBe(true);
    expect(survey.data, "survey.data").toEqual({ panel1: [{ q1: "a", q2: "b" }, { q1: "c", q2: "d" }] });
  });
  test("singleInput and focus on errors on singleInputAddItem & tryComplete for matrix dynamic", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdynamic", name: "matrix",
          rowCount: 0,
          columns: [
            { cellType: "text", name: "q1", isRequired: true },
            { cellType: "text", name: "q2", isRequired: true }
          ]
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    const matrix = survey.getQuestionByName("matrix");
    expect(matrix.singleInputQuestion.name, "singleInputQuestion, #0").toBe("matrix");
    matrix.singleInputAddItem(true);
    expect(matrix.singleInputQuestion.name, "singleInputQuestion, #1").toBe("q1");
    matrix.singleInputQuestion.value = "a";
    expect(matrix.singleInputQuestion.errors.length, "singleInputQuestion, #1.1").toBe(0);
    survey.tryComplete();
    expect(matrix.singleInputQuestion.name, "singleInputQuestion, #2").toBe("q2");
    expect(matrix.singleInputQuestion.errors.length, "singleInputQuestion, #2").toBe(1);
    matrix.singleInputQuestion.value = "b";
    expect(matrix.singleInputQuestion.errors.length, "singleInputQuestion, #2.1").toBe(0);
    survey.performNext();
    matrix.singleInputAddItem();
    expect(matrix.rowCount, "rowCount #2").toBe(2);
    survey.tryComplete();
    expect(matrix.singleInputQuestion.name, "singleInputQuestion, #4").toBe("q1");
    matrix.singleInputQuestion.value = "c";
    survey.tryComplete();
    expect(matrix.singleInputQuestion.name, "singleInputQuestion, #5").toBe("q2");
    matrix.singleInputQuestion.value = "d";
    survey.performNext();
    expect(survey.tryComplete(), "compete").toBe(true);
    expect(survey.data, "survey.data").toEqual({ matrix: [{ q1: "a", q2: "b" }, { q1: "c", q2: "d" }] });
  });
  test("matrixdynamic vs allowRemoveRows = false, Bug#9859", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdynamic",
          defaultValue: [{ q1: "a" }, { q1: "b" }],
          name: "matrix",
          columns: [
            {
              name: "q1",
              cellType: "text"
            }
          ],
          allowAddRows: false,
          allowRemoveRows: false
        }
      ],
      questionsOnPageMode: "inputPerPage",
    });
    const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("matrix");
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is matrix, #1").toBe("matrix");
    const summary = matrix.singleInputSummary;
    expect(summary?.items.length, "singleInputSummary.items.length, #1").toBe(2);
    expect(summary.items[0].showRemove, "singleInputSummary.items[0].showRemove, #1").toBe(false);
    expect(summary.items[1].showRemove, "singleInputSummary.items[1].showRemove, #1").toBe(false);
  });
  test("singleInput and matrix dropdown", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdropdown", name: "matrix1",
          columns: [
            { cellType: "text", name: "col1", title: "Column 1" },
            { cellType: "text", name: "col2", title: "Column 2" }
          ],
          rows: [{ value: "row1", text: "Row 1" }, "Row 2"]
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    const matrix1 = survey.getQuestionByName("matrix1");
    expect(matrix1.singleInputQuestion.name, "singleInputQuestion.name, #1").toBe("col1");
    expect(matrix1.singleInputQuestion.title, "singleInputQuestion.title, #1").toBe("Column 1");
    expect(matrix1.singleInputLocTitle.textOrHtml, "singleInputLocTitle, #1").toBe("Row 1");
    expect(survey.isCompleteButtonVisible, "isCompleteButtonVisible #1").toBe(false);
    survey.performNext();
    expect(matrix1.singleInputQuestion.name, "singleInputQuestion.name, #2").toBe("col2");
    expect(matrix1.singleInputQuestion.title, "singleInputQuestion.title, #2").toBe("Column 2");
    expect(matrix1.singleInputLocTitle.textOrHtml, "singleInputLocTitle, #2").toBe("Row 1");
    expect(survey.isCompleteButtonVisible, "isCompleteButtonVisible #2").toBe(false);
    survey.performNext();
    expect(matrix1.singleInputQuestion.name, "singleInputQuestion.name, #3").toBe("col1");
    expect(matrix1.singleInputQuestion.title, "singleInputQuestion.title, #3").toBe("Column 1");
    expect(matrix1.singleInputLocTitle.textOrHtml, "singleInputLocTitle, #3").toBe("Row 2");
    expect(survey.isCompleteButtonVisible, "isCompleteButtonVisible #3").toBe(false);
    survey.performNext();
    expect(matrix1.singleInputQuestion.name, "singleInputQuestion.name, #4").toBe("col2");
    expect(matrix1.singleInputQuestion.title, "singleInputQuestion.title, #4").toBe("Column 2");
    expect(matrix1.singleInputLocTitle.textOrHtml, "singleInputLocTitle, #4").toBe("Row 2");
    expect(survey.isCompleteButtonVisible, "isCompleteButtonVisible #4").toBe(true);
  });
  test("singleInput and matrix dynamic", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdynamic", name: "matrix1",
          rowCount: 0,
          columns: [
            { cellType: "text", name: "col1", title: "Column 1" },
            { cellType: "text", name: "col2", title: "Column 2" }
          ]
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    const matrix1 = <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix1");
    expect(matrix1.singleInputQuestion.name, "singleInputQuestion.name, #0").toBe("matrix1");
    expect(survey.isCompleteButtonVisible, "isCompleteButtonVisible #0").toBe(true);
    matrix1.addRow();
    expect(matrix1.singleInputQuestion.name, "singleInputQuestion.name, #1").toBe("col1");
    expect(matrix1.singleInputQuestion.title, "singleInputQuestion.title, #1").toBe("Column 1");
    expect(survey.isCompleteButtonVisible, "isCompleteButtonVisible #1").toBe(false);
    matrix1.singleInputQuestion.value = "a";
    survey.performNext();
    expect(matrix1.singleInputQuestion.name, "singleInputQuestion.name, #2").toBe("col2");
    expect(matrix1.singleInputQuestion.title, "singleInputQuestion.title, #2").toBe("Column 2");
    expect(survey.isCompleteButtonVisible, "isCompleteButtonVisible #2").toBe(false);
    expect(matrix1.rowCount, "rowCount #2").toBe(1);
    survey.performNext();
    expect(matrix1.singleInputQuestion.name, "singleInputQuestion.name, #3").toBe("matrix1");
    expect(survey.isCompleteButtonVisible, "isCompleteButtonVisible #3").toBe(true);
    matrix1.removeRow(0);
    expect(matrix1.singleInputQuestion.name, "singleInputQuestion.name, #4").toBe("matrix1");
    expect(survey.isCompleteButtonVisible, "isCompleteButtonVisible #4").toBe(true);
    matrix1.addRow();
    expect(matrix1.singleInputQuestion.name, "singleInputQuestion.name, #5").toBe("col1");
    expect(matrix1.singleInputQuestion.title, "singleInputQuestion.title, #5").toBe("Column 1");
    expect(survey.isCompleteButtonVisible, "isCompleteButtonVisible #5").toBe(false);
  });
  test("singleInput and matrix dynamic & add/remove rows in navigation bar", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdynamic", name: "matrix1",
          rowCount: 0,
          columns: [
            { cellType: "text", name: "col1", defaultValue: "val1" },
          ]
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    const matrix1 = <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix1");
    const bar = survey.navigationBar;
    expect(matrix1.singleInputQuestion.name, "singleInputQuestion is empty, #1").toBe("matrix1");
    matrix1.addRow();
    expect(matrix1.singleInputQuestion.name, "singleInputQuestion, #1").toBe("col1");
    expect(bar.getActionById("sv-singleinput-add"), "addBtn exists, #1").toBeTruthy();
    survey.questionsOnPageMode = "standard";
    expect(bar.getActionById("sv-singleinput-add"), "addBtn exists, #2").toBeFalsy();
    expect(survey.currentSingleQuestion?.name, "currentSingleQuestion #2").toBeUndefined();
    expect(matrix1.singleInputQuestion?.name, "singleInputQuestion, #2").toBeUndefined();
    matrix1.rowCount = 0;
    survey.questionsOnPageMode = "inputPerPage";
    expect(matrix1.singleInputQuestion.name, "singleInputQuestion, #3.1").toBe("matrix1");
    matrix1.addRow();
    expect(matrix1.singleInputQuestion.name, "singleInputQuestion, #3.2").toBe("col1");
    const addBtn = bar.getActionById("sv-singleinput-add");
    expect(addBtn, "addBtn exists, #3").toBeTruthy();
    expect(addBtn.visible, "addBtn visible #1").toBe(false);
    survey.performNext();
    expect(addBtn.visible, "addBtn visible #2").toBe(true);
    expect(addBtn.title, "addBtn text #2").toBe("Add Row");
    addBtn.action();
    expect(matrix1.rowCount, "New row is added").toBe(2);
    expect(addBtn.visible, "addBtn visible #3").toBe(false);
    matrix1.removeRow(0);
    expect(matrix1.rowCount, "Last row is removed").toBe(1);
    expect(addBtn.visible, "addBtn visible #4").toBe(false);
    survey.performNext();
    expect(addBtn.visible, "addBtn visible #5").toBe(true);
    expect(addBtn.title, "addBtn text #5").toBe("Add Row");
  });
  test("singleInput and single matrix", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrix", name: "matrix1",
          columns: ["col1", "col2", "col3", "col4"],
          rows: [{ value: "row1", text: "Row 1" }, "row2"]
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    survey.css = { question: { nested: "q-nested", withFrame: "q-frame" } };
    const matrix1 = survey.getQuestionByName("matrix1");
    expect(matrix1.singleInputQuestion.name, "singleInputQuestion.name, #1").toBe("row1");
    expect(matrix1.singleInputQuestion.locTitle.textOrHtml, "singleInputQuestion.title, #1").toBe("Row 1");
    expect(matrix1.singleInputQuestion.choices.length, "singleInputQuestion.choices.length, #1").toBe(4);
    expect(survey.isCompleteButtonVisible, "isCompleteButtonVisible #1").toBe(false);
    expect(matrix1.singleInputQuestion.isRequired, "The question is not required").toBe(false);
    const rootCss = matrix1.singleInputQuestion.getRootCss();
    expect(rootCss.indexOf("q-frame") > -1, "rootCss has frame, #1").toBe(true);
    expect(rootCss.indexOf("q-nested") > -1, "rootCss has frame, #1").toBe(false);
    matrix1.singleInputQuestion.value = "col2";
    survey.performNext();
    expect(matrix1.singleInputQuestion.name, "singleInputQuestion.name, #2").toBe("row2");
    expect(matrix1.singleInputQuestion.choices.length, "singleInputQuestion.choices.length, #2").toBe(4);
    expect(survey.isCompleteButtonVisible, "isCompleteButtonVisible #2").toBe(true);
    matrix1.singleInputQuestion.value = "col3";
    expect(matrix1.value, "matrix1.value").toEqual({ row1: "col2", row2: "col3" });
    expect(survey.data, "survey.data").toEqual({ matrix1: { row1: "col2", row2: "col3" } });
  });
  test("singleInput and single matrix", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrix", name: "matrix1", eachRowRequired: true,
          columns: ["col1", "col2", "col3", "col4"],
          rows: [{ value: "row1", text: "Row 1" }, "row2"]
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    const matrix1 = survey.getQuestionByName("matrix1");
    expect(matrix1.singleInputQuestion.isRequired, "The question is required").toBe(true);
  });
  test("singleInput and matrix dynamic & navigation buttons visibilty & show matrix question", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdynamic", name: "matrix1",
          rowCount: 0,
          columns: [
            { cellType: "text", name: "col1" },
            { cellType: "text", name: "col2" }
          ]
        }
      ],
      questionsOnPageMode: "inputPerPage",
    });
    const matrix1 = survey.getQuestionByName("matrix1");
    const addBtn = survey.navigationBar.getActionById("sv-singleinput-add");
    expect(matrix1.singleInputQuestion.name, "singleInputQuestion.name, #1").toBe("matrix1");
    expect(addBtn.visible, "addBtn visible #1").toBe(true);
    expect(survey.isShowPrevButton, "prev buttton, #1").toBe(false);
    expect(survey.isShowNextButton, "next buttton, #1").toBe(false);
    expect(survey.isCompleteButtonVisible, "complete buttton, #1").toBe(true);
    matrix1.addRow();
    expect(matrix1.singleInputQuestion.name, "singleInputQuestion.name, #2").toBe("col1");
    expect(addBtn.visible, "addBtn visible #2").toBe(false);
    expect(survey.isShowPrevButton, "prev buttton, #2").toBe(true);
    expect(survey.isShowNextButton, "next buttton, #2").toBe(true);
    expect(survey.isCompleteButtonVisible, "complete buttton, #2").toBe(false);
    matrix1.singleInputQuestion.value = "a";
    survey.performNext();
    expect(matrix1.singleInputQuestion.name, "singleInputQuestion.name, #3").toBe("col2");
    expect(addBtn.visible, "addBtn visible #3").toBe(false);
    expect(survey.isShowPrevButton, "prev buttton, #3").toBe(true);
    expect(survey.isShowNextButton, "next buttton, #3").toBe(true);
    expect(survey.isCompleteButtonVisible, "complete buttton, #3").toBe(false);
    survey.performNext();
    expect(matrix1.rowCount, "rowCount #3").toBe(1);
    expect(matrix1.singleInputQuestion.name, "singleInputQuestion.name, #4").toBe("matrix1");
    expect(addBtn.visible, "addBtn visible #4").toBe(true);
    expect(survey.isShowPrevButton, "prev buttton, #4").toBe(false);
    expect(survey.isShowNextButton, "next buttton, #4").toBe(false);
    expect(survey.isCompleteButtonVisible, "complete buttton, #4").toBe(true);
    matrix1.addRow();
    expect(matrix1.singleInputQuestion.name, "singleInputQuestion.name, #5").toBe("col1");
    expect(addBtn.visible, "addBtn visible #5").toBe(false);
    expect(survey.isShowPrevButton, "prev buttton, #5").toBe(true);
    expect(survey.isShowNextButton, "next buttton, #5").toBe(true);
    expect(survey.isCompleteButtonVisible, "complete buttton, #5").toBe(false);
  });

  test("singleInput and matrix dynamic & navigation buttons visibilty & visibleIf", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdynamic", name: "matrix1",
          rowCount: 0,
          columns: [
            { cellType: "text", name: "col1" },
            { cellType: "text", name: "col2", visibleIf: "{row.col1} = 1" },
            { cellType: "text", name: "col3", visibleIf: "{row.col1} notempty" },
          ]
        }
      ],
      questionsOnPageMode: "inputPerPage",
    });
    const matrix1 = survey.getQuestionByName("matrix1");
    expect(matrix1.singleInputQuestion.name, "singleInputQuestion.name, #0").toBe("matrix1");
    matrix1.addRow();
    const addBtn = survey.navigationBar.getActionById("sv-singleinput-add");
    expect(survey.isShowPrevButton, "prev buttton, #1").toBe(true);
    expect(survey.isShowNextButton, "next buttton, #1").toBe(true);
    expect(survey.isCompleteButtonVisible, "complete buttton, #1").toBe(false);
    expect(matrix1.singleInputQuestion.name, "singleInputQuestion.name, #1").toBe("col1");
    expect(addBtn.visible, "addBtn visible #1, row is empty").toBe(false);
    matrix1.singleInputQuestion.value = "a";
    expect(survey.isShowPrevButton, "prev buttton, #2").toBe(true);
    expect(survey.isShowNextButton, "next buttton, #2").toBe(true);
    expect(survey.isCompleteButtonVisible, "complete buttton, #2").toBe(false);
    expect(addBtn.visible, "addBtn visible #2").toBe(false);
    survey.performNext();
    expect(survey.isShowPrevButton, "prev buttton, #3").toBe(true);
    expect(survey.isShowNextButton, "next buttton, #3").toBe(true);
    expect(survey.isCompleteButtonVisible, "complete buttton, #3").toBe(false);
    expect(matrix1.singleInputQuestion.name, "singleInputQuestion.name, #3").toBe("col3");
    expect(addBtn.visible, "addBtn visible #3").toBe(false);
    survey.performNext();
    expect(survey.isShowPrevButton, "prev buttton, #4").toBe(false);
    expect(survey.isShowNextButton, "next buttton, #4").toBe(false);
    expect(survey.isCompleteButtonVisible, "complete buttton, #4").toBe(true);
    expect(matrix1.singleInputQuestion.name, "singleInputQuestion.name, #4").toBe("matrix1");
    expect(addBtn.visible, "addBtn visible #4").toBe(true);
  });
  test("singleInput for panel dynamic & singleInputLocTitle", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "paneldynamic", name: "panel1",
          panelCount: 2,
          templateElements: [
            { type: "text", name: "q1" }
          ]
        }
      ]
    });
    const panel = survey.getQuestionByName("panel1");
    expect(panel.panels[0].locTitle.isEmpty, "panels[0] locTitle is empty, #1").toBe(true);
    expect(panel.panels[1].locTitle.isEmpty, "panels[1] locTitle is empty, #1").toBe(true);
    survey.questionsOnPageMode = "inputPerPage";
    expect(panel.singleInputLocTitle.textOrHtml, "singleInputLocTitle, #2").toBe("Panel 1");
    panel.panels[0].getQuestionByName("q1").value = "a";
    survey.performNext();
    expect(panel.singleInputLocTitle.textOrHtml, "singleInputLocTitle, #3").toBe("Panel 2");
    survey.questionsOnPageMode = "standard";
    expect(panel.panels[0].locTitle.isEmpty, "panels[0] locTitle is empty, #4").toBe(true);
    expect(panel.panels[1].locTitle.isEmpty, "panels[1] locTitle is empty, #4").toBe(true);
  });
  test("singleInput for matrix dynamic & singleInputLocTitle, cell question title", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdynamic", name: "matrix1",
          rowCount: 0,
          columns: [{ cellType: "text", name: "col1" }]
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    const matrix = survey.getQuestionByName("matrix1");
    expect(matrix.singleInputLocTitle?.name, "singleInputLocTitle, #1").toBeFalsy();
    matrix.addRow();
    expect(matrix.singleInputLocTitle, "singleInputLocTitle, #2").toBeTruthy();
    expect(matrix.singleInputLocTitle.textOrHtml, "singleInputLocTitle, #2").toBe("Row 1");
    expect(matrix.singleInputQuestion.locTitle.textOrHtml, "singleInputQuestion.title, #2").toBe("col1");
    matrix.singleInputQuestion.value = "a";
    survey.performNext();
    expect(matrix.singleInputLocTitle?.textOrHtml, "singleInputLocTitle, #3").toBeFalsy();
    matrix.addRow();
    expect(matrix.singleInputLocTitle, "singleInputLocTitle, #4").toBeTruthy();
    expect(matrix.singleInputLocTitle.textOrHtml, "singleInputLocTitle, #4").toBe("Row 2");
    matrix.singleInputQuestion.value = "b";
    survey.performNext();
    expect(matrix.singleInputLocTitle?.textOrHtml, "singleInputLocTitle, #5").toBeFalsy();
    matrix.addRow();
    expect(matrix.singleInputLocTitle, "singleInputLocTitle, #6").toBeTruthy();
    expect(matrix.singleInputLocTitle.textOrHtml, "singleInputLocTitle, #6").toBe("Row 3");
    matrix.singleInputQuestion.value = "c";
    survey.performNext();
    matrix.singleInputSummary.items[1].btnEdit.action();
    expect(matrix.singleInputLocTitle.textOrHtml, "singleInputLocTitle, #7").toBe("Row 2");
  });
  test("singleInput for matrix dynamic & cell question & css", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdynamic", name: "matrix1",
          rowCount: 0,
          columns: [
            { cellType: "text", name: "col1" },
            { cellType: "text", name: "col2" }
          ]
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    survey.css = { question: { nested: "q-nested", withFrame: "q-frame" } };
    const matrix = survey.getQuestionByName("matrix1");
    expect(matrix.singleInputQuestion.name, "no singleInputQuestion, #1").toBe("matrix1");
    matrix.addRow();
    matrix.addRow();
    matrix.visibleRows.forEach(row => {
      row.cells.forEach(cell => {
        const q = cell.question;
        const rootCss = q.getRootCss();
        expect(rootCss.indexOf("q-frame") > -1, "rootCss has frame: name: " + q.name).toBe(true);
        expect(rootCss.indexOf("q-nested") > -1, "rootCss no nested: name: " + q.name).toBe(false);
      });
    });
  });

  test("singleInput & singleInputSummary for dynamic matrix", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdynamic", name: "matrix1",
          rowCount: 0,
          columns: [
            { cellType: "text", name: "col1" },
            { cellType: "text", name: "col2" }
          ]
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    const matrix = survey.getQuestionByName("matrix1");
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is matrix1, #1").toBe("matrix1");
    expect(matrix.singleInputQuestion.name, "singleInputQuestion.name, #1").toBe("matrix1");
    expect(matrix.singleInputSummary, "singleInputSummary exists, #1").toBeTruthy();
    expect(matrix.singleInputSummary.items.length, "singleInputSummary.items.length, #1").toBe(0);
    expect(matrix.singleInputLocTitle?.textOrHtml, "singleInputLocTitle, #1").toBeFalsy();
    expect(matrix.locRenderedTitle.textOrHtml, "locRenderedTitle, #1").toBe("matrix1");
    matrix.addRow();
    expect(matrix.rowCount, "row count, #2").toBe(1);
    expect(matrix.singleInputSummary?.question.name, "singleInputSummary exists, #2").toBeFalsy();
    expect(matrix.singleInputLocTitle?.textOrHtml, "singleInputLocTitle, #2").toBe("Row 1");
    expect(matrix.locRenderedTitle.textOrHtml, "locRenderedTitle, #2").toBe("Row 1");
    matrix.singleInputQuestion.value = "a";
    survey.performNext();
    expect(matrix.singleInputSummary?.question.name, "singleInputSummary exists, #3").toBeFalsy();
    expect(matrix.singleInputLocTitle?.textOrHtml, "singleInputLocTitle, #3").toBe("Row 1");
    expect(matrix.locRenderedTitle.textOrHtml, "locRenderedTitle, #3").toBe("Row 1");
    survey.performNext();
    expect(matrix.singleInputSummary, "singleInputSummary exists, #4").toBeTruthy();
    expect(matrix.singleInputSummary.items.length, "singleInputSummary.items.length, #4").toBe(1);
    expect(matrix.singleInputLocTitle?.textOrHtml, "singleInputLocTitle, #1").toBeFalsy();
    expect(matrix.locRenderedTitle.textOrHtml, "locRenderedTitle, #1").toBe("matrix1");

    matrix.addRow();
    matrix.singleInputQuestion.value = "b";
    survey.performNext();
    survey.performNext();
    expect(matrix.singleInputSummary, "singleInputSummary exists, #5").toBeTruthy();
    expect(matrix.singleInputSummary.items.length, "singleInputSummary.items.length, #5").toBe(2);
    expect(matrix.singleInputSummary.items[0].locText.textOrHtml, "singleInputSummary.items[0].locText, #5").toBe("Row 1");
    expect(matrix.singleInputSummary.items[1].locText.textOrHtml, "singleInputSummary.items[1].locText, #5").toBe("Row 2");
    expect(matrix.singleInputSummary.items[0].btnEdit.locTitle.textOrHtml, "singleInputSummary.items[0].btnEdit.locTitle, #5").toBe("Edit");
    matrix.singleInputSummary.items[0].btnEdit.action();
    expect(matrix.singleInputQuestion.name, "singleInputQuestion.name, #6").toBe("col1");
    expect(matrix.singleInputLocTitle.textOrHtml, "singleInputLocTitle, #6").toBe("Row 1");
    expect(survey.isShowPrevButton, "prev buttton, #6").toBe(true);
    expect(survey.isShowNextButton, "next buttton, #6").toBe(true);
  });
  test("singleInput & singleInputSummary for dynamic panel", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "paneldynamic", name: "panel1",
          templateElements: [
            { type: "text", name: "q1" },
            { type: "text", name: "q2" }
          ]
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    const panel = survey.getQuestionByName("panel1");
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is matrix1, #1").toBe("panel1");
    expect(panel.singleInputQuestion.name, "singleInputQuestion.name, #1").toBe("panel1");
    expect(panel.singleInputSummary, "singleInputSummary exists, #1").toBeTruthy();
    expect(panel.singleInputSummary.items.length, "singleInputSummary.items.length, #1").toBe(0);
    panel.addPanel();
    expect(panel.panelCount, "row count, #2").toBe(1);
    expect(panel.singleInputSummary?.question.name, "singleInputSummary exists, #2").toBeFalsy();
    panel.singleInputQuestion.value = "a";
    survey.performNext();
    expect(panel.singleInputSummary?.question.name, "singleInputSummary exists, #3").toBeFalsy();
    survey.performNext();
    expect(panel.singleInputSummary, "singleInputSummary exists, #4").toBeTruthy();
    expect(panel.singleInputSummary.items.length, "singleInputSummary.items.length, #4").toBe(1);
    panel.addPanel();
    panel.singleInputQuestion.value = "b";
    survey.performNext();
    survey.performNext();
    expect(panel.singleInputSummary, "singleInputSummary exists, #5").toBeTruthy();
    expect(panel.singleInputSummary.items.length, "singleInputSummary.items.length, #5").toBe(2);
    expect(panel.singleInputSummary.items[0].locText.textOrHtml, "singleInputSummary.items[0].locText, #5").toBe("Panel 1");
    expect(panel.singleInputSummary.items[1].locText.textOrHtml, "singleInputSummary.items[1].locText, #5").toBe("Panel 2");
    expect(panel.singleInputSummary.items[0].btnEdit.locTitle.textOrHtml, "singleInputSummary.items[0].btnEdit.locTitle, #5").toBe("Edit");
    panel.singleInputSummary.items[0].btnEdit.action();
    expect(panel.singleInputQuestion.name, "singleInputQuestion.name, #6").toBe("q1");
    expect(panel.singleInputLocTitle.textOrHtml, "singleInputLocTitle, #6").toBe("Panel 1");
    expect(survey.isShowPrevButton, "prev buttton, #6").toBe(true);
    expect(survey.isShowNextButton, "next buttton, #6").toBe(true);
  });
  test("singleInput & singleInputSummary for nested dynamic panel", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "paneldynamic", name: "panel1",
          templateElements: [
            { type: "text", name: "q1" },
            { type: "paneldynamic", name: "panel2", templateElements: [{ type: "text", name: "q2" }], templateTitle: "#{panelIndex}: {panel.q2}" }
          ]
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    survey.data = { panel1: [{ q1: "a", panel2: [{ q2: "b" }, { q2: "c" }] }] };
    const panel1 = survey.getQuestionByName("panel1");
    expect(panel1.singleInputQuestion.name, "panel2.singleInputQuestion.name, #0").toBe("panel1");
    expect(panel1.singleInputSummary, "singleInputSummary exists, #0").toBeTruthy();
    expect(panel1.singleInputSummary.items.length, "singleInputSummary.items.length, #0").toBe(1);
    panel1.singleInputSummary.items[0].btnEdit.action();
    survey.performNext();
    expect(panel1.singleInputQuestion.name, "panel2.singleInputQuestion.name, #1").toBe("panel2");
    const panel2 = panel1.panels[0].getQuestionByName("panel2");
    expect(panel2.singleInputQuestion.name, "panel2.singleInputQuestion.name, #1").toBe("panel2");
    const summary: QuestionSingleInputSummary = panel2.singleInputSummary;
    expect(summary, "singleInputSummary exists, #2").toBeTruthy();
    const items = summary.items;
    expect(items.length, "singleInputSummary.items.length, #2").toBe(2);
    expect(items[0].locText.textOrHtml, "items[0].text, #2").toBe("#1: b");
    expect(items[1].locText.textOrHtml, "items[1].text, #2").toBe("#2: c");
  });
  test("singleInput & nested matrix dynamic in the panel dynamic", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "paneldynamic", name: "panel1",
          panelCount: 1,
          templateElements: [
            { type: "text", name: "name" },
            {
              type: "matrixdynamic", name: "matrix1", rowCount: 0,
              columns: [
                { cellType: "text", name: "col1" },
                { cellType: "text", name: "col2" }
              ]
            }
          ]
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    const addBtn = survey.navigationBar.getActionById("sv-singleinput-add");
    const panel = survey.getQuestionByName("panel1");
    let move = " forward";
    const checkStep1 = () => {
      expect(survey.currentSingleQuestion.name, "currentSingleQuestion is matrix1, #1" + move).toBe("panel1");
      expect(panel.singleInputQuestion.name, "singleInputQuestion.name, #1" + move).toBe("name");
      expect(panel.singleInputLocTitle.textOrHtml, "input loc title #1" + move).toBe("Panel 1");
      expect(survey.isShowPrevButton, "prev buttton, #1" + move).toBe(false);
      expect(survey.isShowNextButton, "next buttton, #1" + move).toBe(true);
      expect(addBtn.visible, "addBtn visible #1" + move).toBe(false);
    };
    checkStep1();
    panel.singleInputQuestion.value = "a";
    survey.performNext();
    let matrix = panel.panels[0].getQuestionByName("matrix1");
    const checkStep2 = () => {
      expect(panel.singleInputQuestion.name, "singleInputQuestion.name, #2" + move).toBe("matrix1");
      expect(panel.singleInputLocTitle.textOrHtml, "input loc title #2" + move).toBe("Panel 1");
      expect(survey.isShowPrevButton, "prev buttton, #2" + move).toBe(true);
      expect(survey.isShowNextButton, "next buttton, #2" + move).toBe(true);
      expect(matrix.singleInputQuestion.name, "matrix.singleInputQuestion.name, #2" + move).toBe("matrix1");
      expect(matrix.singleInputLocTitle?.textOrHtml, "matrix.input loc title #2" + move).toBeFalsy();
      expect(matrix.singleInputSummary?.items.length, "matrix.singleInputSummary exists, #2" + move).toBe(0);
      expect(addBtn.visible, "addBtn visible #2" + move).toBe(true);
      expect(matrix.visibleRows.length, "matrix.visibleRows.length, #2" + move).toBe(0);
    };
    checkStep2();

    addBtn.action();
    const checkStep3 = () => {
      expect(matrix.visibleRows.length, "matrix.visibleRows.length, #3" + move).toBe(1);
      expect(panel.singleInputQuestion.name, "singleInputQuestion.name, #3" + move).toBe("matrix1");
      expect(panel.singleInputLocTitle.textOrHtml, "input loc title #3" + move).toBe("Panel 1");
      expect(survey.isShowPrevButton, "prev buttton, #3" + move).toBe(true);
      expect(survey.isShowNextButton, "next buttton, #3" + move).toBe(true);
      expect(matrix.singleInputQuestion.name, "matrix.singleInputQuestion.name, #3" + move).toBe("col1");
      matrix.singleInputQuestion.value = "a";
      expect(matrix.singleInputLocTitle.textOrHtml, "matrix.input loc title #3" + move).toBe("Row 1");
      expect(matrix.singleInputSummary?.items.length, "matrix.singleInputSummary exists, #3" + move).toBeUndefined();
      expect(addBtn.visible, "addBtn visible #3" + move).toBe(false);
    };
    checkStep3();

    survey.performNext();
    const checkStep4 = () => {
      expect(panel.singleInputQuestion.name, "singleInputQuestion.name, #4" + move).toBe("matrix1");
      expect(panel.singleInputLocTitle.textOrHtml, "input loc title #4" + move).toBe("Panel 1");
      expect(survey.isShowPrevButton, "prev buttton, #4" + move).toBe(true);
      expect(survey.isShowNextButton, "next buttton, #4" + move).toBe(true);
      expect(matrix.singleInputQuestion.name, "matrix.singleInputQuestion.name, #4" + move).toBe("col2");
      expect(matrix.singleInputLocTitle.textOrHtml, "matrix.input loc title #4" + move).toBe("Row 1");
      expect(matrix.singleInputSummary?.items.length, "matrix.singleInputSummary exists, #4" + move).toBeUndefined();
      expect(addBtn.visible, "addBtn visible #4" + move).toBe(false);
    };
    checkStep4();
    survey.performNext();
    const checkStep5 = () => {
      expect(panel.singleInputQuestion.name, "singleInputQuestion.name, #5" + move).toBe("matrix1");
      expect(panel.singleInputLocTitle.textOrHtml, "input loc title #5" + move).toBe("Panel 1");
      expect(survey.isShowPrevButton, "prev buttton, #5" + move).toBe(true);
      expect(survey.isShowNextButton, "next buttton, #5" + move).toBe(true);
      expect(matrix.singleInputQuestion.name, "matrix.singleInputQuestion.name, #5" + move).toBe("matrix1");
      expect(matrix.singleInputLocTitle?.textOrHtml, "matrix.input loc title #5" + move).toBeFalsy();
      expect(matrix.singleInputSummary?.items.length, "matrix.singleInputSummary exists, #5" + move).toBe(1);
      expect(matrix.singleInputSummary.items[0].locText.renderedHtml, "matrix.singleInputSummary items text, #5" + move).toBe("Row 1");
      expect(addBtn.visible, "addBtn visible #5" + move).toBe(true);
    };
    checkStep5();

    survey.performNext();
    const checkStep6 = () => {
      expect(panel.singleInputQuestion.name, "singleInputQuestion.name, #6").toBe("panel1");
      expect(panel.singleInputLocTitle?.textOrHtml, "input loc title #6").toBeFalsy();
      expect(survey.isShowPrevButton, "prev buttton, #6").toBe(false);
      expect(survey.isShowNextButton, "next buttton, #6").toBe(false);
      expect(survey.isCompleteButtonVisible, "complete buttton, #6").toBe(true);
      expect(panel.singleInputSummary.items.length, "panel.singleInputSummary exists, #6").toBe(1);
      expect(addBtn.visible, "addBtn visible #6").toBe(true);
    };
    checkStep6();
  });
  test("singleInput & singleInputSummary, stay on summary on deleting", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "paneldynamic", name: "panel1",
          panelCount: 2,
          templateElements: [
            { type: "text", name: "q1", defaultValue: "a" },
          ]
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    const panel = survey.getQuestionByName("panel1");
    survey.performNext();
    survey.performNext();
    expect(panel.singleInputSummary, "singleInputSummary is here, #1").toBeTruthy();
    expect(panel.singleInputSummary.items.length, "singleInputSummary.items.length, #1").toBe(2);
    panel.singleInputSummary.items[0].btnRemove.action();
    expect(panel.singleInputSummary, "singleInputSummary is here, #2").toBeTruthy();
    expect(panel.singleInputSummary.items.length, "singleInputSummary.items.length, #2").toBe(1);
    panel.singleInputSummary.items[0].btnRemove.action();
    expect(panel.singleInputSummary, "singleInputSummary is here, #3").toBeTruthy();
    expect(panel.singleInputSummary.items.length, "singleInputSummary.items.length, #3").toBe(0);
  });
  test("singleInput & singleInputSummary, showRemove", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "paneldynamic", name: "panel1",
          panelCount: 2,
          minPanelCount: 1,
          templateElements: [
            { type: "text", name: "q1", defaultValue: "a" },
          ]
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    const panel = survey.getQuestionByName("panel1");
    survey.performNext();
    survey.performNext();
    expect(panel.singleInputSummary.items.length, "singleInputSummary.items.length, #1").toBe(2);
    expect(panel.singleInputSummary.items[0].showRemove, "singleInputSummary.items[0].showRemove, #1").toBe(true);
    panel.singleInputSummary.items[0].btnRemove.action();
    expect(panel.singleInputSummary.items.length, "singleInputSummary.items.length, #2").toBe(1);
    expect(panel.singleInputSummary.items[0].showRemove, "singleInputSummary.items[0].showRemove, #1").toBe(false);
  });
  test("matrixdynamic singleInputSummary: a locked row has no Remove button", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "q0" },
        {
          type: "matrixdynamic", name: "matrix",
          defaultValue: [{ q1: "a" }, { q1: "b" }, { q1: "c" }],
          columns: [{ name: "q1", cellType: "text" }]
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix");
    matrix.lockedRowCount = 2;
    survey.performNext();
    expect(survey.currentSingleQuestion.name, "the matrix is current").toBe("matrix");
    const summary = matrix.singleInputSummary;
    expect(summary.items.length, "items.length").toBe(3);
    expect(summary.items.map(item => item.showRemove), "showRemove of each row").toEqual([false, false, true]);
    summary.items[2].btnRemove.action();
    expect(matrix.value, "the unlocked row is removed").toEqual([{ q1: "a" }, { q1: "b" }]);
  });
  test("paneldynamic breadcrumb: a question inside a nested panel moves to the first question of its dynamic panel", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "paneldynamic", name: "order", panelCount: 1,
          templateElements: [
            { type: "text", name: "buyerName" },
            {
              type: "panel", name: "details",
              elements: [
                {
                  type: "paneldynamic", name: "stores", panelCount: 1,
                  templateElements: [
                    { type: "text", name: "storeName" },
                    { type: "text", name: "address" }
                  ]
                }
              ]
            }
          ]
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    const order = <QuestionPanelDynamicModel>survey.getQuestionByName("order");
    expect(order.singleInputQuestion.name, "#1").toBe("buyerName");
    survey.performNext();
    expect(order.singleInputQuestion.name, "#2").toBe("stores");
    const stores = <QuestionPanelDynamicModel>order.singleInputQuestion;
    expect(stores.singleInputQuestion.name, "#2, stores").toBe("storeName");
    survey.performNext();
    expect(stores.singleInputQuestion.name, "#3, stores").toBe("address");
    const actions = order.singleInputActions.actions;
    expect(actions.length, "the order breadcrumb").toBe(1);
    actions[0].action();
    expect(order.singleInputQuestion.name, "#4").toBe("buyerName");
  });
  test("singleInput & singleInputSummary, showAdd && carousel display mode, Bug##9900", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "paneldynamic", name: "panel1",
          panelCount: 2,
          minPanelCount: 1,
          maxPanelCount: 3,
          templateElements: [
            { type: "text", name: "q1" },
          ],
          displayMode: "carousel"
        },
        { type: "text", name: "q2" }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    const panel = survey.getQuestionByName("panel1");
    const addBtn = survey.navigationBar.getActionById("sv-singleinput-add");
    panel.singleInputQuestion.value = "a";
    survey.performNext();
    panel.singleInputQuestion.value = "b";
    survey.performNext();
    expect(panel.singleInputSummary.items.length, "singleInputSummary.items.length, #1").toBe(2);
    expect(addBtn.visible, "addBtn visible #1").toBe(true);
    addBtn.action();
    panel.singleInputQuestion.value = "c";
    survey.performNext();
    expect(addBtn.visible, "addBtn visible #2").toBe(false);
    survey.doComplete();
    expect(survey.data, "survey.data").toEqual({ panel1: [{ q1: "a" }, { q1: "b" }, { q1: "c" }] });
  });
  const nestedJSON = {
    elements: [
      {
        type: "paneldynamic", name: "order",
        title: "Order", description: "Fill all fields to make an order",
        panelCount: 1,
        templateTitle: "Order #{panelIndex}",
        templateElements: [
          { type: "text", name: "buyerName", title: "Buyer name", isRequired: true },
          { type: "paneldynamic", name: "stores", title: "Place to Deliver", description: "Add all places you want to deliver",
            panelCount: 1,
            templateTitle: "Delivery #{panelIndex}",
            templateElements: [
              { type: "text", name: "storeName", title: "Store Name", isRequired: true },
              { type: "matrixdynamic", name: "products", cellType: "text", rowCount: 0,
                title: "Products", description: "Add all products you want to deliver to {panel.storeName}",
                singleInputTitleTemplate: "{row.productName}",
                columns: [{ name: "productName", title: "Product Name", isRequired: true, defaultDisplayValue: "New Product" }, { name: "productCount", title: "Count", isRequired: true }]
              },
              { type: "text", name: "address", title: "Place Address" }
            ]
          }
        ]
      }
    ],
    questionsOnPageMode: "inputPerPage"
  };
  test("singleInput & two nested elements", () => {
    const survey = new SurveyModel(nestedJSON);
    const addBtn = survey.navigationBar.getActionById("sv-singleinput-add");
    const panel = survey.getQuestionByName("order");
    expect(panel.singleInputQuestion.name, "root.singleInputQuestion.name, #1").toBe("buyerName");
    panel.singleInputQuestion.value = "John";

    survey.performNext();
    expect(panel.singleInputQuestion.name, "root.singleInputQuestion.name, #2").toBe("stores");
    const storesPanel = panel.singleInputQuestion;
    expect(panel.singleInputQuestion.name, "root.singleInputQuestion.name, #2").toBe("stores");
    expect(storesPanel.singleInputQuestion.name, "storesPanel.singleInputQuestion.name, #3").toBe("storeName");
    storesPanel.singleInputQuestion.value = "Store 1";

    survey.performNext();
    expect(panel.singleInputQuestion.name, "root.singleInputQuestion.name, #4").toBe("stores");
    expect(storesPanel.singleInputQuestion.name, "storesPanel.singleInputQuestion.name, #4").toBe("products");
    const productsMatrix = storesPanel.singleInputQuestion;
    expect(productsMatrix.singleInputQuestion.name, "productsMatrix.singleInputQuestion.name, #5").toBe("products");
    expect(addBtn.visible, "addBtn visible #5").toBe(true);

    addBtn.action();
    expect(panel.singleInputQuestion.name, "root.singleInputQuestion.name, #6").toBe("stores");
    expect(storesPanel.singleInputQuestion.name, "storesPanel.singleInputQuestion.name, #6").toBe("products");
    expect(productsMatrix.singleInputQuestion.name, "productsMatrix.singleInputQuestion.name, #6").toBe("productName");
    expect(addBtn.visible, "addBtn visible #6").toBe(false);
    productsMatrix.singleInputQuestion.value = "Product 1";

    survey.performNext();
    expect(panel.singleInputQuestion.name, "root.singleInputQuestion.name, #7").toBe("stores");
    expect(storesPanel.singleInputQuestion.name, "storesPanel.singleInputQuestion.name, #7").toBe("products");
    expect(productsMatrix.singleInputQuestion.name, "productsMatrix.singleInputQuestion.name, #7").toBe("productCount");
    expect(addBtn.visible, "addBtn visible #7").toBe(false);
    productsMatrix.singleInputQuestion.value = 2;

    survey.performNext();
    expect(panel.singleInputQuestion.name, "root.singleInputQuestion.name, #8").toBe("stores");
    expect(storesPanel.singleInputQuestion.name, "productsMatrix.singleInputQuestion.name, #8").toBe("products");
    expect(productsMatrix.singleInputQuestion.name, "productsMatrix.singleInputQuestion.name, #8").toBe("products");
    expect(addBtn.visible, "addBtn visible #8").toBe(true);
    productsMatrix.singleInputSummary.items[0].btnEdit.action();
    expect(productsMatrix.singleInputQuestion.name, "productsMatrix.singleInputQuestion.name, #8.2").toBe("productName");
    survey.performNext();
    expect(panel.singleInputQuestion.name, "root.singleInputQuestion.name, #9").toBe("stores");
    expect(storesPanel.singleInputQuestion.name, "storesPanel.singleInputQuestion.name, #9").toBe("products");
    expect(productsMatrix.singleInputQuestion.name, "productsMatrix.singleInputQuestion.name, #9").toBe("productCount");
    expect(addBtn.visible, "addBtn visible #9").toBe(false);

    survey.performNext();
    expect(panel.singleInputQuestion.name, "root.singleInputQuestion.name, #10").toBe("stores");
    expect(storesPanel.singleInputQuestion.name, "productsMatrix.singleInputQuestion.name, #10").toBe("products");
    expect(productsMatrix.singleInputQuestion.name, "productsMatrix.singleInputQuestion.name, #10").toBe("products");

    survey.performNext();
    expect(panel.singleInputQuestion.name, "root.singleInputQuestion.name, #11").toBe("stores");
    expect(storesPanel.singleInputQuestion.name, "storesPanel.singleInputQuestion.name, #11").toBe("address");
    expect(addBtn.visible, "addBtn visible #11").toBe(false);

    survey.performNext();
    expect(panel.singleInputQuestion.name, "root.singleInputQuestion.name, #12").toBe("stores");
    expect(storesPanel.singleInputQuestion.name, "storesPanel.singleInputQuestion.name, #12").toBe("stores");
    expect(addBtn.visible, "addBtn visible #12").toBe(true);

    survey.performNext();
    expect(panel.singleInputQuestion.name, "root.singleInputQuestion.name, #13").toBe("order");
    expect(addBtn.visible, "addBtn visible #13").toBe(true);
    expect(survey.isShowPrevButton, "prev buttton, #13").toBe(false);
    expect(survey.isShowNextButton, "next buttton, #13").toBe(false);
    expect(survey.isCompleteButtonVisible, "complete buttton, #13").toBe(true);
  });
  test("singleInput & two nested elements & actions", () => {
    const survey = new SurveyModel(nestedJSON);
    const addBtn = survey.navigationBar.getActionById("sv-singleinput-add");
    const panel = survey.getQuestionByName("order");
    const check4OneActions = (num: number, isSummary: boolean = true) => {
      const postFix = ", #" + num.toString();
      expect(panel.singleInputHasActions, "singleInputHasActions" + postFix).toBe(true);
      expect(panel.singleInputActions.actions.length, "singleInputActions.length" + postFix).toBe(1);
      const orderTitle = isSummary ? "Order" : "Order #1";
      expect(panel.singleInputActions.actions[0].title, "singleInputActions[0].title" + postFix).toBe(orderTitle);
    };
    const check4TwoActions = (num: number, isSummary: boolean) => {
      const postFix = ", #" + num.toString();
      expect(panel.singleInputHasActions, "singleInputHasActions" + postFix).toBe(true);
      expect(panel.singleInputActions.actions.length, "singleInputActions.length" + postFix).toBe(2);
      expect(panel.singleInputActions.actions[0].title, "singleInputActions[0].title" + postFix).toBe("Order #1");
      const storeTitle = isSummary ? "Place to Deliver" : "Delivery #1";
      expect(panel.singleInputActions.actions[1].title, "singleInputActions[1].title" + postFix).toBe(storeTitle);
    };
    expect(panel.singleInputQuestion.name, "root.singleInputQuestion.name, #1").toBe("buyerName");
    expect(panel.hasTitle, "root.hasTitle, #1").toBe(true);
    panel.singleInputQuestion.value = "John";

    survey.performNext();
    check4OneActions(2, false);
    const storesPanel = panel.singleInputQuestion;
    expect(storesPanel.singleInputQuestion.name, "storesPanel.singleInputQuestion.name, #2.1").toBe("storeName");
    storesPanel.singleInputQuestion.value = "Store 1";
    survey.performNext();
    const productsMatrix = storesPanel.singleInputQuestion;
    expect(productsMatrix.singleInputQuestion.name, "productsMatrix.singleInputQuestion.name, #3").toBe("products");
    check4TwoActions(3, false);

    addBtn.action();
    expect(productsMatrix.singleInputQuestion.name, "productsMatrix.singleInputQuestion.name, #4").toBe("productName");
    check4TwoActions(4, false);
    productsMatrix.singleInputQuestion.value = "Product 1";

    survey.performNext();
    expect(productsMatrix.singleInputQuestion.name, "productsMatrix.singleInputQuestion.name, #5").toBe("productCount");
    check4TwoActions(5, false);
    productsMatrix.singleInputQuestion.value = 2;

    survey.performNext();
    expect(panel.singleInputQuestion.name, "root.singleInputQuestion.name, #6").toBe("stores");
    expect(storesPanel.singleInputQuestion.name, "storesPanel.singleInputQuestion.name, #6").toBe("products");
    check4TwoActions(6, false);

    survey.performNext();
    expect(panel.singleInputQuestion.name, "root.singleInputQuestion.name, #7").toBe("stores");
    expect(storesPanel.singleInputQuestion.name, "storesPanel.singleInputQuestion.name, #7").toBe("address");
    check4OneActions(7, false);

    survey.performNext();
    expect(panel.singleInputQuestion.name, "root.singleInputQuestion.name, #8").toBe("stores");
    check4OneActions(8, false);

    survey.performNext();
    expect(panel.singleInputQuestion.name, "root.singleInputQuestion.name, #9").toBe("order");
    expect(panel.singleInputActions.actions.length, "singleInputActions.length, #9").toBe(0);
    panel.singleInputSummary.items[0].btnEdit.action();
    survey.performNext();
    storesPanel.singleInputSummary.items[0].btnEdit.action();
    survey.performNext();
    productsMatrix.singleInputSummary.items[0].btnEdit.action();
    check4TwoActions(10, false);

    panel.singleInputActions.actions[1].action();
    expect(panel.singleInputQuestion.name, "root.singleInputQuestion.name, #11").toBe("stores");
    expect(storesPanel.singleInputQuestion.name, "storesPanel.singleInputQuestion.name, #11").toBe("storeName");
    check4OneActions(11, false);

    survey.performNext();
    expect(storesPanel.singleInputQuestion.name, "storesPanel.singleInputQuestion.name, #12").toBe("products");

    panel.singleInputActions.actions[0].action();
    expect(panel.singleInputQuestion.name, "root.singleInputQuestion.name, #13").toBe("buyerName");

    survey.performNext();
    expect(panel.singleInputQuestion.name, "root.singleInputQuestion.name, #14").toBe("stores");
    expect(storesPanel.singleInputQuestion.name, "storesPanel.singleInputQuestion.name, #14").toBe("storeName");
    check4OneActions(14, false);
  });
  test("singleInput & two nested elements & actions 2", () => {
    const survey = new SurveyModel({
      "questionsOnPageMode": "inputPerPage",
      "title": "Employment History (merging answers from several previous questions)",
      "pages": [
        {
          "name": "employers-page",
          "elements": [
            {
              "type": "matrixdynamic",
              "name": "employerNames",
              "title": "Please add your previous and current employers",
              "singleInputTitleTemplate": "Employee name: {row.employee-name}",
              "valueName": "employers",
              "isRequired": true,
              "showHeader": false,
              "columns": [
                {
                  "name": "employee-name",
                  "cellType": "text",
                  "isRequired": true
                }
              ],
              "minRowCount": 1,
              "rowCount": 1,
              "addRowText": "Add Employer"
            },
            {
              "type": "paneldynamic",
              "name": "employers_info",
              "title": "Details",
              "valueName": "employers",
              "templateElements": [
                {
                  "type": "panel",
                  "name": "panel_employer_address",
                  "elements": [
                    {
                      "type": "text",
                      "name": "city"
                    },
                    {
                      "type": "panel",
                      "name": "workingDate",
                      "elements": [
                        {
                          "type": "text",
                          "name": "startDate",
                          "title": "Start Date",
                          "validators": [
                            {
                              "type": "expression",
                              "expression": "getDate({panel.startDate}) < currentDate()"
                            }
                          ]
                        },
                        {
                          "type": "text",
                          "name": "endDate",
                          "title": "End Date",
                          "validators": [
                            {
                              "type": "expression",
                              "expression": "getDate({panel.endDate}) > getDate({panel.startDate})"
                            }
                          ]
                        }
                      ]
                    }
                  ]
                }
              ],
              "templateTitle": "Employer: {panel.employee-name}",
              "allowAddPanel": false,
              "allowRemovePanel": false
            }
          ]
        }
      ]
    });
    const matrix = survey.getQuestionByName("employerNames");
    const panelDynamic = survey.getQuestionByName("employers_info");
    const bar = survey.navigationBar;
    const addBtn = bar.getActionById("sv-singleinput-add");
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is matrix1, #1").toBe("employerNames");
    expect(survey.isShowPrevButton, "isShowPrevButton, #1").toBe(false);
    expect(survey.isShowNextButton, "isShowNextButton, #1").toBe(true);
    expect(survey.isCompleteButtonVisible, "isCompleteButtonVisible, #1").toBe(false);
    expect(matrix.singleInputQuestion?.name, "singleInputQuestion.name, #1").toBe("employee-name");
    expect(matrix.singleInputQuestion?.getTitleLocation(), "singleInputQuestion.titlelocation, #1").toBe("hidden");
    expect(addBtn.visible, "addBtn.visible, #1").toBe(false);
    matrix.singleInputQuestion.value = "emp1";
    survey.performNext();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is matrix1, #2").toBe("employerNames");
    expect(matrix.singleInputSummary.items.length, "singleInputSummary.items.length, #2").toBe(1);
    expect(matrix.singleInputSummary.items[0]?.locText.renderedHtml, "summary text, #2").toBe("Employee name: emp1");
    expect(survey.isShowPrevButton, "isShowPrevButton, #2").toBe(false);
    expect(survey.isShowNextButton, "isShowNextButton, #2").toBe(true);
    expect(survey.isCompleteButtonVisible, "isCompleteButtonVisible, #2").toBe(false);
    expect(addBtn.visible, "addBtn.visible, #2").toBe(true);
    expect(addBtn.title, "addBtn.title, #2").toBe("Add Employer");
    addBtn.action();
    expect(matrix.singleInputQuestion?.name, "singleInputQuestion.name, #1").toBe("employee-name");
    matrix.singleInputQuestion.value = "emp2";
    survey.performNext();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is matrix1, #4").toBe("employerNames");
    expect(matrix.singleInputSummary.items.length, "singleInputSummary.items.length, #4").toBe(2);
    expect(matrix.singleInputSummary.items[1]?.locText.renderedHtml, "summary text, #4").toBe("Employee name: emp2");
    survey.performNext();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is matrix1, #5").toBe("employers_info");
    expect(survey.isShowPrevButton, "isShowPrevButton, #5").toBe(true);
    expect(survey.isShowNextButton, "isShowNextButton, #5").toBe(true);
    expect(survey.isCompleteButtonVisible, "isCompleteButtonVisible, #5").toBe(false);
    expect(panelDynamic.singleInputQuestion?.name, "singleInputQuestion.name, #5").toBe("city");
    let panel = panelDynamic.panels[0];
    panel.getQuestionByName("city").value = "city1";
    survey.performNext();
    expect(panelDynamic.singleInputQuestion?.name, "singleInputQuestion.name, #6").toBe("startDate");
    panel.getQuestionByName("startDate").value = "2023-01-01";
    survey.performNext();
    expect(panelDynamic.singleInputQuestion?.name, "singleInputQuestion.name, #7").toBe("endDate");
    panel.getQuestionByName("endDate").value = "2023-05-01";
    expect(panel.getQuestionByName("endDate").validate(false, false), "There is not errors, #7").toBe(true);
    survey.performNext();
    panel = panelDynamic.panels[1];
    expect(panelDynamic.singleInputQuestion?.name, "singleInputQuestion.name, #8").toBe("city");
    panel.getQuestionByName("city").value = "city2";
    survey.performNext();
    expect(panelDynamic.singleInputQuestion?.name, "singleInputQuestion.name, #9").toBe("startDate");
    panel.getQuestionByName("startDate").value = "2024-01-01";
    survey.performNext();
    expect(panelDynamic.singleInputQuestion?.name, "singleInputQuestion.name, #10").toBe("endDate");
    panel.getQuestionByName("endDate").value = "2024-03-01";
    survey.performNext();
    expect(panelDynamic.singleInputQuestion?.name, "singleInputQuestion.name, #11").toBe("employers_info");
    expect(survey.isShowPrevButton, "isShowPrevButton, #11").toBe(true);
    expect(survey.isShowNextButton, "isShowNextButton, #11").toBe(false);
    expect(survey.isCompleteButtonVisible, "isCompleteButtonVisible, #11").toBe(true);
    expect(addBtn.visible, "addBtn.visible, #11").toBe(false);
    expect(survey.data, "check survey.data").toEqual({
      "employers": [{
        "employee-name": "emp1",
        "city": "city1",
        "startDate": "2023-01-01",
        "endDate": "2023-05-01"
      }, {
        "employee-name": "emp2",
        "city": "city2",
        "startDate": "2024-01-01",
        "endDate": "2024-03-01"
      }] });
  });
  test("singleInput and survey.onCheckSingleInputPerPageMode event", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "multipletext", name: "mt1",
          items: [{ name: "item1" }, { name: "item2" }],
        },
        {
          type: "paneldynamic", name: "panel1",
          panelCount: 1,
          templateElements: [
            { type: "text", name: "q1" },
            { type: "text", name: "q2" }
          ]
        },
        {
          type: "paneldynamic", name: "panel2",
          panelCount: 1,
          templateElements: [
            { type: "text", name: "q1" },
            { type: "text", name: "q2" }
          ]
        }
      ],
      questionsOnPageMode: "inputPerPage",
    });
    survey.onCheckSingleInputPerPageMode.add((survey: SurveyModel, options: any) => {
      options.enabled = options.question.name !== "panel1";
    });
    const getSingleInputName = (): string => {
      return survey.currentSingleQuestion.singleInputQuestion?.name || "";
    };
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion, #1").toBe("mt1");
    let mt1 = survey.getQuestionByName("mt1");
    expect(getSingleInputName(), "singleInputQuestion.name, #1").toBe("item1");
    survey.performNext();
    expect(getSingleInputName(), "singleInputQuestion.name, #2").toBe("item2");
    survey.performNext();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion, #2").toBe("panel1");
    expect(getSingleInputName(), "singleInputQuestion.name, #3").toBe("");
    survey.performNext();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion, #3").toBe("panel2");
    expect(getSingleInputName(), "currentSingleQuestion, #3").toBe("q1");
    survey.performNext();
    expect(getSingleInputName(), "currentSingleQuestion, #4").toBe("q2");
  });
  test("check singleInputLocTitle reactivity, matrix", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdynamic", name: "matrix",
          rowCount: 1,
          singleInputTitleTemplate: "value: {row.q1}",
          columns: [
            { cellType: "text", name: "q1", defaultDisplayValue: "[not set]" },
            { cellType: "text", name: "q2" }
          ]
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    const matrix = survey.getQuestionByName("matrix");
    const locStr = matrix.singleInputLocTitle;
    let counter1 = 0;
    let counter2 = 0;
    locStr.onChanged = () => {
      counter2 ++;
    };
    locStr.onStringChanged.add((sender, options) => {
      counter1 ++;
    });
    expect(counter1, "onStringChanged, #0").toBe(0);
    expect(counter2, "onChanged, #0").toBe(0);
    expect(locStr.textOrHtml, "singleInputLocTitle, #1").toBe("value: [not set]");
    expect(counter1, "onStringChanged, #0.2").toBe(0);
    expect(counter2, "onChanged, #0.2").toBe(0);
    matrix.singleInputQuestion.value = "a";
    expect(counter1, "onStringChanged, #1").toBe(1);
    expect(counter2, "onChanged, #1").toBe(1);
    expect(matrix.singleInputLocTitle.textOrHtml, "singleInputLocTitle, #2").toBe("value: a");
  });
  test("check singleInputLocTitle reactivity, panel dynamic", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "paneldynamic",
          name: "p",
          panelCount: 1,
          templateElements: [
            {
              type: "text",
              name: "test",
              defaultDisplayValue: "[not set]"
            }
          ],
          templateTitle: "value: {panel.test}"
        }
      ],
      "questionsOnPageMode": "inputPerPage"
    });
    const panel = survey.getQuestionByName("p");
    const locStr = panel.singleInputLocTitle;
    let counter1 = 0;
    let counter2 = 0;
    locStr.onChanged = () => {
      counter2 ++;
    };
    locStr.onStringChanged.add((sender, options) => {
      counter1 ++;
    });
    expect(counter1, "onStringChanged, #0").toBe(0);
    expect(counter2, "onChanged, #0").toBe(0);
    expect(locStr.textOrHtml, "singleInputLocTitle, #1").toBe("value: [not set]");
    expect(counter1, "onStringChanged, #0.2").toBe(0);
    expect(counter2, "onChanged, #0.2").toBe(0);
    panel.singleInputQuestion.value = "a";
    expect(counter1, "onStringChanged, #1").toBe(1);
    expect(counter2, "onChanged, #1").toBe(1);
    expect(panel.singleInputLocTitle.textOrHtml, "singleInputLocTitle, #2").toBe("value: a");
    expect(counter1, "onStringChanged, #2").toBe(1);
    expect(counter2, "onChanged, #2").toBe(1);
  });
  test("check singleInputLocTitle reactivity on peformNext(), panel dynamic", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "paneldynamic",
          name: "p1",
          panelCount: 2,
          valueName: "sharedData",
          templateElements: [
            { type: "text", name: "q1" }
          ]
        },
        {
          type: "paneldynamic",
          name: "p2",
          valueName: "sharedData",
          templateElements: [
            { type: "text", name: "q2", isRequired: true }
          ],
          templateTitle: "value: {panel.q1}"
        }
      ],
      "questionsOnPageMode": "inputPerPage"
    });
    survey.currentSingleQuestion.singleInputQuestion.value = "a";
    survey.performNext();
    survey.currentSingleQuestion.singleInputQuestion.value = "b";
    survey.performNext();
    survey.performNext();

    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is p2, #1").toBe("p2");
    const locStr = survey.currentSingleQuestion.singleInputLocTitle;
    expect(locStr.textOrHtml, "singleInputLocTitle, #1").toBe("value: a");
    survey.currentSingleQuestion.singleInputQuestion.value = "c";
    let counter1 = 0;
    let counter2 = 0;
    locStr.onChanged = () => {
      counter2 ++;
    };
    locStr.onStringChanged.add((sender, options) => {
      counter1 ++;
    });
    survey.performNext();
    expect(counter1, "onStringChanged, #1").toBe(1);
    expect(counter2, "onChanged, #1").toBe(1);
    expect(locStr.textOrHtml, "singleInputLocTitle, #1").toBe("value: b");
  });
  test("check singleInputTitleTemplate property visibility", () => {
    const survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON({
      elements: [
        {
          type: "matrixdynamic", name: "matrix",
          rowCount: 1,
          singleInputTitleTemplate: "value: {row.q1}",
          columns: [
            { cellType: "text", name: "q1", defaultDisplayValue: "[not set]" },
            { cellType: "text", name: "q2" }
          ]
        }
      ],
    });
    const prop = Serializer.findProperty("matrixdynamic", "singleInputTitleTemplate");
    const matrix = survey.getQuestionByName("matrix");
    expect(prop.visibleIf(matrix), "singleInputTitleTemplate visibleIf, #1").toBe(false);
    survey.questionsOnPageMode = "inputPerPage";
    expect(prop.visibleIf(matrix), "singleInputTitleTemplate visibleIf, #2").toBe(true);
    survey.questionsOnPageMode = "questionPerPage";
    expect(prop.visibleIf(matrix), "singleInputTitleTemplate visibleIf, #3").toBe(false);
  });
  test("ratingItem small mode", () => {
    const survey = new SurveyModel();
    survey.fromJSON({
      elements: [
        {
          type: "matrixdynamic", name: "matrix",
          rowCount: 1,
          columns: [
            { cellType: "rating", name: "q1", rateType: "stars" }
          ]
        }
      ],
      "questionsOnPageMode": "inputPerPage"
    });
    expect(survey.currentSingleQuestion.singleInputQuestion.getType()).toBe("rating");
    expect((survey.currentSingleQuestion.singleInputQuestion as QuestionRatingModel).itemSmallMode).toBeFalsy();
  });
  test("checkbox vs matrixdropdown", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "products",
          choices: ["form-library", "survey-creator", "dashboard", "pdf-generator"]
        },
        {
          type: "matrixdropdown",
          name: "matrix",
          rowsVisibleIf: "{products} contains {item}",
          columns: [
            {
              name: "nps",
              cellType: "rating"
            },
            {
              name: "valued-features",
              cellType: "comment"
            }
          ],
          rows: ["form-library", "survey-creator", "dashboard", "pdf-generator"],
          hideIfRowsEmpty: true
        }
      ],
      questionsOnPageMode: "inputPerPage",
    });
    const checkbox = <QuestionCheckboxModel>survey.getQuestionByName("products");
    const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("matrix");
    checkbox.value = ["form-library", "survey-creator"];
    survey.performNext();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is matrix, #1").toBe("matrix");
    expect(matrix.singleInputQuestion.name, "singleInputQuestion is nps, #1").toBe("nps");
    expect(matrix.singleInputLocTitle.textOrHtml, "matrix.singleInputLocTitle.textOrHtml, #1").toBe("form-library");
    survey.performPrevious();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is products, #2").toBe("products");
    checkbox.value = ["survey-creator", "dashboard"];
    survey.performNext();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is matrix, #3").toBe("matrix");
    expect(matrix.singleInputQuestion.name, "singleInputQuestion is nps, #3").toBe("nps");
    expect(matrix.singleInputLocTitle.textOrHtml, "matrix.singleInputLocTitle.textOrHtml, #3").toBe("survey-creator");
  });
  test("checkbox vs matrixdynamic", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "products",
          choices: ["form-library", "survey-creator", "dashboard", "pdf-generator"],
          valuePropertyName: "product_id"
        },
        {
          type: "matrixdynamic",
          name: "matrix",
          valueName: "products",
          columns: [
            {
              name: "nps",
              cellType: "rating"
            },
            {
              name: "valued-features",
              cellType: "comment"
            }
          ],
          rowCount: 0,
          singleInputTitleTemplate: "Library {row.product_id}",
          allowAddRows: false,
          allowRemoveRows: false
        }
      ],
      questionsOnPageMode: "inputPerPage",
    });
    const checkbox = <QuestionCheckboxModel>survey.getQuestionByName("products");
    const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("matrix");
    checkbox.renderedValue = ["form-library", "survey-creator"];
    survey.performNext();
    expect(matrix.visibleRows.length, "matrix.visibleRows.length, #1").toBe(2);
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is matrix, #1").toBe("matrix");
    expect(matrix.singleInputQuestion.name, "singleInputQuestion is nps, #1").toBe("nps");
    matrix.singleInputQuestion.value = 3;
    expect(matrix.singleInputLocTitle.textOrHtml, "matrix.singleInputLocTitle.textOrHtml, #1").toBe("Library form-library");
    survey.performNext();
    expect(matrix.singleInputQuestion.name, "singleInputQuestion is nps, #2").toBe("valued-features");
    survey.performNext();
    expect(matrix.singleInputQuestion.name, "singleInputQuestion is nps, #3").toBe("nps");
    expect(matrix.singleInputQuestion.isEmpty(), "matrix.singleInputQuestion.isEmpty(), #3").toBe(true);
    expect(matrix.singleInputLocTitle.textOrHtml, "matrix.singleInputLocTitle.textOrHtml, #3").toBe("Library survey-creator");
  });
  test("checkbox vs matrixdynamic vs an invisible calculated column, Bug#9963", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "products",
          choices: [{ value: "form-library", text: "Form Library" }, "survey-creator", "dashboard", "pdf-generator"],
          valuePropertyName: "product_id"
        },
        {
          type: "matrixdynamic",
          name: "matrix",
          valueName: "products",
          columns: [
            {
              name: "product_id",
              cellType: "dropdown",
              visible: false,
              choicesFromQuestion: "products"
            },
            {
              name: "nps",
              cellType: "rating"
            },
            {
              name: "valued-features",
              cellType: "comment"
            }
          ],
          rowCount: 0,
          singleInputTitleTemplate: "Library {row.product_id}",
          allowAddRows: false,
          allowRemoveRows: false
        }
      ],
      questionsOnPageMode: "inputPerPage",
    });
    const checkbox = <QuestionCheckboxModel>survey.getQuestionByName("products");
    const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("matrix");
    checkbox.renderedValue = ["form-library"];
    survey.performNext();
    expect(matrix.visibleRows.length, "matrix.visibleRows.length, #1").toBe(1);
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is matrix, #1").toBe("matrix");
    expect(matrix.singleInputQuestion.name, "singleInputQuestion is nps, #1").toBe("nps");
    expect(matrix.singleInputLocTitle.textOrHtml, "matrix.singleInputLocTitle.textOrHtml, #1").toBe("Library Form Library");
    matrix.singleInputQuestion.value = 3;
    survey.performNext();
    expect(matrix.singleInputQuestion.name, "singleInputQuestion is nps, #2").toBe("valued-features");
    survey.performPrevious();
    survey.performPrevious();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is matrix, #3").toBe("products");
    checkbox.renderedValue = [];
    survey.performNext();
    expect(matrix.visibleRows.length, "matrix.visibleRows.length, #4").toBe(0);
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is matrix, #4").toBe("matrix");
    expect(matrix.singleInputQuestion.name, "singleInputQuestion is matrix, #4").toBe("matrix");
    expect(matrix.singleInputSummary?.items.length, "matrix.singleInputSummary, #4").toBe(0);
    expect(survey.isShowNextButton, "Next button is not visible, #4").toBe(false);
    expect(survey.isCompleteButtonVisible, "Complete button is visible, #4").toBe(true);
  });
  test("checkbox vs paneldynamic vs an invisible calculated question, Bug#9963", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "products",
          choices: [{ value: "form-library", text: "Form Library" }, "survey-creator", "dashboard", "pdf-generator"],
          valuePropertyName: "product_id"
        },
        {
          type: "paneldynamic",
          name: "panel",
          valueName: "products",
          templateElements: [
            {
              name: "product_id",
              type: "dropdown",
              visible: false,
              choicesFromQuestion: "products"
            },
            {
              name: "nps",
              type: "rating"
            },
            {
              name: "valued-features",
              type: "comment"
            }
          ],
          panelCount: 0,
          templateTitle: "Library {panel.product_id}",
          allowAddPanel: false,
          allowRemovePanel: false
        }
      ],
      questionsOnPageMode: "inputPerPage",
    });
    const checkbox = <QuestionCheckboxModel>survey.getQuestionByName("products");
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("panel");
    checkbox.renderedValue = ["form-library"];
    survey.performNext();
    expect(panel.panels.length, "panel.panels.length, #1").toBe(1);
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is matrix, #1").toBe("panel");
    expect(panel.singleInputQuestion.name, "singleInputQuestion is nps, #1").toBe("nps");
    expect(panel.singleInputLocTitle.textOrHtml, "matrix.singleInputLocTitle.textOrHtml, #1").toBe("Library Form Library");
    panel.singleInputQuestion.value = 3;
    survey.performNext();
    expect(panel.singleInputQuestion.name, "singleInputQuestion is nps, #2").toBe("valued-features");
    survey.performPrevious();
    survey.performPrevious();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is matrix, #3").toBe("products");
    checkbox.renderedValue = [];
    expect(panel.panels.length, "matrix.visibleRows.length, #4").toBe(0);
    survey.performNext();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is panel, #4").toBe("panel");
    expect(panel.singleInputQuestion.name, "singleInputQuestion is panel, #4").toBe("panel");
    expect(panel.singleInputSummary?.items.length, "panel.singleInputSummary, #4").toBe(0);
    expect(survey.isShowNextButton, "Next button is not visible, #4").toBe(false);
    expect(survey.isCompleteButtonVisible, "Complete button is visible, #4").toBe(true);
  });
  test("checkbox vs matrixdynamic: check display text, Bug#9994", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "products",
          choices: [{ value: "form-library", text: "Form Library" }, "survey-creator", "dashboard", "pdf-generator"],
          valuePropertyName: "product_id"
        },
        {
          type: "matrixdynamic",
          name: "matrix",
          valueName: "products",
          columns: [
            {
              name: "nps",
              cellType: "rating"
            },
            {
              name: "valued-features",
              cellType: "comment"
            }
          ],
          rowCount: 0,
          singleInputTitleTemplate: "Library {row.product_id}",
          allowAddRows: false,
          allowRemoveRows: false
        }
      ],
      questionsOnPageMode: "inputPerPage",
    });
    const checkbox = <QuestionCheckboxModel>survey.getQuestionByName("products");
    const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("matrix");
    checkbox.renderedValue = ["form-library"];
    survey.performNext();
    expect(matrix.visibleRows.length, "matrix.visibleRows.length, #1").toBe(1);
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is matrix, #1").toBe("matrix");
    expect(matrix.singleInputQuestion.name, "singleInputQuestion is nps, #1").toBe("nps");
    expect(matrix.singleInputLocTitle.textOrHtml, "matrix.singleInputLocTitle.textOrHtml, #1").toBe("Library Form Library");
  });
  test("checkbox vs paneldynamic: check display text, Bug#9994", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "products",
          choices: [{ value: "form-library", text: "Form Library" }, "survey-creator", "dashboard", "pdf-generator"],
          valuePropertyName: "product_id"
        },
        {
          type: "paneldynamic",
          name: "panel",
          valueName: "products",
          templateElements: [
            {
              name: "nps",
              type: "rating"
            },
            {
              name: "valued-features",
              type: "comment"
            }
          ],
          panelCount: 0,
          templateTitle: "Library {panel.product_id}",
          allowAddPanel: false,
          allowRemovePanel: false
        }
      ],
      questionsOnPageMode: "inputPerPage",
    });
    const checkbox = <QuestionCheckboxModel>survey.getQuestionByName("products");
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("panel");
    checkbox.renderedValue = ["form-library"];
    survey.performNext();
    expect(panel.panels.length, "panel.panels.length, #1").toBe(1);
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is matrix, #1").toBe("panel");
    expect(panel.singleInputQuestion.name, "singleInputQuestion is nps, #1").toBe("nps");
    expect(panel.singleInputLocTitle.textOrHtml, "matrix.singleInputLocTitle.textOrHtml, #1").toBe("Library Form Library");
  });
  test("matrixdropdown & locRenderingTitle, Bug#9829", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdropdown",
          name: "matrix",
          columns: [
            {
              name: "col1"
            }
          ],
          rows: ["row1", "row2"]
        }
      ],
    });
    const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("matrix");
    expect(matrix.locRenderedTitle.textOrHtml, "locRenderedTitle, #1").toBe("matrix");
    expect(matrix["isSingleInputActive"], "isSingleInputActive, #1").toBe(false);
    survey.questionsOnPageMode = "inputPerPage";
    expect(matrix.locRenderedTitle.textOrHtml, "locRenderedTitle, #2").toBe("row1");
    expect(matrix["isSingleInputActive"], "isSingleInputActive, #2").toBe(true);
    survey.questionsOnPageMode = "questionPerPage";
    expect(matrix.locRenderedTitle.textOrHtml, "locRenderedTitle, #3").toBe("matrix");
    expect(matrix["isSingleInputActive"], "isSingleInputActive, #3").toBe(false);
  });
  test("singleInput and matrix dynamic & css recalculation on error", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "matrixdynamic",
          "name": "q",
          "columns": [
            {
              "name": "column1",
              "cellType": "text",
              "isRequired": true
            }
          ],
          "rowCount": 2
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    const singleQuestion = getSingleQuestion(survey.currentPage);
    let ok = false;
    singleQuestion.onPropertyChanged.add((_, options)=> {
      if (options.name == "cssRoot") ok = true;
    });
    survey.performNext();
    expect(ok, "cssRoot recalculated").toBeTruthy();
  });
  test("singleInput show initial record, #1", () => {
    const survey = new SurveyModel({
      "elements": [
        { "type": "text", "name": "q1" },
        {
          "type": "paneldynamic",
          "name": "panel",
          "bindings": {
            "panelCount": "q1"
          },
          "templateElements": [
            { "type": "text", "name": "q2" }
          ],
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    const panel = survey.getQuestionByName("panel");
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is q1, #1").toBe("q1");
    survey.currentSingleQuestion.value = 1;
    survey.performNext();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is panel, #2").toBe("panel");
    expect(panel.singleInputQuestion.name, "singleInputQuestion is q2, #2").toBe("q2");
    panel.singleInputQuestion.value = "a";
    survey.performNext();
    expect(getSingleQuestion(survey.currentPage).name, "singleInputQuestion is q2, #3").toBe("panel");
    expect(panel.singleInputSummary?.items.length, "panel.singleInputSummary, #3").toBe(1);
    survey.performPrevious();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is q1, #4").toBe("q1");
    survey.currentSingleQuestion.value = 2;
    survey.performNext();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is panel, #5").toBe("panel");
    expect(panel.singleInputQuestion.name, "singleInputQuestion is q2, #5").toBe("q2");
    expect(panel.singleInputQuestion.isEmpty(), "singleInputQuestion is empty, #5").toBe(true);
    expect(!!panel.singleInputSummary, "panel.singleInputSummary, #5").toBe(false);
    expect(survey.isCompleteButtonVisible, "isCompleteButtonVisible, #5").toBe(false);
  });
  test("A summary view appears empty even though survey.data receives a valid response, Bug#9983", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "paneldynamic", name: "panel", templateElements: [{ type: "text", name: "q2" }, { type: "text", name: "q3" }] }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    survey.data = { panel: [{ q2: "a", q3: "b" }, { q2: "c", q3: "d" }] };
    const panel = survey.getQuestionByName("panel");
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is panel, #2").toBe("panel");
    expect(panel.singleInputQuestion.name, "currentSingleQuestion is panel, #2").toBe("panel");
    expect(panel.singleInputSummary?.items.length, "panel.singleInputSummary, #2").toBe(2);
  });
  test("singleInput show panel with data as summary page vs several pages, Bug#9984", () => {
    const survey = new SurveyModel({
      pages: [
        { elements: [{ type: "text", name: "q1" }] },
        {
          elements: [
            { type: "paneldynamic", name: "panel", templateElements: [{ type: "text", name: "q2" }, { type: "text", name: "q3" }] }
          ]
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    survey.data = { panel: [{ q2: "a", q3: "b" }] };
    const panel = survey.getQuestionByName("panel");
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is q1, #1").toBe("q1");
    survey.performNext();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is panel, #2").toBe("panel");
    expect(panel.singleInputQuestion.name, "currentSingleQuestion is panel, #2").toBe("panel");
    expect(panel.singleInputSummary?.items.length, "panel.singleInputSummary, #2").toBe(1);
  });
  test("singleInput comback to summary from edit #1, Bug#9982", () => {
    const survey = new SurveyModel({
      pages: [
        { elements: [{ type: "text", name: "q1" }] },
        {
          elements: [
            { type: "paneldynamic", name: "panel", templateElements: [{ type: "text", name: "q2" }, { type: "text", name: "q3", isRequired: true }] }
          ]
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    survey.data = { panel: [{ q2: "a" }] };
    const panel = survey.getQuestionByName("panel");
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is q1, #1").toBe("q1");
    survey.performNext();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is panel, #2").toBe("panel");
    expect(panel.singleInputQuestion.name, "currentSingleQuestion is panel, #2").toBe("q2");
    survey.performPrevious();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is q1, #1").toBe("q1");
    survey.performNext();
    survey.performNext();
    expect(panel.singleInputQuestion.name, "currentSingleQuestion is panel, #3").toBe("q3");
    panel.singleInputQuestion.value = "b";
    survey.performNext();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is panel, #4").toBe("panel");
    expect(panel.singleInputSummary?.items.length, "panel.singleInputSummary, #4").toBe(1);
    panel.singleInputSummary.items[0].btnEdit.action();
    expect(panel.singleInputQuestion.name, "currentSingleQuestion is panel, #5").toBe("q2");
    survey.performPrevious();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is q1, #6").toBe("panel");
    expect(panel.singleInputSummary?.items.length, "panel.singleInputSummary, #6").toBe(1);
    survey.performPrevious();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is q1, #7").toBe("q1");
  });
  test("singleInput comback to summary from edit #2, Bug#9982", () => {
    const survey = new SurveyModel({
      pages: [
        { elements: [{ type: "text", name: "q1" }] },
        {
          elements: [
            { type: "paneldynamic", name: "panel", templateElements: [{ type: "text", name: "q2" }, { type: "text", name: "q3" }] }
          ]
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    survey.data = { panel: [{ q2: "a", q3: "b" }] };
    const panel = survey.getQuestionByName("panel");
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is q1, #1").toBe("q1");
    survey.performNext();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is panel, #2").toBe("panel");
    expect(panel.singleInputQuestion.name, "currentSingleQuestion is panel, #2").toBe("panel");
    expect(panel.singleInputSummary?.items.length, "panel.singleInputSummary, #2").toBe(1);
    panel.singleInputSummary.items[0].btnEdit.action();
    expect(panel.singleInputQuestion.name, "currentSingleQuestion is panel, #3").toBe("q2");
    survey.performPrevious();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is q1, #4").toBe("panel");
    expect(panel.singleInputSummary?.items.length, "panel.singleInputSummary, #4").toBe(1);
    survey.performPrevious();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is q1, #5").toBe("q1");
  });
  test("singleInput comback to summary from edit vs required questions #3, Bug#9982", () => {
    const survey = new SurveyModel({
      pages: [
        { elements: [{ type: "text", name: "q1" }] },
        {
          elements: [
            { type: "paneldynamic", name: "panel", templateElements: [
              { type: "text", name: "q2", isRequired: true },
              { type: "text", name: "q3", isRequired: true }] }
          ]
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("panel");
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is q1, #1").toBe("q1");
    survey.performNext();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is panel, #2").toBe("panel");
    expect(panel.singleInputQuestion.name, "currentSingleQuestion is panel, #2").toBe("panel");
    expect(panel.singleInputSummary?.items.length, "panel.singleInputSummary, #2").toBe(0);
    panel.addPanel();
    expect(panel.singleInputQuestion.name, "currentSingleQuestion is panel, #3").toBe("q2");
    survey.performPrevious();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is q1, #4").toBe("panel");
    expect(panel.singleInputSummary?.items.length, "panel.singleInputSummary, #4").toBe(1);
    survey.performPrevious();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is q1, #5").toBe("q1");
  });
  test("singleInput navigattion & errors for nested matrix #4, Bug#9982", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "paneldynamic",
          name: "departments",
          title: "Departments List",
          noEntriesText: "Add new department",
          templateElements: [
            {
              type: "text",
              name: "department",
              title: "Department name",
              defaultDisplayValue: "[not set]",
              isRequired: true
            },
            {
              type: "matrixdynamic",
              name: "employees",
              noRowsText: "Add employees to the department",
              title: "Employees",
              columns: [
                {
                  name: "employee-name",
                  title: "Name",
                  cellType: "text",
                  isRequired: true,
                  defaultDisplayValue: "[not set]"
                },
                {
                  name: "employment-date",
                  title: "Employment date",
                  cellType: "text",
                  inputType: "date",
                  isRequired: true
                }
              ],
              singleInputTitleTemplate: "Employee: {row.employee-name}",
              rowCount: 0,
              addRowText: "Add Employee",
              removeRowText: "Remove Employee"
            }
          ],
          templateTitle: "Department: {panel.department}",
          panelCount: 1,
          addPanelText: "Add Department"
        },
        {
          type: "text",
          name: "q1",
          title: "Some question after departments"
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("departments");
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is departments, #1").toBe("departments");
    expect(panel.singleInputQuestion.name, "singleInputQuestion is department, #1").toBe("department");
    panel.singleInputQuestion.value = "HR";
    survey.performNext();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is department, #2").toBe("departments");
    expect(panel.singleInputQuestion.name, "singleInputQuestion is department, #2").toBe("employees");
    const matrix = <QuestionMatrixDynamicModel>panel.singleInputQuestion;
    expect(matrix.singleInputQuestion.name, "singleInputQuestion is employee-name, #2").toBe("employees");
    expect(matrix.singleInputSummary?.items.length, "matrix.singleInputSummary, #2").toBe(0);
    matrix.addRow();
    expect(matrix.singleInputQuestion.name, "singleInputQuestion is employee-name, #3").toBe("employee-name");
    survey.performPrevious();
    expect(matrix.singleInputQuestion.name, "currentSingleQuestion is departments, #4").toBe("employees");
    expect(matrix.singleInputSummary?.items.length, "matrix.singleInputSummary, #4").toBe(1);
    expect(survey.isCompleteButtonVisible, "isCompleteButtonVisible, #4").toBe(false);
    expect(survey.isShowNextButton, "isCompleteButtonVisible, #4").toBe(true);
    survey.performNext();
    expect(matrix.singleInputQuestion.name, "singleInputQuestion is employee-name, #5").toBe("employee-name");
    expect(matrix.singleInputQuestion.errors.length, "singleInputQuestion show errors, #5").toBe(1);
  });
  test("singleInput visibleIf in the container in dynamic panel, Bug#10360", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "paneldynamic", name: "panel", panelCount: 2, templateElements: [
          { type: "text", name: "q1", isRequired: true, defaultValue: "a" },
          { type: "panel", name: "p1", visibleIf: "{panel.q1} = 'a'",
            elements: [{ type: "text", name: "q2", isRequired: true }]
          }
        ]
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("panel");
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is panel, #1").toBe("panel");
    expect(panel.singleInputQuestion.name, "singleInputQuestion is q1, #1").toBe("q1");
    survey.performNext();
    expect(panel.singleInputQuestion.name, "singleInputQuestion is q2, #2").toBe("q2");
    survey.performPrevious();
    expect(panel.singleInputQuestion.name, "singleInputQuestion is q1, #3").toBe("q1");
    expect(panel.panels[0].getElementByName("p1").isVisible, "p1 is visible, #3").toBe(true);
    panel.singleInputQuestion.value = "b";
    expect(panel.panels[0].getElementByName("p1").isVisible, "p1 is not visible, #4").toBe(false);
    expect(panel.panels[0].getQuestionByName("q2").isVisibleInSurvey, "q2 is not visible, #4").toBe(false);
    survey.performNext();
    expect(panel.singleInputQuestion.name, "singleInputQuestion is q1, #4").toBe("q1");
    survey.performNext();
    expect(panel.singleInputQuestion.name, "singleInputQuestion is q2, #5").toBe("q2");
    panel.singleInputQuestion.value = "val1";
    survey.performNext();
    expect(panel.singleInputQuestion.name, "singleInputQuestion is panel - summary, #6").toBe("panel");
    panel.singleInputSummary?.items[1].btnEdit.action();
    expect(panel.singleInputQuestion.name, "singleInputQuestion is q1, #7").toBe("q1");
    panel.singleInputQuestion.value = "b";
    survey.performNext();
    expect(panel.singleInputQuestion.name, "singleInputQuestion is panel, #8").toBe("panel");
    panel.singleInputSummary?.items[1].btnEdit.action();
    expect(panel.singleInputQuestion.name, "singleInputQuestion is q1, #9").toBe("q1");
    panel.singleInputQuestion.value = "a";
    survey.performNext();
    expect(panel.singleInputQuestion.name, "singleInputQuestion is q2, #10").toBe("q2");
  });

  // Skipped: pending product spec - singleInput breadcrumb navigation for 3-level dynamic panels (must include summaries). Test body is also incomplete (`topPanel.value =` has no RHS) and needs to be authored once the spec lands.
  test.skip("singleInput bradscrum navigation for 3 level dynamic panels", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "paneldynamic",
          name: "topLevel",
          templateTitle: "Top Level Panel {panelIndex}",
          templateElements: [
            {
              type: "paneldynamic",
              name: "middleLevel",
              templateTitle: "Middle Level Panel {panelIndex}",
              templateElements: [
                {
                  type: "paneldynamic",
                  name: "bottomLevel",
                  templateTitle: "Bottom Level Panel {panelIndex}",
                  templateElements: [
                    {
                      type: "text",
                      name: "q1"
                    }
                  ]
                }
              ]
            }
          ],
          defaultValue: [
            { middleLevel: [{ bottomLevel: [{ q1: "aa" }] }, [{ bottomLevel: [{ q1: "ab" }] }]] },
            { middleLevel: [{ bottomLevel: [{ q1: "ba" }] }, { bottomLevel: [{ q1: "bb" }] }] }
          ]
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    const topPanel = <QuestionPanelDynamicModel>survey.getQuestionByName("topLevel");
    topPanel.value =
  expect(survey.currentSingleQuestion.name, "currentSingleQuestion is topLevel, #1").toBe("topLevel");
    expect(topPanel.singleInputQuestion.name, "currentSingleQuestion is middleLevel, #1").toBe("topLevel");
    expect(topPanel.singleInputSummary?.items.length, "topPanel.singleInputSummary, #1").toBe(2);
    topPanel.singleInputSummary.items[1].btnEdit.action();
    expect(topPanel.singleInputQuestion.name, "currentSingleQuestion is middleLevel, #2").toBe("middleLevel");
    let middlePanel = <QuestionPanelDynamicModel>topPanel.singleInputQuestion;
    expect(middlePanel.singleInputSummary?.items.length, "middlePanel.singleInputSummary, #2").toBe(2);
    expect(topPanel.singleInputActions.actions.length, "topPanel singleInputActions length, #2").toBe(1);
    middlePanel.singleInputSummary.items[0].btnEdit.action();
    expect(middlePanel.singleInputQuestion.name, "currentSingleQuestion is bottomLevel, #3").toBe("bottomLevel");
    let bottomPanel = <QuestionPanelDynamicModel>middlePanel.singleInputQuestion;
    expect(bottomPanel.singleInputSummary?.items.length, "bottomPanel.singleInputSummary, #3").toBe(1);
    let actions = topPanel.singleInputActions.actions;
    expect(actions.length, "topPanel singleInputActions length, #3").toBe(2);
    expect(actions[0].title, "actions[0] title, #3").toBe("Panel 2");
    expect(actions[1].title, "actions[1] title, #3").toBe("Panel 1");
    actions[1].action();
    expect(topPanel.singleInputQuestion.name, "currentSingleQuestion is middleLevel, #4").toBe("middleLevel");
    middlePanel = <QuestionPanelDynamicModel>topPanel.singleInputQuestion;
    expect(middlePanel.singleInputSummary?.items.length, "middlePanel.singleInputSummary, #4").toBe(2);
    expect(topPanel.singleInputActions.actions.length, "topPanel singleInputActions length, #4").toBe(1);

    middlePanel.singleInputSummary.items[1].btnEdit.action();
    bottomPanel = <QuestionPanelDynamicModel>middlePanel.singleInputQuestion;
    expect(bottomPanel.singleInputSummary?.items.length, "bottomPanel.singleInputSummary, #3").toBe(1);
    actions = topPanel.singleInputActions.actions;
    expect(actions.length, "topPanel singleInputActions length, #3").toBe(2);
    expect(actions[0].title, "actions[0] title, #3").toBe("Panel 2");
    expect(actions[1].title, "actions[1] title, #3").toBe("Panel 2");
    actions[0].action();
  });
  test("Do not show summary page on request, Issue#10435", () => {
    const survey = new SurveyModel();
    survey.onGetLoopQuestions.add((_, opt) => {
      const question = opt.nestedQuestions;
      for (let i = question.length - 1; i >= 0; i--) {
        if (question[i] === opt.question) {
          question.splice(i, 1);
        }
      }
    });
    survey.fromJSON({
      elements: [
        { type: "paneldynamic", name: "panel", panelCount: 1, templateElements: [
          { type: "text", name: "q1" },
          { type: "text", name: "q2" }]
        },
        { type: "text", name: "q3" }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    const addBtn = survey.navigationBar.getActionById("sv-singleinput-add");
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("panel");
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is panel, #1").toBe("panel");
    expect(panel.singleInputQuestion.name, "singleInputQuestion is q1, #1").toBe("q1");
    expect(addBtn.visible, "addBtn.visible, #1").toBe(false);
    survey.performNext();
    expect(panel.getSingleInputAddText(), "getSingleInputAddText, #2").toBe("Add new");
    expect(panel.singleInputQuestion.name, "singleInputQuestion is q2, #2").toBe("q2");
    expect(addBtn.visible, "addBtn.visible, #2").toBe(true);
    survey.performNext();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is q3, #3").toBe("q3");
    expect(addBtn.visible, "addBtn.visible, #3").toBe(false);
  });
  test("Cannot read properties of undefined  with survey.data, Bug #10653", () => {
    const survey = new SurveyModel({
      questionsOnPageMode: "inputPerPage",
      pages: [
        {
          name: "page1",
          elements: [
            {
              type: "matrix",
              name: "qualities",
              title:
            "Please indicate if you agree or disagree with the following statements",
              columns: [
                {
                  value: 5,
                  text: "Strongly agree",
                },
                {
                  value: 4,
                  text: "Agree",
                },
                {
                  value: 3,
                  text: "Neutral",
                },
                {
                  value: 2,
                  text: "Disagree",
                },
                {
                  value: 1,
                  text: "Strongly disagree",
                },
              ],
              rows: [
                {
                  value: "affordable",
                  text: "Product is affordable",
                },
                {
                  value: "does-what-it-claims",
                  text: "Product does what it claims",
                },
                {
                  value: "better-than-others",
                  text: "Product is better than other products on the market",
                },
                {
                  value: "easy-to-use",
                  text: "Product is easy to use",
                },
              ],
            },
            {
              type: "rating",
              name: "satisfaction-score",
              title: "How satisfied are you with our product?",
              minRateDescription: "Not satisfied",
              maxRateDescription: "Completely satisfied",
            },
            {
              type: "rating",
              name: "recommend",
              visibleIf: "{satisfaction-score} > 3",
              title:
            "How likely are you to recommend our product to a friend or co-worker?",
              minRateDescription: "Will not recommend",
              maxRateDescription: "I will recommend",
            },
            {
              type: "comment",
              name: "suggestions",
              title: "What would make you more satisfied with our product?",
            },
          ],
        },
        {
          name: "page2",
          elements: [
            {
              type: "radiogroup",
              name: "price-comparison",
              title: "Compared to our competitors, do you feel our product is:",
              choices: [
                "Less expensive",
                "Priced about the same",
                "More expensive",
                "Not sure",
              ],
            },
            {
              type: "radiogroup",
              name: "current-price",
              title: "Do you feel our current price is merited by our product?",
              choices: [
                {
                  value: "correct",
                  text: "Yes, the price is about right",
                },
                {
                  value: "low",
                  text: "No, the price is too low for your product",
                },
                {
                  value: "high",
                  text: "No, the price is too high for your product",
                },
              ],
            },
            {
              type: "multipletext",
              name: "price-limits",
              title:
            "What is the highest and lowest price you would pay for a product like ours?",
              items: [
                {
                  name: "highest",
                  title: "Highest",
                },
                {
                  name: "lowest",
                  title: "Lowest",
                },
              ],
              itemTitleWidth: "60px",
            },
          ],
        },
        {
          name: "page3",
          elements: [
            {
              type: "text",
              name: "email",
              title:
            "Please leave your email address if you would like us to contact you.",
            },
          ],
        },
      ],
    });
    survey.setIsMobile(true);
    survey.data = {
      qualities: {
        affordable: 3,
        "does-what-it-claims": 5,
        "better-than-others": 3,
        "easy-to-use": 2,
      },
      "satisfaction-score": 4,
    };
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is qualities, #1").toBe("qualities");
    expect(survey.currentSingleQuestion.cssClasses, "cssClasses is defined").toBeTruthy();
    const affordable = survey.currentSingleQuestion.singleInputQuestion;
    expect(affordable.name, "singleInputQuestion is affordable, #1").toBe("affordable");
    expect(affordable.cssClasses, "singleInputQuestion cssClasses is defined").toBeTruthy();
    expect(affordable.cssRoot, "singleInputQuestion cssRoot is defined").toBeTruthy();
  });
  test("singleInput and expanded/collapsed, Bug#10656", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrix", name: "matrix1",
          state: "collapsed",
          columns: ["col1", "col2", "col3", "col4"],
          rows: ["row1", "row2"]
        }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    const matrix1 = survey.getQuestionByName("matrix1");
    const radio = matrix1.singleInputQuestion;
    expect(radio.name, "singleInputQuestion.name").toBe("row1");
    expect(radio.choices.length, "singleInputQuestion.choices.length").toBe(4);
    expect(matrix1.state, "matrix1.state is collapsed").toBe("collapsed");
    expect(matrix1.isExpanded, "matrix1.isExpanded is false").toBe(false);
    expect(matrix1.isCollapsed, "matrix1.isCollapsed is false").toBe(false);
    expect(matrix1.showTitleExpandableSvg, "matrix1.showTitleExpandableSvg").toBe(false);
    expect(radio.isExpanded, "radio.isExpanded is false").toBe(false);
    expect(radio.isCollapsed, "radio.isCollapsed is false").toBe(false);
    expect(radio.showTitleExpandableSvg, "radio.showTitleExpandableSvg").toBe(false);
  });
  function getNestedChoicesJson(type: string = "radiogroup", addQ2: boolean = true): any {
    const elements: Array<any> = [
      { type: type, name: "q1", choices: ["item1", { value: "item2", elements: [{ type: "text", name: "nested1" }, { type: "text", name: "nested2" }] }] }
    ];
    if (addQ2) elements.push({ type: "text", name: "q2" });
    return { questionsOnPageMode: "inputPerPage", elements: elements };
  }
  function getStepNames(q: Question): Array<string> {
    return q.singleInputBehavior.getSingleInputQuestions().map(el => el.name);
  }
  test("inputPerPage: radiogroup without nested choice elements has no inner steps, Bug#11824", () => {
    const survey = new SurveyModel({
      questionsOnPageMode: "inputPerPage",
      elements: [
        { type: "radiogroup", name: "q1", choices: ["item1", "item2"] },
        { type: "text", name: "q2" }
      ]
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    q1.value = "item2";
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is q1").toBe("q1");
    expect(getStepNames(q1), "no inner steps").toEqual([]);
    expect(q1.singleInputQuestion, "singleInputQuestion is undefined").toBeUndefined();
    expect(q1.getSingleInputElementPos(), "pos is 0").toBe(0);
    expect(getSingleQuestion(survey.currentPage).name, "getSingleQuestion is q1").toBe("q1");
    survey.performNext();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is q2").toBe("q2");
  });
  test("inputPerPage: radiogroup nested choice questions are separate steps, Bug#11824", () => {
    const survey = new SurveyModel(getNestedChoicesJson());
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    const item2 = q1.choices[1];
    const nested1 = survey.getQuestionByName("nested1");
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is q1, #1").toBe("q1");
    expect(getStepNames(q1), "steps, #1").toEqual([]);
    expect(q1.singleInputQuestion, "singleInputQuestion, #1").toBeUndefined();
    expect(item2.renderedIsPanelShowing, "item2 panel is not rendered, #1").toBeFalsy();
    expect(survey.isLastElement, "isLastElement, #1").toBe(false);

    q1.value = "item2";
    expect(getStepNames(q1), "steps, #2").toEqual(["q1", "nested1", "nested2"]);
    expect(q1.singleInputQuestion, "own content, #2").toBeUndefined();
    expect(q1.getSingleInputElementPos(), "pos, #2").toBe(-1);
    expect(item2.isPanelShowing, "item2.isPanelShowing, #2").toBe(true);
    expect(item2.renderedIsPanelShowing, "item2.renderedIsPanelShowing, #2").toBe(false);
    expect(q1.getRootCss().indexOf("sd-question--single-input"), "own step root css, #2").toBe(-1);
    expect(q1.locRenderedTitle.renderedHtml, "own title, #2").toBe("q1");
    expect(getSingleQuestion(survey.currentPage).name, "getSingleQuestion, #2").toBe("q1");

    expect(survey.performNext(), "next, #3").toBe(true);
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is q1, #3").toBe("q1");
    expect(q1.singleInputQuestion.name, "singleInputQuestion, #3").toBe("nested1");
    expect(q1.getSingleInputElementPos(), "pos, #3").toBe(2);
    expect(q1.singleInputLocTitle.renderedHtml, "step title, #3").toBe("item2");
    expect(q1.locRenderedTitle.renderedHtml, "rendered title, #3").toBe("item2");
    expect(q1.getRootCss().indexOf("sd-question--single-input") > -1, "nested step root css, #3").toBe(true);
    expect(nested1.parentQuestion.name, "nested1.parentQuestion, #3").toBe("q1");
    expect(getSingleQuestion(survey.currentPage).name, "getSingleQuestion, #3").toBe("nested1");

    survey.performNext();
    expect(q1.singleInputQuestion.name, "singleInputQuestion, #4").toBe("nested2");
    expect(q1.getSingleInputElementPos(), "pos, #4").toBe(1);
    survey.performNext();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is q2, #5").toBe("q2");
    survey.performPrevious();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion is q1, #6").toBe("q1");
    expect(q1.singleInputQuestion.name, "back on the last nested step, #6").toBe("nested2");
    survey.performPrevious();
    expect(q1.singleInputQuestion.name, "singleInputQuestion, #7").toBe("nested1");
    survey.performPrevious();
    expect(q1.singleInputQuestion, "own step, #8").toBeUndefined();
    expect(q1.singleInputLocTitle, "no step title, #8").toBeUndefined();
    expect(q1.locRenderedTitle.renderedHtml, "own title, #8").toBe("q1");
    expect(item2.renderedIsPanelShowing, "item2 panel is not rendered, #8").toBe(false);
    expect(survey.isFirstElement, "isFirstElement, #8").toBe(true);
    expect(survey.data, "survey.data").toEqual({ q1: "item2" });
  });
  test("inputPerPage: nested choice steps & the Complete button, Bug#11824", () => {
    const survey = new SurveyModel(getNestedChoicesJson("radiogroup", false));
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    expect(survey.isCompleteButtonVisible, "complete, #1").toBe(true);
    q1.value = "item2";
    expect(survey.isCompleteButtonVisible, "complete, #2").toBe(false);
    expect(survey.isShowNextButton, "next, #2").toBe(true);
    survey.performNext();
    survey.performNext();
    expect(q1.singleInputQuestion.name, "singleInputQuestion, #3").toBe("nested2");
    expect(survey.isCompleteButtonVisible, "complete, #3").toBe(true);
    expect(survey.isShowNextButton, "next, #3").toBe(false);
    survey.performPrevious();
    survey.performPrevious();
    expect(q1.singleInputQuestion, "own step, #4").toBeUndefined();
    expect(survey.isCompleteButtonVisible, "complete, #4").toBe(false);
    q1.value = "item1";
    expect(survey.isCompleteButtonVisible, "complete, #5").toBe(true);
    expect(survey.isShowNextButton, "next, #5").toBe(false);
  });
  test("inputPerPage: checkbox nested choice steps follow visibleChoices order, Bug#11824", () => {
    const survey = new SurveyModel({
      questionsOnPageMode: "inputPerPage",
      elements: [
        { type: "checkbox", name: "q1", choices: [
          { value: "item1", elements: [{ type: "text", name: "n1" }] },
          { value: "item2", elements: [{ type: "text", name: "n2a" }, { type: "text", name: "n2b" }] },
          { value: "item3", elements: [{ type: "text", name: "n3" }] }
        ] }
      ]
    });
    const q1 = <QuestionCheckboxModel>survey.getQuestionByName("q1");
    q1.value = ["item3", "item1"];
    expect(getStepNames(q1), "steps, #1").toEqual(["q1", "n1", "n3"]);
    q1.value = ["item3", "item1", "item2"];
    expect(getStepNames(q1), "steps, #2").toEqual(["q1", "n1", "n2a", "n2b", "n3"]);
    survey.performNext();
    survey.performNext();
    expect(q1.singleInputQuestion.name, "singleInputQuestion, #3").toBe("n2a");
    expect(q1.singleInputLocTitle.renderedHtml, "step title, #3").toBe("item2");
  });
  test("inputPerPage: invisible nested choice questions are skipped, Bug#11824", () => {
    const survey = new SurveyModel({
      questionsOnPageMode: "inputPerPage",
      elements: [
        { type: "radiogroup", name: "q1", choices: ["item1", { value: "item2", elements: [
          { type: "text", name: "nested1" },
          { type: "text", name: "nested2", visibleIf: "{nested1} = 'show'" }
        ] }] }
      ]
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    q1.value = "item2";
    expect(getStepNames(q1), "steps, #1").toEqual(["q1", "nested1"]);
    survey.getQuestionByName("nested1").value = "show";
    expect(getStepNames(q1), "steps, #2").toEqual(["q1", "nested1", "nested2"]);
  });
  test("inputPerPage: deselecting the choice of the displayed nested step, Bug#11824", () => {
    const survey = new SurveyModel(getNestedChoicesJson());
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    q1.value = "item2";
    survey.performNext();
    expect(q1.singleInputQuestion.name, "radiogroup: singleInputQuestion, #1").toBe("nested1");
    q1.value = "item1";
    expect(survey.currentSingleQuestion.name, "radiogroup: currentSingleQuestion, #2").toBe("q1");
    expect(q1.singleInputQuestion, "radiogroup: back to the own step, #2").toBeUndefined();
    expect(getStepNames(q1), "radiogroup: steps, #2").toEqual([]);

    q1.value = "item2";
    survey.performNext();
    survey.performNext();
    survey.performNext();
    expect(survey.currentSingleQuestion.name, "radiogroup: currentSingleQuestion, #3").toBe("q2");
    q1.value = "item1";
    survey.performPrevious();
    expect(survey.currentSingleQuestion.name, "radiogroup: currentSingleQuestion, #4").toBe("q1");
    expect(q1.singleInputQuestion, "radiogroup: the deselected step is not restored, #4").toBeUndefined();

    const survey2 = new SurveyModel(getNestedChoicesJson("checkbox"));
    const q2 = <QuestionCheckboxModel>survey2.getQuestionByName("q1");
    q2.value = ["item2"];
    survey2.performNext();
    expect(q2.singleInputQuestion.name, "checkbox: singleInputQuestion, #1").toBe("nested1");
    q2.value = ["item2", "item1"];
    expect(q2.singleInputQuestion.name, "checkbox: the step is kept, #2").toBe("nested1");
    q2.value = ["item1"];
    expect(q2.singleInputQuestion, "checkbox: back to the own step, #3").toBeUndefined();
  });
  test("inputPerPage: nested choice validation on Next, Bug#11824", () => {
    const survey = new SurveyModel({
      questionsOnPageMode: "inputPerPage",
      elements: [
        { type: "radiogroup", name: "q1", isRequired: true, choices: ["item1", { value: "item2", elements: [{ type: "text", name: "nested1", isRequired: true }] }] },
        { type: "text", name: "q2" }
      ]
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    const nested1 = survey.getQuestionByName("nested1");
    expect(survey.performNext(), "required q1 blocks, #1").toBe(false);
    expect(q1.errors.length, "q1 errors, #1").toBe(1);
    q1.value = "item2";
    expect(survey.performNext(), "next from the own step, #2").toBe(true);
    expect(q1.errors.length, "q1 errors, #2").toBe(0);
    expect(nested1.errors.length, "nested1 errors, #2").toBe(0);
    expect(q1.singleInputQuestion.name, "singleInputQuestion, #2").toBe("nested1");
    expect(survey.performNext(), "required nested1 blocks, #3").toBe(false);
    expect(nested1.errors.length, "nested1 errors, #3").toBe(1);
    expect(q1.singleInputQuestion.name, "singleInputQuestion, #3").toBe("nested1");
    nested1.value = "a";
    expect(survey.performNext(), "next, #4").toBe(true);
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion, #4").toBe("q2");
  });
  test("inputPerPage: completion validates nested choice questions, Bug#11824", () => {
    const survey = new SurveyModel({
      questionsOnPageMode: "inputPerPage",
      elements: [
        { type: "radiogroup", name: "q1", choices: ["item1", { value: "item2", elements: [
          { type: "text", name: "nested1", isRequired: true }, { type: "text", name: "nested2" }] }] }
      ]
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    const nested1 = survey.getQuestionByName("nested1");
    q1.value = "item2";
    expect(survey.tryComplete(), "tryComplete on the own step, #1").toBe(false);
    expect(survey.isCompleted, "not completed, #1").toBe(false);
    expect(q1.singleInputQuestion.name, "focus landed on the nested step, #1").toBe("nested1");
    expect(nested1.errors.length, "nested1 errors, #1").toBe(1);
    nested1.value = "a";
    survey.performNext();
    expect(q1.singleInputQuestion.name, "singleInputQuestion, #2").toBe("nested2");
    nested1.clearValue();
    expect(survey.tryComplete(), "tryComplete from the last nested step, #3").toBe(false);
    expect(q1.singleInputQuestion.name, "focus landed on the nested step, #3").toBe("nested1");
    nested1.value = "a";
    survey.performNext();
    expect(survey.tryComplete(), "tryComplete, #4").toBe(true);
    expect(survey.data, "survey.data, #4").toEqual({ q1: "item2", nested1: "a" });
  });
  test("inputPerPage: a select with nested choices inside a dynamic panel, Bug#11824", () => {
    const survey = new SurveyModel({
      questionsOnPageMode: "inputPerPage",
      elements: [
        { type: "paneldynamic", name: "dp", panelCount: 1, templateElements: [
          { type: "text", name: "inner1" },
          { type: "radiogroup", name: "q1", choices: ["item1", { value: "item2", elements: [{ type: "text", name: "nested1", isRequired: true }] }] },
          { type: "text", name: "inner2" }
        ] }
      ]
    });
    const dp = <QuestionPanelDynamicModel>survey.getQuestionByName("dp");
    const panel = dp.panels[0];
    const q1 = <QuestionRadiogroupModel>panel.getQuestionByName("q1");
    const nested1 = q1.choices[1].panel.getQuestionByName("nested1");
    expect(nested1.parentQuestion, "nested1.parentQuestion").toBe(q1);
    expect(q1.parentQuestion, "q1.parentQuestion").toBe(dp);
    expect(dp.singleInputQuestion.name, "singleInputQuestion, #1").toBe("inner1");
    panel.getQuestionByName("inner1").value = "a";
    survey.performNext();
    expect(dp.singleInputQuestion.name, "dp: singleInputQuestion, #2").toBe("q1");
    expect(q1.singleInputQuestion, "q1: own step, #2").toBeUndefined();
    q1.value = "item2";
    expect(getStepNames(q1), "q1 steps, #3").toEqual(["q1", "nested1"]);
    expect(q1.choices[1].renderedIsPanelShowing, "item2 panel is not rendered, #3").toBe(false);
    expect(dp.singleInputBehavior.singleInputHideHeader, "dp header is shown on q1's own step, #3").toBe(false);
    expect(survey.performNext(), "next from q1's own step, #4").toBe(true);
    expect(nested1.errors.length, "nested1 errors, #4").toBe(0);
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion, #4").toBe("dp");
    expect(dp.singleInputQuestion.name, "dp: singleInputQuestion, #4").toBe("q1");
    expect(q1.singleInputQuestion.name, "q1: singleInputQuestion, #4").toBe("nested1");
    expect(dp.singleInputBehavior.singleInputHideHeader, "dp header is hidden on the nested step, #4").toBe(true);
    expect(survey.performNext(), "required nested1 blocks, #5").toBe(false);
    expect(nested1.errors.length, "nested1 errors, #5").toBe(1);
    nested1.value = "b";
    expect(survey.performNext(), "next, #6").toBe(true);
    expect(dp.singleInputQuestion.name, "dp: singleInputQuestion, #6").toBe("inner2");
    survey.performPrevious();
    expect(dp.singleInputQuestion.name, "dp: singleInputQuestion, #7").toBe("q1");
    expect(q1.singleInputQuestion.name, "q1: back on the nested step, #7").toBe("nested1");
    survey.performPrevious();
    expect(dp.singleInputQuestion.name, "dp: singleInputQuestion, #8").toBe("q1");
    expect(q1.singleInputQuestion, "q1: own step, #8").toBeUndefined();
    survey.performPrevious();
    expect(dp.singleInputQuestion.name, "dp: singleInputQuestion, #9").toBe("inner1");
  });
  test("inputPerPage: focusQuestion on a nested choice question, Bug#11824", () => {
    const survey = new SurveyModel({
      questionsOnPageMode: "inputPerPage",
      elements: [
        { type: "text", name: "q0" },
        { type: "radiogroup", name: "q1", choices: ["item1", { value: "item2", elements: [{ type: "text", name: "nested1" }] }] }
      ]
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    q1.value = "item2";
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion, #1").toBe("q0");
    survey.focusQuestion("nested1");
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion, #2").toBe("q1");
    expect(q1.singleInputQuestion.name, "singleInputQuestion, #2").toBe("nested1");
  });
  test("inputPerPage: onCheckSingleInputPerPageMode disables nested choice steps, Bug#11824", () => {
    const survey = new SurveyModel(getNestedChoicesJson());
    survey.onCheckSingleInputPerPageMode.add((_, options) => {
      options.enabled = options.question.name !== "q1";
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    q1.value = "item2";
    expect(getStepNames(q1), "steps").toEqual([]);
    expect(q1.singleInputQuestion, "singleInputQuestion").toBeUndefined();
    expect(q1.getSingleInputElementPos(), "pos").toBe(0);
    expect(q1.choices[1].renderedIsPanelShowing, "item2 panel is rendered inline").toBe(true);
    survey.performNext();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion").toBe("q2");
  });
  test("inputPerPage: nested choice elements in other modes and in preview, Bug#11824", () => {
    ["questionPerPage", "standard"].forEach(mode => {
      const json = getNestedChoicesJson();
      json.questionsOnPageMode = mode;
      const survey = new SurveyModel(json);
      const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
      q1.value = "item2";
      expect(q1.singleInputQuestion, mode + ": singleInputQuestion").toBeUndefined();
      expect(q1.choices[1].isPanelShowing, mode + ": isPanelShowing").toBe(true);
      expect(q1.choices[1].renderedIsPanelShowing, mode + ": renderedIsPanelShowing").toBe(true);
      if (mode === "questionPerPage") {
        survey.performNext();
        expect(survey.currentSingleQuestion.name, mode + ": Next goes to q2").toBe("q2");
      }
    });
    const json = getNestedChoicesJson();
    json.showPreviewBeforeComplete = true;
    const survey = new SurveyModel(json);
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    q1.value = "item2";
    expect(q1.choices[1].renderedIsPanelShowing, "inputPerPage: not rendered").toBe(false);
    survey.showPreview();
    expect(survey.isShowingPreview, "preview is shown").toBe(true);
    expect(q1.choices[1].renderedIsPanelShowing, "preview: rendered inline").toBe(true);
    expect(q1.singleInputQuestion, "preview: singleInputQuestion").toBeUndefined();
  });
  test("inputPerPage: a dynamic panel inside a choice is one step, Bug#11824", () => {
    const survey = new SurveyModel({
      questionsOnPageMode: "inputPerPage",
      elements: [
        { type: "radiogroup", name: "q1", choices: ["item1", { value: "item2", elements: [
          { type: "paneldynamic", name: "dp", panelCount: 1, templateElements: [{ type: "text", name: "t1" }, { type: "text", name: "t2" }] }
        ] }] },
        { type: "text", name: "q2" }
      ]
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    q1.value = "item2";
    expect(getStepNames(q1), "steps").toEqual(["q1", "dp"]);
    survey.performNext();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion").toBe("q1");
    expect(q1.singleInputQuestion.name, "q1.singleInputQuestion").toBe("dp");
    expect(q1.singleInputBehavior.currentSingleInputQuestion.name, "resolves through the dynamic panel").toBe("t1");
  });
  test("inputPerPage: nested choice questions inside two levels of panels, Bug#11824", () => {
    const survey = new SurveyModel({
      questionsOnPageMode: "inputPerPage",
      elements: [
        { type: "radiogroup", name: "q1", choices: ["item1", { value: "item2", elements: [
          { type: "text", name: "n1" },
          { type: "panel", name: "panel1", elements: [
            { type: "text", name: "n2" },
            { type: "panel", name: "panel2", visibleIf: "{n2} != 'skip'", elements: [
              { type: "text", name: "n3", isRequired: true },
              { type: "text", name: "n4" }
            ] }
          ] },
          { type: "text", name: "n5" }
        ] }] },
        { type: "text", name: "q2" }
      ]
    });
    const q1 = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    const choicePanel = q1.choices[1].panel;
    const panel2 = <PanelModel>choicePanel.getElementByName("panel2");
    const n2 = choicePanel.getQuestionByName("n2");
    const n3 = choicePanel.getQuestionByName("n3");
    expect(n3.parentQuestion, "n3 (second level) is linked to q1").toBe(q1);
    expect(choicePanel.getQuestionByName("n4").parentQuestion, "n4 (second level) is linked to q1").toBe(q1);

    q1.value = "item2";
    expect(getStepNames(q1), "steps, #1").toEqual(["q1", "n1", "n2", "n3", "n4", "n5"]);
    expect(q1.choices[1].renderedIsPanelShowing, "item2 panel is not rendered, #1").toBe(false);

    survey.performNext();
    survey.performNext();
    expect(q1.singleInputQuestion.name, "singleInputQuestion, #2").toBe("n2");
    n2.value = "x";
    survey.performNext();
    expect(q1.singleInputQuestion.name, "singleInputQuestion, #3").toBe("n3");
    expect(q1.getSingleInputElementPos(), "pos, #3").toBe(2);
    expect(q1.singleInputLocTitle.renderedHtml, "step title, #3").toBe("item2");
    expect(q1.getRootCss().indexOf("sd-question--single-input") > -1, "nested step root css, #3").toBe(true);
    expect(survey.performNext(), "required n3 blocks, #4").toBe(false);
    expect(n3.errors.length, "n3 errors, #4").toBe(1);
    expect(q1.singleInputQuestion.name, "singleInputQuestion, #4").toBe("n3");
    n3.value = "a";
    survey.performNext();
    expect(q1.singleInputQuestion.name, "singleInputQuestion, #5").toBe("n4");
    survey.performNext();
    expect(q1.singleInputQuestion.name, "singleInputQuestion, #6").toBe("n5");
    expect(q1.getSingleInputElementPos(), "pos, #6").toBe(1);
    survey.performNext();
    expect(survey.currentSingleQuestion.name, "currentSingleQuestion, #7").toBe("q2");
    expect(survey.data, "nested values stay top-level, #7").toEqual({ q1: "item2", n2: "x", n3: "a" });

    survey.performPrevious();
    expect(q1.singleInputQuestion.name, "singleInputQuestion, #8").toBe("n5");
    survey.performPrevious();
    expect(q1.singleInputQuestion.name, "singleInputQuestion, #9").toBe("n4");
    survey.performPrevious();
    survey.performPrevious();
    expect(q1.singleInputQuestion.name, "singleInputQuestion, #10").toBe("n2");
    n2.value = "skip";
    expect(getStepNames(q1), "the second-level panel is hidden, #10").toEqual(["q1", "n1", "n2", "n5"]);
    survey.performNext();
    expect(q1.singleInputQuestion.name, "Next skips the hidden panel, #11").toBe("n5");

    n2.value = "x";
    const n6 = panel2.addNewQuestion("text", "n6");
    expect(n6.parentQuestion, "a question added to the second-level panel later").toBe(q1);
    expect(getStepNames(q1), "steps, #12").toEqual(["q1", "n1", "n2", "n3", "n4", "n6", "n5"]);
    survey.performPrevious();
    expect(q1.singleInputQuestion.name, "singleInputQuestion, #13").toBe("n6");

    q1.value = "item1";
    expect(q1.singleInputQuestion, "deselecting returns to the own step, #14").toBeUndefined();
    expect(getStepNames(q1), "steps, #14").toEqual([]);
  });
  const itemsJSON = {
    type: "matrixdynamic", name: "items", rowCount: 1,
    columns: [
      { name: "sku", cellType: "text", isRequired: true },
      { name: "qty", cellType: "text" }
    ],
    detailPanelMode: "underRow",
    detailElements: [{ type: "text", name: "note", isRequired: true }]
  };
  function getNames(questions: Array<Question>): Array<string> {
    return questions.map(q => q.name);
  }
  test("Dynamic matrix: the navigation check doesn't show errors or expand the detail panel, Bug#11833", () => {
    const survey = new SurveyModel({ questionsOnPageMode: "inputPerPage", elements: [itemsJSON] });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("items");
    survey.data = { items: [{ qty: "2" }] };
    const row = matrix.visibleRows[0];
    const sku = row.cells[0].question;
    expect(sku.errors.length, "sku has no error, #1").toBe(0);
    expect(row.isDetailPanelShowing, "detail panel is collapsed, #1").toBe(false);
    expect(matrix.singleInputQuestion.name, "the respondent stands on sku, #1").toBe("sku");
    expect(getNames(survey.currentSingleQuestion.singleInputBehavior.getSingleInputQuestions()), "the row is still listed, #1").toEqual(["sku", "qty", "note", "items"]);
    expect(sku.errors.length, "sku has no error after navigation, #1").toBe(0);
    expect(row.isDetailPanelShowing, "detail panel is collapsed after navigation, #1").toBe(false);

    survey.data = { items: [{ sku: "A", qty: "2" }] };
    const row2 = matrix.visibleRows[0];
    expect(getNames(matrix.singleInputBehavior.getSingleInputQuestions()), "the row with only the detail question missing is listed, #2").toEqual(["sku", "qty", "note", "items"]);
    expect(row2.detailPanel.getQuestionByName("note").errors.length, "note has no error, #2").toBe(0);
    expect(row2.isDetailPanelShowing, "detail panel is collapsed, #2").toBe(false);
  });
  test("Dynamic matrix: performNext still shows the error on an empty required cell, Bug#11833", () => {
    const survey = new SurveyModel({ questionsOnPageMode: "inputPerPage", elements: [itemsJSON] });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("items");
    survey.data = { items: [{ qty: "2" }] };
    const sku = matrix.visibleRows[0].cells[0].question;
    expect(matrix.singleInputQuestion.name, "the respondent stands on sku").toBe("sku");
    expect(sku.errors.length, "sku has no error before Next").toBe(0);
    expect(survey.performNext(), "can't go next").toBe(false);
    expect(sku.errors.length, "sku has an error after Next").toBe(1);
    expect(sku.errors[0].getText(), "error text").toBe("Response required.");
    expect(matrix.singleInputQuestion.name, "the respondent stays on sku").toBe("sku");
  });
  test("Dynamic matrix inside dynamic panel: the navigation check doesn't show errors, Bug#11833", () => {
    const survey = new SurveyModel({
      questionsOnPageMode: "inputPerPage",
      elements: [{ type: "paneldynamic", name: "orders", panelCount: 1, templateElements: [itemsJSON] }]
    });
    survey.data = { orders: [{ items: [{ qty: "2" }] }] };
    const orders = <QuestionPanelDynamicModel>survey.getQuestionByName("orders");
    const matrix = <QuestionMatrixDynamicModel>orders.panels[0].getQuestionByName("items");
    const row = matrix.visibleRows[0];
    const sku = row.cells[0].question;
    expect(sku.errors.length, "sku has no error, #1").toBe(0);
    sku.singleInputBehavior.focusSingleInput(false);
    expect(orders.singleInputQuestion.name, "the respondent stands in orders[0]").toBe("items");
    expect(matrix.singleInputQuestion.name, "the respondent stands on sku").toBe("sku");
    expect(sku.errors.length, "sku has no error, #2").toBe(0);
    expect(row.isDetailPanelShowing, "detail panel is collapsed").toBe(false);
  });
  test("Dynamic matrix: the navigation check doesn't show errors of async validators, Bug#11833", () => {
    const returnResults = new Array<(res: boolean) => void>();
    function asyncSkuFunc(params: any): any {
      returnResults.push(this.returnResult);
      return false;
    }
    registerFunction({ name: "asyncSkuFunc", func: asyncSkuFunc, isAsync: true, useCache: false });
    const survey = new SurveyModel({
      questionsOnPageMode: "inputPerPage",
      elements: [{
        type: "matrixdynamic", name: "items", rowCount: 1,
        columns: [
          { name: "sku", cellType: "text", validators: [{ type: "expression", expression: "asyncSkuFunc({row.sku})" }] },
          { name: "qty", cellType: "text" }
        ]
      }]
    });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("items");
    survey.data = { items: [{ sku: "A", qty: "2" }] };
    const sku = matrix.visibleRows[0].cells[0].question;
    matrix.singleInputBehavior.getSingleInputQuestions();
    matrix.singleInputBehavior.getSingleInputQuestions();
    expect(returnResults.length > 0, "the async validator is run by the navigation check").toBe(true);
    returnResults.forEach(res => res(false));
    expect(sku.errors.length, "sku has no error nobody asked for").toBe(0);
    FunctionFactory.Instance.unregister("asyncSkuFunc");
  });
  test("Dynamic matrix: the empty summary placeholder doesn't show the matrix toolbar", () => {
    const survey = new SurveyModel({
      questionsOnPageMode: "inputPerPage",
      elements: [
        { type: "matrixdynamic", name: "matrix", rowCount: 0, columns: [{ name: "col1", cellType: "text" }] }
      ]
    });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix");
    const addAction = survey.navigationBar.getActionById("sv-singleinput-add");
    expect(matrix.singleInputSummary.isEmpty(), "the summary is empty, #1").toBe(true);
    expect(matrix.getShowPlaceholderToolbar(), "the placeholder has no toolbar, #1").toBe(false);
    expect(addAction.visible, "the navigation bar shows the Add button, #1").toBe(true);

    addAction.action();
    expect(matrix.singleInputQuestion.name, "a row is added, #2").toBe("col1");
    matrix.removeRow(0);
    expect(matrix.singleInputSummary.isEmpty(), "the summary is empty, #3").toBe(true);
    expect(matrix.getShowPlaceholderToolbar(), "the placeholder has no toolbar, #3").toBe(false);

    survey.questionsOnPageMode = "standard";
    expect(matrix.singleInputSummary, "no summary, #4").toBeFalsy();
    expect(matrix.getShowPlaceholderToolbar(), "the placeholder has the toolbar, #4").toBe(true);
    matrix.allowAddRows = false;
    expect(matrix.getShowPlaceholderToolbar(), "the placeholder has no toolbar if rows can't be added, #5").toBe(false);
  });
  test("Dynamic panel: the empty summary placeholder doesn't show the panel footer toolbar", () => {
    const survey = new SurveyModel({
      questionsOnPageMode: "inputPerPage",
      elements: [
        { type: "paneldynamic", name: "panel", panelCount: 0, templateElements: [{ type: "text", name: "q1" }] }
      ]
    });
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("panel");
    const addAction = survey.navigationBar.getActionById("sv-singleinput-add");
    expect(panel.singleInputSummary.isEmpty(), "the summary is empty, #1").toBe(true);
    expect(panel.getShowPlaceholderToolbar(), "the placeholder has no toolbar, #1").toBe(false);
    expect(addAction.visible, "the navigation bar shows the Add button, #1").toBe(true);

    addAction.action();
    expect(panel.singleInputQuestion.name, "a panel is added, #2").toBe("q1");
    panel.removePanel(0);
    expect(panel.singleInputSummary.isEmpty(), "the summary is empty, #3").toBe(true);
    expect(panel.getShowPlaceholderToolbar(), "the placeholder has no toolbar, #3").toBe(false);

    survey.questionsOnPageMode = "standard";
    expect(panel.singleInputSummary, "no summary, #4").toBeFalsy();
    expect(panel.getShowPlaceholderToolbar(), "the placeholder has the toolbar, #4").toBe(true);
  });
  test("Nested dynamic matrix and panel: the empty summary placeholder doesn't show the toolbar", () => {
    const survey = new SurveyModel({
      questionsOnPageMode: "inputPerPage",
      elements: [
        { type: "paneldynamic", name: "outer", panelCount: 1, templateElements: [
          { type: "text", name: "q1" },
          { type: "matrixdynamic", name: "matrix", rowCount: 0, columns: [{ name: "col1", cellType: "text" }] },
          { type: "paneldynamic", name: "panel", panelCount: 0, templateElements: [{ type: "text", name: "q2" }] }
        ] }
      ]
    });
    const outer = <QuestionPanelDynamicModel>survey.getQuestionByName("outer");
    const matrix = <QuestionMatrixDynamicModel>outer.panels[0].getQuestionByName("matrix");
    const panel = <QuestionPanelDynamicModel>outer.panels[0].getQuestionByName("panel");
    // css classes are calculated on rendering, before moving to the nested questions
    outer.cssClasses;
    survey.performNext();
    expect(outer.singleInputQuestion.name, "the nested matrix is the single input, #1").toBe("matrix");
    expect(matrix.singleInputSummary.isEmpty(), "the matrix summary is empty, #1").toBe(true);
    expect(matrix.getShowPlaceholderToolbar(), "the matrix placeholder has no toolbar, #1").toBe(false);
    survey.performNext();
    expect(outer.singleInputQuestion.name, "the nested panel is the single input, #2").toBe("panel");
    expect(panel.singleInputSummary.isEmpty(), "the panel summary is empty, #2").toBe(true);
    expect(panel.getShowPlaceholderToolbar(), "the panel placeholder has no toolbar, #2").toBe(false);
  });
  function getNestedSummaryJson(): any {
    return {
      questionsOnPageMode: "inputPerPage",
      elements: [
        { type: "paneldynamic", name: "outer", panelCount: 1, templateElements: [
          { type: "text", name: "q1" },
          { type: "matrixdynamic", name: "matrix", rowCount: 0, columns: [{ name: "col1", cellType: "text" }] },
          { type: "paneldynamic", name: "panel", panelCount: 0, templateElements: [{ type: "text", name: "q2" }] }
        ] }
      ]
    };
  }
  test("Nested dynamic matrix and panel: the summary step is reached while the outer css is not calculated, Issue#11818", () => {
    const survey = new SurveyModel(getNestedSummaryJson());
    survey.data = { outer: [{ q1: "a", matrix: [{ col1: "A-1" }, { col1: "A-2" }], panel: [{ q2: "b" }] }] };
    const outer = <QuestionPanelDynamicModel>survey.getQuestionByName("outer");
    const matrix = <QuestionMatrixDynamicModel>outer.panels[0].getQuestionByName("matrix");
    const panel = <QuestionPanelDynamicModel>outer.panels[0].getQuestionByName("panel");
    survey.currentSingleQuestion = outer;
    [{ q: <Question>matrix, count: 2 }, { q: <Question>panel, count: 1 }].forEach(({ q, count }) => {
      outer.singleInputBehavior.setSingleInputQuestion(q);
      q.singleInputBehavior.setSingleInputQuestion(q);
      // The step is reached before anything is rendered: no summary and no outer css yet.
      q.singleInputBehavior.resetSingleInputSummary();
      outer["clearCssClasses"]();
      expect(!!outer.getPropertyValue("cssClassesValue"), q.name + ": the outer css is not calculated").toBe(false);
      expect(q.singleInputSummary.items.length, q.name + ": the summary lists the entries").toBe(count);
      expect(q.singleInputQuestion?.name, q.name + ": the container stands on its summary step").toBe(q.name);
    });
  });
  test("A stored self that cannot show a summary renders the question itself, Issue#11818", () => {
    const survey = new SurveyModel({
      questionsOnPageMode: "inputPerPage",
      elements: [
        { type: "text", name: "q0" },
        { type: "paneldynamic", name: "panel", panelCount: 1, templateElements: [{ type: "text", name: "q1" }] },
        { type: "matrixdropdown", name: "matrix", rows: ["r1"], columns: [{ name: "col1", cellType: "text" }] }
      ]
    });
    // The host turns the mode off for the panel, so it has no summary step to show.
    survey.onCheckSingleInputPerPageMode.add((_, options) => {
      if (options.question.name === "panel") options.enabled = false;
    });
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("panel");
    const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("matrix");
    [<Question>panel, <Question>matrix].forEach(q => {
      survey.currentSingleQuestion = q;
      q.singleInputBehavior.setSingleInputQuestion(q);
      expect(q.singleInputQuestion === undefined, q.name + ": singleInputQuestion is undefined").toBe(true);
      expect(q.getRootCss().indexOf(q.cssRoot) > -1, q.name + ": css root is cssRoot").toBe(true);
      expect(q.getRootCss().indexOf(q.cssClasses.rootSingleInput) < 0, q.name + ": no rootSingleInput").toBe(true);
    });
  });
  test("A nested dynamic panel and matrix keep their summary step before the summary is built, Issue#11818", () => {
    const survey = new SurveyModel(getNestedSummaryJson());
    survey.data = { outer: [{ q1: "a", matrix: [{ col1: "A-1" }], panel: [{ q2: "b" }] }] };
    const outer = <QuestionPanelDynamicModel>survey.getQuestionByName("outer");
    const matrix = <QuestionMatrixDynamicModel>outer.panels[0].getQuestionByName("matrix");
    const panel = <QuestionPanelDynamicModel>outer.panels[0].getQuestionByName("panel");
    outer.cssClasses;
    survey.currentSingleQuestion = outer;
    [<Question>matrix, <Question>panel].forEach(q => {
      outer.singleInputBehavior.setSingleInputQuestion(q);
      q.singleInputBehavior.setSingleInputQuestion(q);
      q.singleInputBehavior.resetSingleInputSummary();
      expect(!!q.getPropertyValue("singleInputSummary"), q.name + ": the summary is not built yet").toBe(false);
      expect(q.singleInputQuestion?.name, q.name + ": singleInputQuestion is the container").toBe(q.name);
      expect(q.getRootCss().indexOf(q.cssClasses.rootSingleInput) > -1, q.name + ": css root is rootSingleInput").toBe(true);
      expect(q.singleInputSummary.items.length, q.name + ": the summary is then built").toBe(1);
    });
  });
  function createPagedContainersSurvey(): SurveyModel {
    const fiveRows = [1, 2, 3, 4, 5].map(i => ({ a: "r" + i }));
    const fivePanels = [1, 2, 3, 4, 5].map(i => ({ t: "p" + i }));
    const survey = new SurveyModel({
      questionsOnPageMode: "inputPerPage",
      showPreviewBeforeComplete: "showAllQuestions",
      elements: [
        { type: "text", name: "q0" },
        { type: "matrixdynamic", name: "md", pageSize: 2, columns: [{ name: "a", cellType: "text" }] },
        { type: "paneldynamic", name: "pd", pageSize: 2, templateElements: [{ type: "text", name: "t" }] },
        { type: "paneldynamic", name: "outer", templateElements: [
          { type: "matrixdynamic", name: "md2", pageSize: 2, columns: [{ name: "a", cellType: "text" }] },
          { type: "paneldynamic", name: "pd2", pageSize: 2, templateElements: [{ type: "text", name: "t" }] }
        ] }
      ]
    });
    survey.data = { md: fiveRows, pd: fivePanels, outer: [{ md2: fiveRows, pd2: fivePanels }] };
    return survey;
  }
  // The visible entries of md, pd and of the copies nested in the outer panel: [md, pd, md2, pd2].
  function getPagedContainerCounts(survey: SurveyModel): Array<number> {
    const outerPanel = (<QuestionPanelDynamicModel>survey.getQuestionByName("outer")).panels[0];
    return [
      (<QuestionMatrixDynamicModel>survey.getQuestionByName("md")).visibleRows.length,
      (<QuestionPanelDynamicModel>survey.getQuestionByName("pd")).visiblePanels.length,
      (<QuestionMatrixDynamicModel>outerPanel.getQuestionByName("md2")).visibleRows.length,
      (<QuestionPanelDynamicModel>outerPanel.getQuestionByName("pd2")).visiblePanels.length
    ];
  }
  test("Single-input mode: a dynamic matrix and panel that are not current list every entry, Issue#11818", () => {
    const survey = createPagedContainersSurvey();
    expect(survey.currentSingleQuestion.name, "the text question is current").toBe("q0");
    expect(getPagedContainerCounts(survey), "[md, pd, md2, pd2]").toEqual([5, 5, 5, 5]);
  });
  test("Single-input mode: paging follows a questionsOnPageMode change, Issue#11818", () => {
    const survey = createPagedContainersSurvey();
    expect(getPagedContainerCounts(survey), "inputPerPage, #1").toEqual([5, 5, 5, 5]);
    survey.questionsOnPageMode = "standard";
    expect(getPagedContainerCounts(survey), "standard pages, #2").toEqual([2, 2, 2, 2]);
    survey.questionsOnPageMode = "inputPerPage";
    expect(survey.currentSingleQuestion.name, "the text question is current, #3").toBe("q0");
    expect(getPagedContainerCounts(survey), "inputPerPage again, #3").toEqual([5, 5, 5, 5]);
  });
  test("Single-input mode: the preview pages, Issue#11818", () => {
    const survey = createPagedContainersSurvey();
    expect(survey.currentSingleQuestion.name, "the text question is current, #1").toBe("q0");
    survey.showPreview();
    expect(survey.state, "the preview is shown, #2").toBe("preview");
    expect(getPagedContainerCounts(survey), "the preview pages, #2").toEqual([2, 2, 2, 2]);
  });
  test("Single-input mode: leaving the preview lists every entry again, Issue#11818", () => {
    const survey = createPagedContainersSurvey();
    survey.showPreview();
    expect(survey.state, "the preview is shown, #1").toBe("preview");
    survey.cancelPreview();
    expect(survey.state, "the preview is closed, #2").toBe("running");
    expect(survey.currentSingleQuestion.name, "the text question is current again, #2").toBe("q0");
    expect(getPagedContainerCounts(survey), "every entry, #2").toEqual([5, 5, 5, 5]);
  });
  test("singleInput and single matrix: rows and columns shown by rowsVisibleIf / columnsVisibleIf, Issue#11818", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "checkbox", name: "q1", choices: ["a", "b", "c"] },
        { type: "checkbox", name: "q2", choices: ["x", "y", "z"], defaultValue: ["x", "y"] },
        { type: "matrix", name: "matrix1", rows: ["a", "b", "c"], columns: ["x", "y", "z"],
          rowsVisibleIf: "{q1} contains {item}", columnsVisibleIf: "{q2} contains {item}" }
      ],
      questionsOnPageMode: "inputPerPage"
    });
    const matrix1 = survey.getQuestionByName("matrix1");
    survey.currentSingleQuestion = matrix1;
    expect(matrix1.singleInputQuestion, "no row is visible, #1").toBeFalsy();
    survey.getQuestionByName("q1").value = ["a", "b"];
    expect(matrix1.singleInputQuestion?.name, "the first revealed row, #2").toBe("a");
    expect(matrix1.singleInputQuestion.choices.map(c => c.value), "visible columns, #2").toEqual(["x", "y"]);
    survey.getQuestionByName("q2").value = ["y", "z"];
    expect(matrix1.singleInputQuestion.choices.map(c => c.value), "visible columns, #3").toEqual(["y", "z"]);
    matrix1.singleInputQuestion.value = "z";
    survey.performNext();
    expect(matrix1.singleInputQuestion.name, "the second revealed row, #4").toBe("b");
    expect(matrix1.value, "matrix1.value").toEqual({ a: "z" });
  });
  describe("Bug#12514: a nested dynamic question walks the panels or rows it gets after load", () => {
    const innerPanel = (json: any = {}): any => ({ type: "paneldynamic", name: "inner", templateElements: [{ type: "text", name: "r" }], ...json });
    const innerMatrix = { type: "matrixdynamic", name: "inner", rowCount: 0, columns: [{ cellType: "text", name: "r" }] };
    const createSurvey = (inner: any, outerPanelCount: number = 1): SurveyModel => new SurveyModel({
      questionsOnPageMode: "inputPerPage",
      elements: [
        { type: "paneldynamic", name: "outer", panelCount: outerPanelCount, templateElements: [{ type: "text", name: "a" }, inner] },
        { type: "text", name: "last" }
      ]
    });
    const getChain = (root: Question): string => {
      const chain = [root.name];
      let q: Question = root;
      let input = q.singleInputQuestion;
      while(!!input && input !== q) {
        chain.push(input.name);
        q = input;
        input = q.singleInputQuestion;
      }
      return chain.join(">");
    };
    const walk = (survey: SurveyModel, root: Question): string => {
      const steps: Array<string> = [];
      for (let i = 0; i < 10 && survey.currentSingleQuestion === root; i++) {
        steps.push(getChain(root));
        survey.performNext();
      }
      return steps.join(" | ");
    };
    // Goes Next `forward` times, then Prev `back` times, and lists the steps shown on the way back.
    const walkBack = (survey: SurveyModel, root: Question, forward: number, back: number): string => {
      for (let i = 0; i < forward; i++) survey.performNext();
      const steps: Array<string> = [getChain(root)];
      for (let i = 0; i < back; i++) {
        survey.performPrevious();
        steps.push(getChain(root));
      }
      return steps.join(" | ");
    };
    const getInner = (survey: SurveyModel, panelIndex: number = 0): any =>
      (<QuestionPanelDynamicModel>survey.getQuestionByName("outer")).panels[panelIndex].getQuestionByName("inner");
    const expectedWalk = "outer>a | outer>inner>r | outer>inner>r | outer>inner | outer";

    test("panelCount, value and survey.data set after load", () => {
      let survey = createSurvey(innerPanel({ panelCount: 2 }));
      const outer = survey.getQuestionByName("outer");
      const stepCount = outer.getProgressStepCount();
      expect(walk(survey, outer), "panelCount in JSON").toBe(expectedWalk);

      survey = createSurvey(innerPanel());
      getInner(survey).panelCount = 2;
      expect(survey.getQuestionByName("outer").getProgressStepCount(), "progress step count").toBe(stepCount);
      expect(walk(survey, survey.getQuestionByName("outer")), "panelCount after load").toBe(expectedWalk);

      survey = createSurvey(innerPanel());
      getInner(survey).value = [{}, {}];
      expect(walk(survey, survey.getQuestionByName("outer")), "value after load").toBe(expectedWalk);

      survey = createSurvey(innerPanel());
      survey.data = { outer: [{ inner: [{}, {}] }] };
      expect(walk(survey, survey.getQuestionByName("outer")), "survey.data after load").toBe(expectedWalk);
    });
    test("matrixdynamic rowCount set after load", () => {
      const survey = createSurvey(innerMatrix);
      getInner(survey).rowCount = 2;
      expect(walk(survey, survey.getQuestionByName("outer"))).toBe(expectedWalk);
    });
    test("only the inner question of the second outer panel gets panels", () => {
      const survey = createSurvey(innerPanel(), 2);
      getInner(survey, 1).panelCount = 2;
      expect(walk(survey, survey.getQuestionByName("outer"))).toBe("outer>a | outer>inner | " + expectedWalk);
    });
    test("an early read of hasTitle and singleInputQuestion does not store the step", () => {
      const survey = createSurvey(innerPanel());
      const inner = getInner(survey);
      expect(inner.hasTitle, "hasTitle").toBe(true);
      expect(inner.singleInputQuestion, "inner is not on the current chain yet").toBeUndefined();
      inner.panelCount = 2;
      expect(walk(survey, survey.getQuestionByName("outer"))).toBe(expectedWalk);
    });
    test("Prev walks back as for panels created on load", () => {
      let survey = createSurvey(innerPanel({ panelCount: 2 }));
      const expectedInner = walkBack(survey, survey.getQuestionByName("outer"), 3, 3);
      survey = createSurvey(innerPanel({ panelCount: 2 }));
      const expectedSummary = walkBack(survey, survey.getQuestionByName("outer"), 4, 2);

      survey = createSurvey(innerPanel());
      getInner(survey).panelCount = 2;
      expect(walkBack(survey, survey.getQuestionByName("outer"), 3, 3), "from inner's summary").toBe(expectedInner);
      survey = createSurvey(innerPanel());
      getInner(survey).panelCount = 2;
      expect(walkBack(survey, survey.getQuestionByName("outer"), 4, 2), "from outer's summary").toBe(expectedSummary);
    });
    test("guards: one panel added, no panels, a top-level dynamic panel", () => {
      let survey = createSurvey(innerPanel());
      getInner(survey).panelCount = 1;
      expect(walk(survey, survey.getQuestionByName("outer")), "one panel").toBe("outer>a | outer>inner>r | outer>inner | outer");

      survey = createSurvey(innerPanel());
      expect(walk(survey, survey.getQuestionByName("outer")), "no panels").toBe("outer>a | outer>inner | outer");

      survey = new SurveyModel({ questionsOnPageMode: "inputPerPage", elements: [{ type: "text", name: "first" }, innerPanel(), { type: "text", name: "last" }] });
      const top = survey.getQuestionByName("inner");
      top.panelCount = 2;
      survey.performNext();
      expect(walk(survey, top), "top-level").toBe("inner>r | inner>r | inner");
    });
  });
});
