import { Serializer } from "survey-core";
import { ExpressionNameFixer } from "../name-fixer";
import { ILintRule, LintContext } from "../rule";
import { equalsCI, nameCandidates, resolveCarryForwardSource } from "../expression-utils";
import { getEffectiveType } from "../symbols";
import { SurveyLintFixReasons, SurveyLintHintReasons, SurveyLintReasons } from "../reasons";
import { setFix } from "../fix-utils";
import { getItemFields } from "../record-fields";
import { isNameScopeMode } from "../name-scopes";

const reasons = SurveyLintReasons["choices/dead-source"];
const fixReasons = SurveyLintFixReasons["choices/dead-source"];

// carry-forward sources that provide an array of objects to pick fields from
const ARRAY_SOURCE_TYPES = new Set<string>(["matrixdynamic", "matrixdropdown", "paneldynamic"]);

export const choicesDeadSourceRule: ILintRule = {
  id: "choices/dead-source",
  defaultSeverity: "error",
  run(ctx: LintContext): void {
    ctx.index.allElements.forEach(record => {
      const info = record.choicesInfo;
      if (!info || !info.carryForwardFrom) return;
      // report at the property that carries the dead reference
      const path = record.path + ".choicesFromQuestion";
      const sourceName = info.carryForwardFrom;
      const resolved = resolveCarryForwardSource(sourceName, record, ctx.index);
      const source = resolved.source;
      if (!source || (source.kind !== "question" && source.kind !== "column")) {
        const closest = resolved.suggestion || ExpressionNameFixer.getClosestNames(sourceName, resolved.candidates ||
          nameCandidates(ctx.index, ctx.options, { accepts: rec => rec.kind === "question" }), 1)[0];
        // a nesting mode: the name as written may be in the pool and still reach nothing from here
        const sourceSuggestion = isNameScopeMode(ctx.index) && equalsCI(closest, sourceName) ? undefined : closest;
        // a nesting mode: the question another name scope holds by that name
        const hint = !!resolved.suggestion
          ? { reason: SurveyLintHintReasons.questionVariableName, name: sourceName, variable: resolved.suggestion } : undefined;
        ctx.report({
          message: "\"" + record.name + "\" copies its choices from \"" + sourceName +
            (!!hint ? "\", but it reaches no question by that name. " + resolved.hint
              : "\", but no question with that name exists."),
          path: path,
          reason: reasons.missing,
          messageData: { name: record.name, source: sourceName },
          elementName: record.name,
          elementType: record.type,
          suggestion: sourceSuggestion,
          hint: hint,
          fix: setFix(fixReasons.setName, path, sourceSuggestion),
        });
        return;
      }
      if (source === record) {
        ctx.report({
          message: "\"" + record.name + "\" copies its choices from itself.",
          path: path,
          reason: reasons.self,
          messageData: { name: record.name, source: sourceName },
          elementName: record.name,
          elementType: record.type,
        });
        return;
      }
      // Mirrors question_baseselect.ts getQuestionWithChoicesCore, which accepts any
      // selectbase descendant rather than a fixed list of type names.
      const sourceType = getEffectiveType(source);
      const isSelectSource = Serializer.isDescendantOf(sourceType, "selectbase");
      const isArraySource = ARRAY_SOURCE_TYPES.has(sourceType);
      if (!isSelectSource && !isArraySource && !source.isUnknownType && !source.componentDef) {
        ctx.report({
          message: "\"" + record.name + "\" copies its choices from \"" + sourceName + "\" (" + sourceType +
            "), which provides neither choices nor an array of values.",
          path: path,
          reason: reasons["not-a-source"],
          messageData: { name: record.name, source: sourceName, sourceType: sourceType },
          elementName: record.name,
          elementType: record.type,
          related: [{ path: source.path, elementName: source.name }],
        });
        return;
      }
      if (isArraySource) {
        // the fields of a row/panel object, the ones the questions sharing the value add included
        const fields = getItemFields(source);
        if (!fields) return;
        const checkField = (fieldValue: string, fieldPath: string, prop: string) => {
          if (!fieldValue) return;
          if (fields.has(fieldValue)) return;
          const fieldSuggestion = ExpressionNameFixer.getClosestNames(fieldValue, fields.names(), 1)[0];
          ctx.report({
            message: "\"" + record.name + "\" reads " + prop + " \"" + fieldValue + "\" from \"" + sourceName +
              "\", but " + sourceType + " \"" + sourceName + "\" has no such " +
              (sourceType === "paneldynamic" ? "template question" : "column") + ".",
            path: fieldPath,
            reason: reasons["missing-field"],
            messageData: {
              name: record.name, source: sourceName, sourceType: sourceType, field: fieldValue,
              prop: prop,
            },
            elementName: record.name,
            elementType: record.type,
            suggestion: fieldSuggestion,
            fix: setFix(fixReasons.setName, fieldPath, fieldSuggestion),
            related: [{ path: source.path, elementName: source.name }],
          });
        };
        checkField(info.carryForwardValuesFrom, record.path + ".choiceValuesFromQuestion", "choiceValuesFromQuestion");
        checkField(info.carryForwardTextsFrom, record.path + ".choiceTextsFromQuestion", "choiceTextsFromQuestion");
        // no choiceValuesFromQuestion is not a defect: ArrayValueChoices (utils/array-value-choices.ts)
        // falls back to the first key of every row/panel value object, so choices are built
      }
    });
  },
};
