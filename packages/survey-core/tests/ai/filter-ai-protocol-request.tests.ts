import { describe, test, expect, afterEach, vi } from "vitest";
import { createFilter as createBaseFilter } from "../filter/filter-test-helpers";
import { SurveyModel } from "../../src/survey";
import { FilterAIResult, FilterAIRequest } from "../../src/filter/filter-ai";
import { QuestionFilterModel } from "../../src/question_filter";
import { AIRequestSendingEvent, FilterAIProtocolRequest, SurveyAIPlugin } from "survey-core/ai";

// With SurveyAIPlugin({ serviceUrl }) a Filter Control asks the AI server (the SurveyJS AI protocol): it sends the
// description and the "filter" context, the server's model answers with propose_filter, and the control checks it.
const enc = new TextEncoder();
const frame = (e: any): string => {
  const { type, ...rest } = e;
  return "event: " + type + "\ndata: " + JSON.stringify(rest) + "\n\n";
};
function sse(events: Array<any>): any {
  return { ok: true, status: 200, json: async () => ({}),
    body: new ReadableStream({ start(c) { c.enqueue(enc.encode(events.map(frame).join(""))); c.close(); } }) };
}
const done = { type: "done", stepsLeft: 3 };
const signed = (calls: Array<any>) => ({ type: "assistant", message: { role: "assistant", toolCalls: calls, sig: "s" } });
const propose = (id: string, value: string, title: string = "") => ({ id: id, name: "propose_filter", args: { value: value, title: title } });
const proposalStep = (id: string, value: string, title: string = "") =>
  [{ type: "tool_call", call: propose(id, value, title) }, signed([propose(id, value, title)]), done];
const flush = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 10));
// a fake AI server: the events of each step in turn; records the requests
function server(steps: Array<Array<any>>): { requests: Array<any> } {
  const requests: Array<any> = [];
  vi.stubGlobal("fetch", async (url: string, init: any) => {
    requests.push({ url: url, body: JSON.parse(init.body), headers: init.headers });
    return sse(steps[requests.length - 1] || []);
  });
  return { requests: requests };
}
// a Filter Control of a survey with the AI plugin of a server
function createFilter(over?: any): QuestionFilterModel {
  const q = createBaseFilter(over);
  new SurveyAIPlugin(<SurveyModel>q.survey, { serviceUrl: "http://ai.test/api/ai" });
  return q;
}
const pluginOf = (q: QuestionFilterModel): SurveyAIPlugin => <SurveyAIPlugin>(<SurveyModel>q.survey).aiPlugin;
function ask(q: QuestionFilterModel, prompt: string, expression?: string): Promise<FilterAIResult> {
  return new Promise(resolve => {
    const request = q.createAIRequest();
    if (expression === undefined) request.generate(prompt, resolve); else request.modify(prompt, expression, resolve);
  });
}

describe("FilterAIProtocolRequest: a Filter Control asks the AI server of its SurveyAIPlugin", () => {
  afterEach(() => { vi.unstubAllGlobals(); });

  test("createAIRequest asks the server with the plugin, the deprecated event without it", () => {
    expect(createFilter().createAIRequest() instanceof FilterAIProtocolRequest, "#1").toBe(true);
    const request = createBaseFilter().createAIRequest();
    expect([request instanceof FilterAIRequest, request instanceof FilterAIProtocolRequest], "#2").toEqual([true, false]);
  });
  test("generate: one step with the description and the filter context, no prompt text; the proposal as conditions", async () => {
    const { requests } = server([proposalStep("p1", "{age} > 18", "Adults")]);
    const res = await ask(createFilter(), "adults");
    expect(requests.length, "#1").toBe(1);
    const body = requests[0].body;
    expect([requests[0].url, body.protocol, body.client, body.contextType, body.mode], "#2")
      .toEqual(["http://ai.test/api/ai/step", "1.0", { name: "survey-core" }, "filter", "propose"]);
    const user = body.messages[0];
    expect([user.role, user.text, user.context.kind, user.context.currentValue, user.context.fields.length], "#3")
      .toEqual(["user", "adults", "filter", "", 3]);
    expect(JSON.stringify(body).indexOf("SurveyJS expression syntax"), "#4: the server builds the prompt").toBe(-1);
    expect(res, "#5").toEqual({ status: "answer", conditions: [{ field: "age", operator: "greater", value: 18 }], title: "Adults" });
  });
  test("the request's locale is the survey's", async () => {
    const { requests } = server([proposalStep("p1", "{age} > 18")]);
    const q = createFilter();
    (<SurveyModel>q.survey).locale = "de";
    await ask(q, "adults");
    expect(requests[0].body.locale).toEqual({ ui: "de", editing: "de" });
  });
  test("modify sends the current filter in the context", async () => {
    const { requests } = server([proposalStep("p1", "{age} > 18")]);
    await ask(createFilter(), "only adults", " {age} > 18 or {age} < 2 ");
    expect(requests[0].body.messages[0].context.currentValue).toBe("{age} > 18 or {age} < 2");
  });
  test("a proposal that fails the check goes back as the tool's result; the fixed one is the answer", async () => {
    const { requests } = server([proposalStep("p1", "{country} = 'Germany'"), proposalStep("p2", "{country} = 'de'", "Germany")]);
    const res = await ask(createFilter(), "from Germany");
    expect(requests.length, "#1").toBe(2);
    const second = requests[1].body;
    expect(second.messages.map((m: any) => m.role), "#2").toEqual(["user", "assistant", "tool"]);
    const result = second.messages[2].result;
    expect([result.ok, result.data.validation.ok, result.data.validation.findings[0].code], "#3").toEqual([true, false, "filter:choice"]);
    expect(res, "#4").toEqual({ status: "answer", conditions: [{ field: "country", operator: "equal", value: "de" }], title: "Germany" });
  });
  test("still wrong after every attempt: the check's error", async () => {
    const { requests } = server([proposalStep("p1", "{age} >"), proposalStep("p2", "{age} >"), proposalStep("p3", "{age} >")]);
    const res = await ask(createFilter(), "x");
    expect([requests.length, res.status], "#1").toEqual([3, "error"]);
  });
  test("a filter in the text form is kept as text", async () => {
    server([proposalStep("p1", "{age} > 1 or {age} < 5", "Ends")]);
    expect(await ask(createFilter(), "kids or old")).toEqual({ status: "expression", expression: "{age} > 1 or {age} < 5", title: "Ends" });
  });
  test("a reply without a filter is an empty result with its text", async () => {
    const reply = { id: "r", name: "reply", args: { kind: "refusal", text: "Not about this list." } };
    server([[{ type: "reply", call: reply }, signed([reply]), done]]);
    expect(await ask(createFilter(), "write a poem")).toEqual({ status: "empty", explanation: "Not about this list." });
  });
  test("an HTTP error and a network failure are error results", async () => {
    vi.stubGlobal("fetch", async () => ({ ok: false, status: 401, json: async () => ({ code: "AUTH_FAILED", message: "Not authorized." }) }));
    expect(await ask(createFilter(), "adults"), "#1").toEqual({ status: "error", error: "Not authorized." });
    vi.stubGlobal("fetch", async () => { throw new TypeError("Failed to fetch"); });
    expect(await ask(createFilter(), "adults"), "#2").toEqual({ status: "error", error: "Network error: Failed to fetch" });
  });
  test("onRequestSending: its headers go with the step; cancel ends the request as an error without sending", async () => {
    const { requests } = server([proposalStep("p1", "{age} > 18")]);
    const q = createFilter();
    pluginOf(q).onRequestSending.add((_: SurveyAIPlugin, o: AIRequestSendingEvent): void => { o.headers["Authorization"] = "Bearer t"; });
    await ask(q, "adults");
    expect(requests[0].headers.Authorization, "#1").toBe("Bearer t");
    const q2 = createFilter();
    pluginOf(q2).onRequestSending.add((_: SurveyAIPlugin, o: AIRequestSendingEvent): void => { o.cancel = true; });
    const res = await ask(q2, "adults");
    expect([res.status, requests.length], "#2").toEqual(["error", 1]);
  });
  test("with a service URL the deprecated event is not raised", async () => {
    server([proposalStep("p1", "{age} > 18")]);
    const q = createFilter();
    const calls: Array<any> = [];
    (<SurveyModel>q.survey).onAIFilterRequest.add((_: SurveyModel, o: any): void => { calls.push(o); });
    await ask(q, "adults");
    expect(calls.length).toBe(0);
  });
  test("a new request stops the running one: only the second answer is reported", async () => {
    let calls = 0;
    vi.stubGlobal("fetch", (url: string, init: any) => {
      calls++;
      if (calls === 1) {
        return new Promise((resolve, reject) => {
          init.signal.addEventListener("abort", () => reject(Object.assign(new Error("aborted"), { name: "AbortError" })));
        });
      }
      return Promise.resolve(sse(proposalStep("p2", "{age} < 5", "Kids")));
    });
    const q = createFilter();
    const request = q.createAIRequest();
    const results: Array<FilterAIResult> = [];
    request.generate("adults", (res: FilterAIResult): void => { results.push(res); });
    await flush();
    request.generate("kids", (res: FilterAIResult): void => { results.push(res); });
    await flush();
    expect(results).toEqual([{ status: "answer", conditions: [{ field: "age", operator: "less", value: 5 }], title: "Kids" }]);
  });
  test("a request stopped by a new one leaves the history: the new one and the next see only answered requests", async () => {
    const bodies: Array<any> = [];
    vi.stubGlobal("fetch", (url: string, init: any) => {
      bodies.push(JSON.parse(init.body));
      if (bodies.length === 1) {
        return new Promise((resolve, reject) => {
          init.signal.addEventListener("abort", () => reject(Object.assign(new Error("aborted"), { name: "AbortError" })));
        });
      }
      return Promise.resolve(sse(proposalStep("p" + bodies.length, "{age} < 5", "Kids")));
    });
    const request = createFilter().createAIRequest();
    const said = (body: any): Array<string> => body.messages.map((m: any) => m.role === "user" ? m.text : m.role);
    request.generate("adults", (): void => { });
    await flush();
    request.generate("kids", (): void => { });
    await flush();
    request.generate("toddlers", (): void => { });
    await flush();
    expect(said(bodies[1]), "#1").toEqual(["kids"]);
    expect(said(bodies[2]), "#2").toEqual(["kids", "assistant", "tool", "toddlers"]);
  });
  test("a request disposed while the server answers reports nothing", async () => {
    vi.stubGlobal("fetch", (url: string, init: any) => new Promise((resolve, reject) => {
      init.signal.addEventListener("abort", () => reject(Object.assign(new Error("aborted"), { name: "AbortError" })));
    }));
    const request = createFilter().createAIRequest();
    const results: Array<FilterAIResult> = [];
    request.generate("adults", (res: FilterAIResult): void => { results.push(res); });
    await flush();
    request.dispose();
    await flush();
    expect(results).toEqual([]);
  });
  test("the preset dialog's AI description works through the server", async () => {
    server([proposalStep("p1", "{age} > 18", "Grown-ups")]);
    const q = createFilter({ allowAddPresets: true, allowEditPresets: true });
    const dialog = q.createAddPresetDialog([]);
    const prompt = dialog.aiPrompt;
    prompt.prompt = "adults";
    prompt.request();
    expect(prompt.isBusy, "#1").toBe(true);
    await flush();
    expect([prompt.isBusy, prompt.errorText], "#2").toEqual([false, ""]);
    expect([dialog.form.getValue("presetTitle"), dialog.editor.getConditions()], "#3")
      .toEqual(["Grown-ups", [{ field: "age", operator: "greater", value: 18 }]]);
    dialog.dispose();
  });
  test("the server's refusal is the description's error in the dialog", async () => {
    const reply = { id: "r", name: "reply", args: { kind: "refusal", text: "Not about this list." } };
    server([[{ type: "reply", call: reply }, signed([reply]), done]]);
    const q = createFilter({ allowAddPresets: true, allowEditPresets: true });
    const dialog = q.createAddPresetDialog([]);
    dialog.aiPrompt.prompt = "write a poem";
    dialog.aiPrompt.request();
    await flush();
    expect([dialog.aiPrompt.isBusy, dialog.aiPrompt.errorText]).toEqual([false, "Not about this list."]);
    dialog.dispose();
  });
  test("an abort the request did not make ends it as an error: the dialog stops waiting", async () => {
    vi.stubGlobal("fetch", async () => { throw Object.assign(new Error("aborted"), { name: "AbortError" }); });
    const q = createFilter({ allowAddPresets: true, allowEditPresets: true });
    const dialog = q.createAddPresetDialog([]);
    dialog.aiPrompt.prompt = "adults";
    dialog.aiPrompt.request();
    await flush();
    expect([dialog.aiPrompt.isBusy, !!dialog.aiPrompt.errorText, dialog.canApply]).toEqual([false, true, true]);
    dialog.dispose();
  });
  test("headers taken away by onRequestSending end the request as an error without sending", async () => {
    const { requests } = server([proposalStep("p1", "{age} > 18")]);
    const q = createFilter();
    pluginOf(q).onRequestSending.add((_: SurveyAIPlugin, o: AIRequestSendingEvent): void => { o.headers = undefined; });
    const res = await ask(q, "adults");
    expect([res.status, requests.length]).toEqual(["error", 0]);
  });
  test("the description after the server's question answers it (answerTo); a later one does not", async () => {
    const question = { id: "a1", name: "ask_user", args: { question: "Which age?" } };
    const { requests } = server([[{ type: "ask_user", call: question }, signed([question]), done],
      proposalStep("p1", "{age} > 18"), proposalStep("p2", "{age} > 21")]);
    const request = createFilter().createAIRequest();
    const send = (prompt: string): Promise<FilterAIResult> => new Promise(resolve => request.generate(prompt, resolve));
    expect(await send("adults"), "#1").toEqual({ status: "empty", explanation: "Which age?" });
    await send("over 18");
    const second = requests[1].body.messages;
    expect([second.map((m: any) => m.role), second[2].answerTo], "#2").toEqual([["user", "assistant", "user"], { toolCallId: "a1" }]);
    await send("over 21");
    const third = requests[2].body.messages;
    expect([third.length, "answerTo" in third[third.length - 1]], "#3").toEqual([6, false]);
  });
});
