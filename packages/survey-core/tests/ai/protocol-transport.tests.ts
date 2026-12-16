import { describe, test, expect, vi } from "vitest";
import { parseSSE, parseSSEFrame } from "../../src/plugins/ai/protocol/sse-parser";
import { AIStepClient } from "../../src/plugins/ai/protocol/step-client";
import { AIAgentLoop, AIConversation, IAIToolExecutor } from "../../src/plugins/ai/protocol/agent-loop";
import { aiProtocolVersion, AIStepRequest, AIStreamEvent, AIToolCall, AIToolResult } from "../../src/plugins/ai/protocol/types";

const enc = new TextEncoder();
function frame(e: any): string {
  const { type, ...rest } = e;
  return "event: " + type + "\ndata: " + JSON.stringify(rest) + "\n\n";
}
function streamOf(chunks: Array<Uint8Array>): ReadableStream<Uint8Array> {
  return new ReadableStream({
    start(controller) {
      chunks.forEach(c => controller.enqueue(c));
      controller.close();
    }
  });
}
const assistant = (calls: Array<AIToolCall>, sig = "sig") => ({ type: "assistant", message: { role: "assistant", toolCalls: calls, sig: sig } });
const done = { type: "done", stepsLeft: 5 };
function sseResponse(events: Array<any>): any {
  return { ok: true, status: 200, body: streamOf([enc.encode(events.map(frame).join(""))]), json: async () => ({}) };
}
// a fake server: one array of events (or a function) per step; records the requests
function fakeFetch(steps: Array<Array<any> | ((req: AIStepRequest, init: any) => any)>) {
  const requests: Array<{ body: AIStepRequest, headers: any, signal: AbortSignal }> = [];
  const fetchFunc = async (url: string, init: any) => {
    const body = JSON.parse(init.body);
    requests.push({ body: body, headers: init.headers, signal: init.signal });
    const step = steps[requests.length - 1];
    if (typeof step === "function") return step(body, init);
    return sseResponse(step || []);
  };
  return { fetchFunc, requests };
}
function fakeExecutor(results: { [name: string]: (call: AIToolCall, attempt: number) => AIToolResult }): IAIToolExecutor & { calls: Array<AIToolCall> } {
  const calls: Array<AIToolCall> = [];
  return {
    calls,
    isWrite: (name: string) => name === "set_property",
    execute: async (call, ctx) => { calls.push(call); return results[call.name](call, ctx.attempt); },
  };
}
const validation = (ok: boolean) => ({ ok: ok, stage: "lint", findings: ok ? [] : [{ severity: "error", code: "x", message: "bad" }], attempt: 0, attemptsLeft: 0 });
function createLoop(fetchFunc: any, executor: IAIToolExecutor, fixAttempts = 1, getHeaders?: any, maxSteps?: number) {
  const statuses: Array<string> = [];
  const loop = new AIAgentLoop({
    serviceUrl: "http://x/ai", stepClient: new AIStepClient("http://x/ai", fetchFunc), executor,
    client: { name: "test", version: "1" }, contextType: "expression",
    getFixAttempts: () => fixAttempts, onStatus: s => statuses.push(s.phase), getHeaders, maxSteps,
  });
  return { loop, statuses };
}
const locale = { ui: "en", editing: "" };
// a value with 2- and 3-byte UTF-8 characters, built from char codes (the linter allows only ASCII literals)
const multiByteValue = "{" + String.fromCharCode(0x432, 0x43e, 0x437, 0x440, 0x430, 0x441, 0x442) + "} >= 18 " + String.fromCharCode(0x2713);

// The SurveyJS AI protocol: a server streams the events of one step as text/event-stream.
describe("AI protocol: SSE parser", () => {
  const events = [
    { type: "status", phase: "thinking" },
    { type: "tool_call", call: { id: "1", name: "set_property", args: { value: multiByteValue } } },
    assistant([{ id: "1", name: "set_property", args: {} }]),
    done,
  ];
  const text = ": comment\n\n" + events.map(frame).join("") + "event: future_event\ndata: {\"x\":1}\n\n";
  test("a stream split at every byte offset yields the same events (UTF-8 included)", async () => {
    const bytes = enc.encode(text);
    const expected: Array<AIStreamEvent> = [];
    await parseSSE(streamOf([bytes]), e => expected.push(e));
    expect(expected.map(e => e.type), "#1").toEqual(["status", "tool_call", "assistant", "done"]);
    expect((<any>expected[1]).call.args.value, "#2").toBe(multiByteValue);
    for (let i = 1; i < bytes.length; i++) {
      const got: Array<AIStreamEvent> = [];
      await parseSSE(streamOf([bytes.slice(0, i), bytes.slice(i)]), e => got.push(e));
      expect(got, "#3 at " + i).toEqual(expected);
    }
  });
  test("CRLF frames, unknown events and fields are ignored safely", () => {
    expect(parseSSEFrame("event: done\r\ndata: {\"stepsLeft\":1,\"extra\":true}"), "#1").toEqual({ type: "done", stepsLeft: 1, extra: true });
    expect(parseSSEFrame("event: unknown\ndata: {}"), "#2").toBeUndefined();
    expect(parseSSEFrame("event: done\ndata: not json"), "#3").toBeUndefined();
  });
});

describe("AI protocol: step client", () => {
  test("the step URL ignores trailing slashes of the service URL", () => {
    expect(new AIStepClient("http://x/ai//").getStepUrl(), "#1").toBe("http://x/ai/step");
    expect(new AIStepClient("http://x/ai").getStepUrl(), "#2").toBe("http://x/ai/step");
  });
});

describe("AI protocol: agent loop", () => {
  test("a step names the protocol version, the client, the context type and the mode; no bundle or Creator version", async () => {
    const reply = { id: "r", name: "reply", args: { text: "ok", kind: "info" } };
    const { fetchFunc, requests } = fakeFetch([[{ type: "reply", call: reply }, assistant([reply]), done]]);
    const { loop } = createLoop(fetchFunc, fakeExecutor({}));
    await loop.run({ conversation: new AIConversation(), userText: "x", context: { kind: "filter" }, locale });
    const body: any = requests[0].body;
    expect([body.protocol, body.client, body.contextType, body.mode], "#1").toEqual([aiProtocolVersion, { name: "test", version: "1" }, "expression", "propose"]);
    expect(["bundleVersion" in body, "creatorVersion" in body], "#2").toEqual([false, false]);
    expect(body.messages[0], "#3").toEqual({ role: "user", text: "x", context: { kind: "filter" } });
  });
  test("two steps (read, then write) end in a proposal; step 2 carries the signed turn untouched and the tool result", async () => {
    const getCall = { id: "c1", name: "get_element", args: { address: { kind: "element", name: "age" } } };
    const setCall = { id: "c2", name: "set_property", args: { address: { kind: "element", name: "q" }, property: "visibleIf", value: "{age} >= 18" } };
    const { fetchFunc, requests } = fakeFetch([
      [{ type: "tool_call", call: getCall }, assistant([getCall], "SIG-1"), done],
      [{ type: "tool_call", call: setCall }, assistant([setCall], "SIG-2"), done],
    ]);
    const executor = fakeExecutor({ get_element: () => ({ ok: true, data: { name: "age" } }), set_property: () => ({ ok: true, data: { staged: true, validation: validation(true) } }) });
    const { loop } = createLoop(fetchFunc, executor);
    const conversation = new AIConversation();
    const outcome = await loop.run({ conversation, userText: "adults only", locale });
    expect(outcome.kind, "#1").toBe("proposal");
    expect((<any>outcome).value, "#2").toBe("{age} >= 18");
    expect(requests, "#3").toHaveLength(2);
    const second = requests[1].body;
    expect([second.step, second.requestId === requests[0].body.requestId], "#4").toEqual([1, true]);
    expect(second.messages.map(m => m.role), "#5").toEqual(["user", "assistant", "tool"]);
    expect([(<any>second.messages[1]).sig, (<any>second.messages[1]).toolCalls], "#6").toEqual(["SIG-1", [getCall]]);
    expect(conversation.messages.map(m => m.role), "#7").toEqual(["user", "assistant", "tool", "assistant", "tool"]);
  });
  test("ask_user ends the request; the next run sends answerTo", async () => {
    const ask = { id: "a1", name: "ask_user", args: { question: "Which?", options: [{ id: "income", label: "income" }] } };
    const { fetchFunc, requests } = fakeFetch([[{ type: "ask_user", call: ask }, assistant([ask]), done], [{ type: "reply", call: { id: "r", name: "reply", args: { text: "ok", kind: "info" } } }, assistant([]), done]]);
    const { loop } = createLoop(fetchFunc, fakeExecutor({}));
    const conversation = new AIConversation();
    expect((await loop.run({ conversation, userText: "income > 5", locale })).kind, "#1").toBe("ask_user");
    const next = await loop.run({ conversation, userText: "income", answerTo: { toolCallId: "a1", optionId: "income" }, locale });
    expect(next.kind, "#2").toBe("reply");
    expect((<any>requests[1].body.messages[2]).answerTo, "#3").toEqual({ toolCallId: "a1", optionId: "income" });
  });
  test("fix attempts = 1: a failing write retries once, a second failure is blocked without a third step", async () => {
    const set = (id: string) => ({ id, name: "set_property", args: { address: { kind: "element", name: "q" }, property: "visibleIf", value: "{x" + id + "} = 1" } });
    const { fetchFunc, requests } = fakeFetch([
      [{ type: "tool_call", call: set("1") }, assistant([set("1")]), done],
      [{ type: "tool_call", call: set("2") }, assistant([set("2")]), done],
      [{ type: "tool_call", call: set("3") }, assistant([set("3")]), done],
    ]);
    const executor = fakeExecutor({ set_property: () => ({ ok: true, data: { staged: true, validation: validation(false) } }) });
    const { loop, statuses } = createLoop(fetchFunc, executor, 1);
    const outcome: any = await loop.run({ conversation: new AIConversation(), userText: "x", locale });
    expect([outcome.kind, outcome.validation.attempt, outcome.validation.attemptsLeft], "#1").toEqual(["blocked", 2, 0]);
    expect(requests, "#2").toHaveLength(2);
    expect(statuses, "#3").toContain("retrying");
  });
  test("cancel during step 2 aborts the fetch and restores the conversation", async () => {
    const getCall = { id: "c1", name: "get_element", args: {} };
    let signal: AbortSignal;
    let loopRef: AIAgentLoop;
    const { fetchFunc } = fakeFetch([
      [{ type: "tool_call", call: getCall }, assistant([getCall]), done],
      () => new Promise((resolve, reject) => {
        loopRef.cancel();
        setTimeout(() => (signal && signal.aborted) ? reject(Object.assign(new Error("aborted"), { name: "AbortError" })) : resolve(sseResponse([])), 0);
      }),
    ]);
    const wrapped = async (url: string, init: any) => { signal = init.signal; return fetchFunc(url, init); };
    const { loop } = createLoop(wrapped, fakeExecutor({ get_element: () => ({ ok: true, data: {} }) }));
    loopRef = loop;
    const conversation = new AIConversation();
    conversation.messages.push({ role: "user", text: "earlier" });
    const before = JSON.stringify(conversation.messages);
    const outcome = await loop.run({ conversation, userText: "x", locale });
    expect([outcome.kind, signal.aborted], "#1").toEqual(["cancelled", true]);
    expect(JSON.stringify(conversation.messages), "#2").toBe(before);
  });
  test("cancel while a tool runs: the request ends as cancelled and leaves the conversation, though the tool finishes", async () => {
    const setCall = { id: "c1", name: "set_property", args: { value: "{age} >= 18" } };
    const { fetchFunc } = fakeFetch([[{ type: "tool_call", call: setCall }, assistant([setCall]), done]]);
    let loopRef: AIAgentLoop;
    const executor = fakeExecutor({ set_property: () => {
      loopRef.cancel();
      return { ok: true, data: { validation: validation(true) } };
    } });
    const { loop } = createLoop(fetchFunc, executor);
    loopRef = loop;
    const conversation = new AIConversation();
    conversation.messages.push({ role: "user", text: "earlier" });
    const before = JSON.stringify(conversation.messages);
    const outcome = await loop.run({ conversation, userText: "x", locale });
    expect([outcome.kind, executor.calls.length], "#1").toEqual(["cancelled", 1]);
    expect(JSON.stringify(conversation.messages), "#2").toBe(before);
  });
  test("a second run of a loop stops the first: the history holds only the second request", async () => {
    const reply = (id: string, text: string) => ({ id: id, name: "reply", args: { text: text, kind: "info" } });
    const replyStep = (id: string, text: string) => [{ type: "reply", call: reply(id, text) }, assistant([reply(id, text)]), done];
    const { fetchFunc, requests } = fakeFetch([
      (body: AIStepRequest, init: any) => new Promise((resolve, reject) => {
        init.signal.addEventListener("abort", () => reject(Object.assign(new Error("aborted"), { name: "AbortError" })));
        setTimeout(() => resolve(sseResponse(replyStep("r1", "one"))), 20);
      }),
      replyStep("r2", "two"),
    ]);
    const { loop } = createLoop(fetchFunc, fakeExecutor({}));
    const conversation = new AIConversation();
    const first = loop.run({ conversation, userText: "one", locale });
    const second = loop.run({ conversation, userText: "two", locale });
    const outcomes = await Promise.all([first, second]);
    expect([outcomes[0].kind, outcomes[1].kind, requests[0].signal.aborted], "#1").toEqual(["cancelled", "reply", true]);
    expect(requests[1].body.messages.map((m: any) => m.text), "#2").toEqual(["two"]);
    expect(conversation.messages.map(m => m.role), "#3").toEqual(["user", "assistant"]);
  });
  test("HTTP 429 with an error body: RATE_LIMITED with retryAfterSec; headers from getHeaders on the step", async () => {
    const { fetchFunc, requests } = fakeFetch([() => ({ ok: false, status: 429, json: async () => ({ code: "RATE_LIMITED", message: "slow", retryAfterSec: 7 }) })]);
    const { loop } = createLoop(fetchFunc, fakeExecutor({}), 1, () => ({ Authorization: "Bearer t" }));
    const outcome: any = await loop.run({ conversation: new AIConversation(), userText: "x", locale });
    expect([outcome.kind, outcome.error], "#1").toEqual(["error", { code: "RATE_LIMITED", message: "slow", retryAfterSec: 7 }]);
    expect(requests[0].headers.Authorization, "#2").toBe("Bearer t");
  });
  test("getHeaders returning undefined cancels without sending", async () => {
    const { fetchFunc, requests } = fakeFetch([]);
    const { loop } = createLoop(fetchFunc, fakeExecutor({}), 1, () => undefined);
    expect((await loop.run({ conversation: new AIConversation(), userText: "x", locale })).kind, "#1").toBe("cancelled");
    expect(requests, "#2").toHaveLength(0);
  });
  test("a server that never ends a request is stopped at the client's step limit", async () => {
    const read = { id: "g", name: "get_element", args: {} };
    const steps: Array<Array<any>> = [];
    for (let i = 0; i < 5; i++) steps.push([{ type: "tool_call", call: read }, assistant([read]), done]);
    const { fetchFunc, requests } = fakeFetch(steps);
    const { loop } = createLoop(fetchFunc, fakeExecutor({ get_element: () => ({ ok: true, data: {} }) }), 1, undefined, 3);
    const outcome: any = await loop.run({ conversation: new AIConversation(), userText: "x", locale });
    expect([outcome.kind, outcome.error.code, requests.length], "#1").toEqual(["error", "STEP_LIMIT", 3]);
  });
  test("PROTOCOL_UNSUPPORTED is reported to the console with the versions the server speaks", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => { });
    const { fetchFunc } = fakeFetch([() => ({ ok: false, status: 400, json: async () => ({ code: "PROTOCOL_UNSUPPORTED", message: "no", supported: { protocol: ["2.0"] } }) })]);
    const { loop } = createLoop(fetchFunc, fakeExecutor({}));
    const outcome: any = await loop.run({ conversation: new AIConversation(), userText: "x", locale });
    expect(outcome.error.code, "#1").toBe("PROTOCOL_UNSUPPORTED");
    expect(spy.mock.calls[0][0].indexOf("2.0") > -1, "#2").toBe(true);
    spy.mockRestore();
  });
});
