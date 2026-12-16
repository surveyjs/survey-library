import { describe, test, expect } from "vitest";
import { ConditionsParser } from "../../src/conditions/conditionsParser";
import { expressionGuideSections, expressionGuideVersion } from "../../src/ai/expression-guide";
import { getExpressionFunctions } from "../../src/ai/expression-context";
import { FunctionFactory } from "../../src/functionsfactory";
import { filterGuideSections, renderExpressionSyntax, renderFilterFunctions, surveyCorePrompts } from "survey-core/ai/prompts";
import { buildAIPrompt, mergeAIPrompts, prepareAIStep } from "survey-core/ai";

// survey-core/ai/prompts: the prompts of survey-core's AI features (the Filter Control's "filter" context), data only.
const files = surveyCorePrompts.files;
const filterRequest = (): any => ({ protocol: "1.0", client: { name: "survey-core" }, contextType: "filter", mode: "propose",
  requestId: "q1", conversationId: "c1", step: 0, locale: { ui: "de", editing: "de" },
  messages: [{ role: "user", text: "adults", context: { kind: "filter", currentValue: "", fields: [] } }] });
const filterPrompt = () => buildAIPrompt(prepareAIStep(mergeAIPrompts(surveyCorePrompts), filterRequest()).plan, filterRequest());

describe("survey-core/ai/prompts: the filter context", () => {
  test("a self-contained bundle: it merges alone", () => {
    const set = mergeAIPrompts(surveyCorePrompts);
    expect([surveyCorePrompts.name, set.protocol, Object.keys(set.contexts)]).toEqual(["survey-core", ["1.0"], ["filter"]]);
  });
  test("its safety text, syntax, functions and root, then its locale line", () => {
    const system = filterPrompt().system;
    ["contexts/filter/safety.md", "contexts/filter/expression-syntax.md", "contexts/filter/functions.md", "contexts/filter/root.md"]
      .forEach(f => expect(system, f).toContain(files[f].trim()));
    expect(system.endsWith("The UI locale is \"de\"; the survey locale is \"de\"."), "#locale").toBe(true);
  });
  test("the tools: propose_filter, ask_user and reply; each lists the filter context", () => {
    expect(filterPrompt().tools.map(t => t.name), "#1").toEqual(["ask_user", "propose_filter", "reply"]);
    surveyCorePrompts.tools["1.0"].forEach(t => expect(t.contextTypes, t.name).toContain("filter"));
  });
  test("propose_filter: a client write of propose mode whose value must parse", () => {
    const tool = surveyCorePrompts.tools["1.0"].filter(t => t.name === "propose_filter")[0];
    expect([tool.side, tool.kind, tool.modes, tool.parseArg]).toEqual(["client", "write", ["propose"], "value"]);
  });
  test("the texts have LF line ends whatever git checked out", () => {
    Object.keys(files).forEach(f => expect(files[f].indexOf("\r"), f).toBe(-1));
  });
  test("expression-syntax.md of the filter: only the sections a filter needs", () => {
    const text = files["contexts/filter/expression-syntax.md"];
    expressionGuideSections.forEach(s => expect(text.indexOf("## " + s.title + "\n") > -1, s.title).toBe(filterGuideSections.indexOf(s.title) > -1));
  });
  test("functions.md lists survey-core's synchronous functions", () => {
    const text = files["contexts/filter/functions.md"];
    const fns = getExpressionFunctions().filter(f => !f.isCustom);
    expect(fns.filter(f => !f.isAsync).length > 10, "#1").toBe(true);
    fns.filter(f => !f.isAsync).forEach(f => expect(text, f.name).toContain("- " + (f.signature || f.name + "()")));
    fns.filter(f => f.isAsync).forEach(f => expect(text, f.name).not.toContain("- " + (f.signature || f.name + "()")));
  });
  test("an application's own function is not offered: the AI server, which does not know it, builds the same prompt", () => {
    FunctionFactory.Instance.register("myAppFunction", () => 1);
    try {
      expect(renderFilterFunctions(getExpressionFunctions())).not.toContain("myAppFunction");
    } finally {
      FunctionFactory.Instance.unregister("myAppFunction");
    }
  });
  test("every example of root.md parses", () => {
    const examples: Array<string> = [];
    const re = /^- (?:fields|text) form: `(.+?)`/gm;
    let m: RegExpExecArray;
    while((m = re.exec(files["contexts/filter/root.md"])) !== null) examples.push(m[1]);
    expect(examples.length, "#1").toBe(12);
    examples.forEach(e => expect(new ConditionsParser().parseExpression(e), e).toBeTruthy());
  });
  test("root.md: the question to a respondent names the candidate fields by their titles", () => {
    expect(files["contexts/filter/root.md"]).toMatch(/question[^.]*names the candidate fields by their titles/);
  });
  test("renderExpressionSyntax renders every section of the guide (Survey Creator renders its own from it)", () => {
    const text = renderExpressionSyntax(expressionGuideSections, expressionGuideVersion);
    expect(text.indexOf("# Expression syntax\n"), "#1").toBe(0);
    expressionGuideSections.forEach(s => expect(text, s.title).toContain("## " + s.title + "\n"));
  });
});
