import { SurveyModel } from "../src/survey";
import { Serializer } from "../src/jsonobject";
import { ProgressButtons, PreviewNavigationStep } from "../src/progress-buttons";
import { createTOCListModel, TOCModel } from "../src/surveyToc";
import { SurveyElement } from "../src/survey-element";
import { FunctionFactory } from "../src/functionsfactory";

import { describe, test, expect } from "vitest";

function createJson(extra: any = {}): any {
  return Object.assign({
    showPreviewBeforeComplete: true,
    showPreviewInNavigation: true,
    pages: [
      { name: "page1", elements: [{ type: "text", name: "q1" }] },
      { name: "page2", elements: [{ type: "text", name: "q2" }] },
      { name: "page3", elements: [{ type: "text", name: "q3" }] }
    ]
  }, extra);
}

describe("Preview in navigation", () => {
  test("showPreviewInNavigation is off by default", () => {
    const survey = new SurveyModel({ showPreviewBeforeComplete: true, elements: [{ type: "text", name: "q1" }] });
    expect(survey.showPreviewInNavigation, "default value").toBeFalsy();
    expect(survey.isPreviewInNavigation, "inactive by default").toBe(false);
  });
  test("isPreviewInNavigation requires showPreviewBeforeComplete, edit mode, and no design mode", () => {
    const survey = new SurveyModel(createJson());
    expect(survey.isPreviewInNavigation, "both flags").toBe(true);
    survey.showPreviewBeforeComplete = false;
    expect(survey.isPreviewInNavigation, "no preview").toBe(false);
    survey.showPreviewBeforeComplete = true;
    survey.readOnly = true;
    expect(survey.isPreviewInNavigation, "read-only").toBe(false);
    survey.readOnly = false;
    expect(survey.isPreviewInNavigation, "editable again").toBe(true);
    const designSurvey = new SurveyModel();
    designSurvey.setDesignMode(true);
    designSurvey.fromJSON(createJson());
    expect(designSurvey.isPreviewInNavigation, "design mode").toBe(false);
  });
  test("previewNavigationTitle comes from the localization strings", () => {
    const survey = new SurveyModel(createJson());
    expect(survey.locPreviewNavigationTitle.renderedHtml, "default caption").toBe("Preview");
    expect(survey.toJSON().previewNavigationTitle, "default is not serialized").toBeUndefined();
    survey.previewText = "Check answers";
    expect(survey.locPreviewNavigationTitle.renderedHtml, "does not depend on previewText").toBe("Preview");
    survey.previewNavigationTitle = "Summary";
    expect(survey.locPreviewNavigationTitle.renderedHtml, "custom title").toBe("Summary");
    expect(survey.toJSON().previewNavigationTitle, "custom title is serialized").toBe("Summary");
  });
  test("previewNavigationTitle is localizable", () => {
    const survey = new SurveyModel(createJson({ previewNavigationTitle: { default: "Summary", de: "Zusammenfassung" } }));
    expect(survey.locPreviewNavigationTitle.renderedHtml, "default locale").toBe("Summary");
    survey.locale = "de";
    expect(survey.locPreviewNavigationTitle.renderedHtml, "de locale").toBe("Zusammenfassung");
    survey.locale = "";
  });
  test("The preview step shows the default title when previewNavigationTitle is empty, Bug#12625", () => {
    const survey = new SurveyModel(createJson({ previewNavigationTitle: "", showTOC: true }));
    const getTOCTitle = () => {
      const actions = createTOCListModel(survey).actions;
      return actions[actions.length - 1].locTitle.renderedHtml;
    };
    const getProgressTitle = () => {
      const items = new ProgressButtons(survey).items;
      return items[items.length - 1].renderedNavigationTitle;
    };
    expect(getTOCTitle(), "TOC, empty title in JSON").toBe("Preview");
    expect(getProgressTitle(), "progress bar, empty title in JSON").toBe("Preview");
    survey.previewNavigationTitle = "Summary";
    expect(getTOCTitle(), "TOC, custom title").toBe("Summary");
    survey.previewNavigationTitle = "";
    expect(getTOCTitle(), "TOC, cleared title").toBe("Preview");
    expect(getProgressTitle(), "progress bar, cleared title").toBe("Preview");
    expect(survey.toJSON().previewNavigationTitle, "a cleared title is not serialized").toBeUndefined();
  });
  test("serialization and property visibility", () => {
    const survey = new SurveyModel(createJson({ previewNavigationTitle: "Summary" }));
    const json = survey.toJSON();
    expect(json.showPreviewInNavigation, "flag is serialized").toBe(true);
    expect(json.previewNavigationTitle, "title is serialized").toBe("Summary");
    expect(new SurveyModel({}).toJSON().showPreviewInNavigation, "default is not serialized").toBeUndefined();

    const flagProp = Serializer.findProperty("survey", "showPreviewInNavigation");
    const titleProp = Serializer.findProperty("survey", "previewNavigationTitle");
    const noPreview = new SurveyModel({});
    expect(flagProp.isVisible("", noPreview), "flag hidden without preview").toBe(false);
    expect(titleProp.isVisible("", noPreview), "title hidden without preview").toBe(false);
    const withPreview = new SurveyModel({ showPreviewBeforeComplete: true });
    expect(flagProp.isVisible("", withPreview), "flag visible with preview").toBe(true);
    expect(titleProp.isVisible("", withPreview), "title hidden while the flag is off").toBe(false);
    withPreview.showPreviewInNavigation = true;
    expect(titleProp.isVisible("", withPreview), "title visible with the flag").toBe(true);
  });
  test("navigationPages returns real visible pages during preview", () => {
    const json = createJson();
    json.pages.push({ name: "page4", elements: [{ type: "text", name: "q4" }] });
    const survey = new SurveyModel(json);
    survey.getPageByName("page3").visible = false;
    expect(survey.navigationPages.map(p => p.name), "running").toEqual(["page1", "page2", "page4"]);
    survey.showPreview();
    expect(survey.state, "preview is shown").toBe("preview");
    expect(survey.navigationPages.map(p => p.name), "preview").toEqual(["page1", "page2", "page4"]);

    const withStart = new SurveyModel(createJson({ firstPageIsStartPage: true }));
    expect(withStart.navigationPages.map(p => p.name), "start page is excluded").toEqual(["page2", "page3"]);
  });
  test("showPreviewFromNavigation validates the current and the following pages", () => {
    const json = createJson();
    json.pages[0].elements[0].isRequired = true;
    json.pages[2].elements[0].isRequired = true;
    const survey = new SurveyModel(json);
    expect(survey.showPreviewFromNavigation(), "current page has an error").toBe(false);
    expect(survey.state).toBe("running");
    expect(survey.currentPage.name, "stays on the current page").toBe("page1");
    survey.setValue("q1", "a");
    expect(survey.showPreviewFromNavigation(), "page3 has an error").toBe(false);
    expect(survey.state).toBe("running");
    expect(survey.currentPage.name, "moves to the page with an error").toBe("page3");
    survey.setValue("q3", "c");
    survey.currentPage = survey.pages[0];
    expect(survey.showPreviewFromNavigation(), "no errors").toBe(true);
    expect(survey.state).toBe("preview");
  });
  test("showPreviewFromNavigation does not validate with checkErrorsMode onComplete", () => {
    const json = createJson({ checkErrorsMode: "onComplete" });
    json.pages[2].elements[0].isRequired = true;
    const survey = new SurveyModel(json);
    expect(survey.showPreviewFromNavigation(), "no validation").toBe(true);
    expect(survey.state).toBe("preview");
    survey.tryComplete();
    expect(survey.state, "errors are shown on complete").toBe("running");
    expect(survey.currentPage.name).toBe("page3");
  });
  test("showPreviewFromNavigation respects onShowingPreview", () => {
    const survey = new SurveyModel(createJson());
    survey.onShowingPreview.add((_, options) => { options.allow = false; });
    expect(survey.showPreviewFromNavigation()).toBe(false);
    expect(survey.state).toBe("running");
  });
  test("showPreviewFromNavigation waits for async validators", () => {
    let returnResult: (res: any) => void;
    function asyncPreviewFunc(params: any): any {
      returnResult = this.returnResult;
      return false;
    }
    FunctionFactory.Instance.register("asyncPreviewFunc", asyncPreviewFunc, true);
    try {
      const createSurvey = (q3Value: string): SurveyModel => {
        const json = createJson();
        json.pages[2].elements[0].validators = [{ type: "expression", expression: "asyncPreviewFunc({q3})" }];
        const res = new SurveyModel(json);
        res.setValue("q3", q3Value);
        return res;
      };
      let survey = createSurvey("c");
      expect(survey.showPreviewFromNavigation(), "validation is pending").toBe(false);
      expect(survey.state).toBe("running");
      returnResult(true);
      expect(survey.state, "async validator passes").toBe("preview");

      survey = createSurvey("d"); // async results are cached by parameters
      survey.showPreviewFromNavigation();
      returnResult(false);
      expect(survey.state, "async validator fails").toBe("running");
      expect(survey.currentPage.name, "moves to the page with an error").toBe("page3");
    } finally {
      FunctionFactory.Instance.unregister("asyncPreviewFunc");
    }
  });
  test("single-page mode has the preview step in the TOC, not in the progress bar", () => {
    const survey = new SurveyModel(createJson({ questionsOnPageMode: "singlePage", showTOC: true, showProgressBar: true, progressBarType: "pages", headerView: "basic" }));
    expect(survey.isPreviewInNavigation).toBe(true);
    const progress = new ProgressButtons(survey);
    const toc = createTOCListModel(survey);
    expect(progress.items.map((p: any) => p.name), "progress bar").toEqual(["page1", "page2", "page3"]);
    expect(toc.visibleItems.map(i => i.id), "TOC").toEqual(["page1", "page2", "page3", TOCModel.PreviewItemId]);
    const hasProgress = () => ["header", "contentTop", "center"].some(c => survey.getContainerContent(c as any).some(el => el.id === "progress-buttons"));
    const hasToc = () => survey.getContainerContent("left").some(el => el.id === "toc-navigation");
    expect(hasToc(), "TOC in single-page mode").toBe(true);
    toc.visibleItems.filter(i => i.id === TOCModel.PreviewItemId)[0].action();
    expect(survey.state, "the TOC item opens the preview").toBe("preview");
    expect(hasProgress(), "no progress bar in preview").toBe(false);
    expect(hasToc(), "TOC in preview").toBe(true);
    expect(toc.selectedItem.id, "the preview item is selected").toBe(TOCModel.PreviewItemId);
    expect(survey.isShowPrevButton, "Previous returns to the form").toBe(true);
    survey.performPrevious();
    expect(survey.state, "Previous leaves preview").toBe("running");
    expect(survey.activePage.name, "back to the single page").toBe("single-page");
    survey.questionsOnPageMode = "standard";
    expect(progress.items.length, "progress bar: standard mode").toBe(4);
    expect(toc.visibleItems.length, "TOC: standard mode").toBe(4);
    survey.questionsOnPageMode = "singlePage";
    expect(progress.items.length, "progress bar: single-page mode again").toBe(3);
    expect(toc.visibleItems.length, "TOC: single-page mode again").toBe(4);
  });
  test("single-page mode: a TOC page item leaves preview and focuses that page once it is rendered", () => {
    const focusedIds: Array<string> = [];
    const oldFunc = SurveyElement.FocusElement;
    SurveyElement.FocusElement = (elId: string): boolean => { focusedIds.push(elId); return true; };
    try {
      const survey = new SurveyModel(createJson({ questionsOnPageMode: "singlePage", showTOC: true }));
      const toc = createTOCListModel(survey);
      survey.showPreviewFromNavigation();
      expect(survey.state).toBe("preview");
      toc.visibleItems.filter(i => i.id === "page2")[0].action();
      expect(survey.state, "leaves preview").toBe("running");
      expect(survey.activePage.name, "back to the single page").toBe("single-page");
      expect(focusedIds, "nothing is focused before the page is rendered").toEqual([]);
      survey.afterRenderPage(<HTMLElement>{});
      expect(focusedIds, "the first question of page2 is focused").toEqual([survey.getQuestionByName("q2").inputId]);
    } finally {
      SurveyElement.FocusElement = oldFunc;
    }
  });
  test("single-page mode: leaving preview for a page does not affect a later switch to standard mode", () => {
    const getPageAfterSwitch = (clickPage: boolean): string => {
      const survey = new SurveyModel(createJson({ questionsOnPageMode: "singlePage" }));
      survey.showPreviewFromNavigation();
      if (clickPage) {
        survey.tryNavigateToPage(survey.pages[0]);
      } else {
        survey.cancelPreview();
      }
      survey.questionsOnPageMode = "standard";
      return survey.currentPage.name;
    };
    expect(getPageAfterSwitch(true), "same page as after a plain cancel").toBe(getPageAfterSwitch(false));
  });
  test("showPreviewFromNavigation does nothing when the feature is inactive", () => {
    const survey = new SurveyModel(createJson({ showPreviewInNavigation: false }));
    expect(survey.showPreviewFromNavigation()).toBe(false);
    expect(survey.state).toBe("running");
  });
  test("tryNavigateToPage leaves preview and opens the page", () => {
    const survey = new SurveyModel(createJson());
    survey.currentPage = survey.pages[2];
    survey.showPreview();
    expect(survey.tryNavigateToPage(survey.pages[1])).toBe(true);
    expect(survey.state).toBe("running");
    expect(survey.currentPage.name).toBe("page2");
  });
  test("tryNavigateToPage keeps preview when the feature is off", () => {
    const survey = new SurveyModel(createJson({ showPreviewInNavigation: false }));
    survey.currentPage = survey.pages[2];
    survey.showPreview();
    expect(survey.tryNavigateToPage(survey.pages[1])).toBe(false);
    expect(survey.state).toBe("preview");
  });
  test("Previous button in preview", () => {
    const survey = new SurveyModel(createJson());
    survey.currentPage = survey.pages[2];
    survey.showPreview();
    expect(survey.isShowPrevButton, "visible in preview").toBe(true);
    survey.showPrevButton = false;
    expect(survey.isShowPrevButton, "showPrevButton: false").toBe(false);
    survey.showPrevButton = true;
    expect(survey.isShowPrevButton, "showPrevButton: true").toBe(true);
    survey.showPreviewInNavigation = false;
    expect(survey.isShowPrevButton, "feature is off").toBe(false);
    survey.showPreviewInNavigation = true;
    expect(survey.performPrevious()).toBe(true);
    expect(survey.state).toBe("running");
    expect(survey.currentPage.name, "returns to the last page").toBe("page3");
  });
  test("wasPreviewShown", () => {
    const survey = new SurveyModel(createJson());
    expect(survey.wasPreviewShown).toBe(false);
    survey.showPreview();
    expect(survey.wasPreviewShown).toBe(true);
    survey.cancelPreview();
    expect(survey.wasPreviewShown, "stays true after cancelPreview").toBe(true);
    survey.clear();
    expect(survey.wasPreviewShown, "clear resets it").toBe(false);
  });
  test("ProgressButtons: passed state of the preview step after clear", () => {
    const survey = new SurveyModel(createJson());
    const progress = new ProgressButtons(survey);
    survey.setValue("q1", "a");
    survey.nextPage();
    survey.setValue("q2", "b");
    survey.nextPage();
    survey.setValue("q3", "c");
    survey.showPreview();
    survey.doComplete();
    survey.clear(false);
    survey.nextPage();
    survey.nextPage();
    expect(progress.isListElementPassed(3), "preview is not shown after clear").toBe(false);
  });
  test("progress bar is visible in preview for the pages type only", () => {
    const survey = new SurveyModel(createJson({ showProgressBar: true, progressBarType: "pages", previewMode: "allQuestions" }));
    survey.showPreview();
    expect(survey.isShowProgressBarOnTop, "pages").toBe(true);
    survey.progressBarType = "questions";
    expect(survey.isShowProgressBarOnTop, "questions").toBe(false);
    survey.progressBarType = "pages";
    survey.showPreviewInNavigation = false;
    expect(survey.isShowProgressBarOnTop, "feature is off").toBe(false);
  });
  test("progress bar layout element is available in preview", () => {
    const survey = new SurveyModel(createJson({ showProgressBar: true, progressBarType: "pages", headerView: "basic" }));
    const hasProgress = () => ["header", "contentTop", "center"].some(c => survey.getContainerContent(c as any).some(el => el.id === "progress-buttons"));
    expect(hasProgress(), "running").toBe(true);
    survey.showPreview();
    expect(hasProgress(), "preview").toBe(true);
    survey.showPreviewInNavigation = false;
    expect(hasProgress(), "feature is off").toBe(false);
  });
  test("advanced header is visible in preview when the feature is active", () => {
    const survey = new SurveyModel(createJson({ title: "Survey title", headerView: "advanced", showTOC: true }));
    const hasHeader = () => survey.getContainerContent("contentTop").some(el => el.id === "advanced-header");
    expect(hasHeader(), "running").toBe(true);
    survey.showPreview();
    expect(hasHeader(), "preview").toBe(true);
    survey.showPreviewInNavigation = false;
    expect(hasHeader(), "feature is off").toBe(false);
  });
  test("ProgressButtons.items: no preview step when the feature is off", () => {
    const survey = new SurveyModel(createJson({ showPreviewInNavigation: false }));
    const progress = new ProgressButtons(survey);
    expect(progress.items.map((p: any) => p.name)).toEqual(["page1", "page2", "page3"]);
    survey.currentPage = survey.pages[2];
    survey.showPreview();
    expect(progress.items.map((p: any) => p.name), "preview").toEqual(["page1", "page2", "page3"]);
    survey.cancelPreview();
    expect(progress.items.map((p: any) => p.name), "after preview").toEqual(["page1", "page2", "page3"]);
    expect(progress.items.every((p: any) => !p.isDisposed), "no disposed container").toBe(true);
  });
  test("ProgressButtons.items: preview step is the last item", () => {
    const survey = new SurveyModel(createJson({ previewNavigationTitle: "Summary", progressBarShowPageNumbers: true }));
    const progress = new ProgressButtons(survey);
    expect(progress.items.length).toBe(4);
    const step = progress.items[3] as PreviewNavigationStep;
    expect(step instanceof PreviewNavigationStep).toBe(true);
    expect(step.locNavigationTitle.renderedHtml).toBe("Summary");
    expect(step.renderedNavigationTitle).toBe("Summary");
    expect(step.navigationDescription).toBe("");
    expect(progress.getItemNumber(step)).toBe("4");
    expect(progress.getButtonAriaLabel(step)).toBe("Summary");
    survey.showPreviewInNavigation = false;
    expect(progress.items.length, "step is removed when the flag is off").toBe(3);
    survey.showPreviewInNavigation = true;
    survey.pages[1].visible = false;
    expect(progress.items.length, "hidden page is excluded").toBe(3);
    expect(progress.getItemNumber(step), "number follows visible pages").toBe("3");
  });
  test("ProgressButtons: preview step is current during preview", () => {
    const survey = new SurveyModel(createJson());
    const progress = new ProgressButtons(survey);
    const css = survey.css;
    expect(progress.isPageSelected(3), "not selected before preview").toBe(false);
    survey.currentPage = survey.pages[2];
    survey.showPreview();
    expect(progress.items.length, "items are kept during preview").toBe(4);
    expect(progress.isPageSelected(3), "selected in preview").toBe(true);
    expect(progress.isPageSelected(2), "last page is not selected").toBe(false);
    expect(progress.getTabIndex(3)).toBe(0);
    expect(progress.getListElementCss(3)).toContain(css.progressButtonsListElementCurrent);
    expect(progress.getListElementCss(2)).not.toContain(css.progressButtonsListElementCurrent);
    survey.cancelPreview();
    expect(progress.isPageSelected(2), "last page is selected again").toBe(true);
  });
  test("ProgressButtons: passed state of the preview step", () => {
    const json = createJson();
    json.pages[1].elements[0].isRequired = true;
    const survey = new SurveyModel(json);
    const progress = new ProgressButtons(survey);
    survey.setValue("q1", "a");
    survey.nextPage();
    survey.setValue("q2", "b");
    survey.nextPage();
    survey.setValue("q3", "c");
    expect(progress.isListElementPassed(3), "preview was not shown").toBe(false);
    survey.showPreview();
    survey.cancelPreview();
    expect(progress.isListElementPassed(3), "preview was shown, all pages passed").toBe(true);
    survey.clearValue("q2");
    expect(progress.isListElementPassed(3), "a required answer is cleared").toBe(false);
  });
  test("ProgressButtons: click on the preview step and on a page", () => {
    const survey = new SurveyModel(createJson());
    const progress = new ProgressButtons(survey);
    progress.clickListElement(progress.items[3] as PreviewNavigationStep);
    expect(survey.state, "preview step opens preview").toBe("preview");
    progress.clickListElement(survey.pages[0]);
    expect(survey.state, "page step leaves preview").toBe("running");
    expect(survey.currentPage.name).toBe("page1");
    progress.clickListElement(3);
    expect(survey.state, "preview step by index").toBe("preview");
  });
  test("ProgressButtons: preview step is clickable only from the last page with server validation", () => {
    const survey = new SurveyModel(createJson());
    survey.onServerValidateQuestions.add((_: any, options: any) => options.complete());
    const progress = new ProgressButtons(survey);
    expect(progress.isListElementClickable(3), "first page").toBe(false);
    survey.currentPage = survey.pages[2];
    expect(progress.isListElementClickable(3), "last page").toBe(true);
  });
  test("read-only survey has no preview step", () => {
    const survey = new SurveyModel(createJson({ readOnly: true, showTOC: true }));
    const progress = new ProgressButtons(survey);
    expect(progress.items.length).toBe(3);
    const toc = createTOCListModel(survey);
    expect(toc.visibleItems.map(i => i.id)).toEqual(["page1", "page2", "page3"]);
  });
  test("TOC: no preview item when the feature is off", () => {
    const survey = new SurveyModel(createJson({ showPreviewInNavigation: false }));
    const toc = createTOCListModel(survey);
    expect(toc.visibleItems.map(i => i.id)).toEqual(["page1", "page2", "page3"]);
  });
  test("TOC: preview item is the last item", () => {
    const survey = new SurveyModel(createJson({ previewNavigationTitle: "Summary" }));
    const toc = createTOCListModel(survey);
    expect(toc.visibleItems.map(i => i.id)).toEqual(["page1", "page2", "page3", "sv-nav-preview-step"]);
    expect(toc.visibleItems[3].title).toBe("Summary");
    survey.showPreviewInNavigation = false;
    expect(toc.visibleItems.map(i => i.id), "flag is off").toEqual(["page1", "page2", "page3"]);
  });
  test("TOC: selected item during preview", () => {
    const survey = new SurveyModel(createJson());
    const toc = createTOCListModel(survey);
    survey.currentPage = survey.pages[2];
    expect(toc.selectedItem.id).toBe("page3");
    survey.showPreview();
    expect(toc.selectedItem.id, "preview item is selected").toBe("sv-nav-preview-step");
    survey.cancelPreview();
    expect(toc.selectedItem.id, "last page is selected again").toBe("page3");
  });
  test("TOC: preview item opens preview, page item leaves preview", () => {
    const survey = new SurveyModel(createJson());
    const toc = createTOCListModel(survey);
    toc.visibleItems[3].action();
    expect(survey.state, "preview item").toBe("preview");
    toc.visibleItems[1].action();
    expect(survey.state, "page item").toBe("running");
    expect(survey.currentPage.name).toBe("page2");
  });
  test("previewMode answeredQuestions keeps the pages without answers in the TOC and the progress bar", () => {
    const survey = new SurveyModel(createJson({ previewMode: "answeredQuestions" }));
    const progress = new ProgressButtons(survey);
    const toc = createTOCListModel(survey);
    survey.setValue("q1", "a");
    survey.setValue("q3", "c");
    survey.currentPage = survey.pages[2];
    survey.showPreview();
    expect(survey.state, "preview is shown").toBe("preview");
    expect(survey.getQuestionByName("q2").isVisible, "the empty question is hidden in preview").toBe(false);
    expect(survey.navigationPages.map(p => p.name), "navigationPages").toEqual(["page1", "page2", "page3"]);
    expect(progress.items.map((p: any) => p.name || "preview"), "progress bar").toEqual(["page1", "page2", "page3", "preview"]);
    expect(toc.visibleItems.map(i => i.id), "TOC").toEqual(["page1", "page2", "page3", "sv-nav-preview-step"]);
    toc.visibleItems[1].action();
    expect(survey.state, "the page without answers opens from the TOC").toBe("running");
    expect(survey.currentPage.name).toBe("page2");
    survey.showPreview();
    progress.clickListElement(1);
    expect(survey.state, "the page without answers opens from the progress bar").toBe("running");
    expect(survey.currentPage.name).toBe("page2");
  });
  test("TOC layout element is available in preview", () => {
    const survey = new SurveyModel(createJson({ showTOC: true, headerView: "basic" }));
    const hasToc = () => survey.getContainerContent("left").some(el => el.id === "toc-navigation");
    survey.showPreview();
    expect(hasToc(), "preview").toBe(true);
    survey.showPreviewInNavigation = false;
    expect(hasToc(), "feature is off").toBe(false);
  });
});
