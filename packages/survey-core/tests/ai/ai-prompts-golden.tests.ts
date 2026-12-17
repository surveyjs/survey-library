import * as fs from "fs";
import * as path from "path";
import { describe, test, expect } from "vitest";
import { surveyCorePrompts } from "survey-core/ai/prompts";
import { buildAIPrompt, mergeAIPrompts, prepareAIStep } from "survey-core/ai";

// First captured from survey-ai-server at stage 3 (HEAD 9fa9522), whose filter prompts survey-core/ai/prompts took over:
// the same request gets the same system prompt, messages and tools, byte for byte. A deliberate change of the prompts
// rewrites the fixture: UPDATE_GOLDEN=1 npx vitest run tests/ai/ai-prompts-golden.tests.ts, then review its diff (and
// npx vitest run -u tests/ai/ai-adapters.tests.ts for the adapters' requests of these steps).
const goldenFile = path.resolve(__dirname, "fixtures/filter-steps.golden.json");
const golden = JSON.parse(fs.readFileSync(goldenFile, "utf8"));
const update = !!process.env.UPDATE_GOLDEN;

describe("survey-core/ai/prompts builds the filter prompt of the stage-3 AI server", () => {
  test("system prompt, messages and tools of each captured step", () => {
    const prompts = mergeAIPrompts(surveyCorePrompts);
    expect(golden.steps.length, "#0").toBe(2);
    golden.steps.forEach((step: any, i: number) => {
      const prepared = prepareAIStep(prompts, step.request);
      expect(prepared.error, "#error " + i).toBeUndefined();
      const prompt = buildAIPrompt(prepared.plan, step.request);
      if (update) Object.assign(step, JSON.parse(JSON.stringify({ system: prompt.system, messages: prompt.messages, tools: prompt.tools })));
      expect(prompt.system, "#system " + i).toBe(step.system);
      expect(prompt.messages, "#messages " + i).toEqual(step.messages);
      expect(prompt.tools, "#tools " + i).toEqual(step.tools);
    });
    if (update) fs.writeFileSync(goldenFile, JSON.stringify(golden, null, 2) + "\n");
  });
});
