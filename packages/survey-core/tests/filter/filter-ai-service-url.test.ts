import { describe, test, expect, afterEach } from "vitest";
import { createFilter } from "./filter-test-helpers";
import { SurveyModel } from "../../src/survey";
import { QuestionFilterModel } from "../../src/question_filter";
import { settings } from "../../src/settings";
import { AIRequestSendingEvent } from "../../src/interfaces/ai-interfaces";

// A Filter Control asks the AI server of settings.ai.serviceUrl (the SurveyJS AI protocol); the server builds the
// prompt. onAIRequestSending adds the application's headers to each step.
describe("QuestionFilterModel: AI through settings.ai.serviceUrl", () => {
  afterEach(() => { settings.ai.serviceUrl = ""; });
  test("no service URL by default", () => {
    expect(settings.ai.serviceUrl).toBe("");
  });
  test("a service URL is enough to ask AI, without a handler of onAIFilterRequest", () => {
    const q = createFilter();
    expect(q.canRequestAI, "#1").toBe(false);
    settings.ai.serviceUrl = "http://ai.test/api/ai";
    expect(q.canRequestAI, "#2").toBe(true);
  });
  test("never in the designer, with a service URL too", () => {
    settings.ai.serviceUrl = "http://ai.test/api/ai";
    const survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON({ elements: [{ type: "filter", name: "f1", fields: [{ name: "age" }] }] });
    expect((<QuestionFilterModel>survey.getQuestionByName("f1")).canRequestAI).toBe(false);
  });
  test("onAIRequestSending gets the step and fills its headers", () => {
    const q = createFilter();
    const seen: Array<AIRequestSendingEvent> = [];
    (<SurveyModel>q.survey).onAIRequestSending.add((_: SurveyModel, o: AIRequestSendingEvent): void => {
      o.headers["Authorization"] = "Bearer t";
      seen.push(o);
    });
    const options: AIRequestSendingEvent = { request: <any>{ step: 0 }, headers: {}, cancel: false };
    q.fireAIRequestSending(options);
    expect([seen.length, seen[0] === options, options.headers.Authorization], "#1").toEqual([1, true, "Bearer t"]);
  });
});
