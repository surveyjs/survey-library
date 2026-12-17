import { buildFilterAIContext, FilterAIRequest, filterAIFixAttempts, surveyLocalization, toFilterAIAnswer } from "survey-core";
import type {
  AIRequestIssue, FilterAIFeature, FilterAIResult, IDataSourceFilterField, IFilterAIContext, IFilterAIContextOwner, IFilterAIRequestOwner,
  IFilterAIResponse, Question,
} from "survey-core";
import { AIStepRequest, AIToolCall, AIToolResult, AIValidationResult } from "../protocol/types";
import { AIAgentLoop, AIConversation, AIRequestOutcome, IAIToolExecutor } from "../protocol/agent-loop";
import { AIRequestSendingEvent, IAIRequestHost } from "../ai-events";

// A Filter Control's part of the SurveyJS AI protocol: the "filter" context it sends, the propose_filter tool the
// model answers with, and the result the preset dialogs show. The prompt is the AI server's, or SurveyAIPlugin
// builds it from survey-core/ai/prompts.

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

// A Filter Control's conversation through the SurveyJS AI protocol: the plugin's step client asks the AI server or
// builds the prompt in the browser; the control sends the description and the "filter" context and checks each
// propose_filter. The history lives while the dialog does; a new request stops the running one, and an answer after
// cancel() or dispose() is ignored.
export class FilterAIProtocolRequest extends FilterAIRequest {
  private conversation: AIConversation = new AIConversation();
  private loop: AIAgentLoop;
  private isProtocolRequestDisposed: boolean = false;
  // the id of the model's ask_user the next description answers; a failed or cancelled request leaves the
  // question in the history, so it stays pending
  private pendingQuestionId: string;

  constructor(owner: IFilterAIRequestOwner & Question, private host: IAIRequestHost) {
    super(owner);
  }
  public cancel(): void {
    this.stopLoop();
    super.cancel();
  }
  public dispose(): void {
    this.isProtocolRequestDisposed = true;
    this.stopLoop();
    super.dispose();
  }
  protected send(action: "generate" | "modify", prompt: string, expression: string, done: (res: FilterAIResult) => void): void {
    this.stopLoop();
    if (this.isProtocolRequestDisposed) return;
    const owner = this.owner;
    const executor = new FilterAIToolExecutor(this.feature, action);
    let isCancelledByApp = false;
    const loop = new AIAgentLoop({
      stepClient: this.host.createStepClient(),
      executor: executor,
      client: { name: "survey-core" },
      contextType: "filter",
      mode: "propose",
      getFixAttempts: (): number => filterAIFixAttempts,
      getHeaders: this.host.isLocal ? undefined : (request: AIStepRequest): { [name: string]: string } => {
        const options: AIRequestSendingEvent = { request: request, headers: {}, cancel: false };
        this.host.fireRequestSending(options);
        isCancelledByApp = !!options.cancel;
        return isCancelledByApp ? undefined : options.headers;
      },
      onStatus: (): void => { },
    });
    this.loop = loop;
    const locale = owner.getLocale() || surveyLocalization.defaultLocale;
    const answerTo = !!this.pendingQuestionId ? { toolCallId: this.pendingQuestionId } : undefined;
    loop.run({ conversation: this.conversation, userText: prompt, context: buildFilterProtocolContext(owner, expression),
      answerTo: answerTo, locale: { ui: locale, editing: locale } }).then((outcome: AIRequestOutcome): void => {
      if (this.isProtocolRequestDisposed || this.loop !== loop) return;
      this.loop = undefined;
      if (outcome.kind === "ask_user") {
        this.pendingQuestionId = outcome.call.id;
      } else if (outcome.kind !== "cancelled" && outcome.kind !== "error") {
        this.pendingQuestionId = undefined;
      }
      // not stopped by this request (that outcome is ignored above): the application kept the step from being
      // sent, or an abort came from elsewhere - the dialog stops waiting
      if (outcome.kind === "cancelled") {
        done({ status: "error", error: isCancelledByApp ? "The request was cancelled by the application." : "The request was stopped." });
        return;
      }
      done(toFilterAIResult(outcome, executor.lastProposal, owner.getFilterFields()));
    });
  }
  private stopLoop(): void {
    const loop = this.loop;
    this.loop = undefined;
    if (!!loop) loop.cancel();
  }
}
