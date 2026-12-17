import { describe, test, expect } from "vitest";
import { AIPromptEventBase } from "survey-core/ai";
import type { AIPrompt, AIPromptEvent, AIStepRequest } from "survey-core/ai";

// onPrompt as a promise for any AI plugin (Survey Creator's too): send() raises the event for one model call.
const prompt: AIPrompt = { system: "s", messages: [{ role: "user", content: "u" }], tools: [] };
const request = <AIStepRequest><any>{ protocol: "1.0", client: { name: "test" }, contextType: "expression", mode: "propose",
  requestId: "q1", conversationId: "c1", step: 0, messages: [] };
const sender = { name: "host" };
function send(event: AIPromptEventBase<any>, controller: AbortController = new AbortController()) {
  return event.send(sender, prompt, request, controller.signal);
}

describe("AIPromptEventBase: onPrompt as a promise", () => {
  test("the handler gets the sender, the prompt and the step; its first callback is the answer", async () => {
    const event = new AIPromptEventBase<any>();
    const seen: Array<any> = [];
    event.add((s: any, o: AIPromptEvent) => {
      seen.push([s, o.prompt, o.contextType, o.request]);
      o.callback({ toolCalls: [{ name: "reply", args: "{\"text\":\"hi\"}" }], usage: { inputTokens: 2, outputTokens: 3 } });
      o.callback({ toolCalls: [] });
    });
    const answer = await send(event);
    expect(seen, "#1").toEqual([[sender, prompt, "expression", request]]);
    const call = answer.toolCalls[0];
    expect([answer.toolCalls.length, call.name, call.args, typeof call.id, !!call.id, answer.usage], "#2")
      .toEqual([1, "reply", { text: "hi" }, "string", true, { inputTokens: 2, outputTokens: 3 }]);
  });
  test("no handler: an error that names onPrompt", async () => {
    await expect(send(new AIPromptEventBase<any>())).rejects.toThrow("onPrompt");
  });
  test("an async handler that rejects ends the call with its error; an error answer gives its text", async () => {
    const failing = new AIPromptEventBase<any>();
    failing.add(async () => { throw new Error("quota"); });
    await expect(send(failing), "#1").rejects.toThrow("quota");
    const refusing = new AIPromptEventBase<any>();
    refusing.add((_: any, o: AIPromptEvent) => o.callback({ error: "no model" }));
    await expect(send(refusing), "#2").rejects.toThrow("no model");
  });
  test("a stop rejects with an AbortError at once; a later callback is ignored", async () => {
    const event = new AIPromptEventBase<any>();
    let late: (answer: any) => void = undefined;
    event.add((_: any, o: AIPromptEvent) => { late = o.callback; });
    const controller = new AbortController();
    const pending = send(event, controller);
    controller.abort();
    await expect(pending, "#1").rejects.toMatchObject({ name: "AbortError" });
    late({ toolCalls: [] });
  });
});
