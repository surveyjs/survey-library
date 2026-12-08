import { FunctionFactory } from "survey-core";
import { ILintRule, LintContext } from "../rule";
import { getFunctionOperands } from "../expression-utils";
import { ExpressionSite, isCarvedOutSite } from "../symbols";
import { ExpressionNameFixer } from "../name-fixer";
import { didYouMean } from "../message-utils";
import { SurveyLintFixReasons, SurveyLintReasons } from "../reasons";
import { setFix } from "../fix-utils";
import { ILintFix } from "../types";

const fixReasons = SurveyLintFixReasons["expression/unknown-function"];

function buildFix(fixer: ExpressionNameFixer, site: ExpressionSite, name: string,
  suggestion: string): ILintFix | undefined {
  if (isCarvedOutSite(site)) return undefined;
  return setFix(fixReasons.renameFunction, site.path, fixer.renameFunction(site.text, name, suggestion));
}

export const expressionUnknownFunctionRule: ILintRule = {
  id: "expression/unknown-function",
  defaultSeverity: "warning",
  run(ctx: LintContext): void {
    const functions = FunctionFactory.Instance;
    const known = Array.isArray(ctx.options.knownFunctions) ? ctx.options.knownFunctions : [];
    const isKnown = (name: string): boolean => {
      if (functions.hasFunction(name)) return true;
      return known.indexOf(name) > -1;
    };
    const candidates = functions.getAll().concat(known);
    const fixer = new ExpressionNameFixer(ctx.index.settings);
    ctx.forEachSite("parsed", site => {
      // a function is registered or not whatever an inArray filter's items hold
      getFunctionOperands(site.ast, true).forEach(fn => {
        const name = fn.functionName;
        if (!name || isKnown(name)) return;
        const suggestion = ExpressionNameFixer.getClosestNames(name, candidates, 1)[0];
        ctx.reportAtSite(site, {
          message: "The function \"" + name + "\" is not registered (in \"" + site.text + "\")." +
            didYouMean(suggestion, "Register it with FunctionFactory.Instance before linting," +
              " or list it in options.knownFunctions."),
          reason: SurveyLintReasons["expression/unknown-function"].notRegistered,
          messageData: { functionName: name, expression: site.text },
          suggestion: suggestion,
          fix: buildFix(fixer, site, name, suggestion),
        });
      });
    });
  },
};
