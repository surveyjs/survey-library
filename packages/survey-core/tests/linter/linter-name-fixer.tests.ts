import { describe, test, expect } from "vitest";
import { ExpressionNameFixer, IExpressionNameFix } from "../../src/linter/index";
import { withSettings } from "./lint-test-helpers";

const closest = ExpressionNameFixer.getClosestNames;

describe("ExpressionNameFixer.getClosestNames", () => {
  test("a name of up to five characters gets candidates one edit away", () => {
    expect(closest("ab", ["ac", "xy"])).toEqual(["ac"]);
    expect(closest("abcde", ["abcdx"])).toEqual(["abcdx"]);
    expect(closest("abcde", ["abcxy"])).toEqual([]);
  });
  test("a name of six characters or more gets candidates two edits away, never three", () => {
    expect(closest("abcdef", ["abcdxy"])).toEqual(["abcdxy"]);
    expect(closest("abcdefghijkl", ["abcdefghixyz"])).toEqual([]);
  });
  test("one name by default, the alphabetically first of a tie", () => {
    expect(closest("q3", ["q4", "q2", "q1"])).toEqual(["q1"]);
    expect(closest("q3", ["q4", "q2", "q1"], 1)).toEqual(["q1"]);
  });
  test("maxCount names, nearest first, ties alphabetical", () => {
    expect(closest("count", ["counts", "zount", "Count", "amount"], 3)).toEqual(["Count", "counts", "zount"]);
    expect(closest("q5", ["q4", "q2", "q1", "q3"], 3)).toEqual(["q1", "q2", "q3"]);
  });
  test("case is ignored, the candidate's casing is kept, and names equal but for case are one name", () => {
    expect(closest("FIRSTNAM", ["firstName"])).toEqual(["firstName"]);
    expect(closest("q1x", ["Q1", "q1", "q1y"], 3)).toEqual(["Q1", "q1y"]);
    expect(closest("q1x", ["q1", "q1"], 3)).toEqual(["q1"]);
  });
  test("no name, no candidates or a maxCount below one find nothing", () => {
    expect(closest("", ["a"])).toEqual([]);
    expect(closest("a", [])).toEqual([]);
    expect(closest("a", <any>undefined)).toEqual([]);
    expect(closest("q1x", ["q1"], 0)).toEqual([]);
    expect(closest("q5", ["q1", "q2", "q3"], 1.5)).toEqual(["q1"]);
    expect(closest("q1x", ["", <any>undefined, "q1"])).toEqual(["q1"]);
  });
});

describe("ExpressionNameFixer.fixReference", () => {
  const fixer = new ExpressionNameFixer({ expressionVariableStartDelimiter: "{", expressionVariableEndDelimiter: "}",
    expressionDisableConversionChar: "#", expressionElementPropertyPrefix: "$", expressionVariables: { unwrapPostfix: "-unwrapped" } });

  test("behind a scope prefix only the name after it is matched, and the prefix is never respelled", () => {
    expect(fixer.fixReference("{row.colx} > 1", "row.colx", ["q1", "row.col1", "row.col2"], 3)).toEqual(<Array<IExpressionNameFix>>[
      { name: "row.col1", text: "{row.col1} > 1" },
      { name: "row.col2", text: "{row.col2} > 1" },
    ]);
    expect(fixer.fixReference("{panel.qx} = 'a'", "panel.qx", ["panel.q1", "q1"], 3)).toEqual([
      { name: "panel.q1", text: "{panel.q1} = 'a'" },
    ]);
    expect(fixer.fixReference("{Row.colx} > 1", "Row.colx", ["row.col1"])).toEqual([
      { name: "row.col1", text: "{Row.col1} > 1" },
    ]);
    expect(fixer.fixReference("{row.cx} > 1", "row.cx", ["row.col1", "rows"], 3)).toEqual([]);
    expect(fixer.fixReference("{panel.qx} = 1", "panel.qx", ["panel.question1", "panel1"], 3)).toEqual([]);
  });
  test("the cutoff behind a scope prefix is the one of the name after it", () => {
    expect(fixer.fixReference("{row.coxy} > 1", "row.coxy", ["row.col1"])).toEqual([]);
    expect(fixer.fixReference("{row.column1x} > 1", "row.column1x", ["row.column12"])).toEqual([
      { name: "row.column12", text: "{row.column12} > 1" },
    ]);
  });
  test("a scope prefix with no candidate under it is matched as a name from its root", () => {
    expect(fixer.fixReference("{panel.abc} > 1", "panel.abc", ["panels"])).toEqual([
      { name: "panels", text: "{panels.abc} > 1" },
    ]);
  });
  test("a dotted name is matched as a whole, the longest run of segments first", () => {
    expect(fixer.fixReference("{address.cty} notempty", "address.cty", ["address", "address.city"])).toEqual([
      { name: "address.city", text: "{address.city} notempty" },
    ]);
    expect(fixer.fixReference("{q1x.a} = 1", "q1x.a", ["q1"])).toEqual([{ name: "q1", text: "{q1.a} = 1" }]);
  });
  test("an index, a trailing .length and the unwrap postfix stay as written", () => {
    expect(fixer.fixReference("{q1x[0].a} = 1", "q1x[0].a", ["q1"])).toEqual([{ name: "q1", text: "{q1[0].a} = 1" }]);
    expect(fixer.fixReference("{q1x.length} > 2", "q1x.length", ["q1"])).toEqual([{ name: "q1", text: "{q1.length} > 2" }]);
    expect(fixer.fixReference("{q1x-unwrapped} = 1", "q1x-unwrapped", ["q1"])).toEqual([
      { name: "q1", text: "{q1-unwrapped} = 1" },
    ]);
  });
  test("a token with the conversion char is rewritten and keeps the char", () => {
    expect(fixer.fixReference("{#q1x} + {q1x}", "q1x", ["q1"])).toEqual([{ name: "q1", text: "{#q1} + {q1}" }]);
    expect(fixer.fixReference("{#q1x} + {q1x}", "#q1x", ["q1"])).toEqual([{ name: "q1", text: "{#q1} + {q1}" }]);
  });
  test("custom delimiters are given to the fixer or read from survey-core settings when it is built", () => {
    const custom = new ExpressionNameFixer({ expressionVariableStartDelimiter: "[[", expressionVariableEndDelimiter: "]]" });
    expect(custom.fixReference("[[q1x]] > 1 and {q1x} > 1", "q1x", ["q1"])).toEqual([
      { name: "q1", text: "[[q1]] > 1 and {q1x} > 1" },
    ]);
    withSettings({ expressionVariableDelimiters: { start: "<<", end: ">>" } }, () => {
      expect(new ExpressionNameFixer().fixReference("<<q1x>> > 1", "q1x", ["q1"])).toEqual([
        { name: "q1", text: "<<q1>> > 1" },
      ]);
    });
  });
  test("{q1} is never matched inside {q10}", () => {
    expect(fixer.fixReference("{q1} + {q10} + {q1.a}", "q1", ["q2"])).toEqual([
      { name: "q2", text: "{q2} + {q10} + {q1.a}" },
    ]);
  });
  test("every occurrence of the reference is replaced, whatever its case", () => {
    expect(fixer.fixReference("{q1x} + {q1x} * 2 > {q1x}", "q1x", ["q1"])).toEqual([
      { name: "q1", text: "{q1} + {q1} * 2 > {q1}" },
    ]);
    expect(fixer.fixReference("{Q1x} + {#q1X} + {q1x0}", "q1x", ["q1"])).toEqual([
      { name: "q1", text: "{q1} + {#q1} + {q1x0}" },
    ]);
  });
  test("a typo after an indexed container respells only the name after it, and the reference's index stays", () => {
    expect(fixer.fixReference("{m[0].colx} = 1", "m[0].colx", ["m[0].col1", "m[0].col2", "m", "m.col1"], 3)).toEqual([
      { name: "m[0].col1", text: "{m[0].col1} = 1" },
      { name: "m[0].col2", text: "{m[0].col2} = 1" },
    ]);
    expect(fixer.fixReference("{m[1].colx} = 1", "m[1].colx", ["m[0].col1"])).toEqual([
      { name: "m[1].col1", text: "{m[1].col1} = 1" },
    ]);
    expect(fixer.fixReference("{pd[0].innr} notempty", "pd[0].innr", ["pd[0].inner", "pd"])).toEqual([
      { name: "pd[0].inner", text: "{pd[0].inner} notempty" },
    ]);
    expect(fixer.fixReference("{M[0].colx} = 1", "M[0].colx", ["m[0].col1"])).toEqual([
      { name: "M[0].col1", text: "{M[0].col1} = 1" },
    ]);
    expect(fixer.fixReference("{pd[1].m[2].colx} = 1", "pd[1].m[2].colx", ["pd[0].m[0].col1", "pd[0].q1"])).toEqual([
      { name: "pd[1].m[2].col1", text: "{pd[1].m[2].col1} = 1" },
    ]);
    expect(fixer.fixReference("{panel.m[0].colx} = 1", "panel.m[0].colx", ["panel.m[0].col1", "m[0].col2"])).toEqual([
      { name: "panel.m[0].col1", text: "{panel.m[0].col1} = 1" },
    ]);
  });
  test("after an indexed container the cutoff is the one of the name after it, and nothing close gives no fix", () => {
    expect(fixer.fixReference("{m[0].coxy} = 1", "m[0].coxy", ["m[0].col1", "mx"], 3)).toEqual([]);
    expect(fixer.fixReference("{m[1].col1} = 1", "m[1].col1", ["m[0].col1", "m[0].col2"])).toEqual([
      { name: "m[1].col2", text: "{m[1].col2} = 1" },
    ]);
  });
  test("a typo in an indexed container is matched against the candidates' containers", () => {
    expect(fixer.fixReference("{mm[0].col1} = 1", "mm[0].col1", ["m[0].col1", "m[0].col2"], 3)).toEqual([
      { name: "m", text: "{m[0].col1} = 1" },
    ]);
    expect(fixer.fixReference("{mm[0]} = 1", "mm[0]", ["m[0].col1"])).toEqual([{ name: "m", text: "{m[0]} = 1" }]);
    expect(fixer.fixReference("{mx} = 1", "mx", ["m[0].col1"])).toEqual([]);
    expect(fixer.fixReference("{pd[0].mm[1].col1} = 1", "pd[0].mm[1].col1", ["pd[0].m[0].col1"])).toEqual([
      { name: "pd[0].m", text: "{pd[0].m[1].col1} = 1" },
    ]);
  });
  test("after an indexed container a trailing .length and the conversion char stay", () => {
    expect(fixer.fixReference("{m[0].colx.length} > 1", "m[0].colx.length", ["m[0].col1"])).toEqual([
      { name: "m[0].col1", text: "{m[0].col1.length} > 1" },
    ]);
    expect(fixer.fixReference("{#m[0].colx} = 1", "#m[0].colx", ["m[0].col1"])).toEqual([
      { name: "m[0].col1", text: "{#m[0].col1} = 1" },
    ]);
  });
  test("an empty or missing candidate is skipped", () => {
    expect(fixer.fixReference("{m[0].colx} = 1", "m[0].colx", [<any>undefined, <any>null, "", "m[0].col1"], 3)).toEqual([
      { name: "m[0].col1", text: "{m[0].col1} = 1" },
    ]);
  });
  test("a reference inside a string literal is left as written", () => {
    expect(fixer.fixReference("{frut} = 'x {frut} y'", "frut", ["fruit"])).toEqual([
      { name: "fruit", text: "{fruit} = 'x {frut} y'" },
    ]);
    expect(fixer.fixReference("{frut} = \"x {frut}\" or {frut} = 'it\\'s {frut}' or {frut} = 'a\\b' + {frut}", "frut", ["fruit"])).toEqual([
      { name: "fruit", text: "{fruit} = \"x {frut}\" or {fruit} = 'it\\'s {frut}' or {fruit} = 'a\\b' + {fruit}" },
    ]);
    expect(fixer.fixReference("{frut} = 'x {frut}", "frut", ["fruit"])).toEqual([
      { name: "fruit", text: "{fruit} = 'x {frut}" },
    ]);
    expect(fixer.fixReference("{a'b} = {frut}", "frut", ["fruit"])).toEqual([
      { name: "fruit", text: "{a'b} = {fruit}" },
    ]);
    expect(fixer.renameReference("{q1x} = '{q1x}'", "q1x", "q1")).toBe("{q1} = '{q1x}'");
    const custom = new ExpressionNameFixer({ expressionVariableStartDelimiter: "[[", expressionVariableEndDelimiter: "]]" });
    expect(custom.fixReference("[[frut]] = 'x [[frut]]'", "frut", ["fruit"])).toEqual([
      { name: "fruit", text: "[[fruit]] = 'x [[frut]]'" },
    ]);
  });
  test("piped text has no string literals: renameTextReference respells after an apostrophe or inside an attribute", () => {
    expect(fixer.renameTextReference("Don't miss {frut}!", "frut", "fruit")).toBe("Don't miss {fruit}!");
    expect(fixer.renameTextReference("<a href='{frut}'>it's {Frut}</a>", "frut", "fruit")).toBe("<a href='{fruit}'>it's {Frut}</a>");
    expect(fixer.renameTextReference("{q1}", "frut", "fruit")).toBeUndefined();
  });
  test("a reference that stands only inside a string literal gets no fix", () => {
    expect(fixer.fixReference("{q1} = 'x {frut} y'", "frut", ["fruit"])).toEqual([]);
  });
  test("renameReference keeps case: the linter reports each spelling on its own", () => {
    expect(fixer.renameReference("{Q1x} + {q1x}", "q1x", "q1")).toBe("{Q1x} + {q1}");
  });
  test("a candidate the reference already names takes no place among the fixes", () => {
    expect(fixer.fixReference("{q1} + 1", "q1", ["q1", "q2"])).toEqual([{ name: "q2", text: "{q2} + 1" }]);
  });
  test("nothing to fix answers an empty array", () => {
    expect(fixer.fixReference("{q1x} > 1", "q1x", ["abc"])).toEqual([]);
    expect(fixer.fixReference("{q1x} > 1", "q1x", [])).toEqual([]);
    expect(fixer.fixReference("{q2x} > 1", "q1x", ["q1"])).toEqual([]);
    expect(fixer.fixReference("{$q1x.isVisible}", "$q1x.isVisible", ["$q1"])).toEqual([]);
    expect(fixer.fixReference("{q1:x}", "q1:x", ["q1:y"])).toEqual([]);
    expect(fixer.fixReference("", "q1x", ["q1"])).toEqual([]);
    expect(fixer.fixReference("{q1x}", "", ["q1"])).toEqual([]);
  });
});

describe("ExpressionNameFixer.fixFunction", () => {
  const fixer = new ExpressionNameFixer();

  test("every call is respelled, and the same word in a string or a longer name is left alone", () => {
    expect(fixer.fixFunction("iff({a} > 1, 'iff', myiff(1)) + obj.iff(2) + iff ({b})", "iff", ["iif", "sum"])).toEqual([
      { name: "iif", text: "iif({a} > 1, 'iff', myiff(1)) + obj.iff(2) + iif ({b})" },
    ]);
  });
  test("a call inside a string literal is left as written, with either quote", () => {
    expect(fixer.fixFunction("iff(1, 2, 'iff(')", "iff", ["iif"])).toEqual([{ name: "iif", text: "iif(1, 2, 'iff(')" }]);
    expect(fixer.fixFunction("iff(\"iff(\") + iff('\\'iff(') + 'iff(", "iff", ["iif"])).toEqual([
      { name: "iif", text: "iif(\"iff(\") + iif('\\'iff(') + 'iff(" },
    ]);
    expect(fixer.fixFunction("'iff(1)' + \"iff(2)\"", "iff", ["iif"])).toEqual([]);
  });
  test("maxCount fixes, nearest first", () => {
    expect(fixer.fixFunction("avgg({a})", "avgg", ["avggg", "avg", "sum", "Avgg", "agg"], 3)).toEqual([
      { name: "Avgg", text: "Avgg({a})" },
      { name: "agg", text: "agg({a})" },
      { name: "avg", text: "avg({a})" },
    ]);
  });
  test("a candidate the call already names takes no place among the fixes", () => {
    expect(fixer.fixFunction("iif(1)", "iif", ["iif", "iff"])).toEqual([{ name: "iff", text: "iff(1)" }]);
    expect(fixer.renameFunction("iif(1)", "iif", "iif")).toBeUndefined();
  });
  test("nothing to fix answers an empty array", () => {
    expect(fixer.fixFunction("iff({a})", "iff", ["sum"])).toEqual([]);
    expect(fixer.fixFunction("'iff' + myiff(1)", "iff", ["iif"])).toEqual([]);
    expect(fixer.fixFunction("", "iff", ["iif"])).toEqual([]);
  });
});
