import { ILintRule, LintContext } from "../rule";
import { ExpressionNameFixer } from "../name-fixer";
import { didYouMean } from "../message-utils";
import { SurveyLintFixReasons, SurveyLintReasons } from "../reasons";
import { setFix } from "../fix-utils";

const reasons = SurveyLintReasons["trigger/unknown-type"];
const fixReasons = SurveyLintFixReasons["trigger/unknown-type"];

export const triggerUnknownTypeRule: ILintRule = {
  id: "trigger/unknown-type",
  defaultSeverity: "warning",
  run(ctx: LintContext): void {
    const knownTypes = ctx.metadata.getTriggerTypes();
    ctx.index.triggers.forEach(trigger => {
      if (!!ctx.metadata.getTriggerDef(trigger.type)) return;
      const suggestion = trigger.type ? ExpressionNameFixer.getClosestNames(trigger.type, knownTypes, 1)[0] : undefined;
      const reason = trigger.type ? reasons.unknownType : reasons.noType;
      const message = trigger.type
        ? "The trigger type \"" + trigger.type + "\" is not known."
        : "The trigger has no type.";
      ctx.report({
        message: message + didYouMean(suggestion, "A misspelled type is silently dropped at" +
          " runtime; a custom trigger is not covered by the linter's target and cycle checks."),
        path: trigger.path,
        reason: reason,
        messageData: { type: trigger.type, known: knownTypes },
        elementType: "trigger",
        suggestion: suggestion,
        // the key is written, whatever the author spelled in it: messageData.type is already
        // normalized and is not what stands in the document
        fix: setFix(fixReasons.setType, trigger.path + ".type", suggestion),
      });
    });
  },
};
