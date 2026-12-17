import {
  aiClientMaxSteps, aiProtocolVersion, AIClientInfo, AIContextType, AIErrorBody, AIMode, AIStepAssistantMessage, AIStepMessage,
  AIStepRequest, AIStepUserMessage, AIStreamEvent, AIToolCall, AIToolResult, AIValidationResult,
} from "./types";
import { AIStepClient, IAIStepClient, isAIAbortError } from "./step-client";

// Runs the tools a server's model calls: reads and writes of the feature's own (a Filter Control's
// propose_filter, Survey Creator's survey tools). A write's result carries data.validation in propose mode.
export interface IAIToolExecutor {
  execute(call: AIToolCall, ctx: { requestId: string, attempt: number, signal: AbortSignal }): Promise<AIToolResult>;
  isWrite(name: string): boolean;
}

export interface IAIAgentLoopOptions {
  // the AI server; not needed with a stepClient
  serviceUrl?: string;
  // the transport; by default an AIStepClient of serviceUrl
  stepClient?: IAIStepClient;
  executor: IAIToolExecutor;
  client: AIClientInfo;
  contextType: AIContextType;
  mode?: AIMode;
  getFixAttempts: () => number;
  // the headers of a step; undefined keeps the step from being sent and the request ends as cancelled
  getHeaders?: (request: AIStepRequest) => Promise<{ [name: string]: string }> | { [name: string]: string };
  onStatus: (s: { phase: string, tool?: string }) => void;
  // fewer steps than aiClientMaxSteps; a server's own limit answers STEP_LIMIT before either
  maxSteps?: number;
}

export type AIRequestOutcome =
  | { kind: "ask_user", call: AIToolCall }
  | { kind: "reply", call: AIToolCall }
  | { kind: "proposal", value: string, validation: AIValidationResult, reply?: AIToolCall }
  | { kind: "blocked", value: string, validation: AIValidationResult, reply?: AIToolCall }
  | { kind: "cancelled" }
  | { kind: "error", error: AIErrorBody };

export class AIConversation {
  public messages: Array<AIStepMessage> = [];
  constructor(public conversationId: string = createAIId()) { }
}

export function createAIId(): string {
  const c: any = typeof globalThis !== "undefined" ? (<any>globalThis).crypto : undefined;
  if (!!c && typeof c.randomUUID === "function") return c.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, ch => {
    const r = Math.random() * 16 | 0;
    return (ch === "x" ? r : (r & 0x3 | 0x8)).toString(16);
  });
}

// errors of a server that cannot serve this client at all: the developer has to see them
const setupErrors = ["PROTOCOL_UNSUPPORTED", "BUNDLE_UNAVAILABLE", "CONTEXT_TYPE_UNSUPPORTED"];

// One author or respondent request: steps until the server asks back, replies, or a proposed value passes its
// check (or fails it after the fix attempts). The history lives in the conversation; a cancelled or failed
// request leaves it as it was. A loop runs one request at a time: a new run stops the running one.
export class AIAgentLoop {
  private controller: AbortController;
  private stepClient: IAIStepClient;
  constructor(private options: IAIAgentLoopOptions) {
    this.stepClient = options.stepClient || new AIStepClient(options.serviceUrl);
  }
  public get isRunning(): boolean { return !!this.controller; }
  public cancel(): void {
    if (!!this.controller)this.controller.abort();
  }
  public async run(input: {
    conversation: AIConversation, userText: string, context?: any, restrictions?: any,
    answerTo?: AIStepUserMessage["answerTo"], locale: AIStepRequest["locale"],
  }): Promise<AIRequestOutcome> {
    const conversation = input.conversation;
    if (!!this.controller)this.controller.abort();
    const controller = new AbortController();
    this.controller = controller;
    // The history may be shared with a request started after this one (a Filter Control's next description), so a
    // stop or a failure takes out only this request's own messages, and a stop at once: the next request copies the
    // history as it starts.
    const added: Array<AIStepMessage> = [];
    const push = (message: AIStepMessage): void => {
      conversation.messages.push(message);
      added.push(message);
    };
    const removeAdded = (): void => {
      added.forEach(message => {
        const index = conversation.messages.indexOf(message);
        if (index > -1) conversation.messages.splice(index, 1);
      });
      added.length = 0;
    };
    controller.signal.addEventListener("abort", removeAdded);
    const userMessage: AIStepUserMessage = { role: "user", text: input.userText || "" };
    if (!!input.context) userMessage.context = input.context;
    if (!!input.restrictions) userMessage.restrictions = input.restrictions;
    if (!!input.answerTo) userMessage.answerTo = input.answerTo;
    push(userMessage);
    const requestId = createAIId();
    const contextType = this.options.contextType;
    const mode: AIMode = this.options.mode || "propose";
    const maxSteps = this.options.maxSteps > 0 ? Math.min(this.options.maxSteps, aiClientMaxSteps) : aiClientMaxSteps;
    let attempt = 0;
    const rollback = (): AIRequestOutcome => {
      removeAdded();
      return { kind: "cancelled" };
    };
    try {
      for (let step = 0; step < maxSteps; step++) {
        if (controller.signal.aborted) return rollback();
        const request: AIStepRequest = {
          protocol: aiProtocolVersion,
          client: this.options.client,
          contextType: contextType,
          mode: mode,
          requestId: requestId,
          conversationId: conversation.conversationId,
          step: step,
          locale: input.locale,
          messages: conversation.messages.slice(),
        };
        let headers: { [name: string]: string } = {};
        if (!!this.options.getHeaders) {
          headers = await this.options.getHeaders(request);
          if (headers === undefined) return rollback();
        }
        this.options.onStatus({ phase: step === 0 ? "thinking" : attempt > 0 ? "retrying" : "thinking" });
        const collected = await this.sendStep(request, headers, controller.signal);
        if (controller.signal.aborted) return rollback();
        if (!!collected.error) {
          removeAdded();
          this.reportError(collected.error);
          return { kind: "error", error: collected.error };
        }
        if (!collected.assistant) {
          removeAdded();
          return { kind: "error", error: { code: "INTERNAL", message: "The step ended without an assistant message." } };
        }
        push(collected.assistant);
        if (!!collected.askUser) return { kind: "ask_user", call: collected.askUser };

        let lastWrite: { value: string, validation: AIValidationResult } = undefined;
        let failedWrites = 0;
        for (const call of collected.toolCalls) {
          if (controller.signal.aborted) return rollback();
          const isWrite = this.options.executor.isWrite(call.name);
          if (isWrite) attempt++;
          this.options.onStatus({ phase: isWrite ? (mode === "apply" ? "applying" : "validating") : call.name === "select_element" ? "navigating" : "reading_survey", tool: call.name });
          let result: AIToolResult;
          try {
            result = await this.options.executor.execute(call, { requestId: requestId, attempt: attempt, signal: controller.signal });
          } catch(e) {
            if (controller.signal.aborted) return rollback();
            result = { ok: false, error: "INVALID_VALUE", message: (e && e.message) || String(e) };
          }
          if (isWrite && !result.ok) failedWrites++;
          if (mode !== "apply" && isWrite && result.ok && !!result.data && !!result.data.validation) {
            const validation: AIValidationResult = result.data.validation;
            validation.attempt = attempt;
            validation.attemptsLeft = Math.max(0, this.options.getFixAttempts() + 1 - attempt);
            lastWrite = { value: call.args.value, validation: validation };
          }
          push({ role: "tool", toolCallId: call.id, name: call.name, result: result });
        }
        // stopped while the last tool ran: what it returned answers nothing
        if (controller.signal.aborted) return rollback();
        if (mode === "apply") {
          // the writes are in the survey; a reply composed before a failed write is not shown: the model gets
          // the results and replies again
          if (failedWrites > 0 && !!collected.reply && step < maxSteps - 1) {
            push({ role: "tool", toolCallId: collected.reply.id, name: "reply",
              result: { ok: false, error: "CANCELLED", message: "Not shown to the author: a change failed. Fix it, then reply again." } });
            this.options.onStatus({ phase: "retrying" });
            continue;
          }
          if (!!collected.reply) return { kind: "reply", call: collected.reply };
          if (collected.toolCalls.length === 0) {
            removeAdded();
            return { kind: "error", error: { code: "INTERNAL", message: "The step produced nothing to act on." } };
          }
          continue;
        }
        if (!!lastWrite) {
          if (lastWrite.validation.ok) return { kind: "proposal", value: lastWrite.value, validation: lastWrite.validation, reply: collected.reply };
          if (lastWrite.validation.attemptsLeft <= 0) return { kind: "blocked", value: lastWrite.value, validation: lastWrite.validation, reply: collected.reply };
          this.options.onStatus({ phase: "retrying" });
          continue;
        }
        if (!!collected.reply) return { kind: "reply", call: collected.reply };
        if (collected.toolCalls.length === 0) {
          removeAdded();
          return { kind: "error", error: { code: "INTERNAL", message: "The step produced nothing to act on." } };
        }
      }
      removeAdded();
      return { kind: "error", error: { code: "STEP_LIMIT", message: "The request took too many steps." } };
    } catch(e) {
      if (isAIAbortError(e) || controller.signal.aborted) return rollback();
      removeAdded();
      return { kind: "error", error: { code: "INTERNAL", message: (e && e.message) || String(e) } };
    } finally {
      if (this.controller === controller)this.controller = undefined;
    }
  }
  private async sendStep(request: AIStepRequest, headers: { [name: string]: string }, signal: AbortSignal) {
    const res = { toolCalls: <Array<AIToolCall>>[], askUser: <AIToolCall>undefined, reply: <AIToolCall>undefined,
      assistant: <AIStepAssistantMessage>undefined, error: <AIErrorBody>undefined };
    await this.stepClient.send(request, { signal: signal, headers: headers }, (e: AIStreamEvent) => {
      switch(e.type) {
        case "status": this.options.onStatus({ phase: e.phase }); break;
        case "tool_call": res.toolCalls.push(e.call); break;
        case "ask_user": res.askUser = e.call; break;
        case "reply": res.reply = e.call; break;
        case "assistant": res.assistant = e.message; break;
        case "error": res.error = e.error; break;
      }
    });
    return res;
  }
  private reportError(error: AIErrorBody): void {
    if (setupErrors.indexOf(error.code) < 0) return;
    // eslint-disable-next-line no-console
    console.error("SurveyJS AI: " + error.code + " - " + error.message +
      (!!error.supported ? " Supported: " + JSON.stringify(error.supported) + "." : "") +
      " This client speaks protocol " + aiProtocolVersion + ": update the AI server (survey-ai-server).");
  }
}
