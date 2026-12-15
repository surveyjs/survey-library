import * as fs from "fs";
import * as path from "path";
import { describe, test, expect } from "vitest";
import * as core from "survey-core";
import * as ai from "survey-core/ai";
import * as adapters from "survey-core/ai-adapters";
import { fromAnthropicResponse, toAnthropicRequest } from "survey-core/ai-adapters";
import { AILocalStepClient, AIPromptEventBase, mergeAIPrompts } from "survey-core/ai";
import type { AIPrompt, AIPromptEvent, AIStreamEvent } from "survey-core/ai";
import { stepRequest, testBundle } from "./ai-test-bundle";

// survey-core/ai-adapters: the neutral prompt { system, messages, tools } to a model API and its answer back, for the
// local prompt assembly (onPrompt) and an AI server's provider. Pure functions: no network, no keys, no SDK.

// fixtures/adapters/<api>.responses.json: raw answers of a model API in the shapes of its documentation and the answer
// the adapter gives (the conformance fixtures of task 1c add the step core's outcome to the same cases)
const responses = (api: string): { [name: string]: { raw: any, answer: any } } =>
  JSON.parse(fs.readFileSync(path.resolve(__dirname, "fixtures/adapters/" + api + ".responses.json"), "utf8"));
const functionsOf = (module: any): Array<string> => Object.keys(module).filter(k => typeof module[k] === "function").sort();

// The history of PROTOCOL.md section 12: two calls in one turn with their results (one of load_instructions), the note of a
// retry after the results, a reply without args and its placeholder, the next request
const history = (): AIPrompt => ({
  system: "SYS",
  tools: [
    { name: "get_outline", description: "Outline.", parameters: { type: "object", properties: {} } },
    { name: "reply", description: "Shows text.", parameters: { type: "object", properties: { text: { type: "string" } } } },
  ],
  messages: [
    { role: "user", content: "U1" },
    { role: "assistant", toolCalls: [{ id: "c1", name: "get_outline", args: {} }, { id: "c2", name: "load_instructions", args: { name: "more" } }] },
    { role: "tool", toolCallId: "c1", content: "R1" },
    { role: "tool", toolCallId: "c2", content: "R2" },
    { role: "user", content: "RETRY" },
    { role: "assistant", toolCalls: [{ id: "c3", name: "reply", args: undefined }] },
    { role: "tool", toolCallId: "c3", content: "STUB" },
    { role: "user", content: "U2" },
  ],
});

// one step of the browser's prompt assembly (AILocalStepClient) whose onPrompt handler answers through an adapter
async function stepThrough(answer: (prompt: AIPrompt) => any): Promise<Array<AIStreamEvent>> {
  const event = new AIPromptEventBase<any>();
  event.add((_: any, o: AIPromptEvent) => o.callback(answer(o.prompt)));
  const client = new AILocalStepClient(mergeAIPrompts(testBundle()), (prompt, request, signal) => event.send({}, prompt, request, signal));
  const events: Array<AIStreamEvent> = [];
  await client.send(stepRequest(), { signal: new AbortController().signal }, e => events.push(e));
  return events;
}

describe("survey-core/ai-adapters, the entry", () => {
  test("exports the adapters; survey-core and survey-core/ai do not", () => {
    expect(functionsOf(adapters), "#1").toEqual(["fromAnthropicResponse", "toAnthropicRequest"]);
    expect(functionsOf(adapters).filter(name => !!(<any>core)[name] || !!(<any>ai)[name]), "#2").toEqual([]);
  });
});

describe("Anthropic Messages", () => {
  test("the request: the system prompt with the tools-only line, the tools with input_schema, tool_choice auto", () => {
    const request = toAnthropicRequest(history());
    expect(request.system, "#system").toBe("SYS\n\nAlways answer by calling one or more of the tools. Never answer with plain text.");
    expect(request.tools, "#tools").toEqual([
      { name: "get_outline", description: "Outline.", input_schema: { type: "object", properties: {} } },
      { name: "reply", description: "Shows text.", input_schema: { type: "object", properties: { text: { type: "string" } } } },
    ]);
    expect(request.tool_choice, "#tool_choice").toEqual({ type: "auto" });
    expect(Object.keys(request).sort(), "#only the prompt's fields").toEqual(["messages", "system", "tool_choice", "tools"]);
  });
  test("the history in alternating turns: the tool results first, then the text; args as objects", () => {
    expect(toAnthropicRequest(history()).messages).toEqual([
      { role: "user", content: [{ type: "text", text: "U1" }] },
      { role: "assistant", content: [
        { type: "tool_use", id: "c1", name: "get_outline", input: {} },
        { type: "tool_use", id: "c2", name: "load_instructions", input: { name: "more" } }] },
      { role: "user", content: [
        { type: "tool_result", tool_use_id: "c1", content: "R1" },
        { type: "tool_result", tool_use_id: "c2", content: "R2" },
        { type: "text", text: "RETRY" }] },
      { role: "assistant", content: [{ type: "tool_use", id: "c3", name: "reply", input: {} }] },
      { role: "user", content: [{ type: "tool_result", tool_use_id: "c3", content: "STUB" }, { type: "text", text: "U2" }] },
    ]);
  });
  test("a tool result after text still goes first; empty text, an assistant without calls and args that are not an object add nothing", () => {
    const odd: AIPrompt = { system: "S", tools: [], messages: [
      { role: "user", content: "A" },
      { role: "assistant", toolCalls: [{ id: "x", name: "reply", args: "x" }] },
      { role: "user", content: "B" },
      { role: "tool", toolCallId: "x", content: "R" },
      { role: "user", content: "" },
      { role: "assistant", toolCalls: [] },
      { role: "user", content: "C" },
    ] };
    expect(toAnthropicRequest(odd).messages).toEqual([
      { role: "user", content: [{ type: "text", text: "A" }] },
      { role: "assistant", content: [{ type: "tool_use", id: "x", name: "reply", input: {} }] },
      { role: "user", content: [{ type: "tool_result", tool_use_id: "x", content: "R" }, { type: "text", text: "B" }, { type: "text", text: "C" }] },
    ]);
  });
  test("the prompt is not changed", () => {
    const prompt = history();
    const before = JSON.stringify(prompt);
    toAnthropicRequest(prompt);
    expect(JSON.stringify(prompt)).toBe(before);
  });
  test("the answers (fixtures/adapters/anthropic.responses.json)", () => {
    const cases = responses("anthropic");
    expect(Object.keys(cases).length, "#cases").toBe(12);
    Object.keys(cases).forEach(name => expect(fromAnthropicResponse(cases[name].raw), name).toEqual(cases[name].answer));
  });
  test("through a local step: a refusal ends the step with LLM_UNAVAILABLE and its text; the model is not asked again", async () => {
    let asked = 0;
    const events = await stepThrough(prompt => {
      asked++;
      expect(toAnthropicRequest(prompt).messages[0].role).toBe("user");
      return fromAnthropicResponse({ type: "message", role: "assistant", stop_reason: "refusal", stop_details: { category: "cyber" }, content: [] });
    });
    expect(asked, "#asked").toBe(1);
    expect(events.filter(e => e.type === "error"), "#error").toEqual([{ type: "error", error: { code: "LLM_UNAVAILABLE", message: "The model declined the request: cyber" } }]);
  });
});
