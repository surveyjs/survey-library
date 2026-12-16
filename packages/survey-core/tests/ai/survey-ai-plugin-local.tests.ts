import { describe, test, expect, afterEach, vi } from "vitest";
import { createFilter } from "../filter/filter-test-helpers";
import { SurveyModel } from "../../src/survey";
import { FilterAIResult } from "../../src/filter/filter-ai";
import { QuestionFilterModel } from "../../src/question_filter";
import { AIPromptEvent, SurveyAIPlugin } from "survey-core/ai";
import { surveyCorePrompts } from "survey-core/ai/prompts";

// With SurveyAIPlugin({ prompts }) a Filter Control builds the prompt in the browser from survey-core/ai/prompts and
// hands it to onPrompt; the application's model answers through callback, and the control checks the answer as it
// checks the AI server's.
const flush = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 10));
const propose = (id: string, value: string, title: string = "") => ({ id: id, name: "propose_filter", args: { value: value, title: title } });
function ask(q: QuestionFilterModel, prompt: string): Promise<FilterAIResult> {
  return new Promise(resolve => q.createAIRequest().generate(prompt, resolve));
}
// a Filter Control of a survey whose AI plugin builds the prompts; answer(o, n) answers the n-th prompt (from 1)
function localFilter(answer?: (o: AIPromptEvent, n: number) => any, over?: any) {
  const q = createFilter(over);
  const plugin = new SurveyAIPlugin(<SurveyModel>q.survey, { prompts: [surveyCorePrompts] });
  const prompts: Array<AIPromptEvent> = [];
  if (!!answer) plugin.onPrompt.add((_: SurveyAIPlugin, o: AIPromptEvent): any => { prompts.push(o); return answer(o, prompts.length); });
  return { q: q, plugin: plugin, prompts: prompts };
}
const adults = { status: "answer", conditions: [{ field: "age", operator: "greater", value: 18 }], title: "Adults" };

describe("SurveyAIPlugin with prompts: the prompt is built here and goes to onPrompt", () => {
  afterEach(() => { vi.unstubAllGlobals(); });

  test("AI only with an onPrompt handler", () => {
    const { q, plugin } = localFilter();
    expect([plugin.isLocal, q.canRequestAI], "#1").toEqual([true, false]);
    plugin.onPrompt.add(() => { });
    expect(q.canRequestAI, "#2").toBe(true);
  });
  test("onPrompt gets the filter's prompt; the model's proposal is checked and taken", async () => {
    const { q, prompts } = localFilter(o => o.callback({ toolCalls: [propose("p1", "{age} > 18", "Adults")] }));
    expect(await ask(q, "adults"), "#1").toEqual(adults);
    const o = prompts[0];
    expect([prompts.length, o.contextType, o.request.mode, o.signal.aborted], "#2").toEqual([1, "filter", "propose", false]);
    expect(o.prompt.system, "#3").toContain(surveyCorePrompts.files["contexts/filter/root.md"].trim());
    expect([o.prompt.messages.length, (<any>o.prompt.messages[0]).content.indexOf("\"text\":\"adults\"") > -1], "#4").toEqual([1, true]);
    expect(o.prompt.tools.map(t => t.name), "#5").toEqual(["ask_user", "propose_filter", "reply"]);
  });
  test("the prompts win over a service URL: nothing is fetched", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const q = createFilter();
    const plugin = new SurveyAIPlugin(<SurveyModel>q.survey, { serviceUrl: "http://ai.test/api/ai", prompts: surveyCorePrompts });
    plugin.onPrompt.add((_: SurveyAIPlugin, o: AIPromptEvent): void => o.callback({ toolCalls: [propose("p1", "{age} > 18", "Adults")] }));
    expect(await ask(q, "adults"), "#1").toEqual(adults);
    expect(fetchSpy, "#2").not.toHaveBeenCalled();
  });
  test("a proposal that fails the check goes back to the model; the fixed one is the answer", async () => {
    const { q, prompts } = localFilter((o, n) => o.callback({ toolCalls: [n === 1 ? propose("p1", "{country} = 'Germany'") : propose("p2", "{country} = 'de'", "Germany")] }));
    const res = await ask(q, "from Germany");
    const messages: Array<any> = prompts[1].prompt.messages;
    expect([prompts.length, messages.map(m => m.role)], "#1").toEqual([2, ["user", "assistant", "tool"]]);
    expect(messages[2].content, "#2").toContain("filter:choice");
    expect(res, "#3").toEqual({ status: "answer", conditions: [{ field: "country", operator: "equal", value: "de" }], title: "Germany" });
  });
  test("an unparsable proposal is dropped and asked again within the step", async () => {
    const { q, prompts } = localFilter((o, n) => o.callback({ toolCalls: [n === 1 ? propose("p1", "{age} >") : propose("p2", "{age} > 18", "Adults")] }));
    expect(await ask(q, "adults"), "#1").toEqual(adults);
    const last: any = prompts[1].prompt.messages[prompts[1].prompt.messages.length - 1];
    expect([prompts.length, prompts[0].request === prompts[1].request, last.role, last.content.indexOf("propose_filter: unparsable_expression") > -1], "#2")
      .toEqual([2, true, "user", true]);
  });
  test("args as JSON text and calls without ids are read", async () => {
    const { q } = localFilter(o => o.callback({ toolCalls: [{ name: "propose_filter", args: JSON.stringify({ value: "{age} > 18", title: "Adults" }) }] }));
    expect(await ask(q, "adults")).toEqual(adults);
  });
  test("callback({ error }) ends the request with the application's text", async () => {
    const { q } = localFilter(o => o.callback({ error: "Quota exceeded." }));
    expect(await ask(q, "adults")).toEqual({ status: "error", error: "Quota exceeded." });
  });
  test("a handler that throws, or whose promise rejects before it calls back, ends the request as an error", async () => {
    const { q } = localFilter(() => { throw new Error("No network."); });
    expect(await ask(q, "adults"), "#1").toEqual({ status: "error", error: "No network." });
    const { q: q2 } = localFilter(async () => { throw new Error("Rejected."); });
    expect(await ask(q2, "adults"), "#2").toEqual({ status: "error", error: "Rejected." });
  });
  test("a second or late callback is ignored", async () => {
    const { q, prompts } = localFilter(o => { o.callback({ toolCalls: [propose("p1", "{age} > 18", "Adults")] }); o.callback({ error: "late" }); });
    expect(await ask(q, "adults"), "#1").toEqual(adults);
    expect(prompts.length, "#2").toBe(1);
  });
  test("the model's question: the next description answers it", async () => {
    const question = { id: "a1", name: "ask_user", args: { question: "Which age?", options: [] } };
    const { q, prompts } = localFilter((o, n) => o.callback({ toolCalls: [n === 1 ? question : propose("p1", "{age} > 18")] }));
    const request = q.createAIRequest();
    const send = (text: string): Promise<FilterAIResult> => new Promise(resolve => request.generate(text, resolve));
    expect(await send("adults"), "#1").toEqual({ status: "empty", explanation: "Which age?" });
    await send("over 18");
    const messages: Array<any> = prompts[1].prompt.messages;
    expect(messages.map(m => m.role), "#2").toEqual(["user", "assistant", "tool", "user"]);
    expect(messages[3].content, "#3").toContain("\"answerTo\":{\"toolCallId\":\"a1\"}");
  });
  test("a new request stops the running one: its prompt's signal aborts, its late answer is ignored", async () => {
    const { q, prompts } = localFilter((o, n) => { if (n === 2) o.callback({ toolCalls: [propose("p2", "{age} < 5", "Kids")] }); });
    const request = q.createAIRequest();
    const results: Array<FilterAIResult> = [];
    request.generate("adults", (res: FilterAIResult): void => { results.push(res); });
    await flush();
    request.generate("kids", (res: FilterAIResult): void => { results.push(res); });
    await flush();
    expect(prompts[0].signal.aborted, "#1").toBe(true);
    prompts[0].callback({ toolCalls: [propose("p1", "{age} > 18")] });
    await flush();
    expect(results, "#2").toEqual([{ status: "answer", conditions: [{ field: "age", operator: "less", value: 5 }], title: "Kids" }]);
  });
  test("disposed while the model answers: nothing is reported", async () => {
    const { q, prompts } = localFilter(() => { });
    const request = q.createAIRequest();
    const results: Array<FilterAIResult> = [];
    request.generate("adults", (res: FilterAIResult): void => { results.push(res); });
    await flush();
    request.dispose();
    await flush();
    expect(prompts[0].signal.aborted, "#1").toBe(true);
    prompts[0].callback({ toolCalls: [propose("p1", "{age} > 18")] });
    await flush();
    expect(results, "#2").toEqual([]);
  });
  test("no onPrompt handler when a step is sent: the request ends as an error, it does not hang", async () => {
    const { q, plugin } = localFilter();
    const handler = (): void => { };
    plugin.onPrompt.add(handler);
    const request = q.createAIRequest();
    plugin.onPrompt.remove(handler);
    const res: any = await new Promise<FilterAIResult>(resolve => request.generate("adults", resolve));
    expect([res.status, res.error.indexOf("onPrompt") > -1]).toEqual(["error", true]);
  });
  test("onRequestSending is not raised: there is no HTTP request to add headers to", async () => {
    const { q, plugin } = localFilter(o => o.callback({ toolCalls: [propose("p1", "{age} > 18", "Adults")] }));
    let sending = 0;
    plugin.onRequestSending.add(() => { sending++; });
    expect(await ask(q, "adults"), "#1").toEqual(adults);
    expect(sending, "#2").toBe(0);
  });
  test("the preset dialog's AI description works with the prompts built here", async () => {
    const { q } = localFilter(o => o.callback({ toolCalls: [propose("p1", "{age} > 18", "Grown-ups")] }), { allowAddPresets: true, allowEditPresets: true });
    const dialog = q.createAddPresetDialog([]);
    dialog.aiPrompt.prompt = "adults";
    dialog.aiPrompt.request();
    await flush();
    expect([dialog.aiPrompt.isBusy, dialog.aiPrompt.errorText], "#1").toEqual([false, ""]);
    expect([dialog.form.getValue("presetTitle"), dialog.editor.getConditions()], "#2")
      .toEqual(["Grown-ups", [{ field: "age", operator: "greater", value: 18 }]]);
    dialog.dispose();
  });
  test("an answer passed through with error null or empty is an answer; an error object gives its message", async () => {
    const answer = (error: any) => localFilter(o => o.callback(<any>{ toolCalls: [propose("p1", "{age} > 18", "Adults")], error: error })).q;
    expect(await ask(answer(null), "adults"), "#1").toEqual(adults);
    expect(await ask(answer(""), "adults"), "#2").toEqual(adults);
    const { q } = localFilter(o => o.callback(<any>{ error: { message: "Quota exceeded." } }));
    expect(await ask(q, "adults"), "#3").toEqual({ status: "error", error: "Quota exceeded." });
    const { q: q2 } = localFilter(o => o.callback(<any>{ error: {} }));
    expect(await ask(q2, "adults"), "#4").toEqual({ status: "error", error: "The application's model failed." });
  });
  test("a handler that adapts the prompt in place changes neither the bundle, nor the check, nor the history", async () => {
    const tools = JSON.stringify(surveyCorePrompts.tools);
    const question = { id: "a1", name: "ask_user", args: { question: "Which age?", options: [] } };
    const junk = { id: "p1", name: "propose_filter", args: { value: "{age} > 18", title: "Adults", junk: 1 } };
    const argTypes: Array<string> = [];
    const { q, prompts } = localFilter((o, n) => {
      // what a host does for its provider: a schema without additionalProperties, args as JSON text
      o.prompt.tools.forEach(t => { delete t.parameters.additionalProperties; });
      o.prompt.messages.forEach((m: any) => { (m.toolCalls || []).forEach(c => { argTypes.push(typeof c.args); c.args = JSON.stringify(c.args); }); });
      o.callback({ toolCalls: [n === 1 ? question : n === 2 ? junk : propose("p2", "{age} > 18", "Adults")] });
    });
    const request = q.createAIRequest();
    const send = (text: string): Promise<FilterAIResult> => new Promise(resolve => request.generate(text, resolve));
    expect(await send("adults"), "#1").toEqual({ status: "empty", explanation: "Which age?" });
    expect(await send("over 18"), "#2").toEqual(adults);
    expect(prompts.length, "#3").toBe(3);
    const retry: any = prompts[2].prompt.messages[prompts[2].prompt.messages.length - 1];
    expect(retry.content, "#3a").toContain("args.junk: not allowed");
    // the history's ask_user call, as the second and third prompts got it
    expect(argTypes, "#4").toEqual(["object", "object"]);
    expect(JSON.stringify(surveyCorePrompts.tools), "#5").toBe(tools);
  });
  test("bundles with a mistake: the plugin throws at once and does not take the survey", () => {
    const q = createFilter();
    expect(() => new SurveyAIPlugin(<SurveyModel>q.survey, { prompts: [surveyCorePrompts, surveyCorePrompts] }), "#1")
      .toThrow("SurveyJS AI: the context \"filter\" is in the bundles survey-core and survey-core.");
    expect((<SurveyModel>q.survey).aiPlugin, "#2").toBeUndefined();
  });
});
