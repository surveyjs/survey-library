import { describe, test, expect } from "vitest";
import { createFilter } from "../filter/filter-test-helpers";
import { buildFilterAIContext, FilterAIFeature } from "../../src/filter/filter-ai";
import {
  buildFilterProtocolContext, FilterAIToolExecutor, filterProposeToolName, toFilterAIResult
} from "../../src/plugins/ai/filter/filter-ai-protocol";
import { AIToolResult, AIValidationResult } from "../../src/plugins/ai/protocol/types";

// What a Filter Control sends to an AI server and how it takes the server's answer: the "filter" context, the
// propose_filter tool checked as the deprecated path checks an answer, and the result the dialogs show.
describe("buildFilterProtocolContext", () => {
  test("the fields, the list and the locale the deprecated path describes, with the current filter", () => {
    const q = createFilter();
    const ctx = buildFilterProtocolContext(q, "{age} > 18");
    expect([ctx.kind, ctx.currentValue], "#1").toEqual(["filter", "{age} > 18"]);
    const plain = buildFilterAIContext(q);
    expect([ctx.fields, ctx.locales, ctx.truncated], "#2").toEqual([plain.fields, plain.locales, plain.truncated]);
    expect(buildFilterProtocolContext(q, undefined).currentValue, "#3: a new filter").toBe("");
  });
});

describe("FilterAIToolExecutor", () => {
  const create = (): FilterAIToolExecutor => {
    const q = createFilter();
    return new FilterAIToolExecutor(new FilterAIFeature(() => q.getFilterFields()), "generate");
  };
  const run = (executor: FilterAIToolExecutor, args: any, name: string = filterProposeToolName): Promise<AIToolResult> =>
    executor.execute({ id: "c1", name: name, args: args }, { requestId: "r", attempt: 1, signal: new AbortController().signal });
  test("propose_filter is the only write", () => {
    const executor = create();
    expect([filterProposeToolName, executor.isWrite("propose_filter"), executor.isWrite("reply")]).toEqual(["propose_filter", true, false]);
  });
  test("a filter the control can show passes the check and is kept, trimmed, as the last proposal", async () => {
    const executor = create();
    const res: any = await run(executor, { value: " {age} > 18 ", title: " Adults " });
    expect([res.ok, res.data.validation.ok, res.data.validation.stage, res.data.validation.findings], "#1").toEqual([true, true, "kind", []]);
    expect(executor.lastProposal, "#2").toEqual({ expression: "{age} > 18", title: "Adults", explanation: "" });
  });
  test("a choice compared by its text fails the check with the feature's finding", async () => {
    const res: any = await run(create(), { value: "{country} = 'Germany'", title: "" });
    expect([res.ok, res.data.validation.ok], "#1").toEqual([true, false]);
    expect([res.data.validation.findings[0].severity, res.data.validation.findings[0].code], "#2").toEqual(["error", "filter:choice"]);
  });
  test("a filter that does not parse fails with filter:syntax; one in the text form passes", async () => {
    const bad: any = await run(create(), { value: "{age} >", title: "" });
    expect([bad.data.validation.ok, bad.data.validation.findings[0].code], "#1").toEqual([false, "filter:syntax"]);
    const text: any = await run(create(), { value: "{age} > 1 or {age} < 5", title: "" });
    expect(text.data.validation.ok, "#2").toBe(true);
  });
  test("an empty filter and an unknown tool are errors the model sees, not failures", async () => {
    expect(await run(create(), { value: "  " }), "#1").toEqual({ ok: false, error: "INVALID_VALUE", message: "The filter is empty." });
    expect(await run(create(), {}, "set_property"), "#2").toEqual({ ok: false, error: "INVALID_ARGS", message: "Unknown tool set_property." });
  });
});

describe("toFilterAIResult", () => {
  const fields = () => createFilter().getFilterFields();
  const passed = (): AIValidationResult => ({ ok: true, stage: "kind", findings: [], attempt: 1, attemptsLeft: 2 });
  const failed = (message: string): AIValidationResult =>
    ({ ok: false, stage: "kind", findings: [{ severity: "error", code: "filter:choice", message: message }], attempt: 3, attemptsLeft: 0 });
  test("a proposal: the conditions where it decomposes, the text where it does not", () => {
    expect(toFilterAIResult({ kind: "proposal", value: "{age} > 18", validation: passed() },
      { expression: "{age} > 18", title: "Adults", explanation: "" }, fields()), "#1")
      .toEqual({ status: "answer", conditions: [{ field: "age", operator: "greater", value: 18 }], title: "Adults" });
    expect(toFilterAIResult({ kind: "proposal", value: "{age} > 1 or {age} < 5", validation: passed() },
      { expression: "{age} > 1 or {age} < 5", title: "", explanation: "" }, fields()), "#2")
      .toEqual({ status: "expression", expression: "{age} > 1 or {age} < 5", title: "" });
  });
  test("blocked: the check's first error", () => {
    expect(toFilterAIResult({ kind: "blocked", value: "{country} = 'Germany'", validation: failed("not a choice") },
      { expression: "{country} = 'Germany'", title: "", explanation: "" }, fields())).toEqual({ status: "error", error: "not a choice" });
  });
  test("a reply or a question: an empty result with its text", () => {
    expect(toFilterAIResult({ kind: "reply", call: { id: "r", name: "reply", args: { kind: "refusal", text: "Not about this list." } } }, undefined, fields()), "#1")
      .toEqual({ status: "empty", explanation: "Not about this list." });
    expect(toFilterAIResult({ kind: "ask_user", call: { id: "a", name: "ask_user", args: { question: "Which date?" } } }, undefined, fields()), "#2")
      .toEqual({ status: "empty", explanation: "Which date?" });
    expect(toFilterAIResult({ kind: "reply", call: { id: "r", name: "reply", args: {} } }, undefined, fields()), "#3")
      .toEqual({ status: "empty", explanation: "" });
  });
  test("an error is an error; a cancelled request reports nothing", () => {
    expect(toFilterAIResult({ kind: "error", error: { code: "AUTH_FAILED", message: "Not authorized." } }, undefined, fields()), "#1")
      .toEqual({ status: "error", error: "Not authorized." });
    expect(toFilterAIResult({ kind: "cancelled" }, undefined, fields()), "#2").toBeUndefined();
  });
});
