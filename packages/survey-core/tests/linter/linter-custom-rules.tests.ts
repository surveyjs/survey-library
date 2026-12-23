import { describe, test, expect } from "vitest";
import { Model, Serializer } from "survey-core";
import {
  applyFix, ILintCustomRule, ILintCustomRuleContext, ILintFinding, ILintFix, ILintProperty, lintSurvey,
} from "../../src/linter/index";

// A survey no built-in rule reports on, so whatever a test finds there is the custom rule's.
const clean = { elements: [{ type: "text", name: "q1" }] };

function reportAt(path: string, severity: any = "warning"): ILintCustomRule {
  return { id: "test/report", defaultSeverity: severity, run(ctx) { ctx.report({ message: "Reported.", path: path }); } };
}

function propertiesOf(json: any, options?: any): Array<ILintProperty> {
  let res: Array<ILintProperty>;
  const collect: ILintCustomRule = {
    id: "test/collect", defaultSeverity: "info", run(ctx) { res = ctx.properties.slice(); },
  };
  lintSurvey(json, { ...options, customRules: [collect] });
  return res;
}

// The host's allowlist - what its Property Grid shows. A class it does not list is not restricted.
const allowed: { [className: string]: Array<string> } = {
  survey: ["title", "pages", "elements"],
  page: ["name", "elements"],
  text: ["name", "title"],
};
const ALLOWLIST_ID = "acme/property-not-allowed";
const allowlistRule: ILintCustomRule = {
  id: ALLOWLIST_ID,
  defaultSeverity: "error",
  run(ctx) {
    ctx.properties.forEach(p => {
      const list = allowed[p.className];
      if (!list || list.indexOf(p.propertyName) > -1) return;
      ctx.report({
        message: "\"" + p.key + "\" is not allowed.",
        path: p.path,
        reason: "notAllowed",
        messageData: { key: p.key, className: p.className },
        elementName: p.elementName,
        elementType: p.elementType,
        fix: { reason: "removeKey", edits: [{ op: "remove", path: p.path }] },
      });
    });
  },
};

function notAllowed(json: any): Array<ILintFinding> {
  return lintSurvey(json, { customRules: [allowlistRule] }).findings.filter(f => f.ruleId === ALLOWLIST_ID);
}

describe("custom lint rules - an allowlist of properties", () => {
  test("a survey property the host does not allow is reported where it is written", () => {
    const json = { showTOC: true, elements: [{ type: "text", name: "q1" }] };
    // the runtime applies it and no built-in rule says a word: the gap the custom rule closes
    expect(new Model(json).showTOC).toBe(true);
    expect(lintSurvey(json).findings.filter(f => f.path === "showTOC")).toEqual([]);
    const findings = notAllowed(json);
    expect(findings.map(f => [f.severity, f.path, f.reason])).toEqual([["error", "showTOC", "notAllowed"]]);
    expect(findings[0].messageData).toEqual({ reason: "notAllowed", key: "showTOC", className: "survey" });
  });
  test("an element property is reported with its element", () => {
    const json = { elements: [{ type: "text", name: "q1", inputType: "number" }] };
    expect((<any>new Model(json).getQuestionByName("q1")).inputType).toBe("number");
    expect(notAllowed(json).map(f => [f.path, f.elementName, f.elementType]))
      .toEqual([["elements[0].inputType", "q1", "text"]]);
  });
  test("a property registered after the allowlist was written is not allowed", () => {
    Serializer.addProperty("survey", "acmeBanner:boolean");
    try {
      const json = { acmeBanner: true, elements: [{ type: "text", name: "q1" }] };
      expect((<any>new Model(json)).acmeBanner).toBe(true);
      expect(notAllowed(json).map(f => f.path)).toEqual(["acmeBanner"]);
    } finally {
      Serializer.removeProperty("survey", "acmeBanner");
    }
  });
  test("the fix removes the key, and the repaired JSON loads without it", () => {
    const json = { showTOC: true, elements: [{ type: "text", name: "q1" }] };
    const fixed = applyFix(json, notAllowed(json)[0].fix);
    expect(fixed).toEqual({ elements: [{ type: "text", name: "q1" }] });
    expect(new Model(fixed).showTOC).toBe(false);
    expect(notAllowed(fixed)).toEqual([]);
  });
});

describe("custom lint rules - ctx.properties", () => {
  test("a key written under a legacy alias carries the property's own name", () => {
    const json = { questions: [{ type: "text", name: "q1" }] };
    // the deserializer reads the alias as the property
    expect(new Model(json).getAllQuestions().map(q => q.name)).toEqual(["q1"]);
    expect(propertiesOf(json).filter(p => p.key === "questions")).toEqual([
      { className: "survey", propertyName: "elements", key: "questions", value: json.questions, path: "questions" },
    ]);
  });
  test("a column property belongs to the column class and names the column", () => {
    const json = { elements: [{ type: "matrixdynamic", name: "m1", columns: [{ name: "c1", title: "Column 1" }] }] };
    expect((<any>new Model(json).getQuestionByName("m1")).columns[0].title).toBe("Column 1");
    expect(propertiesOf(json).filter(p => p.path === "elements[0].columns[0].title")).toEqual([{
      className: "matrixdropdowncolumn", propertyName: "title", key: "title", value: "Column 1",
      path: "elements[0].columns[0].title", elementName: "c1", elementType: "matrixdropdowncolumn",
    }]);
  });
  test("a position marker, the type and an unknown key are not properties", () => {
    const pos = { start: 0, end: 1 };
    const json = { pos: pos, elements: [{ type: "text", name: "q1", nosuchprop: 1, pos: pos }] };
    // the deserializer drops the unknown key and takes the rest
    expect(new Model(json).jsonErrors.map(e => (<any>e).propertyName)).toEqual(["nosuchprop"]);
    expect(propertiesOf(json).map(p => p.path).sort()).toEqual(["elements", "elements[0].name"]);
  });
  test("an element written where an array belongs is walked without an index", () => {
    // the shape of NOT_AN_ARRAY_FIXTURES.elementsObject (lint-fixtures.ts), which
    // linter-runtime-parity compares against the deserializer
    const json = { pages: [{ name: "p1", elements: { type: "text", name: "q1", title: "T" } }] };
    // the deserializer wraps the object into a one-item array
    expect(new Model(json).getQuestionByName("q1").title).toBe("T");
    const entry = propertiesOf(json).filter(p => p.propertyName === "title")[0];
    expect(entry.path).toBe("pages[0].elements.title");
    expect(applyFix(json, { reason: "removeKey", edits: [{ op: "remove", path: entry.path }] }))
      .toEqual({ pages: [{ name: "p1", elements: { type: "text", name: "q1" } }] });
  });
  test("the list does not depend on the built-in property rules", () => {
    const json = { title: "S", elements: [{ type: "text", name: "q1", title: "Q" }] };
    const off = { rules: {
      "property/unknown": "off", "property/dead": "off", "property/invalid-value": "off",
      "property/not-an-array": "off", "property/required": "off",
    } };
    expect(propertiesOf(json, off).map(p => p.path).sort()).toEqual(["elements", "elements[0].name", "elements[0].title", "title"]);
    expect(propertiesOf(json, off)).toEqual(propertiesOf(json));
  });
  test("the list is built once per run, shared by the rules and never carried into the next run", () => {
    const seen: Array<ReadonlyArray<ILintProperty>> = [];
    const rule = (id: string): ILintCustomRule => ({ id: id, defaultSeverity: "info", run(ctx) { seen.push(ctx.properties); } });
    const rules = [rule("test/a"), rule("test/b")];
    lintSurvey({ title: "First" }, { customRules: rules });
    lintSurvey({ title: "Second" }, { customRules: rules });
    expect(seen[1]).toBe(seen[0]);
    expect(seen[2]).not.toBe(seen[0]);
    expect(seen[2].filter(p => p.key === "title").map(p => p.value)).toEqual(["Second"]);
  });
  test("one rule cannot change the list another rule reads", () => {
    let seen: Array<string>;
    const vandal: ILintCustomRule = {
      id: "test/vandal", defaultSeverity: "info",
      run(ctx) {
        try { (<any>ctx.properties).length = 0; } catch(e) { /* the list is frozen */ }
        try { (<any>ctx.properties[0]).className = "changed"; } catch(e) { /* so is every entry */ }
      },
    };
    const reader: ILintCustomRule = {
      id: "test/reader", defaultSeverity: "info", run(ctx) { seen = ctx.properties.map(p => p.className + " " + p.path); },
    };
    lintSurvey({ title: "S" }, { customRules: [vandal, reader] });
    expect(seen).toEqual(["survey title"]);
  });
});

describe("custom lint rules - severity, suppression and the result", () => {
  test("the default severity reaches the finding and the counts", () => {
    expect(lintSurvey(clean).findings).toEqual([]);
    const res = lintSurvey(clean, { customRules: [reportAt("elements[0]", "info")] });
    expect(res.findings.map(f => [f.ruleId, f.severity, f.path, f.message]))
      .toEqual([["test/report", "info", "elements[0]", "Reported."]]);
    expect(res.findings[0].messageData).toEqual({});
    expect([res.errorCount, res.warningCount, res.infoCount]).toEqual([0, 0, 1]);
  });
  test("options.rules overrides the default severity", () => {
    const res = lintSurvey(clean, { customRules: [reportAt("elements[0]")], rules: { "test/report": "error" } });
    expect(res.findings.map(f => f.severity)).toEqual(["error"]);
    expect(res.errorCount).toBe(1);
  });
  test("a rule that is off is never run", () => {
    let runs = 0;
    const rule: ILintCustomRule = { id: "test/off", defaultSeverity: "warning", run() { runs++; } };
    lintSurvey(clean, { customRules: [rule], rules: { "test/off": "off" } });
    lintSurvey(clean, { customRules: [{ ...rule, defaultSeverity: "off" }] });
    expect(runs).toBe(0);
    lintSurvey(clean, { customRules: [{ ...rule, defaultSeverity: "off" }], rules: { "test/off": "info" } });
    expect(runs).toBe(1);
  });
  test("suppress and reportSuppressed apply to a custom finding", () => {
    const byRule = lintSurvey(clean, {
      customRules: [reportAt("elements[0]")], suppress: [{ ruleId: "test/report" }], reportSuppressed: true,
    });
    expect(byRule.findings).toEqual([]);
    expect(byRule.suppressedCount).toBe(1);
    expect(byRule.suppressed.map(f => f.ruleId)).toEqual(["test/report"]);
    const byPath = lintSurvey(clean, { customRules: [reportAt("elements[0]")], suppress: [{ path: "elements[0].*" }] });
    expect(byPath.findings).toEqual([]);
    expect(byPath.suppressedCount).toBe(1);
  });
  test("custom findings are sorted together with the built-in ones", () => {
    const rule: ILintCustomRule = {
      id: "test/two", defaultSeverity: "warning",
      run(ctx) { ctx.report({ message: "Z", path: "z" }); ctx.report({ message: "Root", path: "" }); },
    };
    const res = lintSurvey({ elements: [{ type: "text", name: "q1", visibleIf: "{missing} = 1" }] }, { customRules: [rule] });
    expect(res.findings.filter(f => f.ruleId === "test/two" || f.ruleId === "reference/unknown").map(f => f.ruleId + " " + f.path))
      .toEqual(["test/two ", "reference/unknown elements[0].visibleIf", "test/two z"]);
  });
  test("ctx.json is the object the host passed", () => {
    const json = { elements: [{ type: "text", name: "q1" }] };
    let seen: any;
    lintSurvey(json, { customRules: [{ id: "test/json", defaultSeverity: "info", run(ctx) { seen = ctx.json; } }] });
    expect(seen).toBe(json);
  });
  test("a report keeps only the fields of a custom finding", () => {
    const rule: ILintCustomRule = {
      id: "test/fields", defaultSeverity: "warning",
      run(ctx) {
        ctx.report(<any>{
          message: "M", path: "elements[0]", ruleId: "other/rule", severity: "error",
          hint: { reason: "x", name: "y" }, reproduction: { steps: [] }, related: [],
        });
      },
    };
    const finding = lintSurvey(clean, { customRules: [rule] }).findings[0];
    expect([finding.ruleId, finding.severity]).toEqual(["test/fields", "warning"]);
    expect(finding.hint).toBeUndefined();
    expect(finding.reproduction).toBeUndefined();
    expect(finding.related).toBeUndefined();
  });
  test("a report through a stored context belongs to the rule it was handed to", () => {
    let stored: ILintCustomRuleContext;
    const first: ILintCustomRule = { id: "test/first", defaultSeverity: "warning", run(ctx) { stored = ctx; } };
    const second: ILintCustomRule = {
      id: "test/second", defaultSeverity: "info", run() { stored.report({ message: "Late.", path: "elements[0]" }); },
    };
    const res = lintSurvey(clean, { customRules: [first, second] });
    expect(res.findings.map(f => [f.ruleId, f.severity])).toEqual([["test/first", "warning"]]);
  });
  test("a rule's own report after one through a stored context is its own", () => {
    let stored: ILintCustomRuleContext;
    const first: ILintCustomRule = { id: "test/first", defaultSeverity: "warning", run(ctx) { stored = ctx; } };
    const second: ILintCustomRule = {
      id: "test/second", defaultSeverity: "info",
      run(ctx) {
        stored.report({ message: "Late.", path: "elements[0]" });
        ctx.report({ message: "Own.", path: "elements[0]" });
      },
    };
    const res = lintSurvey(clean, { customRules: [first, second] });
    expect(res.findings.map(f => [f.ruleId, f.severity, f.message]))
      .toEqual([["test/first", "warning", "Late."], ["test/second", "info", "Own."]]);
  });
  test("a suggestion and a non-empty related reach the finding", () => {
    const related = [{ path: "elements[0]", elementName: "q1" }, { path: "title" }];
    const rule: ILintCustomRule = {
      id: "test/pass", defaultSeverity: "warning",
      run(ctx) { ctx.report({ message: "M", path: "elements[0].name", suggestion: "q2", related: related }); },
    };
    const finding = lintSurvey(clean, { customRules: [rule] }).findings[0];
    expect(finding.suggestion).toBe("q2");
    expect(finding.related).toEqual(related);
  });
});

describe("custom lint rules - a call the host got wrong", () => {
  const run = (): void => undefined;
  const malformed: Array<{ title: string, customRules: any }> = [
    { title: "customRules that is not an array", customRules: { id: "test/x", defaultSeverity: "warning", run: run } },
    { title: "a rule that is not an object", customRules: [null] },
    { title: "a rule without an id", customRules: [{ defaultSeverity: "warning", run: run }] },
    { title: "a rule with an empty id", customRules: [{ id: "", defaultSeverity: "warning", run: run }] },
    { title: "a rule without run", customRules: [{ id: "test/x", defaultSeverity: "warning" }] },
    { title: "a rule with an unknown severity", customRules: [{ id: "test/x", defaultSeverity: "fatal", run: run }] },
    { title: "a rule spelling a built-in rule id", customRules: [{ id: "property/unknown", defaultSeverity: "warning", run: run }] },
    { title: "two rules with one id", customRules: [
      { id: "test/x", defaultSeverity: "warning", run: run }, { id: "test/x", defaultSeverity: "info", run: run },
    ] },
  ];
  malformed.forEach(item => {
    test(item.title + " is a TypeError", () => {
      expect(() => lintSurvey(clean, <any>{ customRules: item.customRules })).toThrow(TypeError);
    });
  });
  test("null, undefined and an empty array mean no custom rule", () => {
    [null, undefined, []].forEach(customRules => {
      expect(lintSurvey(clean, <any>{ customRules: customRules }).findings).toEqual([]);
    });
  });
  test("a report without a string message or path is a TypeError", () => {
    [undefined, { path: "elements[0]" }, { message: "M" }, { message: "M", path: 0 }].forEach(input => {
      const rule: ILintCustomRule = { id: "test/bad", defaultSeverity: "warning", run(ctx) { ctx.report(<any>input); } };
      expect(() => lintSurvey(clean, { customRules: [rule] })).toThrow(TypeError);
    });
  });
  test("an optional field of a report of the wrong type is a TypeError", () => {
    // the fields of the report, and the one the error names
    const wrong: Array<[any, string]> = [
      [{ reason: 1 }, "reason"], [{ elementName: 5 }, "elementName"], [{ elementType: true }, "elementType"],
      [{ suggestion: ["q1"] }, "suggestion"], [{ messageData: "data" }, "messageData"], [{ messageData: ["a"] }, "messageData"],
      [{ related: "elements[0]" }, "related"], [{ related: [null] }, "related[0]"],
      [{ related: [{ elementName: "q1" }] }, "related[0].path"],
      [{ related: [{ path: "elements[0]", elementName: 1 }] }, "related[0].elementName"],
      [{ fix: "remove" }, "fix"], [{ fix: { edits: [] } }, "fix.reason"], [{ fix: { reason: "r" } }, "fix.edits"],
      [{ fix: { reason: "r", edits: {} } }, "fix.edits"], [{ fix: { reason: "r", edits: [null] } }, "fix.edits[0]"],
      [{ fix: { reason: "r", edits: [{ op: "drop", path: "title" }] } }, "fix.edits[0].op"],
      [{ fix: { reason: "r", edits: [{ op: "remove", path: 0 }] } }, "fix.edits[0].path"],
      [{ fix: { reason: "r", edits: [{ op: "rename", path: "title" }] } }, "fix.edits[0].key"],
      [{ fix: { reason: "r", edits: [{ op: "set", path: "title" }] } }, "fix.edits[0].value"],
    ];
    wrong.forEach(([fields, field]) => {
      const rule: ILintCustomRule = {
        id: "test/bad", defaultSeverity: "warning",
        run(ctx) { ctx.report(<any>{ message: "M", path: "elements[0]", ...fields }); },
      };
      let caught: any;
      try {
        lintSurvey(clean, { customRules: [rule] });
      } catch(e) {
        caught = e;
      }
      expect(caught instanceof TypeError, JSON.stringify(fields)).toBe(true);
      expect(caught.message).toContain("reports a finding whose " + field + " is not ");
    });
  });
  test("null in an optional field of a report means it is not set", () => {
    const rule: ILintCustomRule = {
      id: "test/nulls", defaultSeverity: "warning",
      run(ctx) {
        ctx.report(<any>{
          message: "M", path: "elements[0]", reason: null, messageData: null, elementName: null,
          elementType: null, suggestion: null, fix: null, related: null,
        });
      },
    };
    expect(lintSurvey(clean, { customRules: [rule] }).findings).toEqual([
      { ruleId: "test/nulls", severity: "warning", message: "M", messageData: {}, path: "elements[0]" },
    ]);
  });
  test("a fix with each of the four ops is taken as it is", () => {
    const fix: ILintFix = { reason: "repair", edits: [
      { op: "set", path: "title", value: 1 }, { op: "remove", path: "showTOC" },
      { op: "rename", path: "questions", key: "elements" }, { op: "wrap", path: "pages[0].elements" },
    ] };
    const rule: ILintCustomRule = {
      id: "test/fix", defaultSeverity: "warning", run(ctx) { ctx.report({ message: "M", path: "", fix: fix }); },
    };
    expect(lintSurvey(clean, { customRules: [rule] }).findings[0].fix).toEqual(fix);
  });
  test("null is a value a set edit may write", () => {
    const rule: ILintCustomRule = {
      id: "test/null", defaultSeverity: "warning",
      run(ctx) { ctx.report({ message: "M", path: "", fix: { reason: "r", edits: [{ op: "set", path: "title", value: null }] } }); },
    };
    expect(lintSurvey(clean, { customRules: [rule] }).findings[0].fix.edits).toEqual([{ op: "set", path: "title", value: null }]);
  });
  test("a set edit that reuses a part of an annotated JSON carries no position markers", () => {
    // the shape the Creator's JSON tab lints: the marker of every object refers back to the object
    const annotate = (obj: any): any => {
      obj.pos = { start: 0, end: 1 };
      obj.pos.self = obj;
      return obj;
    };
    const choices = [annotate({ value: 1, text: annotate({ default: "One" }) }), annotate({ value: 2 }), 3];
    const json = annotate({ elements: [annotate({ type: "dropdown", name: "q1", choices: choices })] });
    const rule: ILintCustomRule = {
      id: "test/reuse", defaultSeverity: "warning",
      run(ctx) {
        const prop = ctx.properties.filter(p => p.propertyName === "choices")[0];
        const value = prop.value.filter((item: any) => item.value !== 2);
        ctx.report({ message: "M", path: prop.path, fix: { reason: "r", edits: [{ op: "set", path: prop.path, value: value }] } });
      },
    };
    const finding = lintSurvey(json, { customRules: [rule] }).findings.filter(f => f.ruleId === "test/reuse")[0];
    expect(finding.fix.edits[0].value).toEqual([{ value: 1, text: { default: "One" } }, 3]);
    // the linted JSON keeps its markers
    expect(choices[0].pos.self).toBe(choices[0]);
  });
  test("a pos key that is data and not a marker stays in a set edit", () => {
    const value = [{ pos: 3 }, { pos: { x: 1 } }];
    const rule: ILintCustomRule = {
      id: "test/data", defaultSeverity: "warning",
      run(ctx) { ctx.report({ message: "M", path: "", fix: { reason: "r", edits: [{ op: "set", path: "title", value: value }] } }); },
    };
    expect(lintSurvey(clean, { customRules: [rule] }).findings[0].fix.edits[0].value).toEqual([{ pos: 3 }, { pos: { x: 1 } }]);
  });
  test("a rule whose run returns a promise is a TypeError: rules run synchronously", () => {
    const rule: ILintCustomRule = { id: "test/async", defaultSeverity: "warning", run(): any { return Promise.resolve(); } };
    expect(() => lintSurvey(clean, { customRules: [rule] })).toThrow(TypeError);
  });
  test("the promise of an async run leaves no unhandled rejection behind", async () => {
    const unhandled: Array<any> = [];
    const onUnhandled = (reason: any): void => { unhandled.push(reason); };
    const rule: ILintCustomRule = {
      id: "test/async", defaultSeverity: "warning",
      // the late report throws: the run is over by then
      async run(ctx): Promise<void> { await Promise.resolve(); ctx.report({ message: "Late.", path: "" }); },
    };
    process.on("unhandledRejection", onUnhandled);
    try {
      expect(() => lintSurvey(clean, { customRules: [rule] })).toThrow(TypeError);
      await new Promise(resolve => setTimeout(resolve, 10));
    } finally {
      process.off("unhandledRejection", onUnhandled);
    }
    expect(unhandled).toEqual([]);
  });
  test("a context kept past its run reports nothing into the returned result", () => {
    let stored: ILintCustomRuleContext;
    const rule: ILintCustomRule = { id: "test/kept", defaultSeverity: "warning", run(ctx) { stored = ctx; } };
    const res = lintSurvey(clean, { customRules: [rule] });
    expect(() => stored.report({ message: "Late.", path: "elements[0]" })).toThrow(Error);
    expect(res.findings).toEqual([]);
    expect(res.warningCount).toBe(0);
  });
  test("an error thrown by a rule propagates out of lintSurvey unchanged", () => {
    const error = new Error("a bug in the host's rule");
    const rule: ILintCustomRule = { id: "test/throws", defaultSeverity: "warning", run() { throw error; } };
    let caught: any;
    try {
      lintSurvey(clean, { customRules: [rule] });
    } catch(e) {
      caught = e;
    }
    expect(caught).toBe(error);
  });
});
