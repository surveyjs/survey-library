import { describe, test, expect } from "vitest";
import { createFilter } from "../filter/filter-test-helpers";
import { SurveyModel } from "../../src/survey";
import { QuestionFilterModel } from "../../src/question_filter";
import { FilterAIRequest } from "../../src/filter/filter-ai";
import { FilterAIProtocolRequest, SurveyAIPlugin } from "survey-core/ai";

// A survey's Filter Controls ask AI through SurveyAIPlugin (survey-core/ai); without it only the deprecated
// onAIFilterRequest offers AI.
const serviceUrl = "http://ai.test/api/ai";

describe("SurveyAIPlugin: the AI of a survey's Filter Controls", () => {
  test("no plugin: AI only through the deprecated onAIFilterRequest", () => {
    const q = createFilter();
    expect(q.canRequestAI, "#1").toBe(false);
    (<SurveyModel>q.survey).onAIFilterRequest.add(() => { });
    const request = q.createAIRequest();
    expect([q.canRequestAI, request instanceof FilterAIRequest, request instanceof FilterAIProtocolRequest], "#2").toEqual([true, true, false]);
  });
  test("a service URL is enough to ask AI; the request speaks the protocol", () => {
    const q = createFilter();
    const plugin = new SurveyAIPlugin(<SurveyModel>q.survey, { serviceUrl: serviceUrl });
    expect([(<SurveyModel>q.survey).aiPlugin === plugin, plugin.serviceUrl, q.canRequestAI], "#1").toEqual([true, serviceUrl, true]);
    expect(q.createAIRequest() instanceof FilterAIProtocolRequest, "#2").toBe(true);
  });
  test("a plugin with nothing to ask offers no AI; the deprecated event still works", () => {
    const q = createFilter();
    new SurveyAIPlugin(<SurveyModel>q.survey);
    expect(q.canRequestAI, "#1").toBe(false);
    (<SurveyModel>q.survey).onAIFilterRequest.add(() => { });
    const request = q.createAIRequest();
    expect([q.canRequestAI, request instanceof FilterAIProtocolRequest], "#2").toEqual([true, false]);
  });
  test("never in the designer", () => {
    const survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON({ elements: [{ type: "filter", name: "f1", fields: [{ name: "age" }] }] });
    new SurveyAIPlugin(survey, { serviceUrl: serviceUrl });
    expect((<QuestionFilterModel>survey.getQuestionByName("f1")).canRequestAI).toBe(false);
  });
  test("dispose takes the plugin off the survey; an older plugin's dispose leaves the newer one", () => {
    const q = createFilter();
    const survey = <SurveyModel>q.survey;
    const first = new SurveyAIPlugin(survey, { serviceUrl: serviceUrl });
    const second = new SurveyAIPlugin(survey, { serviceUrl: serviceUrl });
    first.dispose();
    expect([survey.aiPlugin === second, q.canRequestAI], "#1").toEqual([true, true]);
    second.dispose();
    expect([survey.aiPlugin, q.canRequestAI], "#2").toEqual([undefined, false]);
  });
});
