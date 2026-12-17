import { describe, test, expect } from "vitest";
import { mergeAIPrompts } from "../../src/plugins/ai/service/prompt-merge";
import { testBundle } from "./ai-test-bundle";

// The prompt bundles of an application (survey-core/ai/prompts, survey-creator-core/ai/prompts) are checked and merged
// once: each is self-contained, a context type is one bundle's, and the protocol is what all of them speak.
const second = (over: any = {}): any => Object.assign({ name: "second", protocol: ["1.0"], files: { "x.md": "X" }, tools: { "1.0": [] },
  contexts: { x: { root: "x.md", always: [], tools: [] } }, limits: { maxSteps: 4, maxLoadsPerStep: 1, caps: {} } }, over);

describe("mergeAIPrompts", () => {
  test("one bundle or a list; the protocol versions all bundles speak", () => {
    expect(mergeAIPrompts(testBundle()).protocol, "#1").toEqual(["1.0", "1.1"]);
    const set = mergeAIPrompts([testBundle(), second()]);
    expect([set.protocol, Object.keys(set.contexts)], "#2").toEqual([["1.0"], ["ctx", "other", "x"]]);
    expect([set.contexts.x.bundle, set.contexts.x.limits.maxSteps, set.contexts.ctx.bundle], "#3").toEqual(["second", 4, "test-bundle"]);
  });
  test("a context's limits: the bundle's, raised by the context's own", () => {
    expect(mergeAIPrompts(testBundle()).contexts.ctx.limits).toEqual({ maxSteps: 3, maxLoadsPerStep: 2, caps: { toolCallsPerStep: 2, userText: 2000 } });
  });
  test("load_instructions lists the names the bundle's contexts may load; the bundle itself is not changed", () => {
    const bundle = testBundle();
    const tool = mergeAIPrompts(bundle).contexts.ctx.tools["1.0"].filter(t => t.name === "load_instructions")[0];
    expect(tool.inputSchema.properties.name.enum, "#1").toEqual(["more", "skill"]);
    expect(bundle.tools["1.0"][4].inputSchema.properties.name.enum, "#2").toEqual(["__FILLED_BY_GENERATOR__"]);
  });
  test("a context resolves its tools in its own bundle", () => {
    const b = second({ contexts: { x: { root: "x.md", always: [], tools: ["reply"] } } });
    expect(() => mergeAIPrompts([testBundle(), b])).toThrow("SurveyJS AI: the context \"x\" of second misses the tool reply.");
  });
  test("a skill's tools are its bundle's too", () => {
    const b = second({ contexts: { x: { root: "x.md", always: [], tools: [], loadable: { s: { file: "x.md", tools: ["reply"] } } } } });
    expect(() => mergeAIPrompts([testBundle(), b])).toThrow("SurveyJS AI: the context \"x\" of second misses the tool reply.");
  });
  test("a file a context names must be in its bundle, a skill's file too", () => {
    const b = testBundle();
    delete b.files["ctx/more.md"];
    expect(() => mergeAIPrompts(b), "#1").toThrow("SurveyJS AI: the context \"ctx\" of test-bundle misses the file ctx/more.md.");
    const c = testBundle();
    delete c.files["ctx/skill.md"];
    expect(() => mergeAIPrompts(c), "#2").toThrow("SurveyJS AI: the context \"ctx\" of test-bundle misses the file ctx/skill.md.");
  });
  test("a context type in two bundles, no shared protocol, no bundle: errors", () => {
    expect(() => mergeAIPrompts([testBundle(), second({ name: "dup", contexts: { ctx: { root: "x.md", always: [], tools: [] } } })]), "#1")
      .toThrow("SurveyJS AI: the context \"ctx\" is in the bundles test-bundle and dup.");
    expect(() => mergeAIPrompts([testBundle(), second({ protocol: ["2.0"] })]), "#2").toThrow("SurveyJS AI: the prompt bundles share no protocol version.");
    expect(() => mergeAIPrompts([]), "#3").toThrow("SurveyJS AI: no prompt bundle.");
  });
});
