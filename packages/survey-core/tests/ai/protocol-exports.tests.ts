import { describe, test, expect } from "vitest";
import * as core from "survey-core";
import * as ai from "survey-core/ai";

// The SurveyJS AI protocol client is survey-core/ai: AI is an optional part of survey-core, and a form without it
// loads none of this.
describe("survey-core/ai exports the SurveyJS AI protocol client", () => {
  test("the version, the transport and the agent loop", () => {
    expect(ai.aiProtocolVersion, "#1").toBe("1.0");
    expect([typeof ai.AIAgentLoop, typeof ai.AIConversation, typeof ai.AIStepClient, typeof ai.parseSSE,
      typeof ai.parseSSEFrame, typeof ai.createAIId, typeof ai.isAIAbortError], "#2")
      .toEqual(["function", "function", "function", "function", "function", "function", "function"]);
  });
  test("the main bundle does not export them", () => {
    expect([(<any>core).aiProtocolVersion, (<any>core).AIAgentLoop, (<any>core).AIStepClient, (<any>core).parseSSE])
      .toEqual([undefined, undefined, undefined, undefined]);
  });
});
