import { SurveyModel } from "../src/survey";
import { FunctionFactory } from "../src/functionsfactory";

import { afterEach, describe, expect, test } from "vitest";

// An async function reads its parameters when it starts. A value it reads that changes before the
// function returns makes the result stale: the expression runs again with the new value, the stale
// result is not applied, and the function cache keeps it for the value it was computed from.
// The function below returns only when a test resolves the call, so the tests do not wait on timers.

class AsyncLookup {
  public calls: Array<any> = [];
  private pending: Array<() => void> = [];
  constructor(public readonly name: string, options: { useCache?: boolean, getResult?: (param: any) => any } = {}) {
    const getResult = options.getResult || ((param: any) => "result for " + param);
    const lookup = this;
    FunctionFactory.Instance.register({
      name, isAsync: true, useCache: options.useCache,
      // An async function gets returnResult on this
      func: function (this: { returnResult: (result: any) => void }, params: any[]) {
        const returnResult = this.returnResult;
        lookup.calls.push(params[0]);
        lookup.pending.push(() => returnResult(getResult(params[0])));
      }
    });
    lookups.push(this);
  }
  public get pendingCount(): number {
    return this.pending.length;
  }
  public resolveNext(): void {
    const resolve = this.pending.shift();
    if (!resolve) throw new Error("No pending call of " + this.name);
    resolve();
  }
  // Resolves the calls the resolved ones start as well
  public resolveAll(): void {
    while(this.pending.length > 0) {
      this.resolveNext();
    }
  }
  public clearCalls(): void {
    this.calls.splice(0);
  }
}
const lookups: Array<AsyncLookup> = [];
afterEach(() => {
  lookups.splice(0).forEach(lookup => FunctionFactory.Instance.unregister(lookup.name));
});

function createSurvey(json: any): { survey: SurveyModel, values: Array<string> } {
  const survey = new SurveyModel(json);
  const values = new Array<string>();
  survey.onValueChanged.add((_, options) => { if (options.name !== "id") values.push(options.name + "=" + options.value); });
  survey.onVariableChanged.add((_, options) => { values.push(options.name + "=" + options.value); });
  return { survey, values };
}

describe("An async expression and a value changed while its function runs, Bug#12548", () => {
  test("An expression question gets the result for the new value; the result for the old one is never applied", () => {
    const lookup = new AsyncLookup("lookup12548");
    const { survey, values } = createSurvey({
      elements: [{ type: "text", name: "id" }, { type: "expression", name: "expr", expression: "lookup12548({id})" }]
    });
    lookup.resolveAll();
    lookup.clearCalls();
    values.splice(0);

    survey.setValue("id", "a");
    survey.setValue("id", "b");
    expect(lookup.calls, "the second change waits for the running call").toEqual(["a"]);
    lookup.resolveNext();
    expect(lookup.calls, "the running call returned: the expression runs with the new value").toEqual(["a", "b"]);
    expect(survey.getValue("expr"), "the result for 'a' is not applied").toBe("result for undefined");
    expect(survey.getRunningAsyncOperations().map(item => item.owner), "the new run is reported, no gap between the runs").toEqual([survey.getQuestionByName("expr")]);
    lookup.resolveNext();
    expect(survey.getValue("expr")).toBe("result for b");
    expect(values).toEqual(["expr=result for b"]);
    expect(survey.getRunningAsyncOperations()).toEqual([]);
  });
  test("A calculated value gets the result for the new value; the result for the old one is never applied", () => {
    const lookup = new AsyncLookup("lookup12548");
    const { survey, values } = createSurvey({
      calculatedValues: [{ name: "calc", expression: "lookup12548({id})" }],
      elements: [{ type: "text", name: "id" }]
    });
    lookup.resolveAll();
    lookup.clearCalls();
    values.splice(0);

    survey.setValue("id", "a");
    survey.setValue("id", "b");
    expect(lookup.calls).toEqual(["a"]);
    lookup.resolveNext();
    expect(lookup.calls).toEqual(["a", "b"]);
    expect(survey.getVariable("calc"), "the result for 'a' is not applied").toBe("result for undefined");
    expect(survey.getRunningAsyncOperations().length, "the new run is reported, no gap between the runs").toBe(1);
    lookup.resolveNext();
    expect(survey.getVariable("calc")).toBe("result for b");
    expect(values).toEqual(["calc=result for b"]);
    expect(survey.getRunningAsyncOperations()).toEqual([]);
  });
  test("Several changes while the function runs: one more call, with the last value", () => {
    const lookup = new AsyncLookup("lookup12548");
    const { survey, values } = createSurvey({
      calculatedValues: [{ name: "calc", expression: "lookup12548({id})" }],
      elements: [{ type: "text", name: "id" }, { type: "expression", name: "expr", expression: "lookup12548({id})" }]
    });
    lookup.resolveAll();
    lookup.clearCalls();
    values.splice(0);

    survey.setValue("id", "a");
    survey.setValue("id", "b");
    survey.setValue("id", "c");
    survey.setValue("id", "d");
    lookup.resolveAll();
    expect(lookup.calls, "the calculated value and the question call it once each per value").toEqual(["a", "a", "d", "d"]);
    expect(survey.getVariable("calc")).toBe("result for d");
    expect(survey.getValue("expr")).toBe("result for d");
    expect(values.sort()).toEqual(["calc=result for d", "expr=result for d"]);
  });
  test("A new value without a cached result: the function runs again, and the result for the old value is cached", () => {
    const lookup = new AsyncLookup("lookup12548");
    const { survey, values } = createSurvey({
      calculatedValues: [{ name: "calc", expression: "lookup12548({id})" }],
      elements: [{ type: "text", name: "id" }, { type: "expression", name: "expr", expression: "lookup12548({id})" }]
    });
    lookup.resolveAll();
    lookup.clearCalls();
    values.splice(0);

    survey.setValue("id", "a");
    survey.setValue("id", "b");
    lookup.resolveAll();
    expect(lookup.calls).toEqual(["a", "a", "b", "b"]);
    expect(values.sort()).toEqual(["calc=result for b", "expr=result for b"]);

    lookup.clearCalls();
    survey.setValue("id", "a");
    expect(lookup.calls, "the results for 'a' came back and were cached").toEqual([]);
    expect(survey.getVariable("calc"), "no wait for a call").toBe("result for a");
    expect(survey.getValue("expr")).toBe("result for a");
    expect(survey.getRunningAsyncOperations()).toEqual([]);
  });
  test("A new value with a cached result: no call, the cached result is applied once the running call returns", () => {
    const lookup = new AsyncLookup("lookup12548");
    const { survey, values } = createSurvey({
      calculatedValues: [{ name: "calc", expression: "lookup12548({id})" }],
      elements: [{ type: "text", name: "id" }, { type: "expression", name: "expr", expression: "lookup12548({id})" }]
    });
    survey.setValue("id", "b");
    lookup.resolveAll();
    survey.setValue("id", "c");
    lookup.resolveAll();
    expect(survey.getValue("expr")).toBe("result for c");
    lookup.clearCalls();
    values.splice(0);

    survey.setValue("id", "a");
    survey.setValue("id", "b");
    expect(lookup.calls).toEqual(["a", "a"]);
    expect(survey.getValue("expr"), "the running call is not dropped: the cached result waits for it").toBe("result for c");
    expect(survey.getVariable("calc")).toBe("result for c");
    lookup.resolveAll();
    expect(lookup.calls, "the result for 'b' comes from the cache").toEqual(["a", "a"]);
    expect(survey.getVariable("calc")).toBe("result for b");
    expect(survey.getValue("expr")).toBe("result for b");
    expect(values.sort(), "the result for 'a' is never applied").toEqual(["calc=result for b", "expr=result for b"]);

    lookup.clearCalls();
    survey.setValue("id", "a");
    expect(lookup.calls, "the result for 'a' is cached too").toEqual([]);
    expect(survey.getValue("expr")).toBe("result for a");
  });
  test("A function registered without the cache is called again for a value it returned before", () => {
    const lookup = new AsyncLookup("lookup12548", { useCache: false });
    const { survey, values } = createSurvey({
      calculatedValues: [{ name: "calc", expression: "lookup12548({id})" }],
      elements: [{ type: "text", name: "id" }, { type: "expression", name: "expr", expression: "lookup12548({id})" }]
    });
    survey.setValue("id", "b");
    lookup.resolveAll();
    survey.setValue("id", "c");
    lookup.resolveAll();
    lookup.clearCalls();
    values.splice(0);

    survey.setValue("id", "a");
    survey.setValue("id", "b");
    lookup.resolveAll();
    expect(lookup.calls).toEqual(["a", "a", "b", "b"]);
    expect(values.sort()).toEqual(["calc=result for b", "expr=result for b"]);
  });
  test("A change of a value the expression does not read does not run it again", () => {
    // Without the cache: a cached result would hide an extra run with the same value
    const lookup = new AsyncLookup("lookup12548", { useCache: false });
    const { survey } = createSurvey({
      calculatedValues: [{ name: "calc", expression: "lookup12548({id})" }],
      elements: [
        { type: "text", name: "id" }, { type: "text", name: "other" },
        { type: "expression", name: "expr", expression: "lookup12548({id})" }
      ]
    });
    lookup.resolveAll();
    lookup.clearCalls();

    survey.setValue("id", "a");
    survey.setValue("other", "x");
    lookup.resolveAll();
    expect(lookup.calls).toEqual(["a", "a"]);
    expect(survey.getVariable("calc")).toBe("result for a");
    expect(survey.getValue("expr")).toBe("result for a");
  });
  test("An expression whose result changes a value it reads does not run again by itself", () => {
    const lookup = new AsyncLookup("lookup12548");
    const { survey } = createSurvey({
      elements: [{ type: "expression", name: "expr", expression: "lookup12548({expr})" }]
    });
    lookup.resolveAll();
    expect(lookup.calls).toEqual([undefined]);
    expect(survey.getValue("expr")).toBe("result for undefined");
    expect(survey.getRunningAsyncOperations()).toEqual([]);
  });
  test("visibleIf with an async function follows the last value", () => {
    const lookup = new AsyncLookup("isShown12548", { getResult: param => param === "show" });
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "id" }, { type: "text", name: "q", visibleIf: "isShown12548({id})" }]
    });
    const q = survey.getQuestionByName("q");
    lookup.resolveAll();
    expect(q.isVisible).toBe(false);
    const visibility = new Array<boolean>();
    survey.onQuestionVisibleChanged.add((_, options) => { visibility.push(options.visible); });
    lookup.clearCalls();

    survey.setValue("id", "show");
    survey.setValue("id", "hide");
    lookup.resolveAll();
    expect(lookup.calls).toEqual(["show", "hide"]);
    expect(q.isVisible).toBe(false);
    expect(visibility, "the question is not shown for the stale result").toEqual([]);
  });
  test("setValueExpression with an async function writes the result for the last value", () => {
    const lookup = new AsyncLookup("lookup12548");
    const { survey, values } = createSurvey({
      elements: [{ type: "text", name: "id" }, { type: "text", name: "q", setValueExpression: "lookup12548({id})" }]
    });
    lookup.resolveAll();
    lookup.clearCalls();
    values.splice(0);

    survey.setValue("id", "a");
    survey.setValue("id", "b");
    lookup.resolveAll();
    expect(lookup.calls).toEqual(["a", "b"]);
    expect(survey.getValue("q")).toBe("result for b");
    expect(values).toEqual(["q=result for b"]);
  });
  test("A calculated value that reads another async one gets the result for the other's new value", () => {
    const lookupA = new AsyncLookup("lookupA12548");
    const lookupB = new AsyncLookup("lookupB12548");
    const { survey } = createSurvey({
      calculatedValues: [
        { name: "b", expression: "lookupB12548({a})" },
        { name: "a", expression: "lookupA12548({id})" },
      ],
      elements: [{ type: "text", name: "id" }]
    });
    expect(lookupB.pendingCount, "'b' runs at load").toBe(1);
    lookupA.resolveAll();
    expect(survey.getVariable("a")).toBe("result for undefined");
    expect(lookupB.calls.length, "'b' waits for its running call").toBe(1);
    lookupB.resolveNext();
    expect(lookupB.calls.length).toBe(2);
    expect(lookupB.calls[1], "'b' runs again with the new 'a'").toBe("result for undefined");
    expect(survey.getVariable("b"), "the result for the old 'a' is not applied").toBeUndefined();
    lookupB.resolveAll();
    expect(survey.getVariable("b")).toBe("result for result for undefined");
    expect(survey.getRunningAsyncOperations()).toEqual([]);
  });
  test("An expression of a disposed survey does not run again when its function returns", () => {
    const lookup = new AsyncLookup("lookup12548");
    const { survey } = createSurvey({
      elements: [{ type: "text", name: "id" }, { type: "expression", name: "expr", expression: "lookup12548({id})" }]
    });
    lookup.resolveAll();
    lookup.clearCalls();

    survey.setValue("id", "a");
    survey.setValue("id", "b");
    survey.dispose();
    lookup.resolveAll();
    expect(lookup.calls).toEqual(["a"]);
  });
  test("A calculated value whose expression changes while its function runs gets the result of the new expression", () => {
    const lookupA = new AsyncLookup("lookupA12548");
    const lookupB = new AsyncLookup("lookupB12548", { getResult: param => "B for " + param });
    const { survey, values } = createSurvey({
      calculatedValues: [{ name: "calc", expression: "lookupA12548({id})" }],
      elements: [{ type: "text", name: "id" }]
    });
    lookupA.resolveAll();
    lookupA.clearCalls();
    values.splice(0);

    survey.setValue("id", "a");
    survey.calculatedValues[0].expression = "lookupB12548({id})";
    expect(lookupB.calls, "the new expression waits for the running call").toEqual([]);
    lookupA.resolveNext();
    expect(lookupB.calls, "the running call returned: the new expression runs").toEqual(["a"]);
    lookupB.resolveAll();
    expect(survey.getVariable("calc")).toBe("B for a");
    expect(values, "the result of the old expression is never applied").toEqual(["calc=B for a"]);
    expect(survey.getRunningAsyncOperations()).toEqual([]);
  });
  test("An expression that reads no value does not run again while its function runs", () => {
    const lookup = new AsyncLookup("lookup12548", { useCache: false });
    const { survey } = createSurvey({
      elements: [{ type: "text", name: "other" }, { type: "expression", name: "expr", expression: "lookup12548('x')" }]
    });
    expect(lookup.calls, "the expression runs at load").toEqual(["x"]);
    // A full pass: no changed keys tell that the expression may be skipped
    survey.data = { other: 1 };
    lookup.resolveAll();
    expect(lookup.calls).toEqual(["x"]);
    expect(survey.getValue("expr")).toBe("result for x");
  });
  test("A setValueExpression whose values did not change does not run again while its function runs", () => {
    const lookup = new AsyncLookup("lookup12548", { useCache: false });
    const { survey } = createSurvey({
      elements: [
        { type: "text", name: "id" }, { type: "text", name: "other" },
        { type: "text", name: "q", setValueExpression: "lookup12548({id})" }
      ]
    });
    lookup.resolveAll();
    lookup.clearCalls();

    survey.setValue("id", "a");
    survey.setValue("other", "x");
    lookup.resolveAll();
    expect(lookup.calls, "the trigger keys of the second change hold 'other' only").toEqual(["a"]);
    expect(survey.getValue("q")).toBe("result for a");
  });
  test("defaultValueExpression: a clear while its function runs gets the default for the cleared values", () => {
    const lookup = new AsyncLookup("lookup12548");
    const { survey, values } = createSurvey({
      elements: [{ type: "text", name: "id" }, { type: "text", name: "q", defaultValueExpression: "lookup12548({id})" }]
    });
    lookup.resolveAll();
    expect(survey.getValue("q")).toBe("result for undefined");
    lookup.clearCalls();
    values.splice(0);

    survey.setValue("id", "a");
    expect(lookup.calls).toEqual(["a"]);
    survey.clear();
    lookup.resolveAll();
    expect(survey.getValue("id")).toBeUndefined();
    expect(survey.getValue("q"), "the default for the cleared 'id'").toBe("result for undefined");
    expect(values, "the result for 'a' is never applied").not.toContain("q=result for a");
  });
});
