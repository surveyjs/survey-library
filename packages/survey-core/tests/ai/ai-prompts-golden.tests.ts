import * as fs from "fs";
import * as path from "path";
import { describe, test, expect } from "vitest";
import { surveyCorePrompts } from "survey-core/ai/prompts";
import { buildAIPrompt, mergeAIPrompts, prepareAIStep } from "survey-core/ai";

// Captured from survey-ai-server at stage 3 (HEAD 9fa9522), whose filter prompts survey-core/ai/prompts took over:
// the same request gets the same system prompt, messages and tools, byte for byte.
const golden = JSON.parse(fs.readFileSync(path.resolve(__dirname, "fixtures/filter-steps.golden.json"), "utf8"));

describe("survey-core/ai/prompts builds the filter prompt of the stage-3 AI server", () => {
  test("system prompt, messages and tools of each captured step", () => {
    const prompts = mergeAIPrompts(surveyCorePrompts);
    expect(golden.steps.length, "#0").toBe(2);
    golden.steps.forEach((step: any, i: number) => {
      const prepared = prepareAIStep(prompts, step.request);
      expect(prepared.error, "#error " + i).toBeUndefined();
      const prompt = buildAIPrompt(prepared.plan, step.request);
      expect(prompt.system, "#system " + i).toBe(step.system);
      expect(prompt.messages, "#messages " + i).toEqual(step.messages);
      expect(prompt.tools, "#tools " + i).toEqual(step.tools);
    });
  });
});
