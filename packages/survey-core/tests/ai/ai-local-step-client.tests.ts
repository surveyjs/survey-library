import { describe, test, expect } from "vitest";
import { AILocalStepClient } from "../../src/plugins/ai/service/local-step-client";
import { mergeAIPrompts } from "../../src/plugins/ai/service/prompt-merge";
import { AIStreamEvent } from "../../src/plugins/ai/protocol/types";
import { scriptedModel, stepRequest, testBundle } from "./ai-test-bundle";

// A step run in the browser reports the events of the AI server's stream; its turns are not signed.
const local = (send: (prompt: any, signal: AbortSignal) => Promise<any>) =>
  new AILocalStepClient(mergeAIPrompts(testBundle()), (prompt, request, signal) => send(prompt, signal));
async function events(client: AILocalStepClient, request: any = stepRequest(), signal: AbortSignal = new AbortController().signal): Promise<Array<AIStreamEvent>> {
  const res: Array<AIStreamEvent> = [];
  await client.send(request, { signal: signal }, e => res.push(e));
  return res;
}

describe("AILocalStepClient", () => {
  test("a step: status, the kept calls, the unsigned assistant turn, done with the usage and the steps left", async () => {
    const set = { id: "v1", name: "set_value", args: { value: "{a} = 1" } };
    const reply = { id: "r1", name: "reply", args: { text: "ok" } };
    const model = scriptedModel([[{ id: "l1", name: "load_instructions", args: { name: "more" } }], [set, reply]]);
    expect(await events(local(model.send), stepRequest({ step: 1 }))).toEqual([
      { type: "status", phase: "thinking" },
      { type: "status", phase: "loading_instructions" },
      { type: "tool_call", call: set },
      { type: "reply", call: reply },
      { type: "assistant", message: { role: "assistant", toolCalls: [set, reply], sig: "", loadedInstructions: ["more"] } },
      { type: "done", usage: { inputTokens: 2, outputTokens: 4 }, stepsLeft: 1 },
    ]);
  });
  test("a context the prompts do not have: the error alone; the model is not asked", async () => {
    const model = scriptedModel([[]]);
    expect(await events(local(model.send), stepRequest({ contextType: "filter" })), "#1")
      .toEqual([{ type: "error", error: { code: "CONTEXT_TYPE_UNSUPPORTED", message: "Unknown context type.", supported: { protocol: ["1.0", "1.1"] } } }]);
    expect(model.prompts.length, "#2").toBe(0);
  });
  test("a step at the context's maxSteps: STEP_LIMIT", async () => {
    expect(await events(local(scriptedModel([[]]).send), stepRequest({ step: 3 })))
      .toEqual([{ type: "error", error: { code: "STEP_LIMIT", message: "Too many steps for one request." } }]);
  });
  test("nothing valid after the retry: LLM_INVALID_OUTPUT, then done", async () => {
    expect(await events(local(scriptedModel([[{ id: "u", name: "nope", args: {} }]]).send))).toEqual([
      { type: "status", phase: "thinking" },
      { type: "error", error: { code: "LLM_INVALID_OUTPUT", message: "The model produced no valid tool call." } },
      { type: "done", usage: { inputTokens: 2, outputTokens: 4 }, stepsLeft: 2 },
    ]);
  });
  test("the application's model fails: LLM_UNAVAILABLE with its own message, then done", async () => {
    expect(await events(local(async () => { throw new Error("Quota exceeded."); }))).toEqual([
      { type: "status", phase: "thinking" },
      { type: "error", error: { code: "LLM_UNAVAILABLE", message: "Quota exceeded." } },
      { type: "done", stepsLeft: 0 },
    ]);
  });
  test("stopped while the model answers: nothing after the status", async () => {
    const controller = new AbortController();
    const client = local(() => { controller.abort(); return Promise.reject(Object.assign(new Error("stopped"), { name: "AbortError" })); });
    expect((await events(client, stepRequest(), controller.signal)).map(e => e.type)).toEqual(["status"]);
  });
});
