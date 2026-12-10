import { describe, test, expect } from "vitest";
import * as core from "survey-core";

describe("survey-core exports the SurveyJS AI protocol client", () => {
  test("the version, the transport and the agent loop", () => {
    expect(core.aiProtocolVersion, "#1").toBe("1.0");
    expect([typeof core.AIAgentLoop, typeof core.AIConversation, typeof core.AIStepClient, typeof core.parseSSE,
      typeof core.parseSSEFrame, typeof core.createAIId, typeof core.isAIAbortError], "#2")
      .toEqual(["function", "function", "function", "function", "function", "function", "function"]);
  });
});
