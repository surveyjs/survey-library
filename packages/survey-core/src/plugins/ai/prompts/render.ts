import type { IExpressionContextFunction, IExpressionGuideSection } from "survey-core";

// The expression syntax for a prompt: survey-core's parser-tested guide (expressionGuideSections) as markdown. Survey
// Creator's prompts render the whole guide, a filter's only filterGuideSections.
export function renderExpressionSyntax(sections: Array<IExpressionGuideSection>, guideVersion: string): string {
  const lines: Array<string> = [
    "# Expression syntax",
    "",
    "Generated from survey-core expressionGuideSections (guide version " + guideVersion + "). Every example marked",
    "valid parses with the SurveyJS expression parser; every example marked invalid does not.",
    "",
  ];
  sections.forEach(section => {
    lines.push("## " + section.title, "", section.text, "");
    section.examples.forEach(ex => {
      const note = ex.note ? " - " + ex.note : "";
      lines.push("- " + (ex.isValid ? "valid" : "INVALID") + ": `" + ex.expression + "`" + note);
    });
    lines.push("");
  });
  return lines.join("\n");
}

// the sections of the expression guide a filter needs: the ones about survey questions (references, scopes, derived
// keys) do not apply to the fields of a list
export const filterGuideSections: Array<string> = ["Literals", "Comparison", "Logic", "Empty values", "Several values", "Arithmetic", "Functions"];

// The functions a filter may call: survey-core's own synchronous ones. A filter over records waits for none, and an
// application's own functions are left out: the AI server, which knows none of them, builds the same prompt.
export function renderFilterFunctions(functions: Array<IExpressionContextFunction>): string {
  const lines: Array<string> = ["# Functions you may call", "", "Generated from the functions registered in survey-core. Call only these.", ""];
  functions.filter(f => !f.isAsync && !f.isCustom)
    .forEach(f => lines.push("- " + (f.signature || f.name + "()") + (f.description ? " - " + f.description : "")));
  return lines.join("\n") + "\n";
}
