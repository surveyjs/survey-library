import {
  ILintCustomFinding, ILintCustomRule, ILintCustomRuleContext, ILintProperty, ISurveyLintOptions,
  LintFindingSeverity,
} from "./types";
import { LintContext, ReportInput, resolveSeverity } from "./rule";
import { allRules } from "./rules/index";

// The rules a host adds through options.customRules (issue #12605). They run after the built-in
// rules through the same LintContext, so severity overrides, suppression, sorting and counts treat
// their findings like any other.

const SEVERITIES = ["error", "warning", "info", "off"];

function ruleError(index: number, problem: string): TypeError {
  return new TypeError("lintSurvey expects options.customRules[" + index + "] " + problem + ".");
}

// A malformed rule is a call the host got wrong, and it hears about it the way it hears about a
// survey JSON that is not an object. Checked before anything is built, so nothing is left behind.
export function getCustomRules(options: ISurveyLintOptions): Array<ILintCustomRule> {
  const rules: any = options.customRules;
  if (rules === undefined || rules === null) return [];
  if (!Array.isArray(rules)) {
    throw new TypeError("lintSurvey expects options.customRules to be an array of rules: { id, defaultSeverity, run }.");
  }
  const builtInIds = allRules.map(rule => rule.id);
  const ids: Array<string> = [];
  rules.forEach((rule: any, index: number) => {
    if (!rule || typeof rule !== "object") throw ruleError(index, "to be a rule: { id, defaultSeverity, run }");
    if (typeof rule.id !== "string" || !rule.id) throw ruleError(index, "to have a non-empty string id");
    if (typeof rule.run !== "function") throw ruleError(index, "to have a run function");
    if (SEVERITIES.indexOf(rule.defaultSeverity) < 0) {
      throw ruleError(index, "to have a defaultSeverity of \"error\", \"warning\", \"info\" or \"off\"");
    }
    if (builtInIds.indexOf(rule.id) > -1) {
      throw ruleError(index, "to have an id of its own: \"" + rule.id + "\" is a built-in rule");
    }
    if (ids.indexOf(rule.id) > -1) {
      throw ruleError(index, "to have an id of its own: \"" + rule.id + "\" is used by another custom rule");
    }
    ids.push(rule.id);
  });
  return rules;
}

// Frozen, the list and every entry: every rule of the run reads the same one, so a rule that
// changed it would change what the next rule sees.
function toProperties(ctx: LintContext): ReadonlyArray<ILintProperty> {
  return Object.freeze(ctx.getPropertyWalk().props.map(site => {
    const res: ILintProperty = {
      className: site.className, propertyName: site.prop.name, key: site.key,
      value: site.value, path: site.path,
    };
    if (!!site.owner.name) res.elementName = site.owner.name;
    if (!!site.owner.type) res.elementType = site.owner.type;
    return Object.freeze(res);
  }));
}

const FIX_OPS = ["set", "remove", "rename", "wrap"];

function isSet(value: any): boolean {
  return value !== undefined && value !== null;
}

function isObject(value: any): boolean {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function findingError(field: string, expected: string): TypeError {
  return new TypeError("A custom lint rule reports a finding whose " + field + " is not " + expected + ".");
}

function checkFix(fix: any): void {
  if (!isObject(fix)) throw findingError("fix", "an object: { reason, edits }");
  if (typeof fix.reason !== "string") throw findingError("fix.reason", "a string");
  if (!Array.isArray(fix.edits)) throw findingError("fix.edits", "an array");
  fix.edits.forEach((edit: any, index: number) => {
    const name = "fix.edits[" + index + "]";
    if (!isObject(edit)) throw findingError(name, "an edit: { op, path }");
    if (FIX_OPS.indexOf(edit.op) < 0) throw findingError(name + ".op", "\"set\", \"remove\", \"rename\" or \"wrap\"");
    if (typeof edit.path !== "string") throw findingError(name + ".path", "a string");
    if (edit.op === "rename" && typeof edit.key !== "string") throw findingError(name + ".key", "a string");
  });
}

function checkRelated(related: any): void {
  if (!Array.isArray(related)) throw findingError("related", "an array");
  related.forEach((entry: any, index: number) => {
    const name = "related[" + index + "]";
    if (!isObject(entry)) throw findingError(name, "an object: { path, elementName }");
    if (typeof entry.path !== "string") throw findingError(name + ".path", "a string");
    if (isSet(entry.elementName) && typeof entry.elementName !== "string") {
      throw findingError(name + ".elementName", "a string");
    }
  });
}

// A field of the wrong type would not fail here but far away, in whatever reads the finding:
// suppression by elementName, a host walking related, a fix written back into the text. So it is a
// TypeError at the report, like a missing message. undefined and null both mean "not set".
function checkFinding(finding: ILintCustomFinding): void {
  if (!finding || typeof finding.message !== "string" || typeof finding.path !== "string") {
    throw new TypeError("A custom lint rule reports a finding with a string message and a string path.");
  }
  ["reason", "elementName", "elementType", "suggestion"].forEach(field => {
    const value = (<any>finding)[field];
    if (isSet(value) && typeof value !== "string") throw findingError(field, "a string");
  });
  if (isSet(finding.messageData) && !isObject(finding.messageData)) throw findingError("messageData", "an object");
  if (isSet(finding.fix)) checkFix(finding.fix);
  if (isSet(finding.related)) checkRelated(finding.related);
}

// Only the fields a custom finding states: the rule id and the severity are the rule's, and a hint
// or a reproduction speaks in reasons only the built-in rules have.
function toReportInput(finding: ILintCustomFinding): ReportInput {
  checkFinding(finding);
  return {
    message: finding.message, path: finding.path, reason: finding.reason,
    messageData: finding.messageData, elementName: finding.elementName,
    elementType: finding.elementType, suggestion: finding.suggestion, fix: finding.fix,
    related: finding.related,
  };
}

function isThenable(value: any): boolean {
  return !!value && (typeof value === "object" || typeof value === "function") && typeof value.then === "function";
}

// The rules run synchronously, inside lintSurvey: the result is assembled from the findings the
// moment the last rule returns, and a finding reported after that would land in a result already
// handed out, past its counts. So a run that returns a promise is a TypeError, and a context
// reports nothing once the run is over.
export function runCustomRules(rules: Array<ILintCustomRule>, ctx: LintContext): void {
  // one list per run, shared by every rule of it
  let properties: ReadonlyArray<ILintProperty>;
  const getProperties = (): ReadonlyArray<ILintProperty> => {
    if (!properties) properties = toProperties(ctx);
    return properties;
  };
  let isOver = false;
  try {
    rules.forEach((rule, index) => {
      const resolved = resolveSeverity(rule, ctx.options);
      if (resolved === "off") return;
      const severity: LintFindingSeverity = resolved;
      const ruleContext: ILintCustomRuleContext = {
        json: ctx.index.json,
        get properties() { return getProperties(); },
        report: (finding: ILintCustomFinding): void => {
          if (isOver) {
            throw new Error("A custom lint rule (\"" + rule.id + "\") reported after its lintSurvey run was over: report from inside run, synchronously.");
          }
          const input = toReportInput(finding);
          // a context a rule kept and calls later in the run still reports for that rule
          ctx.setCurrentRule(rule.id, severity);
          ctx.report(input);
        },
      };
      ctx.setCurrentRule(rule.id, severity);
      if (isThenable(rule.run(ruleContext))) {
        throw ruleError(index, "to run synchronously: its run returned a promise");
      }
    });
  } finally {
    isOver = true;
  }
}
