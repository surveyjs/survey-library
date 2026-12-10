import { AIToolCall, AIToolResult, AIValidationResult } from "../ai/protocol/types";
import { AIRequestOutcome, IAIToolExecutor } from "../ai/protocol/agent-loop";
import { AIRequestIssue } from "../interfaces/ai-interfaces";
import { IDataSourceFilterField } from "../data-source/data-source-filter-fields";
import {
  buildFilterAIContext, FilterAIFeature, FilterAIResult, IFilterAIContext, IFilterAIContextOwner, IFilterAIResponse, toFilterAIAnswer
} from "./filter-ai";

// A Filter Control's part of the SurveyJS AI protocol: the "filter" context it sends, the propose_filter tool the
// server's model answers with, and the result the preset dialogs show. The prompt is the AI server's.

export const filterProposeToolName = "propose_filter";

export interface AIFilterContext extends IFilterAIContext {
  kind: "filter";
  // the filter the dialog holds now, as text; "" asks for a new one
  currentValue: string;
}

export function buildFilterProtocolContext(owner: IFilterAIContextOwner, currentValue: string): AIFilterContext {
  const head: { kind: "filter", currentValue: string } = { kind: "filter", currentValue: currentValue || "" };
  return Object.assign(head, buildFilterAIContext(owner));
}

// Checks each propose_filter({ value, title }) as the deprecated path checks an answer (FilterAIFeature.validate)
// and keeps the last one: the agent loop reports only its value.
export class FilterAIToolExecutor implements IAIToolExecutor {
  public lastProposal: IFilterAIResponse;
  constructor(private feature: FilterAIFeature, private action: string) { }
  public isWrite(name: string): boolean {
    return name === filterProposeToolName;
  }
  public async execute(call: AIToolCall): Promise<AIToolResult> {
    if (call.name !== filterProposeToolName) {
      return { ok: false, error: "INVALID_ARGS", message: "Unknown tool " + call.name + "." };
    }
    const args = call.args || {};
    const expression = typeof args.value === "string" ? args.value.trim() : "";
    if (!expression) return { ok: false, error: "INVALID_VALUE", message: "The filter is empty." };
    const title = typeof args.title === "string" ? args.title.trim() : "";
    this.lastProposal = { expression: expression, title: title, explanation: "" };
    const issues: Array<AIRequestIssue> = this.feature.validate(this.lastProposal, this.action) || [];
    const validation: AIValidationResult = {
      ok: !issues.some((issue: AIRequestIssue): boolean => issue.severity === "error"),
      stage: "kind",
      findings: issues.map((issue: AIRequestIssue) => ({ severity: issue.severity, code: issue.code || "", message: issue.message })),
      attempt: 0,
      attemptsLeft: 0,
    };
    return { ok: true, data: { validation: validation } };
  }
}

function getCallText(call: AIToolCall, name: string): string {
  const value = !!call && !!call.args ? call.args[name] : undefined;
  return typeof value === "string" ? value : "";
}

// The result a protocol request ends with; undefined for a cancelled one: the caller reports nothing.
export function toFilterAIResult(outcome: AIRequestOutcome, proposal: IFilterAIResponse,
  fields: Array<IDataSourceFilterField>): FilterAIResult {
  switch(outcome.kind) {
    case "proposal":
      return toFilterAIAnswer(proposal || { expression: outcome.value, title: "", explanation: "" }, fields);
    case "blocked": {
      const error = outcome.validation.findings.filter(f => f.severity === "error")[0];
      return { status: "error", error: !!error ? error.message : "The filter failed the check." };
    }
    case "reply":
      return { status: "empty", explanation: getCallText(outcome.call, "text") };
    case "ask_user":
      return { status: "empty", explanation: getCallText(outcome.call, "question") };
    case "error":
      return { status: "error", error: outcome.error.message };
    default:
      return undefined;
  }
}
